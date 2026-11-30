import { describe, expect, it } from "vitest";
import { originHasMeasurements, queryForIndex, readClientIndex } from "@/lib/explorer";
import { getOrigin } from "@/lib/dataset";

describe("full-index explorer state", () => {
  const fallback = { q: "", page: 1 };
  const deepLink = { q: "Qwen3-4B", page: 4 };

  it.each(["loading", "failed"] as const)("keeps the default prerendered query while %s", (status) => {
    expect(queryForIndex(status, deepLink, fallback)).toEqual(fallback);
  });

  it("applies the requested query only after the full index is ready", () => {
    expect(queryForIndex("ready", deepLink, fallback)).toEqual(deepLink);
  });

  it("rejects a failed HTTP response instead of treating it as a full index", async () => {
    await expect(readClientIndex(new Response("unavailable", { status: 503 }))).rejects.toThrow(
      "Full index request failed (503)",
    );
  });

  it("reads a successful full-index response", async () => {
    const index = { schemaVersion: 1, updatedAt: "2026-01-01", totals: {}, origins: [], recipes: [], families: [] };
    await expect(readClientIndex(new Response(JSON.stringify(index), { status: 200 }))).resolves.toEqual(index);
  });
});

describe("origin measurement state", () => {
  it("treats Qwen3-4B as measured even though it has no verified best", () => {
    const origin = getOrigin("Qwen/Qwen3-4B")!;
    expect(origin.bestScore).toBeNull();
    expect(origin.rankedCount).toBe(3);
    expect(originHasMeasurements(origin)).toBe(true);
  });

  it("does not treat a model with no measured recipes as measured", () => {
    expect(originHasMeasurements({ rankedCount: 0, recipeCount: 0 })).toBe(false);
  });
});
