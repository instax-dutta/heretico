# Heretic Directory UI Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the Heretic Directory visual system and navigation with a distinctive, beginner-friendly evidence atlas while preserving every route, metric, dataset contract, and static-export constraint.

**Architecture:** Keep Next.js App Router, React, TypeScript, Tailwind v4, and the existing snapshot/query layer. Rebuild shared primitives and page composition around semantic tokens, a responsive shell, plain-language navigation, real metric traces, and accessible tables that collapse into readable mobile result rows. No runtime API, no `next/link`, no client import of `lib/dataset.ts`.

**Tech Stack:** Next.js 16 App Router, React 19, TypeScript, Tailwind v4, `next/font/google` (Bricolage Grotesque, Geist, Geist Mono), Vitest, existing verification scripts.

**Spec:** `PRODUCT.md` and `.impeccable/surface-briefs/src-app-page.md`.

## Global Constraints

- Dark-only interface; no `dark:` variants.
- Internal links are plain `<a href>` elements.
- Every route remains prerendered and statically exportable.
- Dynamic routes keep `dynamicParams = false` and snapshot-backed `generateStaticParams`.
- Client components never import `lib/dataset.ts`.
- Preserve all current URLs, lowercase path behavior, metadata, JSON-LD, sitemap, robots, and `ok|gated|dead` link semantics.
- Never invent metrics or independent verification claims.
- No emoji; icons come from one installed icon family.
- Body contrast at least 4.5:1, large text at least 3:1.
- Visible keyboard focus, reduced-motion support, labelled controls, and no page-level horizontal scroll at 390px.
- Image generation was attempted and failed due provider credit exhaustion; this session is code-first with real data visualizations.
- Visible copy may be rewritten for newcomer clarity, but `scripts/verify/app-smoke.mjs` needles must be updated in the same task to assert the new intended content rather than weakened.
- Regenerate `public/icon.svg` and `public/og.png` in the final visual pass so share/preview surfaces match the new identity.

---

### Task 1: Design tokens, typography, and application shell

**Files:**
- Modify: `src/app/globals.css`
- Modify: `src/app/layout.tsx`
- Create: `src/components/SiteHeader.tsx`
- Create: `src/components/SiteFooter.tsx`
- Create: `src/components/SearchForm.tsx`
- Modify: `src/components/ui.tsx`
- Modify: `src/app/AGENTS.md`
- Modify: `src/components/AGENTS.md`

**Interfaces:**
- Produces: CSS tokens `--background`, `--surface`, `--surface-raised`, `--ink`, `--ink-muted`, `--line`, `--accent`, `--verified`, `--warning`; shared classes `.site-shell`, `.page-header`, `.section-heading`, `.panel`, `.button-primary`, `.button-secondary`, `.field`, `.table-shell`.
- Produces: `SiteHeader`, `SiteFooter`, `SearchForm`, redesigned `Card`, `Stat`, `Badge`, `ScorePill`, `VerificationBadge`, `MetricLegend`, `Breadcrumbs`, `HubLink`.

- [ ] Replace `globals.css` with the midnight-navy/signal-orange token system, Bricolage/Geist typography, focus/selection/scrollbar/control theming, responsive shell, panel, button, field, table, badge, score, metric-trace, and reduced-motion styles.
- [ ] Rebuild `layout.tsx` with Bricolage Grotesque display, Geist body, Geist Mono data, skip link, `SiteHeader`, `<main id="main-content">`, and `SiteFooter`.
- [ ] Implement `SiteHeader` with desktop nav, global `SearchForm`, mobile disclosure menu, active-route styling, and accessible labels.
- [ ] Implement `SiteFooter` with plain-language methodology, source, refresh, and independence links.
- [ ] Rebuild `ui.tsx` primitives using semantic classes and one icon family; preserve all exported names and link-status behavior.
- [ ] Update DOX contracts for the new shell/components and verify `npm run typecheck`, `npm test`, `node scripts/verify/static.mjs`, `node scripts/verify/security.mjs`.

### Task 2: Home and discovery entry points

**Files:**
- Modify: `src/app/page.tsx`
- Modify: `src/components/RecipeTable.tsx`
- Create: `src/components/MetricTrace.tsx`
- Create: `src/lib/metric-trace.ts`
- Create: `tests/metric-trace.test.ts`
- Create: `src/components/FeaturedModel.tsx`
- Create: `src/components/QuickPaths.tsx`

**Interfaces:**
- Consumes: `getSnapshot`, `getTopRows`, `LeaderboardRow`, `Recipe`, `Origin`, and `.superpowers/sdd/2026-11-30-ui-redesign/visual-direction.md`.
- Produces: `metric-trace.ts` pure bar-domain helpers; `MetricTrace` for KL/refusal/score real-data bars; `FeaturedModel`; `QuickPaths`; responsive `RecipeTable` with desktop table and mobile rows.

- [ ] Add a focused failing test for `metric-trace.ts` bar bounds and unavailable values before implementing it.
- [ ] Rebuild home hero with left-aligned promise, original-model search, plain-language helper, and real top-model evidence panel.
- [ ] Add compact data summary, three clear discovery paths, top conversions table, family browser, and plain-language trust/glossary sections.
- [ ] Add `MetricTrace` using actual `kl`, `refusals`, `refusalTotal`, and `score`; no synthetic data.
- [ ] Make `RecipeTable` responsive: semantic table on desktop, ranked result rows on mobile, consistent evidence labels and safe Hub links.
- [ ] Update `scripts/verify/app-smoke.mjs` home needles to the intentional new heading/section labels in the same commit.
- [ ] Verify home content against snapshot and run `npm run build` plus `app-smoke`.

### Task 3: Leaderboard and model explorers

**Files:**
- Modify: `src/app/leaderboard/page.tsx`
- Modify: `src/app/models/page.tsx`
- Modify: `src/components/LeaderboardExplorer.tsx`
- Modify: `src/components/ModelExplorer.tsx`
- Create: `src/components/FilterBar.tsx`
- Create: `src/components/Pagination.tsx`
- Create: `src/components/ResultSummary.tsx`

**Interfaces:**
- Consumes: existing query types/helpers, `Origin`, `LeaderboardRow`, `SIZE_CLASSES`, and `.superpowers/sdd/2026-11-30-ui-redesign/visual-direction.md`.
- Produces: shared accessible filter controls, reset action, result summary, pagination, mobile model rows.

- [ ] Rebuild explorer page headers with plain-language intent and compact glossary access.
- [ ] Add primary filter row plus `Advanced filters` disclosure; preserve every existing filter and URL parameter.
- [ ] Add clear result counts, loading state, empty state with recovery copy, reset filters, and accessible pagination.
- [ ] Rebuild leaderboard table with score bars, evidence dots, sticky header, and mobile result rows.
- [ ] Rebuild model explorer with desktop table and mobile model rows; preserve search/filter/sort behavior.
- [ ] Update `scripts/verify/app-smoke.mjs` explorer needles only where intentional copy changed; keep assertions substantive.
- [ ] Verify filtering, pagination, URL state, empty states, and mobile overflow with existing tests and build.

### Task 4: Family, model, artifact, and methodology pages

**Files:**
- Modify: `src/app/families/page.tsx`
- Modify: `src/app/families/[slug]/page.tsx`
- Modify: `src/app/models/[...id]/page.tsx`
- Modify: `src/app/repo/[...id]/page.tsx`
- Modify: `src/app/methodology/page.tsx`
- Create: `src/components/PageIntro.tsx`
- Create: `src/components/EvidencePanel.tsx`
- Create: `src/components/ArtifactList.tsx`
- Create: `src/components/MethodologyNav.tsx`

**Interfaces:**
- Consumes: existing dataset functions and domain types, plus `.superpowers/sdd/2026-11-30-ui-redesign/visual-direction.md`.
- Produces: consistent page introductions, evidence panels, artifact lists, methodology section navigation.

- [ ] Rebuild family index as an editorial directory with counts and best-score cues.
- [ ] Rebuild family detail with best-per-model table, full model list, and unmeasured state.
- [ ] Rebuild model detail with lineage, best-conversion evidence panel, metric traces, measured versions, and responsive artifacts.
- [ ] Rebuild artifact detail with published metrics, provenance, evidence snippet, benchmarks, and source links.
- [ ] Rebuild methodology as a readable guide with section nav, formula panel, glossary links, and unchanged factual copy.
- [ ] Update `scripts/verify/app-smoke.mjs` detail/methodology needles only where intentional copy changed; preserve metadata, JSON-LD, route and link-status assertions.
- [ ] Run full gates, static export, SEO, app smoke, security, DOX, tests, typecheck, and build.

### Task 5: Browser verification and finish review

**Files:**
- Create: `.impeccable/review/desktop.png`
- Create: `.impeccable/review/mobile.png`
- Create: `DESIGN.md`
- Modify: `GATES.md` only if measured evidence changes.

- [ ] Start production server from `out/` and capture desktop 1440px and mobile 390px screenshots of home, leaderboard, models, model detail, artifact detail, families, and methodology.
- [ ] Regenerate `public/icon.svg` and `public/og.png` from the new identity; verify both resolve in the export.
- [ ] Inspect screenshots for hierarchy, contrast, overflow, loading/empty/error states, keyboard focus, reduced motion, and newcomer comprehension.
- [ ] Run Web Interface Guidelines review and Impeccable detector once; fix material findings in one batch.
- [ ] Spawn a fresh finish reviewer with screenshots, original request, product truth, direction contract, and detector findings.
- [ ] Apply required fixes, recapture once, obtain verdict, write `DESIGN.md` from the built world, and run final gates.
