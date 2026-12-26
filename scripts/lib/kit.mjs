import { fontFacesCss } from './fonts.mjs';
import { BAYER_8 } from './bayer.mjs';
import { toDataUri } from './png.mjs';

export const FONT_SANS = "'Geist', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
export const FONT_SERIF = "'Instrument Serif', Georgia, 'Times New Roman', serif";
export const FONT_MONO = "'Geist Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, monospace";

// Unified 100% raihanmeilano.vercel.app (porto-new) Electric Cobalt + Warm Dusk Sand palette.
// Light variant adjusts only the outer poster framing/shadow so vibrant Cobalt Bayer plates
// sit cleanly on GitHub's #ffffff background without breaking brand identity.
const SHARED_WEBSITE_TOKENS = {
  paper: '#081358',
  ground: '#07080F',
  strong: '#F7F6F2',
  text: 'rgba(247,246,242,0.88)',
  muted: 'rgba(247,246,242,0.72)',
  accent: '#5AB9FC',
  accentSoft: '#C7E8FF',
  cobalt: '#1332D6',
  warm: '#E8B49A',
  warmSoft: '#FFE5CE',
  ember: '#EB6438',
  hairline: 'rgba(247,246,242,0.24)',
  hairlineStrong: 'rgba(247,246,242,0.38)',
  rail: '#5AB9FC',
  block: '#F7F6F2',
  blockInk: '#07080F',
  cellBg: 'rgba(7,11,28,0.34)',
  cellBorder: 'rgba(247,246,242,0.22)',
  pillBg: 'rgba(11,24,82,0.78)',
  pillBorder: 'rgba(247,246,242,0.36)',
  readoutBg: 'rgba(7,11,28,0.88)',
  domeBg: '#070B1C',
  heatmapBorder: 'rgba(247,246,242,0.24)'
};

export const PALETTES = {
  dark: {
    name: 'dark',
    ...SHARED_WEBSITE_TOKENS,
    shadow: '#02040C',
    outline: 'rgba(247,246,242,0.22)',
    frame: 'rgba(247,246,242,0.24)',
    outerShadowOpacity: 0.55
  },
  light: {
    name: 'light',
    ...SHARED_WEBSITE_TOKENS,
    shadow: '#081030',
    outline: '#07080F',
    frame: 'rgba(247,246,242,0.28)',
    outerShadowOpacity: 0.22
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
    pad: mobile ? 18 : 28,
    s: mobile ? 3 : 4
  };
}

/**
 * Full-bleed 2px-radius Bayer dither poster plate — NO opaque flat center scrim hiding the dither!
 * Text legibility is achieved via calibrated porto-new FBM mood pairs + crisp dark text-shadow filter.
 */
export function ditherPlate(
  ink,
  rect,
  ditherDataUri,
  { id = 'plate', radius = 2, borderColor, borderWidth = 1, shadowOffset = 0 } = {}
) {
  const { x, y, w, h } = rect;
  const clipId = `${id}-clip`;
  const defs = `<clipPath id="${clipId}"><rect x="${num(x)}" y="${num(y)}" width="${num(w)}" height="${num(h)}" rx="${num(radius)}"/></clipPath>`;

  const s = shadowOffset || (ink.name === 'light' ? 3 : 0);
  const shadowRect = s > 0
    ? `<rect x="${num(x + s)}" y="${num(y + s)}" width="${num(w)}" height="${num(h)}" rx="${num(radius)}" fill="${ink.shadow}" opacity="${ink.outerShadowOpacity}"/>`
    : '';

  const stroke = borderColor ?? ink.outline;

  const markup = [
    shadowRect,
    `<g clip-path="url(#${clipId})">`,
    `<rect x="${num(x)}" y="${num(y)}" width="${num(w)}" height="${num(h)}" fill="${ink.paper}"/>`,
    ditherDataUri
      ? `<image href="${ditherDataUri}" x="${num(x)}" y="${num(y)}" width="${num(w)}" height="${num(h)}" preserveAspectRatio="none" style="image-rendering:pixelated"/>`
      : '',
    `</g>`,
    `<rect x="${num(x)}" y="${num(y)}" width="${num(w)}" height="${num(h)}" rx="${num(radius)}" fill="none" stroke="${stroke}" stroke-width="${num(borderWidth)}"/>`
  ].join('');

  return { defs, markup };
}

/**
 * Exact SVG port of porto-new/src/components/fx/Ruler.tsx:
 * Graduated major/mid/minor ticks, #5AB9FC active hairline fill, #F2F1EE needle marker,
 * and #070B1C/88% mono readout pill.
 */
export function swissRuler(
  ink,
  x,
  y,
  w,
  { progress = 0.25, readout = '', ticks = 48 } = {}
) {
  const clamped = Math.max(0.02, Math.min(0.98, progress));
  const activeW = w * clamped;
  const needleX = x + activeW;
  const parts = ['<g aria-hidden="true">'];

  if (readout) {
    const pillW = Math.min(w - 16, Math.max(96, readout.length * 6.8 + 18));
    const pillH = 20;
    const alignRight = clamped > 0.58;
    const pillX = alignRight
      ? Math.max(x, needleX - pillW - 8)
      : Math.min(x + w - pillW, needleX + 8);
    const pillY = y - pillH - 6;

    parts.push(
      `<rect x="${num(pillX)}" y="${num(pillY)}" width="${num(pillW)}" height="${num(pillH)}" rx="2" fill="${ink.readoutBg}" stroke="rgba(247,246,242,0.22)" stroke-width="0.75"/>`,
      `<text x="${num(pillX + pillW / 2)}" y="${num(pillY + 13.5)}" text-anchor="middle" font-family="${FONT_MONO}" font-size="9.5" letter-spacing="0.08em" fill="${ink.strong}">${esc(readout)}</text>`
    );
  }

  // Base hairline
  parts.push(
    `<line x1="${num(x)}" y1="${num(y)}" x2="${num(x + w)}" y2="${num(y)}" stroke="rgba(242,241,238,0.24)" stroke-width="1"/>`
  );

  // Graduated ticks
  for (let i = 0; i <= ticks; i++) {
    const tx = x + (i / ticks) * w;
    const isMajor = i % 8 === 0;
    const isMid = i % 4 === 0 && !isMajor;
    const th = isMajor ? 11 : isMid ? 7.5 : 4.5;
    const op = isMajor ? 0.58 : 0.28;
    parts.push(
      `<line x1="${num(tx)}" y1="${num(y)}" x2="${num(tx)}" y2="${num(y + th)}" stroke="#F2F1EE" stroke-width="0.9" opacity="${op}"/>`
    );
  }

  // Active #5AB9FC hairline fill + tall #F2F1EE needle
  parts.push(
    `<line x1="${num(x)}" y1="${num(y)}" x2="${num(needleX)}" y2="${num(y)}" stroke="#5AB9FC" stroke-width="1.2"/>`,
    `<line x1="${num(needleX)}" y1="${num(y - 5)}" x2="${num(needleX)}" y2="${num(y + 18)}" stroke="#F2F1EE" stroke-width="1.5"/>`,
    '</g>'
  );

  return parts.join('');
}

/**
 * Exact SVG port of porto-new .dither-action-btn (2px sharp corners).
 */
export function actionBtn(
  ink,
  x,
  y,
  w,
  h,
  label,
  { primary = false, fontSize = 10.5 } = {}
) {
  const bg = primary ? '#F7F6F2' : ink.pillBg;
  const fg = primary ? '#07080F' : '#F7F6F2';
  const stroke = primary ? '#F7F6F2' : ink.hairlineStrong;
  return [
    `<g>`,
    `<rect x="${num(x)}" y="${num(y)}" width="${num(w)}" height="${num(h)}" rx="2" fill="${bg}" stroke="${stroke}" stroke-width="1"/>`,
    `<text x="${num(x + w / 2)}" y="${num(y + h / 2 + fontSize * 0.35)}" text-anchor="middle" font-family="${FONT_MONO}" font-size="${num(fontSize)}" font-weight="500" letter-spacing="0.1em" fill="${fg}">${esc(label)}</text>`,
    `</g>`
  ].join('');
}

/**
 * Renders a normalized currentColor icon inside a nested <svg>.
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
  const beamH = 22;
  const defs = [
    `<clipPath id="${clipId}"><rect x="${num(x)}" y="${num(y)}" width="${num(w)}" height="${num(h)}" rx="2"/></clipPath>`,
    `<linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1">`,
    `<stop offset="0%" stop-color="${ink.accent}" stop-opacity="0"/>`,
    `<stop offset="55%" stop-color="${ink.accent}" stop-opacity="0.18"/>`,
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
 * GitHub-Android-safe cycling dispatch ticker using plain crisp <text> + SMIL opacity crossfade.
 * NEVER uses <mask> or filter="url(#tshadow)" on animated <text> (GitHub Android renders those blank).
 * Line 0 starts at opacity="1" so static renderers and all clients display crisp text at t=0.
 */
export function dispatchTicker(
  lines,
  { x, y, fontSize = 10.5, ink, cycleSec = 15 } = {}
) {
  const safeLines = Array.isArray(lines) && lines.length > 0 ? lines : [''];
  const n = safeLines.length;
  const fill = ink?.strong || '#F7F6F2';

  if (n === 1) {
    return `<g class="dispatch-ticker"><text x="${num(x)}" y="${num(y)}" font-family="${FONT_MONO}" font-size="${num(fontSize)}" fill="${fill}" opacity="1">${esc(safeLines[0])}</text></g>`;
  }

  const fade = Number(Math.min(0.035, 0.22 / n).toFixed(4));
  const groups = [];

  for (let i = 0; i < n; i++) {
    const startFrac = i / n;
    const endFrac = (i + 1) / n;
    const keyTimes = [];
    const values = [];

    if (i === 0) {
      const holdEnd = Number((endFrac - fade).toFixed(4));
      const hideAt = Number(endFrac.toFixed(4));
      const preWrap = Number(Math.max(hideAt + 0.01, 1 - fade).toFixed(4));
      keyTimes.push(0, holdEnd, hideAt, preWrap, 1);
      values.push(1, 1, 0, 0, 1);
    } else {
      const startAt = Number(startFrac.toFixed(4));
      const showDone = Number(Math.min(1, startFrac + fade).toFixed(4));
      const holdEnd = Number(Math.max(showDone, endFrac - fade).toFixed(4));
      const hideAt = Number(Math.min(1, endFrac).toFixed(4));
      keyTimes.push(0, startAt, showDone, holdEnd, hideAt);
      values.push(0, 0, 1, 1, 0);
      if (hideAt < 1) {
        keyTimes.push(1);
        values.push(0);
      }
    }

    const initialOp = i === 0 ? '1' : '0';
    groups.push(
      `<text x="${num(x)}" y="${num(y)}" font-family="${FONT_MONO}" font-size="${num(fontSize)}" fill="${fill}" opacity="${initialOp}">` +
      `${esc(safeLines[i])}` +
      `<animate attributeName="opacity" values="${values.join(';')}" keyTimes="${keyTimes.join(';')}" dur="${num(cycleSec)}s" repeatCount="indefinite"/>` +
      `</text>`
    );
  }

  return `<g class="dispatch-ticker">${groups.join('')}</g>`;
}

/**
 * Safari/Camo-safe cycling typewriter using <mask> (never zero-width <clipPath>).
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
    const startFrac = i / n;
    const endFrac = (i + 1) / n;
    const keyTimes = [];
    const values = [];

    if (i === 0) {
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
      `<text x="${num(x)}" y="${num(y)}" mask="url(#${maskId})" font-family="${FONT_MONO}" font-size="${num(fontSize)}" fill="${ink.strong}" filter="url(#tshadow)">${esc(safeLines[i])}</text>`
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
 * for the Most Used Languages card (strictly porto-new dark palette).
 */
export function languageSpectrumBarUri(items, _theme, width = 260, height = 16) {
  const rgba = new Uint8Array(width * height * 4);
  const bgRgb = [8, 16, 48];
  const sepRgb = [7, 11, 28];
  const hiRgb = [247, 246, 242];

  const totalPct = items.reduce((acc, it) => acc + (Number(it.pct) || 0), 0) || 100;
  const segments = [];
  let cursor = 0;

  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    const frac = (Number(it.pct) || 0) / totalPct;
    const next = i === items.length - 1 ? width : Math.round(cursor + frac * width);
    segments.push({
      start: cursor,
      end: Math.max(cursor + 1, Math.min(width, next)),
      rgb: hexToRgb(it.colorDark || '#5AB9FC')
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
        const segW = Math.max(1, seg.end - seg.start);
        const uSeg = (x - seg.start) / segW;
        const topShimmer = (1 - v) * 0.24 + (1 - uSeg) * 0.08;
        const botShade = v * 0.28;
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
 * Standard porto-new .dither-text-legible SVG drop shadow filter so white/tinted copy
 * reads crisply directly over full-bleed 8x8 Bayer dither without any flat scrim box.
 */
const TEXT_SHADOW_DEF =
  `<filter id="tshadow" x="-8%" y="-20%" width="116%" height="150%">` +
  `<feDropShadow dx="0" dy="1.4" stdDeviation="1.6" flood-color="#04091E" flood-opacity="0.92"/>` +
  `</filter>` +
  `<filter id="heroshadow" x="-8%" y="-20%" width="116%" height="150%">` +
  `<feDropShadow dx="0" dy="4" stdDeviation="6" flood-color="#07080F" flood-opacity="0.72"/>` +
  `</filter>`;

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
    '.anim-pulse{animation:pulseDot 2.4s ease-in-out infinite;}',
    '.anim-cursor{animation:blinkCur 1.05s steps(1,end) infinite;}',
    '@media (prefers-reduced-motion:reduce){.anim-pulse,.anim-cursor,.anim-scan{animation:none !important;}.anim-scan{display:none !important;}}',
    extraCss
  ].filter(Boolean).join('\n');

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${num(w)}" height="${num(h)}" viewBox="0 0 ${num(w)} ${num(h)}" role="img" aria-label="${esc(label)}">` +
    `<title>${esc(label)}</title>` +
    `<defs><style>${baseCss}</style>${TEXT_SHADOW_DEF}${defs}</defs>` +
    body +
    `</svg>\n`
  );
}
