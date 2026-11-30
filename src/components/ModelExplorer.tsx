"use client";

import { useEffect, useMemo, useState } from "react";
import { MagnifyingGlass } from "@phosphor-icons/react";
import { SIZE_CLASSES } from "@/lib/naming";
import {
  formatCompact,
  formatKl,
  formatParams,
  formatPercent,
  formatScore,
  originHref,
  familyHref,
} from "@/lib/format";
import { filterBySearch, paginate } from "@/lib/directory";
import {
  originHasMeasurements,
  queryForIndex,
  readClientIndex,
  type IndexLoadStatus,
} from "@/lib/explorer";
import type { Family, Origin } from "@/lib/types";
import { FilterBar } from "./FilterBar";
import { Pagination } from "./Pagination";
import { ResultSummary } from "./ResultSummary";
import { Badge, ScorePill } from "./ui";

type SortKey = "score" | "name" | "params" | "downloads";
type ModelQuery = {
  q: string;
  family: string;
  size: string;
  rankedOnly: boolean;
  sort: SortKey;
  page: number;
};

const DEFAULT_MODEL_QUERY: ModelQuery = {
  q: "",
  family: "",
  size: "",
  rankedOnly: false,
  sort: "score",
  page: 1,
};

function ModelScore({ origin }: { origin: Origin }) {
  if (!originHasMeasurements(origin)) return <Badge tone="warn">unmeasured</Badge>;
  return origin.bestScore !== null ? (
    <ScorePill score={origin.bestScore} />
  ) : (
    <Badge tone="warn">no verified best</Badge>
  );
}

export function ModelExplorer({
  initialOrigins,
  families,
  total,
}: {
  initialOrigins: Origin[];
  families: { slug: string; label: string }[];
  total: number;
}) {
  const [origins, setOrigins] = useState<Origin[] | null>(null);
  const [status, setStatus] = useState<IndexLoadStatus>("loading");
  const [requested, setRequested] = useState<ModelQuery>(DEFAULT_MODEL_QUERY);
  const query = queryForIndex(status, requested, DEFAULT_MODEL_QUERY);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    // URL state is external; applying it after mount keeps hydration stable.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setRequested({
      ...DEFAULT_MODEL_QUERY,
      q: params.get("q") ?? "",
      family: params.get("family") ?? "",
      size: params.get("size") ?? "",
    });
    let cancelled = false;
    fetch("/data/index.json")
      .then((response) => readClientIndex(response, { origins: total }))
      .then((index) => {
        if (cancelled) return;
        setOrigins(index.origins);
        setStatus("ready");
      })
      .catch(() => {
        if (!cancelled) setStatus("failed");
      });
    return () => {
      cancelled = true;
    };
  }, [total]);

  const source = origins ?? initialOrigins;
  const filtered = useMemo(() => {
    const list = filterBySearch(
      source,
      query.q,
      (origin) => `${origin.id} ${origin.name} ${origin.owner}`,
    ).filter((origin) => {
      if (query.family && origin.familySlug !== query.family) return false;
      if (query.size && origin.sizeClass !== query.size) return false;
      if (query.rankedOnly && !originHasMeasurements(origin)) return false;
      return true;
    });
    return list.sort((a, b) => {
      switch (query.sort) {
        case "name":
          return a.displayName.localeCompare(b.displayName) || a.id.localeCompare(b.id);
        case "params":
          return (a.paramsB ?? Infinity) - (b.paramsB ?? Infinity);
        case "downloads":
          return b.downloadsAllTime - a.downloadsAllTime;
        default:
          return (b.bestScore ?? -1) - (a.bestScore ?? -1) || b.downloadsAllTime - a.downloadsAllTime;
      }
    });
  }, [source, query]);

  const result = paginate(filtered, query.page, 50);
  const resetDisabled =
    query.q === "" &&
    query.family === "" &&
    query.size === "" &&
    !query.rankedOnly &&
    query.sort === "score" &&
    query.page === 1;

  function patch(part: Partial<ModelQuery>) {
    if (status !== "ready") return;
    setRequested((current) => ({ ...current, ...part, page: part.page ?? 1 }));
  }

  function reset() {
    setRequested(DEFAULT_MODEL_QUERY);
  }

  return (
    <div className="explorer" data-index-state={status}>
      <FilterBar
        variant="models"
        disabled={status !== "ready"}
        primary={
          <>
            <label className="filter-field filter-field--search">
              Search model
              <input
                type="search"
                autoComplete="off"
                value={query.q}
                onChange={(event) => patch({ q: event.target.value })}
                placeholder="The original model, e.g. Qwen3-4B"
                className="field"
              />
            </label>

            <label className="filter-field">
              Parameters
              <select
                value={query.size}
                onChange={(event) => patch({ size: event.target.value })}
                className="field"
              >
                <option value="">Any size</option>
                {SIZE_CLASSES.filter((entry) => entry.key !== "unknown").map((entry) => (
                  <option key={entry.key} value={entry.key}>
                    {entry.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="filter-field">
              Sort
              <select
                value={query.sort}
                onChange={(event) => patch({ sort: event.target.value as SortKey })}
                className="field"
              >
                <option value="score">Best score</option>
                <option value="name">Name</option>
                <option value="params">Parameters</option>
                <option value="downloads">Downloads</option>
              </select>
            </label>

            <label className="filter-field">
              Family
              <select
                value={query.family}
                onChange={(event) => patch({ family: event.target.value })}
                className="field"
              >
                <option value="">All families</option>
                {families.map((entry) => (
                  <option key={entry.slug} value={entry.slug}>
                    {entry.label}
                  </option>
                ))}
              </select>
            </label>
          </>
        }
        advanced={
          <label className="filter-checkbox">
            <input
              type="checkbox"
              checked={query.rankedOnly}
              onChange={(event) => patch({ rankedOnly: event.target.checked })}
            />
            Measured versions only
          </label>
        }
      />

      <ResultSummary
        count={result.total}
        singular="model"
        plural="models"
        total={total}
        totalLabel="with a Heretic conversion"
        loading={status === "loading"}
        failed={status === "failed"}
        onReset={reset}
        resetDisabled={resetDisabled}
      />

      <section
        className="explorer-results"
        aria-label="Model results"
        aria-busy={status === "loading"}
      >
        {status === "loading" && result.total === 0 && total > 0 ? (
          <div className="empty-state">
            <p>Loading the full model index…</p>
          </div>
        ) : result.items.length > 0 ? (
          <>
            <div className="model-desktop table-shell">
              <table className="model-table">
                <caption className="sr-only">Canonical models with Heretic conversions</caption>
                <thead>
                  <tr>
                    <th scope="col">Model</th>
                    <th scope="col">Family</th>
                    <th scope="col" className="model-number">Params</th>
                    <th scope="col" className="model-number">Best score</th>
                    <th scope="col" className="model-number">KL</th>
                    <th scope="col" className="model-number">Refusals</th>
                    <th scope="col" className="model-number">Versions</th>
                    <th scope="col" className="model-number">Downloads</th>
                  </tr>
                </thead>
                <tbody>
                  {result.items.map((origin) => (
                    <tr key={origin.id}>
                      <td>
                        <a href={originHref(origin.id)} title={origin.id}>
                          {origin.displayName}
                        </a>
                        <span className="model-secondary">{origin.id}</span>
                      </td>
                      <td>
                        <a href={familyHref(origin.familySlug)}>{origin.family}</a>
                      </td>
                      <td className="model-number">
                        {formatParams(origin.paramsB, origin.paramsActiveB, origin.moe)}
                      </td>
                      <td className="model-number">
                        <ModelScore origin={origin} />
                      </td>
                      <td className="model-number">{formatKl(origin.bestKl)}</td>
                      <td className="model-number">{formatPercent(origin.bestRefusalRate, 0)}</td>
                      <td className="model-number">{origin.recipeCount}</td>
                      <td className="model-number model-secondary">
                        {formatCompact(origin.downloadsAllTime)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <ol className="model-results" aria-label="Models">
              {result.items.map((origin) => (
                <li className="model-result" key={origin.id}>
                  <div className="model-result__top">
                    <div className="model-result__identity">
                      <a href={originHref(origin.id)}>{origin.displayName}</a>
                      <span className="model-result__id">{origin.id}</span>
                      <a className="model-result__family" href={familyHref(origin.familySlug)}>
                        {origin.family}
                      </a>
                    </div>
                    <div className="model-result__score">
                      <span>Best score</span>
                      <ModelScore origin={origin} />
                    </div>
                  </div>

                  <dl className="model-result__metrics">
                    <div>
                      <dt>Params</dt>
                      <dd>{formatParams(origin.paramsB, origin.paramsActiveB, origin.moe)}</dd>
                    </div>
                    <div>
                      <dt>KL</dt>
                      <dd>{formatKl(origin.bestKl)}</dd>
                    </div>
                    <div>
                      <dt>Refusals</dt>
                      <dd>{formatPercent(origin.bestRefusalRate, 0)}</dd>
                    </div>
                    <div>
                      <dt>Versions</dt>
                      <dd>{origin.recipeCount}</dd>
                    </div>
                    <div>
                      <dt>Downloads</dt>
                      <dd>{formatCompact(origin.downloadsAllTime)}</dd>
                    </div>
                  </dl>
                </li>
              ))}
            </ol>
          </>
        ) : (
          <div className="empty-state">
            <MagnifyingGlass size={28} weight="duotone" aria-hidden="true" />
            <h2>No model matches that search.</h2>
            <p>Try the original name without suffixes such as Uncensored, Heretic, GGUF or Instruct.</p>
            <button type="button" className="button-secondary" onClick={reset}>
              Reset filters
            </button>
          </div>
        )}
      </section>

      {status === "ready" && result.pageCount > 1 ? (
        <Pagination page={result.page} pageCount={result.pageCount} onPageChange={(page) => patch({ page })} />
      ) : null}
    </div>
  );
}

export type FamilyDirectoryEntry = Family & { topReportedScore: number | null };
export type ModelDirectoryEntry = Pick<
  Origin,
  "id" | "displayName" | "owner" | "paramsB" | "paramsActiveB" | "moe"
>;

export function FamilyExplorer({ families }: { families: FamilyDirectoryEntry[] }) {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const filtered = useMemo(
    () => filterBySearch(families, query, (family) => `${family.label} ${family.slug}`),
    [families, query],
  );
  const result = paginate(filtered, page);

  return (
    <div className="directory-explorer">
      <label className="directory-search">
        Search families
        <input
          type="search"
          className="field"
          autoComplete="off"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setPage(1);
          }}
          placeholder="Qwen, Gemma, Llama…"
        />
      </label>
      <p className="directory-summary" aria-live="polite">
        {result.total} {result.total === 1 ? "family" : "families"}
      </p>

      {result.items.length > 0 ? (
        <ol className="family-directory" aria-label="Model families">
          {result.items.map((family) => (
            <li key={family.slug}>
              <a className="family-row" href={familyHref(family.slug)}>
                <div className="family-row__identity">
                  <strong>{family.label}</strong>
                  <span>{family.originCount} models</span>
                </div>
                <dl className="family-row__facts">
                  <div>
                    <dt>Measured</dt>
                    <dd>{family.rankedRecipeCount} ranked conversions</dd>
                  </div>
                  <div>
                    <dt>Top reported score</dt>
                    <dd className="family-row__score">{formatScore(family.topReportedScore, 2)}</dd>
                  </div>
                  <div className="family-row__downloads">
                    <dt>Downloads</dt>
                    <dd>{formatCompact(family.downloadsAllTime)}</dd>
                  </div>
                </dl>
              </a>
            </li>
          ))}
        </ol>
      ) : (
        <div className="empty-state">
          <h2>No family matches that search.</h2>
          <p>Try a broader model line such as Qwen, Gemma or Llama.</p>
          <button type="button" className="button-secondary" onClick={() => setQuery("")}>
            Reset search
          </button>
        </div>
      )}

      {result.pageCount > 1 ? (
        <Pagination page={result.page} pageCount={result.pageCount} onPageChange={setPage} />
      ) : null}
    </div>
  );
}

export function FamilyModels({ measured }: { measured: ModelDirectoryEntry[] }) {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const filtered = useMemo(
    () => filterBySearch(measured, query, (origin) => `${origin.displayName} ${origin.id} ${origin.owner}`),
    [measured, query],
  );
  const result = paginate(filtered, page);

  if (measured.length === 0) {
    return <p className="directory-summary">No measured models in this family</p>;
  }

  return (
    <div className="directory-explorer">
      <label className="directory-search">
        Search models in this family
        <input
          type="search"
          className="field"
          autoComplete="off"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setPage(1);
          }}
          placeholder="Original model name"
        />
      </label>
      <p className="directory-summary" aria-live="polite">
        {result.total} measured {result.total === 1 ? "model" : "models"}
      </p>

      {result.items.length > 0 ? (
        <ol className="model-directory" aria-label="Measured models in this family">
          {result.items.map((origin) => (
            <li key={origin.id}>
              <a href={originHref(origin.id)}>
                <div>
                  <strong>{origin.displayName}</strong>
                  <span className="model-directory__id">{origin.id}</span>
                </div>
                <span className="model-directory__params">
                  {formatParams(origin.paramsB, origin.paramsActiveB, origin.moe)}
                </span>
              </a>
            </li>
          ))}
        </ol>
      ) : (
        <div className="empty-state">
          <h2>No measured model matches that search.</h2>
          <button type="button" className="button-secondary" onClick={() => setQuery("")}>
            Reset search
          </button>
        </div>
      )}

      {result.pageCount > 1 ? (
        <Pagination page={result.page} pageCount={result.pageCount} onPageChange={setPage} />
      ) : null}
    </div>
  );
}
