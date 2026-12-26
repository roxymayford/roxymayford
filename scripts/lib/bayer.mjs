import { toDataUri } from './png.mjs';

// Classic 8x8 Bayer ordered dithering threshold matrix normalized to [0, 1)
// Exact match with porto-new/src/utils/ditherPoster.ts
export const BAYER_8 = new Float32Array(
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

// Per-variant corner/wave bloom anchors so cards feel individually authored
const VARIANT_SEEDS = {
  hero:   { c1: [0.96, 0.08], c2: [0.06, 0.94], w1: [0.98, 0.06], w2: [0.05, 0.95], phase: 0.0,  freqU: 4.8, freqV: 3.4 },
  record: { c1: [0.06, 0.10], c2: [0.94, 0.90], w1: [0.04, 0.08], w2: [0.96, 0.92], phase: 1.1,  freqU: 5.2, freqV: 3.0 },
  card:   { c1: [0.94, 0.12], c2: [0.10, 0.92], w1: [0.96, 0.90], w2: [0.06, 0.08], phase: 2.3,  freqU: 4.4, freqV: 3.8 },
  tile:   { c1: [0.92, 0.88], c2: [0.08, 0.12], w1: [0.95, 0.12], w2: [0.08, 0.92], phase: 3.7,  freqU: 5.6, freqV: 4.2 },
  comm:   { c1: [0.08, 0.88], c2: [0.94, 0.10], w1: [0.96, 0.08], w2: [0.06, 0.90], phase: 4.9,  freqU: 4.6, freqV: 3.2 }
};

/**
 * Generates an 8x8 Bayer ordered-dither card background plate as a PNG data URI.
 * Keeps the central reading field calm for >12:1 text contrast while sculpting
 * outer edges and corners with Electric Cobalt and Warm Dusk Sand / Ember halftone blooms.
 *
 * @param {'dark' | 'light'} theme
 * @param {number} width
 * @param {number} height
 * @param {'hero' | 'record' | 'card' | 'tile' | 'comm'} [variant='hero']
 * @returns {string} PNG data URI
 */
export function cardDitherPlate(theme, width, height, variant = 'hero') {
  const seed = VARIANT_SEEDS[variant] || VARIANT_SEEDS.hero;
  const rgba = new Uint8Array(width * height * 4);

  const isDark = theme !== 'light';

  // Dark palette: Deep Midnight #081030, Electric Cobalt #1332D6, Warm Dusk Sand #E8B49A
  // Light palette: Warm Archival Bone #EDE6D7, Deep Cobalt Ink #081030, Electric Cobalt #1332D6, Ember #EB6438
  const darkGround = [8, 16, 48];
  const darkCobalt = [19, 50, 214];
  const darkSand   = [232, 180, 154];

  const lightGround = [237, 230, 215];
  const lightInk    = [8, 16, 48];
  const lightCobalt = [19, 50, 214];
  const lightEmber  = [235, 100, 56];

  for (let y = 0; y < height; y++) {
    const v = (y + 0.5) / height;
    const by = (y & 7) << 3;
    const row = y * width;

    for (let x = 0; x < width; x++) {
      const u = (x + 0.5) / width;
      const threshold = BAYER_8[by + (x & 7)];

      // Calm reading zone in the center so foreground typography holds >12:1 contrast
      const centerDist = Math.hypot((u - 0.5) * 1.25, (v - 0.5) * 1.35);
      const edgeMask = smoothstep(0.24, 0.72, centerDist);

      const wave =
        Math.sin(u * seed.freqU + v * seed.freqV + seed.phase) * 0.08 +
        Math.cos(u * (seed.freqV * 0.9) - v * (seed.freqU * 0.85) + seed.phase) * 0.06;

      const bloom1 = 1 - smoothstep(0.04, 0.62, Math.hypot((u - seed.c1[0]) * 1.15, (v - seed.c1[1]) * 1.15));
      const bloom2 = 1 - smoothstep(0.06, 0.58, Math.hypot((u - seed.c2[0]) * 1.18, (v - seed.c2[1]) * 1.18));

      const warm1 = 1 - smoothstep(0.02, 0.42, Math.hypot((u - seed.w1[0]) * 1.32, (v - seed.w1[1]) * 1.25));
      const warm2 = 1 - smoothstep(0.02, 0.36, Math.hypot((u - seed.w2[0]) * 1.32, (v - seed.w2[1]) * 1.25));

      let rgb;
      if (isDark) {
        const cobaltField = clamp01((0.04 + bloom1 * 0.68 + bloom2 * 0.50 + wave) * edgeMask);
        const warmField = clamp01((warm1 * 0.52 + warm2 * 0.40 + wave * 0.22) * edgeMask);

        if (warmField > threshold + 0.16) {
          rgb = darkSand;
        } else if (cobaltField > threshold) {
          rgb = darkCobalt;
        } else {
          rgb = darkGround;
        }
      } else {
        // Light theme: crisp Archival Bone center with delicate corner Bayer stipple
        const cobaltField = clamp01((bloom1 * 0.36 + bloom2 * 0.28 + wave * 0.45) * edgeMask);
        const inkField = clamp01((bloom1 * 0.16 + bloom2 * 0.14) * smoothstep(0.46, 0.84, centerDist));
        const emberField = clamp01((warm1 * 0.28 + warm2 * 0.20 + wave * 0.18) * smoothstep(0.42, 0.82, centerDist));

        if (emberField > threshold + 0.14) {
          rgb = lightEmber;
        } else if (inkField > threshold + 0.10) {
          rgb = lightInk;
        } else if (cobaltField > threshold + 0.08) {
          rgb = lightCobalt;
        } else {
          rgb = lightGround;
        }
      }

      const off = (row + x) << 2;
      rgba[off] = rgb[0];
      rgba[off + 1] = rgb[1];
      rgba[off + 2] = rgb[2];
      rgba[off + 3] = 255;
    }
  }

  return toDataUri(width, height, rgba);
}

/**
 * Renders pre-extracted grayscale portrait luma data via 3-stop 8x8 Bayer ordered dithering.
 * - Dark:  #081030 shadows / #1332D6 midtones / #E8B49A highlights
 * - Light: #081030 shadows / #1332D6 midtones / #EDE6D7 highlights
 *
 * @param {'dark' | 'light'} theme
 * @param {{ width: number, height: number, lumaBase64: string }} lumaData
 * @returns {string} PNG data URI
 */
export function portraitDitherPlate(theme, lumaData) {
  const { width, height, lumaBase64 } = lumaData;
  const luma = Buffer.from(lumaBase64, 'base64');
  if (luma.length !== width * height) {
    throw new RangeError(`Expected ${width * height} luma bytes, got ${luma.length}`);
  }

  const rgba = new Uint8Array(width * height * 4);
  const shadow = [8, 16, 48];                                        // #081030
  const mid    = [19, 50, 214];                                      // #1332D6
  const hi     = theme === 'light' ? [237, 230, 215] : [232, 180, 154]; // #EDE6D7 or #E8B49A

  for (let y = 0; y < height; y++) {
    const by = (y & 7) << 3;
    const row = y * width;
    for (let x = 0; x < width; x++) {
      const idx = row + x;
      const raw = luma[idx] / 255;
      // Gentle S-curve so facial structure & glasses stay crisp in 3-stop halftone
      const lum = clamp01(smoothstep(0.06, 0.94, raw));
      const threshold = BAYER_8[by + (x & 7)];

      // Map [0, 1] across two intervals: [0, 0.5) -> shadow/mid, [0.5, 1] -> mid/hi
      let rgb;
      if (lum < 0.5) {
        rgb = lum * 2 > threshold ? mid : shadow;
      } else {
        rgb = (lum - 0.5) * 2 > threshold ? hi : mid;
      }

      const off = idx << 2;
      rgba[off] = rgb[0];
      rgba[off + 1] = rgb[1];
      rgba[off + 2] = rgb[2];
      rgba[off + 3] = 255;
    }
  }

  return toDataUri(width, height, rgba);
}

/**
 * Generates a smoked neutral 8x8 Bayer stipple plate for the contribution heatmap backdrop,
 * matching getHeatmapDitherPlate() in porto-new/src/utils/ditherPoster.ts.
 *
 * @param {'dark' | 'light'} theme
 * @param {number} width
 * @param {number} height
 * @returns {string} PNG data URI
 */
export function heatmapBackdropPlate(theme, width, height) {
  const rgba = new Uint8Array(width * height * 4);
  const isDark = theme !== 'light';

  // Dark: translucent smoke gray [132,138,150] & ash [188,194,206] composited over #101522
  // Light: subtle warm stone stipple [150,144,132] composited over #E4DDD0
  const base = isDark ? [16, 21, 34] : [228, 221, 208];
  const midDot = isDark ? [132, 138, 150] : [150, 144, 132];
  const hiDot  = isDark ? [188, 194, 206] : [118, 112, 102];

  const blend = (bg, fg, alpha) => [
    Math.round(bg[0] * (1 - alpha) + fg[0] * alpha),
    Math.round(bg[1] * (1 - alpha) + fg[1] * alpha),
    Math.round(bg[2] * (1 - alpha) + fg[2] * alpha)
  ];

  const midCol = blend(base, midDot, isDark ? 56 / 255 : 44 / 255);
  const hiCol  = blend(base, hiDot,  isDark ? 74 / 255 : 58 / 255);

  for (let y = 0; y < height; y++) {
    const v = (y + 0.5) / height;
    const by = (y & 7) << 3;
    const row = y * width;

    for (let x = 0; x < width; x++) {
      const u = (x + 0.5) / width;
      const threshold = BAYER_8[by + (x & 7)];

      const cx = (u - 0.5) * 1.25;
      const cy = (v - 0.5) * 1.15;
      const radial = smoothstep(0.14, 0.94, Math.hypot(cx, cy));
      const drift =
        Math.sin(u * 5.2 + v * 3.4) * 0.08 +
        Math.cos(u * 3.0 - v * 4.8) * 0.06;

      const midField = clamp01(0.28 + radial * 0.50 + drift);
      const hiField  = clamp01((radial - 0.28) * 0.56 + drift * 0.35);

      let rgb;
      if (hiField > threshold + 0.14) {
        rgb = hiCol;
      } else if (midField > threshold) {
        rgb = midCol;
      } else {
        rgb = base;
      }

      const off = (row + x) << 2;
      rgba[off] = rgb[0];
      rgba[off + 1] = rgb[1];
      rgba[off + 2] = rgb[2];
      rgba[off + 3] = 255;
    }
  }

  return toDataUri(width, height, rgba);
}

/**
 * Generates a curved rising planetary horizon arc 8x8 Bayer ordered-dither plate
 * for the Footer, matching getHorizonDitherPlate() in porto-new/src/utils/ditherPoster.ts.
 *
 * @param {'dark' | 'light'} theme
 * @param {number} width
 * @param {number} height
 * @returns {string} PNG data URI
 */
export function horizonDitherPlate(theme, width, height) {
  const rgba = new Uint8Array(width * height * 4);
  const isDark = theme !== 'light';

  const deepDome   = isDark ? [7, 11, 28]     : [222, 214, 198];
  const skyGround  = isDark ? [8, 16, 48]     : [237, 230, 215];
  const cobaltMid  = [19, 50, 214];
  const glacierIce = isDark ? [132, 198, 252] : [8, 16, 48];
  const warmCrest  = isDark ? [238, 200, 174] : [235, 100, 56];

  const radius = 1.72;
  const centerY = 0.60 + radius;

  for (let y = 0; y < height; y++) {
    const v = (y + 0.5) / height;
    const by = (y & 7) << 3;
    const row = y * width;

    for (let x = 0; x < width; x++) {
      const u = (x + 0.5) / width;
      const threshold = BAYER_8[by + (x & 7)];

      const dx = (u - 0.5) * 1.16;
      const dy = v - centerY;
      const dist = Math.hypot(dx, dy) - radius;

      let rgb;
      if (dist < 0) {
        const innerRim = Math.exp(dist * 26);
        const innerGlow = clamp01(innerRim * (isDark ? 0.78 : 0.45));
        const isLit = innerGlow > threshold + 0.14;
        rgb = isLit ? (innerRim > 0.76 ? glacierIce : cobaltMid) : deepDome;
      } else {
        const corona = Math.exp(-dist * 13.0);
        const sharpRim = Math.exp(-dist * 38.0);
        const topFade = smoothstep(0.18, 0.48, v);
        const field = clamp01((corona * (isDark ? 0.90 : 0.56) + sharpRim * 0.42) * topFade);

        if (field <= threshold * 0.88) {
          rgb = skyGround;
        } else {
          rgb = cobaltMid;
          const crestEnergy = clamp01(sharpRim * 0.95 + corona * 0.22);
          if (crestEnergy > threshold + 0.34) {
            rgb = warmCrest;
          } else if (corona > threshold + 0.08) {
            rgb = glacierIce;
          }
        }
      }

      const off = (row + x) << 2;
      rgba[off] = rgb[0];
      rgba[off + 1] = rgb[1];
      rgba[off + 2] = rgb[2];
      rgba[off + 3] = 255;
    }
  }

  return toDataUri(width, height, rgba);
}
