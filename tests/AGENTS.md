# tests

## Purpose

Executable specification for parsing, classification, scoring, querying and
snapshot assembly, plus real-world model-card fixtures.

## Ownership

- `fixtures/cards/` — verbatim Hugging Face model cards; do not edit them
- `parse/`, `ingest/`, `naming.test.ts`, `query.test.ts`, `scoring.test.ts`,
  `snapshot.test.ts`, `link-cache.test.ts`, `hf.test.ts`, `rate-limit.test.ts`,
  `freshness.test.ts`, `automation.test.ts` - the last two pin the refresh
  workflow's stale-data and recurring-CI-failure regressions
- `navigation.test.ts` — active shell-navigation matching and path boundaries
- `metric-trace.test.ts` — bounded KL/refusal/score bar domains, non-finite and
  extreme values, invalid values, and unavailable states
- `recipe-table.test.ts` — two-decimal score evidence, unavailable unranked scores,
  and matching desktop/mobile reading order
- `explorer-ui.test.ts` — native advanced filters, live result summaries,
  pagination states, explorer copy, score traces, mobile model evidence,
  tablet sticky-header behavior, metadata sizing, model filter-grid contracts,
  and dynamic snapshot lookups without hardcoding mutable repo IDs
- `explorer-state.test.ts`: loading/ready/failed query fallback, HTTP failure,
  malformed/partial successful payloads and measured-origin state resolved
  dynamically from the snapshot without hardcoding mutable repo IDs
- `directory.test.ts`, `artifact-title.test.ts`, `assets.test.ts`: family/model
  paging and search, human-readable artifact identity/fallbacks with isolated
  fixtures, identity raster dimensions, metadata paths and the current hero
  promise in metadata and social-card source
- `detail-ui.test.ts` — detail primitives, family/model/artifact/methodology
  composition, route and metadata contracts, evidence escaping, link status,
  measured-versus-unverified states, top-reported score labeling,
  conversion-scoped lineage counts, unique artifact metadata titles, responsive
  artifact ledgers and mobile metadata sizing (resolved dynamically from the
  snapshot without hardcoding mutable IDs)
- `accessibility.test.ts` — shell scroll offset, control contrast, focus outlines,
  clipped-disclosure focus, glossary contrast/focus, touch-target floors, nested
  landmark semantics, and provenance-badge wording

## Local Contracts

- TDD: write the failing assertion before the implementation for every behaviour
  change.
- Tests are deterministic and offline: no network, no clock dependence.
- Negative cases matter more than happy paths here: trial logs, quant KL noise,
  cycles, missing denominators, undeclared repos.
- Snapshot tests assert invariants and determinism, not specific counts.
- The suite must run in a few seconds; the real-data deep check is
  `scripts/verify/snapshot.mjs`.

## Work Guidance

- Add a card fixture whenever a new card shape is supported.
- Prefer table-driven `it.each` cases for parser and naming rules.
- Do not weaken assertions to make a change pass.

## Verification

- `npm test`
- `node scripts/verify/suite.mjs tests/parse` (and the other suites)
