# Dithered Animated GitHub Profile README Implementation Plan

> **For agentic workers:** Execute via `/swarm` with parallel Phase 1 (`assets-core`, `data-engine`), Phase 2 (`svg-cards`), and Phase 3 (`qa-verifier`).

**Goal:** Build a zero-dependency Node.js ESM generator and nightly GitHub Actions workflow in `/home/ubuntu/roxymayford` that renders responsive Dark/Light × Desktop/Mobile animated Bayer-dither SVG profile cards, live noise-filtered Most Used Languages, and a Bencho Neon thermal metaball contribution heatmap matching `porto-new`.

**Architecture:** Pure Node.js (`node:zlib` PNG encoder, 8×8 Bayer dither engine, embedded Latin WOFF2 fonts, normalized SVG tech icons) separates static assets (`assets/svg/`) from nightly auto-refreshed telemetry (`live/` → `output` branch via `.github/workflows/activity.yml`).

**Tech Stack:** Node.js 22 ESM, `node:zlib`, `node:test`, GitHub GraphQL API, GitHub Actions, Playwright Chromium (local visual QA).

**Spec:** `docs/superpowers/specs/2026-12-26-dither-github-profile-design.md`

## Global Constraints

- Never modify `/home/ubuntu/porto-new`.
- Zero external `http(s)://` URLs or `<script>` tags inside generated SVGs.
- Use `<mask>` (never zero-width `<clipPath>`) for typewriter animations.
- Zero purple/lavender or cheap neon-green tones; honor `porto-new` Electric Cobalt + Warm Dusk Sand (dark) and Archival Bone + Deep Cobalt Ink (light).
- Every SVG must include `<title>`, `aria-label`, and stay under 300KB.

## Review Focus

- Single-repo vendored byte spikes (e.g., 58MB `costku` Python + Cython) must not drown out other languages.
- All-zero contribution arrays or missing `PushEvent` commit messages must render cleanly without `NaN`/`undefined`.
- Mobile `400px` cards must not clip or overlap long commit messages, language rows, or month labels.
- Embedded WOFF2 fonts and base64 PNG plates must render crisply in headless Chromium in both dark and light color schemes.
- `README.md` `<picture>` media queries must match GitHub's `min-width: 1012px` and `prefers-color-scheme` rules.

---

### Task 1 (`assets-core`): PNG Encoder, 8×8 Bayer Engine, Portrait Luma, Fonts, Icons, Profile Data
- [ ] `scripts/lib/png.mjs`: `encodePng(width, height, rgba)`, `toDataUri(width, height, rgba)`
- [ ] `scripts/data/portrait-luma.json`: 160×180 grayscale luminance from `porto-new/public/media/hero-portrait-dither.webp`
- [ ] `scripts/lib/bayer.mjs`: `cardDitherPlate`, `portraitDitherPlate`, `heatmapBackdropPlate`, `horizonDitherPlate`
- [ ] `scripts/lib/fonts.mjs` + `scripts/data/fonts/*.woff2`: Latin WOFF2 for Geist (500, 700), Instrument Serif (400 italic), Geist Mono (400, 600)
- [ ] `scripts/data/icons.json` + `scripts/data/profile.mjs`: Normalized tech/comms/meta icons and verified English profile copy

### Task 2 (`data-engine`): Language Aggregator, Thermal Metaball Heatmap, GitHub Fetcher, Workflow
- [ ] `scripts/lib/languages.mjs`: `aggregateLanguages(repos)` with noise filtering, 1.5MB cap, 0.12× Jupyter damping, and `porto-new` palette roles
- [ ] `scripts/lib/heatmap.mjs`: `computeActivityStats(days)` and `renderThermalHeatmapRgba(days, { range, theme })` matching `ThermalContributionHeatmap.tsx`
- [ ] `scripts/refresh-activity.mjs` + `scripts/data/activity.json`: GraphQL fetcher (`GH_PAT || GITHUB_TOKEN || gh auth token`) + live snapshot
- [ ] `.github/workflows/activity.yml`: Nightly cron + `workflow_dispatch` + `push` on `main`, force-pushing `live/` to `output` branch

### Task 3 (`svg-cards`): SVG Kit, Card Renderers, README & Offline Preview
- [ ] `scripts/lib/kit.mjs`: Palettes, plates, rails, glitch heading, Safari-safe `<mask>` typewriter, scanlines, icon placement
- [ ] `scripts/render.mjs`: Generates all 4 variants (dark/light × desktop/mobile) for static (`assets/svg/`) and live (`live/`) cards + `README.md`
- [ ] `scripts/preview.mjs`: Generates `preview/index.html` using local `../assets/svg/` and `../live/` paths
- [ ] `.gitignore`: Ignores `live/` and `preview/`

### Task 4 (`qa-verifier`): Automated Tests, Playwright 4-Viewport Audit, Impeccable Detect & `DESIGN.md`
- [ ] `scripts/test.mjs`: `node:test` suite for PNG, Bayer, languages, heatmap, and SVG/Camo integrity
- [ ] Playwright full-page captures (`desktop-dark`, `desktop-light`, `mobile-dark`, `mobile-light`) + visual inspection + defect fixes
- [ ] Run `impeccable detect --json` and write `DESIGN.md` + `.impeccable/design.json`
