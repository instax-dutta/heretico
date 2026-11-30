# src/components

## Purpose

Shared UI: application shell, tables, badges and the two interactive explorers
(leaderboard and model directory) that filter the snapshot in the browser.

## Ownership

- `SiteHeader.tsx` — client shell header, active navigation, mobile disclosure
  and global model search
- `SiteFooter.tsx` — methodology, source, refresh and independence links
- `SearchForm.tsx` — accessible GET search against `/models/?q=`
- `ui.tsx` — primitives (Card, Stat, Badge, ScorePill, VerificationBadge,
  Breadcrumbs, MetricLegend, HubLink)
- `RecipeTable.tsx` — responsive ranked table and mobile result rows, safe in
  server and client trees; `compact` keeps the home table to its seven evidence columns,
  and `showScoreBars` adds compact real-score traces for the leaderboard
- `MetricTrace.tsx` — server-safe KL, refusal and score bars with explicit
  unavailable states; `compact` keeps table traces to a value and bar, and
  measurement math stays in `lib/metric-trace.ts`
- `FilterBar.tsx` — shared primary filter row and native advanced-filter disclosure;
  the models variant uses four primary columns and a full-width single advanced control
- `Pagination.tsx` — shared labelled previous/next controls with disabled states
- `ResultSummary.tsx` — live result count, loading state and reset action
- `FeaturedModel.tsx` — real top-verified model passport with provenance labels
  and safe source links
- `PageIntro.tsx` — shared semantic page title, job description and supporting
  identity or summary content
- `EvidencePanel.tsx` — divided evidence panel with safe source action and
  React-escaped model-card snippet
- `ArtifactList.tsx` — responsive artifact ledger; measured repositories link
  internally, unmeasured repositories use `HubLink`, and both metric labels stay
  visible
- `MethodologyNav.tsx` — fragment navigation for the methodology guide
- `QuickPaths.tsx` — the home page's three divided discovery links
- `LeaderboardExplorer.tsx`: client filters, URL state, pagination and explicit full-index load state
- `ModelExplorer.tsx`: client model search/pagination plus `FamilyExplorer` and
  `FamilyModels` exports for paged family browsing
- `Glossary.tsx` — plain-language definitions for every term the tables use

## Local Contracts

- Client components start with `"use client"` and must not import
  `lib/dataset.ts` (Node fs).
- They receive prerendered data as props so the first paint has real content,
  then fetch `/data/index.json` (written by `scripts/sync-public.ts`) and replace
  it with the full result set. Full-index state is explicitly loading, ready or
  failed. Deep-link filters stay paused until ready; failure stops loading,
  keeps the prerendered selection and shows a partial-index warning.
- URL state is written with `history.replaceState`; do not use `useSearchParams`
  (it forces a Suspense boundary that static export does not need). The leaderboard
  writes every query change; the model explorer keeps its existing read-only URL
  behavior for `q`, `family` and `size`.
- Explorer primary controls stay visible; secondary controls use native
  `<details>/<summary>`. Result counts and loading text use `aria-live="polite"`,
  empty states include recovery copy and reset, and pagination labels its direction.
- Every full-dataset table is paged. The model index has ~1k origins and a row is
  ~8 elements; rendering them all costs thousands of DOM nodes on a phone. Its
  mobile rows retain name, family, params, score/availability, KL, refusals,
  versions and downloads without page-level horizontal scrolling. The family
  directory and long family-detail model lists use 24-row pages; unmeasured
  family-detail models live in a separate collapsed disclosure.
- Components never compute scores themselves; use `lib/scoring` and `lib/query`.
- **Link with `<a href>`, not `next/link`.** The export prunes the App
  Router's RSC payloads; a `<Link>` would prefetch files that no longer
  exist and fall back to a full navigation anyway, with a console error.
- `SiteHeader` is the shell's only client component unless interaction requires
  it. Active sections use `lib/navigation.isActiveRoute`; the mobile disclosure
  exposes `aria-expanded` and `aria-controls`.
- Use `@phosphor-icons/react` in client components and its `/ssr` entry in
  server-safe shared modules. Icons are decorative unless they carry the only
  label, and must not be replaced with hand-written SVG or Unicode glyphs.
- External Hugging Face links use `HubLink` from `ui.tsx`, never raw
  `huggingFaceUrl()` anchors. `HubLink` renders plain text for dead targets
  (`linkStatus === "dead"`) and a labelled link for gated ones
  (`linkStatus === "gated"`). Always check `linkStatus` on the `RepoRecord`,
  `Origin` or `Recipe` before rendering an external link.
- **Jargon is never left undefined.** A term used in a table header, a badge or
  a sentence is defined in `Glossary.tsx` and reachable from the page that uses
  it. `MetricLegend` spells out the numeric columns in one line under the table,
  because a column header that fits a phone cannot explain itself.
- No `dark:` variant. The site is dark-only, so an element carries its dark value
  directly; see `src/app/AGENTS.md`.
- Interactive rows and controls need a visible hover *and* a visible focus state.
  Checkbox and radio inputs take `accent-[var(--verified)]` so they do not render
  as OS defaults against the dark surface.
- `VerificationBadge` uses newcomer-facing provenance wording (`weights present`)
  plus screen-reader explanation. Never shorten it back to visible `verified` or
  imply an independent evaluation; the underlying `Verification` domain value
  and ranking semantics stay unchanged.
- `ScorePill` preserves two-decimal evidence precision and always uses signal orange.
  Formatting must not turn a real `99.99` score into `100.0`; scoring and ranking
  semantics stay unchanged. Mint is reserved for `weights present` provenance and
  amber for uncertainty.
- Glossary metadata uses the semantic muted token. Clipped disclosure panels need
  an inset `:focus-visible` outline on their summary control.
- Explorer primary filters use a compact two-column grid at 720px and below,
  with search full width. Checkboxes use `whitespace-nowrap` so a label never
  breaks across two lines at 390px; all filter targets stay at least 44px.
- Redesigned explorers use semantic token classes, not legacy zinc utilities.
  Explorer, home/passport/result-row and footer evidence stays at least 12px on
  mobile; dense desktop table metadata may remain compact. Brand, menu toggle
  and footer navigation targets stay at least 44px. Recipe score traces preserve
  two decimals and finite/unavailable behavior.
- Artifact ledgers show mobile rows below 900px and a desktop table at 900px and
  above. Evidence snippets remain verbatim text, never HTML, and every external
  source action goes through `HubLink`.

## Work Guidance

- Keep controls accessible: labels, `type="search"`, disabled pagination buttons.
- Compose shared primitives from the semantic classes in `app/globals.css`;
  preserve every export and the `HubLink` dead/gated behavior.
- Table columns must match the definitions on the methodology page.
- Do not add charting or design-system dependencies yet.

## Verification

- `npm run typecheck`
- `npm run build`
- `node scripts/verify/static.mjs`
- `node scripts/verify/security.mjs`
- `node scripts/verify/app-smoke.mjs`
