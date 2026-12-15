const defaultSleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Parse an HTTP Retry-After header value (seconds or HTTP-date) into ms.
 */
export function parseRetryAfterMs(header, nowMs = Date.now()) {
  if (!header) return 0;
  const trimmed = String(header).trim();
  if (!trimmed) return 0;
  const seconds = Number(trimmed);
  if (Number.isFinite(seconds) && seconds > 0) {
    return Math.ceil(seconds * 1000);
  }
  const dateMs = Date.parse(trimmed);
  if (Number.isFinite(dateMs)) {
    return Math.max(0, dateMs - nowMs);
  }
  return 0;
}

/**
 * Parse IETF `RateLimit` (`"api";r=0;t=245`) or `RateLimit-Reset` (`245`) into ms.
 */
export function parseRateLimitResetMs(header) {
  if (!header) return 0;
  const text = String(header).trim();
  if (!text) return 0;
  const structured = /\bt=(\d+(?:\.\d+)?)/i.exec(text);
  if (structured) {
    const seconds = Number(structured[1]);
    return Number.isFinite(seconds) && seconds > 0 ? Math.ceil(seconds * 1000) : 0;
  }
  const numeric = Number(text);
  if (Number.isFinite(numeric) && numeric > 0) {
    return Math.ceil(numeric * 1000);
  }
  return 0;
}

/**
 * Parse remaining quota from an IETF `RateLimit` header (`"api";r=12;t=245`).
 */
export function parseRateLimitInfo(header) {
  if (!header) return null;
  const text = String(header);
  const remMatch = /\br=(\d+)/i.exec(text);
  const resetMatch = /\bt=(\d+(?:\.\d+)?)/i.exec(text);
  if (!remMatch || !resetMatch) return null;
  const remaining = Number(remMatch[1]);
  const resetSeconds = Number(resetMatch[1]);
  if (!Number.isFinite(remaining) || !Number.isFinite(resetSeconds)) return null;
  return { remaining, resetSeconds };
}

/**
 * Shared rate-limit coordinator across concurrent workers.
 *
 * When any worker receives HTTP 429 (or low remaining quota), all workers wait
 * together until the Hub window resets instead of hammering the endpoint.
 */
export class RateLimiter {
  constructor(options = {}) {
    this.now = options.now ?? (() => Date.now());
    this.sleep = options.sleep ?? defaultSleep;
    this.maxWaitMs = options.maxWaitMs ?? 315_000;
    this.minWaitMs = options.minWaitMs ?? 1_000;
    this.blockedUntil = 0;
  }

  async waitIfBlocked() {
    while (true) {
      const remaining = this.blockedUntil - this.now();
      if (remaining <= 0) return;
      await this.sleep(remaining);
    }
  }

  noteThrottle(headers, attempt = 0) {
    const nowMs = this.now();
    const retryAfter = headers?.get?.("retry-after") ?? null;
    const rateLimit = headers?.get?.("ratelimit") ?? null;
    const rateLimitReset = headers?.get?.("ratelimit-reset") ?? null;

    const headerWaitMs = Math.max(
      parseRetryAfterMs(retryAfter, nowMs),
      parseRateLimitResetMs(rateLimit),
      parseRateLimitResetMs(rateLimitReset),
    );
    const fallbackMs = Math.min(2000 * 3 ** attempt, 60_000);
    const rawWaitMs = headerWaitMs > 0 ? headerWaitMs + 1_000 : fallbackMs;
    const waitMs = Math.min(this.maxWaitMs, Math.max(this.minWaitMs, rawWaitMs));

    this.blockedUntil = Math.max(this.blockedUntil, nowMs + waitMs);
    return waitMs;
  }

  noteHeaders(headers) {
    const info = parseRateLimitInfo(headers?.get?.("ratelimit") ?? null);
    if (!info) return;
    if (info.remaining <= 2 && info.resetSeconds > 0) {
      const pauseMs = Math.min(Math.ceil(info.resetSeconds * 1000), 10_000);
      this.blockedUntil = Math.max(this.blockedUntil, this.now() + pauseMs);
    }
  }
}

export const hfLimiter = new RateLimiter();
