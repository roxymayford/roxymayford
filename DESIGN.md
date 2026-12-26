---
name: roxymayford — GitHub Profile Visual System
description: Unified porto-new Electric Cobalt + Warm Dusk Sand 8x8 Bayer ordered-dither, face-free editorial SVG profile system with 2-zone FDE Architecture Blueprint, anonymized 3D E2E Flow Map, Stream Graph, and Bencho Neon Thermal Heatmap.
colors:
  electric-cobalt: "#1332D6"
  deep-royal-cobalt: "#081358"
  glacier-sky: "#5AB9FC"
  glacier-soft: "#C7E8FF"
  warm-dusk-sand: "#AE9F86"
  warm-dusk-peach: "#E8B49A"
  warm-crest: "#FFE5CE"
  ember-signal: "#EB6438"
  failure-red: "#FF2A52"
  planetary-dome: "#070B1C"
  abyss-ground: "#07080F"
  shadow-void: "#02040C"
  archival-ink: "#F7F6F2"
  archival-bone: "#EDE6D7"
  glacier-poster: "#9AC5F0"
  github-shell-light: "#FFFFFF"
  github-shell-dark: "#0D1117"
  neon-rose: "#FF286E"
  neon-amber: "#FFB24A"
typography:
  hero-display:
    fontFamily: "'Instrument Serif', Georgia, 'Times New Roman', serif"
    fontSize: "84px"
    fontWeight: 400
    lineHeight: 0.92
    letterSpacing: "-0.03em"
  contact-display:
    fontFamily: "'Instrument Serif', Georgia, 'Times New Roman', serif"
    fontSize: "58px"
    fontWeight: 400
    lineHeight: 1.0
    letterSpacing: "-0.028em"
  editorial-lead:
    fontFamily: "'Geist', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
    fontSize: "24px"
    fontWeight: 400
    lineHeight: 1.25
    letterSpacing: "-0.03em"
  metric-figure:
    fontFamily: "'Geist', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
    fontSize: "26px"
    fontWeight: 700
    lineHeight: 1.05
    letterSpacing: "-0.03em"
  body:
    fontFamily: "'Geist', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
    fontSize: "12.5px"
    fontWeight: 400
    lineHeight: 1.45
    letterSpacing: "0em"
  mono-telemetry:
    fontFamily: "'Geist Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, monospace"
    fontSize: "10.5px"
    fontWeight: 500
    lineHeight: 1.35
    letterSpacing: "0.10em"
  mono-micro:
    fontFamily: "'Geist Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, monospace"
    fontSize: "8.5px"
    fontWeight: 500
    lineHeight: 1.3
    letterSpacing: "0.08em"
rounded:
  none: "0px"
  plate: "2px"
  shell-mobile: "4px"
  shell-desktop: "6px"
  pill: "12px"
spacing:
  xs: "6px"
  sm: "10px"
  md: "16px"
  lg: "24px"
  xl: "28px"
components:
  dither-plate:
    backgroundColor: "{colors.deep-royal-cobalt}"
    textColor: "{colors.archival-ink}"
    rounded: "{rounded.plate}"
    padding: "28px"
  swiss-ruler:
    backgroundColor: "{colors.planetary-dome}"
    textColor: "{colors.archival-ink}"
    typography: "{typography.mono-telemetry}"
    rounded: "{rounded.plate}"
    height: "20px"
  action-btn-primary:
    backgroundColor: "{colors.archival-ink}"
    textColor: "{colors.abyss-ground}"
    typography: "{typography.mono-telemetry}"
    rounded: "{rounded.plate}"
    height: "34px"
  action-btn-secondary:
    backgroundColor: "{colors.deep-royal-cobalt}"
    textColor: "{colors.archival-ink}"
    typography: "{typography.mono-telemetry}"
    rounded: "{rounded.plate}"
    height: "34px"
  comm-card:
    backgroundColor: "{colors.deep-royal-cobalt}"
    textColor: "{colors.archival-ink}"
    rounded: "{rounded.plate}"
    width: "188px"
    height: "64px"
---

# Design System: roxymayford — GitHub Profile Visual System

## Overview

**Creative North Star: "Electric Cobalt & Warm Dusk Sand — The Swiss Telemetry Press"**

Every card in the `roxymayford` GitHub profile README achieves 100% visual parity with `raihanmeilano.vercel.app` (`porto-new`). Rather than generic dark-mode SaaS cards, flat gradients, or portrait cutouts, the entire 10-card profile is composed as full-bleed 8×8 Bayer ordered-dither poster plates in Electric Cobalt (`#1332D6`) and Warm Dusk Sand (`#AE9F86` / `#E8B49A`), calibrated with `Instrument Serif` Regular + Italic monumental typography, Swiss graduated rulers (`01` through `06`), and live engineering telemetry.

All **44 generated SVGs** (**28 static** in `assets/svg/` + **16 live** in `live/`) are strictly self-contained for GitHub's Camo image proxy—embedding Latin WOFF2 fonts (`Geist`, `Instrument Serif` Regular + Italic, `Geist Mono`), pure-Node PNG dither rasters, normalized monochrome vector icons, and GitHub-Android-safe SMIL/CSS animations that honor `prefers-reduced-motion: reduce`.

**Key Characteristics:**
- **Face-Free Abstract Hero & Dossier:** `heroAbstractBayerPlate` renders pure 2-color Electric Cobalt (`#1332D6`) + Warm Dusk Sand (`#AE9F86`) 1-bit 8×8 Bayer dither atmospheric sky waves and subtle rectilinear skyline silhouettes with a calm Electric Cobalt lower-center reading anchor (zero human face, zero black, zero `<mask>` tags). `01 / DOSSIER` uses a balanced full-width editorial layout with only its single background Bayer `<image>`.
- **GitHub-Android-Safe Motion:** `dispatchTicker()` cycles Hero positioning dispatches via plain crisp `<text>` + SMIL `opacity` crossfade (zero `<mask>` and zero `filter="url(#tshadow)"` on animated text) so line 0 renders reliably at `t = 0` on GitHub Android, Safari, Chrome, and static viewers.
- **Asymmetric 2-Zone FDE Architecture Blueprint (`02 / ARCHITECTURE`):** Replaces sprawling icon grids with a structured 4-layer data-flow spine (`01 · APPLIED AI & EDGE CV` → `04 · INFRA, WEB3 & E2E`), aligned 16px monochrome icons, one restrained `#E8B49A` signal pulse, and a `PRODUCTION TARGETS` showcase column.
- **Anonymized 3D E2E Flow Map & Stream Graph (`03 / E2E FLOW MAP` + `03B / E2E STREAM`):** Pure-SVG 3D perspective projection (`project3d`) of 6 minimalist wireframe phone cards with synchronized SMIL yaw oscillation (`±0.22 rad`), zero internal project names, paired with a Byron-Wattenberg wiggle-stack cubic B-spline stream graph (`#5AB9FC`, `#1332D6`, `#E8B49A`) and `#FF2A52` failure signaling.
- **Bencho Neon Thermal Contribution Field (`05 / ACTIVITY`):** Concentric Gaussian metaball orbs over a smoked Bayer stipple well, paired with `04 / MOST USED LANGUAGES` noise-filtered telemetry, 4 crisp untruncated Comms cards, and the `06 / CONTACT` Rising Planetary Horizon Footer.

## Colors

A unified `porto-new` palette applied consistently across both GitHub dark (`#0D1117`) and light (`#FFFFFF`) shells. In light mode, cards retain their vibrant Electric Cobalt & Warm Dusk Sand poster identity while adding a crisp `#07080F` border and subtle `#081030` offset shadow so plates sit sharply against `#FFFFFF`.

### Primary
- **Electric Cobalt** (`#1332D6`): Signature Hero atmospheric field, Bayer halftone pigment, Stream Graph mid-ribbon, and Horizon halo.
- **Deep Royal Cobalt** (`#081358`): Base plate tone for `01 / DOSSIER`, `02 / ARCHITECTURE`, `03 / E2E FLOW MAP`, `04 / MOST USED LANGUAGES`, and `05 / ACTIVITY`.
- **Glacier Sky** (`#5AB9FC`): Swiss ruler active hairline, data-flow spine, wireframe phone frames, primary Stream Graph ribbon, and Comms icon accents.
- **Glacier Soft** (`#C7E8FF`): High-contrast editorial highlight ink over deep cobalt Bayer surfaces.

### Secondary
- **Warm Dusk Sand** (`#AE9F86`): Hero 1-bit Bayer sky wave highlight paired directly with `#1332D6`.
- **Warm Dusk Peach** (`#E8B49A`): Stream Graph top ribbon, architecture spine signal pulse, masthead square accents, and secondary highlights.
- **Warm Crest** (`#FFE5CE`): Warm editorial accent ink (`then ships.`, `touch.`, percentage readouts, and internship status).
- **Ember Signal** (`#EB6438`): Field Data `001 / SYSTEMS` mini-poster surface and language spectrum warm stop.
- **Failure Red** (`#FF2A52`): Strictly reserved for failed E2E nodes/edges in `map3d` and failed week markers in `streamgraph` (plus peak thermal metaball cores).

### Neutral & Surfaces
- **Planetary Dome** (`#070B1C`): Swiss ruler readout pills, wireframe phone bodies, and Horizon planetary dome body.
- **Abyss Ground** (`#07080F`): Primary action button ink (`SEND EMAIL →`, `WEBSITE`), light-mode plate border, and inverted badge text.
- **Shadow Void** (`#02040C`): Dark-mode ground drop shadows.
- **Archival Ink** (`#F7F6F2`): Primary white typography, Swiss ruler needles, and primary action button fill.
- **Archival Bone** (`#EDE6D7`): Field Data `002 / EDGE CV` mini-poster surface.
- **Glacier Poster** (`#9AC5F0`): Field Data `004 / GITHUB` mini-poster surface.
- **GitHub Shell Light / Dark** (`#FFFFFF` / `#0D1117`): Preview shell backdrop matching GitHub's native README canvas.

### Named Rules
**The Full-Bleed Calibrated Dither Rule.** Cards never hide their 8×8 Bayer texture behind opaque flat center scrims. Instead, each section uses a calibrated dark-cobalt FBM mood pair (`about`, `stack`, `languages`, `activity`, `footer`) paired with the `#tshadow` / `#heroshadow` drop-shadow filter so white and tinted text sustains `>= 7:1` contrast directly over living halftone texture.

**The Zero-Face & Zero-Internal-Leak Rule.** Neither the Hero nor `01 / DOSSIER` embeds human portrait photography or `portrait-luma` / `hero-luma` masks. `map3d` and `streamgraph` strictly sanitize topology labels so internal client/project codenames never appear in public SVGs.

## Typography

- **Monumental Display (`Instrument Serif`, 400 Regular + 400 Italic):** Anchors the Hero (`Raihan` Regular + `Meilano` Italic at `84px` desktop / `60px` mobile) and `06 / CONTACT` (`Get in touch.` at `58px` desktop / `46px` mobile).
- **Editorial & UI Sans (`Geist`, 400–700):** Drives Dossier lead statements (`24px` desktop / `18.5px` mobile), Field Data hero metrics (`26px` bold), Architecture layer tech lists, and Language row titles.
- **Technical Telemetry (`Geist Mono`, 400–700):** Drives section headers (`01 / DOSSIER` .. `06 / CONTACT`), Swiss ruler readouts, Dispatch ticker lines, 3D phone captions, Stream Graph KPIs, Commit metadata, Comms handles, and Heatmap axes.

### Named Rules
**The Zero-FOIT Swap Rule.** Every embedded `@font-face` WOFF2 block in `scripts/lib/fonts.mjs` includes `font-display: swap;`, and only the fonts actually used by each SVG (`['serif', 'mono']`, `['geist', 'mono']`, etc.) are embedded to keep every SVG well under the `300 KB` Camo ceiling.

## Layout

All cards target GitHub's README container (`max-width: 832px` desktop) via `<picture>` elements combining `(prefers-color-scheme: dark|light)` with `(min-width: 1012px)`:

- **10-Card Clean Sequence (Zero Redundant Section Header Strips):**
  1. `hero` (static) — Abstract Bayer sky/skyline + Monumental `Instrument Serif` + Android-safe Dispatch ticker
  2. `record` (live) — `01 / DOSSIER` face-free full-width editorial bio + Latest Public Commit + Internship Status
  3. `stats` (live) — 4 Bayer Mini-Posters (`5 SHIPPED APPS`, `95.26% YOLO26N MAP50`, `993 CONTRIBUTIONS`, `25+ PUBLIC REPOS`)
  4. `architecture` (static) — `02 / ARCHITECTURE` 2-zone FDE & AI blueprint (4-layer spine + Production Targets)
  5. `map3d` (static) — `03 / E2E FLOW MAP` anonymized 3D wireframe phone topology (`Flutter + Maestro`)
  6. `streamgraph` (static) — `03B / E2E STREAM` weekly Maestro E2E run history wiggle stream graph
  7. `languages` (live) — `04 / MOST USED LANGUAGES` Bayer spectrum bar + noise-filtered breakdown
  8. `heatmap` (live) — `05 / ACTIVITY` Bencho Neon thermal contribution metaball heatmap (`52w` desktop / `16w` mobile)
  9. `comm-*` (static) — 4 clickable `188×64px` Comms cards (`WEBSITE`, `LINKEDIN`, `INSTAGRAM`, `EMAIL` — zero truncated URLs)
  10. `footer` (static) — `06 / CONTACT` Rising Planetary Horizon Bayer plate + action buttons + 4-col / 2×2 metadata
- **Responsive Canvas Geometry:** `800px` desktop viewBox (`pad = 28px`) and `400px` mobile viewBox (`pad = 18px`), with `2px` sharp plate corners across every SVG.

## Shapes & Elevation

- **Sharp Editorial Radius (`2px`):** Every dither plate, Swiss readout pill, action button, and Comms card uses `rx="2"` (`2px`), matching `porto-new` `.dither-action-btn`. The Hero status pill uses `rx="12"` (`12px`); the GitHub preview shell uses `6px` desktop / `4px` mobile.
- **Restrained Polarity Framing:** Dark-mode plates sit flush on `#0D1117` with crisp `1px rgba(247,246,242,0.22)` borders; light-mode plates add a `1px #07080F` border and subtle `3px 3px 0 rgba(8,16,48,0.22)` print shadow against `#FFFFFF`.

## Components

### Full-Bleed Dither Plate (`ditherPlate()`)
Clips a pure-Node 8×8 Bayer PNG (`image-rendering: pixelated`) inside a `2px`-radius frame with calibrated border polarity and optional light-mode offset shadow.

### Swiss Graduated Ruler (`swissRuler()`)
Sequential section progress instrument (`01 / 06` through `06 / 06`) with major/mid/minor ticks, `#5AB9FC` active fill, `#F2F1EE` vertical needle, and `#070B1C` mono readout pill placed cleanly below each card's topbar (`r.y + 21` header, `r.y + 58` ruler).

### Android-Safe Dispatch Ticker (`dispatchTicker()`)
Plain `<text>` lines animated exclusively via SMIL `opacity` crossfade (`cycleSec = 15`), starting line 0 at `opacity="1"` with zero `<mask>` and zero text filter on animated nodes.

### 2-Zone Architecture Blueprint (`renderArchitecture()`)
Left zone (`62%` desktop / full-width mobile) presents 4 stacked system layers joined by a `#5AB9FC` vertical spine, downward arrowheads, right-aligned 16px monochrome icons, and 1 `#E8B49A` traveling pulse. Right/bottom zone lists 4 `PRODUCTION TARGETS` with concise monospace specs.

### 3D Wireframe Flow Map (`renderMap3d()`)
Projects 6 anonymized screen nodes (`01 ENTRY` .. `06 CART`) with perspective depth sorting and synchronized SMIL `translate`/`scale` yaw oscillation (`±0.22 rad`, starting centered at `yaw = 0`) over a perspective floor grid and traveling Bezier signal dots. Wide X/Z calibration guarantees zero overlapping cards or clipped labels on both `800px` and `400px` canvases.

### Wiggle Stream Graph (`renderStreamgraph()`)
Pure-JS Byron-Wattenberg wiggle stack (`computeWiggleStack`) rendered with uniform cubic B-spline paths (`d3.curveBasis` math) in `#5AB9FC`, `#1332D6`, and `#E8B49A`, paired with inline `<tspan>` tabular KPIs (`RUNS`, `PASS RATE`, `CLEAN STREAK`), `#FF2A52` failure dots, and graceful `< 2` weeks fallback.

## Do's and Don'ts

### Do:
- **Do** keep `hero-*.svg` completely face-free (`heroAbstractBayerPlate`) and free of `<mask>` tags for 100% GitHub Android compatibility.
- **Do** keep `live/record-*.svg` face-free with exactly 1 background Bayer `<image>` element.
- **Do** verify all 44 SVGs (`28` static + `16` live) stay under `300 KB`, with zero `<script>`, `javascript:`, `NaN`, `undefined`, external `http(s)://` URLs, or internal project names in `map3d`.
- **Do** use `image-rendering: pixelated` on Bayer dither plates and spectrum bars, while keeping bicubic smooth scaling on the Bencho Neon Thermal Contribution Heatmap.
- **Do** render full Comms URLs and email addresses with adaptive monospace sizing instead of truncating with ellipses.

### Don't:
- **Don't** add opaque flat boxes over the center of Bayer dither plates or reintroduce obsolete `header-*.svg` / `loadout-*.svg` strips.
- **Don't** introduce purple, violet, lavender, or `#00FF00` matrix-green accents anywhere in UI chrome or data visualizations.
- **Don't** use `<mask>` or `<clipPath>` animations on Hero text or `filter="url(#tshadow)"` on SMIL-animated `<text>` elements.
- **Don't** ship overlapping 3D wireframe cards or fixed-offset KPI labels that collide when digit lengths vary (`100% PASS RATE`).
