import { afterEach, describe, expect, it, vi } from "vitest";
import { checkLink, fetchReadme, hfFetch } from "../scripts/lib/hf";
import { RateLimiter } from "../scripts/lib/rate-limit.mjs";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("fetchReadme", () => {
  it("makes zero requests when the sibling file list has no README", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const text = await fetchReadme("owner/no-readme", {}, ["config.json", "model.safetensors"]);
    expect(text).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("fetches only the exact matching readme filename from siblings", async () => {
    const fetchMock = vi.fn<(url: string) => Promise<Response>>(
      async () => new Response("# Model Card", { status: 200 }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const text = await fetchReadme("owner/lower-readme", {}, ["config.json", "readme.md"]);
    expect(text).toBe("# Model Card");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0]?.[0]).toBe(
      "https://huggingface.co/owner/lower-readme/raw/main/readme.md",
    );
  });

  it("falls back to trying both casings when siblings are unavailable", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response("missing", { status: 404 }))
      .mockResolvedValueOnce(new Response("# Found", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    const text = await fetchReadme("owner/unknown-siblings");
    expect(text).toBe("# Found");
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});

describe("rate-limited HF requests", () => {
  it("pauses on 429 using Retry-After and succeeds on retry", async () => {
    let now = 1000;
    const sleeps: number[] = [];
    const limiter = new RateLimiter({
      now: () => now,
      sleep: async (ms: number) => {
        sleeps.push(ms);
        now += ms;
      },
    });
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response("throttled", { status: 429, headers: { "retry-after": "10" } }))
      .mockResolvedValueOnce(new Response("ok", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    const res = await hfFetch("https://huggingface.co/api/models?limit=1", { limiter });
    expect(res.status).toBe(200);
    expect(sleeps).toEqual([11_000]);
  });

  it("returns unknown on repeated 429s and never misclassifies as dead", async () => {
    let now = 0;
    const limiter = new RateLimiter({
      now: () => now,
      sleep: async (ms: number) => {
        now += ms;
      },
      maxWaitMs: 5_000,
    });
    const fetchMock = vi.fn(async () => new Response("rate limit", { status: 429 }));
    vi.stubGlobal("fetch", fetchMock);

    const status = await checkLink("owner/model", { retries: 2, limiter });
    expect(status).toBe("unknown");
  });
});
