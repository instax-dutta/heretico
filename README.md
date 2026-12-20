# Heretic Directory

A browsable, human-facing index of [Heretic](https://github.com/p-e-w/heretic)
abliterations published on Hugging Face.

Heretic removes refusal directions from a model. Thousands of people have
published the result — as safetensors, as GGUF/MLX re-quants, as finetunes of
someone else's ablation — and each card reports its own quality numbers, or
copies them from the model it descends from, or does not report them at all.
This site reads those cards, works out what each repository actually *is*,
groups the artifacts that belong to the same ablation, and ranks the results.

Ships as a static export to GitHub Pages (free tier, public repository);
`NEXT_PUBLIC_SITE_URL` defaults to `https://hdir.sdad.pro`.

<!-- counts:begin -->
At the time of the committed snapshot: **10,737 repositories indexed, 8,419 verified, 1,290 canonical upstream models, 1,389 measured ablation recipes (1,215 verified, 174 unverified), 1,912 direct Heretic conversions**, across 131.2M downloads. 742 of the 1,290 base models have no verified conversion and therefore show no best version.
<!-- counts:end -->

The index refreshes itself daily; see [Freshness](#freshness).

Those counts are not the interesting ones. Most repositories collapse into far
fewer base models, because one ablation is frequently published as a safetensors
build plus a dozen GGUF quants, and all of those share one row. The count that
matters is how many base models have at least one *verified* conversion, since
an uncorroborated row can never take rank 1.

---

## How it works

```
Hugging Face          crawl.ts            build-snapshot.ts        Next.js export
─────────────         ────────            ─────────────────        ──────────────
model listings  ──►   discovery +   ──►   classify → resolve  ──►  prerender every
+ README cards        README fetch        origin → group           route from
                      (sha+parser         recipes → score →        data/snapshot.json,
                      keyed cache)        snapshot.json            filter in browser
                      data/raw.json                                public/data/index.json
```

1. **Discover.** Two Hub passes — `filter=heretic` (the tag) and `search=heretic`
   (free text) — are deduplicated, with the tagged pass winning collisions. One
   pass is not enough: many Heretic models carry no tag, which is the gap counted
   in [p-e-w/heretic#450](https://github.com/p-e-w/heretic/issues/450).
2. **Enrich.** Each repository's README is fetched once and cached under
   `data/cache/cards/` keyed by commit sha *and* parser version, so a parser fix
   re-parses local text instead of re-downloading thousands of cards.
3. **Parse.** Cards are read table-first (`| KL divergence |`, `| Refusals |`),
   then bullet lists, then inline prose, with code fences excluded — trial logs
   contain plenty of plausible-looking pairs. Every extracted number carries the
   exact matched text as `evidence` and a confidence level.
4. **Classify.** Each repository is walked up its declared base-model chain:
   `heretic` (a direct ablation), `quant`, `finetune`, `merge`, `lora`, or
   `unknown`. The terminal repo of the chain is the canonical **origin**.
5. **Group.** Artifacts of the same ablation become one **recipe** (a conversion
   plus its quants and re-uploads share a row, so quant spam cannot climb the
   list). Re-uploads with identical numbers merge. Metrics are never averaged:
   one published pair wins, and artifacts without their own numbers inherit the
   recipe's with `confidence: "inherited"` — an artifact that published its own
   pair keeps its own confidence, because the recipe's numbers may not be its
   own. A verified artifact whose ablation parent is not on the Hub stands in as
   its own ablation, so a published number is never dropped for lack of a
   reachable parent.
6. **Score.** See [Scoring](#scoring). Nothing beyond a single self-published card
   reaches rank 1: see [Verification](#verification).
7. **Publish.** `data/snapshot.json` is the single source of truth; every page is
   prerendered from it, and `public/data/index.json` is a trimmed copy the
   browser uses to filter without a server.

Nothing is fetched at request time, and there is no API — the site is HTML plus
one JSON file the browser itself needs.

---

## Quickstart

```bash
npm ci
npm run dev          # syncs the browser index, then next dev
```

The committed `data/snapshot.json` is enough to run and build the site. To
rebuild the data from scratch you need network access:

```bash
npm run refresh      # crawl Hugging Face, then rebuild the snapshot
npm test             # unit + integration suites
npm run build        # syncs the index, exports the static site to out/
```

Commands:

| Command | What it does |
| :-- | :-- |
| `npm run dev` | `sync` then `next dev` |
| `npm run build` | `sync` then `next build` → static export in `out/` |
| `npm run sync` | writes `public/data/index.json` and `public/llms.txt` from `data/snapshot.json` |
| `npm run og` | rebuilds the social card from the snapshot into `public/og.png` |
| `npm run counts` | rewrites the index-size block at the top of this README from the snapshot |
| `npm run crawl` | discovery + README enrichment → `data/raw.json` (+ `data/cache/cards/`) |
| `npm run snapshot` | `data/raw.json` → `data/snapshot.json` + `llms.txt` (offline, seconds) |
| `npm run refresh` | `crawl` then `snapshot` |
| `npm test` / `npm run test:watch` | Vitest |
| `npm run typecheck` / `npm run lint` | `next typegen` + `tsc --noEmit` / ESLint |

Environment:

| Variable | Used by | Default |
| :-- | :-- | :-- |
| `HF_TOKEN` | `npm run crawl`, the refresh workflow | **required in CI** — anonymous crawls get rate-limited |
| `NEXT_PUBLIC_SITE_URL` | `lib/site.ts`, and everything that reads it | `https://hdir.sdad.pro` |

`npm run snapshot` deliberately does not touch the network, so parser, scoring
and classification changes can be re-applied to an existing crawl.

---

## Routes

All routes are prerendered; `trailingSlash` is on, so every URL ends in `/`.

| Route | Contents |
| :-- | :-- |
| `/` | Top picks, totals, family entry points |
| `/leaderboard/` | Every ranked recipe, filterable and sortable in the browser |
| `/models/` | Canonical upstream models with their best conversion |
| `/models/<owner>/<name>/` | Every Heretic version of one model, ranked, with the Pareto set |
| `/families/`, `/families/<slug>/` | Searchable, paged model-family directory and per-family leaderboards |
| `/repo/<owner>/<name>/` | One Hugging Face artifact that published metrics: evidence, provenance, source link |
| `/methodology/` | How scoring, confidence and provenance work, and what the data cannot say |
| `/sitemap.xml`, `/robots.txt` | Generated from the snapshot at build time |
| `/llms.txt` | Generated from the snapshot: a plain-text guide for language models |
| `/og.png`, `/icon.svg` | Social card and mark, also generated; see [Brand](#brand) |

Every path is **lowercase**. That has been the published form since the first
deploy and every inbound link, canonical tag and sitemap entry uses it, so
changing the scheme now would cost each crawler a redirect. `pathSegments` in
`lib/dataset.ts` generates the lowercase form and every lookup folds case to
match.

Filtering, sorting, search and pagination run client-side against
`/data/index.json`, with the query reflected in the URL (`?q=`, `?family=`,
`?size=`, `?format=`, `?kind=`, `?version=`, `?sort=`, `?page=`, …) so a filtered
view can be linked or bookmarked. An artifact that published no metrics gets no
`/repo/` page; it still appears in its model's artifact table, linking to the Hub.

---

## Trust

Every number is self-reported; this site never re-runs an evaluation. What it
can check is what stands behind a number:

| | meaning |
| :-- | :-- |
| **verified** | the repository that published the numbers also ships real model weights, and its KL is one an abliteration can physically produce |
| **unverified** | nothing corroborates the card. Still ranked, never rank 1 |
| **inherited** | a quant or derivative with no numbers of its own, showing its parent's |

The rule exists because the score is trivially gameable otherwise. A card
claiming `KL 0.0001` and `refusals 0/100` scores a perfect 100, and nothing in
the card distinguishes it from a measured one. Uploading weights costs
gigabytes, which a fabricated card does not, so `verified` means real weights
plus a plausible KL. An unverified row keeps its score but can never hold rank
1, and a model whose conversions are all unverified gets no best version at
all.

Downloads are deliberately **not** part of verification: they are Hub counters
that mirrors, pipelines and bots inflate. They break ties and nothing more.

## Scoring

```
rate      = refusals / total            (0..1)
retention = 1 / (1 + KL)                (0..1, 1 = untouched model)
score     = 100 * (0.5 * (1 - rate) + 0.5 * retention)      rounded to 2 dp
```

Both terms are bounded and the score is absolute rather than percentile-based,
so it stays comparable across model sizes, cohorts and refresh days. Verified
conversions outrank unverified ones whatever the score, so the top of the
leaderboard is always a row something stands behind. A recipe is
ranked only when the card publishes KL *and* a refusal count with a denominator
(`confidence` of `high`, `medium` or `inherited`); anything else is listed as
unranked rather than scored. Within one origin, a recipe is on the **Pareto**
frontier when nothing else is at least as good on both axes, and the **best
pick** is the highest score; ties break on lower KL, then lower refusal rate,
more downloads, recency, and finally recipe id.

The weights live in `src/lib/scoring.ts` and the methodology page imports them,
so the published prose cannot drift from the code.

---

## Verification

Every claim about the data has a runnable check. `GATES.md` holds the current
results; the oracles are:

| Gate | Command | Checks |
| :-- | :-- | :-- |
| G1 | `node scripts/verify/static.mjs` | typegen + typecheck + lint clean |
| G2–G5 | `node scripts/verify/suite.mjs <tests/dir>` | per-module Vitest suites |
| G6 | `node scripts/verify/snapshot.mjs` | snapshot schema, invariant and depth checks |
| G7 | `node scripts/verify/app-smoke.mjs` | builds and serves `out/`, asserts real content on every route |
| G8 | `node scripts/verify/seo.mjs` | sitemap URLs resolve, titles unique, robots declares the sitemap |
| G9 | `node scripts/verify/automation.mjs` | incremental cache behaviour, refresh workflow, GitHub Pages config |
| G10 | `node scripts/verify/dox.mjs` | the AGENTS.md documentation tree is complete and consistent |
| G11 | `node scripts/verify/security.mjs` | actions pinned to commit SHAs, CSP present, no tracked secrets, shipped deps clean |

`scripts/verify/snapshot.mjs` is the strict one: it re-derives scores, refusal
rates, Pareto flags and best picks from the published rows and rejects the
snapshot if any of them disagree, if a repo is unverified, if an `inherited`
pair does not match the repo it cites as its source, if a verified artifact that
published its own metrics is on no leaderboard row, if anything unverified holds
a best pick, or if coverage drops below the depth floor.

---

## Brand

The Evidence Atlas mark is three refusal measurements falling toward a verified-mint floor:
two signal-orange bars and one mint bar on a rounded midnight ground. It is geometry, not a
picture, so it stays crisp at 16 px. `public/icon.svg` is the master; every identity raster is
generated from that file.

| Asset | Source |
| :-- | :-- |
| `public/icon.svg` | hand-authored 64×64 SVG master |
| `src/app/favicon.ico` | 16/32/48 multi-resolution ICO generated from the master |
| `public/apple-touch-icon.png` | 192×192 PNG generated from the master |
| `public/icon-512.png` | 512×512 PNG generated from the master and advertised in metadata |
| `public/og.png` | 1200×630 social card, generated on every build |

Regenerate the identity rasters with ImageMagick, then rebuild the social card:

```bash
magick public/icon.svg -resize 192x192 -depth 8 -strip public/apple-touch-icon.png
magick public/icon.svg -resize 512x512 -depth 8 -strip public/icon-512.png
magick \( public/icon.svg -resize 48x48 -depth 8 \) \( public/icon.svg -resize 32x32 -depth 8 \) \( public/icon.svg -resize 16x16 -depth 8 \) -strip src/app/favicon.ico
npm run og        # regenerate public/og.png from the current snapshot
npm run build     # already runs `npm run og` as its last step
```

The ICO uses Next's file-based favicon convention; the export contains `/favicon.ico`, and
`verify/seo.mjs` resolves its cache-busted metadata URL to that real file. The SVG, 512px PNG
and Apple touch icon use stable paths in `layout.tsx`.

The card is rendered by `app/og/route.tsx` with `ImageResponse`, reading the
snapshot, so it cannot advertise counts the site has moved past — the periodic
refresh regenerates it along with everything else.

It is a **route handler, not the `opengraph-image` file convention**. That
convention emits its URL with a cache-busting query string
(`/opengraph-image?5d66f8a9…`), which resolves to no file on a static host, so
every share would have 404'd its image. `scripts/build-og.ts` moves the generated
file to `out/og.png`, which is the path the metadata advertises. `verify/seo.mjs`
asserts both facts.

## Interface

The shipped visual system is **Evidence Atlas**: midnight-navy surfaces, off-white ink,
blue-gray secondary text, hairline rules and one elevated model passport. Bricolage Grotesque
is the display voice, Geist is the body voice, and Geist Mono is reserved for measurements,
canonical ids and tabular evidence. There are no gradients, glass effects or general-purpose
card shadows.

Color has one meaning everywhere:

- **Signal orange** is action, active navigation, score emphasis and metric fills.
- **Verified mint** is `weights present` provenance, never a score gradient.
- **Warning amber** is uncertainty, unavailable provenance and partial-index failures.

Every colored state also carries words. `globals.css` holds the tokens and the measured
contrast floor: ink on background is 16.96:1, muted ink on background is 7.30:1 and on surface
is 7.03:1, and inverse ink on orange is 7.25:1. The site is dark-only, so no element carries a
light value or a `dark:` variant.

Browser surfaces are themed rather than left at OS defaults: selection, caret, focus rings,
placeholder, scrollbars, checkbox and radio accents, and the native `<select>` popup.
`prefers-reduced-motion` is honoured. Full design contracts live in [DESIGN.md](DESIGN.md).

### Written for newcomers

The reader does not yet know what an ablation is, what KL divergence means, or that they
should search for the *original* model rather than the uncensored one. Four rules keep the
pages usable for them:

- **No term is used without being defined.** `components/Glossary.tsx` holds one plain-language
  definition per term and every page that uses jargon links to it. `MetricLegend` spells out
  the numeric columns in one line under a table.
- **The task is stated, not implied.** The home hero defines Heretic and abliteration, then
  links newcomers to the plain-language methodology before asking them to search.
- **A group of one is not a group.** The home family grid shows only families with two or more
  models. `/families/` lists every group with search and 24-row pagination.
- **Measured is not the same as verified.** A model with published recipes but no verified
  best says `no verified best`; only models with no measured recipes say `unmeasured`.

Explorers keep their prerendered first rows visible while the full browser index loads.
Deep-link filters stay paused until that index is ready. A failed request stops the loading
state, explains that the selection is partial, and keeps the default prerendered rows rather
than showing a false empty result. On phones, primary filters use two columns with search
across the full row, advanced filters stay collapsed, evidence text is at least 12px, and
brand, menu, footer and filter targets are at least 44px.


## Deploy

GitHub Pages, from the artifact the refresh workflow builds. There is no build
step on the host: `npm run build` writes `out/`, `actions/upload-pages-artifact`
publishes it, and `actions/deploy-pages` makes it live.

Two files in `public/` are load-bearing and must stay committed:

- **`public/.nojekyll`** — Pages runs Jekyll unless told not to, and Jekyll
  silently drops every directory starting with `_`. Next emits `_next/`, so
  without this file the site serves a blank page with no error anywhere. It is
  the single most common way a Next static export fails on Pages.
- **`public/CNAME`** — the custom domain. Without it every deployment resets the
  domain back to `*.github.io`.

`hdir.sdad.pro` is a `CNAME` record pointing at `instax-dutta.github.io`. The
repository's Pages source is **GitHub Actions**, not a branch.

What Pages does not offer, and what that costs: no custom response headers, so
the previous per-path `Cache-Control` rules are gone (`/data/*` is no longer
pinned to five minutes) and Pages applies its own caching. It also has no
redirect rules, so the old `heretico.sdad.pro` → `hdir.sdad.pro` redirect could
not be carried over. What it does give for free is `Access-Control-Allow-Origin:
*` on every asset, so `/data/index.json` is readable from any browser without
extra configuration.

### Hosting limits

Three quotas matter, and every one of them fails in a different way:

- **1 GB published site.** The measured export is 281.9 MiB (295.6 MB) across 5,830 files,
  with about 317 MiB allocated on disk. `verify/app-smoke.mjs` prints the size on every run,
  warns past 700 MB and fails past 900 MB, so the wall arrives as a warning rather than a
  deploy that stops working.
- **10-minute Pages deployment window.** That is the ceiling that bites first. The deploy
  step therefore tries twice at 15 minutes each, and `app-smoke` fails past 900 MB for the
  same reason. The largest route groups are `out/repo` (168.7 MiB allocated) and
  `out/models` (126.6 MiB allocated); those are the first places to inspect as the index grows.
- **100 GB/month bandwidth** (soft). That is roughly 350 full passes over the measured export.
  The site publishes an `llms.txt` and a 5,788-URL sitemap that invite crawlers, and the browser
  index is 1,533,640 bytes uncompressed because Pages does not gzip it. `robots.ts` is therefore
  a deliberate policy: search engines and the AI crawlers that read `llms.txt` are welcome,
  SEO and backlink scrapers are not, and everything else is asked for a five-second crawl
  delay. GitHub emails before it throttles; it does not bill.

Two quotas do **not** apply and should not be chased:

- **Actions minutes** are unlimited and free for standard runners in a public repository.
- **Actions cache** is capped per repository at 10 GB.
  Past the cap GitHub evicts rather than billing or failing, so the worst case is
  a cold cache miss rather than a failed refresh.

### Why the export is small enough to last

The App Router writes four `.txt` RSC payloads beside each prerendered route: `index.txt`, a
byte-identical `__next._full.txt`, `__next._tree.txt` and a route-named segment. The measured
pre-prune build was 23,156 files and about 430 MB, fetched only by the client router for soft
navigation and prefetch.

This site navigates with **plain anchors**, not `next/link`, so nothing asks for them.
`scripts/prune-rsc-payloads.ts` deletes them after `next build`. The measured shipped export is
281.9 MiB (295.6 MB) across 5,830 files, with about 317 MiB allocated on disk. The rendered
pages are byte-identical: every route's visible text was diffed against the pre-prune build and
matched exactly.

Two rules keep it that way, and `verify/app-smoke.mjs` enforces both: the prune
must leave zero payload files, and `llms.txt` and `robots.txt` — which share the
extension but are real deliverables — must survive it. Reintroducing `next/link`
would silently start depending on files that are no longer published, so
`@next/next/no-html-link-for-pages` is disabled in `eslint.config.mjs` with that
reason recorded.

Client-side search, filters and pagination still need hydration, but no current per-page weight
or framework-percentage claim is published without a fresh browser measurement.

Set `NEXT_PUBLIC_SITE_URL` only if the site is served from a domain other than
the default; it drives the canonical tags, sitemap, robots.txt and the social
card.

### Hands-free upkeep

Nothing here needs a person on a good day, and the parts that could fail
silently are wired to say so.

- **Dependabot** watches npm and the pinned actions monthly, with at most one
  open PR per ecosystem. Patch bumps, minor
  bumps of dev-only tooling, and action bumps of **any** size are auto-merged
  **only after CI passes on that exact PR** (`dependabot-auto-merge.yml` polls
  the checks rather than watching them, because the workflow is itself a check
  on the same PR and would otherwise wait forever on its own job). Minor
  production bumps and npm majors arrive as a PR to read. TypeScript majors are
  ignored while `typescript-eslint` rejects TS 7.0, instead of reopening the
  same red PR every month.
- **`ci.yml`** runs the full gate suite on every pull request, so a bump is
  proven before it reaches `main`. It triggers on `pull_request`, never
  `pull_request_target`, so a fork PR gets no secrets. Its `pages-dry-run` job
  builds the export and runs `configure-pages` / `upload-pages-artifact`
  without deploying, which is the only thing that makes an action bump
  provable: those actions otherwise run only from `refresh.yml` on `main`.
- **A failed scheduled run opens a labelled GitHub issue** (`refresh-failure`), which
  emails the maintainer and survives the run log; the next successful run closes
  it. An open issue therefore always means "broken right now".
- **`HF_TOKEN` is checked before the crawl.** An expired token makes every README
  fetch return 401, which reads as "this repo has no card" rather than an error,
  so the job fails with that reason instead of quietly shrinking the index.
- **`main` is deliberately unprotected.** The refresh bot pushes the snapshot
  straight to it, and a required-check ruleset would reject that push and stop
  the site updating — the exact silent failure this setup exists to prevent. The
  blast radius is reduced instead: actions are SHA-pinned, each job declares only
  the permissions it uses, and secret scanning with push protection is on.

### Security posture

- No pull request code runs with secrets. `ci.yml` uses plain `pull_request`.
  `dependabot-auto-merge.yml` is the single `pull_request_target` workflow,
  because Dependabot's `pull_request` runs get a read-only token whatever
  `permissions:` says and a merge needs a writable one. It never checks out the
  pull request's code and it gates on `dependabot[bot]`; `security.mjs`
  enforces all three.
- Actions are pinned to 40-character commit SHAs, not tags, because the workflow
  holds `contents: write` and `pages: write`.
- A meta CSP is the only header hardening GitHub Pages allows: `default-src
  'self'`, no `unsafe-eval`, `object-src 'none'`, `base-uri` and `form-action`
  constrained. `frame-ancestors` cannot be set from a meta tag, so clickjacking
  protection is the one thing missing — it matters little on a site with no
  login, no forms and no user data.
- JSON-LD is escaped before it goes into a `<script>` tag, on top of origin ids
  already being constrained to `[A-Za-z0-9_.-]`.
- GitHub secret scanning and push protection are on; no token-shaped string
  appears anywhere in the history.

## Freshness

`.github/workflows/refresh.yml` refreshes daily (and on demand, and on
any push touching the pipeline):

1. restore `data/cache/` via `actions/cache`,
2. run the suites and static checks,
3. crawl with the `HF_TOKEN` secret,
4. rebuild and validate the snapshot,
5. build the site, then serve the export and check it,
6. commit `data/snapshot.json` and `public/llms.txt` if the data changed,
7. publish `out/` to GitHub Pages.

The schedule fires four times a day (`23 2,8,14,20 * * *` UTC) so a delayed or
dropped GitHub Actions tick catches up on the next slot instead of stalling
for days. The cheap `cadence` job reads `updatedAt` from the committed snapshot
(plus the cached `last-check.json` timestamp) and skips the refresh unless at
least 23 hours have elapsed. On scheduled runs, if the crawl produces no
snapshot data changes (no new models, updated model cards, or changed counts),
the workflow skips building and deploying and leaves the live website as-is;
otherwise it commits and publishes the updated export. The bot's own snapshot
commits keep the schedule alive: GitHub disables scheduled workflows in a
public repository after 60 days without repository activity.

A push that touches `src/`, `scripts/`, `tests/` or the pipeline runs the same
gates, so a build that prerenders but does not serve is caught before it reaches
Pages.

The pipeline being green says nothing about the deployed site. On 2026-10-20 the
refresh succeeded every day for twelve days while the live site stayed frozen on
an older snapshot, and no gate failed, because every gate watched git rather
than the host. `verify-freshness` now checks out `main` after the refresh and
fetches `/data/index.json` from the live site: any live timestamp older than the
committed snapshot fails, while a newer one passes so an unchanged-data refresh
can still deploy. A deploy that stops reaching the host is loud instead of
silent.

Nothing inside GitHub can notice a workflow that stops running altogether. A
successful refresh therefore pings an external check on [healthchecks.io](https://healthchecks.io)
(`HEARTBEAT_URL`), which emails when the ping stops arriving for four days. The
step is skipped while that secret is unset.

Because the cache is keyed by commit sha, a refresh only fetches cards whose
repository actually changed.

**Set the `HF_TOKEN` repository secret.** Without it the crawl is anonymous and
the Hub rate-limits it; every repo whose README fetch returns 429 is dropped from
the index, and the site quietly publishes less than yesterday. `npm run crawl`
warns loudly when the token is absent, and `scripts/verify/snapshot.mjs` refuses
a refresh that loses more than 10% of the index, repos, recipes or metrics against
the committed snapshot.

**Optionally set `AUTOMERGE_TOKEN`.** `GITHUB_TOKEN` cannot merge a pull request
that edits `.github/workflows/`, and the `workflows` scope is not grantable
through `permissions:`, so action bumps are the one dependency class the bot
cannot land by itself. A fine-grained PAT with contents, pull-requests and
workflows write, limited to this repository, closes that gap. Without it the
auto-merge job still finishes green: it prints what is missing and leaves the
PR for one click rather than failing.

**Nothing needs a human.** A failed crawl stops the run and leaves the last good
snapshot serving, rather than publishing a half-built one. A rejected `git push`
fails the job, so fresh data is never deployed without becoming the committed
source of truth; the next run retries. `updatedAt` alone does not count as a
change, so a refresh with no new or edited repository skips the commit but still
redeploys the fresh timestamp. Two further jobs report a failed refresh and warn
when the committed snapshot goes stale, so silence is never the failure signal.

Every generated artefact is derived from the snapshot, including `llms.txt` and
the JSON-LD `dateModified` on each model page, so nothing describing the data is
written by hand and left to rot.

---

## Layout

| Path | Contents |
| :-- | :-- |
| `src/app/` | route tree, all prerendered; `opengraph-image` was removed in favour of a committed `og.png` |
| `src/components/` | tables, badges, evidence primitives, explorers and paged family browsing |
| `src/lib/parse/` | model-card → structured metrics |
| `src/lib/ingest/` | classification, origin resolution, recipe grouping |
| `src/lib/scoring.ts`, `query.ts`, `dataset.ts` | scoring, filtering, build-time snapshot access |
| `scripts/` | offline pipeline (`crawl.ts`, `build-snapshot.ts`, `sync-public.ts`, `build-llms-txt.ts`) and the gate oracles |
| `public/` | generated browser artefacts: `data/index.json`, `llms.txt`, `og.png`, icons |
| `tests/` | Vitest suites plus verbatim real model cards in `tests/fixtures/cards/` |
| `data/` | committed `snapshot.json`; local `raw.json` and card caches |
| `AGENTS.md` files | per-directory contracts (DOX tree), enforced by gate G10 |
| `PLAN.md`, `GATES.md` | design record and gate results |

## Caveats

Read these before quoting a number from this site.

- **Every metric is self-reported by the publisher.** Nothing here is
  re-measured; the directory reports what cards claim and links to the source
  snippet it parsed.
- **`unverified` is not a claim that a row is false.** It means nothing
  corroborates the card. A publisher who uploads real weights and writes a
  dishonest number is verified and still wrong. Verification narrows the cheap
  attack; it does not close the problem.
- **Downloads are artifact counters, not people.** The headline sums every
  repository under a base model, so one ablation published 113 times counts 113
  times, and the three largest recipes are roughly 18% of the total. Read it as
  activity, not adoption.
- **A KL below `1e-4` is not a measurement.** Abliteration moves weights, so
  the reported divergence cannot round to nothing. 27 recipes claim one; they are
  flagged `implausible`, cannot be verified, and can never hold rank 1.
- **Refusal rates only compare within one card's own evaluation setup.** A card
  that omits a denominator stays unranked. Heretic's counter is a keyword
  heuristic and over-counts compliance wrapped in a disclaimer.
- **KL is hardware- and library-dependent.** Order-of-magnitude differences
  matter; 0.01 does not.
- A range such as `0-1/100` is recorded as its worst case (`1/100`).
- **Coverage is uneven on purpose.** Most discovered repositories are verified,
  and only those appear on a page; the rest are counted, not linked. The
  generated counts above give the exact figures for the committed snapshot.
- **An "Inherited" badge means the cited source publishes exactly those
  numbers.** It never appears on a repo that published a pair of its own.
- **An artifact with no published metrics gets no `/repo/` page.** It still
  appears in its model's artifact table, linking to the Hub.
- Model names change fast. If a family is missing, the fallback groups it under
  the first meaningful token; it will still be searchable by its exact name.
- The crawler keeps the previous parse when a fetch fails, so a rate-limited
  repo reappears the next day rather than vanishing. A run that still loses more
  than 10% of coverage is refused.
- Model weights and cards belong to their authors; this site only reads public
  Hub metadata.

## Contributing

Bug reports about a misread card or a wrong provenance link are the most useful
thing you can send — include the repository id and the exact line from the card.

Before opening a pull request, run the gates that cover what you touched
(`node scripts/verify/static.mjs` for any code change, `snapshot.mjs` if you
changed the pipeline, `suite.mjs tests/parse` for parser work). Parser changes
need a verbatim card fixture in `tests/fixtures/cards/`; do not tidy an existing
fixture, its mess is the regression surface. The per-directory `AGENTS.md` files
record the contracts each area has to keep, and gate G10 checks them.

## License

[MIT](LICENSE) for the code. The indexed model weights and model cards remain
the property of their authors and are only linked, never redistributed; the
derived metadata in `data/snapshot.json` is published under the same MIT terms.
