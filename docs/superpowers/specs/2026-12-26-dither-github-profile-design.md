# Dithered Animated GitHub Profile README Design (`roxymayford`)

**Date:** 2026-12-26  
**Target Repo:** `/home/ubuntu/roxymayford`  
**Status:** Approved by user

## Intent & Why

Replace the generic badge-and-GIF profile README with an editorial, animated, Camo-safe SVG profile system inspired by `al-dioooo`'s modular card structure while carrying Raihan Meilano's own visual identity from `porto-new` (`raihanmeilano.vercel.app`): 8×8 Bayer ordered dithering in Electric Cobalt + Warm Dusk Sand (dark) and Archival Bone + Deep Cobalt Ink (light), live noise-filtered Most Used Languages, and the exact Bencho Neon thermal metaball contribution heatmap from his portfolio website.

## Goals, Non-Goals & Anti-Goals

- **Goals:** Responsive `<picture>` cards (Dark/Light × Desktop `800px` / Mobile `400px`), English recruiter-ready copy, embedded Latin WOFF2 fonts (`Geist`, `Instrument Serif` italic, `Geist Mono`), animated typewriter/glitch/Loadout-selector/scanline moments, automated nightly GitHub Actions refresh to an orphan `output` branch, and verified visual quality in Playwright across all 4 viewport/theme combinations.
- **Non-Goals:** Hosting a separate Vercel/serverless API, modifying `/home/ubuntu/porto-new`, or pushing to GitHub before user review.
- **Anti-Goals:** Purple/lavender/cheap neon-green accents, invented metrics, broken Safari `<clipPath>` animations, external image/font URLs inside SVGs, or vendored/notebook byte distortion in Most Used Languages.

## Approaches Considered

1. **Approach A (Selected): Pure Repo Node.js ESM Generator + Nightly GitHub Actions `output` Branch.** Zero external server, zero `npm install` in CI, clean `main` history, fast Camo caching.
2. **Approach B: Dynamic Vercel API endpoints in `porto-new/api/`.** Rejected due to cross-repo coupling and serverless cold-start latency on Camo.
3. **Approach C: Manual local static script.** Rejected because heatmap and language telemetry would go stale.

## Confirmed Decisions

- **Positioning & Role:** Forward Deployed Engineer (FDE) & AI Engineer enthusiast (alongside Fullstack, Edge CV, Local LLM, Native Systems, and Web3).
- **Copy language:** English across all cards.
- **Language aggregation:** Exclude non-code/vendored noise (`Cython`, `C`, `HTML`, `CSS`, `SCSS`, `Dockerfile`, `Shell`, `PLpgSQL`, `Makefile`), cap per-repo bytes at `1,500,000`, damp `Jupyter Notebook` by `0.12×`, use `GH_PAT` secret if available with fallback to `GITHUB_TOKEN`.
- **Comms 4 cards:** Website (`raihanmeilano.vercel.app`), LinkedIn (`raihan-meilano`), Instagram (`@raihanmeilanoo`), Email (`raihan.s.a.meilano@gmail.com`).
- **Cards:** `hero`, `record` (live), `stats` (live), `header-loadout` + `loadout`, `header-languages` + `languages` (live), `header-heatmap` + `heatmap` (live), `header-comms` + 4 `comm-*` cards, `footer` (Rising Horizon Bayer plate).
