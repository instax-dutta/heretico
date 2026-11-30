import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

function pngSize(file: string): [number, number] {
  const bytes = readFileSync(file);
  expect(bytes.subarray(1, 4).toString()).toBe("PNG");
  return [bytes.readUInt32BE(16), bytes.readUInt32BE(20)];
}

function icoSizes(file: string): number[] {
  const bytes = readFileSync(file);
  expect(bytes.readUInt16LE(2)).toBe(1);
  const count = bytes.readUInt16LE(4);
  return Array.from({ length: count }, (_, index) => {
    const entry = 6 + index * 16;
    return bytes[entry] === 0 ? 256 : bytes[entry];
  });
}

describe("identity raster assets", () => {
  it("ships the declared PNG dimensions", () => {
    expect(pngSize(new URL("../public/apple-touch-icon.png", import.meta.url).pathname)).toEqual([192, 192]);
    expect(pngSize(new URL("../public/icon-512.png", import.meta.url).pathname)).toEqual([512, 512]);
  });

  it("ships 16, 32 and 48 pixel favicon frames", () => {
    expect(icoSizes(new URL("../src/app/favicon.ico", import.meta.url).pathname).sort()).toEqual([16, 32, 48]);
  });

  it("advertises the current hero promise in metadata and the social card", () => {
    const layout = readFileSync(new URL("../src/app/layout.tsx", import.meta.url), "utf8");
    const og = readFileSync(new URL("../src/app/og/route.tsx", import.meta.url), "utf8");
    expect(layout).toContain("Find the cleanest Heretic version of any open-weight model.");
    expect(layout).toContain("/og.png?v=${ogVersion}");
    expect(og).toContain("Find the cleanest");
    expect(og).toContain("Heretic version of");
    expect(og).toContain("any open-weight model.");
  });

  it("keeps the SVG master and advertised raster paths in the repository", () => {
    const master = readFileSync(new URL("../public/icon.svg", import.meta.url), "utf8");
    const layout = readFileSync(new URL("../src/app/layout.tsx", import.meta.url), "utf8");
    expect(master).toContain('aria-label="Heretic Directory"');
    expect(master).toContain("#ff7849");
    expect(master).toContain("#74e2bd");
    expect(layout).toContain('url: "/icon.svg"');
    expect(layout).toContain('url: "/icon-512.png", sizes: "512x512"');
    expect(layout).toContain('url: "/apple-touch-icon.png", sizes: "192x192"');
  });
});
