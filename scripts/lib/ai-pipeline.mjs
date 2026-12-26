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
 * Generates a fine-grain 8x8 Bayer ordered-dithered Editorial Geological Volcano Poster
 * for MY AI PIPELINE:
 * - 5-stop smooth editorial sunset sky (#D97828 -> #E59438 -> #F0B24F -> #F7CE76 -> #FCE3A4)
 * - Sculpted multi-lobe billowing eruption mushroom cap + leftward wind-swept plume + tephra curtain
 * - Graceful concave stratovolcano cone with branching left molten lava flow & right pyroclastic surge
 * - 4 distinct 3D cutaway geological strata bands (Slate-Indigo, Mineral Teal, Terracotta, Olive-Umber)
 *   with a subtle 1px 3D corner bevel + deep basalt floor cradling the glowing magma chamber & conduit
 */
export function volcanicStrataBayerPlate(width, height, { mobile = false, seed = 6.2 } = {}) {
  const rgba = new Uint8Array(width * height * 4);

  const frameObsidian = [17, 21, 32];    // #111520

  // 5-stop refined editorial sunset sky (close-luminance steps for smooth Bayer risograph feel)
  const skyStops = [
    [217, 120, 40],  // #D97828
    [229, 148, 56],  // #E59438
    [240, 178, 79],  // #F0B24F
    [247, 206, 118], // #F7CE76
    [252, 227, 164]  // #FCE3A4
  ];

  const tephraLight   = [239, 232, 216]; // #EFE8D8
  const tephraMid     = [219, 212, 197]; // #DBD4C5

  const plumeShadow   = [63, 70, 84];    // #3F4654
  const plumeDark     = [94, 103, 120];  // #5E6778
  const plumeMid      = [132, 142, 159]; // #848E9F
  const plumeLight    = [174, 182, 196]; // #AEB6C4

  const coneLight     = [236, 228, 211]; // #ECE4D3
  const coneMid       = [214, 204, 180]; // #D6CCB4
  const coneRib       = [184, 172, 148]; // #B8AC94
  const ridgeDark     = [58, 70, 42];    // #3A462A
  const ridgeMid      = [82, 96, 58];    // #52603A

  const lavaRed       = [214, 51, 41];   // #D63329
  const lavaBright    = [255, 138, 54];  // #FF8A36
  const lavaCore      = [255, 224, 132]; // #FFE084

  const pyroDark      = [92, 58, 68];    // #5C3A44
  const pyroMid       = [148, 62, 74];   // #943E4A
  const pyroRim       = [184, 166, 164]; // #B8A6A4

  // 4 Distinct Geological Cutaway Strata (Top L4 -> Bottom L1 + Basalt Mantle)
  const indigoA       = [43, 62, 94];    // #2B3E5E (L4: Auto-Context & Trim)
  const indigoB       = [58, 81, 120];   // #3A5178
  const tealA         = [31, 86, 104];   // #1F5668 (L3: Hybrid RAG & Memory)
  const tealB         = [46, 114, 135];  // #2E7287
  const terraA        = [154, 74, 40];   // #9A4A28 (L2: Vector DB pgvector)
  const terraB        = [186, 97, 57];   // #BA6139
  const umberA        = [84, 74, 50];    // #544A32 (L1: Data & Embedding)
  const umberB        = [110, 96, 66];   // #6E6042
  const basaltA       = [36, 33, 30];    // #24211E (Deep Basalt Mantle)
  const basaltB       = [51, 47, 43];    // #332F2B
  const seamPale      = [221, 210, 190]; // #DDD2BE

  const magmaWall     = [44, 24, 18];    // #2C1812
  const magmaRed      = [232, 77, 20];   // #E84D14
  const magmaOrange   = [255, 155, 38];  // #FF9B26
  const magmaGold     = [255, 217, 102]; // #FFD966
  const magmaCore     = [255, 244, 196]; // #FFF4C4

  const totalH = mobile ? 604 : 544;
  const topBarV = 62 / totalH;
  const botBarV = (totalH - 28) / totalH;

  const peakU = mobile ? 0.55 : 0.56;
  const craterPv = mobile ? 0.40 : 0.41;
  const cutawayTopPv = mobile ? 0.58 : 0.60;
  const cornerU = mobile ? 0.43 : 0.41;

  for (let y = 0; y < height; y++) {
    const v = (y + 0.5) / height;
    const by = (y & 7) << 3;
    const row = y * width;

    for (let x = 0; x < width; x++) {
      const u = (x + 0.5) / width;
      const b = BAYER_8[by + (x & 7)];
      const jitter = hash2(x, y) * 0.06 - 0.03;
      const th = clamp01(b + jitter);
      const off = (row + x) << 2;

      if (v < topBarV || v > botBarV) {
        rgba[off] = frameObsidian[0];
        rgba[off + 1] = frameObsidian[1];
        rgba[off + 2] = frameObsidian[2];
        rgba[off + 3] = 255;
        continue;
      }

      const pv = (v - topBarV) / Math.max(0.01, botBarV - topBarV);
      const du = u - peakU;
      const adu = Math.abs(du);

      // 3D cutaway surface line: flat on left of cornerU, gently dipping on right
      const dip = u > cornerU ? (u - cornerU) * 0.13 : 0;
      const blockTopPv = cutawayTopPv + dip;

      // Graceful concave stratovolcano silhouette (Mount Merapi / Fuji curve)
      const halfCrater = mobile ? 0.030 : 0.022;
      const slopeD = Math.max(0, adu - halfCrater);
      const coneSlopePv = craterPv + Math.pow(slopeD * (mobile ? 1.80 : 1.50), 0.88) * 0.46;
      const craterDip = adu < halfCrater ? (1 - (adu / halfCrater) ** 2) * 0.012 : 0;
      const surfacePv = Math.min(blockTopPv, coneSlopePv + craterDip);

      let rgb;

      // 1. Central magma conduit & bottom magma chamber
      const conduitWiggle = Math.sin(pv * 26 + seed) * 0.003;
      const conduitCenterU = peakU + conduitWiggle;
      const distConduit = Math.abs(u - conduitCenterU);
      const isChamberZone = pv > 0.855;
      const chamberHalfW = isChamberZone
        ? (mobile ? 0.028 : 0.020) + smoothstep(0.855, 0.99, pv) * (mobile ? 0.095 : 0.080)
        : (mobile ? 0.018 : 0.013) + smoothstep(craterPv, 0.855, pv) * 0.007;

      const inMagmaCore = pv >= craterPv - 0.008 && distConduit < chamberHalfW;
      const inMagmaWall = pv >= craterPv && distConduit < chamberHalfW + 0.0055 && pv >= surfacePv - 0.01;

      if (inMagmaCore) {
        const coreRatio = 1 - distConduit / Math.max(0.005, chamberHalfW);
        if (coreRatio > 0.72 + th * 0.22) {
          rgb = magmaCore;
        } else if (coreRatio > 0.42 + th * 0.28) {
          rgb = magmaGold;
        } else if (coreRatio > 0.16 + th * 0.28) {
          rgb = magmaOrange;
        } else {
          rgb = magmaRed;
        }
      } else if (inMagmaWall) {
        rgb = magmaWall;
      } else if (pv >= blockTopPv) {
        // 2. Inside 4-Layer 3D Geological Cutaway Strata Block
        const depthPv = (pv - blockTopPv) / Math.max(0.05, 1 - blockTopPv);
        const wave = Math.sin(u * 13 + 0.6) * 0.010;
        const dStrat = clamp01(depthPv + wave);

        const isTopRim = (pv - blockTopPv) < 0.0065;
        const seam1 = Math.abs(dStrat - 0.22) < 0.010;
        const seam2 = Math.abs(dStrat - 0.44) < 0.010;
        const seam3 = Math.abs(dStrat - 0.66) < 0.010;
        const seam4 = Math.abs(dStrat - 0.86) < 0.010;

        const grain = clamp01(0.44 + fbm(u * 11 + seed, pv * 15) * 0.32 - 0.15);

        if (isTopRim || seam1 || seam2 || seam3 || seam4) {
          rgb = seamPale;
        } else if (dStrat < 0.22) {
          // L4: AUTO-CONTEXT & TRIM — Mineral Slate-Indigo
          rgb = grain > th ? indigoB : indigoA;
        } else if (dStrat < 0.44) {
          // L3: HYBRID RAG & MEMORY — Deep Mineral Teal
          rgb = grain > th ? tealB : tealA;
        } else if (dStrat < 0.66) {
          // L2: VECTOR DB (pgvector) — Warm Terracotta Clay
          rgb = grain > th ? terraB : terraA;
        } else if (dStrat < 0.86) {
          // L1: DATA & EMBEDDING — Olive-Umber Shale
          rgb = grain > th ? umberB : umberA;
        } else {
          // Deep Basalt Mantle Floor
          rgb = grain > th ? basaltB : basaltA;
        }

        // Subtle 1px 3D corner bevel + gentle right-face isometric shade
        const cornerDist = Math.abs(u - cornerU);
        const isBevel = cornerDist < (1.15 / width);
        const shade = isBevel ? 0.62 : (u > cornerU && !isTopRim ? 0.85 : 1.0);
        if (shade < 1.0) {
          rgb = [
            Math.round(rgb[0] * shade),
            Math.round(rgb[1] * shade),
            Math.round(rgb[2] * shade)
          ];
        }
      } else if (pv >= surfacePv) {
        // 3. Sculpted Concave Volcano Cone Slopes
        const slopeFrac = clamp01((pv - craterPv) / Math.max(0.05, blockTopPv - craterPv));
        const nSlope = fbm(u * 16 + seed, pv * 18);

        // Main left molten lava channel + lower fork (15 TOOL CALLS)
        const leftDist = Math.max(0, peakU - u - 0.018);
        const lavaMainPv = craterPv + 0.016 + Math.pow(leftDist * (mobile ? 1.78 : 1.48), 0.90) * 0.47;
        const onLavaMain =
          u < peakU - 0.020 &&
          u > (mobile ? 0.16 : 0.23) &&
          Math.abs(pv - lavaMainPv) < (0.012 + slopeFrac * 0.008);

        // Secondary smaller lower lava fork
        const lavaForkPv = lavaMainPv + Math.max(0, leftDist - 0.12) * 0.28;
        const onLavaFork =
          leftDist > 0.12 &&
          u > (mobile ? 0.22 : 0.28) &&
          Math.abs(pv - lavaForkPv) < 0.007;

        // Right slope pyroclastic flank surge (FLANK VENT · BLOCKED)
        const rightDist = Math.max(0, u - peakU - 0.020);
        const pyroCenterPv = craterPv + 0.022 + Math.pow(rightDist * (mobile ? 1.82 : 1.52), 0.94) * 0.56;
        const pyroHalfW = 0.022 + slopeFrac * 0.022;
        const onRightPyro =
          u > peakU + 0.022 &&
          u < (mobile ? 0.86 : 0.79) &&
          Math.abs(pv - pyroCenterPv) < pyroHalfW;

        const isOutline = (pv - surfacePv) < 0.0055;

        if (isOutline) {
          rgb = ridgeDark;
        } else if (onLavaMain || onLavaFork) {
          const distCenter = onLavaMain ? Math.abs(pv - lavaMainPv) : Math.abs(pv - lavaForkPv);
          const lavaHeat = clamp01(0.65 + nSlope * 0.28 - distCenter * 24);
          if (lavaHeat > 0.72 + th * 0.25) {
            rgb = lavaCore;
          } else if (lavaHeat > 0.35 + th * 0.30) {
            rgb = lavaBright;
          } else {
            rgb = lavaRed;
          }
        } else if (onRightPyro) {
          const pEdge = Math.abs(pv - pyroCenterPv) / Math.max(0.01, pyroHalfW);
          if (pEdge > 0.78) {
            rgb = pyroRim;
          } else {
            rgb = nSlope > th ? pyroMid : pyroDark;
          }
        } else if (adu < (mobile ? 0.075 : 0.060) && slopeFrac < 0.62) {
          rgb = nSlope > th ? ridgeMid : ridgeDark;
        } else {
          // Sculpted pumice-ivory slopes with subtle volcanic scree ribs
          const rib = Math.sin(du * 85 + nSlope * 3.5) * 0.14;
          const shade = clamp01(0.48 + (du > 0 ? -0.18 : 0.16) + (nSlope - 0.5) * 0.42 + rib);
          if (shade > 0.58 + th * 0.32) {
            rgb = coneLight;
          } else if (shade > 0.22 + th * 0.36) {
            rgb = coneMid;
          } else {
            rgb = coneRib;
          }
        }
      } else {
        // 4. Upper Sky + Sculpted Multi-Lobe Eruption Mushroom + Left Plume + Tephra Curtain
        const nSky = fbm(u * 6.0 + seed, pv * 6.0);
        const nFine = fbm(u * 13.0 + seed, pv * 13.0);

        // Rising vertical eruption column stem
        const stemHalfW = (mobile ? 0.045 : 0.036) + smoothstep(craterPv, 0.19, pv) * (mobile ? 0.052 : 0.042);
        const inStem =
          pv < craterPv + 0.01 &&
          pv > 0.17 &&
          Math.abs(u - (peakU - (craterPv - pv) * 0.07)) < stemHalfW;

        // Multi-lobe billowing cauliflower mushroom cap (3 overlapping lobes)
        const dCapCenter = Math.hypot((u - (peakU - 0.03)) / (mobile ? 0.19 : 0.145), (pv - 0.145) / 0.105);
        const dCapLeft   = Math.hypot((u - (peakU - 0.15)) / (mobile ? 0.14 : 0.115), (pv - 0.175) / 0.088);
        const dCapRight  = Math.hypot((u - (peakU + 0.08)) / (mobile ? 0.11 : 0.085), (pv - 0.185) / 0.078);
        const capDist = Math.min(dCapCenter, dCapLeft, dCapRight) + (nSky - 0.5) * 0.18;
        const inCap = capDist < 1.0;

        // Thick leftward wind-blown ash plume tail (REPLAN & EVALS)
        const tailTop = 0.115 + (1 - u / Math.max(0.1, peakU)) * 0.035;
        const tailBot = 0.245 + (1 - u / Math.max(0.1, peakU)) * 0.025;
        const inTail =
          u < peakU - 0.02 &&
          pv > tailTop + (nSky - 0.5) * 0.035 &&
          pv < tailBot + (nSky - 0.5) * 0.035;

        // Right flank billowing pyroclastic smoke puff
        const flankDist = Math.hypot((u - (peakU + 0.105)) / (mobile ? 0.125 : 0.090), (pv - (craterPv - 0.015)) / 0.085);
        const inFlankPuff = flankDist + (nSky - 0.5) * 0.20 < 0.85;

        // Left tephra ashfall curtain beneath the drift plume
        const tephraRight = (mobile ? 0.23 : 0.215) * (1 - smoothstep(0.24, 0.60, pv) * 0.34);
        const inTephra = pv > 0.225 && u < tephraRight + (nSky - 0.5) * 0.045;

        if (inStem || inCap || inTail || inFlankPuff) {
          // Warm molten glow inside lower eruption throat just above crater
          const throatGlow = Math.exp(-Math.hypot((u - peakU) * 14, (pv - (craterPv - 0.03)) * 10) * 1.45);
          if (throatGlow > 0.40 + th * 0.32) {
            rgb = magmaOrange;
          } else if (throatGlow > 0.20 + th * 0.30) {
            rgb = magmaRed;
          } else {
            const pTone = clamp01(0.46 + (0.21 - pv) * 1.25 + (nSky - 0.5) * 0.45 + (nFine - 0.5) * 0.25);
            if (pTone > 0.68 + th * 0.28) {
              rgb = plumeLight;
            } else if (pTone > 0.40 + th * 0.34) {
              rgb = plumeMid;
            } else if (pTone > 0.16 + th * 0.34) {
              rgb = plumeDark;
            } else {
              rgb = plumeShadow;
            }
          }
        } else if (inTephra) {
          const streak = clamp01(0.50 + Math.sin(u * 52 + pv * 10) * 0.20 + (nSky - 0.5) * 0.28);
          rgb = streak > th ? tephraLight : tephraMid;
        } else {
          // 5-stop smooth editorial sunset sky with subtle atmospheric FBM modulation
          const skyT = clamp01(pv / Math.max(0.1, cutawayTopPv) + (nSky - 0.5) * 0.045);
          const scaled = skyT * (skyStops.length - 1);
          const idx = Math.min(skyStops.length - 2, Math.floor(scaled));
          const frac = scaled - idx;
          rgb = frac > th ? skyStops[idx + 1] : skyStops[idx];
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
 * Bare editorial geological text with double-pass vector stroke halo
 * (zero <rect> cards, zero <filter>, zero <mask> — 100% Camo & GitHub Android safe).
 */
function annotText(x, y, text, {
  anchor = 'start',
  size = 9.5,
  weight = '700',
  fill = '#141210',
  halo = '#F7CE76',
  haloW = 3.0,
  tracking = '0.03em',
  family = FONT_SANS
} = {}) {
  const safe = esc(text);
  const attrs = `x="${num(x)}" y="${num(y)}" text-anchor="${anchor}" font-family="${family}" font-size="${num(size)}" font-weight="${weight}" letter-spacing="${tracking}"`;
  return (
    `<text ${attrs} fill="${halo}" stroke="${halo}" stroke-width="${num(haloW)}" stroke-linejoin="round" stroke-opacity="0.90">${safe}</text>` +
    `<text ${attrs} fill="${fill}">${safe}</text>`
  );
}

/**
 * Crisp geological pointer line with explicit solid triangular <polygon> arrowhead
 * (avoids <marker> for 100% GitHub Android compatibility).
 */
function pointerArrow(x1, y1, x2, y2, {
  color = '#141210',
  halo = '',
  width = 1.35,
  headLen = 6.2,
  headHalfW = 2.9,
  dashed = ''
} = {}) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const px = -uy;
  const py = ux;

  const bx = x2 - ux * headLen;
  const by = y2 - uy * headLen;
  const p1x = bx + px * headHalfW;
  const p1y = by + py * headHalfW;
  const p2x = bx - px * headHalfW;
  const p2y = by - py * headHalfW;

  const dashAttr = dashed ? ` stroke-dasharray="${dashed}"` : '';
  const haloMarkup = halo
    ? `<line x1="${num(x1)}" y1="${num(y1)}" x2="${num(bx)}" y2="${num(by)}" stroke="${halo}" stroke-width="${num(width + 2.0)}" stroke-opacity="0.74" stroke-linecap="round"/>`
    : '';
  const tipPts = `${num(x2)},${num(y2)} ${num(p1x)},${num(p1y)} ${num(p2x)},${num(p2y)}`;

  return (
    haloMarkup +
    `<line x1="${num(x1)}" y1="${num(y1)}" x2="${num(bx)}" y2="${num(by)}" stroke="${color}" stroke-width="${num(width)}"${dashAttr} stroke-linecap="round"/>` +
    `<polygon points="${tipPts}" fill="${color}"/>`
  );
}

/**
 * 2-line bare geological annotation (Bold Title + smaller parenthetical subtitle).
 */
function annotBlock(x, y, title, sub, {
  anchor = 'start',
  titleSize = 9.6,
  subSize = 7.7,
  fill = '#141210',
  subFill = '',
  halo = '#F7CE76',
  gap = 11.5
} = {}) {
  const sFill = subFill || fill;
  return (
    annotText(x, y, title, {
      anchor,
      size: titleSize,
      weight: '700',
      fill,
      halo,
      haloW: 3.1,
      tracking: '0.04em',
      family: FONT_MONO
    }) +
    annotText(x, y + gap, sub, {
      anchor,
      size: subSize,
      weight: '500',
      fill: sFill,
      halo,
      haloW: 2.5,
      tracking: '0.01em',
      family: FONT_SANS
    })
  );
}

/**
 * Renders the tall, dramatic, card-free Editorial Geological Atlas for MY AI PIPELINE.
 *
 * @param {'dark' | 'light'} theme
 * @param {boolean} mobile
 * @returns {string} Standalone SVG markup
 */
export function renderAiPipeline(theme, mobile) {
  const ink = palette(theme);
  const { W, pad } = frame(mobile);
  const H = mobile ? 604 : 544;
  const r = {
    x: 2,
    y: 2,
    w: W - (theme === 'light' ? 7 : 4),
    h: H - (theme === 'light' ? 7 : 4)
  };
  const innerX = r.x + pad;
  const innerW = r.w - pad * 2;

  const bg = volcanicStrataBayerPlate(
    mobile ? 180 : 360,
    mobile ? 272 : 244,
    { mobile, seed: theme === 'light' ? 6.6 : 6.2 }
  );
  const pl = ditherPlate(ink, r, bg, { id: 'ai-pl', radius: 2 });

  // Poster region metrics matching volcanicStrataBayerPlate 1:1
  const postY = r.y + 62;
  const postH = r.h - 62 - 28;
  const peakU = mobile ? 0.55 : 0.56;
  const craterPv = mobile ? 0.40 : 0.41;
  const cutawayTopPv = mobile ? 0.58 : 0.60;

  const peakX = r.x + r.w * peakU;
  const craterY = postY + postH * craterPv;
  const blockTopY = postY + postH * cutawayTopPv;
  const bandH = postY + postH - blockTopY;
  const magmaBotY = postY + postH * 0.96;

  // Top Swiss frame bar (#111520)
  const topBar = [
    `<rect x="${num(r.x + 1)}" y="${num(r.y + 1)}" width="${num(r.w - 2)}" height="61" fill="#111520"/>`,
    `<line x1="${num(r.x + 1)}" y1="${num(postY)}" x2="${num(r.x + r.w - 1)}" y2="${num(postY)}" stroke="rgba(252,227,164,0.34)" stroke-width="0.9"/>`,
    `<text x="${num(innerX)}" y="${num(r.y + 21)}" font-family="${FONT_MONO}" font-size="${mobile ? 9.4 : 10.6}" font-weight="700" letter-spacing="0.14em" fill="#F7F6F2">02B / MY AI PIPELINE</text>`,
    `<text x="${num(r.x + r.w - pad)}" y="${num(r.y + 21)}" text-anchor="end" font-family="${FONT_MONO}" font-size="${mobile ? 8.1 : 9.6}" letter-spacing="0.08em" fill="#FCE3A4">${mobile ? 'MY AI PIPELINE · ATLAS' : 'GEOLOGICAL AI ANATOMY · BAYER ATLAS'}</text>`,
    swissRuler(ink, innerX, r.y + 52, innerW, {
      progress: 0.40,
      readout: '02B / 06 · MY AI PIPELINE',
      ticks: mobile ? 32 : 56
    })
  ].join('');

  const defs = [pl.defs];
  const anims = [];
  const labels = [];

  // 1. SMIL Animated Central Magma Conduit + Subtle Magma Chamber Core Pulse
  const conduitId = mobile ? 'ai-b-cond-m' : 'ai-b-cond-d';
  const conduitD = `M${num(peakX)},${num(magmaBotY)} L${num(peakX)},${num(craterY - 6)}`;
  defs.push(`<path id="${conduitId}" d="${conduitD}"/>`);
  anims.push(
    `<circle cx="${num(peakX)}" cy="${num(postY + postH * 0.945)}" r="10" fill="#FFF4C4" opacity="0.28"><animate attributeName="r" values="8;14;8" dur="3.0s" repeatCount="indefinite"/><animate attributeName="opacity" values="0.34;0.14;0.34" dur="3.0s" repeatCount="indefinite"/></circle>`,
    `<path d="${conduitD}" fill="none" stroke="#FFF4C4" stroke-width="${mobile ? 1.9 : 2.4}" stroke-opacity="0.88" stroke-dasharray="6 5"><animate attributeName="stroke-dashoffset" from="44" to="0" dur="1.75s" repeatCount="indefinite"/></path>`,
    `<circle r="3.1" fill="#FFFFFF"><animateMotion dur="2.6s" repeatCount="indefinite"><mpath href="#${conduitId}"/></animateMotion></circle>`,
    `<circle r="2.6" fill="#FFF4C4"><animateMotion dur="2.6s" begin="0.65s" repeatCount="indefinite"><mpath href="#${conduitId}"/></animateMotion></circle>`,
    `<circle r="2.5" fill="#FFD966"><animateMotion dur="2.6s" begin="1.3s" repeatCount="indefinite"><mpath href="#${conduitId}"/></animateMotion></circle>`,
    `<circle r="2.4" fill="#FF9B26"><animateMotion dur="2.6s" begin="1.95s" repeatCount="indefinite"><mpath href="#${conduitId}"/></animateMotion></circle>`
  );

  // 2. SMIL Animated Summit Eruption Arcs (5 parabolic arcs bursting into mushroom cap)
  const eruptArcs = mobile
    ? [
        { dx: -76, dy: -66, col: '#FFF4C4', dur: '2.3s', begin: '0s'    },
        { dx: -36, dy: -84, col: '#FFD966', dur: '2.0s', begin: '0.45s' },
        { dx: -2,  dy: -90, col: '#FF9B26', dur: '1.95s', begin: '0.9s' },
        { dx: 34,  dy: -78, col: '#FFD966', dur: '2.2s', begin: '1.35s' },
        { dx: 58,  dy: -56, col: '#FFF4C4', dur: '2.4s', begin: '0.7s'  }
      ]
    : [
        { dx: -136, dy: -74, col: '#FFF4C4', dur: '2.4s', begin: '0s'    },
        { dx: -68,  dy: -96, col: '#FFD966', dur: '2.1s', begin: '0.45s' },
        { dx: -8,   dy: -104, col: '#FF9B26', dur: '1.9s', begin: '0.9s' },
        { dx: 56,   dy: -90, col: '#FFD966', dur: '2.2s', begin: '1.35s' },
        { dx: 106,  dy: -62, col: '#FFF4C4', dur: '2.5s', begin: '0.7s'  }
      ];

  for (let i = 0; i < eruptArcs.length; i++) {
    const ep = eruptArcs[i];
    const eid = `ai-b-er-${mobile ? 'm' : 'd'}-${i}`;
    const cx1 = peakX + ep.dx * 0.25;
    const cy1 = craterY + ep.dy * 1.18;
    const ex = peakX + ep.dx;
    const ey = craterY + ep.dy * 0.72;
    const d = `M${num(peakX)},${num(craterY)} Q${num(cx1)},${num(cy1)} ${num(ex)},${num(ey)}`;
    defs.push(`<path id="${eid}" d="${d}"/>`);
    anims.push(
      `<path d="${d}" fill="none" stroke="${ep.col}" stroke-width="1.25" stroke-opacity="0.72" stroke-dasharray="4 4"><animate attributeName="stroke-dashoffset" from="32" to="0" dur="${ep.dur}" repeatCount="indefinite"/></path>`,
      `<circle r="2.3" fill="${ep.col}"><animateMotion dur="${ep.dur}" begin="${ep.begin}" repeatCount="indefinite"><mpath href="#${eid}"/></animateMotion></circle>`
    );
  }

  // 3. SMIL Animated Left Lava Channel (15 TOOL CALLS) + Right Blocked Pyroclastic Surge
  const lavaId = mobile ? 'ai-b-lava-m' : 'ai-b-lava-d';
  const lavaD = mobile
    ? `M${num(peakX - 10)},${num(craterY + 6)} Q${num(peakX - 64)},${num(craterY + 46)} ${num(peakX - 134)},${num(craterY + 86)}`
    : `M${num(peakX - 16)},${num(craterY + 6)} Q${num(peakX - 118)},${num(craterY + 44)} ${num(peakX - 246)},${num(craterY + 78)}`;
  defs.push(`<path id="${lavaId}" d="${lavaD}"/>`);
  anims.push(
    `<path d="${lavaD}" fill="none" stroke="#FFD966" stroke-width="1.4" stroke-opacity="0.88" stroke-dasharray="5 4"><animate attributeName="stroke-dashoffset" from="36" to="0" dur="2.1s" repeatCount="indefinite"/></path>`,
    `<circle r="2.4" fill="#FFF4C4"><animateMotion dur="2.5s" repeatCount="indefinite"><mpath href="#${lavaId}"/></animateMotion></circle>`,
    `<circle r="2.0" fill="#FF9B26"><animateMotion dur="2.5s" begin="1.25s" repeatCount="indefinite"><mpath href="#${lavaId}"/></animateMotion></circle>`
  );

  const flankId = mobile ? 'ai-b-flank-m' : 'ai-b-flank-d';
  const flankD = mobile
    ? `M${num(peakX + 12)},${num(craterY + 10)} Q${num(peakX + 58)},${num(craterY + 34)} ${num(peakX + 112)},${num(craterY + 78)}`
    : `M${num(peakX + 18)},${num(craterY + 10)} Q${num(peakX + 96)},${num(craterY + 32)} ${num(peakX + 176)},${num(craterY + 78)}`;
  defs.push(`<path id="${flankId}" d="${flankD}"/>`);
  anims.push(
    `<path d="${flankD}" fill="none" stroke="#FF3B5C" stroke-width="1.35" stroke-opacity="0.88" stroke-dasharray="4 3.5"><animate attributeName="stroke-dashoffset" from="30" to="0" dur="2.0s" repeatCount="indefinite"/></path>`,
    `<circle r="2.2" fill="#FF3B5C"><animateMotion dur="2.3s" repeatCount="indefinite"><mpath href="#${flankId}"/></animateMotion></circle>`
  );

  // 4. Leftward Drifting Plume Sparks + Gentle Falling Tephra Ash Motes
  const driftId = mobile ? 'ai-b-drift-m' : 'ai-b-drift-d';
  const driftY = postY + postH * 0.175;
  const driftD = `M${num(peakX - (mobile ? 26 : 48))},${num(driftY)} Q${num(peakX * 0.5)},${num(driftY - 8)} ${num(r.x + 12)},${num(driftY + 6)}`;
  defs.push(`<path id="${driftId}" d="${driftD}"/>`);
  anims.push(
    `<circle r="1.9" fill="#FFF4C4" opacity="0.85"><animateMotion dur="3.4s" repeatCount="indefinite"><mpath href="#${driftId}"/></animateMotion></circle>`,
    `<circle r="1.6" fill="#FCE3A4" opacity="0.78"><animateMotion dur="3.4s" begin="1.7s" repeatCount="indefinite"><mpath href="#${driftId}"/></animateMotion></circle>`
  );

  const ashId = mobile ? 'ai-b-ash-m' : 'ai-b-ash-d';
  const ashX = innerX + (mobile ? 18 : 30);
  const ashD = `M${num(ashX)},${num(postY + postH * 0.27)} L${num(ashX - 4)},${num(postY + postH * 0.56)}`;
  defs.push(`<path id="${ashId}" d="${ashD}"/>`);
  anims.push(
    `<circle r="1.5" fill="#5E6778" opacity="0.70"><animateMotion dur="3.8s" repeatCount="indefinite"><mpath href="#${ashId}"/></animateMotion></circle>`,
    `<circle r="1.3" fill="#3F4654" opacity="0.60"><animateMotion dur="3.8s" begin="1.9s" repeatCount="indefinite"><mpath href="#${ashId}"/></animateMotion></circle>`
  );

  // 5. Top-Left Wind Direction Arrow Badge (<- TOKEN FLOW)
  const wx = innerX;
  const wy = postY + 11;
  const ww = mobile ? 96 : 118;
  const wh = mobile ? 16 : 18;
  const tipW = 11;
  const windPts = [
    `${num(wx)},${num(wy + wh / 2)}`,
    `${num(wx + tipW)},${num(wy)}`,
    `${num(wx + tipW)},${num(wy + 3)}`,
    `${num(wx + ww)},${num(wy + 3)}`,
    `${num(wx + ww)},${num(wy + wh - 3)}`,
    `${num(wx + tipW)},${num(wy + wh - 3)}`,
    `${num(wx + tipW)},${num(wy + wh)}`
  ].join(' ');
  labels.push(
    `<polygon points="${windPts}" fill="#141210" stroke="#FCE3A4" stroke-width="0.9"/>`,
    `<text x="${num(wx + tipW + (ww - tipW) / 2)}" y="${num(wy + wh / 2 + 3.1)}" text-anchor="middle" font-family="${FONT_MONO}" font-size="${mobile ? 7.2 : 8.1}" font-weight="700" letter-spacing="0.08em" fill="#FAF5EB">TOKEN FLOW</text>`
  );

  // 6. Card-Free Geological Layer & Anatomy Annotations (All Real AI Features!)
  const DARK_INK = '#141210';
  const DARK_SUB = '#2B241C';
  const SKY_TOP_HALO = '#EDA849';
  const SKY_MID_HALO = '#F5C86D';
  const SKY_LOW_HALO = '#FAE09B';
  const TEPHRA_HALO = '#EFE8D8';
  const CHALK_INK = '#FAF5EB';
  const CHALK_SUB = '#E6DEC8';
  const DARK_HALO = '#151210';

  if (mobile) {
    // --- MOBILE 400x604 EDITORIAL GEOLOGICAL ATLAS ---
    // Top-right sky: ERUPTION -> HITL OUTPUT
    labels.push(
      annotBlock(innerX + innerW, postY + 22, 'ERUPTION · HITL OUTPUT', '(plan_hash · Grounded)', {
        anchor: 'end', titleSize: 8.3, subSize: 6.8, fill: DARK_INK, subFill: DARK_SUB, halo: SKY_TOP_HALO, gap: 10
      }),
      pointerArrow(innerX + innerW - 76, postY + 36, peakX + 18, postY + 76, { color: DARK_INK, halo: SKY_TOP_HALO, width: 1.25 })
    );

    // Left billowing plume: REPLAN & EVALS
    labels.push(
      annotBlock(innerX, postY + 90, 'REPLAN & EVALS', '(Auto-Replan · Golden)', {
        anchor: 'start', titleSize: 8.1, subSize: 6.7, fill: CHALK_INK, subFill: CHALK_SUB, halo: '#3E4552', gap: 10
      })
    );

    // Left tephra curtain: TEPHRA + 2 vertical arrows
    labels.push(
      annotText(innerX + 2, postY + 144, 'TEPHRA', {
        anchor: 'start', size: 7.4, weight: '700', fill: DARK_INK, halo: TEPHRA_HALO, haloW: 2.4, family: FONT_MONO
      }),
      pointerArrow(innerX + 12, postY + 150, innerX + 12, postY + 172, { color: DARK_INK, width: 1.0, headLen: 4.5, headHalfW: 2.2 }),
      pointerArrow(innerX + 24, postY + 150, innerX + 24, postY + 172, { color: DARK_INK, width: 1.0, headLen: 4.5, headHalfW: 2.2 })
    );

    // Mid-right sky: CRATER GUARDRAILS
    labels.push(
      annotBlock(innerX + innerW, postY + 114, 'CRATER · GUARDRAILS', '(Pre · XML · Post-LLM)', {
        anchor: 'end', titleSize: 8.2, subSize: 6.8, fill: DARK_INK, subFill: DARK_SUB, halo: SKY_MID_HALO, gap: 10
      }),
      pointerArrow(innerX + innerW - 76, postY + 128, peakX + 12, craterY - 2, { color: DARK_INK, halo: SKY_MID_HALO, width: 1.25 })
    );

    // Mid-left sky: 15 TOOL CALLS
    labels.push(
      annotBlock(innerX, postY + 194, '15 TOOL CALLS', '(Dijkstra · PDF · Budget)', {
        anchor: 'start', titleSize: 8.2, subSize: 6.8, fill: DARK_INK, subFill: DARK_SUB, halo: SKY_LOW_HALO, gap: 10
      }),
      pointerArrow(innerX + 94, postY + 206, peakX - 60, craterY + 38, { color: DARK_INK, halo: SKY_LOW_HALO, width: 1.25 })
    );

    // Lower-right sky: FLANK BLOCKED
    labels.push(
      annotBlock(innerX + innerW, postY + 190, 'FLANK · BLOCKED', '(Jailbreak · Leak)', {
        anchor: 'end', titleSize: 8.2, subSize: 6.8, fill: '#7A101E', subFill: '#54121B', halo: SKY_LOW_HALO, gap: 10
      }),
      pointerArrow(innerX + innerW - 56, postY + 204, peakX + 58, craterY + 38, { color: '#8F1626', halo: SKY_LOW_HALO, width: 1.25 })
    );

    // Left 4 Cutaway Strata Bands (dynamically centered inside each band, ZERO boxes!)
    labels.push(
      annotBlock(innerX + 2, blockTopY + bandH * 0.105, 'L4 · AUTO-CONTEXT', '(5 Blocks · 6-Turn Trim)', {
        anchor: 'start', titleSize: 7.9, subSize: 6.6, fill: CHALK_INK, subFill: CHALK_SUB, halo: DARK_HALO, gap: 9.5
      }),
      annotBlock(innerX + 2, blockTopY + bandH * 0.325, 'L3 · HYBRID RAG', '(Knowledge · Memory)', {
        anchor: 'start', titleSize: 7.9, subSize: 6.6, fill: CHALK_INK, subFill: CHALK_SUB, halo: DARK_HALO, gap: 9.5
      }),
      annotBlock(innerX + 2, blockTopY + bandH * 0.545, 'L2 · VECTOR DB', '(pgvector HNSW · trgm)', {
        anchor: 'start', titleSize: 7.9, subSize: 6.6, fill: CHALK_INK, subFill: CHALK_SUB, halo: DARK_HALO, gap: 9.5
      }),
      annotBlock(innerX + 2, blockTopY + bandH * 0.755, 'L1 · EMBEDDING', '(Docs · PDF · 768-d)', {
        anchor: 'start', titleSize: 7.9, subSize: 6.6, fill: CHALK_INK, subFill: CHALK_SUB, halo: DARK_HALO, gap: 9.5
      })
    );

    // Right Cutaway: CONDUIT (SYS PROMPT & ADK) + MAGMA (FINE-TUNING & LLM)
    const condY = blockTopY + bandH * 0.32;
    const magY = blockTopY + bandH * 0.79;
    labels.push(
      annotBlock(peakX + 34, condY, 'SYS PROMPT & ADK', '(10-Step Conduit)', {
        anchor: 'start', titleSize: 8.0, subSize: 6.7, fill: CHALK_INK, subFill: CHALK_SUB, halo: DARK_HALO, gap: 9.5
      }),
      pointerArrow(peakX + 30, condY - 2, peakX + 9, condY - 6, { color: '#FFF4C4', halo: DARK_HALO, width: 1.25 }),
      annotBlock(peakX + 42, magY, 'FINE-TUNING & LLM', '(Fallback · LoRA · SFT)', {
        anchor: 'start', titleSize: 8.1, subSize: 6.7, fill: '#FFD966', subFill: CHALK_INK, halo: DARK_HALO, gap: 9.5
      }),
      pointerArrow(peakX + 38, magY + 1, peakX + 18, magY + 6, { color: '#FFD966', halo: DARK_HALO, width: 1.25 })
    );
  } else {
    // --- DESKTOP 800x544 EDITORIAL GEOLOGICAL ATLAS ---
    // Top-right open sky: ERUPTION -> HITL VERIFIED OUTPUT
    labels.push(
      annotBlock(innerX + innerW, postY + 26, 'ERUPTION · HITL VERIFIED OUTPUT', '(plan_hash Gate · Grounded Action)', {
        anchor: 'end', titleSize: 9.6, subSize: 7.8, fill: DARK_INK, subFill: DARK_SUB, halo: SKY_TOP_HALO, gap: 11.5
      }),
      pointerArrow(innerX + innerW - 184, postY + 34, peakX + 26, postY + 68, { color: DARK_INK, halo: SKY_TOP_HALO, width: 1.35 })
    );

    // Left billowing drift plume: PLUME · REPLAN & EVALS
    labels.push(
      annotBlock(innerX + 148, postY + postH * 0.168, 'PLUME · REPLAN & EVALS', '(Event Auto-Replan · Golden Evals)', {
        anchor: 'middle', titleSize: 9.1, subSize: 7.5, fill: CHALK_INK, subFill: CHALK_SUB, halo: '#3E4552', gap: 11
      })
    );

    // Far-left tephra ashfall curtain + 2 vertical rain arrows
    labels.push(
      annotBlock(innerX + 4, postY + postH * 0.315, 'TEPHRA', '(Eval Traces)', {
        anchor: 'start', titleSize: 9.0, subSize: 7.5, fill: DARK_INK, subFill: DARK_SUB, halo: TEPHRA_HALO, gap: 11
      }),
      pointerArrow(innerX + 22, postY + postH * 0.355, innerX + 22, postY + postH * 0.425, { color: DARK_INK, width: 1.1, headLen: 5.0, headHalfW: 2.3 }),
      pointerArrow(innerX + 38, postY + postH * 0.355, innerX + 38, postY + postH * 0.425, { color: DARK_INK, width: 1.1, headLen: 5.0, headHalfW: 2.3 })
    );

    // Mid-left open sky: LAVA FLOW · 15 TOOL CALLS
    labels.push(
      annotBlock(innerX + 266, postY + postH * 0.395, 'LAVA FLOW · 15 TOOL CALLS', '(Dijkstra Route · PDF Inspect · Budget)', {
        anchor: 'end', titleSize: 9.3, subSize: 7.6, fill: DARK_INK, subFill: DARK_SUB, halo: SKY_LOW_HALO, gap: 11
      }),
      pointerArrow(innerX + 272, postY + postH * 0.402, peakX - 118, craterY + 38, { color: DARK_INK, halo: SKY_LOW_HALO, width: 1.35 })
    );

    // Mid-right open sky: CRATER · 3-LAYER GUARDRAILS
    labels.push(
      annotBlock(innerX + innerW, postY + 104, 'CRATER · 3-LAYER GUARDRAILS', '(Pre-LLM · XML Isolation · Post-LLM)', {
        anchor: 'end', titleSize: 9.4, subSize: 7.6, fill: DARK_INK, subFill: DARK_SUB, halo: SKY_MID_HALO, gap: 11
      }),
      pointerArrow(innerX + innerW - 178, postY + 114, peakX + 18, craterY - 2, { color: DARK_INK, halo: SKY_MID_HALO, width: 1.35 })
    );

    // Lower-right open sky: FLANK VENT · BLOCKED
    labels.push(
      annotBlock(innerX + innerW, postY + 182, 'FLANK VENT · BLOCKED', '(Jailbreak · Prompt Leak · Off-Topic)', {
        anchor: 'end', titleSize: 9.3, subSize: 7.6, fill: '#7A101E', subFill: '#54121B', halo: SKY_LOW_HALO, gap: 11
      }),
      pointerArrow(innerX + innerW - 144, postY + 194, peakX + 104, craterY + 38, { color: '#8F1626', halo: SKY_LOW_HALO, width: 1.35 })
    );

    // Left 4 Cutaway Strata Bands (dynamically centered inside each band, ZERO cards!)
    labels.push(
      annotBlock(innerX + 8, blockTopY + bandH * 0.105, 'L4 · AUTO-CONTEXT & TRIM', '(Memory · Cart · Wallet · 6-Turn Trim)', {
        anchor: 'start', titleSize: 9.0, subSize: 7.5, fill: CHALK_INK, subFill: CHALK_SUB, halo: DARK_HALO, gap: 10.5
      }),
      annotBlock(innerX + 8, blockTopY + bandH * 0.325, 'L3 · HYBRID RAG & MEMORY', '(Knowledge Chunks · User Preferences)', {
        anchor: 'start', titleSize: 9.0, subSize: 7.5, fill: CHALK_INK, subFill: CHALK_SUB, halo: DARK_HALO, gap: 10.5
      }),
      annotBlock(innerX + 8, blockTopY + bandH * 0.545, 'L2 · VECTOR DB · pgvector', '(HNSW Cosine · pg_trgm Hybrid Index)', {
        anchor: 'start', titleSize: 9.0, subSize: 7.5, fill: CHALK_INK, subFill: CHALK_SUB, halo: DARK_HALO, gap: 10.5
      }),
      annotBlock(innerX + 8, blockTopY + bandH * 0.755, 'L1 · DATA & EMBEDDING', '(Docs · PDF · 768-d Dense Vectors)', {
        anchor: 'start', titleSize: 9.0, subSize: 7.5, fill: CHALK_INK, subFill: CHALK_SUB, halo: DARK_HALO, gap: 10.5
      })
    );

    // Right Geological Cutaway: CONDUIT (SYS PROMPT & ADK) + MAGMA (LLM CORE & FINE-TUNING)
    const condY = blockTopY + bandH * 0.31;
    const magY = blockTopY + bandH * 0.78;
    labels.push(
      annotBlock(peakX + 82, condY, 'CONDUIT · SYS PROMPT & ADK', '(10-Step Agent Loop · XML Isolation)', {
        anchor: 'start', titleSize: 9.3, subSize: 7.6, fill: CHALK_INK, subFill: CHALK_SUB, halo: DARK_HALO, gap: 11
      }),
      pointerArrow(peakX + 76, condY, peakX + 14, condY - 12, { color: '#FFF4C4', halo: DARK_HALO, width: 1.35 }),
      annotBlock(peakX + 82, magY, 'MAGMA · LLM CORE & FINE-TUNING', '(Model Fallback · LoRA · SFT · GGUF)', {
        anchor: 'start', titleSize: 9.3, subSize: 7.6, fill: '#FFD966', subFill: CHALK_INK, halo: DARK_HALO, gap: 11
      }),
      pointerArrow(peakX + 76, magY + 2, peakX + 36, magY + 8, { color: '#FFD966', halo: DARK_HALO, width: 1.35 })
    );
  }

  // 7. Bottom Obsidian Legend Bar (#111520)
  const botY = r.y + r.h - 28;
  const footTextY = r.y + r.h - 11;
  const bottomStrip = [
    `<rect x="${num(r.x + 1)}" y="${num(botY)}" width="${num(r.w - 2)}" height="27" fill="#111520"/>`,
    `<line x1="${num(r.x + 1)}" y1="${num(botY)}" x2="${num(r.x + r.w - 1)}" y2="${num(botY)}" stroke="rgba(252,227,164,0.28)" stroke-width="0.8"/>`,
    `<circle cx="${num(innerX + 4)}" cy="${num(footTextY - 3)}" r="3" fill="#FF9B26"/>`,
    `<text x="${num(innerX + 13)}" y="${num(footTextY)}" font-family="${FONT_MONO}" font-size="${mobile ? 7.0 : 8.0}" letter-spacing="0.05em" fill="#FCE3A4">${mobile ? 'PGVECTOR · RAG · 15 TOOLS · GUARDRAILS → ERUPTION' : 'L1–L4 EMBEDDING · PGVECTOR · RAG · CONTEXT + MAGMA LLM → 15 TOOLS &amp; GUARDRAILS → HITL ERUPTION'}</text>`,
    `<text x="${num(innerX + innerW)}" y="${num(footTextY)}" text-anchor="end" font-family="${FONT_MONO}" font-size="${mobile ? 7.0 : 8.0}" letter-spacing="0.06em" fill="#DDD2BE">${mobile ? '8×8 BAYER' : '8×8 BAYER ATLAS'}</text>`
  ].join('');

  return svgDoc({
    w: W,
    h: H,
    label: 'MY AI PIPELINE — Geological Volcanic Anatomy: Data & 768-d Embedding, pgvector HNSW Vector DB, Hybrid RAG & Long-Term Memory, Auto-Context & 6-Turn Trim, Fine-Tuning & LLM Core Magma Chamber, System Prompt & ADK Conduit, 15 Tool Calls Lava Flow, 3-Layer Guardrails Crater, Flank Blocked Vent, and HITL Verified Eruption Output',
    fonts: ['geist', 'mono'],
    defs: defs.join(''),
    extraCss: `text{font-family:${FONT_SANS};}`,
    body: pl.markup + topBar + anims.join('') + labels.join('') + bottomStrip
  });
}
