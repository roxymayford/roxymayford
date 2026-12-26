import { fontFacesCss } from './fonts.mjs';
import { BAYER_8 } from './bayer.mjs';
import { toDataUri } from './png.mjs';

export const FONT_SANS = "'Geist', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
export const FONT_SERIF = "'Instrument Serif', Georgia, 'Times New Roman', serif";
export const FONT_MONO = "'Geist Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, monospace";

export const PALETTES = {
  dark: {
    name: 'dark',
    paper: '#081030',
    ground: '#07080F',
    shadow: '#02040C',
    outline: '#F2F1EE',
    frame: 'rgba(242,241,238,0.28)',
    rail: '#5AB9FC',
    text: '#C8D0E0',
    strong: '#F2F1EE',
    muted: '#96A0B5',
    block: '#F2F1EE',
    blockInk: '#07080F',
    accent: '#5AB9FC',
    cobalt: '#1332D6',
    warm: '#E8B49A',
    ember: '#EB6438',
    scrim: 'rgba(8,16,48,0.86)',
    panelBg: 'rgba(7,8,15,0.72)',
    tileBg: 'rgba(7,8,15,0.78)',
    tileBorder: 'rgba(242,241,238,0.22)',
    pillBg: 'rgba(19,50,214,0.28)',
    pillBorder: 'rgba(90,185,252,0.50)',
    divider: 'rgba(242,241,238,0.16)',
    heatmapWell: '#0E1320'
  },
  light: {
    name: 'light',
    paper: '#EDE6D7',
    ground: '#EDE6D7',
    shadow: '#081030',
    outline: '#081030',
    frame: 'rgba(8,16,48,0.32)',
    rail: '#1332D6',
    text: '#232D4A',
    strong: '#081030',
    muted: '#4B546B',
    block: '#081030',
    blockInk: '#EDE6D7',
    accent: '#1332D6',
    cobalt: '#1332D6',
    warm: '#C85028',
    ember: '#EB6438',
    scrim: 'rgba(237,230,215,0.90)',
    panelBg: 'rgba(237,230,215,0.88)',
    tileBg: 'rgba(244,239,228,0.92)',
    tileBorder: 'rgba(8,16,48,0.26)',
    pillBg: 'rgba(19,50,214,0.10)',
    pillBorder: 'rgba(19,50,214,0.44)',
    divider: 'rgba(8,16,48,0.16)',
    heatmapWell: '#E5DFD3'
  }
};

export function palette(theme) {
  return theme === 'light' ? PALETTES.light : PALETTES.dark;
}

export function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function num(n) {
  if (!Number.isFinite(n)) return '0';
  const r = Math.round(n * 100) / 100;
  return Object.is(r, -0) ? '0' : String(r);
}

export function truncate(str, maxChars) {
  const s = String(str ?? '').trim();
  if (s.length <= maxChars) return s;
  return `${s.slice(0, Math.max(1, maxChars - 1)).trimEnd()}…`;
}

export function frame(mobile) {
  return {
    W: mobile ? 400 : 800,
    pad: mobile ? 14 : 20,
    s: mobile ? 4 : 5
  };
}

/**
 * Renders a Bayer-dithered hard-shadowed architectural plate with crisp outer border
 * and optional calm center scrim for >= 7:1 text contrast.
 */
export function plate(
  ink,
  rect,
  ditherDataUri,
  { s = 5, id = 'plate', scrim = true, scrimInset = 10, borderWidth = 1.25 } = {}
) {
  const { x, y, w, h } = rect;
  const clipId = `${id}-clip`;
  const defs = `<clipPath id="${clipId}"><rect x="${num(x)}" y="${num(y)}" width="${num(w)}" height="${num(h)}"/></clipPath>`;

  const scrimMarkup = scrim
    ? `<rect x="${num(x + scrimInset)}" y="${num(y + scrimInset)}" width="${num(Math.max(0, w - scrimInset * 2))}" height="${num(Math.max(0, h - scrimInset * 2))}" fill="${ink.scrim}"${scrimInset >= 7 ? ` stroke="${ink.divider}" stroke-width="0.75"` : ''}/>`
    : '';

  const markup = [
    `<rect x="${num(x + s)}" y="${num(y + s)}" width="${num(w)}" height="${num(h)}" fill="${ink.shadow}"/>`,
    `<g clip-path="url(#${clipId})">`,
    `<rect x="${num(x)}" y="${num(y)}" width="${num(w)}" height="${num(h)}" fill="${ink.paper}"/>`,
    ditherDataUri
      ? `<image href="${ditherDataUri}" x="${num(x)}" y="${num(y)}" width="${num(w)}" height="${num(h)}" preserveAspectRatio="none" style="image-rendering:pixelated"/>`
      : '',
    scrimMarkup,
    `</g>`,
    `<rect x="${num(x)}" y="${num(y)}" width="${num(w)}" height="${num(h)}" fill="none" stroke="${ink.outline}" stroke-width="${num(borderWidth)}"/>`
  ].join('');

  return { defs, markup };
}

/**
 * Swiss architectural hairline + Bayer 3-dot rhythm cluster.
 */
export function rail(ink, y, x1, x2) {
  const span = x2 - x1;
  if (span <= 24) {
    return `<line x1="${num(x1)}" y1="${num(y)}" x2="${num(x2)}" y2="${num(y)}" stroke="${ink.frame}" stroke-width="1"/>`;
  }
  const lx = x1;
  const rx = x2 - 14;
  return [
    `<g>`,
    `<rect x="${num(lx)}" y="${num(y - 1.5)}" width="3" height="3" fill="${ink.rail}"/>`,
    `<rect x="${num(lx + 5)}" y="${num(y - 1.5)}" width="3" height="3" fill="${ink.rail}" opacity="0.62"/>`,
    `<rect x="${num(lx + 10)}" y="${num(y - 1.5)}" width="3" height="3" fill="${ink.frame}"/>`,
    `<line x1="${num(lx + 18)}" y1="${num(y)}" x2="${num(rx - 6)}" y2="${num(y)}" stroke="${ink.frame}" stroke-width="1"/>`,
    `<rect x="${num(rx)}" y="${num(y - 1.5)}" width="3" height="3" fill="${ink.frame}"/>`,
    `<rect x="${num(rx + 5)}" y="${num(y - 1.5)}" width="3" height="3" fill="${ink.rail}" opacity="0.62"/>`,
    `<rect x="${num(rx + 10)}" y="${num(y - 1.5)}" width="3" height="3" fill="${ink.rail}"/>`,
    `</g>`
  ].join('');
}

/**
 * Renders a normalized currentColor icon inside a nested <svg> so color inherits reliably
 * across Chromium, Safari, Firefox, and GitHub Camo.
 */
export function renderIcon(iconObj, x, y, size, color) {
  if (!iconObj || !iconObj.body) return '';
  return `<svg x="${num(x)}" y="${num(y)}" width="${num(size)}" height="${num(size)}" viewBox="${esc(iconObj.viewBox || '0 0 24 24')}" preserveAspectRatio="xMidYMid meet" style="color:${color}">${iconObj.body}</svg>`;
}

/**
 * Subtle vertical scanning beam clipped to rect.
 */
export function scanBeam(ink, rect, { dur = '7.5s', begin = '0s', id = 'scan' } = {}) {
  const { x, y, w, h } = rect;
  const gradId = `${id}-grad`;
  const clipId = `${id}-clip`;
  const beamH = 18;
  const defs = [
    `<clipPath id="${clipId}"><rect x="${num(x)}" y="${num(y)}" width="${num(w)}" height="${num(h)}"/></clipPath>`,
    `<linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1">`,
    `<stop offset="0%" stop-color="${ink.accent}" stop-opacity="0"/>`,
    `<stop offset="55%" stop-color="${ink.accent}" stop-opacity="${ink.name === 'light' ? '0.16' : '0.22'}"/>`,
    `<stop offset="100%" stop-color="${ink.accent}" stop-opacity="0"/>`,
    `</linearGradient>`
  ].join('');

  const markup = [
    `<g clip-path="url(#${clipId})" class="anim-scan">`,
    `<rect x="${num(x)}" y="${num(y - beamH)}" width="${num(w)}" height="${beamH}" fill="url(#${gradId})">`,
    `<animate attributeName="y" from="${num(y - beamH)}" to="${num(y + h)}" dur="${dur}" begin="${begin}" repeatCount="indefinite"/>`,
    `</rect>`,
    `</g>`
  ].join('');

  return { defs, markup };
}

/**
 * Bold Geist display heading with a crisp, restrained horizontal glitch-tear slice.
 * Primary heading is always static and crisp; glitch slices stay hidden except for a brief
 * 160ms micro-tear once per 7s cycle.
 */
export function glitchHeading(text, { x, y, fontSize, ink, id = 'gh', anchor = 'middle' }) {
  const topH = Math.round(fontSize * 0.44);
  const botH = Math.round(fontSize * 0.36);
  const defs = [
    `<clipPath id="${id}-t"><rect x="0" y="${num(y - fontSize)}" width="900" height="${num(topH)}"/></clipPath>`,
    `<clipPath id="${id}-b"><rect x="0" y="${num(y - fontSize + topH + 3)}" width="900" height="${num(botH)}"/></clipPath>`
  ].join('');

  const attrs = `x="${num(x)}" y="${num(y)}" text-anchor="${anchor}" font-family="${FONT_SANS}" font-size="${num(fontSize)}" font-weight="700" letter-spacing="-0.03em"`;

  const markup = [
    `<text ${attrs} fill="${ink.strong}">${esc(text)}</text>`,
    `<text ${attrs} fill="${ink.accent}" clip-path="url(#${id}-t)" class="anim-glitch anim-glitch-a" aria-hidden="true">${esc(text)}</text>`,
    `<text ${attrs} fill="${ink.ember}" clip-path="url(#${id}-b)" class="anim-glitch anim-glitch-b" aria-hidden="true">${esc(text)}</text>`
  ].join('');

  return { defs, markup };
}

/**
 * Safari/Camo-safe cycling typewriter using <mask> (never zero-width <clipPath>).
 * Base static state renders line 0 at full width so t=0 screenshots and reduced-motion
 * viewers always see clean, readable copy.
 */
export function typewriterMask(
  lines,
  { x, y, maxW, fontSize = 11, ink, id = 'tw', cycleSec = 15 }
) {
  const safeLines = Array.isArray(lines) && lines.length > 0 ? lines : [''];
  const n = safeLines.length;
  const defs = [];
  const groups = [];

  for (let i = 0; i < n; i++) {
    const maskId = `${id}-m-${i}`;
    // Each line occupies 1/n of the cycle. Line 0 starts already visible at t=0.
    const startFrac = i / n;
    const endFrac = (i + 1) / n;
    const keyTimes = [];
    const values = [];

    if (i === 0) {
      // Visible from t=0 -> fade/wipe out near end of slot 0 -> reappear right before cycle wraps
      const holdEnd = Number((endFrac - 0.04).toFixed(4));
      const hideAt = Number(endFrac.toFixed(4));
      const preWrap = Number(Math.max(hideAt + 0.01, 0.96).toFixed(4));
      keyTimes.push(0, holdEnd, hideAt, preWrap, 1);
      values.push(maxW, maxW, 0, 0, maxW);
    } else {
      const revealDone = Number((startFrac + 0.07).toFixed(4));
      const holdEnd = Number((endFrac - 0.03).toFixed(4));
      const hideAt = Number(Math.min(1, endFrac).toFixed(4));
      keyTimes.push(0, Number(startFrac.toFixed(4)), revealDone, holdEnd, hideAt);
      values.push(0, 0, maxW, maxW, 0);
      if (hideAt < 1) {
        keyTimes.push(1);
        values.push(0);
      }
    }

    const initialW = i === 0 ? maxW : 0;

    defs.push(
      `<mask id="${maskId}">` +
      `<rect x="${num(x - 2)}" y="${num(y - fontSize - 4)}" width="${num(initialW)}" height="${num(fontSize + 10)}" fill="#ffffff">` +
      `<animate attributeName="width" values="${values.map(num).join(';')}" keyTimes="${keyTimes.join(';')}" dur="${cycleSec}s" repeatCount="indefinite"/>` +
      `</rect>` +
      `</mask>`
    );

    groups.push(
      `<text x="${num(x)}" y="${num(y)}" mask="url(#${maskId})" font-family="${FONT_MONO}" font-size="${num(fontSize)}" fill="${ink.strong}">${esc(safeLines[i])}</text>`
    );
  }

  return { defs: defs.join(''), markup: groups.join('') };
}

function hexToRgb(hex) {
  const clean = String(hex).replace('#', '');
  const full = clean.length === 3
    ? clean.split('').map((c) => c + c).join('')
    : clean;
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/**
 * Generates an 8x8 Bayer-dithered horizontal segmented spectrum bar PNG data URI
 * for the Most Used Languages card.
 */
export function languageSpectrumBarUri(items, theme, width = 260, height = 16) {
  const isLight = theme === 'light';
  const rgba = new Uint8Array(width * height * 4);
  const bgRgb = isLight ? [222, 214, 198] : [14, 20, 42];
  const sepRgb = isLight ? [237, 230, 215] : [8, 16, 48];
  const hiRgb = isLight ? [8, 16, 48] : [242, 241, 238];

  const totalPct = items.reduce((acc, it) => acc + (Number(it.pct) || 0), 0) || 100;
  const segments = [];
  let cursor = 0;

  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    const frac = (Number(it.pct) || 0) / totalPct;
    const next = i === items.length - 1 ? width : Math.round(cursor + frac * width);
    const colHex = isLight ? it.colorLight : it.colorDark;
    segments.push({
      start: cursor,
      end: Math.max(cursor + 1, Math.min(width, next)),
      rgb: hexToRgb(colHex || '#5AB9FC')
    });
    cursor = next;
  }

  for (let y = 0; y < height; y++) {
    const by = (y & 7) << 3;
    const v = (y + 0.5) / height;
    const row = y * width;

    for (let x = 0; x < width; x++) {
      const threshold = BAYER_8[by + (x & 7)];
      let seg = null;
      let isDivider = false;

      for (let s = 0; s < segments.length; s++) {
        if (x >= segments[s].start && x < segments[s].end) {
          seg = segments[s];
          if (s > 0 && x === segments[s].start) isDivider = true;
          break;
        }
      }

      let rgb = bgRgb;
      if (isDivider) {
        rgb = sepRgb;
      } else if (seg) {
        // Subtle 8x8 Bayer ordered halftone highlight at top rim & shadow at bottom rim
        const segW = Math.max(1, seg.end - seg.start);
        const uSeg = (x - seg.start) / segW;
        const topShimmer = (1 - v) * 0.24 + (1 - uSeg) * 0.08;
        const botShade = v * 0.26;
        if (topShimmer > threshold + 0.14) {
          rgb = [
            Math.round(seg.rgb[0] * 0.72 + hiRgb[0] * 0.28),
            Math.round(seg.rgb[1] * 0.72 + hiRgb[1] * 0.28),
            Math.round(seg.rgb[2] * 0.72 + hiRgb[2] * 0.28)
          ];
        } else if (botShade > threshold + 0.16) {
          rgb = [
            Math.round(seg.rgb[0] * 0.65 + bgRgb[0] * 0.35),
            Math.round(seg.rgb[1] * 0.65 + bgRgb[1] * 0.35),
            Math.round(seg.rgb[2] * 0.65 + bgRgb[2] * 0.35)
          ];
        } else {
          rgb = seg.rgb;
        }
      }

      const off = (row + x) << 2;
      rgba[off] = rgb[0];
      rgba[off + 1] = rgb[1];
      rgba[off + 2] = rgb[2];
      rgba[off + 3] = 255;
    }
  }

  return toDataUri(width, height, rgba);
}

/**
 * Wraps content into a complete standalone accessible SVG document with embedded WOFF2 fonts
 * and prefers-reduced-motion support.
 */
export function svgDoc({
  w,
  h,
  label,
  fonts = ['geist', 'mono'],
  defs = '',
  extraCss = '',
  body = ''
}) {
  const baseCss = [
    fontFacesCss(fonts),
    'text{text-rendering:geometricPrecision;}',
    '@keyframes pulseDot{0%,100%{opacity:1}50%{opacity:0.32}}',
    '@keyframes blinkCur{0%,49%{opacity:1}50%,100%{opacity:0}}',
    '@keyframes glitchA{0%,93%,100%{opacity:0;transform:translateX(0)}94%{opacity:0.85;transform:translateX(-2.5px)}96%{opacity:0.7;transform:translateX(2px)}97%{opacity:0;transform:translateX(0)}}',
    '@keyframes glitchB{0%,93%,100%{opacity:0;transform:translateX(0)}94.5%{opacity:0.8;transform:translateX(2.5px)}96.5%{opacity:0.65;transform:translateX(-2px)}97.5%{opacity:0;transform:translateX(0)}}',
    '.anim-pulse{animation:pulseDot 2.4s ease-in-out infinite;}',
    '.anim-cursor{animation:blinkCur 1.05s steps(1,end) infinite;}',
    '.anim-glitch{opacity:0;}',
    '.anim-glitch-a{animation:glitchA 7.2s steps(1,end) infinite;}',
    '.anim-glitch-b{animation:glitchB 7.2s steps(1,end) infinite;}',
    '@media (prefers-reduced-motion:reduce){.anim-pulse,.anim-cursor,.anim-glitch,.anim-scan{animation:none !important;}.anim-glitch{opacity:0 !important;}.anim-scan{display:none !important;}}',
    extraCss
  ].filter(Boolean).join('\n');

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${num(w)}" height="${num(h)}" viewBox="0 0 ${num(w)} ${num(h)}" role="img" aria-label="${esc(label)}">` +
    `<title>${esc(label)}</title>` +
    `<defs><style>${baseCss}</style>${defs}</defs>` +
    body +
    `</svg>\n`
  );
}
