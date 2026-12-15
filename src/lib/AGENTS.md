# src/lib

## Purpose

Pure domain logic and the build-time dataset loader.

## Ownership

- `types.ts` — the single domain schema (Repo, Recipe, Origin, Snapshot),
  including `LinkStatus` ("ok" | "gated" | "dead") carried on `RepoRecord`,
  `Origin` and `Recipe`
- `naming.ts` — parameter/MoE parsing, size classes, families, formats
- `scoring.ts` — quality score, Pareto, ranking, best pick
- `query.ts` — filter/sort/search/pagination over leaderboard rows
- `snapshot.ts` — assembles the published snapshot from raw crawl data
- `dataset.ts` — server-only loader for `data/snapshot.json`
- `format.ts` — display formatting
- `metric-trace.ts` — bounded, finite, null-safe bar percentages for KL, refusals
  and score; non-finite inputs are unavailable, and UI components consume these
  helpers instead of re-deriving measurement math
- `directory.ts`: deterministic directory search and 24-row pagination
- `explorer.ts`: full-index load state, HTTP reading and measured-origin state
- `artifact-title.ts`: human-readable artifact titles with real-field fallbacks
- `navigation.ts` — pathname matching for active shell-navigation sections
- `site.ts` — the canonical origin, the only place the domain is written. Every
  consumer (canonical tags, sitemap, robots.txt, JSON-LD, the OG card, llms.txt)
  imports it; `verify/seo.mjs` asserts they agree, because a stale or
  half-changed domain renders fine and breaks only the indexing.
- `parse/`, `ingest/` — see child docs

## Local Contracts

- No React imports; no I/O except `dataset.ts`.
- `naming.parseParams`, `naming.familyFor` and `naming.detectFormats` stay pure
  and guard family version patterns against parameter-count suffixes (`qwen-4b`,
  `Qwen3-8B`, `medgemma-4b`, `medgemma-27b`, `Qwen-1.5B`) before falling back
  to the first meaningful model token.
- Deterministic: identical input must produce byte-identical output. Sort every
  collection with an explicit tie-breaker.
- Scores are 0–100 with two decimals; null/absent metrics are never coerced to 0
  for ranking purposes.
- `isRankable` and `scoreOf` must agree: a rankable input always has a score,
  and an unrankable one never does. A physically impossible value (negative
  refusals, refusals above their own denominator, negative KL) is unrankable,
  not a zero. A row that scored zero could otherwise take a best pick.
- `Recipe.verification` (`verified | unverified | publisher`) is the only signal
  that may put a row above a higher-scoring one. `publisher` is reserved and
  never assigned yet: there is no verification token in the crawl. Do not add a
  fourth value without a signal the snapshot actually carries.
- `scoring.WEIGHTS` is the only place the 50/50 split lives; the methodology page
  imports it so prose cannot drift from code.
- `query.compareLeaderboardRows` is the one leaderboard order: verified first,
  then score, then lower KL, then lower refusal rate, then the id. The rank
  column, the family rank, the default sort and the prerendered rows all use
  it. Two chains of tiebreaks means a leaderboard that reads 17, 19, 18.
- `query.DEFAULT_QUERY` and `parseQuery` are the only definition of filter
  defaults.
- `navigation.isActiveRoute` normalizes trailing slashes, keeps `/` exact, and
  matches descendants only on a path-segment boundary so `/models-archive/`
  never activates `/models/`.
- `explorer.queryForIndex` applies requested filters only in the ready state;
  loading and failed states retain defaults. `readClientIndex` validates the
  schema, required arrays and expected full-index counts before a payload can
  become ready. `originHasMeasurements` uses `rankedCount`/`recipeCount`, never
  `bestScore === null`.
- `artifactTitle` humanizes resolved origin/model identity, names available formats,
  and uses the structured quant or a real repository-name quant signal before author
  and readable fallbacks. It never fabricates missing fields.
- `LinkStatus` on `RepoRecord`, `Origin` and `Recipe` reflects the last crawl's
  HEAD check of the HF link target. `RepoRecord.linkStatus` defaults to "ok"
  for crawled repos (they existed when crawled); `Origin.linkStatus` defaults
  to "ok" for origins whose declared parent was verified alive; `Recipe.linkStatus`
  mirrors its `bestRepoId`'s repo link status. Never trust a link without
  checking `linkStatus` first.

## Work Guidance

- Prefer adding a pure function and a test over changing page code.
- Keep `Snapshot` backward-compatible within `schemaVersion: 1`; bump the version
  for breaking field changes and update the validator.
- Do not re-derive metric values in UI code.

## Verification

- `npx vitest run` (whole suite, including `tests/parse` and `tests/ingest`)
- `node scripts/verify/snapshot.mjs`
- `node scripts/verify/links.mjs` (requires HF_TOKEN; runs in refresh.yml only,
  never in `npm test`)

## Child DOX Index

- `parse/AGENTS.md` — Markdown/model-card parsing
- `ingest/AGENTS.md` — classification, origin walking, recipe grouping
