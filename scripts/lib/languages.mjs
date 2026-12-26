// Most Used Languages aggregator with noise filtering, single-repo cap,
// Jupyter Notebook damping, and porto-new palette mapping.

export const EXCLUDED_LANGUAGES = new Set([
  'Cython',
  'C',
  'HTML',
  'CSS',
  'SCSS',
  'Dockerfile',
  'Shell',
  'PLpgSQL',
  'Makefile',
  'Batchfile',
  'PowerShell'
]);

const EXCLUDED_LOWER = new Set(
  Array.from(EXCLUDED_LANGUAGES, (lang) => lang.toLowerCase())
);

export const MAX_REPO_LANG_BYTES = 1_500_000;
export const JUPYTER_WEIGHT = 0.12;

export const ALLOWED_PRIVATE_REPOS = new Set([
  'roxymayford/costku',
  'costku',
  'roxymayford/porto-new',
  'porto-new',
  'inayasal/lazego',
  'lazego'
]);

export const LANGUAGE_PALETTE = {
  dark: [
    '#5AB9FC',
    '#E8B49A',
    '#1332D6',
    '#EB6438',
    '#C9DAFF',
    '#F6B55E',
    '#8A92A3'
  ],
  light: [
    '#1332D6',
    '#EB6438',
    '#0F4C81',
    '#B86B27',
    '#2B59C3',
    '#4F5D75',
    '#7A8296'
  ]
};

function normalizeLanguageName(rawName) {
  const trimmed = String(rawName ?? '').trim();
  if (!trimmed) return '';
  if (trimmed.toLowerCase() === 'jupyter notebook') {
    return 'Jupyter';
  }
  return trimmed;
}

/**
 * Largest-remainder rounding to 1 decimal place (tenths of a percent)
 * so returned percentages sum cleanly to 100.0.
 */
function normalizePercentages(items) {
  if (items.length === 0) return [];

  const sumBytes = items.reduce((acc, item) => acc + item.bytes, 0);
  if (sumBytes <= 0) {
    return items.map((item) => ({ ...item, pct: 0 }));
  }

  const exactTenths = items.map((item) => (item.bytes / sumBytes) * 1000);
  const floored = exactTenths.map((v) => Math.floor(v));
  let remainder = 1000 - floored.reduce((acc, v) => acc + v, 0);

  const order = exactTenths
    .map((v, idx) => ({ idx, frac: v - floored[idx] }))
    .sort((a, b) => b.frac - a.frac || a.idx - b.idx);

  for (let i = 0; i < order.length && remainder > 0; i++) {
    floored[order[i].idx] += 1;
    remainder -= 1;
  }

  return items.map((item, idx) => ({
    ...item,
    pct: Number((floored[idx] / 10).toFixed(1))
  }));
}

/**
 * Aggregates language bytes across repositories with outlier protection and
 * optional private repository allowlisting.
 *
 * @param {Array<{ name?: string, nameWithOwner?: string, isPrivate?: boolean, languages?: Array<{ name: string, size: number }> }>} repos
 * @param {{ maxItems?: number, allowedPrivateRepos?: Set<string> | string[] | null }} [options]
 * @returns {{
 *   totalRepos: number,
 *   analyzedRepos: number,
 *   totalWeightedBytes: number,
 *   items: Array<{ name: string, bytes: number, pct: number, repoCount: number, colorDark: string, colorLight: string }>
 * }}
 */
export function aggregateLanguages(repos, { maxItems = 6, allowedPrivateRepos = null } = {}) {
  if (!Array.isArray(repos) || repos.length === 0) {
    return {
      totalRepos: 0,
      analyzedRepos: 0,
      totalWeightedBytes: 0,
      items: []
    };
  }

  const allowedPrivateSet = allowedPrivateRepos
    ? new Set(Array.from(allowedPrivateRepos, (s) => String(s).trim().toLowerCase()))
    : null;

  // Filter private repos (when allowlist is set) and deduplicate mirror repos
  const seenNames = new Set();
  const dedupedRepos = [];
  for (const repo of repos) {
    if (!repo || typeof repo !== 'object') continue;
    const rawName = typeof repo.name === 'string' ? repo.name.trim().toLowerCase() : '';
    const rawFull = typeof repo.nameWithOwner === 'string' ? repo.nameWithOwner.trim().toLowerCase() : '';

    if (repo.isPrivate === true && allowedPrivateSet) {
      if (!allowedPrivateSet.has(rawFull) && !allowedPrivateSet.has(rawName)) {
        continue;
      }
    }

    const key = rawFull || rawName;
    if (key) {
      if (seenNames.has(key)) continue;
      seenNames.add(key);
    }
    dedupedRepos.push(repo);
  }

  const byLang = new Map();
  let analyzedRepos = 0;
  let totalWeightedBytes = 0;

  for (const repo of dedupedRepos) {
    const langs = Array.isArray(repo.languages) ? repo.languages : [];
    const repoLangTotals = new Map();

    for (const entry of langs) {
      if (!entry || typeof entry !== 'object') continue;
      const rawName = String(entry.name ?? '').trim();
      const rawSize = Number(entry.size);
      if (!rawName || !Number.isFinite(rawSize) || rawSize <= 0) continue;
      if (EXCLUDED_LOWER.has(rawName.toLowerCase())) continue;

      const displayName = normalizeLanguageName(rawName);
      let weighted = Math.min(rawSize, MAX_REPO_LANG_BYTES);
      if (displayName === 'Jupyter') {
        weighted *= JUPYTER_WEIGHT;
      }

      const prev = repoLangTotals.get(displayName) ?? 0;
      repoLangTotals.set(displayName, prev + weighted);
    }

    if (repoLangTotals.size === 0) continue;
    analyzedRepos += 1;

    for (const [langName, weightedBytes] of repoLangTotals) {
      const rounded = Math.round(weightedBytes);
      if (rounded <= 0) continue;
      totalWeightedBytes += rounded;

      const existing = byLang.get(langName);
      if (existing) {
        existing.bytes += rounded;
        existing.repoCount += 1;
      } else {
        byLang.set(langName, {
          name: langName,
          bytes: rounded,
          repoCount: 1
        });
      }
    }
  }

  if (byLang.size === 0 || totalWeightedBytes <= 0) {
    return {
      totalRepos: dedupedRepos.length,
      analyzedRepos,
      totalWeightedBytes: 0,
      items: []
    };
  }

  const sorted = Array.from(byLang.values()).sort(
    (a, b) => b.bytes - a.bytes || a.name.localeCompare(b.name)
  );

  const limit = Number.isFinite(maxItems) && maxItems > 0 ? Math.floor(maxItems) : sorted.length;
  const top = sorted.slice(0, limit);
  const withPct = normalizePercentages(top);

  const items = withPct.map((item, idx) => ({
    name: item.name,
    bytes: item.bytes,
    pct: item.pct,
    repoCount: item.repoCount,
    colorDark: LANGUAGE_PALETTE.dark[idx % LANGUAGE_PALETTE.dark.length],
    colorLight: LANGUAGE_PALETTE.light[idx % LANGUAGE_PALETTE.light.length]
  }));

  return {
    totalRepos: dedupedRepos.length,
    analyzedRepos,
    totalWeightedBytes,
    items
  };
}
