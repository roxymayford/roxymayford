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

// 17 smooth cosine-eased orbital keyframes (-21 deg -> +21 deg -> -21 deg)
// so static t=0 frames read immediately as genuine 3D extruded geometry and loop seamlessly.
const YAW_KEYFRAMES = Array.from(
  { length: 17 },
  (_, k) => -0.36 * Math.cos((2 * Math.PI * k) / 16)
);
const KEY_TIMES = Array.from({ length: 17 }, (_, i) => (i / 16).toFixed(4)).join(';');
const ANIM_DUR = '16s';
const PITCH = 0.50;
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

function ptsStr(arr) {
  return arr.map((p) => `${num(p.x)},${num(p.y)}`).join(' ');
}

function animPoly(framesPts, attrs) {
  const vals = framesPts.map(ptsStr);
  return (
    `<polygon points="${vals[0]}" ${attrs}>` +
    `<animate attributeName="points" values="${vals.join(';')}" keyTimes="${KEY_TIMES}" dur="${ANIM_DUR}" repeatCount="indefinite"/>` +
    `</polygon>`
  );
}

/**
 * Bilinearly samples a point (u, v) in [0..1]x[0..1] inside a projected 3D screen quad (tl, tr, br, bl).
 */
function bilerpSample(quad, u, v) {
  const topX = quad.tl.x + (quad.tr.x - quad.tl.x) * u;
  const topY = quad.tl.y + (quad.tr.y - quad.tl.y) * u;
  const botX = quad.bl.x + (quad.br.x - quad.bl.x) * u;
  const botY = quad.bl.y + (quad.br.y - quad.bl.y) * u;
  return {
    x: topX + (botX - topX) * v,
    y: topY + (botY - topY) * v
  };
}

/**
 * Bilinearly interpolates a sub-quad inside a projected 3D screen quad (tl, tr, br, bl)
 * so inner wireframe UI elements tilt authentically in 3D perspective.
 */
function bilerpQuad(quad, u0, v0, u1, v1) {
  return [
    bilerpSample(quad, u0, v0),
    bilerpSample(quad, u1, v0),
    bilerpSample(quad, u1, v1),
    bilerpSample(quad, u0, v1)
  ];
}

/**
 * Returns 3D-projected inner wireframe UI quads (in UV space [0..1]x[0..1]) for each screen kind.
 */
function wireframeUvSpecs(kind, accentColor) {
  const soft = 'rgba(247,246,242,0.22)';
  const mid = 'rgba(247,246,242,0.44)';
  const faint = 'rgba(247,246,242,0.13)';

  // Top notch bar + glowing status indicator quad common to all phone slabs
  const common = [
    { u0: 0.34, v0: 0.06, u1: 0.66, v1: 0.095, fill: mid },
    { u0: 0.80, v0: 0.06, u1: 0.90, v1: 0.11, fill: accentColor, opacity: 0.95 }
  ];

  switch (kind) {
    case 'splash':
      return [
        ...common,
        { u0: 0.28, v0: 0.26, u1: 0.72, v1: 0.56, fill: accentColor, opacity: 0.35, stroke: accentColor },
        { u0: 0.20, v0: 0.68, u1: 0.80, v1: 0.74, fill: mid },
        { u0: 0.30, v0: 0.79, u1: 0.70, v1: 0.83, fill: soft }
      ];
    case 'form':
      return [
        ...common,
        { u0: 0.14, v0: 0.22, u1: 0.86, v1: 0.35, fill: faint, stroke: soft },
        { u0: 0.14, v0: 0.42, u1: 0.86, v1: 0.55, fill: faint, stroke: soft },
        { u0: 0.14, v0: 0.66, u1: 0.86, v1: 0.82, fill: accentColor, opacity: 0.85 }
      ];
    case 'cards':
      return [
        ...common,
        { u0: 0.14, v0: 0.19, u1: 0.86, v1: 0.46, fill: faint, stroke: soft },
        { u0: 0.18, v0: 0.24, u1: 0.40, v1: 0.41, fill: accentColor, opacity: 0.62 },
        { u0: 0.14, v0: 0.54, u1: 0.86, v1: 0.81, fill: faint, stroke: soft }
      ];
    case 'grid':
      return [
        ...common,
        { u0: 0.14, v0: 0.18, u1: 0.86, v1: 0.26, fill: faint, stroke: soft },
        { u0: 0.14, v0: 0.32, u1: 0.47, v1: 0.55, fill: accentColor, opacity: 0.44, stroke: accentColor },
        { u0: 0.53, v0: 0.32, u1: 0.86, v1: 0.55, fill: faint, stroke: soft },
        { u0: 0.14, v0: 0.61, u1: 0.47, v1: 0.84, fill: faint, stroke: soft },
        { u0: 0.53, v0: 0.61, u1: 0.86, v1: 0.84, fill: faint, stroke: soft }
      ];
    case 'detail':
      return [
        ...common,
        { u0: 0.14, v0: 0.18, u1: 0.86, v1: 0.50, fill: accentColor, opacity: 0.32, stroke: accentColor },
        { u0: 0.14, v0: 0.57, u1: 0.72, v1: 0.63, fill: mid },
        { u0: 0.14, v0: 0.71, u1: 0.86, v1: 0.84, fill: accentColor, opacity: 0.82 }
      ];
    case 'summary':
    default:
      return [
        ...common,
        { u0: 0.14, v0: 0.20, u1: 0.86, v1: 0.27, fill: mid },
        { u0: 0.14, v0: 0.34, u1: 0.86, v1: 0.41, fill: soft },
        { u0: 0.14, v0: 0.48, u1: 0.86, v1: 0.55, fill: soft },
        { u0: 0.14, v0: 0.68, u1: 0.86, v1: 0.84, fill: accentColor, opacity: 0.86 }
      ];
  }
}

/**
 * Renders the animated 3D perspective floor grid with strong foreshortening and subtle horizon edge.
 */
function renderFloorGrid(xSpan, zSpan, cx, cy, floorY) {
  const lines = [];
  const xSteps = 8;
  const zSteps = 5;

  for (let i = 0; i <= xSteps; i++) {
    const x = -xSpan + ((xSpan * 2) * i) / xSteps;
    lines.push({ a: [x, floorY, -zSpan], b: [x, floorY, zSpan], major: i === 0 || i === xSteps });
  }
  for (let j = 0; j <= zSteps; j++) {
    const z = -zSpan + ((zSpan * 2) * j) / zSteps;
    lines.push({ a: [-xSpan, floorY, z], b: [xSpan, floorY, z], major: j === 0 || j === zSteps });
  }

  // Subtle floor plane quad tint
  const planeFrames = YAW_KEYFRAMES.map((yaw) => [
    project3d([-xSpan, floorY, -zSpan], yaw, PITCH, cx, cy),
    project3d([xSpan, floorY, -zSpan], yaw, PITCH, cx, cy),
    project3d([xSpan, floorY, zSpan], yaw, PITCH, cx, cy),
    project3d([-xSpan, floorY, zSpan], yaw, PITCH, cx, cy)
  ]);

  const gridPaths = lines.map(({ a, b, major }) => {
    const dValues = YAW_KEYFRAMES.map((yaw) => {
      const p1 = project3d(a, yaw, PITCH, cx, cy);
      const p2 = project3d(b, yaw, PITCH, cx, cy);
      return `M${num(p1.x)},${num(p1.y)} L${num(p2.x)},${num(p2.y)}`;
    });
    return (
      `<path d="${dValues[0]}" fill="none" stroke="${major ? 'rgba(90,185,252,0.34)' : 'rgba(247,246,242,0.16)'}" stroke-width="${major ? '1' : '0.75'}">` +
      `<animate attributeName="d" values="${dValues.join(';')}" keyTimes="${KEY_TIMES}" dur="${ANIM_DUR}" repeatCount="indefinite"/>` +
      `</path>`
    );
  });

  return (
    `<g aria-hidden="true">` +
    animPoly(planeFrames, 'fill="rgba(7,11,28,0.44)"') +
    gridPaths.join('') +
    `</g>`
  );
}

/**
 * Renders an anonymized, true 3D extruded perspective App Flow Map SVG card
 * matching the porto-new Electric Cobalt + Warm Dusk Sand 8x8 Bayer dither design system.
 *
 * @param {'dark' | 'light'} theme
 * @param {boolean} mobile
 * @param {object} graphData
 * @returns {string} Standalone SVG markup
 */
export function renderMap3d(theme, mobile, graphData = {}) {
  const ink = palette(theme);
  const { W, pad } = frame(mobile);
  const H = mobile ? 364 : 396;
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

  const bg = fbmBayerPlate(
    'activity',
    mobile ? 140 : 250,
    mobile ? 116 : 112,
    { seed: theme === 'light' ? 4.85 : 4.5 }
  );
  const pl = ditherPlate(ink, r, bg, { id: 'map3d-pl', radius: 2 });

  const hudFontSize = mobile ? 7.5 : 8.2;
  const topBar = [
    `<text x="${num(innerX)}" y="${num(r.y + 21)}" font-family="${FONT_MONO}" font-size="${mobile ? 9.5 : 10.5}" letter-spacing="0.14em" fill="#F7F6F2" filter="url(#tshadow)">03 / E2E FLOW MAP</text>`,
    `<text x="${num(r.x + r.w - pad)}" y="${num(r.y + 21)}" text-anchor="end" font-family="${FONT_MONO}" font-size="${mobile ? 9 : 10.5}" letter-spacing="0.08em" fill="rgba(247,246,242,0.85)" filter="url(#tshadow)">3D ISOMETRIC · MAESTRO</text>`,
    swissRuler(ink, innerX, r.y + 56, innerW, {
      progress: 0.50,
      readout: '03 / 06 · 3D E2E FLOW MAP',
      ticks: mobile ? 32 : 56
    }),
    `<text x="${num(innerX)}" y="${num(r.y + 82)}" font-family="${FONT_MONO}" font-size="${hudFontSize}" letter-spacing="0.08em" fill="rgba(247,246,242,0.84)" filter="url(#tshadow)"><tspan fill="#5AB9FC">●</tspan> SMOKE<tspan dx="${mobile ? 8 : 12}" fill="#E8B49A">●</tspan> CHECKOUT</text>`,
    `<text x="${num(innerX + innerW)}" y="${num(r.y + 82)}" text-anchor="end" font-family="${FONT_MONO}" font-size="${hudFontSize}" letter-spacing="0.08em" fill="rgba(247,246,242,0.68)" filter="url(#tshadow)">YAW ±21° · ORBITAL 3D</text>`
  ].join('');

  const stageClipId = 'map3d-stage-clip';
  const stageRect = {
    x: innerX,
    y: r.y + 86,
    w: innerW,
    h: r.h - 116
  };
  const cx = r.x + r.w / 2;
  const cy = mobile ? r.y + 194 : r.y + 208;
  const worldScaleX = mobile ? 0.64 : 1.24;
  const worldScaleZ = mobile ? 0.90 : 1.20;
  const floorY = mobile ? 60 : 76;
  const slabW = mobile ? 39 : 60;
  const slabH = mobile ? 64 : 94;
  const slabThick = mobile ? 11 : 16;
  const floatY = mobile ? -16 : -22;

  // Floor grid spans
  const floorMarkup = renderFloorGrid(
    mobile ? 190 : 350,
    mobile ? 95 : 145,
    cx,
    cy,
    floorY
  );

  // Precompute true 3D projected slab corners, extrusion walls, floor pedestals, shadows & anchor pins
  const nodeMap = new Map();
  const projectedNodes = nodes.map((node) => {
    const wx = (Number(node.x) || 0) * worldScaleX;
    const wy = (Number(node.y) || 0) + floatY;
    const wz = (Number(node.z) || 0) * worldScaleZ;
    const hw = slabW / 2;
    const hh = slabH / 2;
    const isBackRow = Number(node.z) > 0;

    const frames = YAW_KEYFRAMES.map((yaw) => {
      // Front face of 3D floating phone slab
      const tl = project3d([wx - hw, wy - hh, wz], yaw, PITCH, cx, cy);
      const tr = project3d([wx + hw, wy - hh, wz], yaw, PITCH, cx, cy);
      const br = project3d([wx + hw, wy + hh, wz], yaw, PITCH, cx, cy);
      const bl = project3d([wx - hw, wy + hh, wz], yaw, PITCH, cx, cy);
      // Extruded back face (-slabThick along Z)
      const btl = project3d([wx - hw, wy - hh, wz - slabThick], yaw, PITCH, cx, cy);
      const btr = project3d([wx + hw, wy - hh, wz - slabThick], yaw, PITCH, cx, cy);
      const bbr = project3d([wx + hw, wy + hh, wz - slabThick], yaw, PITCH, cx, cy);
      const bbl = project3d([wx - hw, wy + hh, wz - slabThick], yaw, PITCH, cx, cy);
      // Center + floor pin + concentric pedestal pad + floor shadow quad
      const center = project3d([wx, wy, wz], yaw, PITCH, cx, cy);
      const botMid = project3d([wx, wy + hh, wz], yaw, PITCH, cx, cy);
      const floorPin = project3d([wx, floorY, wz], yaw, PITCH, cx, cy);
      const padW = hw * 1.18;
      const padD = slabThick * 1.85;
      const padQuad = [
        project3d([wx - padW, floorY, wz - padD], yaw, PITCH, cx, cy),
        project3d([wx + padW, floorY, wz - padD], yaw, PITCH, cx, cy),
        project3d([wx + padW, floorY, wz + padD * 0.5], yaw, PITCH, cx, cy),
        project3d([wx - padW, floorY, wz + padD * 0.5], yaw, PITCH, cx, cy)
      ];
      const shW = hw * 0.92;
      const shD = slabThick * 1.45;
      const shadowQuad = [
        project3d([wx - shW, floorY, wz - shD], yaw, PITCH, cx, cy),
        project3d([wx + shW, floorY, wz - shD], yaw, PITCH, cx, cy),
        project3d([wx + shW, floorY, wz + shD * 0.5], yaw, PITCH, cx, cy),
        project3d([wx - shW, floorY, wz + shD * 0.5], yaw, PITCH, cx, cy)
      ];
      const labelPos = isBackRow
        ? project3d([wx, wy - hh - (mobile ? 13 : 17), wz], yaw, PITCH, cx, cy)
        : project3d([wx, floorY + (mobile ? 11 : 14), wz - (mobile ? 12 : 16)], yaw, PITCH, cx, cy);

      return {
        tl, tr, br, bl,
        btl, btr, bbr, bbl,
        center, botMid, floorPin, padQuad, shadowQuad, labelPos
      };
    });

    const entry = { node, wx, wy, wz, frames, sortDepth: frames[0].center.depth };
    nodeMap.set(node.id, entry);
    return entry;
  });

  // Back-to-front painter sort at t=0 (initial 3/4 view)
  projectedNodes.sort((a, b) => b.sortDepth - a.sortDepth);

  // 3D elevated parabolic flow arcs + projected floor shadow arcs + 2 staggered traveling signal comets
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

    const dArcValues = [];
    const dFloorValues = [];
    const headXs = [];
    const headYs = [];
    const tailXs = [];
    const tailYs = [];
    const kCount = YAW_KEYFRAMES.length;

    const midWx = (fromEntry.wx + toEntry.wx) / 2;
    const midWz = (fromEntry.wz + toEntry.wz) / 2;
    const apexWy = floatY - (mobile ? 32 : 44);

    for (let k = 0; k < kCount; k++) {
      const yaw = YAW_KEYFRAMES[k];
      const p1 = fromEntry.frames[k].center;
      const p2 = toEntry.frames[k].center;
      const pApex = project3d([midWx, apexWy, midWz], yaw, PITCH, cx, cy);
      dArcValues.push(`M${num(p1.x)},${num(p1.y)} Q${num(pApex.x)},${num(pApex.y)} ${num(p2.x)},${num(p2.y)}`);

      const f1 = fromEntry.frames[k].floorPin;
      const f2 = toEntry.frames[k].floorPin;
      dFloorValues.push(`M${num(f1.x)},${num(f1.y)} L${num(f2.x)},${num(f2.y)}`);

      const tHead = ((k / (kCount - 1)) + ei * 0.17) % 1;
      const omtH = 1 - tHead;
      headXs.push(num(omtH * omtH * p1.x + 2 * omtH * tHead * pApex.x + tHead * tHead * p2.x));
      headYs.push(num(omtH * omtH * p1.y + 2 * omtH * tHead * pApex.y + tHead * tHead * p2.y));

      const tTail = (tHead - 0.075 + 1) % 1;
      const omtT = 1 - tTail;
      tailXs.push(num(omtT * omtT * p1.x + 2 * omtT * tTail * pApex.x + tTail * tTail * p2.x));
      tailYs.push(num(omtT * omtT * p1.y + 2 * omtT * tTail * pApex.y + tTail * tTail * p2.y));
    }

    // Subtle floor route trace
    edgeParts.push(
      `<path d="${dFloorValues[0]}" fill="none" stroke="${edgeStroke}" stroke-width="1" stroke-opacity="0.28" stroke-dasharray="2 3">` +
      `<animate attributeName="d" values="${dFloorValues.join(';')}" keyTimes="${KEY_TIMES}" dur="${ANIM_DUR}" repeatCount="indefinite"/>` +
      `</path>`
    );

    // Elevated 3D parabolic flow arc
    edgeParts.push(
      `<path d="${dArcValues[0]}" fill="none" stroke="${edgeStroke}" stroke-width="1.5" stroke-opacity="0.86" stroke-dasharray="4 2.5">` +
      `<animate attributeName="d" values="${dArcValues.join(';')}" keyTimes="${KEY_TIMES}" dur="${ANIM_DUR}" repeatCount="indefinite"/>` +
      `</path>`
    );

    // 2 staggered animated signal comets: bright head + trailing pulse
    const headColor = edgeFailed ? FAIL_RED : '#FFE5CE';
    const tailColor = edgeFailed ? '#FF6B8A' : edgeStroke;
    edgeParts.push(
      `<circle cx="${tailXs[0]}" cy="${tailYs[0]}" r="1.9" fill="${tailColor}" opacity="0.72">` +
      `<animate attributeName="cx" values="${tailXs.join(';')}" keyTimes="${KEY_TIMES}" dur="${ANIM_DUR}" repeatCount="indefinite"/>` +
      `<animate attributeName="cy" values="${tailYs.join(';')}" keyTimes="${KEY_TIMES}" dur="${ANIM_DUR}" repeatCount="indefinite"/>` +
      `</circle>`
    );
    edgeParts.push(
      `<circle cx="${headXs[0]}" cy="${headYs[0]}" r="2.8" fill="${headColor}" opacity="0.96">` +
      `<animate attributeName="cx" values="${headXs.join(';')}" keyTimes="${KEY_TIMES}" dur="${ANIM_DUR}" repeatCount="indefinite"/>` +
      `<animate attributeName="cy" values="${headYs.join(';')}" keyTimes="${KEY_TIMES}" dur="${ANIM_DUR}" repeatCount="indefinite"/>` +
      `</circle>`
    );
  }

  // Render true 3D extruded phone slabs (back-to-front) and keep captions in a top overlay
  const labelParts = [];
  const cardParts = projectedNodes.map(({ node, frames }) => {
    const isFailed = node.status === 'failed';
    const frameStroke = isFailed ? FAIL_RED : '#5AB9FC';
    const screenBorder = isFailed ? FAIL_RED : '#72C4FF';
    const topWallFill = isFailed ? '#C42446' : '#3E6BFF';
    const leftWallFill = isFailed ? '#8F1630' : '#1638D6';
    const rightWallFill = isFailed ? '#6A1024' : '#0D2080';
    const bottomWallFill = isFailed ? '#4F0A1B' : '#091454';
    const padFill = isFailed ? 'rgba(255,42,82,0.16)' : 'rgba(19,50,214,0.16)';
    const accentColor = isFailed ? FAIL_RED : '#5AB9FC';

    const code = esc(node.code || '');
    const label = esc(String(node.label || node.id || '').toUpperCase());
    const caption = code ? `${code} ${label}` : label;

    // Concentric glowing floor pedestal halo
    const padPoly = animPoly(
      frames.map((f) => f.padQuad),
      `fill="${padFill}" stroke="${frameStroke}" stroke-opacity="0.48" stroke-width="0.8"`
    );

    // Soft dark floor shadow polygon
    const shadowPoly = animPoly(
      frames.map((f) => f.shadowQuad),
      'fill="#02040C" opacity="0.58"'
    );

    // Vertical 3D depth tether from floor grid up to floating phone slab
    const pinD = frames.map((f) => `M${num(f.floorPin.x)},${num(f.floorPin.y)} L${num(f.botMid.x)},${num(f.botMid.y)}`);
    const pinLine =
      `<path d="${pinD[0]}" fill="none" stroke="${frameStroke}" stroke-width="1" stroke-opacity="0.62" stroke-dasharray="2 2">` +
      `<animate attributeName="d" values="${pinD.join(';')}" keyTimes="${KEY_TIMES}" dur="${ANIM_DUR}" repeatCount="indefinite"/>` +
      `</path>`;

    const baseDot =
      `<circle cx="${num(frames[0].floorPin.x)}" cy="${num(frames[0].floorPin.y)}" r="2.6" fill="${frameStroke}" opacity="0.88">` +
      `<animate attributeName="cx" values="${frames.map((f) => num(f.floorPin.x)).join(';')}" keyTimes="${KEY_TIMES}" dur="${ANIM_DUR}" repeatCount="indefinite"/>` +
      `<animate attributeName="cy" values="${frames.map((f) => num(f.floorPin.y)).join(';')}" keyTimes="${KEY_TIMES}" dur="${ANIM_DUR}" repeatCount="indefinite"/>` +
      `</circle>`;

    // Directional beveled 3D chassis walls
    const bottomWall = animPoly(
      frames.map((f) => [f.bbl, f.bbr, f.br, f.bl]),
      `fill="${bottomWallFill}" stroke="${frameStroke}" stroke-width="0.6" opacity="0.92"`
    );
    const leftWall = animPoly(
      frames.map((f) => [f.btl, f.tl, f.bl, f.bbl]),
      `fill="${leftWallFill}" stroke="${frameStroke}" stroke-width="0.65" opacity="0.92"`
    );
    const rightWall = animPoly(
      frames.map((f) => [f.tr, f.btr, f.bbr, f.br]),
      `fill="${rightWallFill}" stroke="${frameStroke}" stroke-width="0.65" opacity="0.92"`
    );
    const topWall = animPoly(
      frames.map((f) => [f.btl, f.btr, f.tr, f.tl]),
      `fill="${topWallFill}" stroke="${frameStroke}" stroke-width="0.65" opacity="0.94"`
    );

    // Front OLED 3D perspective screen quad
    const frontQuad = animPoly(
      frames.map((f) => [f.tl, f.tr, f.br, f.bl]),
      `fill="#060A18" stroke="${screenBorder}" stroke-width="1.35"`
    );

    // Subtle diagonal 3D glass reflection sheen across upper-left corner
    const sheenPoly = animPoly(
      frames.map((f) => [
        bilerpSample(f, 0.03, 0.03),
        bilerpSample(f, 0.62, 0.03),
        bilerpSample(f, 0.28, 0.42),
        bilerpSample(f, 0.03, 0.42)
      ]),
      'fill="rgba(199,232,255,0.09)"'
    );

    // Bilinear-projected 3D wireframe UI shapes inside the screen quad
    const uvSpecs = wireframeUvSpecs(node.kind, accentColor);
    const uiPolys = uvSpecs.map((spec) => {
      const qFrames = frames.map((f) => bilerpQuad(f, spec.u0, spec.v0, spec.u1, spec.v1));
      const attrs = [
        `fill="${spec.fill}"`,
        spec.opacity != null ? `opacity="${spec.opacity}"` : '',
        spec.stroke ? `stroke="${spec.stroke}" stroke-width="0.65"` : ''
      ].filter(Boolean).join(' ');
      return animPoly(qFrames, attrs);
    }).join('');

    // Animated label inside a crisp compact dark obsidian pill (back-row above phone, front-row below pedestal)
    const pillW = caption.length * (mobile ? 5.2 : 6.1) + 12;
    const labelTranslateVals = frames.map((f) => `${num(f.labelPos.x)} ${num(f.labelPos.y)}`).join(';');
    const labelMarkup = [
      `<g transform="translate(${num(frames[0].labelPos.x)} ${num(frames[0].labelPos.y)})">`,
      `<animateTransform attributeName="transform" type="translate" values="${labelTranslateVals}" keyTimes="${KEY_TIMES}" dur="${ANIM_DUR}" repeatCount="indefinite"/>`,
      `<rect x="${num(-pillW / 2)}" y="-9.5" width="${num(pillW)}" height="13.5" rx="2" fill="rgba(7,11,28,0.88)" stroke="${frameStroke}" stroke-opacity="0.55" stroke-width="0.75"/>`,
      `<text x="0" y="0.5" text-anchor="middle" font-family="${FONT_MONO}" font-size="${mobile ? 7.2 : 8.4}" font-weight="600" letter-spacing="${mobile ? '0.05em' : '0.07em'}" fill="#F7F6F2">${caption}</text>`,
      `</g>`
    ].join('');

    labelParts.push(labelMarkup);
    return padPoly + shadowPoly + pinLine + baseDot + bottomWall + leftWall + rightWall + topWall + frontQuad + uiPolys + sheenPoly;
  });

  // Bottom quiet legend & status strip
  const footerY = r.y + r.h - 14;
  const leftSummary = `${nodes.length} 3D WIREFRAME SCREENS · ${flows.length} FLOWS`;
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
    labelParts.join(''),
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
