import { fbmBayerPlate } from './bayer.mjs';
import {
  FONT_MONO,
  FONT_SANS,
  ditherPlate,
  esc,
  frame,
  num,
  palette,
  svgDoc,
  swissRuler
} from './kit.mjs';

// Strictly porto-new palette: Glacier Sky, Electric Cobalt, Warm Dusk Sand
const STREAM_COLORS = ['#5AB9FC', '#1332D6', '#E8B49A'];
const FAIL_RED = '#FF2A52';

/**
 * Pure JS implementation of d3.stack().offset(d3.stackOffsetWiggle).
 * Computes organic wiggle baseline y0 and stacked [y0, y1] intervals per flow.
 *
 * @param {Array<Record<string, any>>} weeks
 * @param {string[]} flowIds
 * @returns {{
 *   layers: Array<{ id: string, points: Array<[number, number]> }>,
 *   minY: number,
 *   maxY: number
 * }}
 */
export function computeWiggleStack(weeks, flowIds) {
  const safeWeeks = Array.isArray(weeks) ? weeks : [];
  const safeFlows = Array.isArray(flowIds) ? flowIds : [];
  const m = safeWeeks.length;
  const n = safeFlows.length;

  if (m === 0 || n === 0) {
    return { layers: [], minY: 0, maxY: 0 };
  }

  // Extract non-negative numeric values matrix: values[i][j]
  const values = safeFlows.map((id) =>
    safeWeeks.map((w) => {
      const v = Number(w?.[id]);
      return Number.isFinite(v) && v > 0 ? v : 0;
    })
  );

  // Compute wiggle baseline y0[j] (Byron & Wattenberg / d3.stackOffsetWiggle)
  const y0 = new Array(m).fill(0);
  for (let j = 1; j < m; j++) {
    let s1 = 0;
    for (let i = 0; i < n; i++) s1 += values[i][j];

    if (s1 > 0) {
      let s2 = 0;
      for (let i = 0; i < n; i++) {
        let s3 = (values[i][j] - values[i][j - 1]) / 2;
        for (let k = 0; k < i; k++) {
          s3 += values[k][j] - values[k][j - 1];
        }
        s2 += s3 * values[i][j];
      }
      y0[j] = y0[j - 1] - s2 / s1;
    } else {
      y0[j] = y0[j - 1];
    }
  }

  // Build stacked intervals [low, high] per series
  const rawLayers = safeFlows.map((id) => ({ id, points: new Array(m) }));
  let minY = Infinity;
  let maxY = -Infinity;

  for (let j = 0; j < m; j++) {
    let cursor = y0[j];
    for (let i = 0; i < n; i++) {
      const low = cursor;
      const high = cursor + values[i][j];
      rawLayers[i].points[j] = [low, high];
      if (low < minY) minY = low;
      if (high > maxY) maxY = high;
      cursor = high;
    }
  }

  if (!Number.isFinite(minY) || !Number.isFinite(maxY)) {
    return { layers: rawLayers, minY: 0, maxY: 0 };
  }

  // Center vertically around 0
  const mid = (minY + maxY) / 2;
  const layers = rawLayers.map((layer) => ({
    id: layer.id,
    points: layer.points.map(([lo, hi]) => [lo - mid, hi - mid])
  }));

  return {
    layers,
    minY: minY - mid,
    maxY: maxY - mid
  };
}

/**
 * Generates an open SVG path command string using uniform cubic B-spline
 * interpolation (d3.curveBasis) passing cleanly from points[0] to points[n-1].
 *
 * @param {Array<[number, number]>} pts
 * @param {boolean} [moveToFirst=true]
 * @returns {string}
 */
function basisCurveCommands(pts, moveToFirst = true) {
  const n = pts.length;
  if (n === 0) return '';
  if (n === 1) {
    return `${moveToFirst ? 'M' : 'L'}${num(pts[0][0])},${num(pts[0][1])}`;
  }
  if (n === 2) {
    const start = `${moveToFirst ? 'M' : 'L'}${num(pts[0][0])},${num(pts[0][1])}`;
    return `${start} L${num(pts[1][0])},${num(pts[1][1])}`;
  }

  const cmds = [];
  let x0 = pts[0][0];
  let y0 = pts[0][1];
  let x1 = pts[1][0];
  let y1 = pts[1][1];

  cmds.push(`${moveToFirst ? 'M' : 'L'}${num(x0)},${num(y0)}`);
  // First half-segment line to midpoint towards P1 (exact d3.curveBasis start)
  const mx0 = (5 * x0 + x1) / 6;
  const my0 = (5 * y0 + y1) / 6;
  cmds.push(`L${num(mx0)},${num(my0)}`);

  for (let i = 2; i < n; i++) {
    const x2 = pts[i][0];
    const y2 = pts[i][1];
    const cx1 = (2 * x0 + x1) / 3;
    const cy1 = (2 * y0 + y1) / 3;
    const cx2 = (x0 + 2 * x1) / 3;
    const cy2 = (y0 + 2 * y1) / 3;
    const ex = (x0 + 4 * x1 + x2) / 6;
    const ey = (y0 + 4 * y1 + y2) / 6;
    cmds.push(`C${num(cx1)},${num(cy1)} ${num(cx2)},${num(cy2)} ${num(ex)},${num(ey)}`);
    x0 = x1;
    y0 = y1;
    x1 = x2;
    y1 = y2;
  }

  // Final cubic segment to end point (exact d3.curveBasis end)
  const endCx1 = (2 * x0 + x1) / 3;
  const endCy1 = (2 * y0 + y1) / 3;
  const endCx2 = (x0 + 5 * x1) / 6;
  const endCy2 = (y0 + 5 * y1) / 6;
  cmds.push(`C${num(endCx1)},${num(endCy1)} ${num(endCx2)},${num(endCy2)} ${num(x1)},${num(y1)}`);

  return cmds.join(' ');
}

/**
 * Renders the E2E Run History Stream Graph SVG card matching the porto-new
 * Electric Cobalt + Warm Dusk Sand 8x8 Bayer dither design system.
 *
 * @param {'dark' | 'light'} theme
 * @param {boolean} mobile
 * @param {object} historyData
 * @returns {string} Standalone SVG markup
 */
export function renderStreamgraph(theme, mobile, historyData = {}) {
  const ink = palette(theme);
  const { W, pad } = frame(mobile);
  const H = mobile ? 268 : 280;
  const r = {
    x: 2,
    y: 2,
    w: W - (theme === 'light' ? 7 : 4),
    h: H - (theme === 'light' ? 7 : 4)
  };
  const innerX = r.x + pad;
  const innerW = r.w - pad * 2;

  const flows = Array.isArray(historyData.flows) ? historyData.flows : [];
  const weeks = Array.isArray(historyData.weeks) ? historyData.weeks : [];
  const baseline = Boolean(historyData.baseline);
  const totalRuns = Number.isFinite(Number(historyData.totalRuns)) ? Number(historyData.totalRuns) : 0;
  const passRate = Number.isFinite(Number(historyData.passRate)) ? Number(historyData.passRate) : 0;
  const cleanStreak = Number.isFinite(Number(historyData.cleanStreak)) ? Number(historyData.cleanStreak) : 0;

  // Full-bleed 8x8 Bayer dither plate in languages mood
  const bg = fbmBayerPlate(
    'languages',
    mobile ? 140 : 250,
    mobile ? 96 : 90,
    { seed: theme === 'light' ? 3.65 : 3.3 }
  );
  const pl = ditherPlate(ink, r, bg, { id: 'stream-pl', radius: 2 });

  const topBar = [
    `<text x="${num(innerX)}" y="${num(r.y + 21)}" font-family="${FONT_MONO}" font-size="${mobile ? 9.5 : 10.5}" letter-spacing="0.14em" fill="#F7F6F2" filter="url(#tshadow)">03B / E2E STREAM</text>`,
    `<text x="${num(r.x + r.w - pad)}" y="${num(r.y + 21)}" text-anchor="end" font-family="${FONT_MONO}" font-size="${mobile ? 9 : 10.5}" letter-spacing="0.08em" fill="rgba(247,246,242,0.85)" filter="url(#tshadow)">MAESTRO RUN HISTORY</text>`,
    swissRuler(ink, innerX, r.y + 58, innerW, {
      progress: 0.56,
      readout: '03B / 06 · E2E STREAM',
      ticks: mobile ? 32 : 56
    })
  ].join('');

  // 3 bold tabular telemetry figures with uniform inline <tspan> spacing (zero collision)
  const kpiY = r.y + 90;
  const kpiPositions = mobile
    ? [innerX, innerX + Math.round(innerW * 0.28), innerX + Math.round(innerW * 0.65)]
    : [innerX, innerX + 188, innerX + 408];
  const kpis = [
    { val: String(totalRuns), lbl: 'RUNS' },
    { val: `${passRate}%`, lbl: 'PASS RATE' },
    { val: `${cleanStreak}W`, lbl: 'CLEAN STREAK' }
  ];
  const kpiMarkup = kpis.map((k, idx) => {
    const kx = kpiPositions[idx];
    return (
      `<text x="${num(kx)}" y="${num(kpiY)}" font-family="${FONT_MONO}" filter="url(#tshadow)">` +
      `<tspan font-size="${mobile ? 13.5 : 16}" font-weight="600" fill="#F7F6F2">${esc(k.val)}</tspan>` +
      `<tspan dx="${mobile ? 6 : 8}" font-size="${mobile ? 7.8 : 9}" letter-spacing="0.09em" fill="rgba(247,246,242,0.74)">${esc(k.lbl)}</tspan>` +
      `</text>`
    );
  }).join('');

  // Streamgraph plot container
  const plotX = innerX;
  const plotY = r.y + 102;
  const plotW = innerW;
  const plotH = mobile ? 106 : 116;
  const plotPadX = mobile ? 12 : 18;
  const plotPadY = 12;

  const plotParts = [
    `<rect x="${num(plotX)}" y="${num(plotY)}" width="${num(plotW)}" height="${num(plotH)}" rx="2" fill="rgba(7,11,28,0.42)" stroke="rgba(247,246,242,0.20)" stroke-width="0.9"/>`
  ];

  const flowIds = flows.map((f) => f.id);
  const stack = computeWiggleStack(weeks, flowIds);
  const hasEnoughWeeks = weeks.length >= 2 && stack.layers.length > 0 && stack.maxY > stack.minY;

  if (!hasEnoughWeeks) {
    plotParts.push(
      `<text x="${num(plotX + plotW / 2)}" y="${num(plotY + plotH / 2 + 4)}" text-anchor="middle" font-family="${FONT_MONO}" font-size="${mobile ? 9 : 10.5}" letter-spacing="0.1em" fill="rgba(247,246,242,0.78)" filter="url(#tshadow)">AWAITING ≥2 WEEKLY E2E RUNS</text>`
    );
  } else {
    const innerPlotX = plotX + plotPadX;
    const innerPlotW = plotW - plotPadX * 2;
    const innerPlotY = plotY + plotPadY;
    const innerPlotH = plotH - plotPadY * 2;
    const ySpan = Math.max(1e-5, stack.maxY - stack.minY);

    const xAt = (j) => innerPlotX + (j / (weeks.length - 1)) * innerPlotW;
    const yAt = (val) => innerPlotY + innerPlotH - ((val - stack.minY) / ySpan) * innerPlotH;

    // Subtle vertical week guide hairlines
    for (let j = 0; j < weeks.length; j++) {
      const gx = xAt(j);
      plotParts.push(
        `<line x1="${num(gx)}" y1="${num(plotY + 4)}" x2="${num(gx)}" y2="${num(plotY + plotH - 4)}" stroke="rgba(247,246,242,0.10)" stroke-width="0.75"/>`
      );
    }

    // Stream ribbons (cubic B-spline) + top ridge highlight stroke
    for (let i = 0; i < stack.layers.length; i++) {
      const layer = stack.layers[i];
      const color = STREAM_COLORS[i % STREAM_COLORS.length];
      const topPts = layer.points.map(([, hi], j) => [xAt(j), yAt(hi)]);
      const botPts = layer.points.map(([lo], j) => [xAt(j), yAt(lo)]).reverse();

      const topCmd = basisCurveCommands(topPts, true);
      const botCmd = basisCurveCommands(botPts, false);
      const areaD = `${topCmd} ${botCmd} Z`;

      plotParts.push(
        `<path d="${areaD}" fill="${color}" fill-opacity="0.86"/>`,
        `<path d="${topCmd}" fill="none" stroke="rgba(247,246,242,0.28)" stroke-width="1"/>`
      );
    }

    // Weekly X-axis labels + optional #FF2A52 red failure markers
    const axisY = plotY + plotH + 14;
    for (let j = 0; j < weeks.length; j++) {
      const wk = weeks[j];
      const gx = xAt(j);
      const isFailed = wk?.failed === true;
      const anchor = j === 0 ? 'start' : j === weeks.length - 1 ? 'end' : 'middle';

      plotParts.push(
        `<text x="${num(gx)}" y="${num(axisY)}" text-anchor="${anchor}" font-family="${FONT_MONO}" font-size="${mobile ? 8 : 9}" letter-spacing="0.06em" fill="${isFailed ? FAIL_RED : 'rgba(247,246,242,0.74)'}" filter="url(#tshadow)">${esc(wk?.week || `W${j + 1}`)}</text>`
      );

      if (isFailed) {
        // Place red failure marker dot on the upper ridge of the top layer for this week
        const topLayer = stack.layers[stack.layers.length - 1];
        const peakY = yAt(topLayer.points[j][1]);
        plotParts.push(
          `<circle cx="${num(gx)}" cy="${num(peakY)}" r="4.2" fill="${FAIL_RED}" stroke="#F7F6F2" stroke-width="1.2" class="anim-pulse"/>`
        );
      }
    }
  }

  // Bottom legend with color swatches + honest telemetry status
  const footerY = r.y + r.h - 14;
  const legendParts = [];
  let cursorX = innerX;
  const swatchSize = 7;

  for (let i = 0; i < flows.length; i++) {
    const fl = flows[i];
    const color = STREAM_COLORS[i % STREAM_COLORS.length];
    const labelText = mobile ? String(fl.label || fl.id).split(' ')[0] : String(fl.label || fl.id);
    legendParts.push(
      `<rect x="${num(cursorX)}" y="${num(footerY - swatchSize + 0.5)}" width="${num(swatchSize)}" height="${num(swatchSize)}" rx="1.5" fill="${color}" stroke="rgba(247,246,242,0.3)" stroke-width="0.6"/>`,
      `<text x="${num(cursorX + swatchSize + 5)}" y="${num(footerY)}" font-family="${FONT_MONO}" font-size="${mobile ? 7.8 : 8.8}" letter-spacing="0.05em" fill="rgba(247,246,242,0.86)" filter="url(#tshadow)">${esc(labelText)}</text>`
    );
    cursorX += swatchSize + 5 + labelText.length * (mobile ? 5.2 : 5.8) + (mobile ? 10 : 14);
  }

  const rightStatus = baseline ? 'BASELINE TELEMETRY · ANONYMIZED' : 'LIVE CI HISTORY';
  legendParts.push(
    `<text x="${num(innerX + innerW)}" y="${num(footerY)}" text-anchor="end" font-family="${FONT_MONO}" font-size="${mobile ? 7.6 : 8.8}" letter-spacing="0.08em" fill="rgba(247,246,242,0.74)" filter="url(#tshadow)">${esc(rightStatus)}</text>`
  );

  const body = [
    pl.markup,
    topBar,
    kpiMarkup,
    plotParts.join(''),
    legendParts.join('')
  ].join('');

  return svgDoc({
    w: W,
    h: H,
    label: `Mobile E2E Run History Stream Graph — ${totalRuns} runs, ${passRate}% pass rate`,
    fonts: ['geist', 'mono'],
    defs: pl.defs,
    extraCss: `text{font-family:${FONT_SANS};}`,
    body
  });
}
