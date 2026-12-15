import { describe, expect, it } from "vitest";
import {
  parseRateLimitInfo,
  parseRateLimitResetMs,
  parseRetryAfterMs,
  RateLimiter,
} from "../scripts/lib/rate-limit.mjs";

describe("rate-limit header parsing", () => {
  it("parses numeric and HTTP-date Retry-After headers", () => {
    const now = Date.parse("2026-12-15T00:00:00.000Z");
    expect(parseRetryAfterMs("120", now)).toBe(120_000);
    expect(parseRetryAfterMs("Tue, 15 Dec 2026 00:05:00 GMT", now)).toBe(300_000);
    expect(parseRetryAfterMs(null, now)).toBe(0);
  });

  it("parses IETF RateLimit and RateLimit-Reset headers", () => {
    expect(parseRateLimitResetMs('"api";r=0;t=245')).toBe(245_000);
    expect(parseRateLimitResetMs("90")).toBe(90_000);
    expect(parseRateLimitInfo('"api";r=2;t=15')).toEqual({ remaining: 2, resetSeconds: 15 });
    expect(parseRateLimitInfo("invalid")).toBeNull();
  });
});

describe("RateLimiter", () => {
  it("coordinates shared pauses across workers on 429", async () => {
    let current = 1_000_000;
    const sleeps: number[] = [];
    const limiter = new RateLimiter({
      now: () => current,
      sleep: async (ms: number) => {
        sleeps.push(ms);
        current += ms;
      },
      maxWaitMs: 315_000,
    });

    const headers = new Headers({ "retry-after": "240" });
    const waitMs = limiter.noteThrottle(headers, 0);
    expect(waitMs).toBe(241_000);

    await limiter.waitIfBlocked();
    expect(sleeps).toEqual([241_000]);
    expect(current).toBe(1_241_000);

    // Already unblocked; subsequent wait costs zero sleep.
    await limiter.waitIfBlocked();
    expect(sleeps).toEqual([241_000]);
  });

  it("caps wait at maxWaitMs and falls back when headers are absent", () => {
    const limiter = new RateLimiter({ now: () => 0, maxWaitMs: 310_000 });
    expect(limiter.noteThrottle(new Headers({ "retry-after": "900" }), 0)).toBe(310_000);
    expect(limiter.noteThrottle(new Headers(), 2)).toBe(18_000);
  });

  it("pauses briefly when remaining quota is nearly exhausted", async () => {
    let current = 0;
    const sleeps: number[] = [];
    const limiter = new RateLimiter({
      now: () => current,
      sleep: async (ms: number) => {
        sleeps.push(ms);
        current += ms;
      },
    });
    limiter.noteHeaders(new Headers({ ratelimit: '"api";r=1;t=45' }));
    await limiter.waitIfBlocked();
    expect(sleeps).toEqual([10_000]);
  });
});
