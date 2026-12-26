#!/usr/bin/env node
// Fetches live GitHub contribution calendar, repository languages, and latest
// public commit via GitHub GraphQL API and writes scripts/data/activity.json.

import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ALLOWED_PRIVATE_REPOS, aggregateLanguages } from './lib/languages.mjs';
import { computeActivityStats } from './lib/heatmap.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUTPUT_PATH = resolve(__dirname, 'data', 'activity.json');

const GRAPHQL_QUERY = `
query ProfileActivity($login: String!) {
  user(login: $login) {
    login
    publicRepos: repositories(privacy: PUBLIC, ownerAffiliations: OWNER, isFork: false) {
      totalCount
    }
    contributionsCollection {
      restrictedContributionsCount
      contributionCalendar {
        totalContributions
        weeks {
          contributionDays {
            date
            contributionCount
          }
        }
      }
    }
    ownedRepos: repositories(
      first: 100
      ownerAffiliations: OWNER
      isFork: false
      orderBy: { field: PUSHED_AT, direction: DESC }
    ) {
      nodes {
        name
        nameWithOwner
        isPrivate
        pushedAt
        languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
          edges {
            size
            node {
              name
            }
          }
        }
        defaultBranchRef {
          target {
            ... on Commit {
              oid
              abbreviatedOid
              messageHeadline
              committedDate
            }
          }
        }
      }
    }
  }
}
`;

function resolveToken() {
  const envToken = (
    process.env.GH_PAT ||
    process.env.GITHUB_TOKEN ||
    process.env.GH_TOKEN ||
    ''
  ).trim();
  if (envToken) return envToken;

  try {
    const cliToken = execFileSync('gh', ['auth', 'token'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe']
    }).trim();
    if (cliToken) return cliToken;
  } catch {
    // Fall through to error below
  }

  throw new Error(
    'Missing GitHub authentication token. Set GH_PAT, GITHUB_TOKEN, GH_TOKEN, or run `gh auth login`.'
  );
}

async function fetchGraphQL(token, login) {
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'User-Agent': 'roxymayford-profile-refresh/1.0'
    },
    body: JSON.stringify({
      query: GRAPHQL_QUERY,
      variables: { login }
    })
  });

  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`GitHub GraphQL HTTP ${res.status}: ${body.slice(0, 300)}`);
  }

  const json = await res.json();
  if (Array.isArray(json.errors) && json.errors.length > 0) {
    const msg = json.errors.map((e) => e.message).join('; ');
    throw new Error(`GitHub GraphQL error: ${msg}`);
  }

  if (!json.data?.user) {
    throw new Error(`GitHub user "${login}" not found.`);
  }

  return json.data.user;
}

const EXTRA_REPO_QUERY = `
query ExtraRepo($owner: String!, $name: String!) {
  repository(owner: $owner, name: $name) {
    name
    nameWithOwner
    isPrivate
    languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
      edges {
        size
        node {
          name
        }
      }
    }
  }
}
`;

const EXTRA_PRIVATE_REPOS = [
  { owner: 'Inayasal', name: 'LazeGO' }
];

async function fetchExtraRepo(token, owner, name) {
  try {
    const res = await fetch('https://api.github.com/graphql', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        'User-Agent': 'roxymayford-profile-refresh/1.0'
      },
      body: JSON.stringify({
        query: EXTRA_REPO_QUERY,
        variables: { owner, name }
      })
    });
    if (!res.ok) return null;
    const json = await res.json();
    return json.data?.repository ?? null;
  } catch {
    return null;
  }
}

function pickLatestPublicCommit(repoNodes) {
  const candidates = [];

  for (const node of repoNodes) {
    if (!node || node.isPrivate) continue;
    const target = node.defaultBranchRef?.target;
    if (!target || typeof target !== 'object') continue;

    const sha = String(target.abbreviatedOid || target.oid?.slice(0, 7) || '').trim();
    const message = String(target.messageHeadline || '').trim();
    const date = String(target.committedDate || '').trim();
    if (!sha || !message || !date) continue;

    const ms = Date.parse(date);
    if (!Number.isFinite(ms)) continue;

    candidates.push({
      repo: node.name,
      sha,
      message,
      date,
      ms
    });
  }

  candidates.sort((a, b) => b.ms - a.ms);
  if (candidates.length === 0) {
    return { repo: '', sha: '', message: '', date: '' };
  }

  const { repo, sha, message, date } = candidates[0];
  return { repo, sha, message, date };
}

async function main() {
  const login = (process.argv[2] || 'roxymayford').trim();
  const token = resolveToken();
  const user = await fetchGraphQL(token, login);

  const calendar = user.contributionsCollection?.contributionCalendar;
  const weeks = Array.isArray(calendar?.weeks) ? calendar.weeks : [];
  const days = [];
  for (const wk of weeks) {
    const wkDays = Array.isArray(wk?.contributionDays) ? wk.contributionDays : [];
    for (const d of wkDays) {
      if (!d?.date) continue;
      days.push({
        date: d.date,
        count: Number.isFinite(Number(d.contributionCount)) ? Number(d.contributionCount) : 0
      });
    }
  }

  const stats = computeActivityStats(days);
  const calendarTotal = Number(calendar?.totalContributions);
  const total = Number.isFinite(calendarTotal) && calendarTotal > 0 ? calendarTotal : stats.total;

  const repoNodes = Array.isArray(user.ownedRepos?.nodes)
    ? user.ownedRepos.nodes.filter(Boolean)
    : [];

  const normalizedRepos = repoNodes.map((repo) => ({
    name: repo.name,
    nameWithOwner: repo.nameWithOwner,
    isPrivate: Boolean(repo.isPrivate),
    languages: (repo.languages?.edges || [])
      .filter((e) => e?.node?.name && Number(e.size) > 0)
      .map((e) => ({
        name: e.node.name,
        size: Number(e.size)
      }))
  }));

  for (const extra of EXTRA_PRIVATE_REPOS) {
    const extraNode = await fetchExtraRepo(token, extra.owner, extra.name);
    if (extraNode) {
      normalizedRepos.push({
        name: extraNode.name,
        nameWithOwner: extraNode.nameWithOwner,
        isPrivate: Boolean(extraNode.isPrivate),
        languages: (extraNode.languages?.edges || [])
          .filter((e) => e?.node?.name && Number(e.size) > 0)
          .map((e) => ({
            name: e.node.name,
            size: Number(e.size)
          }))
      });
    }
  }

  const languages = aggregateLanguages(normalizedRepos, {
    allowedPrivateRepos: ALLOWED_PRIVATE_REPOS
  });
  const latestCommit = pickLatestPublicCommit(repoNodes);
  const publicRepos = Number(user.publicRepos?.totalCount) || 0;

  const payload = {
    user: user.login || login,
    fetched: new Date().toISOString(),
    total,
    activeDays: stats.activeDays,
    bestStreak: stats.bestStreak,
    currentStreak: stats.currentStreak,
    publicRepos,
    peakDay: stats.peakDay,
    latestCommit,
    days,
    languages
  };

  mkdirSync(dirname(OUTPUT_PATH), { recursive: true });
  writeFileSync(OUTPUT_PATH, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');

  console.log(`Saved ${OUTPUT_PATH}`);
  console.log(
    `User: ${payload.user} | Total: ${payload.total} | Active days: ${payload.activeDays} | ` +
      `Best streak: ${payload.bestStreak}d | Current streak: ${payload.currentStreak}d | Public repos: ${payload.publicRepos}`
  );
  if (payload.peakDay) {
    console.log(`Peak day: ${payload.peakDay.date} (${payload.peakDay.count} contributions)`);
  }
  console.log(
    `Latest commit: ${payload.latestCommit.repo}@${payload.latestCommit.sha} — "${payload.latestCommit.message}" (${payload.latestCommit.date})`
  );
  console.log(
    `Top languages (${payload.languages.analyzedRepos}/${payload.languages.totalRepos} repos analyzed):`
  );
  for (const lang of payload.languages.items) {
    console.log(
      `  - ${lang.name.padEnd(14)} ${String(lang.pct.toFixed(1)).padStart(5)}%  ` +
        `(${lang.repoCount} repos, ${lang.bytes.toLocaleString('en-US')} weighted B)`
    );
  }
}

main().catch((err) => {
  console.error(`[refresh-activity] ${err.message}`);
  process.exit(1);
});
