import { describe, expect, it } from "vitest";
import { isLiveFresh } from "../scripts/lib/freshness.mjs";

describe("live snapshot freshness", () => {
  const committed = "2026-11-29T13:03:45.182Z";

  it("accepts the snapshot that was actually deployed", () => {
    expect(isLiveFresh(committed, committed)).toBe(true);
  });

  it("accepts a newer live snapshot from a refresh that did not change the data", () => {
    expect(isLiveFresh(committed, "2026-11-30T13:03:45.182Z")).toBe(true);
  });

  it("rejects a live snapshot even one minute behind the committed snapshot", () => {
    expect(isLiveFresh(committed, "2026-11-29T13:02:45.182Z")).toBe(false);
  });

  it("rejects missing or invalid timestamps", () => {
    expect(isLiveFresh(committed, "")).toBe(false);
    expect(isLiveFresh("not-a-date", committed)).toBe(false);
  });
});
