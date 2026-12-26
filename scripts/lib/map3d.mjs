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

// Start at a bold 3/4 architectural perspective angle (-22 deg -> +22 deg -> -22 deg)
// so even static t=0 frames read immediately as genuine 3D extruded geometry.
const YAW_KEYFRAMES = [-0.38, -0.20, 0, 0.20, 0.38, 0.20, 0, -0.20, -0.38];
const KEY_TIMES = '0;0.125;0.25;0.375;0.5;0.625;0.75;0.875;1';
const ANIM_DUR = '14s';
const PITCH = 0.52;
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
 * Bilinearly interpolates a sub-quad inside a projected 3D screen quad (tl, tr, br, bl)
 * so inner wireframe UI elements tilt authentically in 3D perspective.
 */
function bilerpQuad(quad, u0, v0, u1, v1) {
  const sample = (u, v) => {
    const topX = quad.tl.x + (quad.tr.x - quad.tl.x) * u;
    const topY = quad.tl.y + (quad.tr.y - quad.tl.y) * u;
    const botX = quad.bl.x + (quad.br.x - quad.bl.x) * u;
    const botY = quad.bl.y + (quad.br.y - quad.bl.y) * u;
    return {
      x: topX + (botX - topX) * v,
      y: topY + (botY - topY) * v
    };
  };
  return [sample(u0, v0), sample(u1, v0), sample(u1, v1), sample(u0, v1)];
}

/**
 * Returns 3D-projected inner wireframe UI quads (in UV space [0..1]x[0..1]) for each screen kind.
 */
function wireframeUvSpecs(kind, accentColor) {
  const soft = 'rgba(247,246,242,0.22)';
  const mid = 'rgba(247,246,242,0.44)';
  const faint = 'rgba(247,246,242,0.13)';

  // Top notch bar common to all phone slabs
  const common = [
    { u0: 0.34, v0: 0.06, u1: 0.66, v1: 0.095, fill: mid }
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
  const H = mobile ? 336 : 364;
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

  const topBar = [
    `<text x="${num(innerX)}" y="${num(r.y + 21)}" font-family="${FONT_MONO}" font-size="${mobile ? 9.5 : 10.5}" letter-spacing="0.14em" fill="#F7F6F2" filter="url(#tshadow)">03 / E2E FLOW MAP</text>`,
    `<text x="${num(r.x + r.w - pad)}" y="${num(r.y + 21)}" text-anchor="end" font-family="${FONT_MONO}" font-size="${mobile ? 9 : 10.5}" letter-spacing="0.08em" fill="rgba(247,246,242,0.85)" filter="url(#tshadow)">3D ISOMETRIC · MAESTRO</text>`,
    swissRuler(ink, innerX, r.y + 56, innerW, {
      progress: 0.50,
      readout: '03 / 06 · 3D E2E FLOW MAP',
      ticks: mobile ? 32 : 56
    })
  ].join('');

  const stageClipId = 'map3d-stage-clip';
  const stageRect = {
    x: innerX,
    y: r.y + 72,
    w: innerW,
    h: r.h - 102
  };
  const cx = r.x + r.w / 2;
  const cy = mobile ? r.y + 198 : r.y + 206;
  const worldScaleX = mobile ? 0.64 : 1.26;
  const worldScaleZ = mobile ? 0.78 : 1.08;
  const floorY = mobile ? 52 : 64;
  const slabW = mobile ? 34 : 50;
  const slabH = mobile ? 54 : 76;
  const slabThick = mobile ? 9 : 13;
  const floatY = mobile ? -8 : -10;

  // Floor grid spans
  const floorMarkup = renderFloorGrid(
    mobile ? 185 : 340,
    mobile ? 88 : 135,
    cx,
    cy,
    floorY
  );

  // Precompute true 3D projected slab corners, extrusion walls, floor shadows & anchor pins
  const nodeMap = new Map();
  const projectedNodes = nodes.map((node) => {
    const wx = (Number(node.x) || 0) * worldScaleX;
    const wy = (Number(node.y) || 0) + floatY;
    const wz = (Number(node.z) || 0) * worldScaleZ;
    const hw = slabW / 2;
    const hh = slabH / 2;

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
      // Center + floor pin + floor shadow quad
      const center = project3d([wx, wy, wz], yaw, PITCH, cx, cy);
      const botMid = project3d([wx, wy + hh, wz], yaw, PITCH, cx, cy);
      const floorPin = project3d([wx, floorY, wz], yaw, PITCH, cx, cy);
      const shW = hw * 0.92;
      const shD = slabThick * 1.45;
      const shadowQuad = [
        project3d([wx - shW, floorY, wz - shD], yaw, PITCH, cx, cy),
        project3d([wx + shW, floorY, wz - shD], yaw, PITCH, cx, cy),
        project3d([wx + shW, floorY, wz + shD * 0.5], yaw, PITCH, cx, cy),
        project3d([wx - shW, floorY, wz + shD * 0.5], yaw, PITCH, cx, cy)
      ];
      const labelPos = project3d([wx, floorY + 12, wz + 14], yaw, PITCH, cx, cy);

      return {
        tl, tr, br, bl,
        btl, btr, bbr, bbl,
        center, botMid, floorPin, shadowQuad, labelPos
      };
    });

    const entry = { node, wx, wy, wz, frames, sortDepth: frames[0].center.depth };
    nodeMap.set(node.id, entry);
    return entry;
  });

  // Back-to-front painter sort at t=0 (initial 3/4 view)
  projectedNodes.sort((a, b) => b.sortDepth - a.sortDepth);

  // 3D elevated parabolic flow arcs + projected floor shadow arcs + traveling signal dots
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
    const dotXs = [];
    const dotYs = [];
    const kCount = YAW_KEYFRAMES.length;

    const midWx = (fromEntry.wx + toEntry.wx) / 2;
    const midWz = (fromEntry.wz + toEntry.wz) / 2;
    const apexWy = floatY - (mobile ? 26 : 36);

    for (let k = 0; k < kCount; k++) {
      const yaw = YAW_KEYFRAMES[k];
      const p1 = fromEntry.frames[k].center;
      const p2 = toEntry.frames[k].center;
      const pApex = project3d([midWx, apexWy, midWz], yaw, PITCH, cx, cy);
      dArcValues.push(`M${num(p1.x)},${num(p1.y)} Q${num(pApex.x)},${num(pApex.y)} ${num(p2.x)},${num(p2.y)}`);

      const f1 = fromEntry.frames[k].floorPin;
      const f2 = toEntry.frames[k].floorPin;
      dFloorValues.push(`M${num(f1.x)},${num(f1.y)} L${num(f2.x)},${num(f2.y)}`);

      const tRaw = ((k / (kCount - 1)) + ei * 0.17) % 1;
      const omt = 1 - tRaw;
      const bx = omt * omt * p1.x + 2 * omt * tRaw * pApex.x + tRaw * tRaw * p2.x;
      const by = omt * omt * p1.y + 2 * omt * tRaw * pApex.y + tRaw * tRaw * p2.y;
      dotXs.push(num(bx));
      dotYs.push(num(by));
    }

    // Subtle floor route trace
    edgeParts.push(
      `<path d="${dFloorValues[0]}" fill="none" stroke="${edgeStroke}" stroke-width="1" stroke-opacity="0.26" stroke-dasharray="2 3">` +
      `<animate attributeName="d" values="${dFloorValues.join(';')}" keyTimes="${KEY_TIMES}" dur="${ANIM_DUR}" repeatCount="indefinite"/>` +
      `</path>`
    );

    // Elevated 3D parabolic flow arc
    edgeParts.push(
      `<path d="${dArcValues[0]}" fill="none" stroke="${edgeStroke}" stroke-width="1.45" stroke-opacity="0.82" stroke-dasharray="4 2.5">` +
      `<animate attributeName="d" values="${dArcValues.join(';')}" keyTimes="${KEY_TIMES}" dur="${ANIM_DUR}" repeatCount="indefinite"/>` +
      `</path>`
    );

    const dotColor = edgeFailed ? FAIL_RED : '#FFE5CE';
    edgeParts.push(
      `<circle cx="${dotXs[0]}" cy="${dotYs[0]}" r="2.8" fill="${dotColor}" opacity="0.95">` +
      `<animate attributeName="cx" values="${dotXs.join(';')}" keyTimes="${KEY_TIMES}" dur="${ANIM_DUR}" repeatCount="indefinite"/>` +
      `<animate attributeName="cy" values="${dotYs.join(';')}" keyTimes="${KEY_TIMES}" dur="${ANIM_DUR}" repeatCount="indefinite"/>` +
      `</circle>`
    );
  }

  // Render true 3D extruded phone slabs (back-to-front) and keep captions in a top overlay
  const labelParts = [];
  const cardParts = projectedNodes.map(({ node, frames }) => {
    const isFailed = node.status === 'failed';
    const frameStroke = isFailed ? FAIL_RED : '#5AB9FC';
    const wallFill = isFailed ? '#8C1630' : '#1332D6';
    const topWallFill = isFailed ? '#B82040' : '#2E5BFF';
    const accentColor = isFailed ? FAIL_RED : '#5AB9FC';

    const code = esc(node.code || '');
    const label = esc(String(node.label || node.id || '').toUpperCase());
    const caption = code ? `${code} ${label}` : label;

    // Floor shadow polygon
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

    // 3D Extruded walls: top bevel, left bevel, right bevel (always project cleanly across -22..+22 deg yaw)
    const topWall = animPoly(
      frames.map((f) => [f.btl, f.btr, f.tr, f.tl]),
      `fill="${topWallFill}" stroke="${frameStroke}" stroke-width="0.65" opacity="0.92"`
    );
    const leftWall = animPoly(
      frames.map((f) => [f.btl, f.tl, f.bl, f.bbl]),
      `fill="${wallFill}" stroke="${frameStroke}" stroke-width="0.65" opacity="0.90"`
    );
    const rightWall = animPoly(
      frames.map((f) => [f.tr, f.btr, f.bbr, f.br]),
      `fill="${wallFill}" stroke="${frameStroke}" stroke-width="0.65" opacity="0.90"`
    );

    // Front 3D perspective screen quad
    const frontQuad = animPoly(
      frames.map((f) => [f.tl, f.tr, f.br, f.bl]),
      `fill="#070B1C" stroke="${frameStroke}" stroke-width="1.3"`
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

    // Animated label anchored on the 3D floor plane below the depth pin
    const labelTranslateVals = frames.map((f) => `${num(f.labelPos.x)} ${num(f.labelPos.y)}`).join(';');
    const labelMarkup = [
      `<g transform="translate(${num(frames[0].labelPos.x)} ${num(frames[0].labelPos.y)})">`,
      `<animateTransform attributeName="transform" type="translate" values="${labelTranslateVals}" keyTimes="${KEY_TIMES}" dur="${ANIM_DUR}" repeatCount="indefinite"/>`,
      `<text x="0" y="0" text-anchor="middle" font-family="${FONT_MONO}" font-size="${mobile ? 7.2 : 8.8}" font-weight="600" letter-spacing="${mobile ? '0.05em' : '0.08em'}" fill="#F7F6F2" filter="url(#tshadow)">${caption}</text>`,
      `</g>`
    ].join('');

    labelParts.push(labelMarkup);
    return shadowPoly + pinLine + baseDot + leftWall + rightWall + topWall + frontQuad + uiPolys;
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
