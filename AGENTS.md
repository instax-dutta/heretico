# DOX framework

- DOX is highly performant AGENTS.md hierarchy installed here
- Agent must follow DOX instructions across any edits

## Core Contract

- AGENTS.md files are binding work contracts for their subtrees
- Work products, source materials, instructions, records, assets, and durable docs must stay understandable from the nearest applicable AGENTS.md plus every parent AGENTS.md above it

## Read Before Editing

1. Read the root AGENTS.md
2. Identify every file or folder you expect to touch
3. Walk from the repository root to each target path
4. Read every AGENTS.md found along each route
5. If a parent AGENTS.md lists a child AGENTS.md whose scope contains the path, read that child and continue from there
6. Use the nearest AGENTS.md as the local contract and parent docs for repo-wide rules
7. If docs conflict, the closer doc controls local work details, but no child doc may weaken DOX

Do not rely on memory. Re-read the applicable DOX chain in the current session before editing.

## Update After Editing

Every meaningful change requires a DOX pass before the task is done.

Update the closest owning AGENTS.md when a change affects:

- purpose, scope, ownership, or responsibilities
- durable structure, contracts, workflows, or operating rules
- required inputs, outputs, permissions, constraints, side effects, or artifacts
- user preferences about behavior, communication, process, organization, or quality
- AGENTS.md creation, deletion, move, rename, or index contents

Update parent docs when parent-level structure, ownership, workflow, or child index changes. Update child docs when parent changes alter local rules. Remove stale or contradictory text immediately. Small edits that do not change behavior or contracts may leave docs unchanged, but the DOX pass still must happen.

## Hierarchy

- Root AGENTS.md is the DOX rail: project-wide instructions, global preferences, durable workflow rules, and the top-level Child DOX Index
- Child AGENTS.md files own domain-specific instructions and their own Child DOX Index
- Each parent explains what its direct children cover and what stays owned by the parent
- The closer a doc is to the work, the more specific and practical it must be

## Child Doc Shape

- Create a child AGENTS.md when a folder becomes a durable boundary with its own purpose, rules, responsibilities, workflow, materials, or quality standards
- Work Guidance must reflect the current standards of the project or user instructions; if there are no specific standards or instructions yet, leave it empty
- Verification must reflect an existing check; if no verification framework exists yet, leave it empty and update it when one exists

Default section order:
- Purpose
- Ownership
- Local Contracts
- Work Guidance
- Verification
- Child DOX Index

## Style

- Keep docs concise, current, and operational
- Document stable contracts, not diary entries
- Put broad rules in parent docs and concrete details in child docs
- Prefer direct bullets with explicit names
- Do not duplicate rules across many files unless each scope needs a local version
- Delete stale notes instead of explaining history
- Trim obvious statements, repeated rules, misplaced detail, and warnings for risks that no longer exist

## Closeout

1. Re-check changed paths against the DOX chain
2. Update nearest owning docs and any affected parents or children
3. Refresh every affected Child DOX Index
4. Remove stale or contradictory text
5. Run existing verification when relevant
6. Report any docs intentionally left unchanged and why

---

## Project: Heretic Directory

A static, human-facing directory of Heretic (abliterated) models on Hugging Face.
It resolves every repo to its canonical upstream model, groups artifacts into
ablation recipes, and ranks them by KL divergence and refusal rate.

### Stack

- Next.js 16 App Router, React 19, TypeScript, Tailwind v4
- Static export (`output: "export"`) deployed on GitHub Pages; no server runtime, no API
- Data: `data/snapshot.json`, built offline by `scripts/crawl.ts` + `scripts/build-snapshot.ts`
- Tests: Vitest; gates: `GATES.md` + `scripts/verify/*.mjs`

### Rules

- Never invent a metric. If a model card does not publish KL and refusals, the
  artifact is unranked and marked as such.
- `data/snapshot.json` is the single source of truth for the site. Do not read
  Hugging Face at request time. `data/raw.json` and `data/cache/` are local crawl
  artifacts and stay out of git.
- Pure logic lives in `src/lib` and is unit-tested before use in pages.
- Client components may not import `src/lib/dataset.ts` (build-time fs access).
- Keep the site static-exportable: no route handlers, no server actions, no
  `searchParams` in server pages.
- Internal links are plain `<a>` anchors, never `next/link`. The App Router
  emits four RSC payloads per route (23,156 files, about 430 MB in the final
  build); `scripts/prune-rsc-payloads.ts` deletes them so the export fits
  GitHub Pages, leaving 5,830 files, 281.9 MiB of file content and about 317 MiB
  allocated (`du` reports the allocation); a `<Link>` would fetch files that are
  no longer published.
- Actions are pinned to 40-character commit SHAs, never tags: the workflow
  holds `contents: write` and `pages: write`, so a moved tag would run
  attacker code with push rights. Dependabot moves the pins monthly, and action
  bumps of any size auto-merge once CI is green — sound only because
  `ci.yml`'s `pages-dry-run` job actually runs the pages actions. That job must
  not be removed; `security.mjs` fails if it is.
- Dependabot also auto-merges npm patch bumps and dev-only minor bumps after CI.
  A production minor and every npm major wait for a human, because a major can
  change runtime behaviour without failing a build. TypeScript majors are
  ignored until `typescript-eslint` supports TS 7.x, because they fail the lint
  gate deterministically. The full decision table is in `scripts/AGENTS.md`.
- `GITHUB_TOKEN` cannot merge a pull request that edits `.github/workflows/`;
  the `workflows` scope is not grantable through `permissions:`. Action bumps
  therefore merge only when the optional `AUTOMERGE_TOKEN` secret (fine-grained
  PAT: contents, pull-requests, workflows = write) is present. Without it the
  job logs why and leaves the PR for one click, rather than failing.
- No workflow triggers on `pull_request_target` except
  `dependabot-auto-merge.yml`, which needs a writable token that Dependabot's
  forced read-only `pull_request` runs cannot give. That file must never
  contain `actions/checkout` and must gate on `dependabot[bot]`; `security.mjs`
  enforces all three. `ci.yml` uses plain `pull_request`, so a fork PR never
  receives secrets.
- The CSP meta tag in `src/app/layout.tsx` is the only header hardening
  GitHub Pages allows. Do not add `unsafe-eval`; keep `default-src 'self'`.
- `main` is deliberately unprotected. The refresh bot pushes the snapshot
  directly to it, and a required-check ruleset would reject that push and
  silently stop the site updating. Reduce blast radius instead: pinned
  actions and per-job `permissions`.
- `npm test`, `npm run typecheck`, `npm run build` must pass before a commit.
- Route types are generated into `.next/`, which is gitignored: run
  `next typegen` (or `npm run typecheck`) before expecting tsc to see
  `PageProps`/`LayoutProps` in a fresh clone.

### Automation

- Three workflow files in `.github/workflows/`, plus Dependabot's hosted updater:
  - `refresh.yml` — the only path that publishes: cadence gate, crawl,
    snapshot, gates, build, prune, Pages upload, commit, deploy, live-freshness
    check. Refreshes every 24 hours off four UTC schedule ticks
    (`23 2,8,14,20 * * *`), on demand, and on any push to `main` touching the
    pipeline; the `cadence` job skips the refresh while the last check/update is
    under 23 hours old, and scheduled runs skip building and deploying when
    snapshot data is unchanged.
  - `ci.yml` — the same gates plus `pages-dry-run` on every pull request.
  - `dependabot-auto-merge.yml` — merges dependency bumps once CI is green.
  - Dependabot's own updater — monthly, Monday.
- A failed refresh opens a labelled `refresh-failure` issue and the next green
  run closes it. An open issue therefore means "broken right now". The repair
  list is in `scripts/AGENTS.md`, not here.
- Three repository secrets: `HF_TOKEN` (required, read-only),
  `AUTOMERGE_TOKEN` (fine-grained PAT; without it action bumps wait for one
  click), and `HEARTBEAT_URL` (optional healthchecks.io ping URL; without it the
  heartbeat step is skipped and nothing outside GitHub notices a pipeline that
  stops running).
- Dependabot runs monthly with at most one open PR per ecosystem. Its PRs and
  workflow-run emails are GitHub notifications, not something `dependabot.yml`
  can disable: use the repository's **Watch → Custom** setting to turn off Pull
  requests, and **Settings → Notifications → Actions → Email → Ignore** to stop
  workflow-run mail while keeping issue and security-alert email.
- Deployed to GitHub Pages at `hdir.sdad.pro`. The domain is written once, in
  `src/lib/site.ts`; nothing else hardcodes it.

### Documentation Map

- `PRODUCT.md` — product truth, audience, evidence limits and constraints
- `DESIGN.md` — shipped Evidence Atlas tokens, components, motion and assets
- `README.md` — what the directory is, how the pipeline works, commands, routes,
  scoring, verification, deploy and caveats
- `LICENSE` — MIT for the code; model weights and cards stay with their authors
- `PLAN.md` — design record: data model, route table, depth tree
- `GATES.md` — acceptance gates with their measured evidence
- `/methodology/` — scoring, confidence and provenance for site visitors
- `AGENTS.md` tree — per-directory contracts, enforced by `scripts/verify/dox.mjs`

### User Preferences

- Hosting is GitHub Pages (free tier, public repository). `public/.nojekyll`
  and `public/CNAME` must stay committed: without the first, Pages runs Jekyll
  and silently drops `_next/`, serving a blank site; without the second, the
  custom domain resets to `*.github.io` on every deploy.
- Humans first: no public JSON API. The one deliberate machine-facing surface is
  `public/llms.txt`, generated from the snapshot for AI crawlers; `robots.ts`
  welcomes those crawlers for exactly that reason and refuses bulk scrapers.
- Functional completeness and the Evidence Atlas visual system are shipping requirements.
- Commit small, atomic, revertible changes.

## Child DOX Index

- `src/AGENTS.md` — application and library source
- `src/app/AGENTS.md` — route tree and rendering constraints
- `src/components/AGENTS.md` — client/server component split
- `src/lib/AGENTS.md` — domain logic, scoring, query, snapshot
- `src/lib/parse/AGENTS.md` — model-card parsing
- `src/lib/ingest/AGENTS.md` — classification, origin resolution, recipes
- `scripts/AGENTS.md` — crawl, snapshot build, verification gates
- `tests/AGENTS.md` — TDD suites and fixtures
- `data/AGENTS.md` — committed snapshot and ignored crawl caches

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
