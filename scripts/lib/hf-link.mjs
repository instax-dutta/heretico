import { hfLimiter } from "./rate-limit.mjs";

const HF = "https://huggingface.co";
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Check whether a Hugging Face repo id resolves.
 *
 * Uses the Hub API (small JSON) instead of the HTML page. Returns:
 *   "ok"      — repo exists and is not access-gated
 *   "gated"   — repo exists but requires authentication/approval
 *   "dead"    — 404, the repo was deleted or renamed
 *   "unknown" — the Hub throttled or errored; this is NOT evidence of death
 *
 * Only a 404 is death.
 */
export async function checkLink(id, options = {}) {
  const retries = options.retries ?? 3;
  const limiter = options.limiter ?? hfLimiter;
  const userAgent = options.userAgent ?? "heretic-directory-crawler";
  const headers = { "User-Agent": userAgent };
  if (options.token) headers.Authorization = `Bearer ${options.token}`;

  for (let attempt = 0; attempt < retries; attempt += 1) {
    try {
      await limiter.waitIfBlocked();
      const response = await fetch(`${HF}/api/models/${id}`, {
        headers,
        signal: AbortSignal.timeout(10_000),
      });
      if (response.status === 404) return "dead";
      if (response.status === 401 || response.status === 403) return "gated";
      if (response.ok) {
        limiter.noteHeaders(response.headers);
        try {
          const body = await response.json();
          return body?.gated ? "gated" : "ok";
        } catch {
          return "ok";
        }
      }
      if (response.status === 429 || response.status >= 500) {
        if (attempt === retries - 1) break;
        options.onRetry?.(id, attempt + 1, response.status);
        limiter.noteThrottle(response.headers, attempt);
        continue;
      }
      return "unknown";
    } catch {
      if (attempt === retries - 1) break;
      options.onRetry?.(id, attempt + 1, 0);
      await sleep(1000 * 2 ** attempt);
    }
  }
  return "unknown";
}
