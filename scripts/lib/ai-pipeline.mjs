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

function smin(a, b, k) {
  const h = clamp01(0.5 + (0.5 * (b - a)) / k);
  return b * (1 - h) + a * h - k * h * (1 - h);
}

function hash2(px, py) {
  const d = px * 127.1 + py * 311.7;
  const s = Math.sin(d) * 43758.5453123;
  return s - Math.floor(s);
}

/**
 * Generates a fine-grain 8x8 Bayer ordered-dithered Volcanic Risograph Atlas plate:
 * - 5-stop warm Terracotta-Apricot Dawn -> Parchment Cream sky (#B85D32 -> #F8E5CC)
 * - Sculpted 7-lobe organic cumulonimbus eruption anvil plume (deep volcanic slate-blue + sunlit rim)
 * - Wind-slanted warm parchment tephra ashfall curtain
 * - Clean concave Mount Merapi/Fuji stratovolcano cone (sunlit ash-ivory left, basalt taupe right,
 *   zero boxy blocks), meandering molten left lava flow, billowing smoky wine-slate right pyroclastic surge
 * - 4 deep mineral geological cutaway strata (Prussian Indigo, Verdigris Teal, Burnt Sienna, Peat Umber)
 *   over Obsidian Basalt with organic magma chamber & subtle molten feeder sills
 */
export function volcanicStrataBayerPlate(width, height, { mobile = false, seed = 6.2 } = {}) {
  const rgba = new Uint8Array(width * height * 4);

  const frameObsidian = [17, 21, 32];    // #111520

  // 5-stop refined Terracotta-Apricot Dawn -> Parchment Cream sky
  const skyStops = [
    [184, 93, 50],   // #B85D32
    [212, 130, 78],  // #D4824E
    [230, 169, 113], // #E6A971
    [242, 204, 160], // #F2CCA0
    [248, 229, 204]  // #F8E5CC
  ];

  const tephraLight   = [239, 231, 216]; // #EFE7D8
  const tephraMid     = [221, 212, 194]; // #DDD4C2

  // 3D Normal-Shaded Volcanic Cumulonimbus Plume palette (soft charcoal-slate -> sunlit silver crests)
  const plumeDeep     = [46, 55, 73];    // #2E3749
  const plumeDark     = [74, 86, 107];   // #4A566B
  const plumeMid      = [107, 121, 144]; // #6B7990
  const plumeLight    = [167, 180, 198]; // #A7B4C6
  const plumeRim      = [210, 218, 228]; // #D2DAE4
  const plumeWarmGlow = [196, 106, 74];  // #C46A4A (warm ember/sunset under-bounce)

  // Sculpted Stratovolcano Cone (Ash-Ivory left, Basalt Taupe right)
  const coneSunHi     = [237, 229, 214]; // #EDE5D6
  const coneSunMid    = [214, 203, 183]; // #D6CBB7
  const coneShadeHi   = [184, 173, 155]; // #B8AD9B
  const coneShadeLo   = [150, 140, 125]; // #968C7D

  // Molten Lava Rivulet (15 TOOL CALLS)
  const lavaRed       = [200, 45, 36];   // #C82D24
  const lavaBright    = [242, 116, 53];  // #F27435
  const lavaCore      = [255, 224, 148]; // #FFE094

  // Sculpted Rolling Right Pyroclastic Surge Cloud (FLANK VENT · BLOCKED)
  const pyroCore      = [82, 43, 53];    // #522B35
  const pyroCrimson   = [150, 56, 70];   // #963846
  const pyroMid       = [114, 74, 85];   // #724A55
  const pyroLight     = [163, 136, 139]; // #A3888B
  const pyroCrest     = [203, 185, 180]; // #CBB9B4

  // 4 Deep Mineral Print Strata
  const indigoA       = [30, 50, 82];    // #1E3252 (L4: Auto-Context & Trim)
  const indigoB       = [43, 70, 112];   // #2B4670
  const tealA         = [26, 75, 92];    // #1A4B5C (L3: Hybrid RAG & Memory)
  const tealB         = [38, 101, 122];  // #26657A
  const siennaA       = [140, 63, 35];   // #8C3F23 (L2: Vector DB pgvector)
  const siennaB       = [168, 81, 48];   // #A85130
  const umberA        = [71, 62, 44];    // #473E2C (L1: Data & Embedding)
  const umberB        = [94, 82, 59];    // #5E523B
  const basaltA       = [24, 26, 32];    // #181A20 (Obsidian Basalt Mantle)
  const basaltB       = [37, 40, 48];    // #252830
  const seamPale      = [224, 214, 196]; // #E0D6C4

  // Magma Chamber & Conduit
  const magmaWall     = [45, 24, 18];    // #2D1812
  const magmaRed      = [220, 77, 33];   // #DC4D21
  const magmaOrange   = [245, 155, 56];  // #F59B38
  const magmaGold     = [255, 217, 114]; // #FFD972
  const magmaCore     = [255, 245, 204]; // #FFF5CC

  const totalH = mobile ? 604 : 544;
  const topBarV = 62 / totalH;
  const botBarV = (totalH - 28) / totalH;

  const peakU = mobile ? 0.55 : 0.56;
  const craterPv = mobile ? 0.41 : 0.42;
  const cutawayTopPv = mobile ? 0.59 : 0.60;
  const cornerU = mobile ? 0.43 : 0.41;
  const halfCrater = mobile ? 0.028 : 0.021;

  // 10 clustered billowing cauliflower puffs for the main Plinian umbrella + leftward anvil plume
  const cloudPuffs = mobile
    ? [
        // Cauliflower crown domes above crater
        { cx: peakU - 0.01, cy: 0.135, rx: 0.125, ry: 0.068 },
        { cx: peakU - 0.12, cy: 0.155, rx: 0.115, ry: 0.064 },
        { cx: peakU + 0.09, cy: 0.175, rx: 0.095, ry: 0.056 },
        { cx: peakU - 0.03, cy: 0.215, rx: 0.115, ry: 0.058 },
        { cx: peakU + 0.05, cy: 0.232, rx: 0.085, ry: 0.048 },
        // Wind-swept tapering leftward anvil puffs
        { cx: peakU - 0.23, cy: 0.192, rx: 0.120, ry: 0.056 },
        { cx: peakU - 0.34, cy: 0.215, rx: 0.120, ry: 0.050 },
        { cx: peakU - 0.45, cy: 0.226, rx: 0.115, ry: 0.044 },
        { cx: peakU - 0.55, cy: 0.234, rx: 0.105, ry: 0.036 },
        { cx: peakU - 0.16, cy: 0.238, rx: 0.105, ry: 0.046 }
      ]
    : [
        // Cauliflower crown domes above crater
        { cx: peakU - 0.01, cy: 0.132, rx: 0.095, ry: 0.068 },
        { cx: peakU - 0.10, cy: 0.152, rx: 0.090, ry: 0.064 },
        { cx: peakU + 0.075, cy: 0.172, rx: 0.075, ry: 0.055 },
        { cx: peakU - 0.025, cy: 0.212, rx: 0.092, ry: 0.056 },
        { cx: peakU + 0.045, cy: 0.228, rx: 0.070, ry: 0.046 },
        // Wind-swept tapering leftward anvil puffs
        { cx: peakU - 0.21, cy: 0.188, rx: 0.098, ry: 0.056 },
        { cx: peakU - 0.32, cy: 0.210, rx: 0.105, ry: 0.048 },
        { cx: peakU - 0.43, cy: 0.224, rx: 0.105, ry: 0.042 },
        { cx: peakU - 0.54, cy: 0.232, rx: 0.098, ry: 0.035 },
        { cx: peakU - 0.14, cy: 0.236, rx: 0.092, ry: 0.045 }
      ];

  // 4 sculpted rolling pyroclastic surge puffs hugging the right volcano slope
  const flankPuffs = mobile
    ? [
        { cx: peakU + 0.065, cy: craterPv + 0.008, rx: 0.052, ry: 0.034 },
        { cx: peakU + 0.115, cy: craterPv + 0.046, rx: 0.056, ry: 0.036 },
        { cx: peakU + 0.168, cy: craterPv + 0.088, rx: 0.058, ry: 0.036 },
        { cx: peakU + 0.218, cy: craterPv + 0.126, rx: 0.052, ry: 0.030 }
      ]
    : [
        { cx: peakU + 0.055, cy: craterPv + 0.006, rx: 0.042, ry: 0.032 },
        { cx: peakU + 0.102, cy: craterPv + 0.042, rx: 0.046, ry: 0.034 },
        { cx: peakU + 0.152, cy: craterPv + 0.082, rx: 0.048, ry: 0.034 },
        { cx: peakU + 0.198, cy: craterPv + 0.118, rx: 0.044, ry: 0.028 }
      ];

  // Continuous smooth-min SDF for the main Plinian eruption column & cauliflower anvil
  function evalCloudSDF(cu, cpv) {
    // Expanding Plinian rising column stem starting narrow inside crater mouth (fixes notch!)
    let d = 9.0;
    if (cpv <= craterPv + 0.002 && cpv >= 0.17) {
      const riseT = smoothstep(craterPv, 0.19, cpv);
      const stemW = halfCrater * 0.85 + riseT * (mobile ? 0.052 : 0.042);
      const stemX = peakU - (craterPv - cpv) * 0.055;
      const dStem = Math.abs(cu - stemX) / Math.max(0.01, stemW) - 1.0;
      const dCapBot = (cpv - (craterPv - 0.004)) / 0.022;
      d = Math.max(dStem, dCapBot);
    }
    for (let i = 0; i < cloudPuffs.length; i++) {
      const P = cloudPuffs[i];
      const dP = Math.hypot((cu - P.cx) / P.rx, (cpv - P.cy) / P.ry) - 1.0;
      d = smin(d, dP, 0.24);
    }
    // 2-octave FBM billowing edge turbulence
    const turb = (fbm(cu * 9.0 + seed, cpv * 9.0) - 0.5) * 0.26 + (fbm(cu * 19.0 + seed, cpv * 19.0) - 0.5) * 0.12;
    return d + turb;
  }

  // Continuous smooth-min SDF for the rolling right pyroclastic flank surge cloud
  function evalFlankSDF(cu, cpv) {
    let d = 9.0;
    for (let i = 0; i < flankPuffs.length; i++) {
      const P = flankPuffs[i];
      const dP = Math.hypot((cu - P.cx) / P.rx, (cpv - P.cy) / P.ry) - 1.0;
      d = smin(d, dP, 0.26);
    }
    const turb = (fbm(cu * 14.0 + seed, cpv * 14.0) - 0.5) * 0.24;
    return d + turb;
  }

  for (let y = 0; y < height; y++) {
    const v = (y + 0.5) / height;
    const by = (y & 7) << 3;
    const row = y * width;

    for (let x = 0; x < width; x++) {
      const u = (x + 0.5) / width;
      const b = BAYER_8[by + (x & 7)];
      const jitter = hash2(x, y) * 0.055 - 0.0275;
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

      // 3D cutaway surface line: flat left of cornerU, gently dipping right
      const dip = u > cornerU ? (u - cornerU) * 0.12 : 0;
      const blockTopPv = cutawayTopPv + dip;

      // Graceful concave stratovolcano silhouette
      const slopeD = Math.max(0, adu - halfCrater);
      const coneSlopePv = craterPv + Math.pow(slopeD * (mobile ? 1.82 : 1.52), 0.86) * 0.44;
      const craterDip = adu < halfCrater ? (1 - (adu / halfCrater) ** 2) * 0.010 : 0;
      const surfacePv = Math.min(blockTopPv, coneSlopePv + craterDip);

      let rgb;

      // 1. Central magma conduit + organic dome magma chamber + 2 delicate lateral feeder sills
      const conduitWiggle = Math.sin(pv * 24 + seed) * 0.0028;
      const conduitCenterU = peakU + conduitWiggle;
      const distConduit = Math.abs(u - conduitCenterU);

      // Organic wide magma chamber dome at bottom
      const chamberNorm = smoothstep(0.84, 0.99, pv);
      const chamberHalfW =
        (mobile ? 0.016 : 0.012) +
        smoothstep(craterPv, 0.84, pv) * 0.007 +
        Math.pow(chamberNorm, 1.35) * (mobile ? 0.105 : 0.088);

      // 2 delicate lateral magma sills feeding from L2/L3 strata into the conduit
      const sill1Pv = cutawayTopPv + (1 - cutawayTopPv) * 0.34;
      const sill2Pv = cutawayTopPv + (1 - cutawayTopPv) * 0.56;
      const inLeftSill1 =
        u < conduitCenterU &&
        u > conduitCenterU - (mobile ? 0.085 : 0.075) &&
        Math.abs(pv - (sill1Pv + (conduitCenterU - u) * 0.14)) < 0.0045;
      const inLeftSill2 =
        u < conduitCenterU &&
        u > conduitCenterU - (mobile ? 0.11 : 0.095) &&
        Math.abs(pv - (sill2Pv - (conduitCenterU - u) * 0.10)) < 0.0045;

      const inMagmaCore =
        (pv >= craterPv - 0.008 && distConduit < chamberHalfW) || inLeftSill1 || inLeftSill2;
      const wallPad = 1.15 / width;
      const inMagmaWall =
        pv >= craterPv &&
        distConduit < chamberHalfW + wallPad &&
        pv >= surfacePv - 0.008;

      if (inMagmaCore) {
        if (inLeftSill1 || inLeftSill2) {
          const sillFade = clamp01(1 - (conduitCenterU - u) / 0.10);
          rgb = sillFade > th ? magmaGold : magmaRed;
        } else {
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
        }
      } else if (inMagmaWall) {
        rgb = magmaWall;
      } else if (pv >= blockTopPv) {
        // 2. Inside 4-Layer 3D Geological Cutaway Strata Block
        const depthPv = (pv - blockTopPv) / Math.max(0.05, 1 - blockTopPv);
        const foldWave = Math.sin(u * 12 + 0.6) * 0.011 + Math.cos(u * 5.5) * 0.006;
        const dStrat = clamp01(depthPv + foldWave);

        const isTopRim = (pv - blockTopPv) < 0.0055;
        const seam1 = Math.abs(dStrat - 0.22) < 0.0085;
        const seam2 = Math.abs(dStrat - 0.44) < 0.0085;
        const seam3 = Math.abs(dStrat - 0.66) < 0.0085;
        const seam4 = Math.abs(dStrat - 0.86) < 0.0085;

        const grain = clamp01(0.44 + fbm(u * 12 + seed, pv * 16) * 0.32 - 0.15);

        if (isTopRim || seam1 || seam2 || seam3 || seam4) {
          rgb = seamPale;
        } else if (dStrat < 0.22) {
          // L4: AUTO-CONTEXT & TRIM — Deep Prussian Indigo
          rgb = grain > th ? indigoB : indigoA;
        } else if (dStrat < 0.44) {
          // L3: HYBRID RAG & MEMORY — Deep Verdigris Teal
          rgb = grain > th ? tealB : tealA;
        } else if (dStrat < 0.66) {
          // L2: VECTOR DB (pgvector) — Burnt Sienna Clay
          rgb = grain > th ? siennaB : siennaA;
        } else if (dStrat < 0.86) {
          // L1: DATA & EMBEDDING — Warm Peat Umber
          rgb = grain > th ? umberB : umberA;
        } else {
          // Deep Obsidian Basalt Mantle with subtle thermal glow around magma chamber
          const chamberHalo = Math.exp(-Math.hypot((u - peakU) * 7.5, (pv - 0.94) * 9.5) * 1.6);
          if (chamberHalo > 0.26 + th * 0.42) {
            rgb = magmaWall;
          } else {
            rgb = grain > th ? basaltB : basaltA;
          }
        }

        // Subtle 1px 3D corner bevel + gentle right-face isometric shade (strictly inside block)
        const cornerDist = Math.abs(u - cornerU);
        const isBevel = cornerDist < (1.05 / width);
        const shade = isBevel ? 0.72 : (u > cornerU && !isTopRim ? 0.86 : 1.0);
        if (shade < 1.0) {
          rgb = [
            Math.round(rgb[0] * shade),
            Math.round(rgb[1] * shade),
            Math.round(rgb[2] * shade)
          ];
        }
      } else if (pv >= surfacePv) {
        // 3. Sculpted Concave Volcano Cone Slopes (Zero blocky green rectangles!)
        const slopeFrac = clamp01((pv - craterPv) / Math.max(0.05, blockTopPv - craterPv));
        const nSlope = fbm(u * 15 + seed, pv * 17);

        // Organic meandering left molten lava flow + lower fork (15 TOOL CALLS)
        const leftDist = Math.max(0, peakU - u - 0.016);
        const meander = Math.sin(leftDist * 36) * 0.004;
        const lavaMainPv = craterPv + 0.014 + Math.pow(leftDist * (mobile ? 1.80 : 1.50), 0.88) * 0.45 + meander;
        const lavaW = 0.009 + slopeFrac * 0.007;
        const onLavaMain =
          u < peakU - 0.018 &&
          u > (mobile ? 0.16 : 0.24) &&
          Math.abs(pv - lavaMainPv) < lavaW;

        const lavaForkPv = lavaMainPv + Math.max(0, leftDist - 0.11) * 0.26;
        const onLavaFork =
          leftDist > 0.11 &&
          u > (mobile ? 0.22 : 0.29) &&
          Math.abs(pv - lavaForkPv) < 0.0055;

        // Organic billowing right pyroclastic surge (overlapping rolling cloud puffs along right flank)
        const rightDist = Math.max(0, u - peakU - 0.018);
        const pyroPathPv = craterPv + 0.018 + Math.pow(rightDist * (mobile ? 1.82 : 1.52), 0.90) * 0.50;
        const pyroPuff = Math.sin(rightDist * 42 + nSlope * 4.0) * 0.008;
        const pyroHalfW = (0.016 + slopeFrac * 0.022) * (1 - smoothstep(0.18, 0.26, rightDist) * 0.55);
        const onRightPyro =
          u > peakU + 0.020 &&
          u < (mobile ? 0.85 : 0.78) &&
          Math.abs(pv - (pyroPathPv + pyroPuff)) < pyroHalfW;

        if (onLavaMain || onLavaFork) {
          const distCenter = onLavaMain ? Math.abs(pv - lavaMainPv) : Math.abs(pv - lavaForkPv);
          const lavaHeat = clamp01(0.68 + nSlope * 0.26 - distCenter * 28);
          if (lavaHeat > 0.72 + th * 0.25) {
            rgb = lavaCore;
          } else if (lavaHeat > 0.34 + th * 0.30) {
            rgb = lavaBright;
          } else {
            rgb = lavaRed;
          }
        } else if (onRightPyro) {
          const pEdge = Math.abs(pv - (pyroPathPv + pyroPuff)) / Math.max(0.01, pyroHalfW);
          if (pEdge > 0.72) {
            rgb = pyroLight;
          } else {
            rgb = nSlope > th ? pyroCrimson : pyroCore;
          }
        } else {
          // Sunlit ash-ivory left flank vs cool basalt-taupe shaded right flank + subtle gullies
          const gully = Math.sin(du * 78 + nSlope * 3.8) * 0.16;
          if (du < 0) {
            const lit = clamp01(0.58 + (nSlope - 0.5) * 0.42 + gully);
            rgb = lit > th ? coneSunHi : coneSunMid;
          } else {
            const shd = clamp01(0.46 + (nSlope - 0.5) * 0.42 + gully);
            rgb = shd > th ? coneShadeHi : coneShadeLo;
          }
        }
      } else {
        // 4. Upper Dawn Sky + 3D Normal-Shaded Cauliflower Plinian Cloud + Rolling Flank Surge + Tephra
        const nSky = fbm(u * 5.8 + seed, pv * 5.8);

        const dCloud = evalCloudSDF(u, pv);
        const dFlank = pv > craterPv - 0.05 && u > peakU + 0.01 ? evalFlankSDF(u, pv) : 9.0;

        // Wind-slanted warm parchment tephra ashfall curtain beneath left anvil
        const slant = (pv - 0.26) * 0.18;
        const tephraRight = (mobile ? 0.23 : 0.21) - slant;
        const inTephra = pv > 0.25 && u < tephraRight + (nSky - 0.5) * 0.04;

        if (dCloud < 0.0) {
          // Warm molten throat glow illuminating lower eruption column & cloud base
          const throatGlow = Math.exp(-Math.hypot((u - peakU) * 14, (pv - (craterPv - 0.03)) * 10) * 1.45);
          const baseBounce = Math.exp(-Math.hypot((u - peakU) * 6.5, (pv - (craterPv - 0.12)) * 9.0) * 1.8);

          if (throatGlow > 0.44 + th * 0.28) {
            rgb = magmaOrange;
          } else if (throatGlow > 0.22 + th * 0.28) {
            rgb = magmaRed;
          } else {
            // Directional 3D cloud lighting via SDF gradient (top-left sunlit crests, volumetric shaded bellies)
            const dLit = evalCloudSDF(u + 0.012, pv + 0.018);
            const gradLight = clamp01(0.50 + (dCloud - dLit) * 3.8);
            const altitudeLift = clamp01((0.26 - pv) * 2.2);
            const edgeRim = smoothstep(-0.22, -0.02, dCloud) * clamp01((0.22 - pv) * 4.5);
            const pTone = clamp01(gradLight * 0.58 + altitudeLift * 0.34 + edgeRim * 0.26);

            if (baseBounce > 0.42 + th * 0.32 && pv > 0.21) {
              rgb = plumeWarmGlow;
            } else if (pTone > 0.76 + th * 0.18) {
              rgb = plumeRim;
            } else if (pTone > 0.54 + th * 0.26) {
              rgb = plumeLight;
            } else if (pTone > 0.34 + th * 0.30) {
              rgb = plumeMid;
            } else if (pTone > 0.16 + th * 0.30) {
              rgb = plumeDark;
            } else {
              rgb = plumeDeep;
            }
          }
        } else if (dFlank < 0.0) {
          // 3D normal-shaded rolling pyroclastic flank cloud hugging the right slope
          const dFLit = evalFlankSDF(u + 0.010, pv + 0.014);
          const fLight = clamp01(0.48 + (dFlank - dFLit) * 3.6);
          if (fLight > 0.72 + th * 0.22) {
            rgb = pyroCrest;
          } else if (fLight > 0.48 + th * 0.26) {
            rgb = pyroLight;
          } else if (fLight > 0.26 + th * 0.28) {
            rgb = pyroMid;
          } else if (fLight > 0.12 + th * 0.26) {
            rgb = pyroCrimson;
          } else {
            rgb = pyroCore;
          }
        } else if (inTephra) {
          // Subtle wind-slanted rain streaks
          const diag = (u + pv * 0.24) * 58;
          const streak = clamp01(0.52 + Math.sin(diag) * 0.18 + (nSky - 0.5) * 0.26);
          rgb = streak > th ? tephraLight : tephraMid;
        } else {
          // 5-stop warm Terracotta-Apricot Dawn -> Parchment Cream sky
          const skyT = clamp01(pv / Math.max(0.1, cutawayTopPv) + (nSky - 0.5) * 0.04);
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
 * Bare editorial text with double-pass vector stroke halo (zero cards, zero <filter>, zero <mask>).
 */
function annotText(x, y, text, {
  anchor = 'start',
  size = 9.6,
  weight = '700',
  style = 'normal',
  fill = '#181412',
  halo = '#F2CCA0',
  haloW = 3.0,
  tracking = '0.02em',
  family = FONT_SANS
} = {}) {
  const safe = esc(text);
  const styleAttr = style !== 'normal' ? ` font-style="${style}"` : '';
  const attrs = `x="${num(x)}" y="${num(y)}" text-anchor="${anchor}" font-family="${family}" font-size="${num(size)}" font-weight="${weight}"${styleAttr} letter-spacing="${tracking}"`;
  return (
    `<text ${attrs} fill="${halo}" stroke="${halo}" stroke-width="${num(haloW)}" stroke-linejoin="round" stroke-opacity="0.90">${safe}</text>` +
    `<text ${attrs} fill="${fill}">${safe}</text>`
  );
}

/**
 * Architectural National-Geographic / Dieter-Rams elbow leader line ending in a ringed target dot
 * (zero <marker>, 100% Camo & GitHub Android safe).
 */
function elbowLeader(x1, y1, elbowX, elbowY, tx, ty, {
  color = '#181412',
  halo = '#F2CCA0',
  dotFill = '#181412',
  width = 1.15
} = {}) {
  const d = `M${num(x1)},${num(y1)} L${num(elbowX)},${num(elbowY)} L${num(tx)},${num(ty)}`;
  return (
    `<path d="${d}" fill="none" stroke="${halo}" stroke-width="${num(width + 1.9)}" stroke-opacity="0.72" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<path d="${d}" fill="none" stroke="${color}" stroke-width="${num(width)}" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<circle cx="${num(tx)}" cy="${num(ty)}" r="4.3" fill="${halo}" fill-opacity="0.88" stroke="${color}" stroke-width="1.15"/>` +
    `<circle cx="${num(tx)}" cy="${num(ty)}" r="2.0" fill="${dotFill}"/>`
  );
}

/**
 * Small thin wind-slanted rain arrow for the Tephra curtain (explicit polygon arrowhead).
 */
function rainArrow(x1, y1, x2, y2, color = '#181412') {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const px = -uy;
  const py = ux;
  const bx = x2 - ux * 4.6;
  const by = y2 - uy * 4.6;
  const pts = `${num(x2)},${num(y2)} ${num(bx + px * 2.1)},${num(by + py * 2.1)} ${num(bx - px * 2.1)},${num(by - py * 2.1)}`;
  return (
    `<line x1="${num(x1)}" y1="${num(y1)}" x2="${num(bx)}" y2="${num(by)}" stroke="${color}" stroke-width="1.0" stroke-linecap="round"/>` +
    `<polygon points="${pts}" fill="${color}"/>`
  );
}

/**
 * 2-tier editorial feature callout: Geist Bold title + clean Geist Mono technical spec line.
 */
function featureBlock(x, y, title, spec, {
  anchor = 'start',
  titleSize = 9.8,
  specSize = 7.4,
  fill = '#181412',
  specFill = '',
  halo = '#F2CCA0',
  gap = 11.5
} = {}) {
  const sFill = specFill || fill;
  return (
    annotText(x, y, title, {
      anchor,
      size: titleSize,
      weight: '700',
      fill,
      halo,
      haloW: 3.1,
      tracking: '0.03em',
      family: FONT_SANS
    }) +
    annotText(x, y + gap, spec, {
      anchor,
      size: specSize,
      weight: '400',
      fill: sFill,
      halo,
      haloW: 2.4,
      tracking: '0.02em',
      family: FONT_MONO
    })
  );
}

/**
 * Renders the refined Volcanic Risograph x Swiss Technical Blueprint poster for MY AI PIPELINE.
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
    mobile ? 172 : 340,
    mobile ? 260 : 230,
    { mobile, seed: theme === 'light' ? 6.6 : 6.2 }
  );
  const pl = ditherPlate(ink, r, bg, { id: 'ai-pl', radius: 2 });

  const postY = r.y + 62;
  const postH = r.h - 62 - 28;
  const peakU = mobile ? 0.55 : 0.56;
  const craterPv = mobile ? 0.41 : 0.42;
  const cutawayTopPv = mobile ? 0.59 : 0.60;

  const peakX = r.x + r.w * peakU;
  const craterY = postY + postH * craterPv;
  const blockTopY = postY + postH * cutawayTopPv;
  const bandH = postY + postH - blockTopY;
  const magmaBotY = postY + postH * 0.96;

  // Top Swiss frame bar (#111520)
  const topBar = [
    `<rect x="${num(r.x + 1)}" y="${num(r.y + 1)}" width="${num(r.w - 2)}" height="61" fill="#111520"/>`,
    `<line x1="${num(r.x + 1)}" y1="${num(postY)}" x2="${num(r.x + r.w - 1)}" y2="${num(postY)}" stroke="rgba(248,229,204,0.34)" stroke-width="0.9"/>`,
    `<text x="${num(innerX)}" y="${num(r.y + 21)}" font-family="${FONT_MONO}" font-size="${mobile ? 9.4 : 10.6}" font-weight="700" letter-spacing="0.14em" fill="#F7F6F2">02B / MY AI PIPELINE</text>`,
    `<text x="${num(r.x + r.w - pad)}" y="${num(r.y + 21)}" text-anchor="end" font-family="${FONT_MONO}" font-size="${mobile ? 8.1 : 9.5}" letter-spacing="0.08em" fill="#F2CCA0">${mobile ? 'VOLCANIC RISOGRAPH ATLAS' : 'VOLCANIC RISOGRAPH · GEOLOGICAL ATLAS'}</text>`,
    swissRuler(ink, innerX, r.y + 52, innerW, {
      progress: 0.40,
      readout: '02B / 06 · MY AI PIPELINE',
      ticks: mobile ? 32 : 56
    })
  ].join('');

  const defs = [pl.defs];
  const drafts = [];
  const anims = [];
  const labels = [];

  // 1. Crisp Swiss Vector Drafting Contour Overlay over Bayer Volcano Slopes & Strata Seams
  const leftFootX = r.x + r.w * (mobile ? 0.30 : 0.29);
  const rightFootX = r.x + r.w * (mobile ? 0.88 : 0.90);
  const rightFootY = postY + postH * (cutawayTopPv + (mobile ? 0.055 : 0.058));
  drafts.push(
    `<path d="M${num(leftFootX)},${num(blockTopY)} Q${num(peakX - (mobile ? 46 : 95))},${num(craterY + (mobile ? 56 : 54))} ${num(peakX - (mobile ? 11 : 17))},${num(craterY)}" fill="none" stroke="#2A2622" stroke-width="1.05" stroke-opacity="0.62"/>`,
    `<path d="M${num(peakX + (mobile ? 11 : 17))},${num(craterY)} Q${num(peakX + (mobile ? 52 : 105))},${num(craterY + (mobile ? 58 : 56))} ${num(rightFootX)},${num(rightFootY)}" fill="none" stroke="#2A2622" stroke-width="1.05" stroke-opacity="0.58"/>`
  );
  // Subtle geological drafting grid hairlines on left cutaway strata
  for (const frac of [0.22, 0.44, 0.66, 0.86]) {
    const sy = blockTopY + bandH * frac;
    drafts.push(
      `<line x1="${num(r.x + 2)}" y1="${num(sy)}" x2="${num(r.x + r.w * (mobile ? 0.42 : 0.40))}" y2="${num(sy)}" stroke="#EFE7D8" stroke-width="0.65" stroke-opacity="0.22" stroke-dasharray="3 3"/>`
    );
  }

  // 2. SMIL Animations (Magma Conduit + Chamber Pulse, Eruption Arcs, Lava Flow, Flank Deflection, Plume Drift, Tephra)
  const conduitId = mobile ? 'ai-r-cond-m' : 'ai-r-cond-d';
  const conduitD = `M${num(peakX)},${num(magmaBotY)} L${num(peakX)},${num(craterY - 6)}`;
  defs.push(`<path id="${conduitId}" d="${conduitD}"/>`);
  anims.push(
    `<circle cx="${num(peakX)}" cy="${num(postY + postH * 0.945)}" r="10" fill="#FFF5CC" opacity="0.28"><animate attributeName="r" values="8;14;8" dur="3.0s" repeatCount="indefinite"/><animate attributeName="opacity" values="0.34;0.14;0.34" dur="3.0s" repeatCount="indefinite"/></circle>`,
    `<path d="${conduitD}" fill="none" stroke="#FFF5CC" stroke-width="${mobile ? 1.8 : 2.3}" stroke-opacity="0.88" stroke-dasharray="6 5"><animate attributeName="stroke-dashoffset" from="44" to="0" dur="1.75s" repeatCount="indefinite"/></path>`,
    `<circle r="3.0" fill="#FFFFFF"><animateMotion dur="2.6s" repeatCount="indefinite"><mpath href="#${conduitId}"/></animateMotion></circle>`,
    `<circle r="2.5" fill="#FFF5CC"><animateMotion dur="2.6s" begin="0.65s" repeatCount="indefinite"><mpath href="#${conduitId}"/></animateMotion></circle>`,
    `<circle r="2.4" fill="#FFD972"><animateMotion dur="2.6s" begin="1.3s" repeatCount="indefinite"><mpath href="#${conduitId}"/></animateMotion></circle>`,
    `<circle r="2.3" fill="#F59B38"><animateMotion dur="2.6s" begin="1.95s" repeatCount="indefinite"><mpath href="#${conduitId}"/></animateMotion></circle>`
  );

  const eruptArcs = mobile
    ? [
        { dx: -74, dy: -66, col: '#FFF5CC', dur: '2.3s', begin: '0s'    },
        { dx: -34, dy: -84, col: '#FFD972', dur: '2.0s', begin: '0.45s' },
        { dx: -2,  dy: -90, col: '#F59B38', dur: '1.95s', begin: '0.9s' },
        { dx: 34,  dy: -78, col: '#FFD972', dur: '2.2s', begin: '1.35s' },
        { dx: 56,  dy: -56, col: '#FFF5CC', dur: '2.4s', begin: '0.7s'  }
      ]
    : [
        { dx: -134, dy: -74, col: '#FFF5CC', dur: '2.4s', begin: '0s'    },
        { dx: -66,  dy: -94, col: '#FFD972', dur: '2.1s', begin: '0.45s' },
        { dx: -8,   dy: -102, col: '#F59B38', dur: '1.9s', begin: '0.9s' },
        { dx: 54,   dy: -88, col: '#FFD972', dur: '2.2s', begin: '1.35s' },
        { dx: 102,  dy: -60, col: '#FFF5CC', dur: '2.5s', begin: '0.7s'  }
      ];

  for (let i = 0; i < eruptArcs.length; i++) {
    const ep = eruptArcs[i];
    const eid = `ai-r-er-${mobile ? 'm' : 'd'}-${i}`;
    const cx1 = peakX + ep.dx * 0.25;
    const cy1 = craterY + ep.dy * 1.18;
    const ex = peakX + ep.dx;
    const ey = craterY + ep.dy * 0.72;
    const d = `M${num(peakX)},${num(craterY)} Q${num(cx1)},${num(cy1)} ${num(ex)},${num(ey)}`;
    defs.push(`<path id="${eid}" d="${d}"/>`);
    anims.push(
      `<path d="${d}" fill="none" stroke="${ep.col}" stroke-width="1.2" stroke-opacity="0.72" stroke-dasharray="4 4"><animate attributeName="stroke-dashoffset" from="32" to="0" dur="${ep.dur}" repeatCount="indefinite"/></path>`,
      `<circle r="2.2" fill="${ep.col}"><animateMotion dur="${ep.dur}" begin="${ep.begin}" repeatCount="indefinite"><mpath href="#${eid}"/></animateMotion></circle>`
    );
  }

  // Left lava flow streamline + pulses
  const lavaId = mobile ? 'ai-r-lava-m' : 'ai-r-lava-d';
  const lavaD = mobile
    ? `M${num(peakX - 10)},${num(craterY + 5)} Q${num(peakX - 62)},${num(craterY + 44)} ${num(peakX - 130)},${num(craterY + 84)}`
    : `M${num(peakX - 15)},${num(craterY + 5)} Q${num(peakX - 115)},${num(craterY + 42)} ${num(peakX - 240)},${num(craterY + 76)}`;
  defs.push(`<path id="${lavaId}" d="${lavaD}"/>`);
  anims.push(
    `<path d="${lavaD}" fill="none" stroke="#FFE094" stroke-width="1.3" stroke-opacity="0.86" stroke-dasharray="5 4"><animate attributeName="stroke-dashoffset" from="36" to="0" dur="2.1s" repeatCount="indefinite"/></path>`,
    `<circle r="2.3" fill="#FFF5CC"><animateMotion dur="2.5s" repeatCount="indefinite"><mpath href="#${lavaId}"/></animateMotion></circle>`,
    `<circle r="1.9" fill="#F59B38"><animateMotion dur="2.5s" begin="1.25s" repeatCount="indefinite"><mpath href="#${lavaId}"/></animateMotion></circle>`
  );

  // Right pyroclastic blocked surge
  const flankId = mobile ? 'ai-r-flank-m' : 'ai-r-flank-d';
  const flankD = mobile
    ? `M${num(peakX + 11)},${num(craterY + 8)} Q${num(peakX + 56)},${num(craterY + 32)} ${num(peakX + 108)},${num(craterY + 74)}`
    : `M${num(peakX + 17)},${num(craterY + 8)} Q${num(peakX + 94)},${num(craterY + 30)} ${num(peakX + 170)},${num(craterY + 74)}`;
  defs.push(`<path id="${flankId}" d="${flankD}"/>`);
  anims.push(
    `<path d="${flankD}" fill="none" stroke="#FF4764" stroke-width="1.3" stroke-opacity="0.88" stroke-dasharray="4 3.5"><animate attributeName="stroke-dashoffset" from="30" to="0" dur="2.0s" repeatCount="indefinite"/></path>`,
    `<circle r="2.1" fill="#FF4764"><animateMotion dur="2.3s" repeatCount="indefinite"><mpath href="#${flankId}"/></animateMotion></circle>`
  );

  // Plume drift sparks + falling wind-slanted tephra motes
  const driftId = mobile ? 'ai-r-drift-m' : 'ai-r-drift-d';
  const driftY = postY + postH * 0.21;
  const driftD = `M${num(peakX - (mobile ? 26 : 48))},${num(driftY - 12)} Q${num(peakX * 0.5)},${num(driftY - 4)} ${num(r.x + 12)},${num(driftY + 12)}`;
  defs.push(`<path id="${driftId}" d="${driftD}"/>`);
  anims.push(
    `<circle r="1.8" fill="#FFF5CC" opacity="0.85"><animateMotion dur="3.4s" repeatCount="indefinite"><mpath href="#${driftId}"/></animateMotion></circle>`,
    `<circle r="1.5" fill="#F2CCA0" opacity="0.78"><animateMotion dur="3.4s" begin="1.7s" repeatCount="indefinite"><mpath href="#${driftId}"/></animateMotion></circle>`
  );

  const ashId = mobile ? 'ai-r-ash-m' : 'ai-r-ash-d';
  const ashX = innerX + (mobile ? 22 : 32);
  const ashD = `M${num(ashX)},${num(postY + postH * 0.30)} L${num(ashX - 12)},${num(postY + postH * 0.57)}`;
  defs.push(`<path id="${ashId}" d="${ashD}"/>`);
  anims.push(
    `<circle r="1.5" fill="#4C5669" opacity="0.70"><animateMotion dur="3.8s" repeatCount="indefinite"><mpath href="#${ashId}"/></animateMotion></circle>`,
    `<circle r="1.3" fill="#2B3342" opacity="0.60"><animateMotion dur="3.8s" begin="1.9s" repeatCount="indefinite"><mpath href="#${ashId}"/></animateMotion></circle>`
  );

  // 3. Top-Left Wind Direction Arrow Badge (<- TOKEN FLOW, no duplicate in-canvas title)
  const wx = innerX;
  const wy = postY + 13;
  const ww = mobile ? 92 : 110;
  const wh = mobile ? 15 : 16.5;
  const tipW = 10;
  const windPts = [
    `${num(wx)},${num(wy + wh / 2)}`,
    `${num(wx + tipW)},${num(wy)}`,
    `${num(wx + tipW)},${num(wy + 2.5)}`,
    `${num(wx + ww)},${num(wy + 2.5)}`,
    `${num(wx + ww)},${num(wy + wh - 2.5)}`,
    `${num(wx + tipW)},${num(wy + wh - 2.5)}`,
    `${num(wx + tipW)},${num(wy + wh)}`
  ].join(' ');
  labels.push(
    `<polygon points="${windPts}" fill="#181412" stroke="#F8E5CC" stroke-width="0.85"/>`,
    `<text x="${num(wx + tipW + (ww - tipW) / 2)}" y="${num(wy + wh / 2 + 2.8)}" text-anchor="middle" font-family="${FONT_MONO}" font-size="${mobile ? 6.8 : 7.6}" font-weight="700" letter-spacing="0.09em" fill="#FAF6EE">TOKEN FLOW</text>`
  );

  // 4. Tier 2 & 3 Architectural Elbow Callouts & Strata Labels (Zero Cards!)
  const DARK_INK = '#181412';
  const DARK_SUB = '#332B24';
  const SKY_TOP_HALO = '#DC915A';
  const SKY_MID_HALO = '#EBB47F';
  const SKY_LOW_HALO = '#F5D4AE';
  const TEPHRA_HALO = '#EFE7D8';
  const CHALK_INK = '#FAF6EE';
  const CHALK_SUB = '#E3DAC6';
  const DARK_HALO = '#141312';

  if (mobile) {
    // --- MOBILE 400x604 VOLCANIC RISOGRAPH ATLAS ---
    // Top-right: ERUPTION · HITL OUTPUT
    labels.push(
      featureBlock(innerX + innerW, postY + 22, 'ERUPTION · HITL OUTPUT', 'plan_hash · Grounded', {
        anchor: 'end', titleSize: 8.4, specSize: 6.5, fill: DARK_INK, specFill: DARK_SUB, halo: SKY_TOP_HALO, gap: 10
      }),
      elbowLeader(innerX + innerW, postY + 36, innerX + innerW - 92, postY + 36, peakX + 18, postY + 80, {
        color: DARK_INK, halo: SKY_TOP_HALO, dotFill: '#DC4D21', width: 1.05
      })
    );

    // Left anvil plume: REPLAN & EVALS
    labels.push(
      featureBlock(innerX + 2, postY + 112, 'REPLAN & EVALS', 'Auto-Replan · Golden', {
        anchor: 'start', titleSize: 8.1, specSize: 6.4, fill: CHALK_INK, specFill: CHALK_SUB, halo: '#2D3545', gap: 9.5
      })
    );

    // Left tephra curtain: TEPHRA + 2 wind-slanted rain arrows
    labels.push(
      annotText(innerX + 2, postY + 162, 'TEPHRA', {
        anchor: 'start', size: 7.4, weight: '700', fill: DARK_INK, halo: TEPHRA_HALO, haloW: 2.4, family: FONT_MONO
      }),
      rainArrow(innerX + 14, postY + 168, innerX + 9, postY + 188, DARK_INK),
      rainArrow(innerX + 26, postY + 168, innerX + 21, postY + 188, DARK_INK)
    );

    // Mid-right sky: CRATER · GUARDRAILS
    labels.push(
      featureBlock(innerX + innerW, postY + 118, 'CRATER · GUARDRAILS', 'Pre · XML · Post-LLM', {
        anchor: 'end', titleSize: 8.3, specSize: 6.5, fill: DARK_INK, specFill: DARK_SUB, halo: SKY_MID_HALO, gap: 10
      }),
      elbowLeader(innerX + innerW, postY + 132, innerX + innerW - 86, postY + 132, peakX + 12, craterY - 1, {
        color: DARK_INK, halo: SKY_MID_HALO, dotFill: '#DC4D21', width: 1.05
      })
    );

    // Mid-left sky: 15 TOOL CALLS
    labels.push(
      featureBlock(innerX, postY + 204, '15 TOOL CALLS', 'Dijkstra · PDF · Budget', {
        anchor: 'start', titleSize: 8.2, specSize: 6.4, fill: DARK_INK, specFill: DARK_SUB, halo: SKY_LOW_HALO, gap: 9.5
      }),
      elbowLeader(innerX, postY + 218, innerX + 92, postY + 218, peakX - 46, craterY + 52, {
        color: DARK_INK, halo: SKY_LOW_HALO, dotFill: '#C82D24', width: 1.05
      })
    );

    // Lower-right sky: FLANK · BLOCKED
    labels.push(
      featureBlock(innerX + innerW, postY + 196, 'FLANK · BLOCKED', 'Jailbreak · Leak', {
        anchor: 'end', titleSize: 8.2, specSize: 6.4, fill: '#7A1422', specFill: '#54141D', halo: SKY_LOW_HALO, gap: 9.5
      }),
      elbowLeader(innerX + innerW, postY + 210, innerX + innerW - 64, postY + 210, peakX + 56, craterY + 36, {
        color: '#8F1626', halo: SKY_LOW_HALO, dotFill: '#FF4764', width: 1.05
      })
    );

    // Left 4 Cutaway Strata Bands (dynamically centered inside each band + subtle index dot)
    const mobStrata = [
      { f: 0.105, dot: '#7EB6FF', title: 'L4 · AUTO-CONTEXT', spec: '5 Blocks · 6-Turn Trim' },
      { f: 0.325, dot: '#6ED4D8', title: 'L3 · HYBRID RAG',   spec: 'Knowledge · Memory' },
      { f: 0.545, dot: '#F7A678', title: 'L2 · VECTOR DB',    spec: 'pgvector HNSW · trgm' },
      { f: 0.755, dot: '#D9C89A', title: 'L1 · EMBEDDING',    spec: 'Docs · PDF · 768-d' }
    ];
    for (const st of mobStrata) {
      const sy = blockTopY + bandH * st.f;
      labels.push(
        `<circle cx="${num(innerX + 4)}" cy="${num(sy - 3)}" r="2.3" fill="${st.dot}"/>`,
        featureBlock(innerX + 11, sy, st.title, st.spec, {
          anchor: 'start', titleSize: 7.9, specSize: 6.4, fill: CHALK_INK, specFill: CHALK_SUB, halo: DARK_HALO, gap: 9.5
        })
      );
    }

    // Right Cutaway: CONDUIT + MAGMA
    const condY = blockTopY + bandH * 0.32;
    const magY = blockTopY + bandH * 0.79;
    labels.push(
      featureBlock(peakX + 34, condY, 'SYS PROMPT & ADK', '10-Step Conduit', {
        anchor: 'start', titleSize: 8.0, specSize: 6.4, fill: CHALK_INK, specFill: CHALK_SUB, halo: DARK_HALO, gap: 9.5
      }),
      elbowLeader(peakX + 124, condY + 13, peakX + 32, condY + 13, peakX + 8, condY - 4, {
        color: '#FFF5CC', halo: DARK_HALO, dotFill: '#FFD972', width: 1.05
      }),
      featureBlock(peakX + 42, magY, 'FINE-TUNING & LLM', 'Fallback · LoRA · SFT', {
        anchor: 'start', titleSize: 8.1, specSize: 6.4, fill: '#FFD972', specFill: CHALK_INK, halo: DARK_HALO, gap: 9.5
      }),
      elbowLeader(peakX + 132, magY + 13, peakX + 40, magY + 13, peakX + 16, magY + 4, {
        color: '#FFD972', halo: DARK_HALO, dotFill: '#F59B38', width: 1.05
      })
    );
  } else {
    // --- DESKTOP 800x544 VOLCANIC RISOGRAPH ATLAS ---
    // Top-right open sky: ERUPTION · HITL OUTPUT
    labels.push(
      featureBlock(innerX + innerW, postY + 26, 'ERUPTION · HITL OUTPUT', 'plan_hash Gate · Grounded Action', {
        anchor: 'end', titleSize: 10.0, specSize: 7.4, fill: DARK_INK, specFill: DARK_SUB, halo: SKY_TOP_HALO, gap: 11.5
      }),
      elbowLeader(innerX + innerW, postY + 42, innerX + innerW - 168, postY + 42, peakX + 26, postY + 72, {
        color: DARK_INK, halo: SKY_TOP_HALO, dotFill: '#DC4D21', width: 1.15
      })
    );

    // Left anvil plume: REPLAN & EVALS
    labels.push(
      featureBlock(innerX + 154, postY + postH * 0.215, 'REPLAN & EVALS', 'Event Auto-Replan · Golden Evals', {
        anchor: 'middle', titleSize: 9.4, specSize: 7.2, fill: CHALK_INK, specFill: CHALK_SUB, halo: '#2D3545', gap: 11
      })
    );

    // Far-left tephra curtain: TEPHRA + 2 wind-slanted rain arrows
    labels.push(
      featureBlock(innerX + 4, postY + postH * 0.355, 'TEPHRA', 'Eval Traces', {
        anchor: 'start', titleSize: 9.0, specSize: 7.2, fill: DARK_INK, specFill: DARK_SUB, halo: TEPHRA_HALO, gap: 10.5
      }),
      rainArrow(innerX + 22, postY + postH * 0.395, innerX + 15, postY + postH * 0.460, DARK_INK),
      rainArrow(innerX + 38, postY + postH * 0.395, innerX + 31, postY + postH * 0.460, DARK_INK)
    );

    // Mid-left open sky: 15 TOOL CALLS · LAVA FLOW
    labels.push(
      featureBlock(innerX + 266, postY + postH * 0.415, '15 TOOL CALLS · LAVA FLOW', 'Dijkstra Route · PDF Inspect · Budget', {
        anchor: 'end', titleSize: 9.5, specSize: 7.3, fill: DARK_INK, specFill: DARK_SUB, halo: SKY_LOW_HALO, gap: 11
      }),
      elbowLeader(innerX + 98, postY + postH * 0.415 + 15, innerX + 270, postY + postH * 0.415 + 15, peakX - 114, craterY + 38, {
        color: DARK_INK, halo: SKY_LOW_HALO, dotFill: '#C82D24', width: 1.15
      })
    );

    // Mid-right open sky: CRATER · 3-LAYER GUARDRAILS
    labels.push(
      featureBlock(innerX + innerW, postY + 106, 'CRATER · 3-LAYER GUARDRAILS', 'Pre-LLM · XML Isolation · Post-LLM', {
        anchor: 'end', titleSize: 9.7, specSize: 7.3, fill: DARK_INK, specFill: DARK_SUB, halo: SKY_MID_HALO, gap: 11
      }),
      elbowLeader(innerX + innerW, postY + 122, innerX + innerW - 178, postY + 122, peakX + 18, craterY - 1, {
        color: DARK_INK, halo: SKY_MID_HALO, dotFill: '#DC4D21', width: 1.15
      })
    );

    // Lower-right open sky: FLANK VENT · BLOCKED
    labels.push(
      featureBlock(innerX + innerW, postY + 186, 'FLANK VENT · BLOCKED', 'Jailbreak · Prompt Leak · Off-Topic', {
        anchor: 'end', titleSize: 9.6, specSize: 7.3, fill: '#7A1422', specFill: '#54141D', halo: SKY_LOW_HALO, gap: 11
      }),
      elbowLeader(innerX + innerW, postY + 202, innerX + innerW - 148, postY + 202, peakX + 100, craterY + 38, {
        color: '#8F1626', halo: SKY_LOW_HALO, dotFill: '#FF4764', width: 1.15
      })
    );

    // Left 4 Cutaway Strata Bands (dynamically centered + subtle mineral index dot, ZERO cards!)
    const deskStrata = [
      { f: 0.105, dot: '#7EB6FF', title: 'L4 · AUTO-CONTEXT & TRIM', spec: 'Memory · Cart · Wallet · 6-Turn Trim' },
      { f: 0.325, dot: '#6ED4D8', title: 'L3 · HYBRID RAG & MEMORY', spec: 'Knowledge Chunks · User Preferences' },
      { f: 0.545, dot: '#F7A678', title: 'L2 · VECTOR DB · pgvector', spec: 'HNSW Cosine · pg_trgm Hybrid Index' },
      { f: 0.755, dot: '#D9C89A', title: 'L1 · DATA & EMBEDDING',    spec: 'Docs · PDF · 768-d Dense Vectors' }
    ];
    for (const st of deskStrata) {
      const sy = blockTopY + bandH * st.f;
      labels.push(
        `<circle cx="${num(innerX + 5)}" cy="${num(sy - 3.2)}" r="2.6" fill="${st.dot}"/>`,
        featureBlock(innerX + 14, sy, st.title, st.spec, {
          anchor: 'start', titleSize: 9.2, specSize: 7.3, fill: CHALK_INK, specFill: CHALK_SUB, halo: DARK_HALO, gap: 10.5
        })
      );
    }

    // Right Geological Cutaway: CONDUIT + MAGMA CHAMBER
    const condY = blockTopY + bandH * 0.31;
    const magY = blockTopY + bandH * 0.78;
    labels.push(
      featureBlock(peakX + 82, condY, 'CONDUIT · SYS PROMPT & ADK', '10-Step Agent Loop · XML Isolation', {
        anchor: 'start', titleSize: 9.5, specSize: 7.3, fill: CHALK_INK, specFill: CHALK_SUB, halo: DARK_HALO, gap: 11
      }),
      elbowLeader(peakX + 252, condY + 15, peakX + 78, condY + 15, peakX + 12, condY - 8, {
        color: '#FFF5CC', halo: DARK_HALO, dotFill: '#FFD972', width: 1.15
      }),
      featureBlock(peakX + 82, magY, 'MAGMA · LLM CORE & FINE-TUNING', 'Model Fallback · LoRA · SFT · GGUF', {
        anchor: 'start', titleSize: 9.5, specSize: 7.3, fill: '#FFD972', specFill: CHALK_INK, halo: DARK_HALO, gap: 11
      }),
      elbowLeader(peakX + 262, magY + 15, peakX + 78, magY + 15, peakX + 34, magY + 6, {
        color: '#FFD972', halo: DARK_HALO, dotFill: '#F59B38', width: 1.15
      })
    );
  }

  // 5. Bottom Obsidian Legend Bar (#111520)
  const botY = r.y + r.h - 28;
  const footTextY = r.y + r.h - 11;
  const bottomStrip = [
    `<rect x="${num(r.x + 1)}" y="${num(botY)}" width="${num(r.w - 2)}" height="27" fill="#111520"/>`,
    `<line x1="${num(r.x + 1)}" y1="${num(botY)}" x2="${num(r.x + r.w - 1)}" y2="${num(botY)}" stroke="rgba(248,229,204,0.28)" stroke-width="0.8"/>`,
    `<circle cx="${num(innerX + 4)}" cy="${num(footTextY - 3)}" r="3" fill="#F59B38"/>`,
    `<text x="${num(innerX + 13)}" y="${num(footTextY)}" font-family="${FONT_MONO}" font-size="${mobile ? 7.0 : 8.0}" letter-spacing="0.05em" fill="#F2CCA0">${mobile ? 'PGVECTOR · RAG · 15 TOOLS · GUARDRAILS → ERUPTION' : 'L1–L4 EMBEDDING · PGVECTOR · RAG · CONTEXT + MAGMA LLM → 15 TOOLS &amp; GUARDRAILS → HITL ERUPTION'}</text>`,
    `<text x="${num(innerX + innerW)}" y="${num(footTextY)}" text-anchor="end" font-family="${FONT_MONO}" font-size="${mobile ? 7.0 : 8.0}" letter-spacing="0.06em" fill="#E0D6C4">${mobile ? 'RISOGRAPH ATLAS' : '8×8 BAYER RISOGRAPH'}</text>`
  ].join('');

  return svgDoc({
    w: W,
    h: H,
    label: 'My AI Pipeline — Volcanic Risograph Geological Atlas: Data & 768-d Embedding, pgvector HNSW Vector DB, Hybrid RAG & Long-Term Memory, Auto-Context & 6-Turn Trim, Fine-Tuning & LLM Core Magma Chamber, System Prompt & ADK Conduit, 15 Tool Calls Lava Flow, 3-Layer Guardrails Crater, Flank Blocked Vent, and HITL Verified Eruption Output',
    fonts: ['geist', 'mono'],
    defs: defs.join(''),
    extraCss: `text{font-family:${FONT_SANS};}`,
    body: pl.markup + topBar + drafts.join('') + anims.join('') + labels.join('') + bottomStrip
  });
}
