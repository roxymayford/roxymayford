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
  heroPortraitBayerPlate,
  horizonDitherPlate,
  portraitDitherPlate
} from './lib/bayer.mjs';
import { renderThermalHeatmapRgba } from './lib/heatmap.mjs';
import {
  FONT_MONO,
  FONT_SANS,
  FONT_SERIF,
  actionBtn,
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
  truncate,
  typewriterMask
} from './lib/kit.mjs';
import { profile } from './data/profile.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const STATIC_DIR = join(ROOT, 'assets', 'svg');
const LIVE_DIR = join(ROOT, 'live');
const OUTPUT_RAW_BASE = 'https://raw.githubusercontent.com/roxymayford/roxymayford/output';

const ICONS = JSON.parse(readFileSync(join(__dirname, 'data', 'icons.json'), 'utf8'));
const PORTRAIT_LUMA = JSON.parse(readFileSync(join(__dirname, 'data', 'portrait-luma.json'), 'utf8'));
const HERO_LUMA = JSON.parse(readFileSync(join(__dirname, 'data', 'hero-luma.json'), 'utf8'));
const ACTIVITY = JSON.parse(readFileSync(join(__dirname, 'data', 'activity.json'), 'utf8'));

function isoDateOnly(iso) {
  const s = String(iso || '').trim();
  return s.length >= 10 ? s.slice(0, 10) : '2026-12-26';
}

function fmtInt(n) {
  const v = Number(n);
  return Number.isFinite(v) ? v.toLocaleString('en-US') : '0';
}

// ============================================================================
// 1. HERO CARD — Exact match to Screenshot 1 (1e78.jpg)
//    Pure 2-color Electric Cobalt (#1332D6) + Warm Dusk Sand (#AE9F86) 1-bit Bayer
//    portrait + Jakarta skyline, monumental Instrument Serif "Raihan / Meilano"
// ============================================================================
function renderHero(theme, mobile) {
  const ink = palette(theme);
  const { W, pad } = frame(mobile);
  const H = mobile ? 430 : 386;
  const r = { x: 2, y: 2, w: W - (theme === 'light' ? 7 : 4), h: H - (theme === 'light' ? 7 : 4) };

  const heroImg = heroPortraitBayerPlate(mobile ? HERO_LUMA.mobile : HERO_LUMA.desktop);
  const pl = ditherPlate(ink, r, heroImg, { id: 'hero-pl', radius: 2 });
  const sc = scanBeam(ink, r, { dur: '9s', begin: '0.5s', id: 'hero-sc' });

  const cx = r.x + r.w / 2;

  // Top-right minimal glass pill matching HeroSection.tsx (ID/EN pill style)
  const pillW = mobile ? 148 : 210;
  const pillH = 26;
  const pillX = r.x + r.w - pad - pillW;
  const pillY = r.y + (mobile ? 14 : 18);
  const topPill = [
    `<rect x="${num(pillX)}" y="${num(pillY)}" width="${num(pillW)}" height="${num(pillH)}" rx="13" fill="rgba(7,8,15,0.28)" stroke="rgba(247,246,242,0.40)" stroke-width="1"/>`,
    `<rect x="${num(pillX + 4)}" y="${num(pillY + 4)}" width="${num(mobile ? 56 : 74)}" height="18" rx="9" fill="#F7F6F2"/>`,
    `<text x="${num(pillX + 4 + (mobile ? 28 : 37))}" y="${num(pillY + 16.5)}" text-anchor="middle" font-family="${FONT_MONO}" font-size="9" font-weight="600" letter-spacing="0.08em" fill="#07080F">FDE · AI</text>`,
    `<circle cx="${num(pillX + (mobile ? 70 : 88))}" cy="${num(pillY + 13)}" r="2.8" fill="#5AB9FC" class="anim-pulse"/>`,
    `<text x="${num(pillX + (mobile ? 78 : 96))}" y="${num(pillY + 16.5)}" font-family="${FONT_MONO}" font-size="8.5" letter-spacing="0.06em" fill="#F7F6F2">${mobile ? 'OPEN INTERN' : 'OPEN TO INTERNSHIP'}</text>`
  ].join('');

  // Top-left subtle portfolio tag
  const topLeft = `<text x="${num(r.x + pad)}" y="${num(pillY + 16.5)}" font-family="${FONT_MONO}" font-size="9.5" letter-spacing="0.14em" fill="#F7F6F2" filter="url(#tshadow)">2026 · ROXYMAYFORD</text>`;

  // Monumental Instrument Serif identity: "Raihan" (Regular 400) + "Meilano" (Italic 400)
  const titleSize = mobile ? 60 : 82;
  const titleShift = mobile ? 14 : 24;
  const y1 = mobile ? 268 : 206;
  const y2 = mobile ? 318 : 272;
  const heroTitle = [
    `<g filter="url(#heroshadow)">`,
    `<text x="${num(cx - titleShift)}" y="${num(y1)}" text-anchor="middle" font-family="${FONT_SERIF}" font-size="${num(titleSize)}" font-weight="400" letter-spacing="-0.03em" fill="#F7F6F2">Raihan</text>`,
    `<text x="${num(cx + titleShift)}" y="${num(y2)}" text-anchor="middle" font-family="${FONT_SERIF}" font-size="${num(titleSize)}" font-weight="400" font-style="italic" letter-spacing="-0.03em" fill="#F7F6F2">Meilano</text>`,
    `</g>`
  ].join('');

  // Tracked mono role line directly below monumental serif title
  const roleY = mobile ? 344 : 302;
  const roleLine = `<text x="${num(cx)}" y="${num(roleY)}" text-anchor="middle" font-family="${FONT_MONO}" font-size="${mobile ? 9 : 11}" letter-spacing="${mobile ? '0.16em' : '0.26em'}" fill="#F7F6F2" opacity="0.94" filter="url(#tshadow)">FORWARD DEPLOYED ENGINEER · AI ENGINEER</text>`;

  // Bottom translucent hairline Dispatch typewriter strip (Safari/Camo-safe <mask>)
  const barH = mobile ? 52 : 46;
  const barY = r.y + r.h - barH;
  const dispX = r.x + pad + 18;
  const dispMaxW = r.w - pad * 2 - 28;
  const dispatchLines = mobile
    ? [
        'FDE & AI Engineer — models to production.',
        'Yggdrasil SSH, Tomasick 95.26%, COSTKU.',
        'Open to FDE, AI, SWE & Backend roles.'
      ]
    : [
        'Forward Deployed & AI Engineer enthusiast — taking models out of notebooks into production.',
        'Shipping Yggdrasil SSH, Tomasick 95.26% mAP50 Edge CV, COSTKU NLP & Avalanche Fuji dApps.',
        'Open to FDE, AI Engineering, Software Engineering & Backend internships — reach out below.'
      ];
  const tw = typewriterMask(dispatchLines, {
    x: dispX,
    y: barY + (mobile ? 33 : 28),
    maxW: dispMaxW,
    fontSize: mobile ? 9.5 : 10.5,
    ink,
    id: 'hero-tw',
    cycleSec: 15
  });

  const dispatchBar = [
    `<rect x="${num(r.x + 1)}" y="${num(barY)}" width="${num(r.w - 2)}" height="${num(barH - 1)}" fill="rgba(7,11,28,0.62)"/>`,
    `<line x1="${num(r.x)}" y1="${num(barY)}" x2="${num(r.x + r.w)}" y2="${num(barY)}" stroke="rgba(247,246,242,0.24)" stroke-width="1"/>`,
    `<rect x="${num(r.x + pad)}" y="${num(barY + (mobile ? 25 : 20))}" width="6" height="6" fill="#E8B49A" class="anim-pulse"/>`,
    tw.markup,
    `<rect x="${num(r.x + r.w - pad - 6)}" y="${num(barY + (mobile ? 22 : 17))}" width="5" height="12" fill="#5AB9FC" class="anim-cursor"/>`
  ].join('');

  return svgDoc({
    w: W,
    h: H,
    label: `${profile.name} — Forward Deployed Engineer & AI Engineer`,
    fonts: ['serif', 'mono'],
    defs: pl.defs + sc.defs + tw.defs,
    body: pl.markup + sc.markup + topLeft + topPill + heroTitle + roleLine + dispatchBar
  });
}

// ============================================================================
// 2. DOSSIER / ABOUT CARD (LIVE) — Exact match to Screenshot 2 (cc14.jpg)
//    Full-bleed ABOUT_MOOD (#081358 + #584640) FBM Bayer + Swiss Ruler + colored words
// ============================================================================
function renderRecord(theme, mobile) {
  const ink = palette(theme);
  const { W, pad } = frame(mobile);
  const H = mobile ? 430 : 320;
  const r = { x: 2, y: 2, w: W - (theme === 'light' ? 7 : 4), h: H - (theme === 'light' ? 7 : 4) };

  const bg = fbmBayerPlate('about', mobile ? 140 : 260, mobile ? 150 : 108, {
    seed: theme === 'light' ? 1.55 : 1.2
  });
  const pl = ditherPlate(ink, r, bg, { id: 'rec-pl', radius: 2 });
  const sc = scanBeam(ink, r, { dur: '10s', begin: '1.2s', id: 'rec-sc' });

  const portraitUri = portraitDitherPlate(theme, PORTRAIT_LUMA);
  const lc = ACTIVITY.latestCommit || {};
  const commitRepo = lc.repo || 'roxymayford';
  const commitSha = lc.sha || 'HEAD';
  const commitMsg = truncate(lc.message || 'Active development on main', mobile ? 40 : 58);
  const commitDate = isoDateOnly(lc.date || ACTIVITY.fetched);

  const innerX = r.x + pad;
  const innerW = r.w - pad * 2;

  // Top bar + Swiss Ruler (exact match to AboutSection.tsx)
  const topBar = [
    `<text x="${num(innerX)}" y="${num(r.y + 26)}" font-family="${FONT_MONO}" font-size="${mobile ? 9.5 : 10.5}" letter-spacing="0.14em" fill="#F7F6F2" filter="url(#tshadow)">01 / DOSSIER</text>`,
    `<text x="${num(r.x + r.w - pad)}" y="${num(r.y + 26)}" text-anchor="end" font-family="${FONT_MONO}" font-size="${mobile ? 9 : 10.5}" letter-spacing="0.06em" fill="rgba(247,246,242,0.85)" filter="url(#tshadow)">${mobile ? 'Raihan Meilano' : profile.fullName}</text>`,
    swissRuler(ink, innerX, r.y + 56, innerW, {
      progress: 0.22,
      readout: '01 / 06 · DOSSIER',
      ticks: mobile ? 32 : 56
    })
  ].join('');

  let content = '';
  if (mobile) {
    // Portrait top-right, statement top-left
    const pW = 92;
    const pH = 104;
    const pX = r.x + r.w - pad - pW;
    const pY = r.y + 84;
    const portrait = [
      `<rect x="${num(pX)}" y="${num(pY)}" width="${num(pW)}" height="${num(pH)}" rx="2" fill="#081134" stroke="rgba(247,246,242,0.34)" stroke-width="1"/>`,
      `<image href="${portraitUri}" x="${num(pX + 1)}" y="${num(pY + 1)}" width="${num(pW - 2)}" height="${num(pH - 2)}" preserveAspectRatio="xMidYMid slice"/>`
    ].join('');

    const stmt = [
      `<g filter="url(#tshadow)" font-family="${FONT_SANS}" font-size="18" font-weight="400" letter-spacing="-0.03em">`,
      `<text x="${num(innerX)}" y="${num(pY + 18)}" fill="#FFFFFF">Between <tspan fill="#C7E8FF">datasets</tspan></text>`,
      `<text x="${num(innerX)}" y="${num(pY + 40)}" fill="#FFFFFF">and <tspan fill="#C7E8FF">notebooks.</tspan></text>`,
      `<text x="${num(innerX)}" y="${num(pY + 62)}" fill="#FFFFFF">Messy data becomes</text>`,
      `<text x="${num(innerX)}" y="${num(pY + 84)}" fill="#FFFFFF">a <tspan fill="#C7E8FF">pattern,</tspan> then <tspan fill="#FFE5CE">ships.</tspan></text>`,
      `</g>`
    ].join('');

    const bioY = pY + pH + 22;
    const bio = [
      `<g filter="url(#tshadow)" font-family="${FONT_SANS}" font-size="11.5" fill="rgba(247,246,242,0.92)">`,
      `<text x="${num(innerX)}" y="${num(bioY)}">Informatics student at <tspan fill="#C7E8FF">UNPAM</tspan>. <tspan fill="#FFE5CE">Forward Deployed</tspan></text>`,
      `<text x="${num(innerX)}" y="${num(bioY + 17)}">&amp; <tspan fill="#FFE5CE">AI Engineer</tspan> shipping <tspan fill="#C7E8FF">Edge CV</tspan>, <tspan fill="#C7E8FF">Local LLMs</tspan>,</text>`,
      `<text x="${num(innerX)}" y="${num(bioY + 34)}"><tspan fill="#C7E8FF">Next.js</tspan>, <tspan fill="#C7E8FF">Flutter</tspan>, and <tspan fill="#C7E8FF">Rust</tspan> systems.</text>`,
      `</g>`
    ].join('');

    const rowY = bioY + 52;
    const rows = [
      `<line x1="${num(innerX)}" y1="${num(rowY)}" x2="${num(innerX + innerW)}" y2="${num(rowY)}" stroke="rgba(247,246,242,0.24)" stroke-width="1"/>`,
      `<text x="${num(innerX)}" y="${num(rowY + 18)}" font-family="${FONT_MONO}" font-size="9" letter-spacing="0.1em" fill="rgba(247,246,242,0.78)" filter="url(#tshadow)">LATEST COMMIT</text>`,
      `<text x="${num(r.x + r.w - pad)}" y="${num(rowY + 18)}" text-anchor="end" font-family="${FONT_MONO}" font-size="9" fill="#C7E8FF" filter="url(#tshadow)">${esc(commitSha)} · ${esc(commitDate)}</text>`,
      `<text x="${num(innerX)}" y="${num(rowY + 34)}" font-family="${FONT_MONO}" font-size="9.5" font-weight="600" fill="#FFFFFF" filter="url(#tshadow)">${esc(truncate(commitRepo, 30))}</text>`,
      `<text x="${num(innerX)}" y="${num(rowY + 49)}" font-family="${FONT_MONO}" font-size="9" fill="rgba(247,246,242,0.82)" filter="url(#tshadow)">${esc(commitMsg)}</text>`,
      `<line x1="${num(innerX)}" y1="${num(rowY + 60)}" x2="${num(innerX + innerW)}" y2="${num(rowY + 60)}" stroke="rgba(247,246,242,0.24)" stroke-width="1"/>`,
      `<text x="${num(innerX)}" y="${num(rowY + 78)}" font-family="${FONT_MONO}" font-size="9" letter-spacing="0.1em" fill="rgba(247,246,242,0.78)" filter="url(#tshadow)">STATUS</text>`,
      `<text x="${num(r.x + r.w - pad)}" y="${num(rowY + 78)}" text-anchor="end" font-family="${FONT_MONO}" font-size="9.5" fill="#FFE5CE" filter="url(#tshadow)">Open to FDE &amp; AI Internships</text>`
    ].join('');

    content = portrait + stmt + bio + rows;
  } else {
    const pW = 164;
    const pH = 186;
    const pX = r.x + r.w - pad - pW;
    const pY = r.y + 84;
    const leftW = pX - innerX - 28;

    const portrait = [
      `<rect x="${num(pX)}" y="${num(pY)}" width="${num(pW)}" height="${num(pH)}" rx="2" fill="#081134" stroke="rgba(247,246,242,0.34)" stroke-width="1"/>`,
      `<image href="${portraitUri}" x="${num(pX + 1)}" y="${num(pY + 1)}" width="${num(pW - 2)}" height="${num(pH - 2)}" preserveAspectRatio="xMidYMid slice" style="image-rendering:pixelated"/>`,
      `<rect x="${num(pX + 1)}" y="${num(pY + pH - 22)}" width="${num(pW - 2)}" height="21" fill="rgba(7,11,28,0.82)"/>`,
      `<text x="${num(pX + pW / 2)}" y="${num(pY + pH - 8)}" text-anchor="middle" font-family="${FONT_MONO}" font-size="8.5" letter-spacing="0.12em" fill="#F7F6F2">FIG. 01 · RAIHAN</text>`
    ].join('');

    const stmt = [
      `<g filter="url(#tshadow)" font-family="${FONT_SANS}" font-size="23" font-weight="400" letter-spacing="-0.03em">`,
      `<text x="${num(innerX)}" y="${num(pY + 20)}" fill="#FFFFFF">Between <tspan fill="#C7E8FF">datasets</tspan> and <tspan fill="#C7E8FF">notebooks.</tspan></text>`,
      `<text x="${num(innerX)}" y="${num(pY + 48)}" fill="#FFFFFF">Messy data becomes a <tspan fill="#C7E8FF">pattern,</tspan> then <tspan fill="#FFE5CE">ships.</tspan></text>`,
      `</g>`
    ].join('');

    const bio = [
      `<g filter="url(#tshadow)" font-family="${FONT_SANS}" font-size="12.5" fill="rgba(247,246,242,0.92)">`,
      `<text x="${num(innerX)}" y="${num(pY + 78)}">Informatics Engineering student at <tspan fill="#C7E8FF">Universitas Pamulang</tspan>. <tspan fill="#FFE5CE">Forward Deployed</tspan> &amp;</text>`,
      `<text x="${num(innerX)}" y="${num(pY + 97)}"><tspan fill="#FFE5CE">AI Engineer</tspan> enthusiast shipping <tspan fill="#C7E8FF">tabular ML</tspan>, <tspan fill="#C7E8FF">edge CV</tspan>, <tspan fill="#C7E8FF">local LLMs</tspan>, &amp; fullstack apps.</text>`,
      `</g>`
    ].join('');

    // Open Swiss hairline spec rows matching AboutSection.tsx
    const rowY = pY + 114;
    const rows = [
      `<line x1="${num(innerX)}" y1="${num(rowY)}" x2="${num(innerX + leftW)}" y2="${num(rowY)}" stroke="rgba(247,246,242,0.24)" stroke-width="1"/>`,
      `<text x="${num(innerX)}" y="${num(rowY + 19)}" font-family="${FONT_MONO}" font-size="9.5" letter-spacing="0.1em" fill="rgba(247,246,242,0.78)" filter="url(#tshadow)">LATEST COMMIT</text>`,
      `<text x="${num(innerX + leftW)}" y="${num(rowY + 19)}" text-anchor="end" font-family="${FONT_MONO}" font-size="9.5" fill="#C7E8FF" filter="url(#tshadow)">${esc(commitRepo)} · ${esc(commitSha)} · ${esc(commitDate)}</text>`,
      `<text x="${num(innerX)}" y="${num(rowY + 36)}" font-family="${FONT_MONO}" font-size="10" fill="rgba(247,246,242,0.88)" filter="url(#tshadow)">${esc(commitMsg)}</text>`,
      `<line x1="${num(innerX)}" y1="${num(rowY + 48)}" x2="${num(innerX + leftW)}" y2="${num(rowY + 48)}" stroke="rgba(247,246,242,0.24)" stroke-width="1"/>`,
      `<text x="${num(innerX)}" y="${num(rowY + 67)}" font-family="${FONT_MONO}" font-size="9.5" letter-spacing="0.1em" fill="rgba(247,246,242,0.78)" filter="url(#tshadow)">INTERNSHIP STATUS</text>`,
      `<text x="${num(innerX + leftW)}" y="${num(rowY + 67)}" text-anchor="end" font-family="${FONT_MONO}" font-size="10" fill="#FFE5CE" filter="url(#tshadow)">Open to FDE · AI Engineer · SWE · Backend</text>`,
      `<line x1="${num(innerX)}" y1="${num(rowY + 78)}" x2="${num(innerX + leftW)}" y2="${num(rowY + 78)}" stroke="rgba(247,246,242,0.24)" stroke-width="1"/>`
    ].join('');

    content = portrait + stmt + bio + rows;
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
// 3. FIELD DATA MINI-POSTERS (LIVE) — Echoing porto-new Project Posters (540e.jpg)
//    4 sharp 2px Bayer posters: Ember Vermilion, Archival Bone, Royal Cobalt, Glacier Sky
// ============================================================================
function renderStats(theme, mobile) {
  const ink = palette(theme);
  const { W } = frame(mobile);
  const cols = mobile ? 2 : 4;
  const rows = mobile ? 2 : 1;
  const gap = mobile ? 10 : 12;
  const tileH = mobile ? 114 : 118;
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
      barInk: '#F7F6F2',
      barAccent: '#EB6438'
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
      barInk: '#EDE6D7',
      barAccent: '#5AB9FC'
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
      barInk: '#F7F6F2',
      barAccent: '#E8B49A'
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
      barInk: '#DCEBFF',
      barAccent: '#9AC5F0'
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

    // Top band + solid inner reading plate + bottom dark spec strip (exact Yggdrasil poster anatomy from 540e.jpg!)
    const topBandH = 22;
    const botBandH = 22;
    const midBoxX = tx + 10;
    const midBoxY = ty + topBandH + 7;
    const midBoxW = tileW - 20;
    const midBoxH = tileH - topBandH - botBandH - 14;

    bodies.push(
      pl.markup,
      `<rect x="${num(tx + 1)}" y="${num(ty + 1)}" width="${num(tileW - 2)}" height="${num(topBandH)}" fill="${it.bgFill}"/>`,
      `<text x="${num(tx + 10)}" y="${num(ty + 15)}" font-family="${FONT_MONO}" font-size="8.5" font-weight="600" letter-spacing="0.1em" fill="${it.inkCol}">${it.idx}</text>`,
      `<text x="${num(tx + tileW - 10)}" y="${num(ty + 15)}" text-anchor="end" font-family="${FONT_MONO}" font-size="8" letter-spacing="0.1em" fill="${it.mutedCol}">${it.tag}</text>`,
      `<rect x="${num(midBoxX)}" y="${num(midBoxY)}" width="${num(midBoxW)}" height="${num(midBoxH)}" rx="1.5" fill="${it.bgFill}"/>`,
      `<text x="${num(midBoxX + midBoxW / 2)}" y="${num(midBoxY + 30)}" text-anchor="middle" font-family="${FONT_SANS}" font-size="${mobile ? 24 : 26}" font-weight="700" letter-spacing="-0.03em" fill="${it.inkCol}">${esc(it.value)}</text>`,
      `<text x="${num(midBoxX + midBoxW / 2)}" y="${num(midBoxY + 46)}" text-anchor="middle" font-family="${FONT_MONO}" font-size="8.5" font-weight="600" letter-spacing="0.1em" fill="${it.mutedCol}">${esc(it.unit)}</text>`,
      `<rect x="${num(tx + 1)}" y="${num(ty + tileH - botBandH - 1)}" width="${num(tileW - 2)}" height="${num(botBandH)}" fill="${it.barBg}"/>`,
      `<text x="${num(tx + 10)}" y="${num(ty + tileH - 8)}" font-family="${FONT_MONO}" font-size="7.5" letter-spacing="0.06em" fill="${it.barInk}">${esc(truncate(it.caption, mobile ? 23 : 24))}</text>`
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
// 4. SECTION HEADERS — Slim porto-new Swiss editorial mastheads (exact 803d.jpg style)
// ============================================================================
function renderSectionHeader(theme, mobile, { numLabel, title, rightLabel, mood = 'stack', seed = 1.0 }) {
  const ink = palette(theme);
  const { W, pad } = frame(mobile);
  const H = mobile ? 42 : 44;
  const r = { x: 2, y: 2, w: W - (theme === 'light' ? 7 : 4), h: H - (theme === 'light' ? 7 : 4) };

  const bg = fbmBayerPlate(mood, mobile ? 120 : 220, 18, { seed });
  const pl = ditherPlate(ink, r, bg, { id: `hd-${numLabel}`, radius: 2 });

  const innerX = r.x + pad;
  const cy = r.y + r.h / 2 + 4;

  const body = [
    pl.markup,
    `<rect x="${num(innerX)}" y="${num(r.y + r.h / 2 - 3.5)}" width="7" height="7" fill="#E8B49A"/>`,
    `<text x="${num(innerX + 15)}" y="${num(cy)}" font-family="${FONT_MONO}" font-size="${mobile ? 10.5 : 11.5}" font-weight="500" letter-spacing="0.14em" fill="#F7F6F2" filter="url(#tshadow)">${esc(numLabel)} / ${esc(title.toUpperCase())}</text>`,
    `<text x="${num(r.x + r.w - pad)}" y="${num(cy)}" text-anchor="end" font-family="${FONT_MONO}" font-size="${mobile ? 9 : 10}" letter-spacing="0.12em" fill="#C7E8FF" filter="url(#tshadow)">${esc(rightLabel.toUpperCase())}</text>`
  ].join('');

  return svgDoc({
    w: W,
    h: H,
    label: `${numLabel} / ${title}`,
    fonts: ['mono'],
    defs: pl.defs,
    body
  });
}

// ============================================================================
// 5. LOADOUT CARD — Full-bleed STACK_MOOD Cobalt FBM Bayer + Swiss Ruler + SMIL selector
// ============================================================================
function renderLoadout(theme, mobile) {
  const ink = palette(theme);
  const { W, pad } = frame(mobile);
  const cols = mobile ? 5 : 6;
  const innerW = W - (theme === 'light' ? 7 : 4) - pad * 2;
  const gapX = mobile ? 7 : 10;
  const gapY = mobile ? 8 : 10;
  const tileW = (innerW - gapX * (cols - 1)) / cols;
  const tileH = mobile ? 56 : 58;

  const innerX = 2 + pad;
  const cats = profile.loadout.categories;

  // Measure vertical layout
  let curY = 2 + 54; // after Swiss Ruler
  const catLayouts = [];
  const allTiles = [];

  for (const cat of cats) {
    const labelY = curY + 14;
    const gridTop = labelY + 10;
    const rowsCount = Math.ceil(cat.items.length / cols);
    const itemsPos = [];
    for (let i = 0; i < cat.items.length; i++) {
      const c = i % cols;
      const rr = Math.floor(i / cols);
      const tx = innerX + c * (tileW + gapX);
      const ty = gridTop + rr * (tileH + gapY);
      const pos = { item: cat.items[i], x: tx, y: ty, w: tileW, h: tileH };
      itemsPos.push(pos);
      allTiles.push(pos);
    }
    catLayouts.push({ title: cat.title, labelY, gridTop, itemsPos });
    curY = gridTop + rowsCount * tileH + (rowsCount - 1) * gapY + (mobile ? 14 : 16);
  }

  const specTop = curY + 4;
  const specH = mobile ? 56 : 36;
  const H = Math.ceil(specTop + specH + 18 + (theme === 'light' ? 5 : 2));
  const r = { x: 2, y: 2, w: W - (theme === 'light' ? 7 : 4), h: H - (theme === 'light' ? 7 : 4) };

  const bg = fbmBayerPlate('stack', mobile ? 140 : 250, mobile ? 200 : 165, {
    seed: theme === 'light' ? 2.45 : 2.1
  });
  const pl = ditherPlate(ink, r, bg, { id: 'ld-pl', radius: 2 });

  const ruler = swissRuler(ink, innerX, r.y + 34, innerW, {
    progress: 0.44,
    readout: '02 / 06 · 30+ TOOLS',
    ticks: mobile ? 32 : 56
  });

  const parts = [pl.markup, ruler];

  for (let ci = 0; ci < catLayouts.length; ci++) {
    const cl = catLayouts[ci];
    const idxStr = String(ci + 1).padStart(2, '0');
    parts.push(
      `<line x1="${num(innerX)}" y1="${num(cl.labelY - 12)}" x2="${num(innerX + innerW)}" y2="${num(cl.labelY - 12)}" stroke="rgba(247,246,242,0.22)" stroke-width="0.9"/>`,
      `<text x="${num(innerX)}" y="${num(cl.labelY)}" font-family="${FONT_MONO}" font-size="${mobile ? 8.5 : 9.5}" font-weight="600" letter-spacing="0.14em" fill="#C7E8FF" filter="url(#tshadow)">${esc(cl.title)}</text>`,
      `<text x="${num(innerX + innerW)}" y="${num(cl.labelY)}" text-anchor="end" font-family="${FONT_MONO}" font-size="8.5" fill="rgba(247,246,242,0.68)" filter="url(#tshadow)">${idxStr}</text>`
    );

    for (const pos of cl.itemsPos) {
      const iconObj = ICONS[pos.item.icon];
      const iconSize = mobile ? 20 : 22;
      const ix = pos.x + (pos.w - iconSize) / 2;
      const iy = pos.y + (mobile ? 9 : 10);
      parts.push(
        `<rect x="${num(pos.x)}" y="${num(pos.y)}" width="${num(pos.w)}" height="${num(pos.h)}" rx="2" fill="rgba(7,11,28,0.36)" stroke="rgba(247,246,242,0.22)" stroke-width="0.9"/>`,
        renderIcon(iconObj, ix, iy, iconSize, '#F7F6F2'),
        `<text x="${num(pos.x + pos.w / 2)}" y="${num(pos.y + pos.h - 9)}" text-anchor="middle" font-family="${FONT_MONO}" font-size="${mobile ? 7.2 : 8.2}" fill="rgba(247,246,242,0.92)" filter="url(#tshadow)">${esc(pos.item.label)}</text>`
      );
    }
  }

  // SMIL traveling selection highlight frame cycling across tiles
  const nT = allTiles.length;
  if (nT > 0) {
    const xs = allTiles.map((t) => num(t.x - 1)).join(';');
    const ys = allTiles.map((t) => num(t.y - 1)).join(';');
    const dur = `${(nT * 0.85).toFixed(1)}s`;
    parts.push(
      `<rect x="${num(allTiles[0].x - 1)}" y="${num(allTiles[0].y - 1)}" width="${num(tileW + 2)}" height="${num(tileH + 2)}" rx="2" fill="none" stroke="#F7F6F2" stroke-width="2" class="anim-scan">` +
      `<animate attributeName="x" values="${xs}" dur="${dur}" calcMode="discrete" repeatCount="indefinite"/>` +
      `<animate attributeName="y" values="${ys}" dur="${dur}" calcMode="discrete" repeatCount="indefinite"/>` +
      `</rect>`
    );
  }

  // Specialties bar (sharp 2px pills)
  const specs = profile.loadout.specialties;
  parts.push(
    `<line x1="${num(innerX)}" y1="${num(specTop - 6)}" x2="${num(innerX + innerW)}" y2="${num(specTop - 6)}" stroke="rgba(247,246,242,0.22)" stroke-width="0.9"/>`
  );
  if (mobile) {
    const pw = (innerW - 8) / 2;
    for (let i = 0; i < specs.length; i++) {
      const px = innerX + (i % 2) * (pw + 8);
      const py = specTop + 4 + Math.floor(i / 2) * 26;
      parts.push(
        `<rect x="${num(px)}" y="${num(py)}" width="${num(pw)}" height="21" rx="2" fill="rgba(7,11,28,0.72)" stroke="rgba(90,185,252,0.45)" stroke-width="0.9"/>`,
        `<text x="${num(px + pw / 2)}" y="${num(py + 13.5)}" text-anchor="middle" font-family="${FONT_MONO}" font-size="7.5" font-weight="500" letter-spacing="0.06em" fill="#F7F6F2">${esc(specs[i])}</text>`
      );
    }
  } else {
    const pw = (innerW - 24) / specs.length;
    for (let i = 0; i < specs.length; i++) {
      const px = innerX + i * (pw + 8);
      const py = specTop + 4;
      parts.push(
        `<rect x="${num(px)}" y="${num(py)}" width="${num(pw)}" height="24" rx="2" fill="rgba(7,11,28,0.72)" stroke="rgba(90,185,252,0.45)" stroke-width="0.9"/>`,
        `<text x="${num(px + pw / 2)}" y="${num(py + 15.5)}" text-anchor="middle" font-family="${FONT_MONO}" font-size="8.5" font-weight="500" letter-spacing="0.08em" fill="#F7F6F2">${esc(specs[i])}</text>`
      );
    }
  }

  return svgDoc({
    w: W,
    h: H,
    label: `Tech Stack Loadout: 30 tools across 4 categories`,
    fonts: ['mono'],
    defs: pl.defs,
    body: parts.join('')
  });
}

// ============================================================================
// 6. MOST USED LANGUAGES CARD (LIVE) — Full-bleed LANGUAGES FBM Bayer + Swiss Ruler
// ============================================================================
function renderLanguages(theme, mobile) {
  const ink = palette(theme);
  const { W, pad } = frame(mobile);
  const items = Array.isArray(ACTIVITY.languages?.items) ? ACTIVITY.languages.items : [];
  const analyzed = ACTIVITY.languages?.analyzedRepos || 0;
  const fetchedDate = isoDateOnly(ACTIVITY.fetched);
  const topLang = items[0];

  const rowsCount = mobile ? Math.max(1, items.length) : Math.max(1, Math.ceil(items.length / 2));
  const rowH = mobile ? 34 : 38;
  const H = (mobile ? 148 : 146) + rowsCount * rowH + 34;
  const r = { x: 2, y: 2, w: W - (theme === 'light' ? 7 : 4), h: H - (theme === 'light' ? 7 : 4) };
  const innerX = r.x + pad;
  const innerW = r.w - pad * 2;

  const bg = fbmBayerPlate('languages', mobile ? 140 : 260, mobile ? 120 : 96, {
    seed: theme === 'light' ? 3.65 : 3.3
  });
  const pl = ditherPlate(ink, r, bg, { id: 'lg-pl', radius: 2 });
  const sc = scanBeam(ink, r, { dur: '9.5s', begin: '2.4s', id: 'lg-sc' });

  const ruler = swissRuler(ink, innerX, r.y + 34, innerW, {
    progress: 0.64,
    readout: '03 / 06 · LANGUAGES',
    ticks: mobile ? 32 : 56
  });

  // Dominant language headline + snapshot metadata
  const headY = r.y + 72;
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

  const footY = r.y + r.h - 14;
  const footer = `<text x="${num(innerX)}" y="${num(footY)}" font-family="${FONT_MONO}" font-size="${mobile ? 7.5 : 8.5}" letter-spacing="0.08em" fill="rgba(247,246,242,0.74)" filter="url(#tshadow)">${mobile ? 'PUBLIC + COSTKU · PORTO-NEW · LAZEGO' : 'PUBLIC + COSTKU · PORTO-NEW · LAZEGO · VENDORED &amp; NOTEBOOK NOISE FILTERED'}</text>`;

  return svgDoc({
    w: W,
    h: H,
    label: `Most Used Languages: ${items.map((i) => `${i.name} ${i.pct}%`).join(', ')}`,
    fonts: ['geist', 'mono'],
    defs: pl.defs + sc.defs,
    body: pl.markup + sc.markup + ruler + head + specBar + rowsMarkup.join('') + footer
  });
}

// ============================================================================
// 7. THERMAL ACTIVITY HEATMAP CARD (LIVE) — 100% match to Screenshot 4 (803d.jpg)
//    Full-bleed ACTIVITY_MOOD Cobalt FBM Bayer + Bencho Neon Metaballs over Cobalt stipple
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

  const headerEndY = mobile ? 86 : 74;
  const monthY = headerEndY + 14;
  const stageY = monthY + 8;
  const legendY = stageY + stageH + 22;
  const H = legendY + 16 + (theme === 'light' ? 5 : 2);
  const r = { x: 2, y: 2, w: W - (theme === 'light' ? 7 : 4), h: H - (theme === 'light' ? 7 : 4) };

  const bg = fbmBayerPlate('activity', mobile ? 140 : 260, mobile ? 120 : 100, {
    seed: theme === 'light' ? 4.4 : 4.0
  });
  const pl = ditherPlate(ink, r, bg, { id: 'hm-pl', radius: 2 });
  const sc = scanBeam(ink, { x: stageX, y: stageY, w: stageW, h: stageH }, {
    dur: '10s',
    begin: '0.8s',
    id: 'hm-sc'
  });

  // Exact ContributionSection.tsx header (803d.jpg): "993 contributions" + [16W/1Y] + @ROXYMAYFORD ↗
  const headParts = [];
  if (mobile) {
    headParts.push(
      `<text x="${num(innerX)}" y="${num(r.y + 28)}" font-family="${FONT_MONO}" font-size="14" fill="#F7F6F2" filter="url(#tshadow)"><tspan font-weight="700">${esc(fmtInt(ACTIVITY.total))}</tspan> <tspan fill="rgba(247,246,242,0.80)">contributions</tspan></text>`,
      // 16W active white pill + 1Y outline pill + @ROXYMAYFORD ↗
      `<rect x="${num(innerX)}" y="${num(r.y + 40)}" width="40" height="24" rx="2" fill="#F7F6F2"/>`,
      `<text x="${num(innerX + 20)}" y="${num(r.y + 55.5)}" text-anchor="middle" font-family="${FONT_MONO}" font-size="10" font-weight="700" fill="#07080F">16W</text>`,
      `<rect x="${num(innerX + 46)}" y="${num(r.y + 40)}" width="34" height="24" rx="2" fill="none" stroke="rgba(247,246,242,0.28)" stroke-width="1"/>`,
      `<text x="${num(innerX + 63)}" y="${num(r.y + 55.5)}" text-anchor="middle" font-family="${FONT_MONO}" font-size="10" fill="rgba(247,246,242,0.76)">1Y</text>`,
      `<text x="${num(innerX + 94)}" y="${num(r.y + 55.5)}" font-family="${FONT_MONO}" font-size="10" letter-spacing="0.08em" fill="#F7F6F2" filter="url(#tshadow)">@ROXYMAYFORD ↗</text>`,
      `<line x1="${num(innerX)}" y1="${num(r.y + 74)}" x2="${num(innerX + innerW)}" y2="${num(r.y + 74)}" stroke="rgba(247,246,242,0.24)" stroke-width="1"/>`
    );
  } else {
    headParts.push(
      `<text x="${num(innerX)}" y="${num(r.y + 34)}" font-family="${FONT_MONO}" font-size="15.5" fill="#F7F6F2" filter="url(#tshadow)"><tspan font-weight="700">${esc(fmtInt(ACTIVITY.total))}</tspan> <tspan fill="rgba(247,246,242,0.80)">contributions</tspan>  <tspan font-size="10.5" fill="#C7E8FF">· ${ACTIVITY.activeDays || 0} ACTIVE DAYS · ${ACTIVITY.bestStreak || 0}D STREAK</tspan></text>`,
      `<rect x="${num(innerX + innerW - 208)}" y="${num(r.y + 18)}" width="38" height="24" rx="2" fill="none" stroke="rgba(247,246,242,0.28)" stroke-width="1"/>`,
      `<text x="${num(innerX + innerW - 189)}" y="${num(r.y + 33.5)}" text-anchor="middle" font-family="${FONT_MONO}" font-size="10" fill="rgba(247,246,242,0.74)">16W</text>`,
      `<rect x="${num(innerX + innerW - 164)}" y="${num(r.y + 18)}" width="34" height="24" rx="2" fill="#F7F6F2"/>`,
      `<text x="${num(innerX + innerW - 147)}" y="${num(r.y + 33.5)}" text-anchor="middle" font-family="${FONT_MONO}" font-size="10" font-weight="700" fill="#07080F">1Y</text>`,
      `<text x="${num(innerX + innerW)}" y="${num(r.y + 33.5)}" text-anchor="end" font-family="${FONT_MONO}" font-size="10.5" letter-spacing="0.08em" fill="#F7F6F2" filter="url(#tshadow)">@ROXYMAYFORD ↗</text>`,
      `<line x1="${num(innerX)}" y1="${num(r.y + 54)}" x2="${num(innerX + innerW)}" y2="${num(r.y + 54)}" stroke="rgba(247,246,242,0.24)" stroke-width="1"/>`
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

  // Bottom thermal legend + peak day
  const peak = hm.peakDay || ACTIVITY.peakDay;
  const peakLabel = peak ? `PEAK: ${peak.count} ON ${peak.date}` : `SNAPSHOT ${isoDateOnly(ACTIVITY.fetched)}`;
  const legendDots = [
    { col: '#AEB3BD', lbl: '0' },
    { col: '#2E7EF4', lbl: 'LOW' },
    { col: '#FFE25C', lbl: 'MID' },
    { col: '#FF2A52', lbl: 'PEAK' }
  ];
  let lx = stageX;
  const legendParts = [];
  for (const ld of legendDots) {
    legendParts.push(
      `<circle cx="${num(lx + 4)}" cy="${num(legendY - 3)}" r="3.8" fill="${ld.col}"/>`,
      `<text x="${num(lx + 11)}" y="${num(legendY)}" font-family="${FONT_MONO}" font-size="8.5" letter-spacing="0.08em" fill="rgba(247,246,242,0.82)" filter="url(#tshadow)">${ld.lbl}</text>`
    );
    lx += ld.lbl.length * 5.8 + 22;
  }
  const peakText = `<text x="${num(stageX + stageW)}" y="${num(legendY)}" text-anchor="end" font-family="${FONT_MONO}" font-size="8.5" letter-spacing="0.08em" fill="#FFE5CE" filter="url(#tshadow)">${esc(peakLabel)}</text>`;

  return svgDoc({
    w: W,
    h: H,
    label: `Thermal Activity Heatmap: ${fmtInt(ACTIVITY.total)} contributions, ${ACTIVITY.activeDays} active days, ${ACTIVITY.bestStreak}-day best streak`,
    fonts: ['mono'],
    defs: pl.defs + sc.defs,
    body: pl.markup + headParts.join('') + monthTexts + dayTexts + stage + legendParts.join('') + peakText
  });
}

// ============================================================================
// 8. COMMS CARDS — Exact porto-new sharp 2px action buttons (540e.jpg / 3ae9.jpg)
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
  const body = [
    bgMarkup,
    `<rect x="${num(r.x + 10)}" y="${num(r.y + 12)}" width="34" height="34" rx="2" fill="${iconBoxBg}"/>`,
    renderIcon(iconObj, r.x + 18, r.y + 20, 18, iconCol),
    `<text x="${num(r.x + 54)}" y="${num(r.y + 25)}" font-family="${FONT_MONO}" font-size="8.5" font-weight="600" letter-spacing="0.12em" fill="${muted}">${esc(item.label)}</text>`,
    `<text x="${num(r.x + 54)}" y="${num(r.y + 42)}" font-family="${FONT_MONO}" font-size="${item.display.length > 18 ? '8' : '9.2'}" font-weight="500" fill="${fg}">${esc(truncate(item.display, 25))}</text>`,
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
// 9. RISING PLANETARY HORIZON FOOTER — 100% match to Screenshot 5 (3ae9.jpg)
//    Glacier Ice + Warm Crest + Electric Cobalt Bayer horizon arc over #070B1C dome
// ============================================================================
function renderFooter(theme, mobile) {
  const ink = palette(theme);
  const { W, pad } = frame(mobile);
  const H = mobile ? 360 : 310;
  const r = { x: 2, y: 2, w: W - (theme === 'light' ? 7 : 4), h: H - (theme === 'light' ? 7 : 4) };
  const innerX = r.x + pad;
  const innerW = r.w - pad * 2;

  const horizonUri = horizonDitherPlate(theme, mobile ? 168 : 300, mobile ? 152 : 124, { mobile });
  const pl = ditherPlate(ink, r, horizonUri, { id: 'ft-pl', radius: 2 });

  // Top masthead (matching 3ae9.jpg: "■ OPEN INTERNSHIP · SWE · BACKEND · ML" | "06 / CONTACT")
  const topMast = [
    `<rect x="${num(innerX)}" y="${num(r.y + 19)}" width="7" height="7" fill="#E8B49A"/>`,
    `<text x="${num(innerX + 14)}" y="${num(r.y + 26)}" font-family="${FONT_MONO}" font-size="${mobile ? 8.5 : 10}" letter-spacing="0.1em" fill="#F7F6F2" filter="url(#tshadow)">${mobile ? 'OPEN INTERNSHIP · FDE · AI · SWE' : 'OPEN INTERNSHIP · FDE · AI ENGINEER · SWE · BACKEND'}</text>`,
    `<text x="${num(innerX + innerW)}" y="${num(r.y + 26)}" text-anchor="end" font-family="${FONT_MONO}" font-size="${mobile ? 8.5 : 10}" letter-spacing="0.1em" fill="rgba(247,246,242,0.85)" filter="url(#tshadow)">06 / CONTACT</text>`,
    `<line x1="${num(innerX)}" y1="${num(r.y + 38)}" x2="${num(innerX + innerW)}" y2="${num(r.y + 38)}" stroke="rgba(247,246,242,0.26)" stroke-width="1"/>`
  ].join('');

  // Monumental Instrument Serif "Get in touch." + mono email + sharp 2px SEND EMAIL button
  const headY = mobile ? 96 : 98;
  const headSize = mobile ? 46 : 58;
  const heading = [
    `<text x="${num(innerX)}" y="${num(headY)}" font-family="${FONT_SERIF}" font-size="${num(headSize)}" font-weight="400" letter-spacing="-0.028em" fill="#F7F6F2" filter="url(#heroshadow)">Get in <tspan font-style="italic" fill="#FFE2C9">touch.</tspan></text>`,
    `<text x="${num(innerX)}" y="${num(headY + (mobile ? 26 : 28))}" font-family="${FONT_MONO}" font-size="${mobile ? 11.5 : 13.5}" fill="rgba(247,246,242,0.92)" filter="url(#tshadow)">raihan.s.a.meilano@gmail.com</text>`,
    actionBtn(ink, innerX, headY + (mobile ? 38 : 40), mobile ? 142 : 152, 34, 'SEND EMAIL →', { primary: true, fontSize: 10 }),
    actionBtn(ink, innerX + (mobile ? 152 : 164), headY + (mobile ? 38 : 40), mobile ? 144 : 162, 34, 'OPEN PORTFOLIO ↗', { primary: false, fontSize: 10 })
  ].join('');

  // Swiss Ruler sitting right across the glowing horizon crest (exact 3ae9.jpg placement!)
  const rulerY = mobile ? 216 : 196;
  const ruler = swissRuler(ink, innerX, rulerY, innerW, {
    progress: 0.84,
    readout: '06 / 06 · CONTACT',
    ticks: mobile ? 36 : 60
  });

  // Lower Deep Obsidian (#070B1C) planetary dome metadata columns
  const metaY = rulerY + 34;
  let metaMarkup = '';
  if (mobile) {
    const c2 = innerX + innerW / 2 + 8;
    metaMarkup = [
      `<text x="${num(innerX)}" y="${num(metaY)}" font-family="${FONT_MONO}" font-size="8.5" letter-spacing="0.12em" fill="rgba(247,246,242,0.62)">ROLE</text>`,
      `<text x="${num(innerX)}" y="${num(metaY + 16)}" font-family="${FONT_SANS}" font-size="11.5" fill="#F7F6F2">FDE · AI · Fullstack</text>`,
      `<text x="${num(c2)}" y="${num(metaY)}" font-family="${FONT_MONO}" font-size="8.5" letter-spacing="0.12em" fill="rgba(247,246,242,0.62)">STUDY</text>`,
      `<text x="${num(c2)}" y="${num(metaY + 16)}" font-family="${FONT_SANS}" font-size="11.5" fill="#F7F6F2">B.Sc. Informatics · UNPAM</text>`,
      `<text x="${num(innerX)}" y="${num(metaY + 46)}" font-family="${FONT_MONO}" font-size="8.5" letter-spacing="0.12em" fill="rgba(247,246,242,0.62)">GITHUB</text>`,
      `<text x="${num(innerX)}" y="${num(metaY + 62)}" font-family="${FONT_MONO}" font-size="11" fill="#F7F6F2">roxymayford ↗</text>`,
      `<text x="${num(c2)}" y="${num(metaY + 46)}" font-family="${FONT_MONO}" font-size="8.5" letter-spacing="0.12em" fill="rgba(247,246,242,0.62)">INSTAGRAM</text>`,
      `<text x="${num(c2)}" y="${num(metaY + 62)}" font-family="${FONT_MONO}" font-size="11" fill="#F7F6F2">@raihanmeilanoo ↗</text>`
    ].join('');
  } else {
    const colW = innerW / 4;
    const cols = [
      { k: 'ROLE', v: 'FDE · AI · Fullstack', mono: false },
      { k: 'STUDY', v: 'B.Sc. Informatics · UNPAM', mono: false },
      { k: 'GITHUB', v: 'roxymayford ↗', mono: true },
      { k: 'INSTAGRAM', v: '@raihanmeilanoo ↗', mono: true }
    ];
    metaMarkup = cols.map((c, idx) => {
      const cx0 = innerX + idx * colW;
      return [
        `<text x="${num(cx0)}" y="${num(metaY)}" font-family="${FONT_MONO}" font-size="9" letter-spacing="0.12em" fill="rgba(247,246,242,0.62)">${c.k}</text>`,
        `<text x="${num(cx0)}" y="${num(metaY + 18)}" font-family="${c.mono ? FONT_MONO : FONT_SANS}" font-size="12.5" fill="#F7F6F2">${esc(c.v)}</text>`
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
// README.md generator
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
    pictureBlock(OUTPUT_RAW_BASE, 'record', `Dossier: ${profile.fullName} — Forward Deployed Engineer & AI Engineer`, 'https://raihanmeilano.vercel.app'),
    '',
    pictureBlock(OUTPUT_RAW_BASE, 'stats', 'Field data: 5 Shipped Apps, 95.26% YOLO26n mAP50, live GitHub contributions, public repositories'),
    '',
    pictureBlock('assets/svg', 'header-loadout', '02 / Stack & Tools'),
    '',
    pictureBlock('assets/svg', 'loadout', 'Tech stack loadout: Languages, Web & Backend, AI/ML & Local LLM, Mobile, Data & Infrastructure'),
    '',
    pictureBlock('assets/svg', 'header-languages', '03 / Most Used Languages'),
    '',
    pictureBlock(OUTPUT_RAW_BASE, 'languages', 'Most Used Languages across owned and allowlisted repositories, noise-filtered', 'https://github.com/roxymayford'),
    '',
    pictureBlock('assets/svg', 'header-heatmap', '04 / Thermal Activity'),
    '',
    pictureBlock(OUTPUT_RAW_BASE, 'heatmap', 'Bencho Neon thermal contribution heatmap over 8x8 Bayer stipple, refreshed nightly', 'https://github.com/roxymayford'),
    '',
    pictureBlock('assets/svg', 'header-comms', '05 / Contact'),
    '',
    '<p align="center">',
    ...profile.comms.map(commBlock),
    '</p>',
    '',
    pictureBlock('assets/svg', 'footer', `Get in touch — ${profile.fullName} — raihan.s.a.meilano@gmail.com`, 'mailto:raihan.s.a.meilano@gmail.com'),
    ''
  ].join('\n');
}

// ============================================================================
// Write all 52 SVGs + README.md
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
  staticCount += writeCard4(STATIC_DIR, 'header-loadout', (t, m) =>
    renderSectionHeader(t, m, { numLabel: '02', title: 'Stack & Tools', rightLabel: '30+ Tools', mood: 'stack', seed: 2.0 })
  );
  staticCount += writeCard4(STATIC_DIR, 'loadout', renderLoadout);
  staticCount += writeCard4(STATIC_DIR, 'header-languages', (t, m) =>
    renderSectionHeader(t, m, { numLabel: '03', title: 'Most Used Languages', rightLabel: 'Telemetry', mood: 'languages', seed: 3.1 })
  );
  staticCount += writeCard4(STATIC_DIR, 'header-heatmap', (t, m) =>
    renderSectionHeader(t, m, { numLabel: '04', title: 'Activity', rightLabel: 'Live Log', mood: 'activity', seed: 3.9 })
  );
  staticCount += writeCard4(STATIC_DIR, 'header-comms', (t, m) =>
    renderSectionHeader(t, m, { numLabel: '05', title: 'Contact', rightLabel: 'Direct Links', mood: 'footer', seed: 5.0 })
  );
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
