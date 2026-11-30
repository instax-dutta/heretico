import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { RecipeTable } from "@/components/RecipeTable";
import { ScorePill } from "@/components/ui";
import { getTopRows } from "@/lib/dataset";

function rowWithScore() {
  const row = getTopRows(1)[0];
  return { ...row, recipe: { ...row.recipe, score: 99.99 } };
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

describe("recipe evidence presentation", () => {
  it("preserves two-decimal score evidence in ScorePill", () => {
    const markup = renderToStaticMarkup(createElement(ScorePill, { score: 99.99 }));
    expect(markup).toContain("99.99");
    expect(markup).not.toContain("100.0");
  });

  it.each([60, 90, 99.99])("uses signal orange for a score of %s", (score) => {
    const markup = renderToStaticMarkup(createElement(ScorePill, { score }));
    expect(markup).toContain("badge--accent");
    expect(markup).not.toContain("badge--good");
    expect(markup).not.toContain("badge--warn");
    expect(markup).not.toContain("badge--neutral");
  });

  it("preserves the same score precision in desktop and mobile rows", () => {
    const markup = renderToStaticMarkup(createElement(RecipeTable, { rows: [rowWithScore()] }));
    expect(markup.match(/99\.99/g)).toHaveLength(2);
    expect(markup).not.toContain("100.0");
  });

  it("does not present an unranked zero as a measured score when bars are enabled", () => {
    const row = rowWithScore();
    const markup = renderToStaticMarkup(
      createElement(RecipeTable, {
        rows: [{ ...row, recipe: { ...row.recipe, score: 0 } }],
        showScoreBars: true,
      }),
    );
    expect(markup).not.toContain(">0.00<");
    expect(markup.match(/>—</g)).toHaveLength(2);
  });

  it("aligns desktop and mobile reading order around score and metrics", () => {
    const row = rowWithScore();
    const markup = renderToStaticMarkup(createElement(RecipeTable, { rows: [row] }));
    const desktop = markup.slice(
      markup.indexOf('<div class="recipe-desktop">'),
      markup.indexOf('<ol class="recipe-results"'),
    );
    const mobile = markup.slice(markup.indexOf('<ol class="recipe-results"'));

    const headers = Array.from(desktop.matchAll(/<th\b[^>]*>([\s\S]*?)<\/th>/g), (match) =>
      match[1].replace(/<[^>]*>/g, "").trim(),
    );
    expect(headers.slice(0, 7)).toEqual([
      "#",
      "Model",
      "Score",
      "Params",
      "KL",
      "Refusals",
      "Evidence",
    ]);
    expectOrder(mobile, [
      row.origin.displayName,
      "Score",
      "Params",
      "KL",
      "Refusals",
      "weights present",
    ]);
  });
});
