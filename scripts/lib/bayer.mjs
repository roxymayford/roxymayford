import { toDataUri } from './png.mjs';

// Classic 8x8 Bayer ordered dithering threshold matrix normalized to [0, 1)
// Exact match with porto-new/src/utils/ditherPoster.ts & GlobalAtmosphere.tsx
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

// Exact GLSL hash / value noise / 4-octave rotated FBM from porto-new/src/components/fx/GlobalAtmosphere.tsx
function hash2(px, py) {
  const d = px * 127.1 + py * 311.7;
  const s = Math.sin(d) * 43758.5453123;
  return s - Math.floor(s);
}

function valueNoise(px, py) {
  const ix = Math.floor(px);
  const iy = Math.floor(py);
  const fx = px - ix;
  const fy = py - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy);
  const b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1);
  const d = hash2(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

export function fbm(px, py) {
  let v = 0;
  let a = 0.5;
  let x = px;
  let y = py;
  for (let i = 0; i < 4; i++) {
    v += a * valueNoise(x, y);
    const nx = (0.80 * x - 0.60 * y) * 2.04 + 1.7;
    const ny = (0.60 * x + 0.80 * y) * 2.04 + 9.2;
    x = nx;
    y = ny;
    a *= 0.5;
  }
  return v;
}

// Exact RGB mood presets from porto-new/src/components/fx/GlobalAtmosphere.tsx & ditherPoster.ts
export const MOODS = {
  // Hero: pure Electric Cobalt + Warm Dusk Sand (zero black)
  hero:          { a: [19, 50, 214],  b: [174, 159, 134], scale: 1.45 },
  // About / Dossier: Deep Royal Cobalt + Velvet Dusk Sand (>7.8:1 white text contrast)
  about:         { a: [8, 19, 88],    b: [88, 70, 64],    scale: 1.28 },
  // Stack / Loadout: Deep Royal Cobalt + Electric Cobalt
  stack:         { a: [8, 19, 91],    b: [29, 68, 177],   scale: 1.24 },
  // Languages: Deep Cobalt + Velvet Dusk Sand
  languages:     { a: [8, 20, 93],    b: [90, 71, 63],    scale: 1.30 },
  // Activity / Heatmap: Midnight Cobalt + Deep Electric Cobalt
  activity:      { a: [6, 15, 75],    b: [27, 60, 163],   scale: 1.23 },
  // Footer sky: Deep Night Cobalt + Royal Horizon Cobalt
  footer:        { a: [6, 14, 68],    b: [24, 56, 157],   scale: 1.22 },
  // Mini-posters matching porto-new POSTER_THEMES (540e.jpg)
  emberPoster:   { a: [16, 11, 13],   b: [235, 100, 56],  scale: 1.35 },
  bonePoster:    { a: [10, 15, 30],   b: [237, 230, 215], scale: 1.35 },
  cobaltPoster:  { a: [15, 37, 168],  b: [232, 180, 154], scale: 1.35 },
  glacierPoster: { a: [8, 20, 66],    b: [154, 197, 240], scale: 1.35 }
};

/**
 * Computes raw RGBA full-bleed 2-color FBM 8x8 Bayer ordered-dither buffer matching
 * porto-new/src/components/fx/GlobalAtmosphere.tsx edge-to-edge.
 */
export function renderFbmBayerRgba(moodName, width, height, { seed = 0, scale } = {}) {
  const mood = MOODS[moodName] || MOODS.stack;
  const sc = scale ?? mood.scale;
  const colA = mood.a;
  const colB = mood.b;
  const asp = width / Math.max(1, height);
  const rgba = new Uint8Array(width * height * 4);

  const ox = seed * 1.37 + 0.42;
  const oy = seed * 0.91 - 0.28;

  for (let y = 0; y < height; y++) {
    const uvY = (y + 0.5) / height;
    const py = (uvY - 0.5);
    const by = (y & 7) << 3;
    const row = y * width;

    for (let x = 0; x < width; x++) {
      const uvX = (x + 0.5) / width;
      const px = (uvX - 0.5) * asp;

      const qx = px * sc + ox;
      const qy = py * sc + oy;
      const n1 = fbm(qx, qy);
      const n2 = fbm(qx + n1 * 1.55 - 0.14, qy + n1 * 1.25 + 0.22);

      const wave = n2 * 0.90 + (uvX * 0.34 - uvY * 0.32) + Math.sin(seed * 1.2) * 0.08;
      const field = smoothstep(0.16, 0.85, wave);

      const b = BAYER_8[by + (x & 7)];
      const jitter = hash2(x, y) * 0.14 - 0.07;
      const threshold = clamp01(b + jitter);

      const rgb = field > threshold ? colB : colA;
      const off = (row + x) << 2;
      rgba[off] = rgb[0];
      rgba[off + 1] = rgb[1];
      rgba[off + 2] = rgb[2];
      rgba[off + 3] = 255;
    }
  }

  return rgba;
}

/**
 * Full-bleed 2-color FBM 8x8 Bayer ordered-dither PNG data URI.
 */
export function fbmBayerPlate(moodName, width, height, opts = {}) {
  const rgba = renderFbmBayerRgba(moodName, width, height, opts);
  return toDataUri(width, height, rgba);
}

/**
 * Pure abstract atmospheric sky + subtle rectilinear skyline silhouette in 2-color 1-bit
 * 8x8 Bayer ordered dither: Electric Cobalt (#1332D6) + Warm Dusk Sand (#AE9F86), zero black,
 * zero human face/portrait, with a calm Electric Cobalt lower-center reading anchor for the
 * monumental Instrument Serif title.
 *
 * @param {number} width
 * @param {number} height
 * @param {{ mobile?: boolean }} [opts]
 * @returns {string} PNG data URI
 */
export function heroAbstractBayerPlate(width, height, { mobile = false } = {}) {
  const colA = MOODS.hero.a; // Electric Cobalt #1332D6
  const colB = MOODS.hero.b; // Warm Dusk Sand #AE9F86
  const rgba = new Uint8Array(width * height * 4);
  const asp = width / Math.max(1, height);

  // Subtle architectural rectilinear skyline silhouettes across upper-mid third
  // [uCenter, halfWidth, topV, baseV, strength]
  const towers = mobile
    ? [
        [0.09, 0.055, 0.30, 0.62, 0.34],
        [0.19, 0.038, 0.24, 0.62, 0.40],
        [0.27, 0.044, 0.36, 0.62, 0.28],
        [0.37, 0.026, 0.29, 0.60, 0.22],
        [0.64, 0.030, 0.27, 0.60, 0.24],
        [0.74, 0.048, 0.33, 0.62, 0.32],
        [0.83, 0.036, 0.22, 0.62, 0.42],
        [0.92, 0.052, 0.31, 0.62, 0.35]
      ]
    : [
        [0.06, 0.036, 0.28, 0.60, 0.36],
        [0.12, 0.026, 0.20, 0.60, 0.44],
        [0.17, 0.032, 0.34, 0.60, 0.30],
        [0.24, 0.022, 0.25, 0.59, 0.34],
        [0.30, 0.028, 0.38, 0.59, 0.24],
        [0.69, 0.024, 0.36, 0.59, 0.25],
        [0.76, 0.030, 0.23, 0.60, 0.36],
        [0.82, 0.022, 0.31, 0.60, 0.30],
        [0.88, 0.034, 0.19, 0.60, 0.44],
        [0.95, 0.038, 0.30, 0.60, 0.34]
      ];

  for (let y = 0; y < height; y++) {
    const v = (y + 0.5) / height;
    const py = v - 0.5;
    const by = (y & 7) << 3;
    const row = y * width;

    // Warm atmospheric glow strongest in upper sky, receding gently into lower reading anchor
    const skySweep = 1 - smoothstep(0.14, 0.78, v);
    const horizonPlane =
      Math.exp(-Math.pow((v - 0.54) / 0.055, 2)) * 0.18 +
      Math.exp(-Math.pow((v - 0.60) / 0.028, 2)) * 0.12;
    const lowerBand = smoothstep(mobile ? 0.46 : 0.38, mobile ? 0.84 : 0.78, v);

    for (let x = 0; x < width; x++) {
      const u = (x + 0.5) / width;
      const px = (u - 0.5) * asp;

      // Flowing 4-octave FBM atmospheric sky waves
      const qx = px * 1.42 + 0.58;
      const qy = py * 1.42 - 0.24;
      const n1 = fbm(qx, qy);
      const n2 = fbm(qx + n1 * 1.55 - 0.14, qy + n1 * 1.25 + 0.22);
      const wave = n2 * 0.78 + n1 * 0.18 + (u * 0.18 - v * 0.24);
      let field = smoothstep(0.18, 0.84, wave) * (0.48 + 0.46 * skySweep) + horizonPlane;

      // Architectural rectilinear skyline silhouettes fading across upper-mid third
      for (let ti = 0; ti < towers.length; ti++) {
        const [uc, hw, tv, bv, str] = towers[ti];
        const dx = Math.abs(u - uc);
        if (dx <= hw && v >= tv && v <= bv) {
          const vFade = smoothstep(bv, tv + 0.05, v);
          const edgeRim = dx > hw - (mobile ? 0.008 : 0.005) ? 0.08 : 0;
          field -= str * vFade;
          field += edgeRim;
        }
      }

      // Calm deep Electric Cobalt lower-center reading anchor for monumental white serif title
      const centerX = 1 - smoothstep(0.14, 0.52, Math.abs(u - 0.5));
      const titleAnchor = lowerBand * (0.34 + 0.46 * centerX);
      // Slight top-edge calm band so top-left tag & top-right pill sit crisply
      const topCalm = (1 - smoothstep(0.0, 0.16, v)) * 0.16;

      field = clamp01(field - titleAnchor - topCalm);

      const b = BAYER_8[by + (x & 7)];
      const jitter = hash2(x, y) * 0.12 - 0.06;
      const threshold = clamp01(b + jitter);

      const rgb = field > threshold ? colB : colA;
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
 * Renders the full-bleed Hero portrait + Jakarta skyline in pure 2-color 1-bit Bayer dither:
 * Electric Cobalt (#1332D6) + Warm Dusk Sand (#AE9F86), zero black, with deep Electric Cobalt
 * lower chest anchor so monumental white Instrument Serif title pops cleanly (matches 1e78.jpg).
 *
 * @param {{ width: number, height: number, lumaBase64: string }} heroLuma
 * @returns {string} PNG data URI
 */
export function heroPortraitBayerPlate(heroLuma) {
  const { width, height, lumaBase64 } = heroLuma;
  const luma = Buffer.from(lumaBase64, 'base64');
  if (luma.length !== width * height) {
    throw new RangeError(`Expected ${width * height} luma bytes, got ${luma.length}`);
  }

  const colA = MOODS.hero.a; // Electric Cobalt #1332D6
  const colB = MOODS.hero.b; // Warm Dusk Sand #AE9F86
  const rgba = new Uint8Array(width * height * 4);
  const asp = width / Math.max(1, height);

  for (let y = 0; y < height; y++) {
    const v = (y + 0.5) / height;
    const by = (y & 7) << 3;
    const row = y * width;

    // Gentle lower-center Electric Cobalt anchor so white Instrument Serif title reads crisply
    const lowerBand = smoothstep(0.56, 0.90, v);

    for (let x = 0; x < width; x++) {
      const u = (x + 0.5) / width;
      const idx = row + x;
      const rawLum = luma[idx] / 255;

      // Subtle living FBM shimmer matching GlobalAtmosphere.tsx
      const qx = (u - 0.5) * asp * 1.45;
      const qy = (v - 0.5) * 1.45;
      const n1 = fbm(qx, qy);
      const n2 = fbm(qx + n1 * 1.2, qy + n1 * 1.0);
      const shimmer = (n2 - 0.48) * 0.16 + (n1 - 0.50) * 0.08;

      // Darken lower-center title band into solid Electric Cobalt while keeping skyline edges alive
      const centerX = 1 - smoothstep(0.18, 0.52, Math.abs(u - 0.5));
      const titleAnchor = lowerBand * (0.48 + 0.34 * centerX);

      const field = clamp01(rawLum * 0.94 + shimmer - titleAnchor);
      const b = BAYER_8[by + (x & 7)];
      const jitter = hash2(x, y) * 0.16 - 0.08;
      const threshold = clamp01(b + jitter);

      const rgb = field > threshold ? colB : colA;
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
 * Backward-compatible card dither plate delegating to the full-bleed FBM Bayer engine.
 */
const VARIANT_TO_MOOD = {
  hero:   { mood: 'hero',      seed: 0.4 },
  record: { mood: 'about',     seed: 1.2 },
  card:   { mood: 'stack',     seed: 2.1 },
  tile:   { mood: 'languages', seed: 3.3 },
  comm:   { mood: 'activity',  seed: 4.5 }
};

export function cardDitherPlate(theme, width, height, variant = 'hero') {
  const cfg = VARIANT_TO_MOOD[variant] || VARIANT_TO_MOOD.card;
  // Slightly different phase on light vs dark keeps deterministic variant distinction
  const seed = theme === 'light' ? cfg.seed + 0.35 : cfg.seed;
  return fbmBayerPlate(cfg.mood, width, height, { seed });
}

/**
 * Renders pre-extracted grayscale portrait luma data via 2-color 8x8 Bayer ordered dithering
 * matching porto-new AboutSection's PortraitCollage (deep cobalt shadows + warm archival light).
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
  const darkRgb  = theme === 'light' ? [10, 16, 38] : [8, 17, 52];
  const midRgb   = [19, 50, 214];
  const lightRgb = theme === 'light' ? [232, 180, 154] : [236, 232, 223];

  for (let y = 0; y < height; y++) {
    const by = (y & 7) << 3;
    const row = y * width;
    for (let x = 0; x < width; x++) {
      const idx = row + x;
      const raw = luma[idx] / 255;
      const contrast = clamp01((raw - 0.5) * 1.18 + 0.52);
      const boosted = 0.12 + contrast * 0.78;
      const threshold = BAYER_8[by + (x & 7)];

      let rgb;
      if (boosted < 0.45) {
        rgb = (boosted / 0.45) > threshold ? midRgb : darkRgb;
      } else {
        rgb = ((boosted - 0.45) / 0.55) > threshold ? lightRgb : midRgb;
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
 * Generates a smoked neutral 8x8 Bayer stipple plate over the Cobalt FBM atmosphere,
 * matching getHeatmapDitherPlate() in porto-new/src/utils/ditherPoster.ts.
 */
export function heatmapBackdropPlate(theme, width, height) {
  const rgba = renderFbmBayerRgba('activity', width, height, { seed: theme === 'light' ? 2.8 : 2.4 });
  const smokeGray = [132, 138, 150];
  const ashGray = [188, 194, 206];
  const veil = [22, 25, 34];

  for (let y = 0; y < height; y++) {
    const v = (y + 0.5) / height;
    const by = (y & 7) << 3;
    const row = y * width;

    for (let x = 0; x < width; x++) {
      const u = (x + 0.5) / width;
      const threshold = BAYER_8[by + (x & 7)];
      const off = (row + x) << 2;

      // Apply subtle 0.42 dark stage veil matching bg-[#161922]/42 in ThermalContributionHeatmap.tsx
      let r = rgba[off] * 0.58 + veil[0] * 0.42;
      let g = rgba[off + 1] * 0.58 + veil[1] * 0.42;
      let b = rgba[off + 2] * 0.58 + veil[2] * 0.42;

      const cx = (u - 0.5) * 1.25;
      const cy = (v - 0.5) * 1.15;
      const radial = smoothstep(0.14, 0.94, Math.hypot(cx, cy));
      const drift = Math.sin(u * 5.2 + v * 3.4) * 0.08 + Math.cos(u * 3.0 - v * 4.8) * 0.06;

      const midField = clamp01(0.28 + radial * 0.50 + drift);
      const ashField = clamp01((radial - 0.28) * 0.56 + drift * 0.35);

      if (ashField > threshold + 0.14) {
        const a = 74 / 255;
        r = r * (1 - a) + ashGray[0] * a;
        g = g * (1 - a) + ashGray[1] * a;
        b = b * (1 - a) + ashGray[2] * a;
      } else if (midField > threshold) {
        const a = 56 / 255;
        r = r * (1 - a) + smokeGray[0] * a;
        g = g * (1 - a) + smokeGray[1] * a;
        b = b * (1 - a) + smokeGray[2] * a;
      }

      rgba[off] = Math.round(r);
      rgba[off + 1] = Math.round(g);
      rgba[off + 2] = Math.round(b);
      rgba[off + 3] = 255;
    }
  }

  return toDataUri(width, height, rgba);
}

/**
 * Generates the exact Rising Planetary Horizon 8x8 Bayer ordered-dither plate from
 * porto-new/src/utils/ditherPoster.ts (getHorizonDitherPlate) composited seamlessly over
 * the full-bleed FOOTER_MOOD Cobalt FBM Bayer sky (matches Screenshot 5 3ae9.jpg 100%).
 *
 * @param {'dark' | 'light'} theme
 * @param {number} width
 * @param {number} height
 * @param {{ mobile?: boolean }} [opts]
 * @returns {string} PNG data URI
 */
export function horizonDitherPlate(theme, width, height, { mobile = false } = {}) {
  // Base sky: full-bleed FOOTER_MOOD Cobalt FBM Bayer dither
  const rgba = renderFbmBayerRgba('footer', width, height, { seed: theme === 'light' ? 5.9 : 5.5 });

  const deepDome   = [7, 11, 28];       // #070B1C — deep obsidian night planetary dome
  const cobaltMid  = [19, 50, 214];     // #1332D6 — signature Electric Cobalt halo
  const glacierIce = [132, 198, 252];   // #84C6FC — luminous horizon atmosphere
  const warmCrest  = [238, 200, 174];   // #EEC8AE — warm dusk crest rim

  const radius = mobile ? 1.55 : 1.72;
  const centerY = (mobile ? 0.56 : 0.58) + radius;

  for (let y = 0; y < height; y++) {
    const v = (y + 0.5) / height;
    const by = (y & 7) << 3;
    const row = y * width;

    for (let x = 0; x < width; x++) {
      const u = (x + 0.5) / width;
      const threshold = BAYER_8[by + (x & 7)];

      const dx = (u - 0.5) * (mobile ? 0.82 : 1.16);
      const dy = v - centerY;
      const dist = Math.hypot(dx, dy) - radius;
      const off = (row + x) << 2;

      if (dist < 0) {
        // Inside planetary dome: deep obsidian body + crisp Glacier/Cobalt rim bounce
        const innerRim = Math.exp(dist * (mobile ? 24 : 26));
        const innerGlow = clamp01(innerRim * 0.78);
        const isLit = innerGlow > threshold + 0.14;
        const rgb = isLit ? (innerRim > 0.76 ? glacierIce : cobaltMid) : deepDome;
        rgba[off] = rgb[0];
        rgba[off + 1] = rgb[1];
        rgba[off + 2] = rgb[2];
        rgba[off + 3] = 255;
      } else {
        // Luminous Bayer corona hugging the curved horizon rim, fading into FBM Cobalt sky
        const corona = Math.exp(-dist * (mobile ? 11.5 : 13.0));
        const sharpRim = Math.exp(-dist * (mobile ? 34 : 38));
        const topFade = smoothstep(0.18, 0.46, v);
        const field = clamp01((corona * 0.92 + sharpRim * 0.44) * topFade);

        if (field > threshold * 0.86) {
          let rgb = cobaltMid;
          const crestEnergy = clamp01(sharpRim * 0.95 + corona * 0.24);
          if (crestEnergy > threshold + 0.32) {
            rgb = warmCrest;
          } else if (corona > threshold + 0.08) {
            rgb = glacierIce;
          }
          rgba[off] = rgb[0];
          rgba[off + 1] = rgb[1];
          rgba[off + 2] = rgb[2];
          rgba[off + 3] = 255;
        }
      }
    }
  }

  return toDataUri(width, height, rgba);
}
