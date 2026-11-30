import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { FeaturedModel } from "@/components/FeaturedModel";
import { Glossary } from "@/components/Glossary";
import { VerificationBadge } from "@/components/ui";
import { getTopRows } from "@/lib/dataset";

const css = readFileSync(new URL("../src/app/globals.css", import.meta.url), "utf8");
const cssRules = Array.from(css.matchAll(/([^{}]+)\{([^{}]*)\}/g));

function token(name: string): string | undefined {
  const root = css.match(/:root\s*\{([^}]*)\}/)?.[1] ?? "";
  return root.match(new RegExp(`--${name}:\\s*(#[0-9a-f]{6}|\\d+px)`, "i"))?.[1];
}

function ruleBodies(selector: string): string[] {
  return cssRules
    .filter((rule) => rule[1].split(",").map((entry) => entry.trim()).includes(selector))
    .map((rule) => rule[2]);
}

function ruleBody(selector: string): string {
  return ruleBodies(selector)[0] ?? "";
}

function luminance(hex: string): number {
  const channels = hex
    .slice(1)
    .match(/../g)!
    .map((value) => parseInt(value, 16) / 255)
    .map((value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4));
  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
}

function contrast(foreground: string, background: string): number {
  const a = luminance(foreground);
  const b = luminance(background);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

describe("shell accessibility contracts", () => {
  it("offsets skip-link targets below both responsive header heights", () => {
    expect(token("header-height")).toBe("76px");
    expect(css).toMatch(/@media\s*\(max-width:\s*720px\)\s*\{\s*:root\s*\{\s*--header-height:\s*116px;/);
    expect(ruleBody("html")).toMatch(/scroll-padding-top:\s*var\(--header-height\)/);
  });

  it("keeps the mobile header offset outside the component cascade layer", () => {
    const componentsLayer = css.indexOf("@layer components");
    const mobileOverride = css.indexOf("--header-height: 116px");
    expect(componentsLayer).toBeGreaterThan(-1);
    expect(mobileOverride).toBeGreaterThan(-1);
    expect(mobileOverride).toBeLessThan(componentsLayer);
  });

  it("keeps control borders at 3:1 against both control surfaces", () => {
    const controlBorder = token("control-border");
    expect(controlBorder).toBeDefined();
    expect(contrast(controlBorder!, token("surface")!)).toBeGreaterThanOrEqual(3);
    expect(contrast(controlBorder!, token("surface-raised")!)).toBeGreaterThanOrEqual(3);
    expect(ruleBody(".search-field")).toMatch(/border:\s*1px solid var\(--control-border\)/);
    expect(ruleBody(".field")).toMatch(/border:\s*1px solid var\(--control-border\)/);
  });

  it("keeps 2px keyboard focus outlines visible inside the search control", () => {
    expect(css).not.toMatch(/\.field:focus\s*\{[^}]*outline:\s*none/);
    expect(ruleBody(".field:focus-visible")).toMatch(/outline:\s*2px solid var\(--accent\)/);
    const submitFocus = ruleBody(".search-field__submit:focus-visible");
    expect(submitFocus).toMatch(/outline:\s*2px solid/);
    expect(submitFocus).toMatch(/outline-offset:\s*-\d+px/);
  });

  it("keeps the glossary summary focus ring inside its clipped panel", () => {
    const focus = ruleBody(".trust-section summary:focus-visible");
    expect(focus).toMatch(/outline:\s*2px solid var\(--accent\)/);
    expect(focus).toMatch(/outline-offset:\s*-\d+px/);
  });

  it("keeps the unmeasured-model disclosure focus ring inside its clipped panel", () => {
    const focus = ruleBody(".unmeasured-panel summary:focus-visible");
    expect(focus).toMatch(/outline:\s*2px solid var\(--accent\)/);
    expect(focus).toMatch(/outline-offset:\s*-4px/);
  });

  it("keeps glossary metadata on the passing semantic muted token", () => {
    const muted = token("ink-muted");
    const surface = token("surface");
    expect(muted).toBeDefined();
    expect(surface).toBeDefined();
    expect(contrast(muted!, surface!)).toBeGreaterThanOrEqual(4.5);

    const markup = renderToStaticMarkup(
      createElement(Glossary, { entries: [{ term: "KL", meaning: "Weight movement." }] }),
    );
    expect(markup).toContain("text-ink-muted");
    expect(markup).not.toContain("text-zinc-500");
  });

  it("uses a nested region for the featured passport instead of a complementary landmark", () => {
    const row = getTopRows(1)[0];
    expect(row).toBeDefined();
    const markup = renderToStaticMarkup(createElement(FeaturedModel, { row }));
    expect(markup).toContain('<section class="model-passport"');
    expect(markup).not.toContain("<aside");
  });

  it("describes verified provenance without implying independent verification", () => {
    const markup = renderToStaticMarkup(createElement(VerificationBadge, { verification: "verified" }));
    expect(markup).toContain("weights present");
    expect(markup).not.toContain(">verified<");
    expect(markup).toContain("not an independent evaluation");
    expect(markup).toContain("sr-only");
  });

  it("keeps mobile home, passport, result-row and footer evidence at 12px", () => {
    for (const selector of [
      ".data-strip .stat__label",
      ".data-strip .stat__hint",
      ".metric-legend",
      ".score-pill",
      ".model-passport__canonical",
      ".model-passport__facts dt",
      ".model-passport__repo",
      ".model-passport__author",
      ".model-passport__note",
      ".model-passport .badge",
      ".model-passport .metric__label",
      ".model-passport .metric__direction",
      ".recipe-results .recipe-secondary",
      ".recipe-results .recipe-result__rank",
      ".recipe-results .recipe-result__score > span",
      ".recipe-results .recipe-result__metrics dt",
      ".recipe-results .recipe-result__source",
      ".recipe-results .badge",
      ".family-tile > span",
      ".family-tile__score",
      ".breadcrumbs",
      ".footer-bottom",
    ]) {
      expect(ruleBodies(selector).some((body) => /font-size:\s*12px;/.test(body)), selector).toBe(true);
    }
  });

  it("gives the brand, menu toggle and footer navigation 44px targets", () => {
    expect(ruleBody(".brand")).toMatch(/min-height:\s*44px;/);
    expect(ruleBody(".menu-toggle")).toMatch(/width:\s*44px;/);
    expect(ruleBody(".menu-toggle")).toMatch(/height:\s*44px;/);
    expect(ruleBody(".footer-links a")).toMatch(/min-height:\s*44px;/);
    expect(ruleBody(".directory-search .field")).toMatch(/min-height:\s*44px;/);
  });

  it("keeps the home grid track from min-content overflow at tablet widths", () => {
    expect(ruleBody(".home")).toMatch(/grid-template-columns:\s*minmax\(0,\s*1fr\);/);
  });
});
