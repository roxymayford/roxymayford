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
 * Generates a full-bleed 8x8 Bayer ordered-dithered Volcanic Cross-Section + Summit Eruption Plume:
 * - Upper sky: Deep Midnight Cobalt + Royal Cobalt FBM Bayer + billowing Bayer eruption plume
 *   (#5AB9FC Glacier Sky + #E8B49A Warm Dusk Sand + #EB6438 Ember core) bursting from the crater!
 * - Sculpted volcanic cone stratified into 5 distinct geological strata bands (L1..L5)
 *   with a glowing central vertical magma conduit rising from the deep magma chamber to the crater!
 */
export function volcanicStrataBayerPlate(width, height, { mobile = false, seed = 6.2 } = {}) {
  const rgba = new Uint8Array(width * height * 4);
  const asp = width / Math.max(1, height);

  const skyDark    = [7, 14, 59];     // #070E3B
  const skyMid     = [18, 44, 152];   // #122C98
  const basalt     = [7, 11, 28];     // #070B1C
  const deepCobalt = [10, 26, 94];    // #0A1A5E
  const midCobalt  = [19, 50, 214];   // #1332D6
  const glacier    = [90, 185, 252];  // #5AB9FC
  const ember      = [235, 100, 56];  // #EB6438
  const magmaHi    = [232, 180, 154]; // #E8B49A
  const duskVelvet = [88, 70, 64];    // #584640

  // Volcano center X (centered on desktop, shifted right on mobile to give clean left strata labels)
  const peakU = mobile ? 0.72 : 0.50;
  const craterV = mobile ? 0.36 : 0.37;
  const baseV = 0.94;

  for (let y = 0; y < height; y++) {
    const v = (y + 0.5) / height;
    const by = (y & 7) << 3;
    const row = y * width;

    for (let x = 0; x < width; x++) {
      const u = (x + 0.5) / width;
      const b = BAYER_8[by + (x & 7)];
      const jitter = hash2(x, y) * 0.11 - 0.055;
      const threshold = clamp01(b + jitter);

      // Sculpted stratovolcano silhouette with flat/dipped summit caldera crater
      const du = Math.abs(u - peakU);
      const halfCrater = mobile ? 0.048 : 0.036;
      const slopeDist = Math.max(0, du - halfCrater);
      const slopeRise = Math.pow(slopeDist * (mobile ? 2.55 : 2.35), 1.18);
      const craterDip = du < halfCrater ? (1 - (du / halfCrater) ** 2) * 0.016 : 0;
      const coneV = Math.min(baseV, craterV + slopeRise + craterDip);

      const off = (row + x) << 2;
      let rgb;

      if (v < coneV) {
        // Upper sky + billowing 8x8 Bayer volcanic eruption plume above the crater
        const qx = (u - 0.5) * asp * 1.25 + seed;
        const qy = (v - 0.5) * 1.45 - 0.35;
        const n1 = fbm(qx, qy);
        const n2 = fbm(qx + n1 * 1.35, qy + n1 * 0.95);
        const skyField = smoothstep(0.18, 0.85, n2 * 0.84 + (1 - v) * 0.18);

        // Eruption plume widens as it rises above craterV into an umbrella cloud
        const riseAbove = Math.max(0, craterV - v);
        const plumeHalfW = (mobile ? 0.05 : 0.04) + Math.pow(riseAbove * 2.8, 1.25) * (mobile ? 0.34 : 0.28);
        const pNormX = du / Math.max(0.02, plumeHalfW);
        const plumeMask =
          smoothstep(0.0, 0.05, craterV + 0.02 - v) *
          (1 - smoothstep(0.16, 0.30, riseAbove)) *
          Math.exp(-pNormX * pNormX * 1.45);
        const plumeEnergy = clamp01(plumeMask * (0.85 + (n2 - 0.45) * 0.45));
        const hotCore = Math.exp(-Math.hypot(du * (mobile ? 4.8 : 6.2), (v - (craterV - 0.03)) * 5.2) * 2.6);

        if (hotCore > threshold + 0.20) {
          rgb = magmaHi;
        } else if (hotCore > threshold + 0.04) {
          rgb = ember;
        } else if (plumeEnergy > threshold + 0.24) {
          rgb = glacier;
        } else if (plumeEnergy > threshold + 0.06) {
          rgb = magmaHi;
        } else {
          rgb = skyField > threshold ? skyMid : skyDark;
        }
      } else {
        // Inside the stratovolcano cross-section: 5 distinct horizontal/slightly arched strata bands!
        const archOffset = Math.exp(-(du * du) * 18.0) * 0.026;
        const vStrat = v + archOffset;
        const bandT = clamp01((vStrat - craterV) / Math.max(0.01, baseV - craterV));
        // 5 geological strata: 0=L5 Crater Rim .. 4=L1 Deep Magma Chamber
        const bandIdx = Math.min(4, Math.floor(bandT * 5));
        const bandFrac = (bandT * 5) - bandIdx;

        // Crisp hairline stratum boundary between geological layers
        const isSeam = bandFrac < 0.045 && bandIdx > 0;

        // Central vertical magma throat widening into the deep magma chamber at bottom
        const conduitHalfW = (mobile ? 0.032 : 0.024) + smoothstep(0.62, 1.0, bandT) * (mobile ? 0.14 : 0.11);
        const conduitDist = du / Math.max(0.015, conduitHalfW);
        const magmaCore = Math.exp(-conduitDist * conduitDist * 2.1);

        if (magmaCore > threshold + 0.24) {
          rgb = magmaHi;
        } else if (magmaCore > threshold + 0.04) {
          rgb = ember;
        } else if (isSeam) {
          rgb = glacier;
        } else {
          // Distinct Bayer tone pair per volcanic stratum (L5 top -> L1 bottom)
          const grain = clamp01(0.32 + Math.sin(u * 24 + v * 18) * 0.16 + (bandFrac - 0.5) * 0.35);
          if (bandIdx === 0) {
            // L5 Crater Rim: heated cobalt + subtle ember rim
            rgb = grain > threshold + 0.18 ? ember : (grain > threshold ? midCobalt : deepCobalt);
          } else if (bandIdx === 1) {
            // L4 Upper Cone: Electric Cobalt + Velvet Dusk Sand
            rgb = grain > threshold ? duskVelvet : midCobalt;
          } else if (bandIdx === 2) {
            // L3 Mid Crust: Deep Royal Cobalt + Electric Cobalt
            rgb = grain > threshold ? midCobalt : deepCobalt;
          } else if (bandIdx === 3) {
            // L2 Lower Basalt: Deep Obsidian + Midnight Cobalt
            rgb = grain > threshold ? deepCobalt : basalt;
          } else {
            // L1 Deep Magma Chamber: Obsidian crust + glowing molten ember base
            const heatSpread = clamp01(0.45 - du * 0.9);
            rgb = heatSpread > threshold + 0.08 ? ember : basalt;
          }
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
 * Renders the animated Volcanic-Strata Cross-Section AI Pipeline with Summit Eruption Output.
 *
 * @param {'dark' | 'light'} theme
 * @param {boolean} mobile
 * @returns {string} Standalone SVG markup
 */
export function renderAiPipeline(theme, mobile) {
  const ink = palette(theme);
  const { W, pad } = frame(mobile);
  const H = mobile ? 464 : 424;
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
    mobile ? 160 : 138,
    { mobile, seed: theme === 'light' ? 6.6 : 6.2 }
  );
  const pl = ditherPlate(ink, r, bg, { id: 'ai-pl', radius: 2 });

  const topBar = [
    `<text x="${num(innerX)}" y="${num(r.y + 21)}" font-family="${FONT_MONO}" font-size="${mobile ? 9.5 : 10.5}" letter-spacing="0.14em" fill="#F7F6F2" filter="url(#tshadow)">02B / AI PIPELINE</text>`,
    `<text x="${num(r.x + r.w - pad)}" y="${num(r.y + 21)}" text-anchor="end" font-family="${FONT_MONO}" font-size="${mobile ? 8.5 : 10}" letter-spacing="0.08em" fill="#FFE5CE" filter="url(#tshadow)">VOLCANIC STRATA · ERUPTION OUTPUT</text>`,
    swissRuler(ink, innerX, r.y + 54, innerW, {
      progress: 0.40,
      readout: '02B / 06 · AI SYSTEMS PIPELINE',
      ticks: mobile ? 32 : 56
    })
  ].join('');

  const peakX = r.x + r.w * (mobile ? 0.72 : 0.50);
  const craterY = r.y + r.h * (mobile ? 0.36 : 0.37);
  const baseY = r.y + r.h * 0.90;

  const defs = [pl.defs];
  const parts = [];

  // 1. Central rising magma conduit animation (bottom magma chamber -> summit crater)
  const conduitId = mobile ? 'ai-v-cond-m' : 'ai-v-cond-d';
  const conduitD = `M${num(peakX)},${num(baseY)} L${num(peakX)},${num(craterY - 4)}`;
  defs.push(`<path id="${conduitId}" d="${conduitD}"/>`);

  parts.push(
    `<path d="${conduitD}" fill="none" stroke="#FFE5CE" stroke-width="${mobile ? 2.0 : 2.6}" stroke-opacity="0.86" stroke-dasharray="7 5"><animate attributeName="stroke-dashoffset" from="48" to="0" dur="1.9s" repeatCount="indefinite"/></path>`,
    `<circle r="3.4" fill="#FFFFFF"><animateMotion dur="2.6s" repeatCount="indefinite"><mpath href="#${conduitId}"/></animateMotion></circle>`,
    `<circle r="2.8" fill="#FFE5CE"><animateMotion dur="2.6s" begin="0.85s" repeatCount="indefinite"><mpath href="#${conduitId}"/></animateMotion></circle>`,
    `<circle r="2.6" fill="#EB6438"><animateMotion dur="2.6s" begin="1.7s" repeatCount="indefinite"><mpath href="#${conduitId}"/></animateMotion></circle>`
  );

  // 2. Summit Eruption Fountain (VERIFIED OUTPUT bursting out of the volcanic crater!)
  const eruptSpreads = mobile
    ? [
        { dx: -95, dy: -46, col: '#5AB9FC', dur: '2.4s', begin: '0s'   },
        { dx: -44, dy: -60, col: '#C7E8FF', dur: '2.1s', begin: '0.5s' },
        { dx: 0,   dy: -64, col: '#FFE5CE', dur: '2.0s', begin: '1.0s' },
        { dx: 46,  dy: -54, col: '#EB6438', dur: '2.3s', begin: '1.4s' },
        { dx: 76,  dy: -38, col: '#5AB9FC', dur: '2.5s', begin: '0.8s' }
      ]
    : [
        { dx: -175, dy: -56, col: '#5AB9FC', dur: '2.6s', begin: '0s'   },
        { dx: -92,  dy: -72, col: '#C7E8FF', dur: '2.2s', begin: '0.5s' },
        { dx: 0,    dy: -76, col: '#FFE5CE', dur: '2.0s', begin: '1.0s' },
        { dx: 92,   dy: -72, col: '#EB6438', dur: '2.2s', begin: '1.4s' },
        { dx: 175,  dy: -56, col: '#5AB9FC', dur: '2.6s', begin: '0.8s' }
      ];

  for (let i = 0; i < eruptSpreads.length; i++) {
    const ep = eruptSpreads[i];
    const eid = `ai-erupt-${mobile ? 'm' : 'd'}-${i}`;
    const cx1 = peakX + ep.dx * 0.22;
    const cy1 = craterY + ep.dy * 1.15;
    const ex = peakX + ep.dx;
    const ey = craterY + ep.dy * 0.72;
    const d = `M${num(peakX)},${num(craterY)} Q${num(cx1)},${num(cy1)} ${num(ex)},${num(ey)}`;
    defs.push(`<path id="${eid}" d="${d}"/>`);
    parts.push(
      `<path d="${d}" fill="none" stroke="${ep.col}" stroke-width="1.35" stroke-opacity="0.78" stroke-dasharray="5 4"><animate attributeName="stroke-dashoffset" from="36" to="0" dur="${ep.dur}" repeatCount="indefinite"/></path>`,
      `<circle r="2.6" fill="${ep.col}"><animateMotion dur="${ep.dur}" begin="${ep.begin}" repeatCount="indefinite"><mpath href="#${eid}"/></animateMotion></circle>`
    );
  }

  // Eruption Summit Output Pill right in the eruption crest!
  const outPillW = mobile ? 196 : 254;
  const outPillH = mobile ? 34 : 36;
  const outPillX = Math.max(innerX, Math.min(innerX + innerW - outPillW, peakX - outPillW / 2));
  const outPillY = r.y + (mobile ? 76 : 74);
  parts.push(
    `<rect x="${num(outPillX + 2)}" y="${num(outPillY + 2)}" width="${num(outPillW)}" height="${num(outPillH)}" rx="2" fill="#02040C" opacity="0.60"/>`,
    `<rect x="${num(outPillX)}" y="${num(outPillY)}" width="${num(outPillW)}" height="${num(outPillH)}" rx="2" fill="rgba(7,11,28,0.92)" stroke="#5AB9FC" stroke-width="1.3"/>`,
    `<circle cx="${num(outPillX + 12)}" cy="${num(outPillY + 12)}" r="2.8" fill="#5AB9FC" class="anim-pulse"/>`,
    `<text x="${num(outPillX + 22)}" y="${num(outPillY + 15)}" font-family="${FONT_MONO}" font-size="${mobile ? 8.2 : 9}" font-weight="700" letter-spacing="0.08em" fill="#F7F6F2">ERUPTION // VERIFIED OUTPUT</text>`,
    `<text x="${num(outPillX + 22)}" y="${num(outPillY + 28)}" font-family="${FONT_MONO}" font-size="${mobile ? 7.2 : 8}" fill="#C7E8FF">Grounded Response · Citations · Actions</text>`
  );

  // Side flank pyroclastic deflection vent for Guardrails (BLOCKED / HALLUCINATION)
  const flankY = mobile ? craterY + 26 : craterY + 8;
  const flankStartX = peakX + (mobile ? 26 : 34);
  const flankEndX = Math.min(innerX + innerW - 6, peakX + (mobile ? 88 : 272));
  const flankCtrlY = flankY + (mobile ? 4 : -2);
  const flankEndY = flankY + (mobile ? 22 : 12);
  const flankTextY = flankY + (mobile ? 34 : 23);
  const flankD = `M${num(flankStartX)},${num(flankY)} Q${num((flankStartX + flankEndX) / 2)},${num(flankCtrlY)} ${num(flankEndX)},${num(flankEndY)}`;
  parts.push(
    `<path d="${flankD}" fill="none" stroke="#FF2A52" stroke-width="1.2" stroke-opacity="0.86" stroke-dasharray="3.5 3"><animate attributeName="stroke-dashoffset" from="26" to="0" dur="2.2s" repeatCount="indefinite"/></path>`,
    `<text x="${num(flankEndX)}" y="${num(flankTextY)}" text-anchor="end" font-family="${FONT_MONO}" font-size="${mobile ? 6.8 : 7.8}" letter-spacing="0.06em" fill="#FF6B81" filter="url(#tshadow)">${mobile ? 'VENT: BLOCKED' : 'FLANK VENT · BLOCKED PII / HALLUCINATION'}</text>`
  );

  // 3. The 5 Volcanic Strata Layers (Top L5 -> Bottom L1) with crisp Swiss leader lines
  const strataSpan = baseY - craterY;
  const strata = [
    {
      code: 'L5',
      title: 'GUARDRAILS',
      sub: 'Policy · PII · Grounded Gate',
      bandCenter: 0.11,
      side: 'left',
      accent: '#5AB9FC'
    },
    {
      code: 'L4',
      title: 'SYS PROMPT & LLM',
      sub: 'Role Steering · Context · Core',
      bandCenter: 0.31,
      side: 'right',
      accent: '#E8B49A'
    },
    {
      code: 'L3',
      title: 'RAG RETRIEVAL',
      sub: 'Top-K Vector Search · Rerank',
      bandCenter: 0.51,
      side: 'left',
      accent: '#C7E8FF'
    },
    {
      code: 'L2',
      title: 'EMBEDDING',
      sub: 'Ingest · Chunk · Dense Index',
      bandCenter: 0.71,
      side: 'right',
      accent: '#5AB9FC'
    },
    {
      code: 'L1',
      title: 'FINE-TUNING',
      sub: 'Curated Data · LoRA · SFT · GGUF',
      bandCenter: 0.90,
      side: 'left',
      accent: '#EB6438',
      magma: true
    }
  ];

  if (mobile) {
    // Mobile 400px: clean left-aligned geological strata column with horizontal leader lines into the right volcano!
    const boxW = 196;
    const boxH = 38;
    const boxX = innerX;
    for (const st of strata) {
      const sy = craterY + st.bandCenter * strataSpan;
      const by = sy - boxH / 2;
      parts.push(
        // Leader line straight into central magma conduit
        `<line x1="${num(boxX + boxW)}" y1="${num(sy)}" x2="${num(peakX - 6)}" y2="${num(sy)}" stroke="${st.accent}" stroke-width="0.95" stroke-opacity="0.72" stroke-dasharray="2.5 2"/>`,
        `<circle cx="${num(peakX)}" cy="${num(sy)}" r="3.2" fill="${st.accent}" stroke="#070B1C" stroke-width="1"/>`,
        // Stratum callout card
        `<rect x="${num(boxX)}" y="${num(by)}" width="${num(boxW)}" height="${num(boxH)}" rx="2" fill="rgba(7,11,28,0.90)" stroke="${st.accent}" stroke-width="${st.magma ? '1.3' : '1'}"/>`,
        `<text x="${num(boxX + 9)}" y="${num(by + 14)}" font-family="${FONT_MONO}" font-size="8.2" font-weight="700" letter-spacing="0.06em" fill="${st.magma ? '#FFE5CE' : '#F7F6F2'}">${esc(st.code)} · ${esc(st.title)}</text>`,
        `<text x="${num(boxX + 9)}" y="${num(by + 29)}" font-family="${FONT_MONO}" font-size="7.2" fill="rgba(247,246,242,0.78)">${esc(st.sub)}</text>`
      );
    }
  } else {
    // Desktop 800px: alternating left & right geological strata callouts flanking the centered Bayer volcano!
    const boxW = 214;
    const boxH = 40;
    for (const st of strata) {
      const sy = craterY + st.bandCenter * strataSpan;
      const by = sy - boxH / 2;
      const isLeft = st.side === 'left';
      const boxX = isLeft ? innerX : innerX + innerW - boxW;
      const leaderX1 = isLeft ? boxX + boxW : boxX;
      const leaderX2 = isLeft ? peakX - 8 : peakX + 8;

      parts.push(
        `<line x1="${num(leaderX1)}" y1="${num(sy)}" x2="${num(leaderX2)}" y2="${num(sy)}" stroke="${st.accent}" stroke-width="1" stroke-opacity="0.78" stroke-dasharray="3 2.5"/>`,
        `<circle cx="${num(peakX)}" cy="${num(sy)}" r="3.6" fill="${st.accent}" stroke="#070B1C" stroke-width="1.2"/>`,
        `<rect x="${num(boxX + 2)}" y="${num(by + 2)}" width="${num(boxW)}" height="${num(boxH)}" rx="2" fill="#02040C" opacity="0.56"/>`,
        `<rect x="${num(boxX)}" y="${num(by)}" width="${num(boxW)}" height="${num(boxH)}" rx="2" fill="rgba(7,11,28,0.90)" stroke="${st.accent}" stroke-width="${st.magma ? '1.4' : '1'}"/>`,
        `<circle cx="${num(boxX + 11)}" cy="${num(by + 13)}" r="2.5" fill="${st.accent}"${st.magma ? ' class="anim-pulse"' : ''}/>`,
        `<text x="${num(boxX + 20)}" y="${num(by + 16)}" font-family="${FONT_MONO}" font-size="8.6" font-weight="700" letter-spacing="0.06em" fill="${st.magma ? '#FFE5CE' : '#F7F6F2'}">${esc(st.code)} · ${esc(st.title)}</text>`,
        `<text x="${num(boxX + 11)}" y="${num(by + 31)}" font-family="${FONT_MONO}" font-size="7.8" fill="rgba(247,246,242,0.80)">${esc(st.sub)}</text>`
      );
    }
  }

  // 4. Bottom legend band (>12:1 contrast over magma chamber)
  const footY = r.y + r.h - 12;
  const bottomStrip = [
    `<rect x="${num(r.x + 1)}" y="${num(footY - 16)}" width="${num(r.w - 2)}" height="27" fill="rgba(7,11,28,0.88)"/>`,
    `<line x1="${num(r.x + 1)}" y1="${num(footY - 16)}" x2="${num(r.x + r.w - 1)}" y2="${num(footY - 16)}" stroke="rgba(247,246,242,0.20)" stroke-width="0.75"/>`,
    `<circle cx="${num(innerX + 4)}" cy="${num(footY - 3)}" r="3" fill="#EB6438"/>`,
    `<text x="${num(innerX + 12)}" y="${num(footY)}" font-family="${FONT_MONO}" font-size="${mobile ? 7.2 : 8.4}" letter-spacing="0.07em" fill="#FFE5CE">${mobile ? 'L1 MAGMA → L5 CRATER → ERUPTION' : 'L1 FINE-TUNING MAGMA → L2–L4 RAG &amp; LLM STRATA → L5 GUARDRAILS → ERUPTION OUTPUT'}</text>`,
    `<text x="${num(innerX + innerW)}" y="${num(footY)}" text-anchor="end" font-family="${FONT_MONO}" font-size="${mobile ? 7.2 : 8.4}" letter-spacing="0.07em" fill="#C7E8FF">${mobile ? 'BAYER VOLCANO' : '8×8 BAYER STRATA'}</text>`
  ].join('');

  return svgDoc({
    w: W,
    h: H,
    label: 'Volcanic Strata AI Pipeline: Fine-Tuning Magma Chamber, Embedding, RAG, System Prompt & LLM, Guardrails Crater, and Eruption Output',
    fonts: ['geist', 'mono'],
    defs: defs.join(''),
    extraCss: `text{font-family:${FONT_SANS};}`,
    body: pl.markup + topBar + parts.join('') + bottomStrip
  });
}
