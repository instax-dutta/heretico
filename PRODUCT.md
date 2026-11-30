# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- Newcomers who know the model they want to run but do not know what abliteration, KL divergence, refusals, recipes, or artifact formats mean.
- Technical evaluators who want to compare published conversion quality, inspect provenance, filter by family/size/format/version, and reach the source model card or repository.

## Product Purpose

Heretic Directory is a static, human-facing index of Heretic (abliterated) models on Hugging Face. It resolves repositories to canonical upstream models, groups artifacts into ablation recipes, ranks measured recipes by KL divergence and refusal rate, and keeps every claim traceable to publisher-provided evidence.

Success means a visitor can find the cleanest relevant conversion, understand why it ranks where it does, and open the correct source without needing prior knowledge of the domain.

## Positioning

The directory does not merely count models. It preserves the distinction between a base model, an ablation attempt, and its downloadable artifacts; ranks only published metrics; and exposes verification, provenance, and caveats beside the ranking.

## Operating Context

- Public static website deployed to GitHub Pages at `hdir.sdad.pro`.
- Next.js App Router, React, TypeScript, Tailwind CSS, static export.
- `data/snapshot.json` is the only published source of truth; the browser receives a trimmed `public/data/index.json` for client-side exploration.
- Hugging Face is crawled offline. The website never fetches model data at request time.
- Every metric is self-reported by a publisher. The directory never re-runs an evaluation.

## Capabilities and Constraints

- Search and filter canonical models, ranked recipes, families, formats, parameter classes, Heretic versions, benchmarks, and download thresholds.
- Model pages show the best verified conversion, all measured versions, and artifact provenance.
- Artifact pages show published metrics, matched evidence snippets, lineage, formats, benchmarks, dates, and source links.
- Methodology and glossary explain every domain term in plain language.
- Internal navigation must use plain `<a>` elements because the static export prunes App Router RSC payloads.
- No server runtime, route handlers, server actions, middleware, or runtime data fetching.
- Every route is prerendered; dynamic routes use `dynamicParams = false` and snapshot-backed `generateStaticParams`.
- Dark-only visual system.
- Published paths are lowercase and must remain stable.
- Dead Hugging Face targets render as plain text; gated targets are labelled.
- Never invent a metric or imply independent verification.

## Brand Commitments

- Name: Heretic Directory.
- Independent and unaffiliated with the Heretic maintainers.
- Humans first; no public JSON API beyond the deliberate browser dataset and `llms.txt`.
- Functional completeness before visual decoration.
- No emoji.

## Evidence on Hand

- `data/snapshot.json`: real crawled repositories, origins, recipes, metrics, evidence, and link status.
- `public/data/index.json`: browser-side dataset generated from the snapshot.
- `tests/fixtures/cards/`: verbatim real model-card fixtures.
- `src/app/methodology/page.tsx`: scoring, grouping, verification, source, and caveat copy.
- `src/components/Glossary.tsx`: existing plain-language definitions.

## Product Principles

1. Make the correct next action obvious for a first-time visitor.
2. Keep technical depth available without making it the entry price.
3. Treat evidence and provenance as first-class interface content.
4. Preserve every metric, ranking rule, URL, and static-export constraint.
5. Use real data for demonstrations; never fabricate product proof.

## Accessibility & Inclusion

The redesign must work at desktop and mobile widths, with keyboard navigation, visible focus, semantic headings and tables, readable contrast, labelled controls, reduced-motion support, and no horizontal page-level scrolling.
