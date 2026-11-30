# src/app

## Purpose

App Router route tree. Every page is prerendered; the site ships as static HTML
plus one JSON index for browser-side filtering.

## Ownership

- `layout.tsx`, `globals.css` — application shell, fonts, design tokens and shared classes
- `page.tsx` — home, leaderboard, models index, methodology
- `models/[...id]/page.tsx` — one canonical model
- `repo/[...id]/page.tsx` — one Hugging Face artifact
- `families/` — family index and per-family leaderboard
- `sitemap.ts`, `robots.ts` — generated static metadata routes
- `og/route.tsx` — generates the social card from the snapshot with
  `ImageResponse`, marked `force-static`. It is a route handler, **not** the
  `opengraph-image` file convention: that emits a cache-busted query string with
  no file behind it, so every share 404s. `scripts/build-og.ts` moves the output
  to `out/og.png`, which `layout.tsx` advertises with a `v=` cache-buster that
  resolves to that real file.

## Local Contracts

- `output: "export"` is mandatory: no route handlers, server actions, middleware
  or runtime data fetching.
- Every dynamic route sets `dynamicParams = false` and exports
  `generateStaticParams` from the snapshot.
- **The reader is a newcomer.** These pages are read by people who do not yet
  know what an ablation is, what KL divergence means, or that they should
  search for the original model rather than the uncensored one. A page must
  either explain a term where it is used or reach `components/Glossary.tsx`,
  and must never make the reader infer a rule (such as "search the base
  model") from context alone. Explorer headers state the page's job in plain
  language and link to a compact glossary.
- A "family" of one model is not a family. The home page's browse grid shows
  only families with two or more models and says how many single-model groups
  exist; `/families/` lists them all and explains what they are.
- The home hero defines Heretic/abliteration in plain language and links newcomers to
  `/methodology/#plain-language`. The home passport uses the current top verified leaderboard
  row and is omitted when none exists. Summary and family evidence come from the snapshot;
  downloads are not a hero metric.
- `/repo/` generates a page only for artifacts that published metrics
  (`getMeasuredRepos`). `sitemap.ts` and the model artifact table must agree, or
  links 404. Model pages also emit JSON-LD for assistants. Artifact H1s use
  `lib/artifact-title.ts` from humanized origin/model identity, named formats, a
  structured or repository-name quant signal, and author; the full repo id stays
  secondary metadata and is appended to the metadata title so distinct artifact
  pages never share a browser-tab or search-result title.
- Family, model, artifact and methodology pages share `PageIntro`. Detail pages
  keep canonical identity and lineage visible; model evidence uses
  `EvidencePanel`, artifacts use `ArtifactList`, and methodology sections retain
  their factual copy and formula while exposing stable fragment ids.
- Model metadata renders best-score evidence with two decimals, matching the
  visible score precision without changing ranking or JSON-LD values.
- `Origin.bestRecipeId === null` means no verified best pick, not no measurements.
  Model and family unmeasured states use `recipeCount === 0`; measured cohorts
  without a verified best keep their measured tables and say so explicitly.
- Family score cues sourced from `Family.bestRecipeId` are labelled
  `Top reported score`, because that field can point to an unverified raw top
  score. Model lineage counts `best.repoIds` as artifacts in that conversion;
  the full model repository total stays in badges and the artifact section.
- `/families/` uses `FamilyExplorer` with search and 24-row pagination rather than
  rendering every group. Family detail pages page measured models and keep
  unmeasured models in a separate native disclosure.
- Leaderboard/model explorers have explicit loading, ready and failed full-index
  states. Deep-link filters stay paused until ready; failure stops `aria-busy`,
  keeps default prerendered rows and shows a partial-index warning.
- Methodology prose uses a 50ch cap (about 70 characters per line in Geist); formula and callout panels stay within that measure.
- **Dark only.** `color-scheme: dark` in `globals.css` and no `dark:` variant
  anywhere. `--ink-muted` is the body-copy contrast floor; `--line` is for
  decorative dividers, while `--control-border` is the interactive-boundary
  floor and must stay at least 3:1 against both control surfaces. Orange is
  action/score, mint is verified provenance, and amber is uncertainty. Never
  use color alone to carry one of those states.
- `--header-height` is 76px on desktop and 116px on mobile. The root
  `scroll-padding-top` uses it so skip-link and fragment targets clear the
  sticky header.
- The leaderboard explorer keeps mobile result rows through 1023px so its
  sticky table header never sits inside a horizontal-scroll container. The
  shared home/family recipe-table breakpoint remains unchanged. At 720px and
  below, explorer primary filters use two columns with search full width;
  advanced filters stay collapsed and targets stay at least 44px.
- Browser surfaces are themed, never left at OS defaults: selection, caret,
  focus rings, placeholder, scrollbars, checkbox/radio accents, and the native
  `<select>` popup. Adding a native control means adding its theming.
- Keyboard focus keeps a visible 2px `:focus-visible` outline. Never remove it
  without an equally visible replacement; controls inside clipped groups use an
  inset outline.
- Regenerate identity rasters from `public/icon.svg` with the ImageMagick commands in
  `README.md`; regenerate the social card with `npm run og`. The SVG, 512px PNG and
  Apple icon use stable metadata paths; the file-based ICO resolves to `/favicon.ico`.
- Every generated path is **lowercase** (`pathSegments`). Every URL this site
  has published is lowercase and indexed, and GitHub Pages is case-sensitive,
  so a mixed-case directory would be a duplicate page. Lookups in
  `lib/dataset.ts` must fold case to match, for `getOrigin`, `getRepo` and both
  `*ForOrigin` filters.
- Server pages must not read `searchParams`; filtering is a client concern.
- **Internal links are plain `<a>` anchors, never `next/link`.** Soft
  navigation is what makes the App Router emit four RSC payload files per
  route (23,156 files, about 430 MB in the final build).
  `scripts/prune-rsc-payloads.ts` deletes them so the export fits GitHub Pages;
  what ships is 5,830 files, 281.9 MiB of file content and about 317 MiB allocated. A `<Link>` would fetch
  files that are no longer published. `verify/app-smoke.mjs` fails if any
  payload survives.
- `robots.ts` is a bandwidth decision, not a licensing one. Search and AI
  crawlers are allowed because the site publishes `llms.txt` for them,
  full-site scrapers (Ahrefs, Semrush, MJ12, PetalBot, Bytespider and similar)
  are refused, and everyone else gets `CrawlDelay: 5`. GitHub Pages allows about
  100 GB of bandwidth a month against a roughly 276 MiB export, which is a few
  hundred full passes, and one aggressive crawler would spend most of it.
- Route params are promises in this Next version: `const { id } = await params`.
- Metadata comes from `generateMetadata`/`metadata`, with a canonical path.
- `viewport` owns the browser theme color and dark color scheme; theme color
  matches `--background`.
- Page copy must not claim what the data cannot support (see methodology).

## Work Guidance

- Build rows for tables with `lib/query` helpers instead of duplicating sorting.
- Link only to routes that exist in this tree.
- External Hugging Face links use the `HubLink` component from
  `components/ui.tsx`, which renders plain text for dead link targets
  (`linkStatus === "dead"`) and a labelled link for gated ones
  (`linkStatus === "gated"`). Never render `huggingFaceUrl()` directly as an
  anchor without checking `linkStatus` first.
- Use the semantic shell and primitive classes from `globals.css` before adding
  page-specific CSS. Bricolage Grotesque is display type, Geist is body type,
  and Geist Mono is reserved for data and compact scientific labels.
- `layout.tsx` owns the skip link, `SiteHeader`, the site-wide gratitude and
  farewell notice, `main#main-content`, `SiteFooter` and the meta CSP. The
  notice names p-e-w, thanks him in human language, and links to his farewell at
  `p-e-w/heretic#601`. Keep `default-src 'self'`; never add `unsafe-eval`.

## Verification

- `npm run typecheck`
- `npm run build` must generate every route and write `out/`
- `node scripts/verify/static.mjs`
- `node scripts/verify/security.mjs`
- `node scripts/verify/app-smoke.mjs`
- `node scripts/verify/seo.mjs`
