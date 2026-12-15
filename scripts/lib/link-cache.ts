/**
 * Hub link-liveness cache shared by the crawl and the link gate.
 *
 * The Hub throttles sustained bursts: a sweep of every repo plus every origin
 * on every run spends the whole budget on re-answering the same question and
 * then reads the resulting 429s as "this repo is gone". One answer is therefore
 * reused with a base `LINK_TTL_MS` plus per-ID jitter, so each run verifies a
 * small rotating slice of the index instead of expiring together.
 */
import type { LinkStatus } from "../../src/lib/types";
import {
  checkedAtMs,
  freshStatus as freshStatusCore,
  freshStatusStaggered as freshStatusStaggeredCore,
  hashId,
  LINK_CACHE_PATH,
  LINK_JITTER_DAYS,
  LINK_TTL_MS,
  pruneLinkCache as pruneLinkCacheCore,
  readLinkCache as readLinkCacheCore,
  selectOldestExpired as selectOldestExpiredCore,
  staggeredSeedTimestamp,
  ttlMsFor,
  writeLinkCache as writeLinkCacheCore,
} from "./link-cache-core.mjs";

export {
  checkedAtMs,
  hashId,
  LINK_CACHE_PATH,
  LINK_JITTER_DAYS,
  LINK_TTL_MS,
  staggeredSeedTimestamp,
  ttlMsFor,
};

export type LinkCache = Record<string, { status: LinkStatus; checkedAt: string }>;

export function readLinkCache(path = LINK_CACHE_PATH): LinkCache {
  return readLinkCacheCore(path) as LinkCache;
}

export function writeLinkCache(cache: LinkCache, path = LINK_CACHE_PATH): void {
  writeLinkCacheCore(cache, path);
}

/** The cached status when it is still within `ttlMs` (defaults to `LINK_TTL_MS`), otherwise null. */
export function freshStatus(cache: LinkCache, id: string, now: number, ttlMs = LINK_TTL_MS): LinkStatus | null {
  return freshStatusCore(cache, id, now, ttlMs) as LinkStatus | null;
}

/** Staggered TTL (7–20 days by id hash) to prevent thundering-herd expirations. */
export function freshStatusStaggered(cache: LinkCache, id: string, now: number): LinkStatus | null {
  return freshStatusStaggeredCore(cache, id, now) as LinkStatus | null;
}

/** Pick up to `limit` expired/missing ids, oldest-checked first. */
export function selectOldestExpired(ids: string[], cache: LinkCache, now: number, limit: number): string[] {
  return selectOldestExpiredCore(ids, cache, now, limit);
}

/** Drop entries absent from `activeIds` that are older than `maxAgeMs`. */
export function pruneLinkCache(
  cache: LinkCache,
  activeIds: Set<string>,
  now: number,
  maxAgeMs = 30 * 86_400_000,
): LinkCache {
  return pruneLinkCacheCore(cache, activeIds, now, maxAgeMs) as LinkCache;
}
