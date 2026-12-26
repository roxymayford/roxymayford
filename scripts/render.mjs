import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  cardDitherPlate,
  horizonDitherPlate,
  portraitDitherPlate
} from './lib/bayer.mjs';
import { computeActivityStats, renderThermalHeatmapRgba } from './lib/heatmap.mjs';
import {
  FONT_MONO,
  FONT_SANS,
  FONT_SERIF,
  esc,
  frame,
  glitchHeading,
  languageSpectrumBarUri,
  num,
  palette,
  plate,
  rail,
  renderIcon,
  scanBeam,
  svgDoc,
  truncate,
  typewriterMask
} from './lib/kit.mjs';
import { toDataUri } from './lib/png.mjs';
import { profile } from './data/profile.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const STATIC_DIR = join(ROOT, 'assets', 'svg');
const LIVE_DIR = join(ROOT, 'live');
const DATA_DIR = join(__dirname, 'data');

const ICONS = JSON.parse(readFileSync(join(DATA_DIR, 'icons.json'), 'utf8'));
const PORTRAIT_LUMA = JSON.parse(readFileSync(join(DATA_DIR, 'portrait-luma.json'), 'utf8'));
const ACTIVITY = JSON.parse(readFileSync(join(DATA_DIR, 'activity.json'), 'utf8'));

const LIVE_BASE = 'https://raw.githubusercontent.com/roxymayford/roxymayford/output';

function wrapWords(text, maxChars) {
  const words = String(text ?? '').trim().split(/\s+/);
  const lines = [];
  let current = '';
  for (const word of words) {
    if (!current) {
      current = word;
    } else if (current.length + 1 + word.length <= maxChars) {
      current += ` ${word}`;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function isoDateOnly(iso) {
  const s = String(iso ?? '');
  return s.length >= 10 ? s.slice(0, 10) : '2026-12-26';
}

// ============================================================================
// 1. HERO CARD
// ============================================================================
function renderHero(theme, mobile) {
  const ink = palette(theme);
  const { W, s } = frame(mobile);
  const pad = mobile ? 5 : 6;
  const cw = W - pad * 2 - s;
  const ch = mobile ? 306 : 308;
  const H = ch + pad * 2 + s;
  const cx = pad + cw / 2;

  const ditherUri = cardDitherPlate(
    theme,
    mobile ? 160 : 240,
    mobile ? 150 : 100,
    'hero'
  );
  const bg = plate(ink, { x: pad, y: pad, w: cw, h: ch }, ditherUri, {
    s,
    id: 'hero-plate',
    scrim: true,
    scrimInset: mobile ? 7 : 10
  });
  const scan = scanBeam(ink, { x: pad + 1, y: pad + 1, w: cw - 2, h: ch - 2 }, {
    dur: '8s',
    id: 'hero-scan'
  });

  const innerL = pad + (mobile ? 14 : 20);
  const innerR = pad + cw - (mobile ? 14 : 20);
  const innerW = innerR - innerL;

  const gh = glitchHeading(profile.name, {
    x: cx,
    y: mobile ? 84 : 108,
    fontSize: mobile ? 32 : 46,
    ink,
    id: 'hero-gh',
    anchor: 'middle'
  });

  const topBarY = mobile ? 26 : 30;
  const topBar = [
    `<rect x="${num(innerL)}" y="${num(topBarY - 7.5)}" width="8" height="8" fill="${ink.accent}"/>`,
    `<text x="${num(innerL + 14)}" y="${num(topBarY)}" font-family="${FONT_MONO}" font-size="${mobile ? 8.5 : 10}" font-weight="600" letter-spacing="0.10em" fill="${ink.muted}">PROFILE // ${esc(profile.unit)}</text>`,
    `<text x="${num(innerR - 14)}" y="${num(topBarY)}" text-anchor="end" font-family="${FONT_MONO}" font-size="${mobile ? 8.5 : 10}" font-weight="600" letter-spacing="0.08em" fill="${ink.accent}">${mobile ? 'FDE · AI ENG' : 'FDE · AI ENGINEER'}</text>`,
    `<circle cx="${num(innerR - 4)}" cy="${num(topBarY - 3.5)}" r="3.5" fill="${ink.ember}" class="anim-pulse"/>`,
    rail(ink, mobile ? 40 : 46, innerL, innerR)
  ].join('');

  const subtitleY = mobile ? 110 : 138;
  const taglineY = mobile ? 129 : 162;
  const subtitleColor = theme === 'light' ? ink.cobalt : ink.warm;
  const taglineText = mobile
    ? 'FDE · AI ENG · FULLSTACK · EDGE CV · LOCAL LLM'
    : profile.tagline;

  const displayBlock = [
    gh.markup,
    `<text x="${num(cx)}" y="${num(subtitleY)}" text-anchor="middle" font-family="${FONT_SERIF}" font-style="italic" font-size="${mobile ? 18.5 : 23}" fill="${subtitleColor}">${esc(profile.headline)}</text>`,
    `<text x="${num(cx)}" y="${num(taglineY)}" text-anchor="middle" font-family="${FONT_MONO}" font-size="${mobile ? 8.2 : 10.2}" letter-spacing="${mobile ? '0.09em' : '0.14em'}" fill="${ink.muted}">${esc(taglineText)}</text>`,
    rail(ink, mobile ? 143 : 179, innerL, innerR)
  ].join('');

  // 2-column telemetry metadata
  const metaTopY = mobile ? 160 : 199;
  const metaStepY = mobile ? 22 : 20;
  const col1X = innerL + (mobile ? 2 : 6);
  const col2X = mobile ? innerL + innerW * 0.505 : cx + 16;
  const iconSz = mobile ? 11 : 13;
  const metaFontSz = mobile ? 8.8 : 10.8;

  const metaRows = [];
  metaRows.push(
    `<line x1="${num(mobile ? innerL + innerW * 0.485 : cx)}" y1="${num(metaTopY - 10)}" x2="${num(mobile ? innerL + innerW * 0.485 : cx)}" y2="${num(metaTopY + metaStepY * 2 + 5)}" stroke="${ink.divider}" stroke-width="1"/>`
  );

  const mobileLeft = [
    { icon: 'role', text: 'Role: FDE & AI Eng' },
    { icon: 'stack', text: 'Stack: Python · Rust · TS' },
    { icon: 'focus', text: 'Focus: AI, CV & LLM' }
  ];
  const mobileRight = [
    { icon: 'location', text: 'Base: Tangerang, ID' },
    { icon: 'school', text: 'B.Sc. Informatics, UNPAM' },
    { icon: 'status', text: 'Open to Internships' }
  ];
  const leftList = mobile ? mobileLeft : profile.status.left;
  const rightList = mobile ? mobileRight : profile.status.right;

  for (let i = 0; i < 3; i++) {
    const ry = metaTopY + i * metaStepY;
    const leftItem = leftList[i];
    const rightItem = rightList[i];
    if (leftItem) {
      metaRows.push(
        renderIcon(ICONS[leftItem.icon], col1X, ry - iconSz + 2, iconSz, ink.accent),
        `<text x="${num(col1X + iconSz + 7)}" y="${num(ry)}" font-family="${FONT_MONO}" font-size="${metaFontSz}" fill="${ink.text}">${esc(leftItem.text)}</text>`
      );
    }
    if (rightItem) {
      metaRows.push(
        renderIcon(ICONS[rightItem.icon], col2X, ry - iconSz + 2, iconSz, ink.accent),
        `<text x="${num(col2X + iconSz + 7)}" y="${num(ry)}" font-family="${FONT_MONO}" font-size="${metaFontSz}" fill="${ink.text}">${esc(rightItem.text)}</text>`
      );
    }
  }

  // Bottom Dispatch strip
  const dispH = mobile ? 38 : 38;
  const dispY = pad + ch - dispH - (mobile ? 14 : 16);
  const blkW = mobile ? 36 : 38;
  const mobileDispatch = [
    'FDE & AI Engineer — models from notebooks to prod.',
    'Yggdrasil SSH · Tomasick 95.26% CV · COSTKU NLP.',
    'Open to FDE, AI Eng & Backend internships.'
  ];
  const dispLines = mobile ? mobileDispatch : profile.dispatch;
  const twX = innerL + blkW + (mobile ? 18 : 22);
  const twMaxW = innerR - twX - 18;
  const tw = typewriterMask(dispLines, {
    x: twX,
    y: dispY + dispH / 2 + 3.5,
    maxW: twMaxW,
    fontSize: mobile ? 9.0 : 10.5,
    ink,
    id: 'hero-tw',
    cycleSec: 15
  });

  const dispatchStrip = [
    `<rect x="${num(innerL)}" y="${num(dispY)}" width="${num(innerW)}" height="${num(dispH)}" fill="${ink.panelBg}" stroke="${ink.frame}" stroke-width="1"/>`,
    `<rect x="${num(innerL)}" y="${num(dispY)}" width="${num(blkW)}" height="${num(dispH)}" fill="${ink.block}"/>`,
    renderIcon(
      ICONS.terminal,
      innerL + (blkW - 16) / 2,
      dispY + (dispH - 16) / 2,
      16,
      ink.blockInk
    ),
    `<text x="${num(innerL + blkW + 8)}" y="${num(dispY + dispH / 2 + 3.5)}" font-family="${FONT_MONO}" font-size="${mobile ? 9.5 : 11}" font-weight="700" fill="${ink.accent}">&gt;</text>`,
    tw.markup,
    `<rect x="${num(innerR - 12)}" y="${num(dispY + dispH / 2 - 6)}" width="6" height="12" fill="${ink.accent}" class="anim-cursor"/>`
  ].join('');

  return svgDoc({
    w: W,
    h: H,
    label: `${profile.name} — ${profile.headline}`,
    fonts: ['geist', 'serif', 'mono'],
    defs: bg.defs + scan.defs + gh.defs + tw.defs,
    body: bg.markup + scan.markup + topBar + displayBlock + metaRows.join('') + dispatchStrip
  });
}

// ============================================================================
// 2. SECTION HEADERS
// ============================================================================
function renderSectionHeader(indexStr, title, tag, theme, mobile) {
  const ink = palette(theme);
  const { W } = frame(mobile);
  const H = mobile ? 36 : 40;
  const x0 = mobile ? 5 : 6;
  const xEnd = W - (mobile ? 9 : 11);
  const cy = H / 2;

  const badgeW = mobile ? 34 : 38;
  const badgeH = mobile ? 20 : 22;
  const titleX = x0 + badgeW + 10;
  const titleFs = mobile ? 13.5 : 15;
  const estUnits = Array.from(title).reduce((acc, ch) => {
    if (/[mwMW]/.test(ch)) return acc + 0.88;
    if (/[ilI1ftjr ]/.test(ch)) return acc + 0.36;
    if (/[A-Z]/.test(ch)) return acc + 0.70;
    return acc + 0.58;
  }, 0);
  const titleW = Math.round(estUnits * titleFs) + 16;
  const railStart = titleX + titleW;
  const tagW = mobile ? 0 : Math.round(tag.length * 6.8) + 16;
  const railEnd = xEnd - tagW;

  const body = [
    `<rect x="${num(x0 + 2)}" y="${num(cy - badgeH / 2 + 2)}" width="${num(badgeW)}" height="${num(badgeH)}" fill="${ink.shadow}"/>`,
    `<rect x="${num(x0)}" y="${num(cy - badgeH / 2)}" width="${num(badgeW)}" height="${num(badgeH)}" fill="${ink.block}"/>`,
    `<text x="${num(x0 + badgeW / 2)}" y="${num(cy + 3.5)}" text-anchor="middle" font-family="${FONT_MONO}" font-size="${mobile ? 9.5 : 10.5}" font-weight="700" fill="${ink.blockInk}">${esc(indexStr)}</text>`,
    `<text x="${num(titleX)}" y="${num(cy + 4.5)}" font-family="${FONT_SANS}" font-size="${num(titleFs)}" font-weight="700" letter-spacing="-0.01em" fill="${ink.strong}">${esc(title)}</text>`,
    rail(ink, cy, railStart, railEnd),
    !mobile
      ? `<text x="${num(xEnd)}" y="${num(cy + 3.5)}" text-anchor="end" font-family="${FONT_MONO}" font-size="9.5" font-weight="600" letter-spacing="0.12em" fill="${ink.muted}">${esc(tag)}</text>`
      : ''
  ].join('');

  return svgDoc({
    w: W,
    h: H,
    label: `Section ${indexStr}: ${title}`,
    fonts: ['geist', 'mono'],
    body
  });
}

// ============================================================================
// 3. LOADOUT CARD (30 items + SMIL traveling selection frame + specialties)
// ============================================================================
function renderLoadout(theme, mobile) {
  const ink = palette(theme);
  const { W, s } = frame(mobile);
  const pad = mobile ? 5 : 6;
  const cw = W - pad * 2 - s;
  const innerL = pad + (mobile ? 13 : 20);
  const innerR = pad + cw - (mobile ? 13 : 20);
  const innerW = innerR - innerL;

  const cols = mobile ? 4 : 6;
  const gapX = mobile ? 8 : 12;
  const tileW = (innerW - gapX * (cols - 1)) / cols;
  const tileH = mobile ? 48 : 54;
  const gapY = mobile ? 8 : 10;
  const iconSz = mobile ? 18 : 22;

  const totalItems = profile.loadout.categories.reduce((acc, c) => acc + c.items.length, 0);

  let curY = pad + (mobile ? 46 : 52);
  const catBlocks = [];
  const tileCoords = [];

  for (const cat of profile.loadout.categories) {
    catBlocks.push(
      `<rect x="${num(innerL)}" y="${num(curY + 4)}" width="4" height="8" fill="${ink.accent}"/>`,
      `<text x="${num(innerL + 10)}" y="${num(curY + 11.5)}" font-family="${FONT_MONO}" font-size="${mobile ? 8.5 : 9.5}" font-weight="700" letter-spacing="0.12em" fill="${ink.muted}">${esc(cat.title)}</text>`,
      `<line x1="${num(innerL + cat.title.length * (mobile ? 6.2 : 7) + 18)}" y1="${num(curY + 8)}" x2="${num(innerR)}" y2="${num(curY + 8)}" stroke="${ink.divider}" stroke-width="1"/>`
    );
    curY += mobile ? 18 : 20;

    const rows = Math.ceil(cat.items.length / cols);
    for (let idx = 0; idx < cat.items.length; idx++) {
      const item = cat.items[idx];
      const r = Math.floor(idx / cols);
      const c = idx % cols;
      const tx = innerL + c * (tileW + gapX);
      const ty = curY + r * (tileH + gapY);
      tileCoords.push({ x: tx, y: ty });

      const iconObj = ICONS[item.icon];
      catBlocks.push(
        `<rect x="${num(tx)}" y="${num(ty)}" width="${num(tileW)}" height="${num(tileH)}" fill="${ink.tileBg}" stroke="${ink.tileBorder}" stroke-width="1"/>`,
        renderIcon(iconObj, tx + (tileW - iconSz) / 2, ty + (mobile ? 7 : 8), iconSz, ink.strong),
        `<text x="${num(tx + tileW / 2)}" y="${num(ty + tileH - (mobile ? 8 : 9))}" text-anchor="middle" font-family="${FONT_MONO}" font-size="${mobile ? 8.2 : 9.5}" fill="${ink.text}">${esc(item.label)}</text>`
      );
    }

    curY += rows * tileH + (rows - 1) * gapY + (mobile ? 12 : 14);
  }

  // Specialties bar
  const specRailY = curY;
  curY += mobile ? 12 : 14;
  const specParts = [rail(ink, specRailY, innerL, innerR)];

  const specs = profile.loadout.specialties;
  if (mobile) {
    specParts.push(
      `<text x="${num(innerL)}" y="${num(curY + 8)}" font-family="${FONT_MONO}" font-size="8.5" font-weight="700" letter-spacing="0.12em" fill="${ink.muted}">SPECIALTIES</text>`
    );
    curY += 15;
    const pillW = (innerW - 8) / 2;
    const pillH = 24;
    for (let i = 0; i < specs.length; i++) {
      const r = Math.floor(i / 2);
      const c = i % 2;
      const px = innerL + c * (pillW + 8);
      const py = curY + r * (pillH + 6);
      specParts.push(
        `<rect x="${num(px)}" y="${num(py)}" width="${num(pillW)}" height="${num(pillH)}" fill="${ink.pillBg}" stroke="${ink.pillBorder}" stroke-width="1"/>`,
        `<text x="${num(px + pillW / 2)}" y="${num(py + 15)}" text-anchor="middle" font-family="${FONT_MONO}" font-size="8.2" font-weight="600" letter-spacing="0.05em" fill="${ink.strong}">${esc(specs[i])}</text>`
      );
    }
    curY += 2 * pillH + 6 + 14;
  } else {
    const labelW = 92;
    const pillGap = 8;
    const pillW = (innerW - labelW - pillGap * (specs.length - 1)) / specs.length;
    const pillH = 26;
    specParts.push(
      `<text x="${num(innerL)}" y="${num(curY + 16)}" font-family="${FONT_MONO}" font-size="9.5" font-weight="700" letter-spacing="0.12em" fill="${ink.muted}">SPECIALTIES</text>`
    );
    for (let i = 0; i < specs.length; i++) {
      const px = innerL + labelW + i * (pillW + pillGap);
      specParts.push(
        `<rect x="${num(px)}" y="${num(curY)}" width="${num(pillW)}" height="${num(pillH)}" fill="${ink.pillBg}" stroke="${ink.pillBorder}" stroke-width="1"/>`,
        `<text x="${num(px + pillW / 2)}" y="${num(curY + 16)}" text-anchor="middle" font-family="${FONT_MONO}" font-size="8.8" font-weight="600" letter-spacing="0.06em" fill="${ink.strong}">${esc(specs[i])}</text>`
      );
    }
    curY += pillH + 16;
  }

  const ch = curY - pad;
  const H = ch + pad * 2 + s;

  const ditherUri = cardDitherPlate(
    theme,
    mobile ? 140 : 220,
    mobile ? 180 : 140,
    'card'
  );
  const bg = plate(ink, { x: pad, y: pad, w: cw, h: ch }, ditherUri, {
    s,
    id: 'loadout-plate',
    scrim: true,
    scrimInset: mobile ? 7 : 10
  });

  const headerY = pad + (mobile ? 22 : 26);
  const headerBar = [
    `<rect x="${num(innerL)}" y="${num(headerY - 7.5)}" width="8" height="8" fill="${ink.accent}"/>`,
    `<text x="${num(innerL + 14)}" y="${num(headerY)}" font-family="${FONT_MONO}" font-size="${mobile ? 8.5 : 10}" font-weight="700" letter-spacing="0.10em" fill="${ink.strong}">INVENTORY — ${totalItems} ITEMS EQUIPPED</text>`,
    `<text x="${num(innerR)}" y="${num(headerY)}" text-anchor="end" font-family="${FONT_MONO}" font-size="${mobile ? 8 : 9.5}" letter-spacing="0.08em" fill="${ink.muted}">${mobile ? '4 GROUPS' : '4 CATEGORIES · PRODUCTION STACK'}</text>`,
    rail(ink, headerY + 13, innerL, innerR)
  ].join('');

  // SMIL traveling selection frame stepping smoothly across all 30 tiles
  const xVals = tileCoords.map((p) => num(p.x)).join(';');
  const yVals = tileCoords.map((p) => num(p.y)).join(';');
  const firstTile = tileCoords[0] || { x: innerL, y: pad + 60 };
  const cursorFrame = [
    `<g class="anim-scan">`,
    `<rect x="${num(firstTile.x)}" y="${num(firstTile.y)}" width="${num(tileW)}" height="${num(tileH)}" fill="none" stroke="${ink.accent}" stroke-width="1.75">`,
    `<animate attributeName="x" values="${xVals}" calcMode="discrete" dur="24s" repeatCount="indefinite"/>`,
    `<animate attributeName="y" values="${yVals}" calcMode="discrete" dur="24s" repeatCount="indefinite"/>`,
    `</rect>`,
    `<rect x="${num(firstTile.x)}" y="${num(firstTile.y)}" width="5" height="5" fill="${ink.ember}">`,
    `<animate attributeName="x" values="${xVals}" calcMode="discrete" dur="24s" repeatCount="indefinite"/>`,
    `<animate attributeName="y" values="${yVals}" calcMode="discrete" dur="24s" repeatCount="indefinite"/>`,
    `</rect>`,
    `</g>`
  ].join('');

  return svgDoc({
    w: W,
    h: H,
    label: `Loadout — ${totalItems} technical items equipped`,
    fonts: ['geist', 'mono'],
    defs: bg.defs,
    body: bg.markup + headerBar + catBlocks.join('') + cursorFrame + specParts.join('')
  });
}

// ============================================================================
// 4. COMMS CARDS (188x64 each)
// ============================================================================
function renderCommCard(comm, theme) {
  const ink = palette(theme);
  const W = 188;
  const H = 64;
  const s = 3;
  const rect = { x: 2, y: 2, w: W - 4 - s, h: H - 4 - s };

  const ditherUri = cardDitherPlate(theme, 96, 36, 'comm');
  const bg = plate(ink, rect, ditherUri, {
    s,
    id: `comm-${comm.key}`,
    scrim: true,
    scrimInset: 4,
    borderWidth: 1.25
  });

  const blkW = 46;
  const textX = rect.x + blkW + 10;
  const displayFontSize = comm.display.length > 22 ? 8.3 : comm.display.length > 17 ? 9.2 : 10.2;
  const displayText = truncate(comm.display, 28);

  const body = [
    bg.markup,
    `<rect x="${num(rect.x)}" y="${num(rect.y)}" width="${num(blkW)}" height="${num(rect.h)}" fill="${ink.block}"/>`,
    renderIcon(
      ICONS[comm.icon],
      rect.x + (blkW - 20) / 2,
      rect.y + (rect.h - 20) / 2,
      20,
      ink.blockInk
    ),
    `<text x="${num(textX)}" y="${num(rect.y + 21)}" font-family="${FONT_MONO}" font-size="9" font-weight="700" letter-spacing="0.10em" fill="${ink.accent}">${esc(comm.label)}</text>`,
    renderIcon(ICONS.arrow, rect.x + rect.w - 18, rect.y + 10, 11, ink.muted),
    `<text x="${num(textX)}" y="${num(rect.y + 42)}" font-family="${FONT_SANS}" font-size="${num(displayFontSize)}" font-weight="600" fill="${ink.strong}">${esc(displayText)}</text>`
  ].join('');

  return svgDoc({
    w: W,
    h: H,
    label: `${comm.label}: ${comm.display}`,
    fonts: ['geist', 'mono'],
    defs: bg.defs,
    body
  });
}

// ============================================================================
// 5. FOOTER CARD (Rising Horizon 8x8 Bayer dither)
// ============================================================================
function renderFooter(theme, mobile) {
  const ink = palette(theme);
  const { W, s } = frame(mobile);
  const pad = mobile ? 5 : 6;
  const cw = W - pad * 2 - s;
  const ch = mobile ? 116 : 120;
  const H = ch + pad * 2 + s;
  const cx = pad + cw / 2;

  const horizonUri = horizonDitherPlate(theme, mobile ? 160 : 240, 64);
  const bg = plate(ink, { x: pad, y: pad, w: cw, h: ch }, horizonUri, {
    s,
    id: 'footer-plate',
    scrim: false,
    borderWidth: 1.25
  });

  // Calm center label pill so horizon glow stays vivid while typography keeps >= 7:1 contrast
  const pillW = mobile ? cw - 28 : 540;
  const pillH = mobile ? 48 : 50;
  const pillX = cx - pillW / 2;
  const pillY = pad + (mobile ? 22 : 24);
  const pillFill = theme === 'light' ? 'rgba(237,230,215,0.88)' : 'rgba(8,16,48,0.84)';

  const innerL = pad + (mobile ? 14 : 20);
  const innerR = pad + cw - (mobile ? 14 : 20);
  const footY = pad + ch - 13;

  const subText = mobile
    ? 'RAIHAN MEILANO · FDE & AI ENG · UNPAM'
    : profile.footer.subtitle;

  const body = [
    bg.markup,
    `<rect x="${num(pillX)}" y="${num(pillY)}" width="${num(pillW)}" height="${num(pillH)}" fill="${pillFill}" stroke="${ink.frame}" stroke-width="1"/>`,
    `<text x="${num(cx)}" y="${num(pillY + 21)}" text-anchor="middle" font-family="${FONT_MONO}" font-size="${mobile ? 11.5 : 13}" font-weight="700" letter-spacing="0.18em" fill="${ink.strong}">${esc(profile.footer.title)}</text>`,
    `<text x="${num(cx)}" y="${num(pillY + 38)}" text-anchor="middle" font-family="${FONT_MONO}" font-size="${mobile ? 8.0 : 9.5}" letter-spacing="0.08em" fill="${ink.text}">${esc(subText)}</text>`,
    `<rect x="${num(innerL)}" y="${num(footY - 7)}" width="5" height="5" fill="${ink.accent}"/>`,
    `<text x="${num(innerL + 10)}" y="${num(footY)}" font-family="${FONT_MONO}" font-size="8.5" font-weight="600" letter-spacing="0.12em" fill="${ink.strong}">${esc(profile.footer.left)}</text>`,
    `<text x="${num(innerR - 10)}" y="${num(footY)}" text-anchor="end" font-family="${FONT_MONO}" font-size="8.5" font-weight="600" letter-spacing="0.12em" fill="${ink.strong}">${esc(profile.footer.right)}</text>`,
    `<rect x="${num(innerR - 5)}" y="${num(footY - 7)}" width="5" height="5" fill="${ink.ember}"/>`
  ].join('');

  return svgDoc({
    w: W,
    h: H,
    label: `${profile.footer.title} — ${profile.footer.subtitle}`,
    fonts: ['mono'],
    defs: bg.defs,
    body
  });
}

// ============================================================================
// 6. RECORD CARD (Live: Bayer portrait + bio + latest public commit)
// ============================================================================
function renderRecord(theme, mobile) {
  const ink = palette(theme);
  const { W, s } = frame(mobile);
  const pad = mobile ? 5 : 6;
  const cw = W - pad * 2 - s;
  const ch = mobile ? 344 : 254;
  const H = ch + pad * 2 + s;
  const innerL = pad + (mobile ? 13 : 20);
  const innerR = pad + cw - (mobile ? 13 : 20);
  const innerW = innerR - innerL;

  const ditherUri = cardDitherPlate(
    theme,
    mobile ? 150 : 240,
    mobile ? 140 : 96,
    'record'
  );
  const portraitUri = portraitDitherPlate(theme, PORTRAIT_LUMA);

  const bg = plate(ink, { x: pad, y: pad, w: cw, h: ch }, ditherUri, {
    s,
    id: 'record-plate',
    scrim: true,
    scrimInset: mobile ? 7 : 10
  });

  const headerY = pad + (mobile ? 22 : 25);
  const headerBar = [
    `<rect x="${num(innerL)}" y="${num(headerY - 7.5)}" width="8" height="8" fill="${ink.accent}"/>`,
    `<text x="${num(innerL + 14)}" y="${num(headerY)}" font-family="${FONT_MONO}" font-size="${mobile ? 8.5 : 10}" font-weight="700" letter-spacing="0.10em" fill="${ink.strong}">DOSSIER // UNIT ${esc(profile.unit)}</text>`,
    `<text x="${num(innerR)}" y="${num(headerY)}" text-anchor="end" font-family="${FONT_MONO}" font-size="${mobile ? 8 : 9.5}" letter-spacing="0.08em" fill="${ink.muted}">${mobile ? 'LIVE' : 'LIVE TELEMETRY'}</text>`,
    rail(ink, headerY + 12, innerL, innerR)
  ].join('');

  const commit = ACTIVITY.latestCommit || {
    repo: 'roxymayford',
    sha: '0000000',
    message: 'chore: telemetry snapshot',
    date: ACTIVITY.fetched
  };
  const commitDate = isoDateOnly(commit.date);

  function portraitFrame(px, py, size, captionText) {
    const ret = 8;
    const clipId = 'portrait-clip';
    const defs = `<clipPath id="${clipId}"><rect x="${num(px + 3)}" y="${num(py + 3)}" width="${num(size - 6)}" height="${num(size - 6)}"/></clipPath>`;
    const markup = [
      `<rect x="${num(px + 3)}" y="${num(py + 3)}" width="${num(size)}" height="${num(size)}" fill="${ink.shadow}"/>`,
      `<rect x="${num(px)}" y="${num(py)}" width="${num(size)}" height="${num(size)}" fill="${ink.paper}" stroke="${ink.outline}" stroke-width="1.25"/>`,
      `<g clip-path="url(#${clipId})">`,
      `<image href="${portraitUri}" x="${num(px + 3)}" y="${num(py + 3)}" width="${num(size - 6)}" height="${num(size - 6)}" preserveAspectRatio="xMidYMid slice" style="image-rendering:pixelated"/>`,
      `</g>`,
      // Swiss corner reticles
      `<path d="M${num(px - 3)},${num(py + ret)} L${num(px - 3)},${num(py - 3)} L${num(px + ret)},${num(py - 3)}" fill="none" stroke="${ink.accent}" stroke-width="1.5"/>`,
      `<path d="M${num(px + size - ret)},${num(py - 3)} L${num(px + size + 3)},${num(py - 3)} L${num(px + size + 3)},${num(py + ret)}" fill="none" stroke="${ink.accent}" stroke-width="1.5"/>`,
      `<path d="M${num(px - 3)},${num(py + size - ret)} L${num(px - 3)},${num(py + size + 3)} L${num(px + ret)},${num(py + size + 3)}" fill="none" stroke="${ink.accent}" stroke-width="1.5"/>`,
      `<path d="M${num(px + size - ret)},${num(py + size + 3)} L${num(px + size + 3)},${num(py + size + 3)} L${num(px + size + 3)},${num(py + size - ret)}" fill="none" stroke="${ink.accent}" stroke-width="1.5"/>`,
      `<text x="${num(px + size / 2)}" y="${num(py + size + 16)}" text-anchor="middle" font-family="${FONT_MONO}" font-size="${mobile ? 7.8 : 8.5}" letter-spacing="0.08em" fill="${ink.muted}">${esc(captionText)}</text>`
    ].join('');
    return { defs, markup };
  }

  let contentDefs = '';
  let contentMarkup = '';

  if (mobile) {
    const pSize = 112;
    const px = innerR - pSize;
    const py = pad + 48;
    const pf = portraitFrame(px, py, pSize, 'FIG. 01 — RAIHAN');
    contentDefs += pf.defs;

    const bioLines = wrapWords(profile.dossier.bio, 31);
    const bioSvg = bioLines
      .slice(0, 6)
      .map(
        (line, i) =>
          `<text x="${num(innerL)}" y="${num(py + 14 + i * 17)}" font-family="${FONT_SANS}" font-size="11.2" fill="${ink.strong}">${esc(line)}</text>`
      )
      .join('');

    const boxY = py + pSize + 28;
    const boxH = 82;
    const repoLabel = truncate(commit.repo, 26);
    const msgLines = wrapWords(truncate(commit.message, 84), 46).slice(0, 2);

    const commitBox = [
      `<rect x="${num(innerL)}" y="${num(boxY)}" width="${num(innerW)}" height="${num(boxH)}" fill="${ink.panelBg}" stroke="${ink.frame}" stroke-width="1"/>`,
      `<rect x="${num(innerL)}" y="${num(boxY)}" width="3" height="${num(boxH)}" fill="${ink.accent}"/>`,
      `<text x="${num(innerL + 11)}" y="${num(boxY + 17)}" font-family="${FONT_MONO}" font-size="8.2" font-weight="700" letter-spacing="0.10em" fill="${ink.accent}">LATEST PUBLIC COMMIT</text>`,
      `<text x="${num(innerR - 10)}" y="${num(boxY + 17)}" text-anchor="end" font-family="${FONT_MONO}" font-size="8.2" fill="${ink.muted}">${esc(commitDate)}</text>`,
      `<text x="${num(innerL + 11)}" y="${num(boxY + 36)}" font-family="${FONT_MONO}" font-size="10" font-weight="700" fill="${ink.strong}">${esc(repoLabel)}</text>`,
      `<rect x="${num(innerR - 64)}" y="${num(boxY + 24)}" width="54" height="16" fill="${ink.pillBg}" stroke="${ink.pillBorder}" stroke-width="1"/>`,
      `<text x="${num(innerR - 37)}" y="${num(boxY + 35)}" text-anchor="middle" font-family="${FONT_MONO}" font-size="8.5" font-weight="600" fill="${ink.accent}">${esc(commit.sha)}</text>`,
      ...msgLines.map(
        (line, i) =>
          `<text x="${num(innerL + 11)}" y="${num(boxY + 54 + i * 14)}" font-family="${FONT_MONO}" font-size="8.8" fill="${ink.text}">${esc(line)}</text>`
      )
    ].join('');

    const statusY = boxY + boxH + 14;
    const statusBar = [
      `<rect x="${num(innerL)}" y="${num(statusY)}" width="${num(innerW)}" height="28" fill="${ink.panelBg}" stroke="${ink.frame}" stroke-width="1"/>`,
      `<circle cx="${num(innerL + 14)}" cy="${num(statusY + 14)}" r="3.5" fill="${ink.ember}" class="anim-pulse"/>`,
      `<text x="${num(innerL + 25)}" y="${num(statusY + 17.5)}" font-family="${FONT_MONO}" font-size="8.6" font-weight="600" letter-spacing="0.06em" fill="${ink.strong}">STATUS: ONLINE · OPEN TO INTERNSHIPS</text>`
    ].join('');

    contentMarkup = bioSvg + pf.markup + commitBox + statusBar;
  } else {
    const pSize = 162;
    const px = innerR - pSize - 2;
    const py = pad + 52;
    const pf = portraitFrame(px, py, pSize, profile.dossier.caption);
    contentDefs += pf.defs;

    const leftW = px - innerL - 24;
    const bioLines = wrapWords(profile.dossier.bio, 64);
    const bioSvg = bioLines
      .slice(0, 3)
      .map(
        (line, i) =>
          `<text x="${num(innerL)}" y="${num(py + 18 + i * 21)}" font-family="${FONT_SANS}" font-size="14" font-weight="500" fill="${ink.strong}">${esc(line)}</text>`
      )
      .join('');

    const boxY = py + 76;
    const boxH = 72;
    const repoLabel = truncate(commit.repo, 38);
    const msgLabel = truncate(commit.message, 68);

    const commitBox = [
      `<rect x="${num(innerL)}" y="${num(boxY)}" width="${num(leftW)}" height="${num(boxH)}" fill="${ink.panelBg}" stroke="${ink.frame}" stroke-width="1"/>`,
      `<rect x="${num(innerL)}" y="${num(boxY)}" width="3" height="${num(boxH)}" fill="${ink.accent}"/>`,
      `<text x="${num(innerL + 13)}" y="${num(boxY + 19)}" font-family="${FONT_MONO}" font-size="9" font-weight="700" letter-spacing="0.10em" fill="${ink.accent}">LATEST PUBLIC COMMIT</text>`,
      `<text x="${num(innerL + leftW - 12)}" y="${num(boxY + 19)}" text-anchor="end" font-family="${FONT_MONO}" font-size="9" fill="${ink.muted}">${esc(commitDate)}</text>`,
      `<text x="${num(innerL + 13)}" y="${num(boxY + 40)}" font-family="${FONT_MONO}" font-size="11" font-weight="700" fill="${ink.strong}">${esc(repoLabel)}</text>`,
      `<rect x="${num(innerL + leftW - 70)}" y="${num(boxY + 27)}" width="58" height="17" fill="${ink.pillBg}" stroke="${ink.pillBorder}" stroke-width="1"/>`,
      `<text x="${num(innerL + leftW - 41)}" y="${num(boxY + 39)}" text-anchor="middle" font-family="${FONT_MONO}" font-size="9" font-weight="600" fill="${ink.accent}">${esc(commit.sha)}</text>`,
      `<text x="${num(innerL + 13)}" y="${num(boxY + 59)}" font-family="${FONT_MONO}" font-size="10" fill="${ink.text}">${esc(msgLabel)}</text>`
    ].join('');

    const statusY = boxY + boxH + 14;
    const statusBar = [
      `<rect x="${num(innerL)}" y="${num(statusY)}" width="${num(leftW)}" height="28" fill="${ink.panelBg}" stroke="${ink.frame}" stroke-width="1"/>`,
      `<circle cx="${num(innerL + 15)}" cy="${num(statusY + 14)}" r="3.5" fill="${ink.ember}" class="anim-pulse"/>`,
      `<text x="${num(innerL + 27)}" y="${num(statusY + 17.5)}" font-family="${FONT_MONO}" font-size="9.5" font-weight="600" letter-spacing="0.08em" fill="${ink.strong}">STATUS: ONLINE · OPEN TO FDE &amp; AI INTERNSHIPS</text>`
    ].join('');

    contentMarkup = bioSvg + commitBox + statusBar + pf.markup;
  }

  return svgDoc({
    w: W,
    h: H,
    label: `Dossier — ${profile.name} (${profile.handle})`,
    fonts: ['geist', 'mono'],
    defs: bg.defs + contentDefs,
    body: bg.markup + headerBar + contentMarkup
  });
}

// ============================================================================
// 7. STATS CARD (Live: 4 hard-shadowed Field Data tiles)
// ============================================================================
function renderStats(theme, mobile) {
  const ink = palette(theme);
  const { W, s } = frame(mobile);
  const pad = mobile ? 5 : 6;
  const gap = 14;
  const cols = mobile ? 2 : 4;
  const rows = mobile ? 2 : 1;
  const tileW = (W - pad * 2 - s - gap * (cols - 1)) / cols;
  const tileH = mobile ? 104 : 114;
  const H = pad * 2 + rows * tileH + (rows - 1) * gap + s;

  const stats = computeActivityStats(ACTIVITY.days);
  const contribTotal = Number.isFinite(ACTIVITY.total) ? ACTIVITY.total : stats.total;
  const publicRepos = Number.isFinite(ACTIVITY.publicRepos) ? ACTIVITY.publicRepos : 25;

  const cards = [
    {
      code: 'DATA 01',
      value: profile.statsStatic.apps.value,
      unit: profile.statsStatic.apps.unit,
      caption: profile.statsStatic.apps.caption,
      dotColor: ink.accent
    },
    {
      code: 'DATA 02',
      value: profile.statsStatic.cv.value,
      unit: profile.statsStatic.cv.unit,
      caption: profile.statsStatic.cv.caption,
      dotColor: ink.ember
    },
    {
      code: 'DATA 03',
      value: contribTotal.toLocaleString('en-US'),
      unit: 'CONTRIBUTIONS',
      caption: 'ROLLING 12-MONTH LOG',
      dotColor: ink.accent
    },
    {
      code: 'DATA 04',
      value: `${publicRepos}+`,
      unit: 'PUBLIC REPOS',
      caption: 'UNPAM · INFORMATICS',
      dotColor: ink.ember
    }
  ];

  const tileDitherUri = cardDitherPlate(theme, 96, 60, 'tile');
  const defs = [];
  const bodies = [];

  for (let i = 0; i < cards.length; i++) {
    const item = cards[i];
    const r = Math.floor(i / cols);
    const c = i % cols;
    const x = pad + c * (tileW + gap);
    const y = pad + r * (tileH + gap);

    const p = plate(ink, { x, y, w: tileW, h: tileH }, tileDitherUri, {
      s: mobile ? 4 : 4,
      id: `stat-${i}`,
      scrim: true,
      scrimInset: 6
    });
    defs.push(p.defs);

    const tx = x + 13;
    const valSize = item.value.length >= 6 ? (mobile ? 26 : 29) : (mobile ? 30 : 33);

    bodies.push(
      p.markup,
      `<text x="${num(tx)}" y="${num(y + 21)}" font-family="${FONT_MONO}" font-size="8.5" font-weight="600" letter-spacing="0.12em" fill="${ink.muted}">${esc(item.code)}</text>`,
      `<rect x="${num(x + tileW - 18)}" y="${num(y + 13)}" width="5" height="5" fill="${item.dotColor}" class="anim-pulse" style="animation-delay:${(i * 0.45).toFixed(2)}s"/>`,
      `<text x="${num(tx)}" y="${num(y + (mobile ? 58 : 63))}" font-family="${FONT_SANS}" font-size="${valSize}" font-weight="700" letter-spacing="-0.03em" fill="${ink.strong}">${esc(item.value)}</text>`,
      `<text x="${num(tx)}" y="${num(y + (mobile ? 77 : 83))}" font-family="${FONT_MONO}" font-size="9.5" font-weight="700" letter-spacing="0.08em" fill="${ink.accent}">${esc(item.unit)}</text>`,
      `<text x="${num(tx)}" y="${num(y + (mobile ? 93 : 100))}" font-family="${FONT_MONO}" font-size="${mobile ? 7.6 : 8.2}" letter-spacing="0.04em" fill="${ink.muted}">${esc(item.caption)}</text>`
    );
  }

  return svgDoc({
    w: W,
    h: H,
    label: `Field Data — ${cards.map((c) => `${c.value} ${c.unit}`).join(', ')}`,
    fonts: ['geist', 'mono'],
    defs: defs.join(''),
    body: bodies.join('')
  });
}

// ============================================================================
// 8. LANGUAGES CARD (Live: Bayer-dithered spectrum bar + 2-col/1-col rows)
// ============================================================================
function renderLanguages(theme, mobile) {
  const ink = palette(theme);
  const { W, s } = frame(mobile);
  const pad = mobile ? 5 : 6;
  const cw = W - pad * 2 - s;
  const innerL = pad + (mobile ? 13 : 20);
  const innerR = pad + cw - (mobile ? 13 : 20);
  const innerW = innerR - innerL;

  const langData = ACTIVITY.languages || { analyzedRepos: 0, items: [] };
  const items = Array.isArray(langData.items) ? langData.items : [];
  const primary = items[0] || { name: 'Python', pct: 0 };
  const snapshotDate = isoDateOnly(ACTIVITY.fetched);

  const cols = mobile ? 1 : 2;
  const rows = Math.ceil(items.length / cols);
  const rowH = mobile ? 34 : 38;
  const rowGap = mobile ? 8 : 10;

  const headerY = pad + (mobile ? 22 : 25);
  const calloutY = headerY + (mobile ? 32 : 34);
  const barY = calloutY + (mobile ? 12 : 14);
  const barH = mobile ? 16 : 18;
  const gridY = barY + barH + (mobile ? 18 : 20);
  const gridH = rows * rowH + Math.max(0, rows - 1) * rowGap;
  const footerRailY = gridY + gridH + 12;
  const footerTextY = footerRailY + (mobile ? 16 : 17);
  const ch = footerTextY + (mobile ? 14 : 15) - pad;
  const H = ch + pad * 2 + s;

  const ditherUri = cardDitherPlate(
    theme,
    mobile ? 150 : 240,
    mobile ? 140 : 100,
    'card'
  );
  const bg = plate(ink, { x: pad, y: pad, w: cw, h: ch }, ditherUri, {
    s,
    id: 'lang-plate',
    scrim: true,
    scrimInset: mobile ? 7 : 10
  });

  const spectrumUri = languageSpectrumBarUri(items, theme, 260, 16);

  const headerBar = [
    `<rect x="${num(innerL)}" y="${num(headerY - 7.5)}" width="8" height="8" fill="${ink.accent}"/>`,
    `<text x="${num(innerL + 14)}" y="${num(headerY)}" font-family="${FONT_MONO}" font-size="${mobile ? 8.5 : 10}" font-weight="700" letter-spacing="0.10em" fill="${ink.strong}">LANGUAGE TELEMETRY</text>`,
    `<text x="${num(innerR)}" y="${num(headerY)}" text-anchor="end" font-family="${FONT_MONO}" font-size="${mobile ? 7.8 : 9.2}" letter-spacing="0.06em" fill="${ink.muted}">${langData.analyzedRepos} REPOS · ${esc(snapshotDate)}</text>`,
    rail(ink, headerY + 12, innerL, innerR)
  ].join('');

  const callout = [
    `<text x="${num(innerL)}" y="${num(calloutY)}" font-family="${FONT_MONO}" font-size="${mobile ? 9.5 : 10.5}" font-weight="700" letter-spacing="0.08em" fill="${ink.accent}">PRIMARY: ${esc(primary.name.toUpperCase())} (${primary.pct.toFixed(1)}%)</text>`,
    `<text x="${num(innerR)}" y="${num(calloutY)}" text-anchor="end" font-family="${FONT_MONO}" font-size="${mobile ? 8.2 : 9.2}" fill="${ink.muted}">${items.length} LANGUAGES TRACKED</text>`
  ].join('');

  const spectrumBar = [
    `<rect x="${num(innerL + 2)}" y="${num(barY + 2)}" width="${num(innerW)}" height="${num(barH)}" fill="${ink.shadow}"/>`,
    `<image href="${spectrumUri}" x="${num(innerL)}" y="${num(barY)}" width="${num(innerW)}" height="${num(barH)}" preserveAspectRatio="none" style="image-rendering:pixelated"/>`,
    `<rect x="${num(innerL)}" y="${num(barY)}" width="${num(innerW)}" height="${num(barH)}" fill="none" stroke="${ink.outline}" stroke-width="1"/>`
  ].join('');

  const colGap = 22;
  const colW = cols === 1 ? innerW : (innerW - colGap) / 2;
  const rowSvg = [];

  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    const r = Math.floor(i / cols);
    const c = i % cols;
    const rx = innerL + c * (colW + colGap);
    const ry = gridY + r * (rowH + rowGap);
    const colColor = theme === 'light' ? it.colorLight : it.colorDark;
    const repoTxt = `${it.repoCount} ${it.repoCount === 1 ? 'repo' : 'repos'}`;
    const trackW = colW - 20;
    const fillW = Math.max(4, Math.round((trackW * Math.min(100, it.pct)) / 100));

    rowSvg.push(
      `<rect x="${num(rx)}" y="${num(ry)}" width="${num(colW)}" height="${num(rowH)}" fill="${ink.tileBg}" stroke="${ink.tileBorder}" stroke-width="1"/>`,
      `<rect x="${num(rx + 10)}" y="${num(ry + 9)}" width="10" height="10" fill="${colColor}"/>`,
      `<text x="${num(rx + 27)}" y="${num(ry + 18)}" font-family="${FONT_SANS}" font-size="${mobile ? 11.5 : 12}" font-weight="700" fill="${ink.strong}">${esc(it.name)}</text>`,
      `<text x="${num(rx + colW - 62)}" y="${num(ry + 17.5)}" text-anchor="end" font-family="${FONT_MONO}" font-size="${mobile ? 8.5 : 9.2}" fill="${ink.muted}">${esc(repoTxt)}</text>`,
      `<text x="${num(rx + colW - 10)}" y="${num(ry + 18)}" text-anchor="end" font-family="${FONT_MONO}" font-size="${mobile ? 10.5 : 11}" font-weight="700" fill="${ink.strong}">${it.pct.toFixed(1)}%</text>`,
      `<rect x="${num(rx + 10)}" y="${num(ry + rowH - 9)}" width="${num(trackW)}" height="4" fill="${ink.divider}"/>`,
      `<rect x="${num(rx + 10)}" y="${num(ry + rowH - 9)}" width="${num(fillW)}" height="4" fill="${colColor}"/>`
    );
  }

  const footerText = mobile
    ? 'WEIGHTED BY OWNED REPOS · NOISE FILTERED'
    : 'WEIGHTED ACROSS OWNED REPOS · VENDORED & NOTEBOOK NOISE FILTERED';

  const footerBar = [
    rail(ink, footerRailY, innerL, innerR),
    `<text x="${num(innerL)}" y="${num(footerTextY)}" font-family="${FONT_MONO}" font-size="${mobile ? 7.8 : 8.8}" letter-spacing="0.06em" fill="${ink.muted}">${esc(footerText)}</text>`
  ].join('');

  return svgDoc({
    w: W,
    h: H,
    label: `Most Used Languages — ${items.map((i) => `${i.name} ${i.pct}%`).join(', ')}`,
    fonts: ['geist', 'mono'],
    defs: bg.defs,
    body: bg.markup + headerBar + callout + spectrumBar + rowSvg.join('') + footerBar
  });
}

// ============================================================================
// 9. HEATMAP CARD (Live: Bencho Neon Thermal Metaball Heatmap)
// ============================================================================
function renderHeatmap(theme, mobile) {
  const ink = palette(theme);
  const { W, s } = frame(mobile);
  const pad = mobile ? 5 : 6;
  const cw = W - pad * 2 - s;
  const innerL = pad + (mobile ? 13 : 20);
  const innerR = pad + cw - (mobile ? 13 : 20);
  const innerW = innerR - innerL;

  const range = mobile ? '16w' : '52w';
  const stats = computeActivityStats(ACTIVITY.days);
  const total = Number.isFinite(ACTIVITY.total) ? ACTIVITY.total : stats.total;
  const activeDays = Number.isFinite(ACTIVITY.activeDays) ? ACTIVITY.activeDays : stats.activeDays;
  const bestStreak = Number.isFinite(ACTIVITY.bestStreak) ? ACTIVITY.bestStreak : stats.bestStreak;

  const hm = renderThermalHeatmapRgba(ACTIVITY.days, { range, theme });
  const hmUri = toDataUri(hm.width, hm.height, hm.rgba);
  const peakDay = ACTIVITY.peakDay || hm.peakDay || stats.peakDay;

  const headerY = pad + (mobile ? 22 : 25);
  const metricsY = headerY + (mobile ? 24 : 26);
  const metricsH = mobile ? 46 : 50;

  // Heatmap frame placement with left weekday gutter and top month label gutter
  const weekdayGutter = mobile ? 26 : 30;
  const monthGutter = 18;
  const mapX = innerL + weekdayGutter;
  const mapW = innerW - weekdayGutter;
  const mapH = Math.round((mapW * hm.height) / hm.width);
  const mapTopY = metricsY + metricsH + (mobile ? 16 : 18);
  const imgY = mapTopY + monthGutter;

  const legendRailY = imgY + mapH + 14;
  const legendY = legendRailY + (mobile ? 17 : 18);
  const ch = legendY + (mobile ? 16 : 16) - pad;
  const H = ch + pad * 2 + s;

  const ditherUri = cardDitherPlate(
    theme,
    mobile ? 150 : 240,
    mobile ? 140 : 100,
    'card'
  );
  const bg = plate(ink, { x: pad, y: pad, w: cw, h: ch }, ditherUri, {
    s,
    id: 'hm-plate',
    scrim: true,
    scrimInset: mobile ? 7 : 10
  });

  const hmScan = scanBeam(ink, { x: mapX, y: imgY, w: mapW, h: mapH }, {
    dur: '9.5s',
    begin: '1s',
    id: 'hm-scan'
  });

  const headerBar = [
    `<rect x="${num(innerL)}" y="${num(headerY - 7.5)}" width="8" height="8" fill="${ink.accent}"/>`,
    `<text x="${num(innerL + 14)}" y="${num(headerY)}" font-family="${FONT_MONO}" font-size="${mobile ? 8.5 : 10}" font-weight="700" letter-spacing="0.10em" fill="${ink.strong}">THERMAL ACTIVITY — ${mobile ? '16 WEEKS' : '12 MONTHS'}</text>`,
    `<text x="${num(innerR)}" y="${num(headerY)}" text-anchor="end" font-family="${FONT_MONO}" font-size="${mobile ? 7.8 : 9.2}" letter-spacing="0.08em" fill="${ink.muted}">${mobile ? 'BENCHO NEON' : 'BENCHO NEON FIELD'}</text>`,
    rail(ink, headerY + 12, innerL, innerR)
  ].join('');

  // 3 bold metric columns
  const mColW = innerW / 3;
  const metricItems = [
    { val: total.toLocaleString('en-US'), label: 'CONTRIBUTIONS' },
    { val: String(activeDays), label: 'ACTIVE DAYS' },
    { val: `${bestStreak}D`, label: 'BEST STREAK' }
  ];
  const metricsSvg = [
    `<rect x="${num(innerL)}" y="${num(metricsY)}" width="${num(innerW)}" height="${num(metricsH)}" fill="${ink.panelBg}" stroke="${ink.frame}" stroke-width="1"/>`
  ];
  for (let i = 0; i < 3; i++) {
    const mx = innerL + i * mColW;
    if (i > 0) {
      metricsSvg.push(
        `<line x1="${num(mx)}" y1="${num(metricsY + 8)}" x2="${num(mx)}" y2="${num(metricsY + metricsH - 8)}" stroke="${ink.divider}" stroke-width="1"/>`
      );
    }
    metricsSvg.push(
      `<text x="${num(mx + 12)}" y="${num(metricsY + (mobile ? 23 : 26))}" font-family="${FONT_SANS}" font-size="${mobile ? 18 : 22}" font-weight="700" letter-spacing="-0.02em" fill="${ink.strong}">${esc(metricItems[i].val)}</text>`,
      `<text x="${num(mx + 12)}" y="${num(metricsY + (mobile ? 38 : 42))}" font-family="${FONT_MONO}" font-size="${mobile ? 7.6 : 8.8}" font-weight="600" letter-spacing="0.08em" fill="${ink.muted}">${esc(metricItems[i].label)}</text>`
    );
  }

  // Axis labels mapped from hm.padX / hm.padY / hm.cellPx to SVG viewport
  const scaleX = mapW / hm.width;
  const scaleY = mapH / hm.height;

  const monthLabelsSvg = hm.monthLabels.map((m) => {
    const lx = mapX + (hm.padX + (m.col + 0.5) * hm.cellPx) * scaleX;
    return `<text x="${num(lx)}" y="${num(imgY - 6)}" font-family="${FONT_MONO}" font-size="${mobile ? 8 : 8.8}" fill="${ink.muted}">${esc(m.label)}</text>`;
  });

  const weekdays = [
    { row: 1, label: 'Mon' },
    { row: 3, label: 'Wed' },
    { row: 5, label: 'Fri' }
  ];
  const weekdayLabelsSvg = weekdays.map((wd) => {
    const ly = imgY + (hm.padY + (wd.row + 0.5) * hm.cellPx) * scaleY + 3;
    return `<text x="${num(mapX - 6)}" y="${num(ly)}" text-anchor="end" font-family="${FONT_MONO}" font-size="${mobile ? 7.8 : 8.6}" fill="${ink.muted}">${wd.label}</text>`;
  });

  // Smooth scaling (NO image-rendering:pixelated) so Bencho Neon metaballs stay lush
  const mapMarkup = [
    `<rect x="${num(mapX + 2)}" y="${num(imgY + 2)}" width="${num(mapW)}" height="${num(mapH)}" fill="${ink.shadow}"/>`,
    `<rect x="${num(mapX)}" y="${num(imgY)}" width="${num(mapW)}" height="${num(mapH)}" fill="${ink.heatmapWell}"/>`,
    `<image href="${hmUri}" x="${num(mapX)}" y="${num(imgY)}" width="${num(mapW)}" height="${num(mapH)}" preserveAspectRatio="none"/>`,
    hmScan.markup,
    `<rect x="${num(mapX)}" y="${num(imgY)}" width="${num(mapW)}" height="${num(mapH)}" fill="none" stroke="${ink.outline}" stroke-width="1"/>`
  ].join('');

  // Bottom thermal legend + Peak Day readout
  const zeroDot = theme === 'light' ? '#ABA59A' : '#AEB3BD';
  const legendSteps = [
    { color: zeroDot, label: '0' },
    { color: '#2262E2', label: 'LOW' },
    { color: '#68D0FF', label: 'MID' },
    { color: '#FFB24A', label: '' },
    { color: '#FF286E', label: 'PEAK' }
  ];

  let lx = innerL;
  const legendSvg = [rail(ink, legendRailY, innerL, innerR)];
  for (const st of legendSteps) {
    legendSvg.push(
      `<circle cx="${num(lx + 4)}" cy="${num(legendY - 3)}" r="4" fill="${st.color}"/>`
    );
    lx += 11;
    if (st.label) {
      legendSvg.push(
        `<text x="${num(lx)}" y="${num(legendY)}" font-family="${FONT_MONO}" font-size="${mobile ? 7.8 : 8.5}" font-weight="600" letter-spacing="0.06em" fill="${ink.muted}">${st.label}</text>`
      );
      lx += st.label.length * (mobile ? 5.6 : 6.2) + (mobile ? 8 : 11);
    } else {
      lx += 4;
    }
  }

  const peakLabel = peakDay
    ? `PEAK: ${peakDay.count} ON ${peakDay.date}`
    : 'PEAK: —';

  legendSvg.push(
    `<text x="${num(innerR)}" y="${num(legendY)}" text-anchor="end" font-family="${FONT_MONO}" font-size="${mobile ? 7.8 : 8.8}" font-weight="700" letter-spacing="0.06em" fill="${ink.accent}">${esc(peakLabel)}</text>`
  );

  return svgDoc({
    w: W,
    h: H,
    label: `Thermal Activity Heatmap — ${total} contributions, ${activeDays} active days, ${bestStreak} day best streak`,
    fonts: ['geist', 'mono'],
    defs: bg.defs + hmScan.defs,
    body:
      bg.markup +
      headerBar +
      metricsSvg.join('') +
      monthLabelsSvg.join('') +
      weekdayLabelsSvg.join('') +
      mapMarkup +
      legendSvg.join('')
  });
}

// ============================================================================
// README.md GENERATOR
// ============================================================================
function pictureTag({ base, name, alt, width = '100%' }) {
  return [
    `<picture>`,
    `  <source media="(prefers-color-scheme: dark) and (min-width: 1012px)" srcset="${base}/${name}-dark.svg" />`,
    `  <source media="(prefers-color-scheme: light) and (min-width: 1012px)" srcset="${base}/${name}-light.svg" />`,
    `  <source media="(prefers-color-scheme: dark)" srcset="${base}/${name}-dark-mobile.svg" />`,
    `  <img src="${base}/${name}-light-mobile.svg" alt="${alt}" width="${width}" />`,
    `</picture>`
  ].join('\n');
}

function commPictureTag(comm) {
  return [
    `<a href="${comm.href}">`,
    `<picture>`,
    `  <source media="(prefers-color-scheme: dark)" srcset="assets/svg/comm-${comm.key}-dark.svg" />`,
    `  <img src="assets/svg/comm-${comm.key}-light.svg" alt="${comm.label}: ${comm.display}" width="188" />`,
    `</picture>`,
    `</a>`
  ].join('\n');
}

function buildReadme() {
  const sections = [
    `<div align="center">`,
    ``,
    `<a href="https://raihanmeilano.vercel.app">`,
    pictureTag({
      base: 'assets/svg',
      name: 'hero',
      alt: `${profile.name} — ${profile.headline}`
    }),
    `</a>`,
    ``,
    `<a href="https://raihanmeilano.vercel.app">`,
    pictureTag({
      base: LIVE_BASE,
      name: 'record',
      alt: `Dossier — ${profile.name} (${profile.handle})`
    }),
    `</a>`,
    ``,
    pictureTag({
      base: LIVE_BASE,
      name: 'stats',
      alt: 'Field Data — Shipped Apps, Edge CV mAP50, Contributions, and Public Repos'
    }),
    ``,
    pictureTag({
      base: 'assets/svg',
      name: 'header-loadout',
      alt: '01 — Loadout'
    }),
    ``,
    pictureTag({
      base: 'assets/svg',
      name: 'loadout',
      alt: 'Loadout — 30 Technical Items Equipped'
    }),
    ``,
    pictureTag({
      base: 'assets/svg',
      name: 'header-languages',
      alt: '02 — Most Used Languages'
    }),
    ``,
    `<a href="https://github.com/${profile.handle}">`,
    pictureTag({
      base: LIVE_BASE,
      name: 'languages',
      alt: 'Most Used Languages — Live GitHub Telemetry'
    }),
    `</a>`,
    ``,
    pictureTag({
      base: 'assets/svg',
      name: 'header-heatmap',
      alt: '03 — Thermal Activity'
    }),
    ``,
    `<a href="https://github.com/${profile.handle}">`,
    pictureTag({
      base: LIVE_BASE,
      name: 'heatmap',
      alt: 'Thermal Activity — Bencho Neon Contribution Heatmap'
    }),
    `</a>`,
    ``,
    pictureTag({
      base: 'assets/svg',
      name: 'header-comms',
      alt: '04 — Comms'
    }),
    ``,
    `<p align="center">`,
    profile.comms.map(commPictureTag).join('&nbsp;\n'),
    `</p>`,
    ``,
    pictureTag({
      base: 'assets/svg',
      name: 'footer',
      alt: `${profile.footer.title} — ${profile.footer.subtitle}`
    }),
    ``,
    `</div>`,
    ``
  ];

  return sections.join('\n');
}

// ============================================================================
// MAIN
// ============================================================================
function writeCardVariants(dir, name, renderFn) {
  const variants = [
    { suffix: 'dark', theme: 'dark', mobile: false },
    { suffix: 'light', theme: 'light', mobile: false },
    { suffix: 'dark-mobile', theme: 'dark', mobile: true },
    { suffix: 'light-mobile', theme: 'light', mobile: true }
  ];
  let count = 0;
  for (const v of variants) {
    const svg = renderFn(v.theme, v.mobile);
    writeFileSync(join(dir, `${name}-${v.suffix}.svg`), svg, 'utf8');
    count += 1;
  }
  return count;
}

function main() {
  mkdirSync(STATIC_DIR, { recursive: true });
  mkdirSync(LIVE_DIR, { recursive: true });

  let staticCount = 0;
  let liveCount = 0;

  // Static cards -> assets/svg/
  staticCount += writeCardVariants(STATIC_DIR, 'hero', renderHero);
  staticCount += writeCardVariants(STATIC_DIR, 'header-loadout', (t, m) =>
    renderSectionHeader('01', 'Loadout', 'STACK', t, m)
  );
  staticCount += writeCardVariants(STATIC_DIR, 'header-languages', (t, m) =>
    renderSectionHeader('02', 'Most Used Languages', 'TELEMETRY', t, m)
  );
  staticCount += writeCardVariants(STATIC_DIR, 'header-heatmap', (t, m) =>
    renderSectionHeader('03', 'Thermal Activity', 'LIVE LOG', t, m)
  );
  staticCount += writeCardVariants(STATIC_DIR, 'header-comms', (t, m) =>
    renderSectionHeader('04', 'Comms', 'LINKS', t, m)
  );
  staticCount += writeCardVariants(STATIC_DIR, 'loadout', renderLoadout);
  staticCount += writeCardVariants(STATIC_DIR, 'footer', renderFooter);

  for (const comm of profile.comms) {
    for (const theme of ['dark', 'light']) {
      writeFileSync(
        join(STATIC_DIR, `comm-${comm.key}-${theme}.svg`),
        renderCommCard(comm, theme),
        'utf8'
      );
      staticCount += 1;
    }
  }

  // Live cards -> live/
  liveCount += writeCardVariants(LIVE_DIR, 'record', renderRecord);
  liveCount += writeCardVariants(LIVE_DIR, 'stats', renderStats);
  liveCount += writeCardVariants(LIVE_DIR, 'languages', renderLanguages);
  liveCount += writeCardVariants(LIVE_DIR, 'heatmap', renderHeatmap);

  // Rewrite README.md
  writeFileSync(join(ROOT, 'README.md'), buildReadme(), 'utf8');

  console.log(`Rendered ${staticCount} static SVGs -> assets/svg/`);
  console.log(`Rendered ${liveCount} live SVGs   -> live/`);
  console.log(`Updated README.md`);
}

main();
