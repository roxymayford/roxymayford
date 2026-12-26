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

const YAW_KEYFRAMES = [0, 0.14, 0.22, 0.14, 0, -0.14, -0.22, -0.14, 0];
const KEY_TIMES = '0;0.125;0.25;0.375;0.5;0.625;0.75;0.875;1';
const ANIM_DUR = '14s';
const FAIL_RED = '#FF2A52';

/**
 * Projects a 3D point [x, y, z] into 2D screen coordinates with perspective scale.
 *
 * @param {[number, number, number]} pt
 * @param {number} [yaw=0]
 * @param {number} [pitch=0.48]
 * @param {number} [cx=400]
 * @param {number} [cy=190]
 * @returns {{ x: number, y: number, s: number, depth: number }}
 */
export function project3d(pt, yaw = 0, pitch = 0.48, cx = 400, cy = 190) {
  const x = Number(pt?.[0]) || 0;
  const y = Number(pt?.[1]) || 0;
  const z = Number(pt?.[2]) || 0;
  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);
  const cosP = Math.cos(pitch);
  const sinP = Math.sin(pitch);

  const X = x * cosY - z * sinY;
  const Z = x * sinY + z * cosY;
  const Y = y * cosP - Z * sinP;
  const depth = y * sinP + Z * cosP;
  const denom = Math.max(80, 600 + depth);
  const s = 600 / denom;

  return {
    x: cx + X * s,
    y: cy + Y * s,
    s,
    depth
  };
}

/**
 * Renders minimalist inner wireframe UI shapes for each screen kind inside a phone card
 * centered at (0, 0).
 */
function wireframeScreenContent(kind, w, h, accentColor) {
  const pad = w * 0.14;
  const x0 = -w / 2 + pad;
  const y0 = -h / 2 + h * 0.20;
  const iw = w - pad * 2;
  const ih = h * 0.68;
  const soft = 'rgba(247,246,242,0.22)';
  const mid = 'rgba(247,246,242,0.38)';
  const faint = 'rgba(247,246,242,0.12)';

  switch (kind) {
    case 'splash': {
      const r = iw * 0.28;
      const cy = y0 + ih * 0.38;
      return [
        `<circle cx="0" cy="${num(cy)}" r="${num(r)}" fill="none" stroke="${accentColor}" stroke-width="1.2"/>`,
        `<circle cx="0" cy="${num(cy)}" r="${num(r * 0.42)}" fill="${accentColor}" opacity="0.72"/>`,
        `<rect x="${num(-iw * 0.36)}" y="${num(y0 + ih * 0.72)}" width="${num(iw * 0.72)}" height="3.2" rx="1.5" fill="${mid}"/>`,
        `<rect x="${num(-iw * 0.24)}" y="${num(y0 + ih * 0.84)}" width="${num(iw * 0.48)}" height="2.4" rx="1.2" fill="${soft}"/>`
      ].join('');
    }

    case 'form': {
      return [
        `<rect x="${num(x0)}" y="${num(y0 + 2)}" width="${num(iw * 0.56)}" height="3.4" rx="1.5" fill="${mid}"/>`,
        `<rect x="${num(x0)}" y="${num(y0 + ih * 0.20)}" width="${num(iw)}" height="${num(ih * 0.18)}" rx="2" fill="${faint}" stroke="${soft}" stroke-width="0.75"/>`,
        `<rect x="${num(x0)}" y="${num(y0 + ih * 0.45)}" width="${num(iw)}" height="${num(ih * 0.18)}" rx="2" fill="${faint}" stroke="${soft}" stroke-width="0.75"/>`,
        `<rect x="${num(x0)}" y="${num(y0 + ih * 0.73)}" width="${num(iw)}" height="${num(ih * 0.20)}" rx="2" fill="${accentColor}" opacity="0.82"/>`
      ].join('');
    }

    case 'cards': {
      const cardH = ih * 0.38;
      const thumb = cardH * 0.62;
      return [
        `<rect x="${num(x0)}" y="${num(y0)}" width="${num(iw)}" height="${num(cardH)}" rx="2" fill="${faint}" stroke="${soft}" stroke-width="0.7"/>`,
        `<rect x="${num(x0 + 3)}" y="${num(y0 + 4)}" width="${num(thumb)}" height="${num(thumb)}" rx="1.5" fill="${accentColor}" opacity="0.48"/>`,
        `<rect x="${num(x0 + thumb + 6)}" y="${num(y0 + 5)}" width="${num(iw - thumb - 10)}" height="2.8" rx="1" fill="${mid}"/>`,
        `<rect x="${num(x0 + thumb + 6)}" y="${num(y0 + 11)}" width="${num((iw - thumb - 10) * 0.68)}" height="2.2" rx="1" fill="${soft}"/>`,

        `<rect x="${num(x0)}" y="${num(y0 + cardH + 5)}" width="${num(iw)}" height="${num(cardH)}" rx="2" fill="${faint}" stroke="${soft}" stroke-width="0.7"/>`,
        `<rect x="${num(x0 + 3)}" y="${num(y0 + cardH + 9)}" width="${num(thumb)}" height="${num(thumb)}" rx="1.5" fill="${soft}"/>`,
        `<rect x="${num(x0 + thumb + 6)}" y="${num(y0 + cardH + 10)}" width="${num(iw - thumb - 10)}" height="2.8" rx="1" fill="${mid}"/>`,
        `<rect x="${num(x0 + thumb + 6)}" y="${num(y0 + cardH + 16)}" width="${num((iw - thumb - 10) * 0.62)}" height="2.2" rx="1" fill="${soft}"/>`
      ].join('');
    }

    case 'grid': {
      const gap = 3.5;
      const cellW = (iw - gap) / 2;
      const topY = y0 + ih * 0.18;
      const cellH = (ih * 0.78 - gap) / 2;
      return [
        `<rect x="${num(x0)}" y="${num(y0)}" width="${num(iw)}" height="${num(ih * 0.11)}" rx="1.5" fill="${faint}" stroke="${soft}" stroke-width="0.65"/>`,
        `<rect x="${num(x0)}" y="${num(topY)}" width="${num(cellW)}" height="${num(cellH)}" rx="1.8" fill="${accentColor}" opacity="0.32" stroke="${accentColor}" stroke-opacity="0.55" stroke-width="0.65"/>`,
        `<rect x="${num(x0 + cellW + gap)}" y="${num(topY)}" width="${num(cellW)}" height="${num(cellH)}" rx="1.8" fill="${faint}" stroke="${soft}" stroke-width="0.65"/>`,
        `<rect x="${num(x0)}" y="${num(topY + cellH + gap)}" width="${num(cellW)}" height="${num(cellH)}" rx="1.8" fill="${faint}" stroke="${soft}" stroke-width="0.65"/>`,
        `<rect x="${num(x0 + cellW + gap)}" y="${num(topY + cellH + gap)}" width="${num(cellW)}" height="${num(cellH)}" rx="1.8" fill="${faint}" stroke="${soft}" stroke-width="0.65"/>`
      ].join('');
    }

    case 'detail': {
      return [
        `<rect x="${num(x0)}" y="${num(y0)}" width="${num(iw)}" height="${num(ih * 0.44)}" rx="2" fill="${accentColor}" opacity="0.24" stroke="${accentColor}" stroke-opacity="0.5" stroke-width="0.7"/>`,
        `<rect x="${num(x0)}" y="${num(y0 + ih * 0.52)}" width="${num(iw * 0.74)}" height="3.2" rx="1.2" fill="${mid}"/>`,
        `<rect x="${num(x0)}" y="${num(y0 + ih * 0.63)}" width="${num(iw)}" height="2.2" rx="1" fill="${soft}"/>`,
        `<rect x="${num(x0)}" y="${num(y0 + ih * 0.72)}" width="${num(iw * 0.82)}" height="2.2" rx="1" fill="${soft}"/>`,
        `<rect x="${num(x0)}" y="${num(y0 + ih * 0.83)}" width="${num(iw)}" height="${num(ih * 0.15)}" rx="2" fill="${accentColor}" opacity="0.78"/>`
      ].join('');
    }

    case 'summary':
    default: {
      return [
        `<rect x="${num(x0)}" y="${num(y0 + 2)}" width="${num(iw * 0.62)}" height="2.8" rx="1" fill="${mid}"/>`,
        `<rect x="${num(x0 + iw * 0.74)}" y="${num(y0 + 2)}" width="${num(iw * 0.26)}" height="2.8" rx="1" fill="${soft}"/>`,
        `<rect x="${num(x0)}" y="${num(y0 + ih * 0.22)}" width="${num(iw * 0.54)}" height="2.8" rx="1" fill="${mid}"/>`,
        `<rect x="${num(x0 + iw * 0.74)}" y="${num(y0 + ih * 0.22)}" width="${num(iw * 0.26)}" height="2.8" rx="1" fill="${soft}"/>`,
        `<rect x="${num(x0)}" y="${num(y0 + ih * 0.42)}" width="${num(iw * 0.68)}" height="2.8" rx="1" fill="${soft}"/>`,
        `<line x1="${num(x0)}" y1="${num(y0 + ih * 0.58)}" x2="${num(x0 + iw)}" y2="${num(y0 + ih * 0.58)}" stroke="${soft}" stroke-width="0.75"/>`,
        `<rect x="${num(x0)}" y="${num(y0 + ih * 0.65)}" width="${num(iw * 0.40)}" height="3" rx="1" fill="${mid}"/>`,
        `<rect x="${num(x0 + iw * 0.62)}" y="${num(y0 + ih * 0.65)}" width="${num(iw * 0.38)}" height="3" rx="1" fill="${accentColor}"/>`,
        `<rect x="${num(x0)}" y="${num(y0 + ih * 0.80)}" width="${num(iw)}" height="${num(ih * 0.18)}" rx="2" fill="${accentColor}" opacity="0.85"/>`
      ].join('');
    }
  }
}

/**
 * Renders the animated 3D perspective floor grid with synchronized SMIL yaw oscillation.
 */
function renderFloorGrid(worldScaleX, worldScaleZ, cx, cy, floorY) {
  const xMin = -255 * worldScaleX;
  const xMax = 255 * worldScaleX;
  const zMin = -92 * worldScaleZ;
  const zMax = 92 * worldScaleZ;

  const lines = [];
  const xSteps = 6;
  const zSteps = 4;

  for (let i = 0; i <= xSteps; i++) {
    const x = xMin + ((xMax - xMin) * i) / xSteps;
    lines.push([[x, floorY, zMin], [x, floorY, zMax]]);
  }
  for (let j = 0; j <= zSteps; j++) {
    const z = zMin + ((zMax - zMin) * j) / zSteps;
    lines.push([[xMin, floorY, z], [xMax, floorY, z]]);
  }

  const paths = lines.map(([a, b]) => {
    const dValues = YAW_KEYFRAMES.map((yaw) => {
      const p1 = project3d(a, yaw, 0.48, cx, cy);
      const p2 = project3d(b, yaw, 0.48, cx, cy);
      return `M${num(p1.x)},${num(p1.y)} L${num(p2.x)},${num(p2.y)}`;
    });
    return (
      `<path d="${dValues[0]}" fill="none" stroke="rgba(247,246,242,0.12)" stroke-width="0.75">` +
      `<animate attributeName="d" values="${dValues.join(';')}" keyTimes="${KEY_TIMES}" dur="${ANIM_DUR}" repeatCount="indefinite"/>` +
      `</path>`
    );
  });

  return `<g aria-hidden="true">${paths.join('')}</g>`;
}

/**
 * Renders an anonymized 3D App Flow Map SVG card matching the porto-new
 * Electric Cobalt + Warm Dusk Sand 8x8 Bayer dither design system.
 *
 * @param {'dark' | 'light'} theme
 * @param {boolean} mobile
 * @param {object} graphData
 * @returns {string} Standalone SVG markup
 */
export function renderMap3d(theme, mobile, graphData = {}) {
  const ink = palette(theme);
  const { W, pad } = frame(mobile);
  const H = mobile ? 320 : 340;
  const r = {
    x: 2,
    y: 2,
    w: W - (theme === 'light' ? 7 : 4),
    h: H - (theme === 'light' ? 7 : 4)
  };
  const innerX = r.x + pad;
  const innerW = r.w - pad * 2;

  const nodes = Array.isArray(graphData.nodes) ? graphData.nodes : [];
  const edges = Array.isArray(graphData.edges) ? graphData.edges : [];
  const flows = Array.isArray(graphData.flows) ? graphData.flows : [];
  const baseline = Boolean(graphData.baseline);
  const updatedAt = String(graphData.updatedAt || '2026-12-26');
  const hasFailure =
    nodes.some((n) => n?.status === 'failed') ||
    flows.some((f) => f?.status === 'failed');

  // Full-bleed 8x8 Bayer dither plate in activity mood
  const bg = fbmBayerPlate(
    'activity',
    mobile ? 140 : 250,
    mobile ? 112 : 106,
    { seed: theme === 'light' ? 4.85 : 4.5 }
  );
  const pl = ditherPlate(ink, r, bg, { id: 'map3d-pl', radius: 2 });

  const topBar = [
    `<text x="${num(innerX)}" y="${num(r.y + 21)}" font-family="${FONT_MONO}" font-size="${mobile ? 9.5 : 10.5}" letter-spacing="0.14em" fill="#F7F6F2" filter="url(#tshadow)">03 / E2E FLOW MAP</text>`,
    `<text x="${num(r.x + r.w - pad)}" y="${num(r.y + 21)}" text-anchor="end" font-family="${FONT_MONO}" font-size="${mobile ? 9 : 10.5}" letter-spacing="0.08em" fill="rgba(247,246,242,0.85)" filter="url(#tshadow)">FLUTTER + MAESTRO</text>`,
    swissRuler(ink, innerX, r.y + 58, innerW, {
      progress: 0.50,
      readout: '03 / 06 · E2E FLOW MAP',
      ticks: mobile ? 32 : 56
    })
  ].join('');

  // 3D Stage geometry — calibrated X/Z spread so zero phone cards overlap at any yaw angle
  const stageClipId = 'map3d-stage-clip';
  const stageRect = {
    x: innerX,
    y: r.y + 76,
    w: innerW,
    h: r.h - 106
  };
  const cx = r.x + r.w / 2;
  const cy = mobile ? r.y + 186 : r.y + 194;
  const worldScaleX = mobile ? 0.67 : 1.24;
  const worldScaleZ = mobile ? 0.45 : 0.72;
  const floorY = mobile ? 44 : 56;
  const cardW = mobile ? 40 : 56;
  const cardH = mobile ? 62 : 84;

  // Map nodes by id and precompute 3D projections across all yaw keyframes
  const nodeMap = new Map();
  const projectedNodes = nodes.map((node) => {
    const pt = [
      (Number(node.x) || 0) * worldScaleX,
      (Number(node.y) || 0) * worldScaleZ,
      (Number(node.z) || 0) * worldScaleZ
    ];
    const frames = YAW_KEYFRAMES.map((yaw) => project3d(pt, yaw, 0.50, cx, cy));
    const entry = { node, pt, frames, centerDepth: frames[0].depth };
    nodeMap.set(node.id, entry);
    return entry;
  });

  // Back-to-front depth sort at yaw=0
  projectedNodes.sort((a, b) => b.centerDepth - a.centerDepth);

  // Subtle 3D perspective floor grid
  const floorMarkup = renderFloorGrid(worldScaleX, worldScaleZ, cx, cy, floorY);

  // Animated perspective edges + traveling signal dots
  const edgeParts = [];
  for (let ei = 0; ei < edges.length; ei++) {
    const edge = edges[ei];
    const fromEntry = nodeMap.get(edge.from);
    const toEntry = nodeMap.get(edge.to);
    if (!fromEntry || !toEntry) continue;

    const edgeFailed =
      fromEntry.node.status === 'failed' || toEntry.node.status === 'failed';
    const edgeStroke = edgeFailed
      ? FAIL_RED
      : edge.flow === 'smoke'
        ? '#5AB9FC'
        : '#E8B49A';

    const dValues = [];
    const dotXs = [];
    const dotYs = [];
    const kCount = YAW_KEYFRAMES.length;

    for (let k = 0; k < kCount; k++) {
      const p1 = fromEntry.frames[k];
      const p2 = toEntry.frames[k];
      const mx = (p1.x + p2.x) / 2;
      const my = (p1.y + p2.y) / 2 - 14 * ((p1.s + p2.s) / 2);
      dValues.push(`M${num(p1.x)},${num(p1.y)} Q${num(mx)},${num(my)} ${num(p2.x)},${num(p2.y)}`);

      // Traveling signal dot smoothly progresses along the quadratic Bezier curve
      const tRaw = ((k / (kCount - 1)) + ei * 0.17) % 1;
      const omt = 1 - tRaw;
      const bx = omt * omt * p1.x + 2 * omt * tRaw * mx + tRaw * tRaw * p2.x;
      const by = omt * omt * p1.y + 2 * omt * tRaw * my + tRaw * tRaw * p2.y;
      dotXs.push(num(bx));
      dotYs.push(num(by));
    }

    edgeParts.push(
      `<path d="${dValues[0]}" fill="none" stroke="${edgeStroke}" stroke-width="1.35" stroke-opacity="0.72" stroke-dasharray="3.5 2.5">` +
      `<animate attributeName="d" values="${dValues.join(';')}" keyTimes="${KEY_TIMES}" dur="${ANIM_DUR}" repeatCount="indefinite"/>` +
      `</path>`
    );

    const dotColor = edgeFailed ? FAIL_RED : '#E8B49A';
    edgeParts.push(
      `<circle cx="${dotXs[0]}" cy="${dotYs[0]}" r="2.6" fill="${dotColor}" opacity="0.92">` +
      `<animate attributeName="cx" values="${dotXs.join(';')}" keyTimes="${KEY_TIMES}" dur="${ANIM_DUR}" repeatCount="indefinite"/>` +
      `<animate attributeName="cy" values="${dotYs.join(';')}" keyTimes="${KEY_TIMES}" dur="${ANIM_DUR}" repeatCount="indefinite"/>` +
      `</circle>`
    );
  }

  // Animated minimalist mobile phone wireframe cards
  const cardParts = projectedNodes.map(({ node, frames }) => {
    const isFailed = node.status === 'failed';
    const frameStroke = isFailed ? FAIL_RED : '#5AB9FC';
    const accentColor = isFailed ? FAIL_RED : '#5AB9FC';
    const translateVals = frames.map((f) => `${num(f.x)} ${num(f.y)}`).join(';');
    const scaleVals = frames.map((f) => `${num(f.s)}`).join(';');
    const code = esc(node.code || '');
    const label = esc(String(node.label || node.id || '').toUpperCase());
    const caption = code ? `${code} ${label}` : label;

    const halfW = cardW / 2;
    const halfH = cardH / 2;
    const notchW = cardW * 0.34;
    const dotR = mobile ? 2.1 : 2.5;

    return [
      `<g transform="translate(${num(frames[0].x)} ${num(frames[0].y)})">`,
      `<animateTransform attributeName="transform" type="translate" values="${translateVals}" keyTimes="${KEY_TIMES}" dur="${ANIM_DUR}" repeatCount="indefinite"/>`,
      `<g transform="scale(${num(frames[0].s)})">`,
      `<animateTransform attributeName="transform" type="scale" values="${scaleVals}" keyTimes="${KEY_TIMES}" dur="${ANIM_DUR}" repeatCount="indefinite"/>`,
      // Ground drop shadow
      `<rect x="${num(-halfW + 2)}" y="${num(-halfH + 3)}" width="${num(cardW)}" height="${num(cardH)}" rx="6" fill="#02040C" opacity="0.52"/>`,
      // Phone obsidian body
      `<rect x="${num(-halfW)}" y="${num(-halfH)}" width="${num(cardW)}" height="${num(cardH)}" rx="6" fill="#070B1C" stroke="${frameStroke}" stroke-width="1.25"/>`,
      // Subtle inner bezel hairline
      `<rect x="${num(-halfW + 2.2)}" y="${num(-halfH + 2.2)}" width="${num(cardW - 4.4)}" height="${num(cardH - 4.4)}" rx="4.2" fill="none" stroke="rgba(247,246,242,0.14)" stroke-width="0.6"/>`,
      // Crisp top notch bar
      `<rect x="${num(-notchW / 2)}" y="${num(-halfH + 4.5)}" width="${num(notchW)}" height="2.6" rx="1.3" fill="rgba(247,246,242,0.42)"/>`,
      // Top-right status dot
      `<circle cx="${num(halfW - 6.5)}" cy="${num(-halfH + 6.5)}" r="${num(dotR)}" fill="${accentColor}"${isFailed ? ' class="anim-pulse"' : ''}/>`,
      // Distinct minimalist wireframe UI content per kind
      wireframeScreenContent(node.kind, cardW, cardH, accentColor),
      // Home indicator pill
      `<rect x="${num(-cardW * 0.18)}" y="${num(halfH - 5.5)}" width="${num(cardW * 0.36)}" height="1.8" rx="0.9" fill="rgba(247,246,242,0.34)"/>`,
      // Crisp mono label below card
      `<text x="0" y="${num(halfH + (mobile ? 11 : 13))}" text-anchor="middle" font-family="${FONT_MONO}" font-size="${mobile ? 7.0 : 8.5}" font-weight="500" letter-spacing="${mobile ? '0.05em' : '0.08em'}" fill="#F7F6F2" filter="url(#tshadow)">${caption}</text>`,
      `</g>`,
      `</g>`
    ].join('');
  });

  // Bottom quiet legend & status strip
  const footerY = r.y + r.h - 14;
  const leftSummary = `${nodes.length} WIREFRAME SCREENS · ${flows.length} FLOWS`;
  const rightStatus = hasFailure
    ? 'FAILURE DETECTED'
    : baseline
      ? 'BASELINE TOPOLOGY · ANONYMIZED'
      : `LIVE MAESTRO E2E · ${updatedAt}`;
  const rightColor = hasFailure ? FAIL_RED : 'rgba(247,246,242,0.78)';

  const bottomStrip = [
    `<line x1="${num(innerX)}" y1="${num(footerY - 14)}" x2="${num(innerX + innerW)}" y2="${num(footerY - 14)}" stroke="rgba(247,246,242,0.18)" stroke-width="0.75"/>`,
    `<text x="${num(innerX)}" y="${num(footerY)}" font-family="${FONT_MONO}" font-size="${mobile ? 8 : 9}" letter-spacing="0.08em" fill="rgba(247,246,242,0.78)" filter="url(#tshadow)">${esc(leftSummary)}</text>`,
    `<text x="${num(innerX + innerW)}" y="${num(footerY)}" text-anchor="end" font-family="${FONT_MONO}" font-size="${mobile ? 8 : 9}" letter-spacing="0.08em" fill="${rightColor}" filter="url(#tshadow)">${esc(rightStatus)}</text>`
  ].join('');

  const defs = [
    pl.defs,
    `<clipPath id="${stageClipId}"><rect x="${num(stageRect.x)}" y="${num(stageRect.y)}" width="${num(stageRect.w)}" height="${num(stageRect.h)}" rx="2"/></clipPath>`
  ].join('');

  const body = [
    pl.markup,
    topBar,
    `<g clip-path="url(#${stageClipId})">`,
    floorMarkup,
    edgeParts.join(''),
    cardParts.join(''),
    `</g>`,
    bottomStrip
  ].join('');

  return svgDoc({
    w: W,
    h: H,
    label: `3D Mobile E2E App Flow Map — ${leftSummary}`,
    fonts: ['geist', 'mono'],
    defs,
    extraCss: `text{font-family:${FONT_SANS};}`,
    body
  });
}
