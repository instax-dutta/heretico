import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

/** Base link-liveness TTL (7 days). */
export const LINK_TTL_MS = 7 * 24 * 60 * 60 * 1000;

/** Extra per-ID jitter window (0..13 days) so expirations spread smoothly across runs. */
export const LINK_JITTER_DAYS = 14;

export const LINK_CACHE_PATH = join(process.cwd(), "data", "cache", "links.json");

export function hashId(id) {
  let hash = 0x811c9dc5;
  for (let i = 0; i < id.length; i += 1) {
    hash ^= id.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

export function ttlMsFor(id, baseTtlMs = LINK_TTL_MS, jitterDays = LINK_JITTER_DAYS) {
  if (jitterDays <= 1) return baseTtlMs;
  return baseTtlMs + (hashId(id) % jitterDays) * 86_400_000;
}

export function readLinkCache(path = LINK_CACHE_PATH) {
  if (!existsSync(path)) return {};
  try {
    return JSON.parse(readFileSync(path, "utf8"));
  } catch {
    return {};
  }
}

export function writeLinkCache(cache, path = LINK_CACHE_PATH) {
  mkdirSync(dirname(path), { recursive: true });
  const tmp = `${path}.tmp`;
  writeFileSync(tmp, JSON.stringify(cache));
  renameSync(tmp, path);
}

/** The cached status when it is still within `ttlMs` (defaults to `LINK_TTL_MS`), otherwise null. */
export function freshStatus(cache, id, now, ttlMs = LINK_TTL_MS) {
  const entry = cache[id];
  if (!entry) return null;
  const checked = Date.parse(entry.checkedAt);
  if (!Number.isFinite(checked) || now - checked > ttlMs) return null;
  if (entry.status !== "ok" && entry.status !== "gated" && entry.status !== "dead") return null;
  return entry.status;
}

/** Staggered TTL (7–20 days by id hash) to prevent thundering-herd expirations. */
export function freshStatusStaggered(cache, id, now) {
  return freshStatus(cache, id, now, ttlMsFor(id));
}

/**
 * Timestamp within `[now - (spreadDays - 1) days, now]` for a repo already
 * verified live via `/api/models` discovery, spreading its first direct re-check.
 */
export function staggeredSeedTimestamp(id, now, spreadDays = 7) {
  const offsetDays = spreadDays > 1 ? hashId(id) % spreadDays : 0;
  return new Date(now - offsetDays * 86_400_000).toISOString();
}

export function checkedAtMs(cache, id) {
  const raw = cache[id]?.checkedAt;
  const parsed = raw ? Date.parse(raw) : Number.NaN;
  return Number.isFinite(parsed) ? parsed : 0;
}

/** Pick up to `limit` expired/missing ids, oldest-checked first. */
export function selectOldestExpired(ids, cache, now, limit) {
  if (limit <= 0) return [];
  const expired = [];
  for (const id of ids) {
    if (!freshStatusStaggered(cache, id, now)) {
      expired.push(id);
    }
  }
  expired.sort((a, b) => checkedAtMs(cache, a) - checkedAtMs(cache, b) || a.localeCompare(b));
  return expired.slice(0, limit);
}

/** Remove obsolete cache entries not in `activeIds` whose timestamp is older than `maxAgeMs`. */
export function pruneLinkCache(cache, activeIds, now, maxAgeMs = 30 * 86_400_000) {
  const pruned = {};
  for (const [id, entry] of Object.entries(cache)) {
    if (activeIds.has(id)) {
      pruned[id] = entry;
      continue;
    }
    const checked = Date.parse(entry?.checkedAt ?? "");
    if (Number.isFinite(checked) && now - checked <= maxAgeMs) {
      pruned[id] = entry;
    }
  }
  return pruned;
}
