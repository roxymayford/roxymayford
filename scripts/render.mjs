#!/usr/bin/env node
// Renders all static (assets/svg/) and live (live/) SVG profile cards matching
// raihanmeilano.vercel.app (porto-new) 100%, and rewrites README.md.
// Pure Node.js 22 ESM, zero npm dependencies.

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { toDataUri } from './lib/png.mjs';
import {
  fbmBayerPlate,
  heroAbstractBayerPlate,
  horizonDitherPlate
} from './lib/bayer.mjs';
import { renderThermalHeatmapRgba } from './lib/heatmap.mjs';
import { renderAiPipeline } from './lib/ai-pipeline.mjs';
import { renderMap3d } from './lib/map3d.mjs';
import { renderStreamgraph } from './lib/streamgraph.mjs';
import {
  FONT_MONO,
  FONT_SANS,
  FONT_SERIF,
  actionBtn,
  dispatchTicker,
  ditherPlate,
  esc,
  frame,
  languageSpectrumBarUri,
  num,
  palette,
  renderIcon,
  scanBeam,
  svgDoc,
  swissRuler,
  truncate
} from './lib/kit.mjs';
import { profile } from './data/profile.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const STATIC_DIR = join(ROOT, 'assets', 'svg');
const LIVE_DIR = join(ROOT, 'live');
const OUTPUT_RAW_BASE = 'https://raw.githubusercontent.com/roxymayford/roxymayford/output';

const ICONS = JSON.parse(readFileSync(join(__dirname, 'data', 'icons.json'), 'utf8'));
const ACTIVITY = JSON.parse(readFileSync(join(__dirname, 'data', 'activity.json'), 'utf8'));
const GRAPH_DATA = JSON.parse(readFileSync(join(ROOT, 'data', 'graph.json'), 'utf8'));
const HISTORY_DATA = JSON.parse(readFileSync(join(ROOT, 'data', 'history.json'), 'utf8'));

function isoDateOnly(iso) {
  const s = String(iso || '').trim();
  return s.length >= 10 ? s.slice(0, 10) : '2026-12-26';
}

function fmtInt(n) {
  const v = Number(n);
  return Number.isFinite(v) ? v.toLocaleString('en-US') : '0';
}

// ============================================================================
// 1. HERO CARD — Pure Abstract Atmospheric Sky + Subtle Skyline Bayer Plate
//    Electric Cobalt (#1332D6) + Warm Dusk Sand (#AE9F86), zero face, zero black,
//    GitHub-Android-safe dispatchTicker (zero <mask> anywhere in hero-*.svg).
// ============================================================================
function renderHero(theme, mobile) {
  const ink = palette(theme);
  const { W, pad } = frame(mobile);
  const H = mobile ? 396 : 368;
  const r = { x: 2, y: 2, w: W - (theme === 'light' ? 7 : 4), h: H - (theme === 'light' ? 7 : 4) };

  const heroImg = heroAbstractBayerPlate(mobile ? 180 : 280, mobile ? 160 : 136, { mobile });
  const pl = ditherPlate(ink, r, heroImg, { id: 'hero-pl', radius: 2 });
  const sc = scanBeam(ink, r, { dur: '9s', begin: '0.5s', id: 'hero-sc' });

  const cx = r.x + r.w / 2;

  // Top-right minimal glass pill matching HeroSection.tsx
  const pillW = mobile ? 152 : 212;
  const pillH = 24;
  const pillX = r.x + r.w - pad - pillW;
  const pillY = r.y + (mobile ? 16 : 20);
  const topPill = [
    `<rect x="${num(pillX)}" y="${num(pillY)}" width="${num(pillW)}" height="${num(pillH)}" rx="12" fill="rgba(7,11,28,0.44)" stroke="rgba(247,246,242,0.40)" stroke-width="1"/>`,
    `<rect x="${num(pillX + 4)}" y="${num(pillY + 4)}" width="${num(mobile ? 56 : 72)}" height="16" rx="8" fill="#F7F6F2"/>`,
    `<text x="${num(pillX + 4 + (mobile ? 28 : 36))}" y="${num(pillY + 15)}" text-anchor="middle" font-family="${FONT_MONO}" font-size="8.5" font-weight="600" letter-spacing="0.08em" fill="#07080F">FDE · AI</text>`,
    `<circle cx="${num(pillX + (mobile ? 70 : 86))}" cy="${num(pillY + 12)}" r="2.6" fill="#5AB9FC" class="anim-pulse"/>`,
    `<text x="${num(pillX + (mobile ? 78 : 94))}" y="${num(pillY + 15)}" font-family="${FONT_MONO}" font-size="8.5" letter-spacing="0.06em" fill="#F7F6F2">${mobile ? 'OPEN INTERN' : 'OPEN TO INTERNSHIP'}</text>`
  ].join('');

  // Top-left portfolio masthead tag
  const topLeft = `<text x="${num(r.x + pad)}" y="${num(pillY + 15)}" font-family="${FONT_MONO}" font-size="9.5" letter-spacing="0.14em" fill="#F7F6F2" filter="url(#tshadow)">2026 · ROXYMAYFORD</text>`;

  // Monumental Instrument Serif identity: "Raihan" (Regular 400) + "Meilano" (Italic 400)
  const titleSize = mobile ? 60 : 84;
  const titleShift = mobile ? 12 : 24;
  const y1 = mobile ? 204 : 184;
  const y2 = mobile ? 256 : 252;
  const heroTitle = [
    `<g filter="url(#heroshadow)">`,
    `<text x="${num(cx - titleShift)}" y="${num(y1)}" text-anchor="middle" font-family="${FONT_SERIF}" font-size="${num(titleSize)}" font-weight="400" letter-spacing="-0.03em" fill="#F7F6F2">Raihan</text>`,
    `<text x="${num(cx + titleShift)}" y="${num(y2)}" text-anchor="middle" font-family="${FONT_SERIF}" font-size="${num(titleSize)}" font-weight="400" font-style="italic" letter-spacing="-0.03em" fill="#F7F6F2">Meilano</text>`,
    `</g>`
  ].join('');

  // Tracked mono role line directly below monumental serif title
  const roleY = mobile ? 288 : 284;
  const roleLine = `<text x="${num(cx)}" y="${num(roleY)}" text-anchor="middle" font-family="${FONT_MONO}" font-size="${mobile ? 9 : 11}" letter-spacing="${mobile ? '0.16em' : '0.26em'}" fill="#F7F6F2" opacity="0.96" filter="url(#tshadow)">FORWARD DEPLOYED ENGINEER · AI ENGINEER</text>`;

  // Bottom translucent hairline Dispatch strip — GitHub-Android-safe opacity crossfade (ZERO <mask>)
  const barH = mobile ? 48 : 44;
  const barY = r.y + r.h - barH;
  const dispX = r.x + pad + 16;
  const dispatchLines = mobile
    ? [
        'FDE & AI Engineer — models to production.',
        'Yggdrasil SSH, Tomasick 95.26%, COSTKU.',
        'Open to FDE, AI, SWE & Backend roles.'
      ]
    : [
        'Forward Deployed & AI Engineer — taking models out of notebooks into production.',
        'Shipping Yggdrasil SSH, Tomasick 95.26% mAP50 Edge CV, COSTKU NLP & Maestro E2E.',
        'Open to FDE, AI Engineering, Software Engineering & Backend internships — reach out.'
      ];
  const ticker = dispatchTicker(dispatchLines, {
    x: dispX,
    y: barY + (mobile ? 28 : 26),
    fontSize: mobile ? 9.5 : 10.5,
    ink,
    cycleSec: 15
  });

  const dispatchBar = [
    `<rect x="${num(r.x + 1)}" y="${num(barY)}" width="${num(r.w - 2)}" height="${num(barH - 1)}" fill="rgba(7,11,28,0.76)"/>`,
    `<line x1="${num(r.x)}" y1="${num(barY)}" x2="${num(r.x + r.w)}" y2="${num(barY)}" stroke="rgba(247,246,242,0.24)" stroke-width="1"/>`,
    `<rect x="${num(r.x + pad)}" y="${num(barY + (mobile ? 21 : 19))}" width="6" height="6" fill="#E8B49A" class="anim-pulse"/>`,
    ticker,
    `<rect x="${num(r.x + r.w - pad - 6)}" y="${num(barY + (mobile ? 18 : 16))}" width="4" height="12" fill="#5AB9FC" class="anim-cursor"/>`
  ].join('');

  return svgDoc({
    w: W,
    h: H,
    label: `${profile.name} — Forward Deployed Engineer & AI Engineer`,
    fonts: ['serif', 'mono'],
    defs: pl.defs + sc.defs,
    body: pl.markup + sc.markup + topLeft + topPill + heroTitle + roleLine + dispatchBar
  });
}

// ============================================================================
// 2. 01 / DOSSIER CARD (LIVE) — Face-Free Full-Width Editorial Layout
//    Full-bleed ABOUT_MOOD (#081358 + #584640) FBM Bayer + Swiss Ruler
// ============================================================================
function renderRecord(theme, mobile) {
  const ink = palette(theme);
  const { W, pad } = frame(mobile);
  const H = mobile ? 342 : 290;
  const r = { x: 2, y: 2, w: W - (theme === 'light' ? 7 : 4), h: H - (theme === 'light' ? 7 : 4) };

  const bg = fbmBayerPlate('about', mobile ? 140 : 260, mobile ? 120 : 100, {
    seed: theme === 'light' ? 1.55 : 1.2
  });
  const pl = ditherPlate(ink, r, bg, { id: 'rec-pl', radius: 2 });
  const sc = scanBeam(ink, r, { dur: '10s', begin: '1.2s', id: 'rec-sc' });

  const lc = ACTIVITY.latestCommit || {};
  const commitRepo = lc.repo || 'roxymayford';
  const commitSha = lc.sha || 'HEAD';
  const commitMsg = truncate(lc.message || 'Active development on main', mobile ? 44 : 78);
  const commitDate = isoDateOnly(lc.date || ACTIVITY.fetched);

  const innerX = r.x + pad;
  const innerW = r.w - pad * 2;

  const topBar = [
    `<text x="${num(innerX)}" y="${num(r.y + 21)}" font-family="${FONT_MONO}" font-size="${mobile ? 9.5 : 10.5}" letter-spacing="0.14em" fill="#F7F6F2" filter="url(#tshadow)">01 / DOSSIER</text>`,
    `<text x="${num(r.x + r.w - pad)}" y="${num(r.y + 21)}" text-anchor="end" font-family="${FONT_MONO}" font-size="${mobile ? 9 : 10.5}" letter-spacing="0.06em" fill="rgba(247,246,242,0.85)" filter="url(#tshadow)">${mobile ? 'Raihan Meilano' : profile.fullName}</text>`,
    swissRuler(ink, innerX, r.y + 58, innerW, {
      progress: 0.16,
      readout: '01 / 06 · DOSSIER',
      ticks: mobile ? 32 : 56
    })
  ].join('');

  let content = '';
  if (mobile) {
    const stmtY = r.y + 96;
    const stmt = [
      `<g filter="url(#tshadow)" font-family="${FONT_SANS}" font-size="18.5" font-weight="400" letter-spacing="-0.03em">`,
      `<text x="${num(innerX)}" y="${num(stmtY)}" fill="#FFFFFF">Between <tspan fill="#C7E8FF">datasets</tspan> and <tspan fill="#C7E8FF">notebooks.</tspan></text>`,
      `<text x="${num(innerX)}" y="${num(stmtY + 24)}" fill="#FFFFFF">Messy data becomes a <tspan fill="#C7E8FF">pattern,</tspan></text>`,
      `<text x="${num(innerX)}" y="${num(stmtY + 48)}" fill="#FFFFFF">then <tspan fill="#FFE5CE">ships.</tspan></text>`,
      `</g>`
    ].join('');

    const bioY = stmtY + 72;
    const bio = [
      `<g filter="url(#tshadow)" font-family="${FONT_SANS}" font-size="11.5" fill="rgba(247,246,242,0.92)">`,
      `<text x="${num(innerX)}" y="${num(bioY)}">Informatics student at <tspan fill="#C7E8FF">Universitas Pamulang</tspan>.</text>`,
      `<text x="${num(innerX)}" y="${num(bioY + 16)}"><tspan fill="#FFE5CE">Forward Deployed &amp; AI Engineer</tspan> shipping <tspan fill="#C7E8FF">tabular ML</tspan>,</text>`,
      `<text x="${num(innerX)}" y="${num(bioY + 32)}"><tspan fill="#C7E8FF">edge CV</tspan>, <tspan fill="#C7E8FF">local LLMs</tspan>, and <tspan fill="#C7E8FF">fullstack systems</tspan>.</text>`,
      `</g>`
    ].join('');

    const rowY = bioY + 48;
    const rows = [
      `<line x1="${num(innerX)}" y1="${num(rowY)}" x2="${num(innerX + innerW)}" y2="${num(rowY)}" stroke="rgba(247,246,242,0.24)" stroke-width="1"/>`,
      `<text x="${num(innerX)}" y="${num(rowY + 18)}" font-family="${FONT_MONO}" font-size="8.5" letter-spacing="0.1em" fill="rgba(247,246,242,0.76)" filter="url(#tshadow)">LATEST PUBLIC COMMIT</text>`,
      `<text x="${num(innerX + innerW)}" y="${num(rowY + 18)}" text-anchor="end" font-family="${FONT_MONO}" font-size="8.5" fill="#C7E8FF" filter="url(#tshadow)">${esc(commitSha)} · ${esc(commitDate)}</text>`,
      `<text x="${num(innerX)}" y="${num(rowY + 34)}" font-family="${FONT_MONO}" font-size="9.5" font-weight="600" fill="#FFFFFF" filter="url(#tshadow)">${esc(truncate(commitRepo, 34))}</text>`,
      `<text x="${num(innerX)}" y="${num(rowY + 48)}" font-family="${FONT_MONO}" font-size="8.8" fill="rgba(247,246,242,0.84)" filter="url(#tshadow)">${esc(commitMsg)}</text>`,
      `<line x1="${num(innerX)}" y1="${num(rowY + 60)}" x2="${num(innerX + innerW)}" y2="${num(rowY + 60)}" stroke="rgba(247,246,242,0.24)" stroke-width="1"/>`,
      `<text x="${num(innerX)}" y="${num(rowY + 78)}" font-family="${FONT_MONO}" font-size="8.5" letter-spacing="0.1em" fill="rgba(247,246,242,0.76)" filter="url(#tshadow)">INTERNSHIP STATUS</text>`,
      `<text x="${num(innerX + innerW)}" y="${num(rowY + 78)}" text-anchor="end" font-family="${FONT_MONO}" font-size="9" fill="#FFE5CE" filter="url(#tshadow)">Open to FDE · AI · SWE · Backend</text>`
    ].join('');

    content = stmt + bio + rows;
  } else {
    const stmtY = r.y + 96;
    const stmt = [
      `<g filter="url(#tshadow)" font-family="${FONT_SANS}" font-size="24" font-weight="400" letter-spacing="-0.03em">`,
      `<text x="${num(innerX)}" y="${num(stmtY)}" fill="#FFFFFF">Between <tspan fill="#C7E8FF">datasets</tspan> and <tspan fill="#C7E8FF">notebooks.</tspan></text>`,
      `<text x="${num(innerX)}" y="${num(stmtY + 30)}" fill="#FFFFFF">Messy data becomes a <tspan fill="#C7E8FF">pattern,</tspan> then <tspan fill="#FFE5CE">ships.</tspan></text>`,
      `</g>`
    ].join('');

    const bioY = stmtY + 56;
    const bio = [
      `<g filter="url(#tshadow)" font-family="${FONT_SANS}" font-size="12.5" fill="rgba(247,246,242,0.92)">`,
      `<text x="${num(innerX)}" y="${num(bioY)}">Informatics Engineering student at <tspan fill="#C7E8FF">Universitas Pamulang</tspan>. <tspan fill="#FFE5CE">Forward Deployed &amp; AI Engineer</tspan></text>`,
      `<text x="${num(innerX)}" y="${num(bioY + 18)}">shipping <tspan fill="#C7E8FF">tabular ML</tspan>, <tspan fill="#C7E8FF">edge CV</tspan>, <tspan fill="#C7E8FF">local LLMs</tspan>, and production <tspan fill="#C7E8FF">fullstack systems</tspan>.</text>`,
      `</g>`
    ].join('');

    const rowY = bioY + 36;
    const rows = [
      `<line x1="${num(innerX)}" y1="${num(rowY)}" x2="${num(innerX + innerW)}" y2="${num(rowY)}" stroke="rgba(247,246,242,0.24)" stroke-width="1"/>`,
      `<text x="${num(innerX)}" y="${num(rowY + 20)}" font-family="${FONT_MONO}" font-size="9.5" letter-spacing="0.1em" fill="rgba(247,246,242,0.78)" filter="url(#tshadow)">LATEST PUBLIC COMMIT</text>`,
      `<text x="${num(innerX + innerW)}" y="${num(rowY + 20)}" text-anchor="end" font-family="${FONT_MONO}" font-size="9.5" fill="#C7E8FF" filter="url(#tshadow)">${esc(commitRepo)} · ${esc(commitSha)} · ${esc(commitDate)}</text>`,
      `<text x="${num(innerX)}" y="${num(rowY + 36)}" font-family="${FONT_MONO}" font-size="10" fill="rgba(247,246,242,0.88)" filter="url(#tshadow)">${esc(commitMsg)}</text>`,
      `<line x1="${num(innerX)}" y1="${num(rowY + 48)}" x2="${num(innerX + innerW)}" y2="${num(rowY + 48)}" stroke="rgba(247,246,242,0.24)" stroke-width="1"/>`,
      `<text x="${num(innerX)}" y="${num(rowY + 68)}" font-family="${FONT_MONO}" font-size="9.5" letter-spacing="0.1em" fill="rgba(247,246,242,0.78)" filter="url(#tshadow)">INTERNSHIP STATUS</text>`,
      `<text x="${num(innerX + innerW)}" y="${num(rowY + 68)}" text-anchor="end" font-family="${FONT_MONO}" font-size="10" fill="#FFE5CE" filter="url(#tshadow)">Open to FDE · AI Engineer · SWE · Backend</text>`
    ].join('');

    content = stmt + bio + rows;
  }

  return svgDoc({
    w: W,
    h: H,
    label: `Dossier: ${profile.fullName} — Latest commit ${commitRepo}@${commitSha}`,
    fonts: ['geist', 'mono'],
    defs: pl.defs + sc.defs,
    body: pl.markup + sc.markup + topBar + content
  });
}

// ============================================================================
// 3. FIELD DATA MINI-POSTERS (LIVE) — 4 crisp 2px Bayer posters on 4px grid
//    Ember Vermilion, Archival Bone, Royal Cobalt, Glacier Sky
// ============================================================================
function renderStats(theme, mobile) {
  const ink = palette(theme);
  const { W } = frame(mobile);
  const cols = mobile ? 2 : 4;
  const rows = mobile ? 2 : 1;
  const gap = 12;
  const tileH = 116;
  const padX = 2;
  const padY = 2;
  const tileW = (W - padX * 2 - (theme === 'light' ? 3 : 0) - gap * (cols - 1)) / cols;
  const H = padY * 2 + rows * tileH + (rows - 1) * gap + (theme === 'light' ? 4 : 0);

  const items = [
    {
      idx: '001',
      tag: 'SYSTEMS',
      value: profile.statsStatic.apps.value,
      unit: profile.statsStatic.apps.unit,
      caption: profile.statsStatic.apps.caption,
      mood: 'emberPoster',
      bgFill: '#EB6438',
      inkCol: '#0D090A',
      mutedCol: 'rgba(13,9,10,0.78)',
      barBg: '#0D090A',
      barInk: '#F7F6F2'
    },
    {
      idx: '002',
      tag: 'EDGE CV',
      value: profile.statsStatic.cv.value,
      unit: profile.statsStatic.cv.unit,
      caption: profile.statsStatic.cv.caption,
      mood: 'bonePoster',
      bgFill: '#EDE6D7',
      inkCol: '#0A0F1E',
      mutedCol: 'rgba(10,15,30,0.76)',
      barBg: '#0A0F1E',
      barInk: '#EDE6D7'
    },
    {
      idx: '003',
      tag: '12M LOG',
      value: fmtInt(ACTIVITY.total),
      unit: 'CONTRIBUTIONS',
      caption: `${ACTIVITY.activeDays || 0} ACTIVE · ${ACTIVITY.bestStreak || 0}D STREAK`,
      mood: 'cobaltPoster',
      bgFill: '#0F25A8',
      inkCol: '#F7F6F2',
      mutedCol: 'rgba(247,246,242,0.82)',
      barBg: '#070B1C',
      barInk: '#F7F6F2'
    },
    {
      idx: '004',
      tag: 'GITHUB',
      value: `${ACTIVITY.publicRepos || 25}+`,
      unit: 'PUBLIC REPOS',
      caption: 'UNPAM · INFORMATICS',
      mood: 'glacierPoster',
      bgFill: '#9AC5F0',
      inkCol: '#081442',
      mutedCol: 'rgba(8,20,66,0.78)',
      barBg: '#081442',
      barInk: '#DCEBFF'
    }
  ];

  const defs = [];
  const bodies = [];

  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    const col = i % cols;
    const row = Math.floor(i / cols);
    const tx = padX + col * (tileW + gap);
    const ty = padY + row * (tileH + gap);

    const posterBg = fbmBayerPlate(it.mood, 72, 46, { seed: 2.2 + i * 1.4, scale: 1.5 });
    const pl = ditherPlate(ink, { x: tx, y: ty, w: tileW, h: tileH }, posterBg, {
      id: `st-${i}`,
      radius: 2,
      borderColor: theme === 'light' ? '#07080F' : 'rgba(247,246,242,0.28)'
    });
    defs.push(pl.defs);

    const topBandH = 24;
    const botBandH = 24;
    const midBoxX = tx + 8;
    const midBoxY = ty + topBandH + 8;
    const midBoxW = tileW - 16;
    const midBoxH = tileH - topBandH - botBandH - 16;

    bodies.push(
      pl.markup,
      `<rect x="${num(tx + 1)}" y="${num(ty + 1)}" width="${num(tileW - 2)}" height="${num(topBandH - 1)}" fill="${it.bgFill}"/>`,
      `<text x="${num(tx + 12)}" y="${num(ty + 16)}" font-family="${FONT_MONO}" font-size="8.5" font-weight="600" letter-spacing="0.1em" fill="${it.inkCol}">${it.idx}</text>`,
      `<text x="${num(tx + tileW - 12)}" y="${num(ty + 16)}" text-anchor="end" font-family="${FONT_MONO}" font-size="8" letter-spacing="0.1em" fill="${it.mutedCol}">${it.tag}</text>`,
      `<rect x="${num(midBoxX)}" y="${num(midBoxY)}" width="${num(midBoxW)}" height="${num(midBoxH)}" rx="1.5" fill="${it.bgFill}"/>`,
      `<text x="${num(midBoxX + midBoxW / 2)}" y="${num(midBoxY + 28)}" text-anchor="middle" font-family="${FONT_SANS}" font-size="${mobile ? 24 : 26}" font-weight="700" letter-spacing="-0.03em" fill="${it.inkCol}">${esc(it.value)}</text>`,
      `<text x="${num(midBoxX + midBoxW / 2)}" y="${num(midBoxY + 44)}" text-anchor="middle" font-family="${FONT_MONO}" font-size="8.5" font-weight="600" letter-spacing="0.1em" fill="${it.mutedCol}">${esc(it.unit)}</text>`,
      `<rect x="${num(tx + 1)}" y="${num(ty + tileH - botBandH)}" width="${num(tileW - 2)}" height="${num(botBandH - 1)}" fill="${it.barBg}"/>`,
      `<text x="${num(tx + 12)}" y="${num(ty + tileH - 8)}" font-family="${FONT_MONO}" font-size="7.5" letter-spacing="0.06em" fill="${it.barInk}">${esc(truncate(it.caption, mobile ? 23 : 24))}</text>`
    );
  }

  return svgDoc({
    w: W,
    h: H,
    label: `Field Data: 5 Shipped Apps, 95.26% YOLO26n mAP50, ${fmtInt(ACTIVITY.total)} Contributions, ${ACTIVITY.publicRepos}+ Public Repos`,
    fonts: ['geist', 'mono'],
    defs: defs.join(''),
    body: bodies.join('')
  });
}

// ============================================================================
// 4. 02 / ARCHITECTURE — Asymmetric 2-Zone FDE & AI Systems Blueprint
//    Replaces 30-box loadout grid with 4-layer data-flow spine + Production Targets.
// ============================================================================
const ARCH_LAYERS = [
  {
    code: '01 · APPLIED AI & EDGE CV',
    icons: ['pytorch', 'ultralytics', 'tensorflow', 'ollama'],
    stack: 'PyTorch · YOLO26n · LiteRT · LightGBM · Ollama · llama.cpp'
  },
  {
    code: '02 · BACKEND & NATIVE SYSTEMS',
    icons: ['python', 'rust', 'nestjs', 'postgresql'],
    stack: 'Python · Go · Rust (egui/russh) · NestJS · PostgreSQL · SQLite'
  },
  {
    code: '03 · WEB & MOBILE CLIENTS',
    icons: ['typescript', 'nextjs', 'flutter', 'kotlin'],
    stack: 'TypeScript · Next.js · React · Flutter · Dart · Kotlin Android'
  },
  {
    code: '04 · INFRA, WEB3 & E2E',
    icons: ['docker', 'nginx', 'linux', 'solidity'],
    stack: 'Docker · Nginx · Linux · GitHub Actions · Maestro E2E · Solidity'
  }
];

const PROD_TARGETS = [
  { name: 'Tomasick', spec: '95.26% mAP50 · 2.69 MB LiteRT' },
  { name: 'Yggdrasil & Midgard', spec: 'Rust 60 FPS SSH · Offline Python' },
  { name: 'COSTKU', spec: 'Next.js · NLP Transaction Parser' },
  { name: 'Mobile E2E Suite', spec: 'Flutter · Maestro Android CI' }
];

function renderArchitecture(theme, mobile) {
  const ink = palette(theme);
  const { W, pad } = frame(mobile);
  const H = mobile ? 622 : 394;
  const r = { x: 2, y: 2, w: W - (theme === 'light' ? 7 : 4), h: H - (theme === 'light' ? 7 : 4) };
  const innerX = r.x + pad;
  const innerW = r.w - pad * 2;

  const bg = fbmBayerPlate('stack', mobile ? 140 : 250, mobile ? 190 : 124, {
    seed: theme === 'light' ? 2.45 : 2.1
  });
  const pl = ditherPlate(ink, r, bg, { id: 'arch-pl', radius: 2 });

  const topBar = [
    `<text x="${num(innerX)}" y="${num(r.y + 21)}" font-family="${FONT_MONO}" font-size="${mobile ? 9.5 : 10.5}" letter-spacing="0.14em" fill="#F7F6F2" filter="url(#tshadow)">02 / ARCHITECTURE</text>`,
    `<text x="${num(r.x + r.w - pad)}" y="${num(r.y + 21)}" text-anchor="end" font-family="${FONT_MONO}" font-size="${mobile ? 9 : 10.5}" letter-spacing="0.08em" fill="rgba(247,246,242,0.85)" filter="url(#tshadow)">FDE &amp; AI SYSTEMS STACK</text>`,
    swissRuler(ink, innerX, r.y + 58, innerW, {
      progress: 0.34,
      readout: '02 / 06 · ARCHITECTURE',
      ticks: mobile ? 32 : 56
    })
  ].join('');

  const zoneTop = r.y + 84;
  const leftW = mobile ? innerW : Math.round(innerW * 0.62);
  const spineX = innerX + 8;
  const contentX = innerX + 24;
  const layerH = mobile ? 74 : 72;

  const spineStartY = zoneTop + 14;
  const spineEndY = zoneTop + (ARCH_LAYERS.length - 1) * layerH + 14;

  const parts = [pl.markup, topBar];

  // Vertical data-flow spine + downward arrowheads + 1 restrained animated signal pulse
  parts.push(
    `<line x1="${num(spineX)}" y1="${num(spineStartY)}" x2="${num(spineX)}" y2="${num(spineEndY)}" stroke="rgba(90,185,252,0.48)" stroke-width="1.2"/>`
  );

  for (let i = 0; i < ARCH_LAYERS.length - 1; i++) {
    const arrowY = zoneTop + i * layerH + Math.round(layerH * 0.68);
    parts.push(
      `<path d="M${num(spineX - 3.5)},${num(arrowY - 3)} L${num(spineX)},${num(arrowY + 2)} L${num(spineX + 3.5)},${num(arrowY - 3)}" fill="none" stroke="#5AB9FC" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/>`
    );
  }

  for (let i = 0; i < ARCH_LAYERS.length; i++) {
    const layer = ARCH_LAYERS[i];
    const y0 = zoneTop + i * layerH;
    const nodeY = y0 + 14;

    // Spine node
    parts.push(
      `<circle cx="${num(spineX)}" cy="${num(nodeY)}" r="3.5" fill="#070B1C" stroke="#5AB9FC" stroke-width="1.2"/>`
    );

    // Layer title
    parts.push(
      `<text x="${num(contentX)}" y="${num(y0 + 17)}" font-family="${FONT_MONO}" font-size="${mobile ? 8.3 : 9.5}" font-weight="600" letter-spacing="${mobile ? '0.09em' : '0.12em'}" fill="#C7E8FF" filter="url(#tshadow)">${esc(layer.code)}</text>`
    );

    // Crisp aligned 16px monochrome icons in one row on the right of the layer
    const iconSize = 16;
    const iconStep = mobile ? 20 : 22;
    const iconsStartX = innerX + leftW - (layer.icons.length - 1) * iconStep - iconSize;
    for (let k = 0; k < layer.icons.length; k++) {
      const iconObj = ICONS[layer.icons[k]];
      parts.push(renderIcon(iconObj, iconsStartX + k * iconStep, y0 + 4, iconSize, '#F7F6F2'));
    }

    // Layer technologies
    parts.push(
      `<text x="${num(contentX)}" y="${num(y0 + 40)}" font-family="${FONT_SANS}" font-size="${mobile ? 10 : 11.5}" fill="rgba(247,246,242,0.92)" filter="url(#tshadow)">${esc(layer.stack)}</text>`
    );

    // Hairline divider between layers
    if (i < ARCH_LAYERS.length - 1) {
      const divY = y0 + layerH - 12;
      parts.push(
        `<line x1="${num(contentX)}" y1="${num(divY)}" x2="${num(innerX + leftW)}" y2="${num(divY)}" stroke="rgba(247,246,242,0.18)" stroke-width="0.9"/>`
      );
    }
  }

  // Single restrained animated signal pulse traveling smoothly top-to-bottom along the spine
  parts.push(
    `<circle cx="${num(spineX)}" cy="${num(spineStartY)}" r="3" fill="#E8B49A" class="anim-scan">` +
    `<animate attributeName="cy" values="${num(spineStartY)};${num(spineEndY)}" dur="5.6s" repeatCount="indefinite"/>` +
    `</circle>`
  );

  // Right Zone (desktop) / Bottom Zone (mobile): PRODUCTION TARGETS
  if (mobile) {
    const rightTop = zoneTop + ARCH_LAYERS.length * layerH + 4;
    parts.push(
      `<line x1="${num(innerX)}" y1="${num(rightTop)}" x2="${num(innerX + innerW)}" y2="${num(rightTop)}" stroke="rgba(247,246,242,0.24)" stroke-width="1"/>`,
      `<text x="${num(innerX)}" y="${num(rightTop + 20)}" font-family="${FONT_MONO}" font-size="9.5" font-weight="600" letter-spacing="0.14em" fill="#FFE5CE" filter="url(#tshadow)">PRODUCTION TARGETS</text>`
    );

    const rowStep = 48;
    for (let i = 0; i < PROD_TARGETS.length; i++) {
      const t = PROD_TARGETS[i];
      const ty = rightTop + 40 + i * rowStep;
      parts.push(
        `<rect x="${num(innerX)}" y="${num(ty - 7)}" width="5" height="5" fill="#E8B49A"/>`,
        `<text x="${num(innerX + 12)}" y="${num(ty)}" font-family="${FONT_SANS}" font-size="12" font-weight="500" fill="#F7F6F2" filter="url(#tshadow)">${esc(t.name)}</text>`,
        `<text x="${num(innerX + 12)}" y="${num(ty + 16)}" font-family="${FONT_MONO}" font-size="9" fill="rgba(199,232,255,0.88)" filter="url(#tshadow)">${esc(t.spec)}</text>`
      );
      if (i < PROD_TARGETS.length - 1) {
        parts.push(
          `<line x1="${num(innerX)}" y1="${num(ty + 28)}" x2="${num(innerX + innerW)}" y2="${num(ty + 28)}" stroke="rgba(247,246,242,0.16)" stroke-width="0.9"/>`
        );
      }
    }
  } else {
    const divX = innerX + leftW + 16;
    const rightX = divX + 16;
    const rightW = innerX + innerW - rightX;
    const zoneBot = r.y + r.h - 24;

    parts.push(
      `<line x1="${num(divX)}" y1="${num(zoneTop + 4)}" x2="${num(divX)}" y2="${num(zoneBot)}" stroke="rgba(247,246,242,0.22)" stroke-width="1"/>`,
      `<text x="${num(rightX)}" y="${num(zoneTop + 17)}" font-family="${FONT_MONO}" font-size="9.5" font-weight="600" letter-spacing="0.14em" fill="#FFE5CE" filter="url(#tshadow)">PRODUCTION TARGETS</text>`,
      `<line x1="${num(rightX)}" y1="${num(zoneTop + 28)}" x2="${num(rightX + rightW)}" y2="${num(zoneTop + 28)}" stroke="rgba(247,246,242,0.22)" stroke-width="0.9"/>`
    );

    const rowStep = 64;
    for (let i = 0; i < PROD_TARGETS.length; i++) {
      const t = PROD_TARGETS[i];
      const ty = zoneTop + 52 + i * rowStep;
      parts.push(
        `<rect x="${num(rightX)}" y="${num(ty - 7)}" width="5" height="5" fill="#E8B49A"/>`,
        `<text x="${num(rightX + 12)}" y="${num(ty)}" font-family="${FONT_SANS}" font-size="13" font-weight="500" fill="#F7F6F2" filter="url(#tshadow)">${esc(t.name)}</text>`,
        `<text x="${num(rightX + 12)}" y="${num(ty + 18)}" font-family="${FONT_MONO}" font-size="9" fill="rgba(199,232,255,0.90)" filter="url(#tshadow)">${esc(t.spec)}</text>`
      );
      if (i < PROD_TARGETS.length - 1) {
        parts.push(
          `<line x1="${num(rightX)}" y1="${num(ty + 32)}" x2="${num(rightX + rightW)}" y2="${num(ty + 32)}" stroke="rgba(247,246,242,0.16)" stroke-width="0.9"/>`
        );
      }
    }
  }

  return svgDoc({
    w: W,
    h: H,
    label: '02 / Architecture — FDE & AI Systems Stack and Production Targets',
    fonts: ['geist', 'mono'],
    defs: pl.defs,
    body: parts.join('')
  });
}

// ============================================================================
// 5. 04 / MOST USED LANGUAGES CARD (LIVE) — Full-bleed LANGUAGES FBM Bayer
// ============================================================================
function renderLanguages(theme, mobile) {
  const ink = palette(theme);
  const { W, pad } = frame(mobile);
  const items = Array.isArray(ACTIVITY.languages?.items) ? ACTIVITY.languages.items : [];
  const analyzed = ACTIVITY.languages?.analyzedRepos || 0;
  const fetchedDate = isoDateOnly(ACTIVITY.fetched);
  const topLang = items[0];

  const rowsCount = mobile ? Math.max(1, items.length) : Math.max(1, Math.ceil(items.length / 2));
  const rowH = mobile ? 36 : 38;
  const H = (mobile ? 174 : 170) + rowsCount * rowH + 32;
  const r = { x: 2, y: 2, w: W - (theme === 'light' ? 7 : 4), h: H - (theme === 'light' ? 7 : 4) };
  const innerX = r.x + pad;
  const innerW = r.w - pad * 2;

  const bg = fbmBayerPlate('languages', mobile ? 140 : 260, mobile ? 120 : 96, {
    seed: theme === 'light' ? 3.65 : 3.3
  });
  const pl = ditherPlate(ink, r, bg, { id: 'lg-pl', radius: 2 });
  const sc = scanBeam(ink, r, { dur: '9.5s', begin: '2.4s', id: 'lg-sc' });

  const topBar = [
    `<text x="${num(innerX)}" y="${num(r.y + 21)}" font-family="${FONT_MONO}" font-size="${mobile ? 9.5 : 10.5}" letter-spacing="0.14em" fill="#F7F6F2" filter="url(#tshadow)">04 / MOST USED LANGUAGES</text>`,
    `<text x="${num(r.x + r.w - pad)}" y="${num(r.y + 21)}" text-anchor="end" font-family="${FONT_MONO}" font-size="${mobile ? 8.5 : 10}" letter-spacing="0.08em" fill="rgba(247,246,242,0.85)" filter="url(#tshadow)">${mobile ? 'TELEMETRY' : 'NOISE-FILTERED TELEMETRY'}</text>`,
    swissRuler(ink, innerX, r.y + 58, innerW, {
      progress: 0.72,
      readout: '04 / 06 · LANGUAGES',
      ticks: mobile ? 32 : 56
    })
  ].join('');

  // Dominant language headline + snapshot metadata
  const headY = r.y + 96;
  const primaryText = topLang ? `${topLang.name} ${topLang.pct.toFixed(1)}%` : 'No data';
  const head = [
    `<text x="${num(innerX)}" y="${num(headY)}" font-family="${FONT_SANS}" font-size="${mobile ? 18 : 21}" font-weight="500" letter-spacing="-0.025em" fill="#FFFFFF" filter="url(#tshadow)">Primary · <tspan fill="#C7E8FF">${esc(primaryText)}</tspan></text>`,
    `<text x="${num(innerX + innerW)}" y="${num(headY - 2)}" text-anchor="end" font-family="${FONT_MONO}" font-size="${mobile ? 8.5 : 9.5}" letter-spacing="0.08em" fill="rgba(247,246,242,0.82)" filter="url(#tshadow)">${analyzed} REPOS · ${esc(fetchedDate)}</text>`
  ].join('');

  // Full-width 8x8 Bayer segmented spectrum bar
  const barY = headY + 14;
  const barH = 16;
  const barUri = languageSpectrumBarUri(items, theme, mobile ? 180 : 280, 16);
  const specBar = [
    `<rect x="${num(innerX)}" y="${num(barY)}" width="${num(innerW)}" height="${num(barH)}" rx="2" fill="#070B1C" stroke="rgba(247,246,242,0.28)" stroke-width="1"/>`,
    `<image href="${barUri}" x="${num(innerX + 1)}" y="${num(barY + 1)}" width="${num(innerW - 2)}" height="${num(barH - 2)}" preserveAspectRatio="none" style="image-rendering:pixelated"/>`
  ].join('');

  // Open Swiss hairline rows (2-col desktop, 1-col mobile)
  const listTop = barY + barH + 16;
  const colGap = 24;
  const colW = mobile ? innerW : (innerW - colGap) / 2;
  const rowsMarkup = [];

  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    const col = mobile ? 0 : i % 2;
    const row = mobile ? i : Math.floor(i / 2);
    const rx = innerX + col * (colW + colGap);
    const ry = listTop + row * rowH;
    const colHex = it.colorDark || '#5AB9FC';
    const trackW = colW;
    const fillW = Math.max(4, (Math.min(100, it.pct) / 100) * trackW);

    rowsMarkup.push(
      `<rect x="${num(rx)}" y="${num(ry + 5)}" width="8" height="8" rx="1" fill="${colHex}"/>`,
      `<text x="${num(rx + 15)}" y="${num(ry + 13)}" font-family="${FONT_SANS}" font-size="${mobile ? 12 : 13}" font-weight="500" fill="#FFFFFF" filter="url(#tshadow)">${esc(it.name)}</text>`,
      `<text x="${num(rx + colW - 46)}" y="${num(ry + 13)}" text-anchor="end" font-family="${FONT_MONO}" font-size="9" fill="rgba(247,246,242,0.74)" filter="url(#tshadow)">${it.repoCount} ${it.repoCount === 1 ? 'repo' : 'repos'}</text>`,
      `<text x="${num(rx + colW)}" y="${num(ry + 13)}" text-anchor="end" font-family="${FONT_MONO}" font-size="${mobile ? 10.5 : 11}" font-weight="600" fill="#FFE5CE" filter="url(#tshadow)">${it.pct.toFixed(1)}%</text>`,
      `<rect x="${num(rx)}" y="${num(ry + 21)}" width="${num(trackW)}" height="2" fill="rgba(247,246,242,0.18)"/>`,
      `<rect x="${num(rx)}" y="${num(ry + 21)}" width="${num(fillW)}" height="2" fill="${colHex}"/>`
    );
  }

  const footY = r.y + r.h - 16;
  const footer = `<text x="${num(innerX)}" y="${num(footY)}" font-family="${FONT_MONO}" font-size="${mobile ? 7.5 : 8.5}" letter-spacing="0.08em" fill="rgba(247,246,242,0.74)" filter="url(#tshadow)">${mobile ? 'PUBLIC + COSTKU · PORTO-NEW · LAZEGO' : 'PUBLIC + COSTKU · PORTO-NEW · LAZEGO · VENDORED &amp; NOTEBOOK NOISE FILTERED'}</text>`;

  return svgDoc({
    w: W,
    h: H,
    label: `04 / Most Used Languages: ${items.map((i) => `${i.name} ${i.pct}%`).join(', ')}`,
    fonts: ['geist', 'mono'],
    defs: pl.defs + sc.defs,
    body: pl.markup + sc.markup + topBar + head + specBar + rowsMarkup.join('') + footer
  });
}

// ============================================================================
// 6. 05 / ACTIVITY THERMAL HEATMAP CARD (LIVE)
//    Full-bleed ACTIVITY_MOOD Cobalt FBM Bayer + Swiss Ruler + Bencho Neon Metaballs
// ============================================================================
function renderHeatmap(theme, mobile) {
  const ink = palette(theme);
  const { W, pad } = frame(mobile);
  const range = mobile ? '16w' : '52w';
  const hm = renderThermalHeatmapRgba(ACTIVITY.days || [], { range, theme });
  const hmUri = toDataUri(hm.width, hm.height, hm.rgba);

  const innerX = 2 + pad;
  const innerW = W - (theme === 'light' ? 7 : 4) - pad * 2;
  const dayAxisW = mobile ? 0 : 28;
  const stageX = innerX + dayAxisW;
  const stageW = innerW - dayAxisW;
  const stageH = Math.round(stageW * (hm.height / hm.width));

  const headerEndY = mobile ? 146 : 126;
  const monthY = headerEndY + 16;
  const stageY = monthY + 8;
  const legendY = stageY + stageH + 22;
  const H = legendY + 16 + (theme === 'light' ? 5 : 2);
  const r = { x: 2, y: 2, w: W - (theme === 'light' ? 7 : 4), h: H - (theme === 'light' ? 7 : 4) };

  const bg = fbmBayerPlate('activity', mobile ? 140 : 260, mobile ? 130 : 108, {
    seed: theme === 'light' ? 4.4 : 4.0
  });
  const pl = ditherPlate(ink, r, bg, { id: 'hm-pl', radius: 2 });
  const sc = scanBeam(ink, { x: stageX, y: stageY, w: stageW, h: stageH }, {
    dur: '10s',
    begin: '0.8s',
    id: 'hm-sc'
  });

  // Top editorial bar + Swiss Ruler (05 / 06 · ACTIVITY)
  const topBar = [
    `<text x="${num(innerX)}" y="${num(r.y + 21)}" font-family="${FONT_MONO}" font-size="${mobile ? 9.5 : 10.5}" letter-spacing="0.14em" fill="#F7F6F2" filter="url(#tshadow)">05 / ACTIVITY</text>`,
    `<text x="${num(r.x + r.w - pad)}" y="${num(r.y + 21)}" text-anchor="end" font-family="${FONT_MONO}" font-size="${mobile ? 8.5 : 10}" letter-spacing="0.08em" fill="rgba(247,246,242,0.85)" filter="url(#tshadow)">LIVE CONTRIBUTION LOG</text>`,
    swissRuler(ink, innerX, r.y + 58, innerW, {
      progress: 0.84,
      readout: '05 / 06 · ACTIVITY',
      ticks: mobile ? 32 : 56
    })
  ].join('');

  // Contribution count + [16W / 1Y] + @ROXYMAYFORD ↗
  const headParts = [];
  if (mobile) {
    headParts.push(
      `<text x="${num(innerX)}" y="${num(r.y + 94)}" font-family="${FONT_MONO}" font-size="14" fill="#F7F6F2" filter="url(#tshadow)"><tspan font-weight="700">${esc(fmtInt(ACTIVITY.total))}</tspan> <tspan fill="rgba(247,246,242,0.80)">contributions</tspan></text>`,
      `<rect x="${num(innerX)}" y="${num(r.y + 106)}" width="40" height="24" rx="2" fill="#F7F6F2"/>`,
      `<text x="${num(innerX + 20)}" y="${num(r.y + 121.5)}" text-anchor="middle" font-family="${FONT_MONO}" font-size="10" font-weight="700" fill="#07080F">16W</text>`,
      `<rect x="${num(innerX + 46)}" y="${num(r.y + 106)}" width="34" height="24" rx="2" fill="none" stroke="rgba(247,246,242,0.28)" stroke-width="1"/>`,
      `<text x="${num(innerX + 63)}" y="${num(r.y + 121.5)}" text-anchor="middle" font-family="${FONT_MONO}" font-size="10" fill="rgba(247,246,242,0.76)">1Y</text>`,
      `<text x="${num(innerX + 94)}" y="${num(r.y + 121.5)}" font-family="${FONT_MONO}" font-size="10" letter-spacing="0.08em" fill="#F7F6F2" filter="url(#tshadow)">@ROXYMAYFORD ↗</text>`,
      `<line x1="${num(innerX)}" y1="${num(r.y + 140)}" x2="${num(innerX + innerW)}" y2="${num(r.y + 140)}" stroke="rgba(247,246,242,0.24)" stroke-width="1"/>`
    );
  } else {
    headParts.push(
      `<text x="${num(innerX)}" y="${num(r.y + 98)}" font-family="${FONT_MONO}" font-size="15.5" fill="#F7F6F2" filter="url(#tshadow)"><tspan font-weight="700">${esc(fmtInt(ACTIVITY.total))}</tspan> <tspan fill="rgba(247,246,242,0.80)">contributions</tspan>  <tspan font-size="10.5" fill="#C7E8FF">· ${ACTIVITY.activeDays || 0} ACTIVE DAYS · ${ACTIVITY.bestStreak || 0}D STREAK</tspan></text>`,
      `<rect x="${num(innerX + innerW - 208)}" y="${num(r.y + 82)}" width="38" height="24" rx="2" fill="none" stroke="rgba(247,246,242,0.28)" stroke-width="1"/>`,
      `<text x="${num(innerX + innerW - 189)}" y="${num(r.y + 97.5)}" text-anchor="middle" font-family="${FONT_MONO}" font-size="10" fill="rgba(247,246,242,0.74)">16W</text>`,
      `<rect x="${num(innerX + innerW - 164)}" y="${num(r.y + 82)}" width="34" height="24" rx="2" fill="#F7F6F2"/>`,
      `<text x="${num(innerX + innerW - 147)}" y="${num(r.y + 97.5)}" text-anchor="middle" font-family="${FONT_MONO}" font-size="10" font-weight="700" fill="#07080F">1Y</text>`,
      `<text x="${num(innerX + innerW)}" y="${num(r.y + 97.5)}" text-anchor="end" font-family="${FONT_MONO}" font-size="10.5" letter-spacing="0.08em" fill="#F7F6F2" filter="url(#tshadow)">@ROXYMAYFORD ↗</text>`,
      `<line x1="${num(innerX)}" y1="${num(r.y + 118)}" x2="${num(innerX + innerW)}" y2="${num(r.y + 118)}" stroke="rgba(247,246,242,0.24)" stroke-width="1"/>`
    );
  }

  // Month labels aligned with week columns
  const padXRatio = hm.padX / hm.width;
  const padYRatio = hm.padY / hm.height;
  const innerWRatio = 1 - padXRatio * 2;
  const innerHRatio = 1 - padYRatio * 2;

  const monthTexts = hm.monthLabels.map((m) => {
    const mx = stageX + (padXRatio + (m.col / Math.max(1, hm.cols)) * innerWRatio) * stageW;
    return `<text x="${num(mx)}" y="${num(monthY)}" font-family="${FONT_MONO}" font-size="${mobile ? 9 : 9.5}" letter-spacing="0.1em" fill="rgba(247,246,242,0.78)" filter="url(#tshadow)">${esc(m.label.toUpperCase())}</text>`;
  }).join('');

  // Weekday labels on desktop
  const dayTexts = mobile
    ? ''
    : [
        { row: 1, label: 'MON' },
        { row: 3, label: 'WED' },
        { row: 5, label: 'FRI' }
      ].map((d) => {
        const dy = stageY + (padYRatio + ((d.row + 0.5) / 7) * innerHRatio) * stageH + 3;
        return `<text x="${num(stageX - 7)}" y="${num(dy)}" text-anchor="end" font-family="${FONT_MONO}" font-size="8.5" letter-spacing="0.06em" fill="rgba(247,246,242,0.68)" filter="url(#tshadow)">${d.label}</text>`;
      }).join('');

  // Thermal metaball stage (smooth image scaling — NOT pixelated!)
  const stage = [
    `<rect x="${num(stageX)}" y="${num(stageY)}" width="${num(stageW)}" height="${num(stageH)}" rx="2" fill="#101522"/>`,
    `<image href="${hmUri}" x="${num(stageX)}" y="${num(stageY)}" width="${num(stageW)}" height="${num(stageH)}" preserveAspectRatio="none"/>`,
    sc.markup,
    `<rect x="${num(stageX)}" y="${num(stageY)}" width="${num(stageW)}" height="${num(stageH)}" rx="2" fill="none" stroke="rgba(247,246,242,0.24)" stroke-width="1"/>`
  ].join('');

  // Bottom continuous Cinema LUT / Thermal Color-Grading Ramp Bar + peak day
  const peak = hm.peakDay || ACTIVITY.peakDay;
  const peakLabel = peak ? `PEAK: ${peak.count} ON ${peak.date}` : `SNAPSHOT ${isoDateOnly(ACTIVITY.fetched)}`;
  const lutGradDef = [
    `<linearGradient id="hm-lut-grad" x1="0%" y1="0%" x2="100%" y2="0%">`,
    `<stop offset="0%" stop-color="#4A5266"/>`,
    `<stop offset="14%" stop-color="#1A4AC8"/>`,
    `<stop offset="32%" stop-color="#2E7EF4"/>`,
    `<stop offset="50%" stop-color="#68D0FF"/>`,
    `<stop offset="64%" stop-color="#D4F2CE"/>`,
    `<stop offset="77%" stop-color="#FFE25C"/>`,
    `<stop offset="90%" stop-color="#FF8634"/>`,
    `<stop offset="100%" stop-color="#FF2A52"/>`,
    `</linearGradient>`
  ].join('');
  const barX = stageX + 12;
  const barY = legendY - 7.5;
  const barW = mobile ? 108 : 168;
  const barH = 8;
  const lutTicks = [0.25, 0.5, 0.75].map((f) => {
    const tx = barX + barW * f;
    return `<line x1="${num(tx)}" y1="${num(barY)}" x2="${num(tx)}" y2="${num(barY + barH)}" stroke="rgba(7,11,28,0.48)" stroke-width="0.8"/>`;
  }).join('');
  const legendParts = [
    `<text x="${num(stageX)}" y="${num(legendY)}" font-family="${FONT_MONO}" font-size="8" letter-spacing="0.08em" fill="rgba(247,246,242,0.82)" filter="url(#tshadow)">0</text>`,
    `<rect x="${num(barX)}" y="${num(barY)}" width="${num(barW)}" height="${num(barH)}" rx="2" fill="url(#hm-lut-grad)" stroke="rgba(247,246,242,0.36)" stroke-width="0.75"/>`,
    lutTicks,
    `<text x="${num(barX + barW + 6)}" y="${num(legendY)}" font-family="${FONT_MONO}" font-size="8" letter-spacing="0.08em" fill="#FFE5CE" filter="url(#tshadow)">PEAK</text>`
  ];
  const peakText = `<text x="${num(stageX + stageW)}" y="${num(legendY)}" text-anchor="end" font-family="${FONT_MONO}" font-size="8.5" letter-spacing="0.08em" fill="#FFE5CE" filter="url(#tshadow)">${esc(peakLabel)}</text>`;

  return svgDoc({
    w: W,
    h: H,
    label: `05 / Thermal Activity Heatmap: ${fmtInt(ACTIVITY.total)} contributions, ${ACTIVITY.activeDays} active days, ${ACTIVITY.bestStreak}-day best streak`,
    fonts: ['mono'],
    defs: pl.defs + sc.defs + lutGradDef,
    body: pl.markup + topBar + headParts.join('') + monthTexts + dayTexts + stage + legendParts.join('') + peakText
  });
}

// ============================================================================
// 7. COMMS CARDS — Crisp 2px action buttons
// ============================================================================
function renderCommCard(theme, item) {
  const ink = palette(theme);
  const W = 188;
  const H = 64;
  const isPrimary = item.key === 'website';
  const r = { x: 2, y: 2, w: W - (theme === 'light' ? 6 : 4), h: H - (theme === 'light' ? 6 : 4) };

  let defs = '';
  let bgMarkup = '';
  const fg = isPrimary ? '#07080F' : '#F7F6F2';
  const muted = isPrimary ? 'rgba(7,8,15,0.68)' : 'rgba(247,246,242,0.74)';
  const iconBoxBg = isPrimary ? '#07080F' : 'rgba(247,246,242,0.12)';
  const iconCol = isPrimary ? '#F7F6F2' : '#5AB9FC';

  if (isPrimary) {
    const s = theme === 'light' ? 3 : 0;
    bgMarkup = [
      s > 0 ? `<rect x="${num(r.x + s)}" y="${num(r.y + s)}" width="${num(r.w)}" height="${num(r.h)}" rx="2" fill="#081030" opacity="0.22"/>` : '',
      `<rect x="${num(r.x)}" y="${num(r.y)}" width="${num(r.w)}" height="${num(r.h)}" rx="2" fill="#F7F6F2" stroke="${theme === 'light' ? '#07080F' : '#F7F6F2'}" stroke-width="1"/>`
    ].join('');
  } else {
    const bgUri = fbmBayerPlate('activity', 72, 26, { seed: item.key.length * 1.1 });
    const pl = ditherPlate(ink, r, bgUri, {
      id: `cm-${item.key}`,
      radius: 2,
      borderColor: theme === 'light' ? '#07080F' : 'rgba(247,246,242,0.36)'
    });
    defs = pl.defs;
    bgMarkup = pl.markup;
  }

  const iconObj = ICONS[item.icon];
  const isLong = item.display.length > 24;
  const textX = isLong ? r.x + 48 : r.x + 54;
  const iconBoxX = isLong ? r.x + 8 : r.x + 10;
  const iconBoxSize = isLong ? 32 : 34;
  const iconSize = isLong ? 16 : 18;
  const valFontSize = isLong ? '7.2' : item.display.length > 18 ? '7.8' : '9.2';
  const valTrack = isLong ? ' letter-spacing="-0.02em"' : '';
  const body = [
    bgMarkup,
    `<rect x="${num(iconBoxX)}" y="${num(r.y + (r.h - iconBoxSize) / 2)}" width="${num(iconBoxSize)}" height="${num(iconBoxSize)}" rx="2" fill="${iconBoxBg}"/>`,
    renderIcon(iconObj, iconBoxX + (iconBoxSize - iconSize) / 2, r.y + (r.h - iconSize) / 2, iconSize, iconCol),
    `<text x="${num(textX)}" y="${num(r.y + 25)}" font-family="${FONT_MONO}" font-size="8.5" font-weight="600" letter-spacing="0.12em" fill="${muted}">${esc(item.label)}</text>`,
    `<text x="${num(textX)}" y="${num(r.y + 42)}" font-family="${FONT_MONO}" font-size="${valFontSize}"${valTrack} font-weight="500" fill="${fg}">${esc(item.display)}</text>`,
    `<text x="${num(r.x + r.w - 10)}" y="${num(r.y + 18)}" text-anchor="end" font-family="${FONT_MONO}" font-size="11" fill="${fg}">↗</text>`
  ].join('');

  return svgDoc({
    w: W,
    h: H,
    label: `${item.label}: ${item.display}`,
    fonts: ['mono'],
    defs,
    body
  });
}

// ============================================================================
// 8. 06 / CONTACT — RISING PLANETARY HORIZON FOOTER
//    Glacier Ice + Warm Crest + Electric Cobalt Bayer horizon arc over #070B1C dome
// ============================================================================
function renderFooter(theme, mobile) {
  const ink = palette(theme);
  const { W, pad } = frame(mobile);
  const H = mobile ? 360 : 312;
  const r = { x: 2, y: 2, w: W - (theme === 'light' ? 7 : 4), h: H - (theme === 'light' ? 7 : 4) };
  const innerX = r.x + pad;
  const innerW = r.w - pad * 2;

  const horizonUri = horizonDitherPlate(theme, mobile ? 168 : 300, mobile ? 152 : 124, { mobile });
  const pl = ditherPlate(ink, r, horizonUri, { id: 'ft-pl', radius: 2 });

  const topMast = [
    `<rect x="${num(innerX)}" y="${num(r.y + 19)}" width="7" height="7" fill="#E8B49A"/>`,
    `<text x="${num(innerX + 14)}" y="${num(r.y + 26)}" font-family="${FONT_MONO}" font-size="${mobile ? 8.5 : 10}" letter-spacing="0.1em" fill="#F7F6F2" filter="url(#tshadow)">${mobile ? 'OPEN INTERNSHIP · FDE · AI · SWE' : 'OPEN INTERNSHIP · FDE · AI ENGINEER · SWE · BACKEND'}</text>`,
    `<text x="${num(innerX + innerW)}" y="${num(r.y + 26)}" text-anchor="end" font-family="${FONT_MONO}" font-size="${mobile ? 8.5 : 10}" letter-spacing="0.1em" fill="rgba(247,246,242,0.85)" filter="url(#tshadow)">06 / CONTACT</text>`,
    `<line x1="${num(innerX)}" y1="${num(r.y + 38)}" x2="${num(innerX + innerW)}" y2="${num(r.y + 38)}" stroke="rgba(247,246,242,0.26)" stroke-width="1"/>`
  ].join('');

  const headY = mobile ? 96 : 98;
  const headSize = mobile ? 46 : 58;
  const heading = [
    `<text x="${num(innerX)}" y="${num(headY)}" font-family="${FONT_SERIF}" font-size="${num(headSize)}" font-weight="400" letter-spacing="-0.028em" fill="#F7F6F2" filter="url(#heroshadow)">Get in <tspan font-style="italic" fill="#FFE2C9">touch.</tspan></text>`,
    `<text x="${num(innerX)}" y="${num(headY + (mobile ? 26 : 28))}" font-family="${FONT_MONO}" font-size="${mobile ? 11.5 : 13.5}" fill="rgba(247,246,242,0.92)" filter="url(#tshadow)">raihan.s.a.meilano@gmail.com</text>`,
    actionBtn(ink, innerX, headY + (mobile ? 38 : 40), mobile ? 142 : 152, 34, 'SEND EMAIL →', { primary: true, fontSize: 10 }),
    actionBtn(ink, innerX + (mobile ? 152 : 164), headY + (mobile ? 38 : 40), mobile ? 144 : 162, 34, 'OPEN PORTFOLIO ↗', { primary: false, fontSize: 10 })
  ].join('');

  const rulerY = mobile ? 216 : 196;
  const ruler = swissRuler(ink, innerX, rulerY, innerW, {
    progress: 0.94,
    readout: '06 / 06 · CONTACT',
    ticks: mobile ? 36 : 60
  });

  const metaY = rulerY + 34;
  let metaMarkup = '';
  if (mobile) {
    const c2 = innerX + innerW / 2 + 8;
    metaMarkup = [
      `<text x="${num(innerX)}" y="${num(metaY)}" font-family="${FONT_MONO}" font-size="8.5" letter-spacing="0.12em" fill="rgba(247,246,242,0.62)">ROLE</text>`,
      `<text x="${num(innerX)}" y="${num(metaY + 16)}" font-family="${FONT_SANS}" font-size="11.5" fill="#F7F6F2">FDE · AI · Fullstack</text>`,
      `<text x="${num(c2)}" y="${num(metaY)}" font-family="${FONT_MONO}" font-size="8.5" letter-spacing="0.12em" fill="rgba(247,246,242,0.62)">STUDY</text>`,
      `<text x="${num(c2)}" y="${num(metaY + 16)}" font-family="${FONT_SANS}" font-size="11" fill="#F7F6F2">Informatics Student · UNPAM</text>`,
      `<text x="${num(innerX)}" y="${num(metaY + 46)}" font-family="${FONT_MONO}" font-size="8.5" letter-spacing="0.12em" fill="rgba(247,246,242,0.62)">GITHUB</text>`,
      `<text x="${num(innerX)}" y="${num(metaY + 62)}" font-family="${FONT_MONO}" font-size="11" fill="#F7F6F2">roxymayford ↗</text>`,
      `<text x="${num(c2)}" y="${num(metaY + 46)}" font-family="${FONT_MONO}" font-size="8.5" letter-spacing="0.12em" fill="rgba(247,246,242,0.62)">INSTAGRAM</text>`,
      `<text x="${num(c2)}" y="${num(metaY + 62)}" font-family="${FONT_MONO}" font-size="11" fill="#F7F6F2">@raihanmeilanoo ↗</text>`
    ].join('');
  } else {
    const colW = innerW / 4;
    const cols = [
      { k: 'ROLE', v: 'FDE · AI · Fullstack', mono: false },
      { k: 'STUDY', v: 'Informatics Student · UNPAM', mono: false, size: 12 },
      { k: 'GITHUB', v: 'roxymayford ↗', mono: true },
      { k: 'INSTAGRAM', v: '@raihanmeilanoo ↗', mono: true }
    ];
    metaMarkup = cols.map((c, idx) => {
      const cx0 = innerX + idx * colW;
      return [
        `<text x="${num(cx0)}" y="${num(metaY)}" font-family="${FONT_MONO}" font-size="9" letter-spacing="0.12em" fill="rgba(247,246,242,0.62)">${c.k}</text>`,
        `<text x="${num(cx0)}" y="${num(metaY + 18)}" font-family="${c.mono ? FONT_MONO : FONT_SANS}" font-size="${c.size || 12.5}" fill="#F7F6F2">${esc(c.v)}</text>`
      ].join('');
    }).join('');
  }

  const footLineY = r.y + r.h - 26;
  const bottomBar = [
    `<line x1="${num(innerX)}" y1="${num(footLineY - 12)}" x2="${num(innerX + innerW)}" y2="${num(footLineY - 12)}" stroke="rgba(247,246,242,0.18)" stroke-width="0.9"/>`,
    `<text x="${num(innerX)}" y="${num(footLineY + 6)}" font-family="${FONT_MONO}" font-size="${mobile ? 9 : 10}" fill="rgba(247,246,242,0.88)">${esc(profile.fullName)}</text>`,
    `<text x="${num(innerX + innerW)}" y="${num(footLineY + 6)}" text-anchor="end" font-family="${FONT_MONO}" font-size="${mobile ? 9 : 10}" letter-spacing="0.08em" fill="rgba(247,246,242,0.74)">TANGERANG, ID</text>`
  ].join('');

  return svgDoc({
    w: W,
    h: H,
    label: `Contact Raihan Shandi Adrida Meilano — raihan.s.a.meilano@gmail.com`,
    fonts: ['serif', 'geist', 'mono'],
    defs: pl.defs,
    body: pl.markup + topMast + heading + ruler + metaMarkup + bottomBar
  });
}

// ============================================================================
// README.md generator — Clean 10-card sequence, ZERO redundant header-* strips
// ============================================================================
function pictureBlock(basePath, name, alt, href = null) {
  const pic = [
    `<picture>`,
    `<source media="(prefers-color-scheme: dark) and (min-width: 1012px)" srcset="${basePath}/${name}-dark.svg" />`,
    `<source media="(prefers-color-scheme: light) and (min-width: 1012px)" srcset="${basePath}/${name}-light.svg" />`,
    `<source media="(prefers-color-scheme: dark)" srcset="${basePath}/${name}-dark-mobile.svg" />`,
    `<img src="${basePath}/${name}-light-mobile.svg" width="100%" alt="${esc(alt)}" />`,
    `</picture>`
  ].join('');
  return href ? `<a href="${href}">${pic}</a>` : pic;
}

function commBlock(item) {
  return `<a href="${item.href}"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/svg/comm-${item.key}-dark.svg" /><img src="assets/svg/comm-${item.key}-light.svg" width="188" alt="${esc(item.label)}: ${esc(item.display)}" /></picture></a>`;
}

function buildReadme() {
  return [
    '<!-- ════════════════════════════════════════════════════════════════════',
    '     PROFILE : roxymayford (Raihan Shandi Adrida Meilano)',
    '     THEME   : Electric Cobalt + Warm Dusk Sand 8x8 Bayer Dither (porto-new)',
    '     Drawn by scripts/render.mjs from scripts/data/profile.mjs & activity.json.',
    '     ════════════════════════════════════════════════════════════════════ -->',
    '',
    pictureBlock('assets/svg', 'hero', `${profile.name} — Forward Deployed Engineer & AI Engineer`, 'https://raihanmeilano.vercel.app'),
    '',
    pictureBlock(OUTPUT_RAW_BASE, 'record', `01 / Dossier: ${profile.fullName} — Forward Deployed Engineer & AI Engineer`, 'https://raihanmeilano.vercel.app'),
    '',
    pictureBlock(OUTPUT_RAW_BASE, 'stats', 'Field data: 5 Shipped Apps, 95.26% YOLO26n mAP50, live GitHub contributions, public repositories'),
    '',
    pictureBlock('assets/svg', 'architecture', '02 / Architecture: FDE & AI Systems Stack and Production Targets'),
    '',
    pictureBlock('assets/svg', 'ai-pipeline', '02B / AI Pipeline: Aerodynamic RAG, Embedding, System Prompt, Guardrails, and Volcanic Fine-Tuning Conduit'),
    '',
    pictureBlock('assets/svg', 'map3d', '03 / E2E Flow Map: Anonymized 3D Flutter + Maestro mobile app flow topology'),
    '',
    pictureBlock('assets/svg', 'streamgraph', '03B / E2E Stream: Maestro weekly E2E run history stream graph'),
    '',
    pictureBlock(OUTPUT_RAW_BASE, 'languages', '04 / Most Used Languages across owned and allowlisted repositories, noise-filtered', 'https://github.com/roxymayford'),
    '',
    pictureBlock(OUTPUT_RAW_BASE, 'heatmap', '05 / Activity: Bencho Neon thermal contribution heatmap over 8x8 Bayer stipple, refreshed nightly', 'https://github.com/roxymayford'),
    '',
    '<p align="center">',
    ...profile.comms.map(commBlock),
    '</p>',
    '',
    pictureBlock('assets/svg', 'footer', `06 / Contact — ${profile.fullName} — raihan.s.a.meilano@gmail.com`, 'mailto:raihan.s.a.meilano@gmail.com'),
    ''
  ].join('\n');
}

// ============================================================================
// Write all SVGs + README.md
// ============================================================================
function writeCard4(dir, name, renderFn) {
  let count = 0;
  for (const theme of ['dark', 'light']) {
    writeFileSync(join(dir, `${name}-${theme}.svg`), renderFn(theme, false), 'utf8');
    writeFileSync(join(dir, `${name}-${theme}-mobile.svg`), renderFn(theme, true), 'utf8');
    count += 2;
  }
  return count;
}

function main() {
  mkdirSync(STATIC_DIR, { recursive: true });
  mkdirSync(LIVE_DIR, { recursive: true });

  let staticCount = 0;
  let liveCount = 0;

  staticCount += writeCard4(STATIC_DIR, 'hero', renderHero);
  staticCount += writeCard4(STATIC_DIR, 'architecture', renderArchitecture);
  staticCount += writeCard4(STATIC_DIR, 'ai-pipeline', renderAiPipeline);
  staticCount += writeCard4(STATIC_DIR, 'map3d', (t, m) => renderMap3d(t, m, GRAPH_DATA));
  staticCount += writeCard4(STATIC_DIR, 'streamgraph', (t, m) => renderStreamgraph(t, m, HISTORY_DATA));
  staticCount += writeCard4(STATIC_DIR, 'footer', renderFooter);

  for (const item of profile.comms) {
    for (const theme of ['dark', 'light']) {
      writeFileSync(join(STATIC_DIR, `comm-${item.key}-${theme}.svg`), renderCommCard(theme, item), 'utf8');
      staticCount += 1;
    }
  }

  liveCount += writeCard4(LIVE_DIR, 'record', renderRecord);
  liveCount += writeCard4(LIVE_DIR, 'stats', renderStats);
  liveCount += writeCard4(LIVE_DIR, 'languages', renderLanguages);
  liveCount += writeCard4(LIVE_DIR, 'heatmap', renderHeatmap);

  writeFileSync(join(ROOT, 'README.md'), buildReadme(), 'utf8');

  console.log(`Rendered ${staticCount} static SVGs -> assets/svg/`);
  console.log(`Rendered ${liveCount} live SVGs   -> live/`);
  console.log('Updated README.md');
}

main();
