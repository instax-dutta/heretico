"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowDown, ArrowUp, MagnifyingGlass } from "@phosphor-icons/react";
import {
  buildLeaderboardRows,
  DEFAULT_QUERY,
  parseQuery,
  queryToSearchParams,
  runQuery,
  type LeaderboardQuery,
  type LeaderboardRow,
  type SortKey,
} from "@/lib/query";
import { SIZE_CLASSES } from "@/lib/naming";
import { queryForIndex, readClientIndex, type IndexLoadStatus } from "@/lib/explorer";
import { FilterBar } from "./FilterBar";
import { Pagination } from "./Pagination";
import { RecipeTable } from "./RecipeTable";
import { ResultSummary } from "./ResultSummary";
import { MetricLegend } from "./ui";

const FORMATS = ["gguf", "safetensors", "mlx", "fp8", "nvfp4", "awq", "gptq", "exl", "lora"];
const KINDS = [
  { value: "heretic", label: "Direct conversion" },
  { value: "quant", label: "Quantized artifact" },
  { value: "finetune", label: "Finetune of a conversion" },
  { value: "merge", label: "Merge" },
  { value: "lora", label: "LoRA" },
];
const SORTS: { value: SortKey; label: string }[] = [
  { value: "score", label: "Score" },
  { value: "kl", label: "KL divergence" },
  { value: "refusals", label: "Refusal rate" },
  { value: "downloads", label: "Downloads" },
  { value: "params", label: "Parameters" },
  { value: "newest", label: "Newest" },
  { value: "model", label: "Model name" },
];

export function LeaderboardExplorer({
  initialRows,
  families,
  versions,
  total,
  totalOrigins,
}: {
  initialRows: LeaderboardRow[];
  families: { slug: string; label: string }[];
  versions: string[];
  total: number;
  totalOrigins: number;
}) {
  const [requested, setRequested] = useState<LeaderboardQuery>(DEFAULT_QUERY);
  const [rows, setRows] = useState<LeaderboardRow[] | null>(null);
  const [status, setStatus] = useState<IndexLoadStatus>("loading");
  const query = queryForIndex(status, requested, DEFAULT_QUERY);

  useEffect(() => {
    // The URL is external state in a static export. Applying it after mount is
    // what keeps the prerendered first page and the hydrated page identical.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setRequested(parseQuery(new URLSearchParams(window.location.search)));
    let cancelled = false;
    fetch("/data/index.json")
      .then((response) => readClientIndex(response, { origins: totalOrigins, recipes: total }))
      .then((index) => {
        if (cancelled) return;
        setRows(buildLeaderboardRows(index));
        setStatus("ready");
      })
      .catch(() => {
        if (!cancelled) setStatus("failed");
      });
    return () => {
      cancelled = true;
    };
  }, [total, totalOrigins]);

  function update(next: LeaderboardQuery) {
    if (status !== "ready") return;
    setRequested(next);
    const params = queryToSearchParams(next).toString();
    window.history.replaceState(null, "", params ? `?${params}` : window.location.pathname);
  }

  function patch(part: Partial<LeaderboardQuery>) {
    update({ ...query, ...part, page: part.page ?? 1 });
  }

  const source = rows ?? initialRows;
  const result = useMemo(() => runQuery(source, query), [source, query]);
  const resetDisabled = queryToSearchParams(query).toString() === "";

  return (
    <div className="explorer" data-index-state={status}>
      <FilterBar
        disabled={status !== "ready"}
        primary={
          <>
            <label className="filter-field filter-field--search">
              Search
              <input
                type="search"
                autoComplete="off"
                value={query.q}
                onChange={(event) => patch({ q: event.target.value })}
                placeholder="Model, owner or repository"
                className="field"
              />
            </label>

            <label className="filter-field">
              Family
              <select
                value={query.family}
                onChange={(event) => patch({ family: event.target.value })}
                className="field"
              >
                <option value="">All families</option>
                {families.map((family) => (
                  <option key={family.slug} value={family.slug}>
                    {family.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="filter-field">
              Parameters
              <select
                value={query.size}
                onChange={(event) => patch({ size: event.target.value })}
                className="field"
              >
                <option value="">Any size</option>
                {SIZE_CLASSES.filter((size) => size.key !== "unknown").map((size) => (
                  <option key={size.key} value={size.key}>
                    {size.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="filter-field">
              Format
              <select
                value={query.format}
                onChange={(event) => patch({ format: event.target.value })}
                className="field"
              >
                <option value="">Any format</option>
                {FORMATS.map((format) => (
                  <option key={format} value={format}>
                    {format.toUpperCase()}
                  </option>
                ))}
              </select>
            </label>

            <div className="filter-field">
              <span>Sort</span>
              <div className="sort-control">
                <select
                  value={query.sort}
                  onChange={(event) => {
                    const sort = event.target.value as SortKey;
                    const dir =
                      sort === "kl" || sort === "refusals" || sort === "params" || sort === "model"
                        ? "asc"
                        : "desc";
                    update({ ...query, sort, dir, page: 1 });
                  }}
                  className="field"
                  aria-label="Sort conversions"
                >
                  {SORTS.map((sort) => (
                    <option key={sort.value} value={sort.value}>
                      {sort.label}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  className="icon-button"
                  onClick={() => patch({ dir: query.dir === "asc" ? "desc" : "asc" })}
                  aria-label={
                    query.dir === "asc" ? "Switch to descending order" : "Switch to ascending order"
                  }
                  title={query.dir === "asc" ? "Switch to descending order" : "Switch to ascending order"}
                >
                  {query.dir === "asc" ? (
                    <ArrowUp size={16} weight="bold" aria-hidden="true" />
                  ) : (
                    <ArrowDown size={16} weight="bold" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>
          </>
        }
        advanced={
          <>
            <label className="filter-field">
              Artifact type
              <select
                value={query.kind}
                onChange={(event) => patch({ kind: event.target.value })}
                className="field"
              >
                <option value="">Any type</option>
                {KINDS.map((kind) => (
                  <option key={kind.value} value={kind.value}>
                    {kind.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="filter-field">
              Heretic version
              <select
                value={query.version}
                onChange={(event) => patch({ version: event.target.value })}
                className="field"
              >
                <option value="">Any version</option>
                {versions.map((version) => (
                  <option key={version} value={version}>
                    v{version}
                  </option>
                ))}
              </select>
            </label>

            <label className="filter-field">
              Minimum downloads
              <input
                type="number"
                min={0}
                step={100}
                value={query.minDownloads}
                onChange={(event) => patch({ minDownloads: Number(event.target.value) || 0 })}
                className="field"
              />
            </label>

            <div className="filter-bar__checks">
              <label className="filter-checkbox">
                <input
                  type="checkbox"
                  checked={query.hasBenchmarks}
                  onChange={(event) => patch({ hasBenchmarks: event.target.checked })}
                />
                Has benchmarks
              </label>
            </div>
          </>
        }
      />

      <ResultSummary
        count={result.total}
        singular={query.rankedOnly ? "measured conversion" : "conversion"}
        plural={query.rankedOnly ? "measured conversions" : "conversions"}
        total={total}
        totalLabel="conversion attempts"
        loading={status === "loading"}
        failed={status === "failed"}
        onReset={() => update({ ...DEFAULT_QUERY })}
        resetDisabled={resetDisabled}
      >
        <label className="per-page">
          Per page
          <select
            value={query.perPage}
            disabled={status !== "ready"}
            onChange={(event) => patch({ perPage: Number(event.target.value) })}
            className="field"
          >
            {[25, 50, 100, 200].map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </label>
      </ResultSummary>

      <section
        className="explorer-results"
        aria-label="Leaderboard results"
        aria-busy={status === "loading"}
      >
        {result.rows.length > 0 ? (
          <>
            <RecipeTable rows={result.rows} showScoreBars />
            <MetricLegend />
          </>
        ) : (
          <div className="empty-state">
            <MagnifyingGlass size={28} weight="duotone" aria-hidden="true" />
            <h2>No conversion matches these filters.</h2>
            <p>Try a broader model name or reset the filters.</p>
            <button type="button" className="button-secondary" onClick={() => update({ ...DEFAULT_QUERY })}>
              Reset filters
            </button>
          </div>
        )}
      </section>

      {status === "ready" ? (
        <Pagination
          page={result.page}
          pageCount={result.pageCount}
          onPageChange={(page) => patch({ page })}
        />
      ) : null}
    </div>
  );
}
