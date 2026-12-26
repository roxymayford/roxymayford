# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Zero-npm-dependency Node.js ESM SVG generator (`scripts/refresh-activity.mjs`, `scripts/render.mjs`, `scripts/preview.mjs`) with nightly GitHub Actions workflow (`.github/workflows/activity.yml`) publishing live SVG cards to an orphan `output` branch.

## Users

- **Primary:** Engineering recruiters, hiring managers, and open-source collaborators visiting `github.com/roxymayford` on desktop or mobile in either dark or light GitHub themes.
- **Secondary:** Technical peers exploring Raihan's ML, fullstack, native systems, and Web3 work.

## Product Purpose

Present Raihan Shandi Adrida Meilano (`roxymayford`) as an Informatics Engineering student and **Forward Deployed Engineer (FDE) & AI Engineer** enthusiast (spanning Applied AI, Fullstack, Native Systems, and Web3) through a cohesive, auto-updating GitHub Profile README that reflects his portfolio website's 8×8 Bayer dither craft, live contribution heatmap, and real language footprint.

## Positioning

A self-contained, Camo-safe animated SVG profile system matching `raihanmeilano.vercel.app`'s Electric Cobalt + Warm Dusk Sand 8×8 Bayer ordered-dither aesthetic and Bencho Neon thermal metaball heatmap, running on GitHub Actions with zero external servers or runtime dependencies.

## Operating Context

- Rendered directly inside GitHub's README viewer via `<picture>` elements (`prefers-color-scheme: dark/light` × `min-width: 1012px` desktop/mobile breakpoints) and GitHub's Camo image proxy.
- Nightly refresh runs on GitHub Actions (`cron: "23 17 * * *"` / 00:23 WIB) pushing live cards to the `output` branch so `main` history remains clean.
- Uses `GH_PAT` secret when configured for full owned-repo visibility; gracefully falls back to `GITHUB_TOKEN` (public repos) or `gh auth token` locally.

## Capabilities and Constraints

- Copy language: English across all cards.
- Strictly Camo-safe SVGs: zero `<script>`, zero external `http(s)://` font/image references inside SVGs, `<mask>` (never zero-width `<clipPath>`) for Safari-safe typewriter reveals, static base states for reduced-motion viewers.
- Most Used Languages filters vendored/non-code noise (`Cython`, `C`, `HTML`, `CSS`, `Dockerfile`, `Shell`, `PLpgSQL`), caps single-repo byte outliers (`1.5 MB`), and damps `Jupyter Notebook` (`0.12×`) so embedded `.ipynb` plot outputs do not distort programming language share.
- Never modify `/home/ubuntu/porto-new`; read source assets from it only.

## Brand Commitments

- Name: Raihan Shandi Adrida Meilano (`Raihan Meilano`, handle `roxymayford`).
- Palette commitment from `porto-new`: Dark mode = Deep Midnight `#07080F`/`#081030` + Electric Cobalt `#1332D6` + Warm Dusk Sand `#E8B49A` + Glacier Sky `#5AB9FC` + Ink `#F2F1EE` (zero purple/lavender or cheap neon green); Light mode = Warm Archival Bone `#EDE6D7` + Deep Cobalt Ink `#081030` + Electric Cobalt `#1332D6` + Ember `#EB6438`.
- Confirmed Comms links: Website (`https://raihanmeilano.vercel.app`), LinkedIn (`https://www.linkedin.com/in/raihan-shandi-adrida-meilano-b13238335/`), Instagram (`https://www.instagram.com/raihanmeilanoo/`), Email (`mailto:raihan.s.a.meilano@gmail.com`).

## Evidence on Hand

- Portfolio source & verified facts: `/home/ubuntu/porto-new/GEMINI.md`, `src/data/personal.ts`, `src/data/techStack.ts`, `src/utils/ditherPoster.ts`, `src/components/ui/ThermalContributionHeatmap.tsx`.
- Sculpted portrait asset: `/home/ubuntu/porto-new/public/media/hero-portrait-dither.webp`.
- Official tech SVG icons: `/home/ubuntu/porto-new/public/icons/tech/*.svg`.
- Live GitHub GraphQL data for `roxymayford` (contributions calendar, repositories, languages, latest commit).

## Product Principles

1. **Zero invented claims:** Every metric, project, and credential comes from verified portfolio data or live GitHub API responses.
2. **Authentic dither craft:** Real 8×8 Bayer ordered dithering and Bencho Neon metaball math — never generic flat gradients or clip-art substitutes.
3. **Self-contained durability:** Every SVG renders identically behind GitHub's Camo proxy in dark/light and desktop/mobile without external servers.
4. **Legibility first:** Calm high-contrast reading zones (`>= 4.5:1`) inside textured Bayer frames.
