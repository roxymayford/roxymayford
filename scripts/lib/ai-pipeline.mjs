import { BAYER_8, fbm } from './bayer.mjs';
import { toDataUri } from './png.mjs';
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

function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstep(e0, e1, x) {
  const t = clamp01((x - e0) / Math.max(1e-5, e1 - e0));
  return t * t * (3 - 2 * t);
}

function hash2(px, py) {
  const d = px * 127.1 + py * 311.7;
  const s = Math.sin(d) * 43758.5453123;
  return s - Math.floor(s);
}

/**
 * Generates an 8x8 Bayer ordered-dithered Volcanic Strata + Aerodynamic Sky plate:
 * - Upper wind-tunnel sky: Deep Midnight Cobalt (#070E3B) + Royal Cobalt (#1432A8) FBM Bayer
 * - Lower sculpted volcanic caldera peak & basalt flanks: Deep Obsidian (#070B1C),
 *   Electric Cobalt strata (#1332D6), and glowing molten Ember Vermilion (#EB6438) +
 *   Warm Dusk Sand (#E8B49A) Bayer-dithered magma chamber & summit vent!
 */
export function volcanicStrataBayerPlate(width, height, { mobile = false, seed = 6.2 } = {}) {
  const rgba = new Uint8Array(width * height * 4);
  const asp = width / Math.max(1, height);

  const skyDark = [7, 14, 59];      // #070E3B
  const skyMid  = [20, 50, 168];    // #1432A8
  const basalt  = [7, 11, 28];      // #070B1C
  const strata  = [19, 50, 214];    // #1332D6
  const ember   = [235, 100, 56];   // #EB6438
  const magmaHi = [232, 180, 154];  // #E8B49A

  // Volcanic peak center aligned right under 05 LLM CORE
  const peakU = mobile ? 0.50 : 0.67;
  const peakBaseV = mobile ? 0.68 : 0.64;

  for (let y = 0; y < height; y++) {
    const v = (y + 0.5) / height;
    const by = (y & 7) << 3;
    const row = y * width;

    for (let x = 0; x < width; x++) {
      const u = (x + 0.5) / width;
      const b = BAYER_8[by + (x & 7)];
      const jitter = hash2(x, y) * 0.12 - 0.06;
      const threshold = clamp01(b + jitter);

      // Sculpted volcanic cone + secondary geological flank ridge
      const du = (u - peakU) * (mobile ? 1.55 : 1.75);
      const cone = Math.exp(-(du * du) * 5.2) * (mobile ? 0.14 : 0.17);
      const craterDip = Math.exp(-(du * du) * 62.0) * 0.022;
      const flank = Math.sin(u * 6.5 + 0.9) * 0.018 + Math.cos(u * 13.0) * 0.008;
      const ridgeV = peakBaseV - cone + craterDip + flank;

      const off = (row + x) << 2;
      let rgb;

      if (v < ridgeV) {
        // Upper aerodynamic wind-tunnel sky with subtle laminar FBM Bayer bands
        const qx = (u - 0.5) * asp * 1.25 + seed;
        const qy = (v - 0.5) * 1.45 - 0.4;
        const n1 = fbm(qx, qy);
        const n2 = fbm(qx + n1 * 1.3, qy + n1 * 0.9);
        const laminar = Math.sin((v * 10 + (u - peakU) * 1.2) * Math.PI) * 0.04;
        const skyField = smoothstep(0.18, 0.84, n2 * 0.82 + (1 - v) * 0.22 + laminar);

        // Subtle molten thermal glow radiating just above the volcanic summit vent
        const ventDist = Math.hypot((u - peakU) * (mobile ? 2.4 : 3.2), (v - (ridgeV - 0.01)) * 4.0);
        const ventGlow = Math.exp(-ventDist * 2.8) * 0.62;

        if (ventGlow > threshold + 0.18) {
          rgb = ventGlow > threshold + 0.36 ? magmaHi : ember;
        } else {
          rgb = skyField > threshold ? skyMid : skyDark;
        }
      } else {
        // Inside the volcanic mountain: layered geological strata + molten magma core
        const depthIntoCone = v - ridgeV;
        const strataWave = Math.sin((depthIntoCone * 26 + Math.sin(u * 9) * 0.6) * Math.PI);
        const strataField = clamp01(0.24 + strataWave * 0.22 - depthIntoCone * 0.6);

        // Central magma conduit rising from deep base chamber up to summit vent
        const conduitW = 0.045 + smoothstep(0.0, 0.35, depthIntoCone) * 0.16;
        const magmaDist = Math.abs(u - peakU) / Math.max(0.02, conduitW);
        const chamber = Math.exp(-magmaDist * magmaDist * 1.65) * smoothstep(0.0, 0.04, depthIntoCone + 0.02);
        const rimGlow = Math.exp(-depthIntoCone * 24.0) * Math.exp(-(du * du) * 10.0) * 0.72;
        const magmaEnergy = clamp01(chamber * 0.76 + rimGlow);

        if (magmaEnergy > threshold + 0.28) {
          rgb = magmaHi;
        } else if (magmaEnergy > threshold + 0.06) {
          rgb = ember;
        } else if (strataField > threshold + 0.08) {
          rgb = strata;
        } else {
          rgb = basalt;
        }
      }

      rgba[off] = rgb[0];
      rgba[off + 1] = rgb[1];
      rgba[off + 2] = rgb[2];
      rgba[off + 3] = 255;
    }
  }

  return toDataUri(width, height, rgba);
}

/**
 * Renders the animated Aerodynamic + 8x8 Bayer Volcanic-Strata AI Engineering Pipeline SVG card
 * covering Ingest, Embedding, RAG, System Prompt, LLM Core, Guardrails, and LoRA/QLoRA Fine-Tuning.
 *
 * @param {'dark' | 'light'} theme
 * @param {boolean} mobile
 * @returns {string} Standalone SVG markup
 */
export function renderAiPipeline(theme, mobile) {
  const ink = palette(theme);
  const { W, pad } = frame(mobile);
  const H = mobile ? 436 : 384;
  const r = {
    x: 2,
    y: 2,
    w: W - (theme === 'light' ? 7 : 4),
    h: H - (theme === 'light' ? 7 : 4)
  };
  const innerX = r.x + pad;
  const innerW = r.w - pad * 2;

  const bg = volcanicStrataBayerPlate(
    mobile ? 140 : 260,
    mobile ? 150 : 124,
    { mobile, seed: theme === 'light' ? 6.6 : 6.2 }
  );
  const pl = ditherPlate(ink, r, bg, { id: 'ai-pl', radius: 2 });

  const topBar = [
    `<text x="${num(innerX)}" y="${num(r.y + 21)}" font-family="${FONT_MONO}" font-size="${mobile ? 9.5 : 10.5}" letter-spacing="0.14em" fill="#F7F6F2" filter="url(#tshadow)">02B / AI PIPELINE</text>`,
    `<text x="${num(r.x + r.w - pad)}" y="${num(r.y + 21)}" text-anchor="end" font-family="${FONT_MONO}" font-size="${mobile ? 8.5 : 10}" letter-spacing="0.08em" fill="#FFE5CE" filter="url(#tshadow)">RAG · GUARDRAILS · FINE-TUNING</text>`,
    swissRuler(ink, innerX, r.y + 56, innerW, {
      progress: 0.40,
      readout: '02B / 06 · AI SYSTEMS PIPELINE',
      ticks: mobile ? 32 : 56
    })
  ].join('');

  const defs = [pl.defs];
  const stageParts = [];

  if (mobile) {
    // Mobile 400px: clean 2-row aerodynamic serpentine RAG flow + lower volcanic Fine-Tuning conduit
    const row1Y = r.y + 114;
    const row2Y = r.y + 194;
    const colXs = [innerX + 54, innerX + innerW / 2, innerX + innerW - 54];
    const nodeW = 104;
    const nodeH = 44;

    const ragNodes = [
      { code: '01', title: 'INGEST',     sub: 'Chunk · Clean',   x: colXs[0], y: row1Y, accent: '#5AB9FC' },
      { code: '02', title: 'EMBEDDING',  sub: 'Dense Vectors',   x: colXs[1], y: row1Y, accent: '#5AB9FC' },
      { code: '03', title: 'RAG',        sub: 'Top-K · Rerank',  x: colXs[2], y: row1Y, accent: '#C7E8FF' },
      { code: '04', title: 'SYS PROMPT', sub: 'Role · Context',  x: colXs[0], y: row2Y, accent: '#E8B49A' },
      { code: '05', title: 'LLM CORE',   sub: 'Local / API',     x: colXs[1], y: row2Y, accent: '#EB6438', core: true },
      { code: '06', title: 'GUARDRAILS', sub: 'Policy · PII',    x: colXs[2], y: row2Y, accent: '#5AB9FC' }
    ];

    // Aerodynamic serpentine streamlines
    const pMainId = 'ai-mob-main';
    const mainD =
      `M${num(colXs[0] - 46)},${num(row1Y)} L${num(colXs[2] + 38)},${num(row1Y)} ` +
      `C${num(innerX + innerW + 8)},${num(row1Y)} ${num(innerX + innerW + 8)},${num(row1Y + 40)} ${num(innerX + innerW - 14)},${num(row1Y + 40)} ` +
      `L${num(innerX + 14)},${num(row1Y + 40)} ` +
      `C${num(innerX - 8)},${num(row1Y + 40)} ${num(innerX - 8)},${num(row2Y)} ${num(colXs[0] - 36)},${num(row2Y)} ` +
      `L${num(colXs[2] + 52)},${num(row2Y)}`;
    defs.push(`<path id="${pMainId}" d="${mainD}"/>`);

    // Subtle parallel laminar slipstreams
    const upperSlipD = `M${num(innerX)},${num(row1Y - 28)} Q${num(innerX + innerW * 0.5)},${num(row1Y - 38)} ${num(innerX + innerW)},${num(row1Y - 26)}`;
    const lowerSlipD = `M${num(innerX)},${num(row2Y + 30)} Q${num(innerX + innerW * 0.5)},${num(row2Y + 18)} ${num(innerX + innerW)},${num(row2Y + 30)}`;

    stageParts.push(
      `<path d="${upperSlipD}" fill="none" stroke="#5AB9FC" stroke-width="0.9" stroke-opacity="0.34" stroke-dasharray="10 8"><animate attributeName="stroke-dashoffset" from="36" to="0" dur="3.4s" repeatCount="indefinite"/></path>`,
      `<path d="${lowerSlipD}" fill="none" stroke="#5AB9FC" stroke-width="0.9" stroke-opacity="0.28" stroke-dasharray="10 8"><animate attributeName="stroke-dashoffset" from="36" to="0" dur="4.0s" repeatCount="indefinite"/></path>`,
      `<path d="${mainD}" fill="none" stroke="#5AB9FC" stroke-width="1.5" stroke-opacity="0.72" stroke-dasharray="6 4"><animate attributeName="stroke-dashoffset" from="40" to="0" dur="3.2s" repeatCount="indefinite"/></path>`,
      `<circle r="3" fill="#C7E8FF"><animateMotion dur="5.5s" repeatCount="indefinite"><mpath href="#${pMainId}"/></animateMotion></circle>`,
      `<circle r="2.6" fill="#FFE5CE"><animateMotion dur="5.5s" begin="2.75s" repeatCount="indefinite"><mpath href="#${pMainId}"/></animateMotion></circle>`
    );

    // Guardrails deflection spoiler branch
    const rejD = `M${num(colXs[2])},${num(row2Y + nodeH / 2)} Q${num(colXs[2] + 10)},${num(row2Y + 44)} ${num(colXs[2] + 42)},${num(row2Y + 48)}`;
    stageParts.push(
      `<path d="${rejD}" fill="none" stroke="#FF2A52" stroke-width="1" stroke-opacity="0.75" stroke-dasharray="3 3"/>`,
      `<text x="${num(colXs[2] + 44)}" y="${num(row2Y + 51)}" text-anchor="end" font-family="${FONT_MONO}" font-size="7" fill="#FF6B81">BLOCKED</text>`
    );

    // Lower Volcanic Fine-Tuning Conduit rising into 05 LLM CORE
    const ftY = r.y + 324;
    const ftNodes = [
      { code: 'FT-1', title: 'DATA',   sub: 'Curated',  x: innerX + 42 },
      { code: 'FT-2', title: 'LoRA',   sub: 'QLoRA',    x: innerX + innerW * 0.38 },
      { code: 'FT-3', title: 'EVAL',   sub: 'SFT Gate', x: innerX + innerW * 0.64 },
      { code: 'FT-4', title: 'GGUF',   sub: 'Quant',    x: innerX + innerW - 42 }
    ];
    const magmaPathId = 'ai-mob-magma';
    const magmaD = `M${num(ftNodes[0].x)},${num(ftY)} L${num(ftNodes[3].x)},${num(ftY)} M${num(colXs[1])},${num(ftY - 18)} L${num(colXs[1])},${num(row2Y + nodeH / 2 + 2)}`;
    const magmaRiseId = 'ai-mob-rise';
    const magmaRiseD = `M${num(ftNodes[0].x)},${num(ftY)} Q${num(colXs[1])},${num(ftY - 4)} ${num(colXs[1])},${num(row2Y + nodeH / 2 + 2)}`;
    defs.push(`<path id="${magmaPathId}" d="${magmaD}"/>`, `<path id="${magmaRiseId}" d="${magmaRiseD}"/>`);

    stageParts.push(
      `<text x="${num(innerX)}" y="${num(ftY - 30)}" font-family="${FONT_MONO}" font-size="8" letter-spacing="0.12em" fill="#FFE5CE" filter="url(#tshadow)">VOLCANIC FINE-TUNING CONDUIT ↑ LLM CORE</text>`,
      `<path d="${magmaD}" fill="none" stroke="#EB6438" stroke-width="1.6" stroke-opacity="0.88" stroke-dasharray="5 3"><animate attributeName="stroke-dashoffset" from="32" to="0" dur="2.4s" repeatCount="indefinite"/></path>`,
      `<circle r="3" fill="#FFE5CE"><animateMotion dur="3.6s" repeatCount="indefinite"><mpath href="#${magmaRiseId}"/></animateMotion></circle>`,
      `<circle r="2.4" fill="#EB6438"><animateMotion dur="3.6s" begin="1.8s" repeatCount="indefinite"><mpath href="#${magmaRiseId}"/></animateMotion></circle>`
    );

    // Draw RAG stage nodes
    for (const nd of ragNodes) {
      const bx = nd.x - nodeW / 2;
      const by = nd.y - nodeH / 2;
      stageParts.push(
        `<rect x="${num(bx)}" y="${num(by)}" width="${num(nodeW)}" height="${num(nodeH)}" rx="2" fill="rgba(7,11,28,0.88)" stroke="${nd.core ? '#EB6438' : nd.accent}" stroke-width="${nd.core ? '1.5' : '1'}"/>`,
        `<circle cx="${num(bx + 10)}" cy="${num(by + 12)}" r="2.4" fill="${nd.accent}"${nd.core ? ' class="anim-pulse"' : ''}/>`,
        `<text x="${num(bx + 18)}" y="${num(by + 15)}" font-family="${FONT_MONO}" font-size="8" font-weight="600" letter-spacing="0.06em" fill="#F7F6F2">${esc(nd.code)} ${esc(nd.title)}</text>`,
        `<text x="${num(bx + 10)}" y="${num(by + 31)}" font-family="${FONT_MONO}" font-size="7.5" fill="rgba(247,246,242,0.76)">${esc(nd.sub)}</text>`
      );
    }

    // Draw Fine-Tuning magma nodes
    const ftW = 78;
    const ftH = 38;
    for (const fn of ftNodes) {
      const bx = fn.x - ftW / 2;
      const by = ftY - ftH / 2;
      stageParts.push(
        `<rect x="${num(bx)}" y="${num(by)}" width="${num(ftW)}" height="${num(ftH)}" rx="2" fill="rgba(16,11,13,0.90)" stroke="#EB6438" stroke-width="1"/>`,
        `<text x="${num(fn.x)}" y="${num(by + 15)}" text-anchor="middle" font-family="${FONT_MONO}" font-size="7.8" font-weight="600" letter-spacing="0.06em" fill="#FFE5CE">${esc(fn.title)}</text>`,
        `<text x="${num(fn.x)}" y="${num(by + 29)}" text-anchor="middle" font-family="${FONT_MONO}" font-size="7" fill="rgba(247,246,242,0.74)">${esc(fn.sub)}</text>`
      );
    }
  } else {
    // Desktop 800px: dramatic aerodynamic laminar wind-tunnel cresting over the Bayer volcanic peak!
    const nodes = [
      { code: '01', title: 'INGEST',     sub: 'Chunk · Clean',     x: innerX + 52,  y: r.y + 156, accent: '#5AB9FC' },
      { code: '02', title: 'EMBEDDING',  sub: 'Dense Vectors',     x: innerX + 174, y: r.y + 144, accent: '#5AB9FC' },
      { code: '03', title: 'RAG',        sub: 'Top-K · Rerank',    x: innerX + 296, y: r.y + 130, accent: '#C7E8FF' },
      { code: '04', title: 'SYS PROMPT', sub: 'Role · Context',    x: innerX + 418, y: r.y + 120, accent: '#E8B49A' },
      { code: '05', title: 'LLM CORE',   sub: 'Local / API',       x: innerX + 542, y: r.y + 114, accent: '#EB6438', core: true },
      { code: '06', title: 'GUARDRAILS', sub: 'Policy · Grounded', x: innerX + 670, y: r.y + 132, accent: '#5AB9FC' }
    ];
    const nodeW = 108;
    const nodeH = 48;

    // 5 aerodynamic laminar streamlines compressing over the volcanic summit at 05 LLM CORE
    const xStart = innerX;
    const xEnd = innerX + innerW;
    const peakX = nodes[4].x;

    const streamlines = [
      { dy: -34, op: 0.24, w: 0.85, col: '#5AB9FC', dur: '4.6s', dash: '14 10' },
      { dy: -18, op: 0.40, w: 1.0,  col: '#C7E8FF', dur: '3.8s', dash: '12 8'  },
      { dy: 0,   op: 0.88, w: 1.8,  col: '#5AB9FC', dur: '3.0s', dash: '8 5', main: true },
      { dy: 18,  op: 0.38, w: 1.0,  col: '#E8B49A', dur: '4.1s', dash: '12 8'  },
      { dy: 34,  op: 0.22, w: 0.85, col: '#5AB9FC', dur: '5.0s', dash: '14 10' }
    ];

    const mainFlowId = 'ai-desk-main';
    const upperFlowId = 'ai-desk-upper';

    for (let i = 0; i < streamlines.length; i++) {
      const sl = streamlines[i];
      // Aerodynamic airfoil compression: tighter vertical spacing right over peakX!
      const cDy = sl.dy * 0.56;
      const d =
        `M${num(xStart)},${num(r.y + 158 + sl.dy)} ` +
        `C${num(innerX + 180)},${num(r.y + 148 + sl.dy * 0.85)} ${num(peakX - 130)},${num(r.y + 114 + cDy)} ${num(peakX)},${num(r.y + 114 + cDy)} ` +
        `C${num(peakX + 95)},${num(r.y + 114 + cDy)} ${num(xEnd - 95)},${num(r.y + 134 + sl.dy * 0.85)} ${num(xEnd)},${num(r.y + 136 + sl.dy)}`;
      if (sl.main) defs.push(`<path id="${mainFlowId}" d="${d}"/>`);
      if (i === 1) defs.push(`<path id="${upperFlowId}" d="${d}"/>`);

      stageParts.push(
        `<path d="${d}" fill="none" stroke="${sl.col}" stroke-width="${sl.w}" stroke-opacity="${sl.op}" stroke-dasharray="${sl.dash}">` +
        `<animate attributeName="stroke-dashoffset" from="48" to="0" dur="${sl.dur}" repeatCount="indefinite"/>` +
        `</path>`
      );
    }

    // Animated aerodynamic token packets gliding along the wind tunnel
    stageParts.push(
      `<circle r="3.4" fill="#FFFFFF"><animateMotion dur="5.0s" repeatCount="indefinite"><mpath href="#${mainFlowId}"/></animateMotion></circle>`,
      `<circle r="2.8" fill="#FFE5CE"><animateMotion dur="5.0s" begin="2.5s" repeatCount="indefinite"><mpath href="#${mainFlowId}"/></animateMotion></circle>`,
      `<circle r="2.2" fill="#5AB9FC" opacity="0.85"><animateMotion dur="6.2s" begin="1.1s" repeatCount="indefinite"><mpath href="#${upperFlowId}"/></animateMotion></circle>`
    );

    // Guardrails spoiler deflection branch (blocked/unsafe tokens deflected down)
    const gr = nodes[5];
    const spoilerD = `M${num(gr.x + 12)},${num(gr.y + nodeH / 2)} Q${num(gr.x + 22)},${num(gr.y + 52)} ${num(innerX + innerW - 4)},${num(gr.y + 58)}`;
    stageParts.push(
      `<path d="${spoilerD}" fill="none" stroke="#FF2A52" stroke-width="1.2" stroke-opacity="0.82" stroke-dasharray="3.5 3"><animate attributeName="stroke-dashoffset" from="26" to="0" dur="2.6s" repeatCount="indefinite"/></path>`,
      `<text x="${num(innerX + innerW - 4)}" y="${num(gr.y + 72)}" text-anchor="end" font-family="${FONT_MONO}" font-size="8" letter-spacing="0.08em" fill="#FF6B81" filter="url(#tshadow)">BLOCKED · PII / HALLUCINATION</text>`,
      `<text x="${num(innerX + innerW - 4)}" y="${num(gr.y - 34)}" text-anchor="end" font-family="${FONT_MONO}" font-size="8.5" font-weight="600" letter-spacing="0.1em" fill="#C7E8FF" filter="url(#tshadow)">VERIFIED OUTPUT →</text>`
    );

    // Lower Volcanic Magma Conduit: Fine-Tuning & Alignment Loop venting UP into 05 LLM CORE
    const ftY = r.y + 286;
    const ftNodes = [
      { code: 'FT-01', title: 'CURATED DATA', sub: 'Domain Pairs',     x: innerX + 74  },
      { code: 'FT-02', title: 'LoRA / QLoRA', sub: 'Adapter Tuning',   x: innerX + 224 },
      { code: 'FT-03', title: 'SFT & EVAL',   sub: 'Bench · Red-Team', x: innerX + 374 },
      { code: 'FT-04', title: 'GGUF QUANT',   sub: '4-bit / Edge',     x: innerX + 542 }
    ];
    const magmaLoopId = 'ai-desk-magma';
    const magmaD =
      `M${num(ftNodes[0].x)},${num(ftY)} L${num(ftNodes[3].x)},${num(ftY)} ` +
      `L${num(nodes[4].x)},${num(nodes[4].y + nodeH / 2 + 2)}`;
    defs.push(`<path id="${magmaLoopId}" d="${magmaD}"/>`);

    // Subtle volcanic feedback loop from Guardrails/Eval back to Curated Data
    const fbD = `M${num(ftNodes[2].x)},${num(ftY + 24)} Q${num(innerX + 224)},${num(ftY + 46)} ${num(ftNodes[0].x)},${num(ftY + 24)}`;

    stageParts.push(
      `<text x="${num(innerX)}" y="${num(ftY - 34)}" font-family="${FONT_MONO}" font-size="8.5" font-weight="600" letter-spacing="0.12em" fill="#FFE5CE" filter="url(#tshadow)">VOLCANIC FINE-TUNING CONDUIT  ↗  VENTS INTO LLM CORE</text>`,
      `<path d="${magmaD}" fill="none" stroke="#EB6438" stroke-width="2.2" stroke-opacity="0.90" stroke-dasharray="7 4"><animate attributeName="stroke-dashoffset" from="44" to="0" dur="2.2s" repeatCount="indefinite"/></path>`,
      `<path d="${fbD}" fill="none" stroke="#E8B49A" stroke-width="1" stroke-opacity="0.45" stroke-dasharray="3 4"/>`,
      `<circle r="3.4" fill="#FFE5CE"><animateMotion dur="3.8s" repeatCount="indefinite"><mpath href="#${magmaLoopId}"/></animateMotion></circle>`,
      `<circle r="2.6" fill="#EB6438"><animateMotion dur="3.8s" begin="1.9s" repeatCount="indefinite"><mpath href="#${magmaLoopId}"/></animateMotion></circle>`
    );

    // Draw 6 Aerodynamic RAG/Inference Stage Nodes
    for (const nd of nodes) {
      const bx = nd.x - nodeW / 2;
      const by = nd.y - nodeH / 2;
      stageParts.push(
        `<rect x="${num(bx + 2)}" y="${num(by + 3)}" width="${num(nodeW)}" height="${num(nodeH)}" rx="2" fill="#02040C" opacity="0.55"/>`,
        `<rect x="${num(bx)}" y="${num(by)}" width="${num(nodeW)}" height="${num(nodeH)}" rx="2" fill="rgba(7,11,28,0.90)" stroke="${nd.core ? '#EB6438' : nd.accent}" stroke-width="${nd.core ? '1.6' : '1.1'}"/>`,
        `<circle cx="${num(bx + 11)}" cy="${num(by + 15)}" r="2.8" fill="${nd.accent}"${nd.core ? ' class="anim-pulse"' : ''}/>`,
        `<text x="${num(bx + 20)}" y="${num(by + 18)}" font-family="${FONT_MONO}" font-size="8.5" font-weight="600" letter-spacing="0.06em" fill="#F7F6F2">${esc(nd.code)} ${esc(nd.title)}</text>`,
        `<text x="${num(bx + 11)}" y="${num(by + 35)}" font-family="${FONT_MONO}" font-size="8" fill="rgba(247,246,242,0.78)">${esc(nd.sub)}</text>`
      );
    }

    // Draw 4 Volcanic Fine-Tuning Nodes
    const ftW = 122;
    const ftH = 44;
    for (const fn of ftNodes) {
      const bx = fn.x - ftW / 2;
      const by = ftY - ftH / 2;
      stageParts.push(
        `<rect x="${num(bx + 2)}" y="${num(by + 3)}" width="${num(ftW)}" height="${num(ftH)}" rx="2" fill="#02040C" opacity="0.60"/>`,
        `<rect x="${num(bx)}" y="${num(by)}" width="${num(ftW)}" height="${num(ftH)}" rx="2" fill="rgba(16,11,13,0.92)" stroke="#EB6438" stroke-width="1.1"/>`,
        `<text x="${num(bx + 10)}" y="${num(by + 16)}" font-family="${FONT_MONO}" font-size="8.2" font-weight="600" letter-spacing="0.06em" fill="#FFE5CE">${esc(fn.title)}</text>`,
        `<text x="${num(bx + 10)}" y="${num(by + 32)}" font-family="${FONT_MONO}" font-size="7.8" fill="rgba(247,246,242,0.74)">${esc(fn.sub)}</text>`
      );
    }
  }

  // Bottom legend strip with dark obsidian band so text stays >12:1 crisp over the magma chamber
  const footY = r.y + r.h - 12;
  const bottomStrip = [
    `<rect x="${num(r.x + 1)}" y="${num(footY - 16)}" width="${num(r.w - 2)}" height="27" fill="rgba(7,11,28,0.84)"/>`,
    `<line x1="${num(r.x + 1)}" y1="${num(footY - 16)}" x2="${num(r.x + r.w - 1)}" y2="${num(footY - 16)}" stroke="rgba(247,246,242,0.20)" stroke-width="0.75"/>`,
    `<circle cx="${num(innerX + 4)}" cy="${num(footY - 3)}" r="3" fill="#5AB9FC"/>`,
    `<text x="${num(innerX + 12)}" y="${num(footY)}" font-family="${FONT_MONO}" font-size="${mobile ? 7.5 : 8.5}" letter-spacing="0.08em" fill="rgba(247,246,242,0.88)">INFERENCE &amp; RAG</text>`,
    `<circle cx="${num(innerX + (mobile ? 118 : 138))}" cy="${num(footY - 3)}" r="3" fill="#EB6438"/>`,
    `<text x="${num(innerX + (mobile ? 126 : 146))}" y="${num(footY)}" font-family="${FONT_MONO}" font-size="${mobile ? 7.5 : 8.5}" letter-spacing="0.08em" fill="#FFE5CE">FINE-TUNING LOOP</text>`,
    `<text x="${num(innerX + innerW)}" y="${num(footY)}" text-anchor="end" font-family="${FONT_MONO}" font-size="${mobile ? 7.5 : 8.5}" letter-spacing="0.08em" fill="rgba(247,246,242,0.80)">${mobile ? 'BAYER VOLCANIC STRATA' : 'AERODYNAMIC FLOW · BAYER VOLCANIC STRATA'}</text>`
  ].join('');

  return svgDoc({
    w: W,
    h: H,
    label: 'AI Engineering Pipeline: Ingest, Embedding, RAG, System Prompt, LLM Core, Guardrails, and LoRA/QLoRA Fine-Tuning',
    fonts: ['geist', 'mono'],
    defs: defs.join(''),
    extraCss: `text{font-family:${FONT_SANS};}`,
    body: pl.markup + topBar + stageParts.join('') + bottomStrip
  });
}
