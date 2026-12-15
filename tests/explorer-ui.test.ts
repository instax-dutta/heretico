import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import LeaderboardPage from "@/app/leaderboard/page";
import ModelsPage from "@/app/models/page";
import { FilterBar } from "@/components/FilterBar";
import { LeaderboardExplorer } from "@/components/LeaderboardExplorer";
import { ModelExplorer } from "@/components/ModelExplorer";
import { Pagination } from "@/components/Pagination";
import { ResultSummary } from "@/components/ResultSummary";
import { getSnapshot, getTopRows } from "@/lib/dataset";
import type { Origin } from "@/lib/types";

const css = readFileSync(new URL("../src/app/globals.css", import.meta.url), "utf8");
const cssRules = Array.from(css.matchAll(/([^{}]+)\{([^{}]*)\}/g));

function model(overrides: Partial<Origin> = {}): Origin {
  return {
    id: "Qwen/Qwen3-4B",
    owner: "Qwen",
    name: "Qwen3-4B",
    displayName: "Qwen3-4B",
    family: "Qwen 3",
    familySlug: "qwen-3",
    paramsB: 4,
    paramsActiveB: null,
    sizeClass: "4-9b",
    moe: false,
    recipeCount: 3,
    rankedCount: 2,
    bestRecipeId: "qwen/recipe",
    bestScore: 99.99,
    bestKl: 0.01,
    bestRefusalRate: 0.1,
    verifiedRepoCount: 1,
    downloadsAllTime: 1234,
    downloads30d: 12,
    lastModified: "2026-01-01T00:00:00.000Z",
    linkStatus: "ok",
    ...overrides,
  };
}

function expectOrder(markup: string, markers: string[]) {
  let previous = -1;
  for (const marker of markers) {
    const index = markup.indexOf(marker);
    expect(index, `${marker} is missing`).toBeGreaterThan(-1);
    expect(index, `${marker} is out of order`).toBeGreaterThan(previous);
    previous = index;
  }
}

function ruleBodies(selector: string): string[] {
  return cssRules
    .filter((rule) => rule[1].split(",").map((entry) => entry.trim()).includes(selector))
    .map((rule) => rule[2]);
}

function ruleBody(selector: string): string {
  return ruleBodies(selector)[0] ?? "";
}

describe("shared explorer controls", () => {
  it("keeps primary controls visible and advanced controls in a native disclosure", () => {
    const markup = renderToStaticMarkup(
      createElement(FilterBar, {
        primary: createElement("input", { name: "q", "aria-label": "Search" }),
        advanced: createElement("input", { name: "kind", "aria-label": "Artifact type" }),
      }),
    );

    expect(markup).toContain("<details");
    expect(markup).toContain("Advanced filters");
    expect(markup.indexOf('name="q"')).toBeLessThan(markup.indexOf("<details"));
    expect(markup.indexOf("<details")).toBeLessThan(markup.indexOf('name="kind"'));
  });

  it("can disable filters until the full index is ready", () => {
    const markup = renderToStaticMarkup(
      createElement(FilterBar, {
        primary: createElement("input", { name: "q", "aria-label": "Search" }),
        advanced: createElement("input", { name: "kind", "aria-label": "Artifact type" }),
        disabled: true,
      }),
    );
    expect(markup).toMatch(/<fieldset[^>]*disabled=""/);
  });

  it("announces result counts and loading state politely", () => {
    const markup = renderToStaticMarkup(
      createElement(ResultSummary, {
        count: 3,
        singular: "model",
        plural: "models",
        total: 10,
        totalLabel: "with a Heretic conversion",
        loading: true,
        onReset: () => {},
        resetDisabled: false,
      }),
    );

    expect(markup).toContain('aria-live="polite"');
    expect(markup).toContain('aria-busy="true"');
    expect(markup).toContain("Loading full index");
    expect(markup).toContain("Reset filters");
    expect(markup).toContain("with a Heretic conversion");
  });

  it("names a failed full-index request and keeps the partial-result fallback explicit", () => {
    const markup = renderToStaticMarkup(
      createElement(ResultSummary, {
        count: 50,
        singular: "model",
        plural: "models",
        total: 1178,
        totalLabel: "with a Heretic conversion",
        loading: false,
        failed: true,
        onReset: () => {},
        resetDisabled: true,
      }),
    );
    expect(markup).toContain('aria-busy="false"');
    expect(markup).not.toContain("Loading full index");
    expect(markup).toContain("Full index unavailable");
    expect(markup).toContain("prerendered selection");
    expect(markup).toContain("filters are paused");
  });

  it.each([
    [1, 3, true, false],
    [2, 3, false, false],
    [3, 3, false, true],
  ])("disables the correct pagination direction on page %i", (page, pageCount, previous, next) => {
    const markup = renderToStaticMarkup(
      createElement(Pagination, { page, pageCount, onPageChange: () => {} }),
    );
    const buttons = Array.from(markup.matchAll(/<button\b([^>]*)>/g), (match) => match[1]);

    expect(markup).toContain('aria-label="Pagination"');
    expect(markup).toContain(`Page <strong>${page}</strong> of ${pageCount}`);
    expect(buttons[0].includes("disabled")).toBe(previous);
    expect(buttons[1].includes("disabled")).toBe(next);
    expect(markup).not.toMatch(/[←→↑↓]/);
  });
});

describe("explorer page composition", () => {
  it("explains the leaderboard and links to its compact glossary", () => {
    const markup = renderToStaticMarkup(createElement(LeaderboardPage));
    expect(markup).toContain("Compare published Heretic conversions by weight drift and remaining refusals.");
    expect(markup).toContain("One row is one ablation attempt");
    expect(markup).toContain('href="#glossary"');
  });

  it("uses the find-a-model promise and original-name helper", () => {
    const markup = renderToStaticMarkup(createElement(ModelsPage));
    expect(markup).toContain("Find a model");
    expect(markup).toContain("Search the original model you already run.");
    expect(markup).toContain("Search Qwen3-4B, not Qwen3-4B-Uncensored-Heretic.");
    expect(markup).toContain('href="#glossary"');
    expect(markup).not.toContain('class="eyebrow">Models<');
  });

  it("does not put a published-conversions kicker above the leaderboard H1", () => {
    const markup = renderToStaticMarkup(createElement(LeaderboardPage));
    expect(markup).not.toContain('class="eyebrow">Published conversions<');
  });

  it("renders leaderboard score traces and advanced filters without Unicode arrows", () => {
    const row = getTopRows(1)[0];
    const markup = renderToStaticMarkup(
      createElement(LeaderboardExplorer, {
        initialRows: [row],
        families: [],
        versions: [],
        total: 1,
        totalOrigins: 1,
      }),
    );

    expect(markup).toContain("Advanced filters");
    expect(markup).toMatch(/<fieldset[^>]*disabled=""/);
    expect(markup).not.toContain("Include unmeasured");
    expect(markup).toContain("metric metric--score metric--compact");
    expect(markup).toContain('aria-live="polite"');
    expect(markup).not.toMatch(/[←→↑↓]/);
  });

  it("shows equivalent model evidence in the desktop table and mobile row", () => {
    const origin = model();
    const markup = renderToStaticMarkup(
      createElement(ModelExplorer, { initialOrigins: [origin], families: [], total: 1 }),
    );
    const desktop = markup.slice(markup.indexOf('<div class="model-desktop'), markup.indexOf('<ol class="model-results"'));
    const mobile = markup.slice(markup.indexOf('<ol class="model-results"'));

    expectOrder(desktop, ["Model", "Family", "Params", "Best score", "KL", "Refusals", "Versions", "Downloads"]);
    expectOrder(mobile, [
      origin.displayName,
      origin.family,
      "Best score",
      "99.99",
      "<dt>Params</dt><dd>4B</dd>",
      "<dt>KL</dt><dd>0.010</dd>",
      "<dt>Refusals</dt><dd>10%</dd>",
      "<dt>Versions</dt><dd>3</dd>",
      "<dt>Downloads</dt><dd>1.2K</dd>",
    ]);
  });

  it("shows no verified best for a measured model without labelling it unmeasured", () => {
    const origin = getSnapshot().origins.find(
      (candidate) => candidate.bestScore === null && candidate.rankedCount > 0,
    )!;
    expect(origin).toBeDefined();
    const markup = renderToStaticMarkup(
      createElement(ModelExplorer, { initialOrigins: [origin], families: [], total: 1 }),
    );
    expect(origin.bestScore).toBeNull();
    expect(origin.rankedCount).toBeGreaterThan(0);
    expect(markup).toContain("no verified best");
    expect(markup).not.toContain(">unmeasured<");
  });

  it("gives an empty model search recovery copy and a reset action", () => {
    const markup = renderToStaticMarkup(
      createElement(ModelExplorer, { initialOrigins: [], families: [], total: 0 }),
    );
    expect(markup).toContain("No model matches that search.");
    expect(markup).toContain("Uncensored, Heretic, GGUF or Instruct");
    expect(markup).toContain("Reset filters");
  });
});

describe("explorer layout contracts", () => {
  it("keeps explorer rows through tablet widths so the sticky header stays in the viewport", () => {
    const compactCss = css.replace(/\s+/g, " ");
    expect(compactCss).toContain(
      "@media (min-width: 721px) and (max-width: 1023px) { .recipe-desktop--explorer { display: none; }",
    );
    expect(compactCss).toContain(
      "@media (min-width: 721px) and (max-width: 1023px) { .recipe-desktop--explorer { display: none; } .recipe-results--explorer { display: grid; }",
    );
    expect(compactCss).not.toContain(".recipe-desktop--explorer .recipe-table th { top: 0;");
    expect(compactCss).toContain(
      "@media (min-width: 1024px) { .recipe-desktop--explorer { display: block; }",
    );
    expect(compactCss).toContain(
      "@media (min-width: 721px) { .recipe-desktop { display: block; }",
    );
  });

  it("keeps new explorer metadata at 12px while dense desktop ids stay compact", () => {
    for (const selector of [
      ".page-header p.page-header__helper",
      ".filter-field",
      ".per-page",
      ".pagination__status",
      ".model-result__id",
      ".model-result__family",
      ".model-result__score > span",
      ".model-result__score .badge",
      ".model-result__metrics dt",
      ".recipe-results--explorer .recipe-secondary",
      ".recipe-results--explorer .recipe-result__rank",
      ".recipe-results--explorer .recipe-result__score > span",
      ".recipe-results--explorer .recipe-result__metrics dt",
      ".recipe-results--explorer .recipe-result__source",
      ".recipe-results--explorer .badge",
    ]) {
      expect(ruleBody(selector), selector).toMatch(/font-size:\s*12px;/);
    }
    expect(ruleBody(".model-table .model-secondary")).toMatch(/font-size:\s*10px;/);
  });

  it("gives model filters four primary columns and a full-width advanced control", () => {
    const markup = renderToStaticMarkup(
      createElement(ModelExplorer, { initialOrigins: [model()], families: [], total: 1 }),
    );
    expect(markup).toContain("filter-bar filter-bar--models");
    expect(ruleBody(".filter-bar--models .filter-bar__primary")).toMatch(
      /grid-template-columns:\s*repeat\(4, minmax\(0, 1fr\)\);/,
    );
    expect(ruleBody(".filter-bar--models .filter-bar__advanced-fields")).toMatch(
      /grid-template-columns:\s*minmax\(0, 1fr\);/,
    );
    expect(ruleBody(".filter-bar--models .filter-bar__advanced-fields > .filter-checkbox")).toMatch(
      /grid-column:\s*1 \/ -1;/,
    );
    expect(ruleBody(".filter-bar--models .filter-field--search")).toMatch(/grid-column:\s*auto;/);
  });

  it("pairs mobile primary filters in two columns with search full width", () => {
    const compactCss = css.replace(/\s+/g, " ");
    expect(compactCss).toMatch(
      /@media \(max-width: 720px\) \{\s*\.site-shell \{[^}]*\}\s*\.filter-bar__primary,\s*\.filter-bar__advanced-fields,\s*\.filter-bar--models \.filter-bar__primary,\s*\.filter-bar--models \.filter-bar__advanced-fields \{\s*grid-template-columns: minmax\(0, 1fr\) minmax\(0, 1fr\);/,
    );
    expect(compactCss).toMatch(
      /@media \(max-width: 720px\)[\s\S]*?\.filter-field--search \{\s*grid-column: 1 \/ -1;/,
    );
    expect(compactCss).toMatch(
      /@media \(max-width: 720px\)[\s\S]*?\.filter-bar--models \.filter-field--search \{\s*grid-column: 1 \/ -1;/,
    );
    expect(compactCss).not.toMatch(
      /\.filter-bar--models \.filter-bar__primary > \.filter-field:last-child\s*\{[^}]*grid-column:\s*1 \/ -1;/,
    );
    expect(ruleBody(".filter-field .field")).toMatch(/min-height:\s*44px;/);
    expect(ruleBody(".filter-checkbox")).toMatch(/min-height:\s*44px;/);
  });

  it("validates both origins and recipes before the leaderboard index is ready", () => {
    const source = readFileSync(
      new URL("../src/components/LeaderboardExplorer.tsx", import.meta.url),
      "utf8",
    );
    expect(source).toContain(
      "readClientIndex(response, { origins: totalOrigins, recipes: total })",
    );
  });

  it("keeps sticky recipe headers and swaps desktop tables for mobile rows", () => {
    expect(css).toMatch(/\.recipe-desktop--explorer \.recipe-table th\s*\{[^}]*position:\s*sticky;/);
    expect(css).toMatch(/\.model-desktop\s*\{[^}]*display:\s*none;/);
    expect(css).toMatch(/\.model-results\s*\{[^}]*display:\s*grid;/);
    expect(css).toMatch(/@media\s*\(min-width:\s*900px\)\s*\{[^}]*\.model-desktop\s*\{[^}]*display:\s*block;/);
  });

  it("removes legacy zinc utilities from the redesigned explorer source", () => {
    for (const file of ["LeaderboardExplorer.tsx", "ModelExplorer.tsx"]) {
      const source = readFileSync(new URL(`../src/components/${file}`, import.meta.url), "utf8");
      expect(source, file).not.toContain("text-zinc-");
      expect(source, file).not.toContain("border-zinc-");
      expect(source, file).not.toContain("bg-zinc-");
    }
  });

  it("preserves the explorers' URL and static-export boundaries", () => {
    const leaderboard = readFileSync(
      new URL("../src/components/LeaderboardExplorer.tsx", import.meta.url),
      "utf8",
    );
    const models = readFileSync(new URL("../src/components/ModelExplorer.tsx", import.meta.url), "utf8");

    expect(leaderboard).toContain("history.replaceState");
    expect(models).not.toContain("history.replaceState");
    for (const source of [leaderboard, models]) {
      expect(source).not.toContain("useSearchParams");
      expect(source).not.toContain("next/link");
      expect(source).not.toContain("@/lib/dataset");
    }
  });
});
