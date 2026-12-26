import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const FONTS_DIR = join(__dirname, '..', 'data', 'fonts');

const FONT_SPECS = {
  geist: [
    {
      family: 'Geist',
      file: 'geist.woff2',
      weight: '400 700',
      style: 'normal'
    }
  ],
  serif: [
    {
      family: 'Instrument Serif',
      file: 'instrument-serif-regular.woff2',
      weight: '400',
      style: 'normal'
    },
    {
      family: 'Instrument Serif',
      file: 'instrument-serif-italic.woff2',
      weight: '400',
      style: 'italic'
    }
  ],
  mono: [
    {
      family: 'Geist Mono',
      file: 'geist-mono.woff2',
      weight: '400 700',
      style: 'normal'
    }
  ]
};

const cssCache = new Map();

function buildRule(key) {
  if (cssCache.has(key)) return cssCache.get(key);
  const specs = FONT_SPECS[key];
  if (!specs) {
    throw new Error(`Unknown font family key: "${key}". Expected subset of ["geist", "serif", "mono"].`);
  }
  const rule = specs
    .map((spec) => {
      const b64 = readFileSync(join(FONTS_DIR, spec.file)).toString('base64');
      return (
        `@font-face{font-family:'${spec.family}';font-style:${spec.style};font-weight:${spec.weight};font-display:swap;` +
        `src:url('data:font/woff2;base64,${b64}') format('woff2');}`
      );
    })
    .join('\n');
  cssCache.set(key, rule);
  return rule;
}

/**
 * Returns inline @font-face CSS rules with base64-embedded Latin WOFF2 fonts (zero external URLs).
 *
 * @param {Array<'geist' | 'serif' | 'mono'>} [families=['geist', 'serif', 'mono']]
 * @returns {string}
 */
export function fontFacesCss(families = ['geist', 'serif', 'mono']) {
  const unique = [...new Set(families)];
  return unique.map(buildRule).join('\n');
}
