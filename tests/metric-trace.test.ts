import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MetricTrace } from "@/components/MetricTrace";
import { klTracePercent, refusalTracePercent, scoreTracePercent } from "@/lib/metric-trace";

describe("klTracePercent", () => {
  it.each([
    [null, null],
    [Number.NaN, null],
    [-1, null],
    [0, 0],
    [10, 100],
    [1000, 100],
    [Number.MAX_VALUE, 100],
    [Number.POSITIVE_INFINITY, null],
    [Number.NEGATIVE_INFINITY, null],
  ])("maps %s to %s on the bounded logarithmic track", (value, expected) => {
    expect(klTracePercent(value)).toBe(expected);
  });

  it("keeps small positive values visible on the logarithmic track", () => {
    expect(klTracePercent(1)).toBeCloseTo(28.9, 1);
    expect(klTracePercent(Number.MIN_VALUE)).toBeGreaterThan(0);
  });

  it("states the KL 10 cap and marks values above it without changing the printed value", () => {
    const markup = renderToStaticMarkup(createElement(MetricTrace, { metric: "kl", value: 12.5 }));
    expect(markup).toContain("bar caps at KL 10");
    expect(markup).toContain("12.50");
    expect(markup).toContain("over cap");
    expect(markup).toContain('style="width:100%"');
  });

  it("does not mark a value exactly at the cap as over it", () => {
    const markup = renderToStaticMarkup(createElement(MetricTrace, { metric: "kl", value: 10 }));
    expect(markup).toContain("10.00");
    expect(markup).not.toContain("over cap");
  });
});

describe("refusalTracePercent", () => {
  it.each([
    [null, 100, null],
    [1, null, null],
    [Number.NaN, 100, null],
    [1, Number.NaN, null],
    [-1, 100, null],
    [1, 0, null],
    [1, -1, null],
    [101, 100, null],
    [Number.POSITIVE_INFINITY, 100, null],
    [Number.NEGATIVE_INFINITY, 100, null],
    [1, Number.POSITIVE_INFINITY, null],
    [Number.MAX_VALUE, 1, null],
    [Number.MAX_VALUE, Number.MAX_VALUE, 100],
    [0, 100, 0],
    [1, 4, 25],
    [100, 100, 100],
  ])("maps %s of %s to %s without inventing a rate", (refusals, total, expected) => {
    expect(refusalTracePercent(refusals, total)).toBe(expected);
  });

  it("keeps a tiny valid refusal percentage finite and non-zero", () => {
    const percent = refusalTracePercent(1, Number.MAX_VALUE);
    expect(Number.isFinite(percent)).toBe(true);
    expect(percent).toBeGreaterThan(0);
  });
});

describe("scoreTracePercent", () => {
  it.each([
    [null, null],
    [Number.NaN, null],
    [-1, null],
    [0, 0],
    [92.5, 92.5],
    [100, 100],
    [150, 100],
    [Number.MAX_VALUE, 100],
    [Number.POSITIVE_INFINITY, null],
    [Number.NEGATIVE_INFINITY, null],
  ])("maps %s to %s on the bounded score track", (value, expected) => {
    expect(scoreTracePercent(value)).toBe(expected);
  });
});
