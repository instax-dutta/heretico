import { describe, expect, it } from "vitest";
import {
  freshStatus,
  freshStatusStaggered,
  LINK_JITTER_DAYS,
  LINK_TTL_MS,
  pruneLinkCache,
  selectOldestExpired,
  staggeredSeedTimestamp,
  ttlMsFor,
  type LinkCache,
} from "../scripts/lib/link-cache";

const now = Date.parse("2026-11-06T00:00:00.000Z");
const at = (daysAgo: number) => new Date(now - daysAgo * 86_400_000).toISOString();

describe("freshStatus", () => {
  it("returns a status checked within the TTL", () => {
    const cache: LinkCache = { "a/b": { status: "ok", checkedAt: at(1) } };
    expect(freshStatus(cache, "a/b", now)).toBe("ok");
  });

  it("expires a status older than the TTL", () => {
    const cache: LinkCache = {
      "a/b": { status: "ok", checkedAt: at(LINK_TTL_MS / 86_400_000 + 1) },
    };
    expect(freshStatus(cache, "a/b", now)).toBeNull();
  });

  it("carries gated and dead answers, and ignores an unknown id", () => {
    const cache: LinkCache = {
      "a/b": { status: "gated", checkedAt: at(0) },
      "a/c": { status: "dead", checkedAt: at(0) },
    };
    expect(freshStatus(cache, "a/b", now)).toBe("gated");
    expect(freshStatus(cache, "a/c", now)).toBe("dead");
    expect(freshStatus(cache, "a/missing", now)).toBeNull();
  });

  it("treats an unparsable timestamp as stale", () => {
    const cache: LinkCache = { "a/b": { status: "ok", checkedAt: "not a date" } };
    expect(freshStatus(cache, "a/b", now)).toBeNull();
  });
});

describe("staggered link cache", () => {
  it("spreads TTL deterministically between 7 and 20 days", () => {
    const ttls = new Set(
      Array.from({ length: 40 }, (_, i) => ttlMsFor(`owner/model-${i}`)),
    );
    expect(ttls.size).toBeGreaterThan(3);
    for (const ttl of ttls) {
      expect(ttl).toBeGreaterThanOrEqual(LINK_TTL_MS);
      expect(ttl).toBeLessThan(LINK_TTL_MS + LINK_JITTER_DAYS * 86_400_000);
    }
    const cache: LinkCache = { "owner/model-0": { status: "ok", checkedAt: at(6) } };
    expect(freshStatusStaggered(cache, "owner/model-0", now)).toBe("ok");
  });

  it("spreads initial seed timestamps within the last 7 days", () => {
    const seeded = Date.parse(staggeredSeedTimestamp("owner/new-repo", now));
    expect(seeded).toBeLessThanOrEqual(now);
    expect(seeded).toBeGreaterThan(now - 7 * 86_400_000);
  });

  it("selects oldest expired entries first up to the cap", () => {
    const cache: LinkCache = {
      "a/fresh": { status: "ok", checkedAt: at(1) },
      "a/older": { status: "ok", checkedAt: at(25) },
      "a/newest-expired": { status: "ok", checkedAt: at(21) },
    };
    expect(
      selectOldestExpired(
        ["a/fresh", "a/newest-expired", "a/missing", "a/older"],
        cache,
        now,
        2,
      ),
    ).toEqual(["a/missing", "a/older"]);
  });

  it("prunes stale inactive ids while keeping active and recent entries", () => {
    const cache: LinkCache = {
      "active/old": { status: "ok", checkedAt: at(45) },
      "inactive/recent": { status: "ok", checkedAt: at(10) },
      "inactive/stale": { status: "ok", checkedAt: at(45) },
    };
    const pruned = pruneLinkCache(cache, new Set(["active/old"]), now);
    expect(Object.keys(pruned).sort()).toEqual(["active/old", "inactive/recent"]);
  });
});
