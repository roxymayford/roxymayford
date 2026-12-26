import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { encodePng, toDataUri } from './lib/png.mjs';
import {
  BAYER_8,
  cardDitherPlate,
  heatmapBackdropPlate,
  heroAbstractBayerPlate,
  horizonDitherPlate,
  portraitDitherPlate
} from './lib/bayer.mjs';
import { project3d, renderMap3d } from './lib/map3d.mjs';
import { computeWiggleStack, renderStreamgraph } from './lib/streamgraph.mjs';
import {
  ALLOWED_PRIVATE_REPOS,
  EXCLUDED_LANGUAGES,
  JUPYTER_WEIGHT,
  MAX_REPO_LANG_BYTES,
  aggregateLanguages
} from './lib/languages.mjs';
import {
  computeActivityStats,
  renderThermalHeatmapRgba
} from './lib/heatmap.mjs';
import { renderAiPipeline } from './lib/ai-pipeline.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const STATIC_SVG_DIR = join(ROOT, 'assets', 'svg');
const LIVE_SVG_DIR = join(ROOT, 'live');
const PORTRAIT_LUMA_PATH = join(__dirname, 'data', 'portrait-luma.json');
const ACTIVITY_PATH = join(__dirname, 'data', 'activity.json');
const GRAPH_PATH = join(ROOT, 'data', 'graph.json');
const HISTORY_PATH = join(ROOT, 'data', 'history.json');
const README_PATH = join(ROOT, 'README.md');

const PNG_SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const DATA_URI_PREFIX = 'data:image/png;base64,';

function assertValidPngBuffer(buf, expectedW, expectedH) {
  assert.ok(Buffer.isBuffer(buf), 'expected PNG Buffer');
  assert.ok(buf.length > 33, 'expected non-empty PNG Buffer');
  assert.deepEqual(buf.subarray(0, 8), PNG_SIG, 'invalid PNG 8-byte signature');
  assert.equal(buf.subarray(12, 16).toString('ascii'), 'IHDR', 'missing IHDR chunk');
  if (expectedW !== undefined) {
    assert.equal(buf.readUInt32BE(16), expectedW, 'IHDR width mismatch');
  }
  if (expectedH !== undefined) {
    assert.equal(buf.readUInt32BE(20), expectedH, 'IHDR height mismatch');
  }
}

function assertValidPngDataUri(uri, expectedW, expectedH) {
  assert.equal(typeof uri, 'string', 'expected string data URI');
  assert.ok(uri.startsWith(DATA_URI_PREFIX), 'must start with data:image/png;base64,');
  const buf = Buffer.from(uri.slice(DATA_URI_PREFIX.length), 'base64');
  assertValidPngBuffer(buf, expectedW, expectedH);
}

// ============================================================================
// 1. scripts/lib/png.mjs
// ============================================================================
test('png.mjs: encodePng writes valid 8-byte signature, IHDR dimensions, and non-empty Buffer', () => {
  const width = 17;
  const height = 11;
  const rgba = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < rgba.length; i += 4) {
    rgba[i] = 19;
    rgba[i + 1] = 50;
    rgba[i + 2] = 214;
    rgba[i + 3] = 255;
  }

  const png = encodePng(width, height, rgba);
  assertValidPngBuffer(png, width, height);

  // Verify IEND terminator chunk at the end
  assert.equal(png.subarray(png.length - 8, png.length - 4).toString('ascii'), 'IEND');
});

test('png.mjs: toDataUri starts with data:image/png;base64, and decodes cleanly', () => {
  const width = 8;
  const height = 6;
  const rgba = new Uint8Array(width * height * 4).fill(255);
  const uri = toDataUri(width, height, rgba);
  assertValidPngDataUri(uri, width, height);
});

test('png.mjs: rejects invalid dimensions or mismatched RGBA byte length', () => {
  assert.throws(() => encodePng(0, 4, new Uint8Array(0)), RangeError);
  assert.throws(() => encodePng(4, 4, new Uint8Array(12)), RangeError);
});

// ============================================================================
// 2. scripts/lib/bayer.mjs
// ============================================================================
test('bayer.mjs: BAYER_8 has 64 finite thresholds strictly in [0, 1)', () => {
  assert.equal(BAYER_8.length, 64);
  const unique = new Set();
  for (let i = 0; i < BAYER_8.length; i++) {
    const v = BAYER_8[i];
    assert.ok(Number.isFinite(v), `BAYER_8[${i}] must be finite`);
    assert.ok(v >= 0 && v < 1, `BAYER_8[${i}] = ${v} out of [0, 1)`);
    unique.add(v);
  }
  assert.equal(unique.size, 64, 'all 64 Bayer thresholds should be distinct');
});

test('bayer.mjs: cardDitherPlate is deterministic and returns valid PNG data URIs (dark & light)', () => {
  for (const theme of ['dark', 'light']) {
    for (const variant of ['hero', 'record', 'card', 'tile', 'comm']) {
      const a = cardDitherPlate(theme, 32, 24, variant);
      const b = cardDitherPlate(theme, 32, 24, variant);
      assert.equal(a, b, `cardDitherPlate(${theme}, ${variant}) must be deterministic`);
      assertValidPngDataUri(a, 32, 24);
    }
  }
  assert.notEqual(
    cardDitherPlate('dark', 32, 24, 'hero'),
    cardDitherPlate('light', 32, 24, 'hero'),
    'dark and light plates should differ'
  );
});

test('bayer.mjs: portraitDitherPlate renders valid deterministic PNG data URIs (dark & light)', () => {
  const portraitLuma = JSON.parse(readFileSync(PORTRAIT_LUMA_PATH, 'utf8'));
  const darkA = portraitDitherPlate('dark', portraitLuma);
  const darkB = portraitDitherPlate('dark', portraitLuma);
  const lightA = portraitDitherPlate('light', portraitLuma);

  assert.equal(darkA, darkB, 'portraitDitherPlate(dark) must be deterministic');
  assert.notEqual(darkA, lightA, 'dark and light portraits should differ');
  assertValidPngDataUri(darkA, portraitLuma.width, portraitLuma.height);
  assertValidPngDataUri(lightA, portraitLuma.width, portraitLuma.height);
});

test('bayer.mjs: heatmapBackdropPlate and horizonDitherPlate return valid PNG data URIs', () => {
  for (const theme of ['dark', 'light']) {
    const hm = heatmapBackdropPlate(theme, 48, 24);
    assertValidPngDataUri(hm, 48, 24);
    assert.equal(hm, heatmapBackdropPlate(theme, 48, 24));

    const hz = horizonDitherPlate(theme, 64, 32);
    assertValidPngDataUri(hz, 64, 32);
    assert.equal(hz, horizonDitherPlate(theme, 64, 32));
  }
});

test('bayer.mjs: heroAbstractBayerPlate is deterministic and returns valid PNG data URIs (desktop & mobile)', () => {
  const deskA = heroAbstractBayerPlate(96, 48, { mobile: false });
  const deskB = heroAbstractBayerPlate(96, 48, { mobile: false });
  const mobA = heroAbstractBayerPlate(64, 56, { mobile: true });
  const mobB = heroAbstractBayerPlate(64, 56, { mobile: true });

  assert.equal(deskA, deskB, 'heroAbstractBayerPlate(desktop) must be deterministic');
  assert.equal(mobA, mobB, 'heroAbstractBayerPlate(mobile) must be deterministic');
  assert.notEqual(deskA, mobA, 'desktop and mobile hero abstract plates should differ');
  assertValidPngDataUri(deskA, 96, 48);
  assertValidPngDataUri(mobA, 64, 56);
});

// ============================================================================
// 3. scripts/lib/languages.mjs
// ============================================================================
test('languages.mjs: excludes vendored/markup/noise languages', () => {
  for (const lang of ['Cython', 'C', 'HTML', 'CSS', 'Dockerfile', 'Shell', 'PLpgSQL']) {
    assert.ok(EXCLUDED_LANGUAGES.has(lang), `expected ${lang} in EXCLUDED_LANGUAGES`);
  }

  const res = aggregateLanguages([
    {
      name: 'mixed-repo',
      languages: [
        { name: 'Cython', size: 900_000 },
        { name: 'C', size: 900_000 },
        { name: 'HTML', size: 500_000 },
        { name: 'CSS', size: 400_000 },
        { name: 'Dockerfile', size: 20_000 },
        { name: 'Shell', size: 30_000 },
        { name: 'PLpgSQL', size: 100_000 },
        { name: 'Rust', size: 250_000 },
        { name: 'TypeScript', size: 250_000 }
      ]
    }
  ]);

  const names = res.items.map((i) => i.name);
  assert.deepEqual(names.sort(), ['Rust', 'TypeScript']);
});

test('languages.mjs: single-repo cap (1_500_000) prevents a 58MB Python repo from exceeding 80%', () => {
  assert.equal(MAX_REPO_LANG_BYTES, 1_500_000);

  const res = aggregateLanguages([
    {
      name: 'giant-ml-repo',
      languages: [{ name: 'Python', size: 58_000_000 }]
    },
    {
      name: 'android-app',
      languages: [{ name: 'Kotlin', size: 420_000 }]
    },
    {
      name: 'web-platform',
      languages: [{ name: 'TypeScript', size: 380_000 }]
    },
    {
      name: 'ssh-client',
      languages: [{ name: 'Rust', size: 320_000 }]
    }
  ]);

  const py = res.items.find((i) => i.name === 'Python');
  assert.ok(py, 'Python should be present');
  assert.equal(py.bytes, 1_500_000, 'Python bytes should be capped at 1,500,000');
  assert.ok(py.pct < 80, `expected Python share < 80%, got ${py.pct}%`);
});

test('languages.mjs: allowedPrivateRepos includes costku, porto-new, LazeGO and excludes other private repos', () => {
  const res = aggregateLanguages(
    [
      {
        name: 'yggdrasil-midgard',
        nameWithOwner: 'roxymayford/yggdrasil-midgard',
        isPrivate: false,
        languages: [{ name: 'Kotlin', size: 500_000 }]
      },
      {
        name: 'costku',
        nameWithOwner: 'roxymayford/costku',
        isPrivate: true,
        languages: [{ name: 'Python', size: 600_000 }]
      },
      {
        name: 'porto-new',
        nameWithOwner: 'roxymayford/porto-new',
        isPrivate: true,
        languages: [{ name: 'TypeScript', size: 300_000 }]
      },
      {
        name: 'LazeGO',
        nameWithOwner: 'Inayasal/LazeGO',
        isPrivate: true,
        languages: [
          { name: 'Dart', size: 400_000 },
          { name: 'Go', size: 200_000 }
        ]
      },
      {
        name: 'Anelinda',
        nameWithOwner: 'roxymayford/Anelinda',
        isPrivate: true,
        languages: [{ name: 'Ruby', size: 900_000 }]
      },
      {
        name: 'nimira',
        nameWithOwner: 'roxymayford/nimira',
        isPrivate: true,
        languages: [{ name: 'Swift', size: 900_000 }]
      }
    ],
    { allowedPrivateRepos: ALLOWED_PRIVATE_REPOS }
  );

  const names = res.items.map((i) => i.name);
  assert.equal(res.analyzedRepos, 4);
  assert.ok(names.includes('Python'), 'costku Python should be included');
  assert.ok(names.includes('TypeScript'), 'porto-new TypeScript should be included');
  assert.ok(names.includes('Dart'), 'Inayasal/LazeGO Dart should be included');
  assert.ok(names.includes('Go'), 'Inayasal/LazeGO Go should be included');
  assert.ok(names.includes('Kotlin'), 'public repo Kotlin should be included');
  assert.ok(!names.includes('Ruby'), 'non-allowlisted private repo Anelinda should be excluded');
  assert.ok(!names.includes('Swift'), 'non-allowlisted private repo nimira should be excluded');
});

test('languages.mjs: Jupyter Notebook damping (0.12) prevents .ipynb plot bloat from dominating', () => {
  assert.equal(JUPYTER_WEIGHT, 0.12);

  const res = aggregateLanguages([
    {
      name: 'notebooks-repo',
      languages: [
        { name: 'Jupyter Notebook', size: 4_000_000 },
        { name: 'Python', size: 600_000 }
      ]
    },
    {
      name: 'web-repo',
      languages: [{ name: 'TypeScript', size: 400_000 }]
    }
  ]);

  const jupyter = res.items.find((i) => i.name === 'Jupyter');
  const python = res.items.find((i) => i.name === 'Python');
  assert.ok(jupyter, 'Jupyter Notebook should normalize to Jupyter');
  assert.ok(python, 'Python should be present');
  assert.equal(jupyter.bytes, Math.round(MAX_REPO_LANG_BYTES * JUPYTER_WEIGHT));
  assert.ok(jupyter.pct < python.pct, `Jupyter (${jupyter.pct}%) must not dominate Python (${python.pct}%)`);
});

test('languages.mjs: empty or noise-only repo list returns safe { items: [] } without throwing or NaN', () => {
  for (const input of [[], null, undefined, [{ name: 'html-only', languages: [{ name: 'HTML', size: 1200 }] }]]) {
    const res = aggregateLanguages(input);
    assert.deepEqual(res.items, []);
    assert.ok(Number.isFinite(res.totalWeightedBytes));
    assert.ok(!Number.isNaN(res.totalWeightedBytes));
  }
});

test('languages.mjs: percentages sum cleanly to 100.0 within +-0.2 tolerance', () => {
  const res = aggregateLanguages([
    { name: 'r1', languages: [{ name: 'Python', size: 512_345 }, { name: 'TypeScript', size: 333_333 }] },
    { name: 'r2', languages: [{ name: 'Rust', size: 222_222 }, { name: 'Kotlin', size: 177_777 }] },
    { name: 'r3', languages: [{ name: 'Dart', size: 111_111 }, { name: 'Solidity', size: 77_777 }, { name: 'Go', size: 12_345 }] }
  ], { maxItems: 6 });

  const sum = res.items.reduce((acc, i) => acc + i.pct, 0);
  assert.ok(Math.abs(sum - 100.0) <= 0.2, `expected pct sum ~100.0, got ${sum}`);
  for (const item of res.items) {
    assert.ok(Number.isFinite(item.pct) && !Number.isNaN(item.pct));
  }
});

// ============================================================================
// 4. scripts/lib/heatmap.mjs
// ============================================================================
test('heatmap.mjs: computeActivityStats accurately calculates total, activeDays, bestStreak, currentStreak, peakDay', () => {
  const days = [
    { date: '2026-01-01', count: 3 },
    { date: '2026-01-02', count: 5 },
    { date: '2026-01-03', count: 12 },
    { date: '2026-01-04', count: 1 },
    { date: '2026-01-05', count: 0 },
    { date: '2026-01-06', count: 4 },
    { date: '2026-01-07', count: 2 },
    { date: '2026-01-08', count: 0 } // today still 0 -> currentStreak counts trailing 2 days ending yesterday
  ];

  const stats = computeActivityStats(days);
  assert.equal(stats.total, 27);
  assert.equal(stats.activeDays, 6);
  assert.equal(stats.bestStreak, 4);
  assert.equal(stats.currentStreak, 2);
  assert.deepEqual(stats.peakDay, { date: '2026-01-03', count: 12 });
});

test('heatmap.mjs: empty and all-zero days return safe zeroed stats with peakDay null', () => {
  const expected = {
    total: 0,
    activeDays: 0,
    bestStreak: 0,
    currentStreak: 0,
    peakDay: null
  };

  assert.deepEqual(computeActivityStats([]), expected);
  assert.deepEqual(computeActivityStats(null), expected);
  assert.deepEqual(
    computeActivityStats([
      { date: '2026-02-01', count: 0 },
      { date: '2026-02-02', count: 0 }
    ]),
    expected
  );
});

test('heatmap.mjs: renderThermalHeatmapRgba renders valid RGBA Uint8ClampedArray for 52w and 16w in dark and light', () => {
  const activity = JSON.parse(readFileSync(ACTIVITY_PATH, 'utf8'));

  for (const range of ['52w', '16w']) {
    for (const theme of ['dark', 'light']) {
      const hm = renderThermalHeatmapRgba(activity.days, { range, theme });
      assert.ok(hm.width > 0 && hm.height > 0, `invalid dimensions for ${range}/${theme}`);
      assert.ok(hm.rgba instanceof Uint8ClampedArray, 'rgba must be Uint8ClampedArray');
      assert.equal(hm.rgba.length, hm.width * hm.height * 4, 'rgba byte length mismatch');
      assert.equal(hm.rows, 7);
      assert.ok(hm.cols >= (range === '16w' ? 1 : 50), `unexpected cols=${hm.cols} for ${range}`);
      // Sample alpha pixels are opaque
      assert.equal(hm.rgba[3], 255);
      assert.equal(hm.rgba[hm.rgba.length - 1], 255);
    }
  }
});

// ============================================================================
// 4B. scripts/lib/map3d.mjs
// ============================================================================
test('map3d.mjs: project3d computes accurate perspective projection and handles yaw/pitch', () => {
  const origin = project3d([0, 0, 0], 0, 0.48, 400, 190);
  assert.equal(origin.x, 400);
  assert.equal(origin.y, 190);
  assert.equal(origin.s, 1);
  assert.equal(origin.depth, 0);

  const shifted = project3d([100, 0, 0], 0, 0.48, 400, 190);
  assert.ok(shifted.x > 400, 'positive x should project right of center at yaw=0');
  assert.equal(shifted.y, 190);

  const nearer = project3d([0, 0, -100], 0, 0, 400, 190);
  const farther = project3d([0, 0, 100], 0, 0, 400, 190);
  assert.ok(nearer.s > farther.s, 'closer z should have larger perspective scale');

  const rotated = project3d([100, 0, 0], Math.PI / 2, 0, 400, 190);
  assert.ok(Math.abs(rotated.x - 400) < 1e-6, '90deg yaw maps +x onto depth axis');
  assert.ok(rotated.depth > 99, '90deg yaw moves +x into positive depth');
});

test('map3d.mjs: renderMap3d outputs valid SVG with yaw animation, failure red frame, and zero internal names', () => {
  const graphData = JSON.parse(readFileSync(GRAPH_PATH, 'utf8'));

  for (const theme of ['dark', 'light']) {
    for (const mobile of [false, true]) {
      const svg = renderMap3d(theme, mobile, graphData);
      assert.ok(svg.startsWith('<svg '), 'renderMap3d must start with <svg ');
      assert.ok(svg.trim().endsWith('</svg>'), 'renderMap3d must end with </svg>');
      assert.ok(svg.includes('<animateTransform'), 'renderMap3d must include SMIL yaw <animateTransform>');
      assert.ok(!/\bNaN\b/.test(svg), 'renderMap3d must not contain NaN');
      assert.ok(!/lazego|kantin|viktor/i.test(svg), 'renderMap3d must not contain internal/non-anonymized names');
    }
  }

  const failingGraph = {
    ...graphData,
    nodes: graphData.nodes.map((n, idx) => (idx === 1 ? { ...n, status: 'failed' } : n))
  };
  const failSvg = renderMap3d('dark', false, failingGraph);
  assert.ok(failSvg.includes('#FF2A52'), 'failing node must render red failure frame (#FF2A52)');
  assert.ok(failSvg.includes('FAILURE DETECTED'), 'failing graph must report FAILURE DETECTED');
});

// ============================================================================
// 4C. scripts/lib/streamgraph.mjs
// ============================================================================
test('streamgraph.mjs: computeWiggleStack produces centered stacked layers without NaN', () => {
  const history = JSON.parse(readFileSync(HISTORY_PATH, 'utf8'));
  const flowIds = history.flows.map((f) => f.id);
  const stack = computeWiggleStack(history.weeks, flowIds);

  assert.equal(stack.layers.length, flowIds.length);
  assert.ok(stack.maxY > stack.minY, 'expected positive vertical span');
  assert.ok(Math.abs((stack.minY + stack.maxY) / 2) < 1e-6, 'wiggle stack should be centered around 0');
  for (const layer of stack.layers) {
    assert.equal(layer.points.length, history.weeks.length);
    for (const [lo, hi] of layer.points) {
      assert.ok(Number.isFinite(lo) && Number.isFinite(hi), 'stack coords must be finite');
      assert.ok(hi >= lo, 'upper edge must be >= lower edge');
    }
  }

  const emptyStack = computeWiggleStack([], []);
  assert.deepEqual(emptyStack, { layers: [], minY: 0, maxY: 0 });
});

test('streamgraph.mjs: renderStreamgraph emits smooth cubic curves, red failure dot, and safe <2 weeks fallback', () => {
  const history = JSON.parse(readFileSync(HISTORY_PATH, 'utf8'));

  for (const theme of ['dark', 'light']) {
    for (const mobile of [false, true]) {
      const svg = renderStreamgraph(theme, mobile, history);
      assert.ok(svg.startsWith('<svg '), 'renderStreamgraph must start with <svg ');
      assert.ok(svg.trim().endsWith('</svg>'), 'renderStreamgraph must end with </svg>');
      assert.ok(/<path d="M[^"]*C[^"]*"/.test(svg), 'renderStreamgraph must emit smooth cubic B-spline curves');
      assert.ok(!/\bNaN\b/.test(svg), 'renderStreamgraph must not contain NaN');
    }
  }

  const failedHistory = {
    ...history,
    weeks: history.weeks.map((w, idx) => (idx === 2 ? { ...w, failed: true } : w))
  };
  const failSvg = renderStreamgraph('dark', false, failedHistory);
  assert.ok(
    /<circle[^>]*fill="#FF2A52"/.test(failSvg),
    'week with failed:true must render #FF2A52 failure marker dot'
  );

  for (const shortWeeks of [[], [history.weeks[0]]]) {
    const fallbackSvg = renderStreamgraph('dark', false, { ...history, weeks: shortWeeks });
    assert.ok(fallbackSvg.startsWith('<svg '), 'fallback must still be valid SVG');
    assert.ok(!/\bNaN\b/.test(fallbackSvg), 'fallback with <2 weeks must not contain NaN');
    assert.ok(!/\bundefined\b/.test(fallbackSvg), 'fallback with <2 weeks must not contain undefined');
    assert.ok(fallbackSvg.includes('AWAITING'), 'fallback should render awaiting message');
  }
});

// ============================================================================
// 5. Face-Free, GitHub-Android Safety & SVG Integrity Audit (All 44 SVGs)
// ============================================================================
test('Face-free & GitHub-Android safety: zero hero masks/portraits, zero record portraits, zero leftover header/loadout SVGs', () => {
  const staticNames = readdirSync(STATIC_SVG_DIR).filter((f) => f.endsWith('.svg'));
  const leftover = staticNames.filter((f) => f.startsWith('header-') || f.startsWith('loadout-'));
  assert.deepEqual(leftover, [], `unexpected leftover obsolete SVGs: ${leftover.join(', ')}`);

  for (const heroName of ['hero-dark.svg', 'hero-light.svg', 'hero-dark-mobile.svg', 'hero-light-mobile.svg']) {
    const content = readFileSync(join(STATIC_SVG_DIR, heroName), 'utf8');
    assert.ok(!/<mask\b/i.test(content), `${heroName} must contain ZERO <mask> tags (GitHub Android safety)`);
    assert.ok(!/portrait-luma|hero-luma/i.test(content), `${heroName} must contain ZERO portrait-luma/hero-luma references`);
  }

  for (const recName of ['record-dark.svg', 'record-light.svg', 'record-dark-mobile.svg', 'record-light-mobile.svg']) {
    const content = readFileSync(join(LIVE_SVG_DIR, recName), 'utf8');
    const images = content.match(/<image\b/gi) || [];
    assert.equal(images.length, 1, `${recName} must have only 1 background Bayer <image> (no portrait), got ${images.length}`);
  }

  for (const mapName of ['map3d-dark.svg', 'map3d-light.svg', 'map3d-dark-mobile.svg', 'map3d-light-mobile.svg']) {
    const content = readFileSync(join(STATIC_SVG_DIR, mapName), 'utf8');
    assert.ok(!/lazego|kantin|viktor/i.test(content), `${mapName} must not contain internal/non-anonymized names`);
  }
});

test('ai-pipeline.mjs: renders animated aerodynamic RAG, Guardrails, and LoRA volcanic strata SVG', () => {
  for (const theme of ['dark', 'light']) {
    for (const mobile of [false, true]) {
      const svg = renderAiPipeline(theme, mobile);
      assert.ok(svg.startsWith('<svg '), 'must start with <svg');
      assert.ok(svg.trimEnd().endsWith('</svg>'), 'must end with </svg>');
      assert.ok(svg.includes('EMBEDDING'), 'missing EMBEDDING stage');
      assert.ok(svg.includes('RAG'), 'missing RAG stage');
      assert.ok(svg.includes('SYS PROMPT'), 'missing SYS PROMPT stage');
      assert.ok(svg.includes('GUARDRAILS'), 'missing GUARDRAILS stage');
      assert.ok(svg.includes('LoRA'), 'missing LoRA fine-tuning stage');
      assert.ok(svg.includes('stroke-dashoffset'), 'missing aerodynamic animated streamlines');
      assert.ok(svg.includes('<animateMotion'), 'missing animated flow packets');
      assert.ok(!/<mask\b/i.test(svg), 'must not use <mask> (GitHub Android safety)');
      assert.ok(!/\bNaN\b/.test(svg), 'must not contain NaN');
      assert.ok(!/\bundefined\b/.test(svg), 'must not contain undefined');
      assert.ok(Buffer.byteLength(svg, 'utf8') < 220 * 1024, 'must stay under 220 KB');
    }
  }
});

test('SVG Integrity & GitHub Camo Audit across all 48 generated SVGs', () => {
  const staticFiles = readdirSync(STATIC_SVG_DIR)
    .filter((f) => f.endsWith('.svg'))
    .sort()
    .map((f) => join(STATIC_SVG_DIR, f));
  const liveFiles = readdirSync(LIVE_SVG_DIR)
    .filter((f) => f.endsWith('.svg'))
    .sort()
    .map((f) => join(LIVE_SVG_DIR, f));

  const allFiles = [...staticFiles, ...liveFiles];
  assert.equal(staticFiles.length, 32, `expected 32 static SVGs, got ${staticFiles.length}`);
  assert.equal(liveFiles.length, 16, `expected 16 live SVGs, got ${liveFiles.length}`);
  assert.equal(allFiles.length, 48, `expected 48 total SVGs, got ${allFiles.length}`);

  const MAX_BYTES = 300 * 1024;
  const externalHrefRe = /(?:xlink:)?href\s*=\s*["']\s*https?:\/\//i;
  const externalUrlRe = /url\(\s*["']?\s*https?:\/\//i;
  const nanRe = /\bNaN\b/;
  const undefRe = /\bundefined\b/;

  for (const filePath of allFiles) {
    const size = statSync(filePath).size;
    assert.ok(size > 0 && size < MAX_BYTES, `${filePath} size ${size} bytes exceeds 300 KB limit`);

    const content = readFileSync(filePath, 'utf8').trim();
    assert.ok(content.startsWith('<svg '), `${filePath} must start with <svg `);
    assert.ok(content.endsWith('</svg>'), `${filePath} must end with </svg>`);
    assert.ok(/<title>[^<]+<\/title>/.test(content), `${filePath} missing non-empty <title>`);
    assert.ok(/aria-label="[^"]+"/.test(content), `${filePath} missing aria-label`);

    assert.ok(!/<script\b/i.test(content), `${filePath} must not contain <script>`);
    assert.ok(!/javascript:/i.test(content), `${filePath} must not contain javascript:`);
    assert.ok(!externalHrefRe.test(content), `${filePath} contains external http(s) href`);
    assert.ok(!externalUrlRe.test(content), `${filePath} contains external http(s) url(...)`);

    assert.ok(!nanRe.test(content), `${filePath} contains NaN`);
    assert.ok(!undefRe.test(content), `${filePath} contains undefined`);
  }
});

test('README.md contains <picture> dark/light/mobile media queries and all 4 Comms URLs', () => {
  const readme = readFileSync(README_PATH, 'utf8');
  assert.ok(readme.includes('<picture>'), 'README.md missing <picture>');
  assert.ok(readme.includes('prefers-color-scheme: dark'), 'README.md missing prefers-color-scheme: dark');
  assert.ok(readme.includes('min-width: 1012px'), 'README.md missing min-width: 1012px');

  const requiredUrls = [
    'https://raihanmeilano.vercel.app',
    'https://www.linkedin.com/in/raihan-shandi-adrida-meilano-b13238335/',
    'https://www.instagram.com/raihanmeilanoo/',
    'mailto:raihan.s.a.meilano@gmail.com'
  ];
  for (const url of requiredUrls) {
    assert.ok(readme.includes(url), `README.md missing required Comms URL: ${url}`);
  }
  assert.ok(readme.includes('@raihanmeilanoo'), 'README.md missing @raihanmeilanoo');
});
