import { renderFbmBayerRgba } from './bayer.mjs';

// Bencho Neon Thermal Metaball Contribution Heatmap renderer & activity stats.
// Pure Node.js ESM — returns raw RGBA Uint8ClampedArray + layout metadata.

const MONTHS_EN = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
];

// Classic 8x8 Bayer ordered dithering threshold matrix normalized to [0, 1)
const BAYER_8 = new Float32Array(
  [
     0, 32,  8, 40,  2, 34, 10, 42,
    48, 16, 56, 24, 50, 18, 58, 26,
    12, 44,  4, 36, 14, 46,  6, 38,
    60, 28, 52, 20, 62, 30, 54, 22,
     3, 35, 11, 43,  1, 33,  9, 41,
    51, 19, 59, 27, 49, 17, 57, 25,
    15, 47,  7, 39, 13, 45,  5, 37,
    63, 31, 55, 23, 61, 29, 53, 21
  ].map((v) => (v + 0.5) / 64)
);

function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstep(e0, e1, x) {
  const t = clamp01((x - e0) / Math.max(1e-5, e1 - e0));
  return t * t * (3 - 2 * t);
}

function buildRampLut(stops) {
  const lut = new Uint8Array(256 * 3);
  for (let i = 0; i < 256; i++) {
    const t = i / 255;
    let s0 = stops[0];
    let s1 = stops[stops.length - 1];
    for (let j = 0; j < stops.length - 1; j++) {
      if (t >= stops[j][0] && t <= stops[j + 1][0]) {
        s0 = stops[j];
        s1 = stops[j + 1];
        break;
      }
    }
    const span = Math.max(1e-5, s1[0] - s0[0]);
    const k = clamp01((t - s0[0]) / span);
    const idx = i * 3;
    lut[idx] = Math.round(s0[1][0] + (s1[1][0] - s0[1][0]) * k);
    lut[idx + 1] = Math.round(s0[1][1] + (s1[1][1] - s0[1][1]) * k);
    lut[idx + 2] = Math.round(s0[1][2] + (s1[1][2] - s0[1][2]) * k);
  }
  return lut;
}

// Bencho Neon per-ball concentric thermal contour (0.0 outer silhouette -> 1.0 ball core):
// Velvety dark-rose glow -> neon rose-pink rim -> warm golden ring -> sky cyan -> deep cobalt blue core
const NEON_RING_LUT = buildRampLut([
  [0.0, [210, 32, 98]],
  [0.11, [255, 40, 110]],
  [0.22, [255, 178, 74]],
  [0.33, [154, 224, 255]],
  [0.49, [62, 148, 248]],
  [0.72, [34, 98, 226]],
  [1.0, [24, 66, 184]]
]);

// Neon thermal heat ramp (0.0 cool cobalt -> 0.55 sunlit yellow -> 1.0 molten red-pink bullseye)
const NEON_HEAT_LUT = buildRampLut([
  [0.0, [26, 74, 200]],
  [0.20, [46, 126, 244]],
  [0.38, [104, 208, 255]],
  [0.54, [212, 242, 206]],
  [0.68, [255, 226, 92]],
  [0.84, [255, 134, 52]],
  [1.0, [255, 42, 82]]
]);

const ONE_DAY_MS = 86_400_000;

function parseIsoDayMs(iso) {
  if (typeof iso !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return NaN;
  return Date.parse(`${iso}T00:00:00Z`);
}

/**
 * Computes summary contribution statistics from daily counts.
 *
 * @param {Array<{ date: string, count: number }>} days
 * @returns {{
 *   total: number,
 *   activeDays: number,
 *   bestStreak: number,
 *   currentStreak: number,
 *   peakDay: { date: string, count: number } | null
 * }}
 */
export function computeActivityStats(days) {
  if (!Array.isArray(days) || days.length === 0) {
    return {
      total: 0,
      activeDays: 0,
      bestStreak: 0,
      currentStreak: 0,
      peakDay: null
    };
  }

  const normalized = [];
  for (const d of days) {
    if (!d || typeof d !== 'object') continue;
    const ms = parseIsoDayMs(d.date);
    if (!Number.isFinite(ms)) continue;
    const rawCount = Number(d.count);
    const count = Number.isFinite(rawCount) && rawCount > 0 ? Math.floor(rawCount) : 0;
    normalized.push({ date: d.date, count, ms });
  }

  if (normalized.length === 0) {
    return {
      total: 0,
      activeDays: 0,
      bestStreak: 0,
      currentStreak: 0,
      peakDay: null
    };
  }

  normalized.sort((a, b) => a.ms - b.ms);

  let total = 0;
  let activeDays = 0;
  let bestStreak = 0;
  let runningStreak = 0;
  let prevActiveMs = NaN;
  let peakDay = null;

  for (const day of normalized) {
    total += day.count;
    if (day.count > 0) {
      activeDays += 1;
      if (!peakDay || day.count > peakDay.count) {
        peakDay = { date: day.date, count: day.count };
      }
      if (Number.isFinite(prevActiveMs) && Math.round((day.ms - prevActiveMs) / ONE_DAY_MS) === 1) {
        runningStreak += 1;
      } else {
        runningStreak = 1;
      }
      prevActiveMs = day.ms;
      if (runningStreak > bestStreak) {
        bestStreak = runningStreak;
      }
    } else {
      runningStreak = 0;
      prevActiveMs = NaN;
    }
  }

  // Current streak: trailing consecutive active days ending at the latest day
  // (or yesterday if today currently has 0 contributions).
  let currentStreak = 0;
  let idx = normalized.length - 1;
  if (idx >= 0 && normalized[idx].count === 0) {
    idx -= 1;
  }
  let expectedMs = idx >= 0 ? normalized[idx].ms : NaN;
  while (idx >= 0 && normalized[idx].count > 0 && normalized[idx].ms === expectedMs) {
    currentStreak += 1;
    expectedMs -= ONE_DAY_MS;
    idx -= 1;
  }

  return {
    total,
    activeDays,
    bestStreak,
    currentStreak,
    peakDay
  };
}

function buildWeekGrid(days, range) {
  if (!Array.isArray(days) || days.length === 0) {
    return {
      cols: range === '16w' ? 16 : 52,
      cells: [],
      monthLabels: []
    };
  }

  const weeks = [];
  let currentWeek = Array(7).fill(null);

  for (const day of days) {
    if (!day || typeof day.date !== 'string') continue;
    const ms = parseIsoDayMs(day.date);
    if (!Number.isFinite(ms)) continue;
    const dow = new Date(ms).getUTCDay();
    if (dow === 0 && currentWeek.some((c) => c !== null)) {
      weeks.push(currentWeek);
      currentWeek = Array(7).fill(null);
    }
    const rawCount = Number(day.count);
    const count = Number.isFinite(rawCount) && rawCount > 0 ? Math.floor(rawCount) : 0;
    currentWeek[dow] = { date: day.date, count };
  }
  if (currentWeek.some((c) => c !== null)) {
    weeks.push(currentWeek);
  }

  if (weeks.length === 0) {
    return {
      cols: range === '16w' ? 16 : 52,
      cells: [],
      monthLabels: []
    };
  }

  const targetWeeks = range === '16w' ? Math.min(16, weeks.length) : weeks.length;
  const slicedWeeks = weeks.slice(weeks.length - targetWeeks);
  const cols = slicedWeeks.length;

  let maxCount = 1;
  for (const wk of slicedWeeks) {
    for (const d of wk) {
      if (d && d.count > maxCount) maxCount = d.count;
    }
  }

  const logMax = Math.log1p(maxCount);
  const cells = [];
  const monthLabels = [];
  let lastMonth = -1;

  for (let c = 0; c < cols; c++) {
    const wk = slicedWeeks[c];
    const firstValid = wk.find((d) => d !== null);
    if (firstValid) {
      const m = Number(firstValid.date.slice(5, 7)) - 1;
      if (m !== lastMonth && m >= 0 && m < 12) {
        if (monthLabels.length === 0 || c - monthLabels[monthLabels.length - 1].col >= 3) {
          monthLabels.push({ col: c, label: MONTHS_EN[m] });
        }
        lastMonth = m;
      }
    }

    for (let r = 0; r < 7; r++) {
      const day = wk[r];
      const rawLog = day && day.count > 0 ? Math.log1p(day.count) / Math.max(1e-5, logMax) : 0;
      const norm = day && day.count > 0 ? Math.pow(rawLog, 1.15) : 0;
      cells.push({ col: c, row: r, day, norm });
    }
  }

  return { cols, cells, monthLabels };
}

function precomputeAllBallsField(cols, cells, range) {
  const rows = 7;
  const cellPx = range === '16w' ? 22 : 14;
  const padX = Math.round(cellPx * 1.35);
  const padY = Math.round(cellPx * 1.15);
  const bw = cols * cellPx + padX * 2;
  const bh = rows * cellPx + padY * 2;

  const field = new Float32Array(bw * bh);
  const contribField = new Float32Array(bw * bh);
  const heatNum = new Float32Array(bw * bh);
  const heatDen = new Float32Array(bw * bh);
  const peakBoost = new Float32Array(bw * bh);

  let peakDay = null;

  // Heat diffusion lets peak commit clusters radiate warmth softly into adjacent contribution balls
  const heatSigma = cellPx * 0.88;
  const invTwoHeat2 = 1 / (2 * heatSigma * heatSigma);
  const heatCutoff = Math.ceil(heatSigma * 2.6);

  for (const cell of cells) {
    if (!cell.day) continue;

    const hasContrib = cell.day.count > 0;
    if (hasContrib && (!peakDay || cell.day.count > peakDay.count)) {
      peakDay = { date: cell.day.date, count: cell.day.count };
    }

    const cx = padX + (cell.col + 0.5) * cellPx;
    const cy = padY + (cell.row + 0.5) * cellPx;

    const sigma = hasContrib
      ? cellPx * (range === '52w' ? 0.265 + 0.098 * cell.norm : 0.256 + 0.094 * cell.norm)
      : cellPx * (range === '52w' ? 0.232 : 0.228);
    const invTwoSigma2 = 1 / (2 * sigma * sigma);
    const cutoffR = Math.ceil(sigma * 3.25);

    const minX = Math.max(0, Math.floor(cx - cutoffR));
    const maxX = Math.min(bw - 1, Math.ceil(cx + cutoffR));
    const minY = Math.max(0, Math.floor(cy - cutoffR));
    const maxY = Math.min(bh - 1, Math.ceil(cy + cutoffR));

    for (let y = minY; y <= maxY; y++) {
      const dy = y - cy;
      const dy2 = dy * dy;
      const rowOffset = y * bw;
      for (let x = minX; x <= maxX; x++) {
        const dx = x - cx;
        const g = Math.exp(-(dx * dx + dy2) * invTwoSigma2);
        if (g < 0.004) continue;
        const idx = rowOffset + x;
        field[idx] += g;
        if (hasContrib) {
          contribField[idx] += g;
        }
      }
    }

    if (!hasContrib) continue;

    const hMinX = Math.max(0, Math.floor(cx - heatCutoff));
    const hMaxX = Math.min(bw - 1, Math.ceil(cx + heatCutoff));
    const hMinY = Math.max(0, Math.floor(cy - heatCutoff));
    const hMaxY = Math.min(bh - 1, Math.ceil(cy + heatCutoff));
    const thermalWeight = 0.65 + 1.35 * cell.norm;

    for (let y = hMinY; y <= hMaxY; y++) {
      const dy = y - cy;
      const dy2 = dy * dy;
      const rowOffset = y * bw;
      for (let x = hMinX; x <= hMaxX; x++) {
        const dx = x - cx;
        const w = Math.exp(-(dx * dx + dy2) * invTwoHeat2);
        if (w < 0.008) continue;
        const idx = rowOffset + x;
        const weighted = w * thermalWeight;
        heatNum[idx] += weighted * cell.norm;
        heatDen[idx] += weighted;
        const localPeak = w * cell.norm * cell.norm;
        if (localPeak > peakBoost[idx]) {
          peakBoost[idx] = localPeak;
        }
      }
    }
  }

  const contribMask = new Float32Array(bw * bh);
  const commitHeat = new Float32Array(bw * bh);
  const activeList = [];

  for (let i = 0; i < field.length; i++) {
    const f = field[i];
    if (f > 0.055) {
      activeList.push(i);
      const rawShare = contribField[i] / f;
      const s = clamp01((rawShare - 0.18) / 0.56);
      contribMask[i] = s * s * (3 - 2 * s);

      if (rawShare > 0.05) {
        const avgHeat = heatDen[i] > 0.001 ? heatNum[i] / heatDen[i] : 0;
        commitHeat[i] = Math.min(1, avgHeat * 0.78 + peakBoost[i] * 0.36);
      }
    }
  }

  return {
    bw,
    bh,
    cellPx,
    padX,
    padY,
    cols,
    rows,
    field,
    contribMask,
    commitHeat,
    activeIndices: Int32Array.from(activeList),
    peakDay
  };
}

function fillBayerBackdrop(rgba, width, height, theme) {
  // Composite smoked neutral 8x8 Bayer stipple over the live Cobalt FBM Bayer atmosphere
  // with bg-[#161922]/42 veil — exact 100% match to ThermalContributionHeatmap.tsx (803d.jpg)
  const coarseW = Math.max(48, Math.round(width / 2));
  const coarseH = Math.max(24, Math.round(height / 2));
  const cobaltBg = renderFbmBayerRgba('activity', coarseW, coarseH, {
    seed: theme === 'light' ? 2.75 : 2.4
  });

  const veilR = 22;
  const veilG = 25;
  const veilB = 34;

  const midR = 132;
  const midG = 138;
  const midB = 150;
  const midAlpha = 56 / 255;

  const ashR = 188;
  const ashG = 194;
  const ashB = 206;
  const ashAlpha = 74 / 255;

  for (let y = 0; y < height; y++) {
    const v = (y + 0.5) / height;
    const by = (y & 7) << 3;
    const sy = Math.min(coarseH - 1, y >> 1);
    const row = y * width;

    for (let x = 0; x < width; x++) {
      const u = (x + 0.5) / width;
      const sx = Math.min(coarseW - 1, x >> 1);
      const cOff = (sy * coarseW + sx) << 2;

      // Cobalt FBM Bayer atmosphere softened by 0.42 dark stage veil
      let r = cobaltBg[cOff] * 0.58 + veilR * 0.42;
      let g = cobaltBg[cOff + 1] * 0.58 + veilG * 0.42;
      let b = cobaltBg[cOff + 2] * 0.58 + veilB * 0.42;

      const threshold = BAYER_8[by + (x & 7)];
      const cx = (u - 0.5) * 1.25;
      const cy = (v - 0.5) * 1.15;
      const radial = smoothstep(0.14, 0.94, Math.hypot(cx, cy));
      const drift =
        Math.sin(u * 5.2 + v * 3.4) * 0.08 +
        Math.cos(u * 3.0 - v * 4.8) * 0.06;

      const midField = clamp01(0.28 + radial * 0.50 + drift);
      const ashField = clamp01((radial - 0.28) * 0.56 + drift * 0.35);

      if (ashField > threshold + 0.14) {
        const inv = 1 - ashAlpha;
        r = r * inv + ashR * ashAlpha;
        g = g * inv + ashG * ashAlpha;
        b = b * inv + ashB * ashAlpha;
      } else if (midField > threshold) {
        const inv = 1 - midAlpha;
        r = r * inv + midR * midAlpha;
        g = g * inv + midG * midAlpha;
        b = b * inv + midB * midAlpha;
      }

      const off = (row + x) << 2;
      rgba[off] = Math.round(r);
      rgba[off + 1] = Math.round(g);
      rgba[off + 2] = Math.round(b);
      rgba[off + 3] = 255;
    }
  }
}

/**
 * Renders the Bencho Neon thermal metaball contribution heatmap onto a smoked
 * 8x8 Bayer stipple backdrop and returns raw RGBA pixels + grid metadata.
 *
 * @param {Array<{ date: string, count: number }>} days
 * @param {{ range?: '52w' | '16w', theme?: 'dark' | 'light' }} [options]
 * @returns {{
 *   width: number,
 *   height: number,
 *   rgba: Uint8ClampedArray,
 *   cols: number,
 *   rows: number,
 *   cellPx: number,
 *   padX: number,
 *   padY: number,
 *   monthLabels: Array<{ col: number, label: string }>,
 *   peakDay: { date: string, count: number } | null
 * }}
 */
export function renderThermalHeatmapRgba(
  days,
  { range = '52w', theme = 'dark' } = {}
) {
  const safeRange = range === '16w' ? '16w' : '52w';
  const safeTheme = theme === 'light' ? 'light' : 'dark';

  const { cols, cells, monthLabels } = buildWeekGrid(days, safeRange);
  const pre = precomputeAllBallsField(cols, cells, safeRange);
  const {
    bw: width,
    bh: height,
    cellPx,
    padX,
    padY,
    rows,
    field,
    contribMask,
    commitHeat,
    activeIndices,
    peakDay
  } = pre;

  const rgba = new Uint8ClampedArray(width * height * 4);
  fillBayerBackdrop(rgba, width, height, safeTheme);

  // 0-commit ball matte color: #AEB3BD (exact porto-new match across dark & light)
  const grayR = 174;
  const grayG = 179;
  const grayB = 189;

  for (let k = 0; k < activeIndices.length; k++) {
    const idx = activeIndices[k];
    const f = field[idx];
    const cMask = contribMask[idx];

    const coreAlpha = clamp01((f - 0.245) / 0.075);
    const glowAlpha = cMask * clamp01((f - 0.09) / 0.155) * 0.50;
    const alpha = Math.max(coreAlpha, glowAlpha);

    if (alpha <= 0.004) continue;

    const p4 = idx << 2;
    let fgR;
    let fgG;
    let fgB;
    let fgA;

    if (cMask <= 0.008) {
      fgR = grayR;
      fgG = grayG;
      fgB = grayB;
      fgA = (coreAlpha * 238) / 255;
    } else {
      const ringT = clamp01((f - 0.16) / 0.72);
      const ringIdx = ((ringT * 255) | 0) * 3;
      let tr = NEON_RING_LUT[ringIdx];
      let tg = NEON_RING_LUT[ringIdx + 1];
      let tb = NEON_RING_LUT[ringIdx + 2];

      const heat = Math.min(1, commitHeat[idx] * cMask);
      if (heat > 0.04) {
        const heatIdx = ((heat * 255) | 0) * 3;
        const hr = NEON_HEAT_LUT[heatIdx];
        const hg = NEON_HEAT_LUT[heatIdx + 1];
        const hb = NEON_HEAT_LUT[heatIdx + 2];

        const rimGuard = clamp01((ringT - 0.08) / 0.22);
        const interiorBlend = Math.min(1, heat * 1.18) * (0.12 + 0.88 * rimGuard);

        tr = tr + (hr - tr) * interiorBlend;
        tg = tg + (hg - tg) * interiorBlend;
        tb = tb + (hb - tb) * interiorBlend;
      }

      const cmSmooth = cMask > 0.86 ? 1 : cMask / 0.86;
      const blend = cmSmooth * cmSmooth * (3 - 2 * cmSmooth);

      fgR = grayR + (tr - grayR) * blend;
      fgG = grayG + (tg - grayG) * blend;
      fgB = grayB + (tb - grayB) * blend;
      fgA = (alpha * (238 + blend * 17)) / 255;
    }

    const inv = 1 - fgA;
    rgba[p4] = Math.round(rgba[p4] * inv + fgR * fgA);
    rgba[p4 + 1] = Math.round(rgba[p4 + 1] * inv + fgG * fgA);
    rgba[p4 + 2] = Math.round(rgba[p4 + 2] * inv + fgB * fgA);
    rgba[p4 + 3] = 255;
  }

  return {
    width,
    height,
    rgba,
    cols,
    rows,
    cellPx,
    padX,
    padY,
    monthLabels,
    peakDay
  };
}
