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
 * Generates a full-bleed 8x8 Bayer ordered-dithered Geological Volcano Cross-Section Poster
 * inspired by classic Badan Geologi / stratigraphic atlas diagrams:
 * - Warm Sunset Amber-Gold sky (#E6862A -> #F2AB43 -> #FBE08C) with close-luminance Bayer pairs
 * - Towering slate-ash mushroom eruption column drifting leftward + pale tephra ashfall curtain
 * - Pumice-ivory volcano cone with left molten lava channel & right pyroclastic flank cloud
 * - 3D geological cutaway block with 3 distinct stratified earth layers (mineral teal, terracotta, umber)
 * - Glowing central vertical magma conduit rising from the bottom molten magma chamber to the crater
 */
export function volcanicStrataBayerPlate(width, height, { mobile = false, seed = 6.2 } = {}) {
  const rgba = new Uint8Array(width * height * 4);

  // Close-luminance palette pairs for smooth, readable 8x8 Bayer texture
  const frameObsidian = [17, 21, 32];    // #111520
  const skyTop        = [230, 134, 42];  // #E6862A
  const skyMid        = [242, 171, 67];  // #F2AB43
  const skyLow        = [251, 224, 140]; // #FBE08C

  const tephraLight   = [239, 232, 216]; // #EFE8D8
  const tephraMid     = [216, 209, 194]; // #D8D1C2

  const plumeDark     = [76, 83, 96];    // #4C5360
  const plumeMid      = [110, 118, 134]; // #6E7686
  const plumeLight    = [148, 156, 170]; // #949CAA

  const coneLight     = [234, 227, 210]; // #EAE3D2
  const coneShadow    = [208, 198, 176]; // #D0C6B0
  const ridgeDark     = [58, 70, 42];    // #3A462A
  const ridgeMid      = [82, 96, 58];    // #52603A

  const lavaRed       = [214, 51, 41];   // #D63329
  const lavaBright    = [255, 132, 56];  // #FF8438

  const pyroDark      = [102, 68, 76];   // #66444C
  const pyroMid       = [156, 68, 78];   // #9C444E
  const pyroRim       = [178, 162, 160]; // #B2A2A0

  // Geological strata layers (left flat face + slightly darkened right 3D face)
  const tealA         = [36, 82, 101];   // #245265
  const tealB         = [53, 110, 132];  // #356E84
  const terraA        = [152, 72, 38];   // #984826
  const terraB        = [184, 98, 56];   // #B86238
  const umberA        = [82, 70, 48];    // #524630
  const umberB        = [106, 91, 64];   // #6A5B40
  const basaltA       = [43, 39, 36];    // #2B2724
  const basaltB       = [61, 55, 50];    // #3D3732
  const seamPale      = [218, 206, 184]; // #DACEB8

  const magmaWall     = [46, 26, 20];    // #2E1A14
  const magmaOrange   = [242, 92, 25];   // #F25C19
  const magmaGold     = [255, 207, 86];  // #FFCF56
  const magmaCore     = [255, 240, 184]; // #FFF0B8

  const topBarV = mobile ? 62 / 540 : 62 / 480;
  const botBarV = mobile ? (540 - 28) / 540 : (480 - 28) / 480;

  const peakU = mobile ? 0.54 : 0.56;
  const craterPv = mobile ? 0.41 : 0.43;
  const cutawayTopPv = mobile ? 0.60 : 0.62;
  const cornerU = mobile ? 0.43 : 0.42;

  for (let y = 0; y < height; y++) {
    const v = (y + 0.5) / height;
    const by = (y & 7) << 3;
    const row = y * width;

    for (let x = 0; x < width; x++) {
      const u = (x + 0.5) / width;
      const b = BAYER_8[by + (x & 7)];
      const jitter = hash2(x, y) * 0.08 - 0.04;
      const th = clamp01(b + jitter);
      const off = (row + x) << 2;

      if (v < topBarV || v > botBarV) {
        rgba[off] = frameObsidian[0];
        rgba[off + 1] = frameObsidian[1];
        rgba[off + 2] = frameObsidian[2];
        rgba[off + 3] = 255;
        continue;
      }

      // Normalized poster vertical coordinate pv in [0, 1]
      const pv = (v - topBarV) / Math.max(0.01, botBarV - topBarV);
      const du = u - peakU;
      const adu = Math.abs(du);

      // 3D cutaway surface line: flat on left of cornerU, gently dipping on right
      const dip = u > cornerU ? (u - cornerU) * 0.14 : 0;
      const blockTopPv = cutawayTopPv + dip;

      // Sculpted volcano cone silhouette above the cutaway block
      const halfCrater = mobile ? 0.032 : 0.024;
      const slopeD = Math.max(0, adu - halfCrater);
      const coneSlopePv = craterPv + Math.pow(slopeD * (mobile ? 1.85 : 1.55), 1.08) * 0.46;
      const craterDip = adu < halfCrater ? (1 - (adu / halfCrater) ** 2) * 0.012 : 0;
      const surfacePv = Math.min(blockTopPv, coneSlopePv + craterDip);

      let rgb;

      // 1. Check central magma conduit & bottom magma chamber first (cuts through cone & strata)
      const conduitWiggle = Math.sin(pv * 24 + seed) * 0.0035;
      const conduitCenterU = peakU + conduitWiggle;
      const distConduit = Math.abs(u - conduitCenterU);
      const isChamberZone = pv > 0.85;
      const chamberHalfW = isChamberZone
        ? (mobile ? 0.032 : 0.022) + smoothstep(0.85, 0.99, pv) * (mobile ? 0.095 : 0.078)
        : (mobile ? 0.020 : 0.014) + smoothstep(0.43, 0.85, pv) * 0.008;

      const inMagmaCore = pv >= craterPv - 0.008 && distConduit < chamberHalfW;
      const inMagmaWall = pv >= craterPv && distConduit < chamberHalfW + 0.006 && pv >= surfacePv - 0.01;

      if (inMagmaCore) {
        const coreRatio = 1 - distConduit / Math.max(0.005, chamberHalfW);
        if (coreRatio > 0.65 + th * 0.25) {
          rgb = magmaCore;
        } else if (coreRatio > 0.28 + th * 0.30) {
          rgb = magmaGold;
        } else {
          rgb = magmaOrange;
        }
      } else if (inMagmaWall) {
        rgb = magmaWall;
      } else if (pv >= blockTopPv) {
        // 2. Inside 3D Geological Cutaway Strata Block
        const depthPv = (pv - blockTopPv) / Math.max(0.05, 1 - blockTopPv);
        // Subtle organic geological wave in strata
        const wave = Math.sin(u * 14 + 0.7) * 0.014;
        const dStrat = clamp01(depthPv + wave);

        // Right face of 3D block is slightly shaded for volumetric geological cutaway depth
        const shadeRight = u > cornerU ? 0.84 : 1.0;
        const isCornerEdge = Math.abs(u - cornerU) < (mobile ? 0.005 : 0.0035);

        const seam1 = Math.abs(dStrat - 0.27) < 0.014;
        const seam2 = Math.abs(dStrat - 0.54) < 0.014;
        const seam3 = Math.abs(dStrat - 0.80) < 0.014;
        const isTopRim = (pv - blockTopPv) < 0.008;

        const grain = clamp01(0.42 + fbm(u * 10 + seed, pv * 14) * 0.35 - 0.16);

        if (isCornerEdge) {
          rgb = basaltA;
        } else if (isTopRim || seam1 || seam2 || seam3) {
          rgb = seamPale;
        } else if (dStrat < 0.27) {
          // L3: RAG RETRIEVAL — Mineral Teal-Slate Aquifer Vein
          rgb = grain > th ? tealB : tealA;
        } else if (dStrat < 0.54) {
          // L2: EMBEDDING — Terracotta Sandstone
          rgb = grain > th ? terraB : terraA;
        } else if (dStrat < 0.80) {
          // L1: DATA INGESTION — Olive-Umber Bedrock
          rgb = grain > th ? umberB : umberA;
        } else {
          // Deep Basalt Crust Floor
          rgb = grain > th ? basaltB : basaltA;
        }

        if (shadeRight < 1.0 && !isTopRim) {
          rgb = [
            Math.round(rgb[0] * shadeRight),
            Math.round(rgb[1] * shadeRight),
            Math.round(rgb[2] * shadeRight)
          ];
        }
      } else if (pv >= surfacePv) {
        // 3. On the Volcano Cone Slopes (above cutaway block)
        const slopeFrac = clamp01((pv - craterPv) / Math.max(0.05, blockTopPv - craterPv));
        const nSlope = fbm(u * 14 + seed, pv * 16);

        // Left slope molten lava channel (Aliran Lava -> Tool Actions)
        const lavaCenterPv = craterPv + 0.018 + Math.max(0, peakU - u - 0.02) * 0.58;
        const onLeftLava =
          u < peakU - 0.022 &&
          u > (mobile ? 0.16 : 0.24) &&
          Math.abs(pv - lavaCenterPv) < (0.014 + slopeFrac * 0.008);

        // Right slope pyroclastic flow lobe (Awan Panas Piroklastik -> Blocked Vent)
        const pyroCenterPv = craterPv + 0.025 + Math.max(0, u - peakU - 0.02) * 0.72;
        const onRightPyro =
          u > peakU + 0.024 &&
          u < (mobile ? 0.86 : 0.78) &&
          Math.abs(pv - pyroCenterPv) < (0.026 + slopeFrac * 0.024);

        const isOutline = (pv - surfacePv) < 0.007;

        if (isOutline) {
          rgb = ridgeDark;
        } else if (onLeftLava) {
          const lavaHeat = clamp01(0.55 + nSlope * 0.35 - Math.abs(pv - lavaCenterPv) * 18);
          rgb = lavaHeat > th ? lavaBright : lavaRed;
        } else if (onRightPyro) {
          const pEdge = Math.abs(pv - pyroCenterPv) / (0.026 + slopeFrac * 0.024);
          if (pEdge > 0.78) {
            rgb = pyroRim;
          } else {
            rgb = nSlope > th ? pyroMid : pyroDark;
          }
        } else if (adu < (mobile ? 0.08 : 0.065) && slopeFrac < 0.65) {
          // Dark olive-basalt summit ridge flanking the crater
          rgb = nSlope > th ? ridgeMid : ridgeDark;
        } else {
          // Pumice-ivory volcano slopes
          const shade = clamp01(0.45 + (du > 0 ? -0.18 : 0.14) + (nSlope - 0.5) * 0.45);
          rgb = shade > th ? coneLight : coneShadow;
        }
      } else {
        // 4. Upper Sky + Towering Eruption Mushroom Column + Leftward Drift Plume + Tephra Curtain
        const nSky = fbm(u * 6.5 + seed, pv * 6.5);

        // Eruption stem rising vertically from crater
        const stemHalfW = (mobile ? 0.048 : 0.038) + smoothstep(craterPv, 0.18, pv) * (mobile ? 0.055 : 0.045);
        const inStem =
          pv < craterPv + 0.01 &&
          pv > 0.17 &&
          Math.abs(u - (peakU - (craterPv - pv) * 0.08)) < stemHalfW;

        // Mushroom umbrella cap above crater (slightly left of peakU)
        const capDx = (u - (peakU - 0.04)) / (mobile ? 0.22 : 0.165);
        const capDy = (pv - 0.16) / 0.115;
        const capDist = Math.hypot(capDx, capDy) + (nSky - 0.5) * 0.22;
        const inCap = capDist < 1.0;

        // Leftward wind-blown ash plume tail (Hembusan Awan Letusan -> Streaming & Evals)
        const tailTop = 0.11 + (1 - u / Math.max(0.1, peakU)) * 0.04;
        const tailBot = 0.25 + (1 - u / Math.max(0.1, peakU)) * 0.03;
        const inTail =
          u < peakU - 0.02 &&
          pv > tailTop + (nSky - 0.5) * 0.04 &&
          pv < tailBot + (nSky - 0.5) * 0.04;

        // Right flank rising smoke puff behind volcano right slope
        const flankDx = (u - (peakU + 0.11)) / (mobile ? 0.13 : 0.095);
        const flankDy = (pv - (craterPv - 0.01)) / 0.09;
        const inFlankPuff = Math.hypot(flankDx, flankDy) + (nSky - 0.5) * 0.24 < 0.85;

        // Left Tephra ashfall curtain drifting downward beneath the left plume
        const tephraRight = (mobile ? 0.24 : 0.23) * (1 - smoothstep(0.24, 0.62, pv) * 0.35);
        const inTephra = pv > 0.23 && u < tephraRight + (nSky - 0.5) * 0.05;

        if (inStem || inCap || inTail || inFlankPuff) {
          // Warm molten glow inside lower eruption throat just above crater
          const throatGlow = Math.exp(-Math.hypot((u - peakU) * 14, (pv - (craterPv - 0.03)) * 10) * 1.4);
          if (throatGlow > 0.35 + th * 0.35) {
            rgb = magmaOrange;
          } else if (throatGlow > 0.18 + th * 0.30) {
            rgb = lavaBright;
          } else {
            const pTone = clamp01(0.45 + (0.22 - pv) * 1.1 + (nSky - 0.5) * 0.55);
            if (pTone > 0.55 + th * 0.35) {
              rgb = plumeLight;
            } else if (pTone > 0.22 + th * 0.38) {
              rgb = plumeMid;
            } else {
              rgb = plumeDark;
            }
          }
        } else if (inTephra) {
          const streak = clamp01(0.50 + Math.sin(u * 48 + pv * 12) * 0.22 + (nSky - 0.5) * 0.3);
          rgb = streak > th ? tephraLight : tephraMid;
        } else {
          // Warm Sunset Amber-Gold Sky gradient (smooth close-luminance 8x8 Bayer bands)
          const skyT = clamp01(pv / Math.max(0.1, cutawayTopPv));
          if (skyT < 0.48) {
            const k = skyT / 0.48;
            rgb = k > th ? skyMid : skyTop;
          } else {
            const k = (skyT - 0.48) / 0.52;
            rgb = k > th ? skyLow : skyMid;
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
 * Renders bare editorial geological text with a double-pass vector stroke halo
 * (zero <rect> boxes, zero <filter>, zero <mask> — 100% Camo & GitHub Android safe).
 */
function annotText(x, y, text, {
  anchor = 'start',
  size = 9.5,
  weight = '700',
  fill = '#141210',
  halo = '#F8DF98',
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
 * Renders a crisp geological pointer line with an explicit solid triangular <polygon> arrowhead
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
    ? `<line x1="${num(x1)}" y1="${num(y1)}" x2="${num(bx)}" y2="${num(by)}" stroke="${halo}" stroke-width="${num(width + 2.0)}" stroke-opacity="0.72" stroke-linecap="round"/>`
    : '';
  const tipPts = `${num(x2)},${num(y2)} ${num(p1x)},${num(p1y)} ${num(p2x)},${num(p2y)}`;

  return (
    haloMarkup +
    `<line x1="${num(x1)}" y1="${num(y1)}" x2="${num(bx)}" y2="${num(by)}" stroke="${color}" stroke-width="${num(width)}"${dashAttr} stroke-linecap="round"/>` +
    `<polygon points="${tipPts}" fill="${color}"/>`
  );
}

/**
 * Renders a 2-line bare geological annotation (Bold Title + smaller parenthetical subtitle).
 */
function annotBlock(x, y, title, sub, {
  anchor = 'start',
  titleSize = 9.8,
  subSize = 7.8,
  fill = '#141210',
  subFill = '',
  halo = '#F8DF98',
  gap = 12
} = {}) {
  const sFill = subFill || fill;
  return (
    annotText(x, y, title, {
      anchor,
      size: titleSize,
      weight: '700',
      fill,
      halo,
      haloW: 3.2,
      tracking: '0.04em',
      family: FONT_MONO
    }) +
    annotText(x, y + gap, sub, {
      anchor,
      size: subSize,
      weight: '500',
      fill: sFill,
      halo,
      haloW: 2.6,
      tracking: '0.01em',
      family: FONT_SANS
    })
  );
}

/**
 * Renders the card-free, Badan Geologi–inspired Volcanic Anatomical Cross-Section AI Pipeline.
 *
 * @param {'dark' | 'light'} theme
 * @param {boolean} mobile
 * @returns {string} Standalone SVG markup
 */
export function renderAiPipeline(theme, mobile) {
  const ink = palette(theme);
  const { W, pad } = frame(mobile);
  const H = mobile ? 540 : 480;
  const r = {
    x: 2,
    y: 2,
    w: W - (theme === 'light' ? 7 : 4),
    h: H - (theme === 'light' ? 7 : 4)
  };
  const innerX = r.x + pad;
  const innerW = r.w - pad * 2;

  const bg = volcanicStrataBayerPlate(
    mobile ? 144 : 260,
    mobile ? 194 : 156,
    { mobile, seed: theme === 'light' ? 6.6 : 6.2 }
  );
  const pl = ditherPlate(ink, r, bg, { id: 'ai-pl', radius: 2 });

  // Poster region metrics matching volcanicStrataBayerPlate 1:1
  const postY = r.y + 62;
  const postH = r.h - 62 - 28;
  const peakU = mobile ? 0.54 : 0.56;
  const craterPv = mobile ? 0.41 : 0.43;

  const peakX = r.x + r.w * peakU;
  const craterY = postY + postH * craterPv;
  const magmaBotY = postY + postH * 0.96;

  // Top Swiss frame bar (#111520) keeping profile cohesion
  const topBar = [
    `<rect x="${num(r.x + 1)}" y="${num(r.y + 1)}" width="${num(r.w - 2)}" height="61" fill="#111520"/>`,
    `<line x1="${num(r.x + 1)}" y1="${num(postY)}" x2="${num(r.x + r.w - 1)}" y2="${num(postY)}" stroke="rgba(251,224,140,0.34)" stroke-width="0.9"/>`,
    `<text x="${num(innerX)}" y="${num(r.y + 21)}" font-family="${FONT_MONO}" font-size="${mobile ? 9.4 : 10.5}" letter-spacing="0.14em" fill="#F7F6F2">02B / AI PIPELINE</text>`,
    `<text x="${num(r.x + r.w - pad)}" y="${num(r.y + 21)}" text-anchor="end" font-family="${FONT_MONO}" font-size="${mobile ? 8.2 : 9.8}" letter-spacing="0.08em" fill="#FBE08C">${mobile ? 'VOLCANIC AI ANATOMY' : 'GEOLOGICAL AI ANATOMY · BAYER ATLAS'}</text>`,
    swissRuler(ink, innerX, r.y + 52, innerW, {
      progress: 0.40,
      readout: '02B / 06 · AI SYSTEMS PIPELINE',
      ticks: mobile ? 32 : 56
    })
  ].join('');

  const defs = [pl.defs];
  const anims = [];
  const labels = [];

  // 1. SMIL Animated Central Magma Conduit (bottom magma chamber -> summit crater)
  const conduitId = mobile ? 'ai-geo-cond-m' : 'ai-geo-cond-d';
  const conduitD = `M${num(peakX)},${num(magmaBotY)} L${num(peakX)},${num(craterY - 6)}`;
  defs.push(`<path id="${conduitId}" d="${conduitD}"/>`);
  anims.push(
    `<path d="${conduitD}" fill="none" stroke="#FFF0B8" stroke-width="${mobile ? 2.0 : 2.5}" stroke-opacity="0.88" stroke-dasharray="6 5"><animate attributeName="stroke-dashoffset" from="44" to="0" dur="1.8s" repeatCount="indefinite"/></path>`,
    `<circle r="3.2" fill="#FFFFFF"><animateMotion dur="2.5s" repeatCount="indefinite"><mpath href="#${conduitId}"/></animateMotion></circle>`,
    `<circle r="2.6" fill="#FFCF56"><animateMotion dur="2.5s" begin="0.85s" repeatCount="indefinite"><mpath href="#${conduitId}"/></animateMotion></circle>`,
    `<circle r="2.5" fill="#F25C19"><animateMotion dur="2.5s" begin="1.7s" repeatCount="indefinite"><mpath href="#${conduitId}"/></animateMotion></circle>`
  );

  // 2. SMIL Animated Summit Eruption Arcs (Volcanic Bombs / Verified Output particles bursting into plume)
  const eruptArcs = mobile
    ? [
        { dx: -72, dy: -56, col: '#FFF0B8', dur: '2.3s', begin: '0s'   },
        { dx: -32, dy: -74, col: '#FFCF56', dur: '2.0s', begin: '0.5s' },
        { dx: 8,   dy: -78, col: '#F25C19', dur: '2.1s', begin: '1.0s' },
        { dx: 46,  dy: -54, col: '#FFCF56', dur: '2.4s', begin: '1.4s' }
      ]
    : [
        { dx: -128, dy: -66, col: '#FFF0B8', dur: '2.4s', begin: '0s'   },
        { dx: -64,  dy: -84, col: '#FFCF56', dur: '2.1s', begin: '0.45s' },
        { dx: -8,   dy: -92, col: '#F25C19', dur: '1.95s', begin: '0.9s' },
        { dx: 52,   dy: -80, col: '#FFCF56', dur: '2.2s', begin: '1.35s' },
        { dx: 96,   dy: -54, col: '#FFF0B8', dur: '2.5s', begin: '0.7s' }
      ];

  for (let i = 0; i < eruptArcs.length; i++) {
    const ep = eruptArcs[i];
    const eid = `ai-geo-er-${mobile ? 'm' : 'd'}-${i}`;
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

  // 3. SMIL Animated Left Lava Flow Channel (Tool Actions) & Right Blocked Pyroclastic Vent
  const lavaId = mobile ? 'ai-geo-lava-m' : 'ai-geo-lava-d';
  const lavaD = mobile
    ? `M${num(peakX - 10)},${num(craterY + 6)} Q${num(peakX - 66)},${num(craterY + 34)} ${num(peakX - 134)},${num(craterY + 76)}`
    : `M${num(peakX - 16)},${num(craterY + 6)} Q${num(peakX - 115)},${num(craterY + 32)} ${num(peakX - 235)},${num(craterY + 66)}`;
  defs.push(`<path id="${lavaId}" d="${lavaD}"/>`);
  anims.push(
    `<path d="${lavaD}" fill="none" stroke="#FFCF56" stroke-width="1.4" stroke-opacity="0.86" stroke-dasharray="5 4"><animate attributeName="stroke-dashoffset" from="36" to="0" dur="2.2s" repeatCount="indefinite"/></path>`,
    `<circle r="2.4" fill="#FFF0B8"><animateMotion dur="2.6s" repeatCount="indefinite"><mpath href="#${lavaId}"/></animateMotion></circle>`
  );

  const flankId = mobile ? 'ai-geo-flank-m' : 'ai-geo-flank-d';
  const flankD = mobile
    ? `M${num(peakX + 12)},${num(craterY + 10)} Q${num(peakX + 58)},${num(craterY + 26)} ${num(peakX + 108)},${num(craterY + 64)}`
    : `M${num(peakX + 18)},${num(craterY + 10)} Q${num(peakX + 94)},${num(craterY + 24)} ${num(peakX + 168)},${num(craterY + 64)}`;
  defs.push(`<path id="${flankId}" d="${flankD}"/>`);
  anims.push(
    `<path d="${flankD}" fill="none" stroke="#FF3B5C" stroke-width="1.35" stroke-opacity="0.88" stroke-dasharray="4 3.5"><animate attributeName="stroke-dashoffset" from="30" to="0" dur="2.1s" repeatCount="indefinite"/></path>`,
    `<circle r="2.2" fill="#FF3B5C"><animateMotion dur="2.4s" repeatCount="indefinite"><mpath href="#${flankId}"/></animateMotion></circle>`
  );

  // 4. Subtle Drifting Token Stream Ash Particles moving leftward in the upper plume
  const driftId = mobile ? 'ai-geo-drift-m' : 'ai-geo-drift-d';
  const driftY = postY + postH * 0.17;
  const driftD = `M${num(peakX - (mobile ? 28 : 48))},${num(driftY)} Q${num(peakX * 0.5)},${num(driftY - 8)} ${num(r.x + 14)},${num(driftY + 6)}`;
  defs.push(`<path id="${driftId}" d="${driftD}"/>`);
  anims.push(
    `<circle r="1.9" fill="#FFF0B8" opacity="0.85"><animateMotion dur="3.4s" repeatCount="indefinite"><mpath href="#${driftId}"/></animateMotion></circle>`,
    `<circle r="1.7" fill="#FBE08C" opacity="0.78"><animateMotion dur="3.4s" begin="1.7s" repeatCount="indefinite"><mpath href="#${driftId}"/></animateMotion></circle>`
  );

  // 5. Top-Left Wind Direction Arrow Badge (<- TOKEN FLOW, homage to Badan Geologi "<- Arah Angin")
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
    `<polygon points="${windPts}" fill="#141210" stroke="#FBE08C" stroke-width="0.9"/>`,
    `<text x="${num(wx + tipW + (ww - tipW) / 2)}" y="${num(wy + wh / 2 + 3.1)}" text-anchor="middle" font-family="${FONT_MONO}" font-size="${mobile ? 7.2 : 8.1}" font-weight="700" letter-spacing="0.08em" fill="#FAF5EB">TOKEN FLOW</text>`
  );

  // 6. Card-Free Geological Layer & Anatomy Annotations
  const DARK_INK = '#141210';
  const DARK_SUB = '#2B241C';
  const SKY_HALO = '#F9E198';
  const TEPHRA_HALO = '#EDE6D6';
  const CHALK_INK = '#FAF5EB';
  const CHALK_SUB = '#E6DEC8';
  const DARK_HALO = '#181412';

  if (mobile) {
    // --- MOBILE 400x540 CARD-FREE ANATOMY ---
    // Top-right sky: ERUPTION -> VERIFIED OUTPUT
    labels.push(
      annotBlock(innerX + innerW, postY + 22, 'ERUPTION · OUTPUT', '(Grounded · Citations)', {
        anchor: 'end', titleSize: 8.6, subSize: 7.0, fill: DARK_INK, subFill: DARK_SUB, halo: SKY_HALO, gap: 10
      }),
      pointerArrow(innerX + innerW - 72, postY + 36, peakX + 18, postY + 72, { color: DARK_INK, halo: SKY_HALO, width: 1.25 })
    );

    // Left plume: STREAM & EVALS (centered cleanly inside the grey drift plume)
    labels.push(
      annotBlock(innerX, postY + 78, 'STREAM & EVALS', '(Token Drift · Traces)', {
        anchor: 'start', titleSize: 8.2, subSize: 6.8, fill: CHALK_INK, subFill: CHALK_SUB, halo: '#3E444F', gap: 10
      })
    );

    // Left tephra curtain small downward rain arrows (cleanly inside pale tephra)
    labels.push(
      annotText(innerX + 2, postY + 128, 'TEPHRA', {
        anchor: 'start', size: 7.4, weight: '700', fill: DARK_INK, halo: TEPHRA_HALO, haloW: 2.4, family: FONT_MONO
      }),
      pointerArrow(innerX + 12, postY + 134, innerX + 12, postY + 154, { color: DARK_INK, width: 1.0, headLen: 4.5, headHalfW: 2.2 }),
      pointerArrow(innerX + 24, postY + 134, innerX + 24, postY + 154, { color: DARK_INK, width: 1.0, headLen: 4.5, headHalfW: 2.2 })
    );

    // Mid-right sky: CRATER GUARDRAILS
    labels.push(
      annotBlock(innerX + innerW, postY + 104, 'CRATER · GUARDRAILS', '(Policy · PII Gate)', {
        anchor: 'end', titleSize: 8.4, subSize: 6.9, fill: DARK_INK, subFill: DARK_SUB, halo: SKY_HALO, gap: 10
      }),
      pointerArrow(innerX + innerW - 74, postY + 118, peakX + 12, craterY - 2, { color: DARK_INK, halo: SKY_HALO, width: 1.25 })
    );

    // Mid-left sky: LAVA FLOW TOOL ACTIONS
    labels.push(
      annotBlock(innerX, postY + 168, 'TOOL ACTIONS', '(Lava · SQL · API)', {
        anchor: 'start', titleSize: 8.3, subSize: 6.9, fill: DARK_INK, subFill: DARK_SUB, halo: SKY_HALO, gap: 10
      }),
      pointerArrow(innerX + 86, postY + 182, peakX - 64, craterY + 34, { color: DARK_INK, halo: SKY_HALO, width: 1.25 })
    );

    // Lower-right sky: FLANK VENT BLOCKED
    labels.push(
      annotBlock(innerX + innerW, postY + 166, 'FLANK · BLOCKED', '(Hallucination · PII)', {
        anchor: 'end', titleSize: 8.2, subSize: 6.8, fill: DARK_INK, subFill: DARK_SUB, halo: SKY_HALO, gap: 10
      }),
      pointerArrow(innerX + innerW - 58, postY + 182, peakX + 62, craterY + 32, { color: '#9E1B2B', halo: SKY_HALO, width: 1.25 })
    );

    // Left Geological Cutaway Strata (directly on bands, NO boxes!)
    labels.push(
      annotBlock(innerX + 2, postY + 290, 'L3 · RAG RETRIEVAL', '(Top-K · Hybrid Rerank)', {
        anchor: 'start', titleSize: 8.2, subSize: 6.8, fill: CHALK_INK, subFill: CHALK_SUB, halo: DARK_HALO, gap: 10
      }),
      annotBlock(innerX + 2, postY + 336, 'L2 · EMBEDDING', '(Dense Vectors · Index)', {
        anchor: 'start', titleSize: 8.2, subSize: 6.8, fill: CHALK_INK, subFill: CHALK_SUB, halo: DARK_HALO, gap: 10
      }),
      annotBlock(innerX + 2, postY + 382, 'L1 · DATA INGESTION', '(Docs · PDF · Chunk)', {
        anchor: 'start', titleSize: 8.2, subSize: 6.8, fill: CHALK_INK, subFill: CHALK_SUB, halo: DARK_HALO, gap: 10
      })
    );

    // Right Cutaway: CONDUIT (SYS PROMPT & LLM) + MAGMA (FINE-TUNING)
    labels.push(
      annotBlock(peakX + 34, postY + 318, 'SYS PROMPT & LLM', '(Magma Conduit)', {
        anchor: 'start', titleSize: 8.2, subSize: 6.8, fill: CHALK_INK, subFill: CHALK_SUB, halo: DARK_HALO, gap: 10
      }),
      pointerArrow(peakX + 30, postY + 316, peakX + 9, postY + 310, { color: '#FFF0B8', halo: DARK_HALO, width: 1.25 }),
      annotBlock(peakX + 42, postY + 404, 'FINE-TUNING', '(LoRA · SFT · GGUF)', {
        anchor: 'start', titleSize: 8.4, subSize: 6.9, fill: '#FFCF56', subFill: CHALK_INK, halo: DARK_HALO, gap: 10
      }),
      pointerArrow(peakX + 38, postY + 406, peakX + 18, postY + 412, { color: '#FFCF56', halo: DARK_HALO, width: 1.25 })
    );
  } else {
    // --- DESKTOP 800x480 CARD-FREE ANATOMY ---
    // Top-right open sky: ERUPTION -> VERIFIED OUTPUT
    labels.push(
      annotBlock(innerX + innerW, postY + 24, 'ERUPTION · VERIFIED OUTPUT', '(Grounded Answer · Citations)', {
        anchor: 'end', titleSize: 9.8, subSize: 7.9, fill: DARK_INK, subFill: DARK_SUB, halo: SKY_HALO, gap: 12
      }),
      pointerArrow(innerX + innerW - 156, postY + 30, peakX + 28, postY + 62, { color: DARK_INK, halo: SKY_HALO, width: 1.35 })
    );

    // Left wind-blown plume: STREAMING & EVALS (centered cleanly inside the grey plume)
    labels.push(
      annotBlock(innerX + 148, postY + 66, 'STREAMING & EVALS', '(Live Token Drift · Feedback Loop)', {
        anchor: 'middle', titleSize: 9.2, subSize: 7.6, fill: CHALK_INK, subFill: CHALK_SUB, halo: '#3E444F', gap: 11
      })
    );

    // Far-left tephra ashfall curtain + 2 vertical rain arrows (cleanly inside pale tephra)
    labels.push(
      annotBlock(innerX + 4, postY + 122, 'TEPHRA', '(Eval Traces)', {
        anchor: 'start', titleSize: 9.0, subSize: 7.5, fill: DARK_INK, subFill: DARK_SUB, halo: TEPHRA_HALO, gap: 11
      }),
      pointerArrow(innerX + 22, postY + 142, innerX + 22, postY + 170, { color: DARK_INK, width: 1.1, headLen: 5.0, headHalfW: 2.3 }),
      pointerArrow(innerX + 38, postY + 142, innerX + 38, postY + 170, { color: DARK_INK, width: 1.1, headLen: 5.0, headHalfW: 2.3 })
    );

    // Mid-left open sky: LAVA FLOW -> TOOL ACTIONS
    labels.push(
      annotBlock(innerX + 260, postY + 146, 'LAVA FLOW · TOOL ACTIONS', '(SQL · API · Function Calls)', {
        anchor: 'end', titleSize: 9.4, subSize: 7.7, fill: DARK_INK, subFill: DARK_SUB, halo: SKY_HALO, gap: 11
      }),
      pointerArrow(innerX + 266, postY + 150, peakX - 116, craterY + 34, { color: DARK_INK, halo: SKY_HALO, width: 1.35 })
    );

    // Mid-right open sky: CRATER -> GUARDRAILS
    labels.push(
      annotBlock(innerX + innerW, postY + 96, 'CRATER · GUARDRAILS', '(Policy · PII · Grounded Gate)', {
        anchor: 'end', titleSize: 9.5, subSize: 7.7, fill: DARK_INK, subFill: DARK_SUB, halo: SKY_HALO, gap: 11
      }),
      pointerArrow(innerX + innerW - 154, postY + 104, peakX + 18, craterY - 2, { color: DARK_INK, halo: SKY_HALO, width: 1.35 })
    );

    // Lower-right sky above flank: FLANK VENT -> BLOCKED
    labels.push(
      annotBlock(innerX + innerW, postY + 166, 'FLANK VENT · BLOCKED', '(Hallucination · PII Deflected)', {
        anchor: 'end', titleSize: 9.4, subSize: 7.7, fill: '#7A101E', subFill: '#54121B', halo: SKY_HALO, gap: 11
      }),
      pointerArrow(innerX + innerW - 134, postY + 178, peakX + 102, craterY + 34, { color: '#8F1626', halo: SKY_HALO, width: 1.35 })
    );

    // Left Geological Cutaway Strata Bands (bare typography directly on strata, ZERO cards!)
    labels.push(
      annotBlock(innerX + 8, postY + 258, 'L3 · RAG RETRIEVAL', '(Top-K Vector Search · Hybrid Rerank)', {
        anchor: 'start', titleSize: 9.2, subSize: 7.6, fill: CHALK_INK, subFill: CHALK_SUB, halo: DARK_HALO, gap: 11
      }),
      annotBlock(innerX + 8, postY + 298, 'L2 · EMBEDDING', '(Dense Vectors · Chunk Index)', {
        anchor: 'start', titleSize: 9.2, subSize: 7.6, fill: CHALK_INK, subFill: CHALK_SUB, halo: DARK_HALO, gap: 11
      }),
      annotBlock(innerX + 8, postY + 338, 'L1 · DATA INGESTION', '(Docs · PDF · Clean · Metadata)', {
        anchor: 'start', titleSize: 9.2, subSize: 7.6, fill: CHALK_INK, subFill: CHALK_SUB, halo: DARK_HALO, gap: 11
      })
    );

    // Right Geological Cutaway: CONDUIT (SYS PROMPT & LLM) + MAGMA CHAMBER (FINE-TUNING)
    labels.push(
      annotBlock(peakX + 84, postY + 278, 'CONDUIT · SYS PROMPT & LLM', '(Role Steering · Context · Core)', {
        anchor: 'start', titleSize: 9.4, subSize: 7.7, fill: CHALK_INK, subFill: CHALK_SUB, halo: DARK_HALO, gap: 11
      }),
      pointerArrow(peakX + 78, postY + 278, peakX + 14, postY + 266, { color: '#FFF0B8', halo: DARK_HALO, width: 1.35 }),
      annotBlock(peakX + 84, postY + 348, 'MAGMA · FINE-TUNING', '(Curated Data · LoRA · SFT · GGUF)', {
        anchor: 'start', titleSize: 9.5, subSize: 7.8, fill: '#FFCF56', subFill: CHALK_INK, halo: DARK_HALO, gap: 11
      }),
      pointerArrow(peakX + 78, postY + 350, peakX + 34, postY + 356, { color: '#FFCF56', halo: DARK_HALO, width: 1.35 })
    );
  }

  // 7. Bottom Obsidian Legend Bar (#111520)
  const botY = r.y + r.h - 28;
  const footTextY = r.y + r.h - 11;
  const bottomStrip = [
    `<rect x="${num(r.x + 1)}" y="${num(botY)}" width="${num(r.w - 2)}" height="27" fill="#111520"/>`,
    `<line x1="${num(r.x + 1)}" y1="${num(botY)}" x2="${num(r.x + r.w - 1)}" y2="${num(botY)}" stroke="rgba(251,224,140,0.28)" stroke-width="0.8"/>`,
    `<circle cx="${num(innerX + 4)}" cy="${num(footTextY - 3)}" r="3" fill="#F25C19"/>`,
    `<text x="${num(innerX + 13)}" y="${num(footTextY)}" font-family="${FONT_MONO}" font-size="${mobile ? 7.1 : 8.3}" letter-spacing="0.06em" fill="#FBE08C">${mobile ? 'L1–L3 STRATA → CONDUIT → CRATER → ERUPTION' : 'L1–L3 DATA/RAG STRATA + MAGMA FINE-TUNING → LLM CONDUIT → GUARDRAILS CRATER → ERUPTION'}</text>`,
    `<text x="${num(innerX + innerW)}" y="${num(footTextY)}" text-anchor="end" font-family="${FONT_MONO}" font-size="${mobile ? 7.1 : 8.3}" letter-spacing="0.06em" fill="#DACEB8">${mobile ? '8×8 BAYER' : '8×8 BAYER ATLAS'}</text>`
  ].join('');

  return svgDoc({
    w: W,
    h: H,
    label: 'Geological Volcanic AI Pipeline Anatomy: Data Ingestion, Embedding, RAG Retrieval Strata, Fine-Tuning Magma Chamber, System Prompt & LLM Conduit, Guardrails Crater, Tool Actions Lava Flow, and Verified Eruption Output',
    fonts: ['geist', 'mono'],
    defs: defs.join(''),
    extraCss: `text{font-family:${FONT_SANS};}`,
    body: pl.markup + topBar + anims.join('') + labels.join('') + bottomStrip
  });
}
