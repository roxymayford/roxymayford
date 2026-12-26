---
name: roxymayford — GitHub Profile Visual System
description: Self-contained 8x8 Bayer ordered-dither and Bencho Neon thermal SVG profile architecture for Raihan Meilano.
colors:
  electric-cobalt: "#1332D6"
  glacier-sky: "#5AB9FC"
  warm-dusk-sand: "#E8B49A"
  ember-signal: "#EB6438"
  ember-light-ink: "#C85028"
  deep-midnight: "#081030"
  abyss-ground: "#07080F"
  shadow-void: "#02040C"
  archival-ink: "#F2F1EE"
  slate-body-dark: "#C8D0E0"
  slate-muted-dark: "#96A0B5"
  archival-bone: "#EDE6D7"
  slate-body-light: "#232D4A"
  slate-muted-light: "#4B546B"
  heatmap-well-dark: "#0E1320"
  heatmap-well-light: "#E5DFD3"
  neon-rose: "#FF286E"
  neon-amber: "#FFB24A"
typography:
  display:
    fontFamily: "'Geist', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
    fontSize: "46px"
    fontWeight: 700
    lineHeight: 1.05
    letterSpacing: "-0.03em"
  editorial-subtitle:
    fontFamily: "'Instrument Serif', Georgia, 'Times New Roman', serif"
    fontSize: "23px"
    fontWeight: 400
    lineHeight: 1.2
    letterSpacing: "0em"
  section-heading:
    fontFamily: "'Geist', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
    fontSize: "15px"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.01em"
  metric-figure:
    fontFamily: "'Geist', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
    fontSize: "33px"
    fontWeight: 700
    lineHeight: 1.05
    letterSpacing: "-0.03em"
  body:
    fontFamily: "'Geist', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
    fontSize: "14px"
    fontWeight: 500
    lineHeight: 1.5
    letterSpacing: "0em"
  mono-telemetry:
    fontFamily: "'Geist Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, monospace"
    fontSize: "10px"
    fontWeight: 600
    lineHeight: 1.35
    letterSpacing: "0.10em"
  mono-micro:
    fontFamily: "'Geist Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, monospace"
    fontSize: "8.5px"
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: "0.08em"
rounded:
  none: "0px"
  pill: "0px"
spacing:
  xs: "6px"
  sm: "10px"
  md: "14px"
  lg: "20px"
  xl: "28px"
components:
  architectural-plate-dark:
    backgroundColor: "{colors.deep-midnight}"
    textColor: "{colors.archival-ink}"
    rounded: "{rounded.none}"
    padding: "20px"
  architectural-plate-light:
    backgroundColor: "{colors.archival-bone}"
    textColor: "{colors.deep-midnight}"
    rounded: "{rounded.none}"
    padding: "20px"
  section-badge-dark:
    backgroundColor: "{colors.archival-ink}"
    textColor: "{colors.abyss-ground}"
    typography: "{typography.mono-telemetry}"
    rounded: "{rounded.none}"
    width: "38px"
    height: "22px"
  section-badge-light:
    backgroundColor: "{colors.deep-midnight}"
    textColor: "{colors.archival-bone}"
    typography: "{typography.mono-telemetry}"
    rounded: "{rounded.none}"
    width: "38px"
    height: "22px"
  specialty-pill-dark:
    backgroundColor: "rgba(19,50,214,0.28)"
    textColor: "{colors.archival-ink}"
    typography: "{typography.mono-micro}"
    rounded: "{rounded.none}"
    height: "26px"
  specialty-pill-light:
    backgroundColor: "rgba(19,50,214,0.10)"
    textColor: "{colors.deep-midnight}"
    typography: "{typography.mono-micro}"
    rounded: "{rounded.none}"
    height: "26px"
  comm-card-dark:
    backgroundColor: "{colors.deep-midnight}"
    textColor: "{colors.archival-ink}"
    rounded: "{rounded.none}"
    width: "188px"
    height: "64px"
  comm-card-light:
    backgroundColor: "{colors.archival-bone}"
    textColor: "{colors.deep-midnight}"
    rounded: "{rounded.none}"
    width: "188px"
    height: "64px"
---

# Design System: roxymayford — GitHub Profile Visual System

## Overview

**Creative North Star: "The Swiss Telemetry Press"**

Every card in the `roxymayford` GitHub profile README is built like a precision archival plate pulled off a modern risograph and telemetry console. Instead of soft SaaS drop shadows, generic flat gradients, or purple-and-neon AI tropes, each surface pairs deterministic 8×8 Bayer ordered-dither halftones in Electric Cobalt and Warm Dusk Sand with razor-sharp zero-radius architectural framing and calm, high-contrast reading scrims.

The system adapts cleanly across GitHub's dual color schemes (Deep Midnight in dark mode; Warm Archival Bone in light mode) and responsive desktop/mobile viewports (800px and 400px SVG viewBoxes switched at GitHub's `min-width: 1012px` breakpoint). All 52 generated SVGs are strictly self-contained for GitHub's Camo image proxy—embedding Latin WOFF2 fonts, pure-Node PNG dither rasters, normalized vector icons, and CSS/SMIL motion that honors `prefers-reduced-motion: reduce`.

**Key Characteristics:**
- Authentic 8×8 Bayer ordered-dither halftones (`BAYER_8` normalized `(v + 0.5) / 64`) rendered via pure Node.js PNG encoding (`scripts/lib/png.mjs` and `scripts/lib/bayer.mjs`) with `image-rendering: pixelated` on dither plates and smooth bicubic scaling on thermal metaballs.
- Dual-polarity editorial palette lifted directly from `raihanmeilano.vercel.app` (`porto-new`), strictly prohibiting purple/lavender accents or cheap matrix-green terminals.
- Bencho Neon Gaussian metaball contribution field (`scripts/lib/heatmap.mjs`) combining concentric thermal contours (`NEON_RING_LUT`) and diffused commit heat (`NEON_HEAT_LUT`) over a smoked Bayer stipple well.
- Zero-script, zero-external-URL Camo-safe SVG architecture with Safari-safe `<mask>` typewriter reveals and full static fallback states at `t = 0`.

## Colors

A disciplined dual-polarity palette rooted in Deep Midnight cobalt and Warm Archival Bone, punctuated by Glacier Sky telemetry highlights, Warm Dusk Sand editorial accents, and Ember signals.

### Primary
- **Electric Cobalt** (`#1332D6`): Core halftone bloom pigment across all Bayer dither plates, portrait midtones, light-mode primary accent, and active rail highlights.
- **Glacier Sky** (`#5AB9FC`): Dark-mode telemetry accent, icon tint, section dot rails, primary language bar lead stop, and active selection frame stroke.

### Secondary
- **Warm Dusk Sand** (`#E8B49A`): Dark-mode editorial italic subtitle (`Instrument Serif`), secondary corner dither blooms, and portrait highlight tone.
- **Ember Signal** (`#EB6438`): Live status pulse dots, traveling cursor corner pip, light-mode dither crest highlights, and secondary language bar stops.
- **Ember Light Ink** (`#C85028`): Warm accent ink calibrated for legible contrast on Warm Archival Bone surfaces.

### Neutral
- **Deep Midnight** (`#081030`): Dark-mode card paper base, portrait shadow stop, and light-mode primary ink, hard shadow, and solid badge fill.
- **Abyss Ground** (`#07080F`): Dark-mode inner panel wells (`rgba(7,8,15,0.72)` / `rgba(7,8,15,0.78)`) and inverted badge ink.
- **Shadow Void** (`#02040C`): Hard architectural offset drop shadow on dark-mode plates.
- **Archival Ink** (`#F2F1EE`): Primary dark-mode foreground typography, crisp 1.25px plate outlines, and inverted icon block fills.
- **Slate Body Dark** (`#C8D0E0`): Dark-mode secondary telemetry rows and icon labels.
- **Slate Muted Dark** (`#96A0B5`): Dark-mode metadata labels, repo counts, and axis ticks (`~7.0:1` contrast over Deep Midnight).
- **Archival Bone** (`#EDE6D7`): Light-mode card paper base, portrait highlight stop, and inverted badge ink.
- **Slate Body Light** (`#232D4A`): Light-mode secondary copy and tile labels.
- **Slate Muted Light** (`#4B546B`): Light-mode metadata captions and axis labels (`~6.1:1` contrast over Archival Bone).
- **Heatmap Well Dark / Light** (`#0E1320` / `#E5DFD3`): Smoked neutral Bayer stipple wells behind the Bencho Neon thermal contribution orbs (`0`-commit matte orbs use `#AEB3BD` dark / `#ABA59A` light).

### Thermal Contribution LUT (Bencho Neon)
- **Concentric Ring Ramp (`NEON_RING_LUT`)**: Outer dark-rose glow `#D22062` → **Neon Rose** (`#FF286E`) rim → **Neon Amber** (`#FFB24A`) ring → sky cyan `#9AE0FF` → electric blue `#3E94F8` → cobalt core `#1842B8`.
- **Thermal Heat Ramp (`NEON_HEAT_LUT`)**: Cool cobalt `#1A4AC8` → sky cyan `#68D0FF` → pale mint `#D4F2CE` → sunlit yellow `#FFE25C` → orange `#FF8634` → molten crimson `#FF2A52`.

### Named Rules
**The Framed Reading Mat Rule.** Every Bayer-dithered card places a calm semi-opaque reading scrim (`rgba(8,16,48,0.86)` dark; `rgba(237,230,215,0.90)` light) inset `10px` on desktop (`7px` on mobile) with a `0.75px` inner hairline divider. Full-strength 8×8 Bayer blooms frame the outer perimeter while all foreground text maintains `>= 6:1` contrast with zero dot collision.

**The No-Purple / No-Matrix-Green Rule.** Neither UI chrome nor language spectrum segments may introduce purple, violet, lavender, or `#00FF00` terminal greens; all multi-series data maps strictly through the curated Electric Cobalt / Glacier Sky / Warm Dusk Sand / Ember / Slate ramps in `LANGUAGE_PALETTE`.

## Typography

**Display & Body Font:** `'Geist'` (embedded Latin WOFF2 variable 400–700, `font-display: swap`) provides geometric Swiss clarity with tight display tracking (`-0.03em`) and crisp numerals.
**Editorial Accent Font:** `'Instrument Serif'` italic (embedded Latin WOFF2 400 italic, `font-display: swap`) appears exclusively on the Hero role line ("Forward Deployed Engineer & AI Engineer") to contrast human craft against technical telemetry.
**Label & Telemetry Font:** `'Geist Mono'` (embedded Latin WOFF2 variable 400–700, `font-display: swap`) drives all headers, badges, commit SHAs, percentages, heatmap axes, and status strips.

### Hierarchy
- **Display** (`700`, `46px` desktop / `32px` mobile, `1.05` line-height, `-0.03em` tracking): Hero identity title (`Raihan Meilano`) with restrained 160ms horizontal glitch-tear micro-slices.
- **Editorial Subtitle** (`400 italic`, `23px` desktop / `18.5px` mobile, `1.2` line-height): Hero role positioning line (`Forward Deployed Engineer & AI Engineer`).
- **Metric Figure** (`700`, `33px` desktop / `26–30px` mobile, `1.05` line-height, `-0.03em` tracking): Field Data hero metrics (`5`, `95.26%`, `993`, `25+`) and Heatmap summary figures (`22px` desktop / `18px` mobile).
- **Section Heading** (`700`, `15px` desktop / `13.5px` mobile, `-0.01em` tracking): Section header titles (`Loadout`, `Most Used Languages`, `Thermal Activity`, `Comms`).
- **Body** (`500`, `14px` desktop / `11.2px` mobile, `1.5` line-height): Dossier narrative bio and language row names (`12px` bold).
- **Mono Telemetry** (`600–700`, `10px` desktop / `8.5–9px` mobile, `+0.08em` to `+0.14em` tracking): Card topbars, category dividers, commit boxes, and Dispatch typewriter lines.
- **Mono Micro** (`600`, `8.2–8.8px`, `+0.04em` to `+0.08em` tracking): Tile captions, specialty pills, heatmap month/weekday ticks, and portrait captions.

### Named Rules
**The Zero-FOIT Swap Rule.** Every embedded `@font-face` declaration in `scripts/lib/fonts.mjs` must include `font-display: swap;` so large SVGs (`170–240 KB`) rendered through `<img>` never suffer Flash of Invisible Text while Chromium or Safari decodes base64 WOFF2 streams.

## Layout

All cards target GitHub's README container (`max-width: 832px` desktop) via `<picture>` elements combining `(prefers-color-scheme: dark|light)` with `(min-width: 1012px)`:

- **Desktop Canvas (`800px` viewBox):** `6px` outer margin, `5px` hard offset shadow, `20px` internal card padding (`innerL`/`innerR`), `14px` inter-tile gutter in Field Data (4-column grid), `12px` horizontal / `10px` vertical gutters in Loadout (6-column grid), `22px` column gutter in Languages (2-column grid), and 4× `188×64px` Comms cards in one centered row.
- **Mobile Canvas (`400px` viewBox):** `5px` outer margin, `4px` hard offset shadow, `13–14px` internal card padding, 2×2 Field Data grid, 4-column Loadout grid, single-column Languages list, 16-week Thermal Activity window (`cellPx = 22`), and 2×2 Comms grid (`174px` preview width).
- **Vertical Stack Rhythm:** `10px` vertical stack gap between cards in `preview/index.html`; section header cards stand `40px` tall on desktop (`36px` mobile) with character-aware title width calculation (`+16px` breathing gap before the Bayer 3-dot rail).

## Elevation & Depth

No blurred drop shadows, no glassmorphism blur filters, and no floating translucent cards. Depth is communicated strictly through hard-edged offset print shadows and recessed tonal wells.

**Shadow Vocabulary:**
- **Primary Plate Shadow** (`5px 5px 0 #02040C` dark / `5px 5px 0 #081030` light): Applied to every full-width architectural plate (`hero`, `record`, `loadout`, `languages`, `heatmap`, `footer`).
- **Tile & Portrait Shadow** (`4px 4px 0` on Field Data tiles; `3px 3px 0` on Comms cards and Dossier portrait; `2px 2px 0` on section index badges, language spectrum bar, and heatmap well): Scaled proportionally to component footprint.
- **Recessed Surface Layering:** Inner reading scrim (`rgba(8,16,48,0.86)` / `rgba(237,230,215,0.90)`) → panel wells (`rgba(7,8,15,0.72)` / `rgba(237,230,215,0.88)`) → tile cells (`rgba(7,8,15,0.78)` / `rgba(244,239,228,0.92)`).

## Shapes

- **Zero-Radius Geometry (`0px`):** Every plate, badge, tile, pill, commit card, and bar uses sharp `90°` corners to reinforce precision drafting and Swiss print rigor.
- **Structural Outlines:** `1.25px` solid outer borders (`#F2F1EE` dark / `#081030` light) on plates; `1px` structural borders on tiles, panels, spectrum bars, and heatmap wells; `0.75px` hairline borders on inner reading scrims.
- **Signature Motifs:**
  - **Bayer 3-Dot Rail (`rail()`):** Symmetric 3-pixel square clusters stepping `1.0 → 0.62 → frame` opacity at each end of a `1px` architectural hairline.
  - **Swiss Corner Reticles:** `8px` L-brackets in accent color offset `3px` outside the Dossier portrait frame.
  - **Inverted Solid Icon Blocks:** High-contrast solid blocks (`38×38px` in Hero Dispatch, `46×57px` in Comms cards) carrying inverted monochrome glyphs.

## Components

### Architectural Plate (`plate()`)
The foundational container for every profile card—pairs a deterministic 8×8 Bayer dither raster with a hard offset shadow and a framed reading mat.
- **Anatomy:** Hard shadow rect (`+5px` X/Y) → clipped paper fill + `image-rendering: pixelated` Bayer PNG → `10px`-inset reading scrim with `0.75px` hairline → `1.25px` outer outline.
- **Variants:** `hero`, `record`, `card`, `tile`, `comm` seed coordinates in `VARIANT_SEEDS` so corner blooms feel individually authored per card.

### Section Header (`renderSectionHeader()`)
Compact index divider introducing each numbered profile section (`01` through `04`).
- **Anatomy:** Hard-shadowed inverted index badge (`38×22px`) + bold Geist title + `16px` breathing gap + Bayer 3-dot rail + right-aligned mono tag (`STACK`, `TELEMETRY`, `LIVE LOG`, `LINKS`; hidden on mobile).

### Hero & Dispatch Strip (`renderHero()`)
Full-bleed identity anchor combining editorial display typography, 2-column telemetry metadata, and a Camo-safe cycling terminal dispatch.
- **Motion:** Subtle vertical scan beam (`8s` linear loop), `7.2s` stepped 160ms display glitch-tear, `2.4s` pulsing status dot, `15s` Safari-safe `<mask>` typewriter across 3 dispatches (line 0 starts fully revealed at `t = 0`), and `1.05s` blinking cursor. All suppressed cleanly under `prefers-reduced-motion: reduce`.

### Dossier Portrait & Live Commit Card (`renderRecord()`)
Identity brief pairing Raihan's 3-stop 8×8 Bayer dithered portrait (`162×162px` desktop / `112×112px` mobile) with live GitHub commit telemetry.
- **Portrait Stops:** Dark mode `#081030 / #1332D6 / #E8B49A`; Light mode `#081030 / #1332D6 / #EDE6D7` with S-curve tonal mapping (`smoothstep(0.06, 0.94)`).
- **Commit Box:** `3px` left accent bar, repo name, framed mono SHA pill, date stamp, and 1–2 line truncated message.

### Field Data Tiles (`renderStats()`)
Four compact KPI plates (`5 SHIPPED APPS`, `95.26% YOLO26N MAP50`, `993 CONTRIBUTIONS`, `25+ PUBLIC REPOS`) arranged 4×1 on desktop and 2×2 on mobile, each with staggered `0.45s` pulsing corner indicator pips.

### Loadout Inventory (`renderLoadout()`)
Categorized 30-item tech grid (6 columns desktop / 4 columns mobile) with monochrome normalized icons (`22px` desktop / `18px` mobile), `SPECIALTIES` pill bar, and a discrete `24s` SMIL traveling selection frame (`1.75px` accent stroke + `5×5px` Ember corner pip).

### Language Spectrum Card (`renderLanguages()`)
Live GitHub language telemetry featuring a `260×16px` 8×8 Bayer-dithered horizontal spectrum bar (`languageSpectrumBarUri()`) and weighted 2-column (desktop) / 1-column (mobile) percentage bars filtered for vendored/notebook noise (`1.5 MB` single-repo cap, `0.12×` Jupyter weight).

### Thermal Contribution Heatmap (`renderHeatmap()`)
Bencho Neon Gaussian metaball field rendered to raw RGBA (`52w` desktop at `cellPx = 14`; `16w` mobile at `cellPx = 22`) and embedded WITHOUT `image-rendering: pixelated` so concentric neon rings and diffused heat cores stay lush over the smoked Bayer stipple well, paired with a `9.5s` scan beam, 3 summary KPIs, aligned month/weekday axes, and a 5-stop thermal legend + Peak Day readout.

### Comms Cards (`renderCommCard()`)
Four `188×64px` clickable cards (`WEBSITE`, `LINKEDIN`, `INSTAGRAM`, `EMAIL`) combining a `46px` inverted icon block, top-right diagonal arrow icon, uppercase mono channel label, and bold Geist handle/address.

### Rising Horizon Footer (`renderFooter()`)
Closing archival plate backed by `horizonDitherPlate()`—a curved planetary horizon corona rendered in 8×8 Bayer ordered dithering—with a centered high-contrast `[ END OF RECORD ]` pill (`rgba(8,16,48,0.84)` dark / `rgba(237,230,215,0.88)` light) and bottom corner coordinates.

## Do's and Don'ts

### Do:
- **Do** keep every card's reading surface protected by the framed reading scrim (`rgba(8,16,48,0.86)` dark; `rgba(237,230,215,0.90)` light) so foreground text holds `>= 6:1` contrast over Bayer edge blooms.
- **Do** use `image-rendering: pixelated` on 8×8 Bayer dither plates, portraits, and spectrum bars, and omit it on the Thermal Contribution Heatmap so Gaussian metaball contours stay smooth.
- **Do** animate typewriter reveals exclusively with `<mask>` elements whose initial state (`t = 0`) displays line 0 at full width for Safari, GitHub Camo, and `prefers-reduced-motion` compatibility.
- **Do** author mobile-specific copy strings when `400px` viewBox columns get tight instead of clipping mid-word with ellipses.
- **Do** keep all 52 generated SVGs under `300 KB`, free of `<script>`, `javascript:`, `NaN`, `undefined`, and external `http(s)://` references.

### Don't:
- **Don't** introduce purple, violet, lavender, or neon-green (`#00FF00`) colors anywhere in cards, icons, or charts.
- **Don't** apply rounded corners (`border-radius > 0`) or blurred CSS/SVG drop shadows (`feDropShadow`, `box-shadow` with blur) to architectural plates or tiles.
- **Don't** use zero-width `<clipPath>` animations for text reveals (Safari drops clipped text permanently behind `<img>`).
- **Don't** omit `font-display: swap` on inline `@font-face` WOFF2 rules or load external Google Fonts URLs inside SVGs.
- **Don't** render raw GitHub language bytes without the `EXCLUDED_LANGUAGES` filter, `1,500,000` byte single-repo cap, and `0.12×` Jupyter damping.
