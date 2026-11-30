"use client";

import { useEffect, useMemo, useState } from "react";
import { MagnifyingGlass } from "@phosphor-icons/react";
import { SIZE_CLASSES } from "@/lib/naming";
import {
  formatCompact,
  formatKl,
  formatParams,
  formatPercent,
  originHref,
  familyHref,
} from "@/lib/format";
import type { ClientIndex } from "@/lib/query";
import type { Origin } from "@/lib/types";
import { FilterBar } from "./FilterBar";
import { Pagination } from "./Pagination";
import { ResultSummary } from "./ResultSummary";
import { Badge, ScorePill } from "./ui";

type SortKey = "score" | "name" | "params" | "downloads";

const PER_PAGE = 50;

function ModelScore({ origin }: { origin: Origin }) {
  return origin.bestScore !== null ? (
    <ScorePill score={origin.bestScore} />
  ) : (
    <Badge tone="warn">unmeasured</Badge>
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
  const [q, setQ] = useState("");
  const [family, setFamily] = useState("");
  const [size, setSize] = useState("");
  const [rankedOnly, setRankedOnly] = useState(false);
  const [sort, setSort] = useState<SortKey>("score");
  const [page, setPage] = useState(1);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    // URL state is external; applying it after mount keeps hydration stable.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setQ(params.get("q") ?? "");
    setFamily(params.get("family") ?? "");
    setSize(params.get("size") ?? "");
    let cancelled = false;
    fetch("/data/index.json")
      .then((response) => response.json() as Promise<ClientIndex>)
      .then((index) => {
        if (!cancelled) setOrigins(index.origins);
      })
      .catch(() => {
        /* keep the prerendered list */
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const source = origins ?? initialOrigins;

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const list = source.filter((origin) => {
      if (family && origin.familySlug !== family) return false;
      if (size && origin.sizeClass !== size) return false;
      if (rankedOnly && origin.bestScore === null) return false;
      if (!needle) return true;
      return `${origin.id} ${origin.name} ${origin.owner}`.toLowerCase().includes(needle);
    });
    return list.sort((a, b) => {
      switch (sort) {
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
  }, [source, q, family, size, rankedOnly, sort]);

  // One table row is ~8 elements, so rendering every origin at once costs
  // thousands of DOM nodes on the slowest connection. Page it like the
  // leaderboard does.
  const pageCount = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const current = Math.min(page, pageCount);
  const visible = filtered.slice((current - 1) * PER_PAGE, current * PER_PAGE);
  const resetDisabled = q === "" && family === "" && size === "" && !rankedOnly && sort === "score" && page === 1;

  function reset() {
    setQ("");
    setFamily("");
    setSize("");
    setRankedOnly(false);
    setSort("score");
    setPage(1);
  }

  return (
    <div className="explorer">
      <FilterBar
        variant="models"
        primary={
          <>
            <label className="filter-field filter-field--search">
              Search model
              <input
                type="search"
                autoComplete="off"
                value={q}
                onChange={(event) => {
                  setQ(event.target.value);
                  setPage(1);
                }}
                placeholder="The original model, e.g. Qwen3-4B"
                className="field"
              />
            </label>

            <label className="filter-field">
              Family
              <select
                value={family}
                onChange={(event) => {
                  setFamily(event.target.value);
                  setPage(1);
                }}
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

            <label className="filter-field">
              Parameters
              <select
                value={size}
                onChange={(event) => {
                  setSize(event.target.value);
                  setPage(1);
                }}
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
                value={sort}
                onChange={(event) => {
                  setSort(event.target.value as SortKey);
                  setPage(1);
                }}
                className="field"
              >
                <option value="score">Best score</option>
                <option value="name">Name</option>
                <option value="params">Parameters</option>
                <option value="downloads">Downloads</option>
              </select>
            </label>
          </>
        }
        advanced={
          <label className="filter-checkbox">
            <input
              type="checkbox"
              checked={rankedOnly}
              onChange={(event) => {
                setRankedOnly(event.target.checked);
                setPage(1);
              }}
            />
            Measured versions only
          </label>
        }
      />

      <ResultSummary
        count={filtered.length}
        singular="model"
        plural="models"
        total={total}
        totalLabel="with a Heretic conversion"
        loading={origins === null}
        onReset={reset}
        resetDisabled={resetDisabled}
      />

      <section className="explorer-results" aria-label="Model results" aria-busy={origins === null}>
        {visible.length > 0 ? (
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
                  {visible.map((origin) => (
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
              {visible.map((origin) => (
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

      {pageCount > 1 ? (
        <Pagination page={current} pageCount={pageCount} onPageChange={setPage} />
      ) : null}
    </div>
  );
}
