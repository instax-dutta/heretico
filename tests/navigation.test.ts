import { describe, expect, it } from "vitest";
import { isActiveRoute } from "@/lib/navigation";

describe("isActiveRoute", () => {
  it("keeps the home link active only at the root", () => {
    expect(isActiveRoute("/", "/")).toBe(true);
    expect(isActiveRoute("/models/", "/")).toBe(false);
  });

  it.each([
    ["/models/", "/models/"],
    ["/models", "/models/"],
    ["/models/qwen/qwen3-4b/", "/models/"],
  ])("marks a section link active on %s", (pathname, href) => {
    expect(isActiveRoute(pathname, href)).toBe(true);
  });

  it("does not mark a sibling path with the same prefix active", () => {
    expect(isActiveRoute("/models-archive/", "/models/")).toBe(false);
  });

  it("leaves unrelated sections inactive", () => {
    expect(isActiveRoute("/families/qwen/", "/methodology/")).toBe(false);
  });
});
