---
name: Heretic Directory
description: An evidence atlas for comparing publisher-reported Heretic model conversions.
colors:
  background: "#07111f"
  surface: "#091624"
  surface-raised: "#0d1b2d"
  surface-sunken: "#06101c"
  ink: "#eef3f8"
  ink-muted: "#8fa3b8"
  ink-inverse: "#07111f"
  line: "#22364b"
  line-strong: "#36516d"
  control-border: "#5f7a94"
  accent: "#ff7849"
  accent-strong: "#ff9a75"
  verified: "#74e2bd"
  warning: "#f4bf64"
typography:
  display:
    fontFamily: "Bricolage Grotesque, Arial, sans-serif"
    fontSize: "clamp(2.5rem, 3.6vw, 3.5rem)"
    fontWeight: 700
    lineHeight: 1.02
    letterSpacing: "-0.04em"
  headline:
    fontFamily: "Bricolage Grotesque, Arial, sans-serif"
    fontSize: "clamp(2.15rem, 5vw, 3.8rem)"
    fontWeight: 700
    lineHeight: 1.02
    letterSpacing: "-0.035em"
  title:
    fontFamily: "Bricolage Grotesque, Arial, sans-serif"
    fontSize: "clamp(1.35rem, 2.5vw, 1.65rem)"
    fontWeight: 650
    lineHeight: 1.2
    letterSpacing: "-0.025em"
  body:
    fontFamily: "Geist, ui-sans-serif, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.55
    letterSpacing: "normal"
  data:
    fontFamily: "Geist Mono, ui-monospace, monospace"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "0.06em"
    fontFeature: "tnum"
rounded:
  sm: "8px"
  md: "12px"
  pill: "999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
  "2xl": "32px"
components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.ink-inverse}"
    rounded: "{rounded.sm}"
    padding: "9px 15px"
  button-primary-hover:
    backgroundColor: "{colors.accent-strong}"
    textColor: "{colors.ink-inverse}"
    rounded: "{rounded.sm}"
    padding: "9px 15px"
  button-secondary:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    padding: "9px 15px"
  field:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    padding: "9px 11px"
  badge:
    backgroundColor: "transparent"
    textColor: "{colors.ink-muted}"
    rounded: "{rounded.pill}"
    padding: "2px 7px"
  panel:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "clamp(18px, 3vw, 24px)"
  nav-link:
    backgroundColor: "transparent"
    textColor: "{colors.ink-muted}"
    rounded: "7px"
    padding: "8px 11px"
---

# Design System: Heretic Directory

## Overview

**Creative North Star: "Evidence Atlas"**

Heretic Directory is a dark scientific directory, not a generic model dashboard. Its visual authority comes from real provenance, measured traces and divided evidence regions. The interface makes the original model, the conversion and the downloadable artifact readable as one chain.

Product truth, audience, data limits and static-export constraints live in [PRODUCT.md](PRODUCT.md). This document describes the implemented visual language only.

**Key Characteristics:**

- Midnight-navy surfaces with off-white ink and blue-gray secondary text.
- Signal orange for action and score; mint for provenance; amber for uncertainty.
- Bricolage Grotesque display type, Geist body type and Geist Mono measurements.
- Hairline rules, open panels and a restrained 12px container radius.
- Real metric traces and model evidence instead of decorative imagery.
- Dense desktop tables that become complete, readable mobile result rows.

## Colors

The palette is cool, quiet and high-contrast. Color reinforces evidence states but never replaces their labels.

### Primary

- **Signal Orange:** primary actions, active navigation, score emphasis, metric fills and the share-card domain.
- **Signal Orange Strong:** hover state for orange actions.

### Secondary

- **Verified Mint:** `weights present`, corroborated provenance and the verified-repository count on the social card.

### Tertiary

- **Warning Amber:** unverified, implausible, gated and other uncertainty states.

### Neutral

- **Midnight Navy:** page ground and browser theme color.
- **Atlas Surface:** standard panels, tables and controls.
- **Raised Surface:** fields, secondary buttons and raised evidence regions.
- **Sunken Surface:** metric tracks, evidence snippets and footer ground.
- **Off-white Ink:** headings, values and primary copy.
- **Blue-gray Ink:** secondary copy, labels and helper text.
- **Inverse Ink:** text on signal orange.
- **Decorative Line:** dividers and panel boundaries.
- **Strong Line:** stronger dividers, scrollbars and the social-card measurement rule.
- **Control Border:** interactive boundaries that remain visible against control surfaces.

**The Evidence Color Rule.** Orange means act or compare, mint means provenance is present, and amber means uncertainty. Every colored state also carries words or an accessible label.

Measured contrast: ink on background is 16.96:1; muted ink on background is 7.30:1 and on surface is 7.03:1; inverse ink on orange is 7.25:1; control border is 4.08:1 on surface and 3.88:1 on raised surface.

## Typography

- **Display Font:** Bricolage Grotesque with Arial and sans-serif fallbacks.
- **Body Font:** Geist with system-ui and sans-serif fallbacks.
- **Data Font:** Geist Mono with ui-monospace and monospace fallbacks.

The display face gives the directory an editorial voice. Geist keeps dense evidence readable. Geist Mono is reserved for measurements, canonical ids, compact scientific labels and tabular values.

### Hierarchy

- **Display:** 700, `clamp(2.5rem, 3.6vw, 3.5rem)`, line height 1.02. Home promise only.
- **Headline:** 700, `clamp(2.15rem, 5vw, 3.8rem)`, line height 1.02. Page introductions.
- **Title:** 650, `clamp(1.35rem, 2.5vw, 1.65rem)`, line height 1.2. Section and panel headings.
- **Body:** 400, 15px, line height 1.55. Primary reading voice; long-form methodology uses a 50ch cap, about 70 characters per line in Geist.
- **Data:** 400-700, usually 10-12px on dense desktop surfaces and at least 12px on mobile evidence. Tabular numerals for tables and metrics.

**The Measured Voice Rule.** Monospace appears where alignment, precision or canonical identity matters, not as a generic "technical" decoration. Display headings use balanced wrapping and tracking no tighter than -0.04em.

## Layout

- The shell is centered at 1180px with a 2rem default gutter, 1.5rem at 720px and below, and 3rem from 768px.
- Main content uses `clamp(2rem, 5vw, 4.25rem)` vertical padding. Major home sections use `clamp(4rem, 8vw, 6.5rem)` separation.
- The sticky header is 76px tall on desktop. At 1080px and below, primary navigation moves behind a labelled disclosure. At 720px and below, global search occupies a second header row and the header becomes 116px tall.
- Root scroll padding and fragment offsets use `--header-height`, so skip links, methodology anchors and sticky table headers clear the shell.
- The footer uses a sunken surface, a two-column link region and a compact provenance/refresh line. It stacks at 720px.
- The home hero is a two-column promise plus real model passport. It becomes one column at 900px.
- Shared recipe tables appear from 721px; explorer tables wait until 1024px. Model and artifact tables appear from 900px. Their mobile list equivalents preserve the same evidence.
- Family grids move from one column at 520px and below to two, three at 768px, and four at 1080px. The full family directory is searchable and paged at 24 rows; family detail pages page measured models and keep unmeasured models in a separate collapsed disclosure.
- Explorer primary filters pair into two columns at 720px and below, with search across the full row. Advanced filters remain a collapsed native disclosure and every filter target is at least 44px.
- Summary strips move from four columns to two at 720px. Detail facts and metric pairs stack before any page-level horizontal scrolling is introduced.
- Methodology navigation is a sticky 210px rail on desktop and a horizontal section strip at 900px and below.

Responsive rules cover the 320px minimum through 390px, 768px, 1080px, 1280px and 1440px layouts. The accepted visual screenshot set covers 390px and 1440px.

## Elevation & Depth

The system is flat by default: tonal surfaces and 1px rules carry structure. There are no gradients, glass effects or general-purpose card shadows.

The model passport is the one elevated signature surface. It uses `0 18px 50px color-mix(in oklab, var(--background) 55%, transparent)` with a hairline border and a 2px orange top rule. Other panels use a single decorative border without a shadow.

Motion is limited to the home entrance and state feedback. Hero copy rises 10px over 480ms; the passport follows after 80ms. Hover transitions use 150ms ease-out. `prefers-reduced-motion` reduces animations and transitions to 0.01ms and disables smooth scrolling.

## Shapes

- Standard controls use an 8px radius.
- Panels, tables and the model passport use a 12px radius.
- Badges and metric tracks use pill geometry.
- Borders are 1px hairlines; interactive controls use the stronger control-border token.
- The favicon is a 64px viewBox with a 12px corner radius and three crisp, descending measurement bars. `public/icon.svg` is the master for the 192px and 512px PNGs and the 16/32/48 ICO.
- No nested cards, decorative gradient meshes or fake dashboard widgets.

## Components

### Buttons and fields

- **Primary Button:** orange fill, inverse ink, 8px radius, 9px by 15px padding and 700 label. Hover moves to orange-strong.
- **Secondary Button:** raised surface, ink label and control-border stroke. Hover lightens the surface and strengthens the border.
- **Quiet Action:** transparent reset or utility action with orange text and a 44px minimum target.
- **Search Field:** a divided search input and orange submit action inside one clipped control. It has an inset focus outline; the wider field adds a 3px orange focus ring.
- **Field:** raised surface, control-border stroke, 8px radius and 42px minimum height; filter fields use 44px.
- **Focus:** visible 2px orange outline with 3px offset. Controls inside clipped regions use an inset outline.

### Status, identity and measurement

- **Badge:** compact pill with neutral, good, warning or accent tone. Desktop metadata may be 10px; mobile evidence is at least 12px.
- **Score Pill:** mono, tabular, at least 44px wide and two-decimal evidence precision. Every score uses signal orange; score value never selects mint, amber or neutral.
- **Verification Badge:** newcomer-facing `weights present` wording with a screen-reader explanation that this is provenance, not independent evaluation.
- **Stat:** display-face value with a mono uppercase label and optional muted hint.
- **Breadcrumbs:** wrapped, muted wayfinding with a current-page label and no invented hierarchy.
- **HubLink:** normal external source link when live, plain text when dead, and an explicit gated badge when access is restricted.
- **Metric Trace:** label, finite formatted value, direction sentence and a real proportional track. Unavailable values read `Unavailable` and use an empty dashed track. KL uses a logarithmic track capped at KL 10; values above 10 keep their printed precision and carry an explicit `over cap` label.
- **Artifact Title:** a human-readable H1 derived from the resolved origin/model, format, quant and author. The full repository id remains secondary canonical metadata; missing fields fall back without inventing identity.

### Panels, tables and evidence

- **Panel:** surface fill, decorative hairline, 12px radius and responsive 18-24px padding. Divided panels replace nested cards.
- **Table:** surface fill, hairline rows, mono uppercase headers and tabular numerals. Wide shared tables may scroll internally; explorer tables switch to result rows before that is necessary.
- **Mobile Result Row:** preserves rank, model identity, score, params, KL, refusals, evidence, source, formats and downloads without shrinking a desktop table.
- **Model Passport:** the current top verified conversion, with canonical id, score, KL/refusal traces, provenance labels, repository, params, formats, source action and capability caveat.
- **Evidence Panel:** a divided best-conversion or provenance region with a safe source action and a native disclosure containing the verbatim model-card snippet.
- **Artifact Ledger:** desktop table or mobile rows with repository identity, type, formats, metric confidence, downloads and update date.
- **Lineage Strip:** original model to conversion to downloadable artifacts. Counts stay scoped to the named conversion.
- **Family Tile / Row:** family identity, model and conversion counts, top-reported score cue and secondary download context. A raw top score is never labelled as a verified best.

### Explorer and reading states

- **Newcomer Entry:** the home hero defines Heretic and abliteration in one plain-language sentence and offers a prominent `New here?` link to the methodology's plain-language section.
- **Project Notice:** a slim sunken strip below the header thanks p-e-w by name, acknowledges the archive, and links to his farewell. It reads as a human note, not a corporate announcement, and is a labelled `aside` landmark outside the main content.

- **Filter Bar:** visible primary controls plus a native `details`/`summary` advanced disclosure. Labels remain attached to every control. Mobile primary controls use two columns with search full width; the fieldset is disabled until the full index is ready or after a failed request.
- **Result Summary:** live count, total context, per-page control and reset. Loading is announced politely and the region exposes `aria-busy`. A failed full-index request stops loading, keeps the prerendered selection and displays an explicit partial-index warning with filters paused.
- **Pagination:** labelled previous/next actions with disabled states and a live page status.
- **Empty State:** names the problem and offers recovery. Explorer empty states retain reset; failed full-index fetches keep the prerendered result set.
- **Glossary:** native disclosure with plain-language definitions for every domain term used by the tables.
- **Methodology Navigation:** stable fragment links to the seven guide sections, with sticky-header clearance and a horizontal mobile strip.

### Evidence and data display

- Scores use two decimals where they are evidence; a real 99.99 is never rounded to 100.0.
- KL traces use a logarithmic `log1p` domain capped at 10, while the printed value keeps its own precision.
- Refusal traces use refusals divided by their published denominator and retain the original count beside the percentage. Artifact original-refusal counts never acquire a `/100` denominator when the published total is null.
- Missing, negative, non-finite or physically invalid trace inputs are unavailable, never zero.
- Score direction is described as conversion cleanliness, not model capability.
- Every metric remains publisher-reported; the interface never implies that the directory re-ran an evaluation.

### Assets and sharing

- `public/icon.svg` uses the midnight ground, two signal-orange measurement bars and one verified-mint bar. It carries the accessible label `Heretic Directory`. The 192px Apple icon, 512px PNG and 16/32/48 ICO are generated from this master.
- `src/app/og/route.tsx` renders a 1200x630 social card with the same mark and wordmark, the Evidence Atlas palette, a measurement rule, the current hero promise and real snapshot totals.
- Counts come from `snapshot.totals.origins`, `rankedRecipes` and `verifiedRepos` at build time. No count is hand-written into the card.
- `npm run build` generates `public/og.png` and `out/og.png`; metadata advertises that real file with a `v=` cache-buster derived from the UI revision and snapshot timestamp.
- The browser theme color matches the page background through the Next.js viewport export.

## Do's and Don'ts

### Do:

- **Do** use semantic color tokens and shared primitive classes before adding page-specific CSS.
- **Do** keep provenance, uncertainty and score direction visible in words as well as color.
- **Do** preserve two-decimal score evidence, finite/null-safe traces and real snapshot counts.
- **Do** keep one H1, logical headings, labelled controls, a skip link and visible keyboard focus.
- **Do** preserve table/list equivalence and remove secondary columns before removing meaning.
- **Do** keep mobile metadata at least 12px and navigation, filter, pagination and mobile artifact-link targets at least 44px; compact desktop buttons may be 40px.
- **Do** use Phosphor icons in one family, plain anchors for internal navigation and `HubLink` for external Hugging Face targets.
- **Do** regenerate the icon and social card through the build when their source direction changes.

### Don't:

- **Don't** invent metrics, fabricate proof or describe verification as independent evaluation.
- **Don't** use orange for generic decoration, mint for ordinary success or amber without an uncertainty label.
- **Don't** add gradients, glass, nested cards, fake charts or decorative model imagery.
- **Don't** use monospace as costume, system display type as the brand voice or tracking tighter than -0.04em.
- **Don't** collapse a desktop table into tiny clipped columns or introduce page-level horizontal scrolling.
- **Don't** remove focus outlines, reduced-motion support, native disclosure behavior or accessible metric labels.
- **Don't** hand-edit generated social-card rasters or publish a query-string image URL on a static host.
