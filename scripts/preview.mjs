import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { profile } from './data/profile.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const PREVIEW_DIR = join(ROOT, 'preview');

function pic(base, name, alt) {
  return `
      <picture>
        <source media="(prefers-color-scheme: dark) and (min-width: 1012px)" srcset="${base}/${name}-dark.svg" />
        <source media="(prefers-color-scheme: light) and (min-width: 1012px)" srcset="${base}/${name}-light.svg" />
        <source media="(prefers-color-scheme: dark)" srcset="${base}/${name}-dark-mobile.svg" />
        <img src="${base}/${name}-light-mobile.svg" alt="${alt}" />
      </picture>`;
}

function commPic(comm) {
  return `
        <a href="${comm.href}" target="_blank" rel="noopener noreferrer">
          <picture>
            <source media="(prefers-color-scheme: dark)" srcset="../assets/svg/comm-${comm.key}-dark.svg" />
            <img src="../assets/svg/comm-${comm.key}-light.svg" alt="${comm.label}: ${comm.display}" width="188" height="64" />
          </picture>
        </a>`;
}

function buildHtml() {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>roxymayford — GitHub Profile Preview</title>
  <style>
    :root {
      color-scheme: light dark;
      --gh-bg: #ffffff;
      --gh-border: #d0d7de;
      --gh-text: #1f2328;
    }
    @media (prefers-color-scheme: dark) {
      :root {
        --gh-bg: #0d1117;
        --gh-border: #30363d;
        --gh-text: #e6edf3;
      }
    }
    * {
      box-sizing: border-box;
    }
    body {
      margin: 0;
      padding: 24px 16px 48px;
      background: var(--gh-bg);
      color: var(--gh-text);
      font-family: 'Geist', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    }
    .readme-shell {
      max-width: 832px;
      margin: 0 auto;
      padding: 24px 16px;
      border: 1px solid var(--gh-border);
      border-radius: 6px;
      background: var(--gh-bg);
    }
    .stack {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 10px;
    }
    .stack > a,
    .stack > picture {
      display: block;
      width: 100%;
    }
    .stack picture img {
      display: block;
      width: 100%;
      height: auto;
    }
    .comms-row {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 10px;
      width: 100%;
      margin: 4px 0;
    }
    .comms-row a {
      display: inline-block;
      line-height: 0;
    }
    .comms-row picture img {
      display: block;
      width: 188px;
      height: auto;
    }
    @media (max-width: 1011px) {
      body {
        padding: 12px 8px 32px;
      }
      .readme-shell {
        max-width: 100%;
        padding: 12px 8px;
        border-radius: 4px;
      }
      .comms-row {
        gap: 8px;
      }
      .comms-row picture img {
        width: 174px;
        height: auto;
      }
    }
  </style>
</head>
<body>
  <main class="readme-shell">
    <div class="stack">
      <a href="https://raihanmeilano.vercel.app" target="_blank" rel="noopener noreferrer">${pic('../assets/svg', 'hero', `${profile.name} — ${profile.headline}`)}
      </a>
      <a href="https://raihanmeilano.vercel.app" target="_blank" rel="noopener noreferrer">${pic('../live', 'record', `01 / Dossier — ${profile.name}`)}
      </a>${pic('../live', 'stats', 'Field Data Stats')}${pic('../assets/svg', 'architecture', '02 / Architecture — FDE & AI Systems Stack')}${pic('../assets/svg', 'ai-pipeline', '02B / AI Pipeline — RAG, Guardrails & Fine-Tuning')}${pic('../assets/svg', 'map3d', '03 / E2E Flow Map — Flutter + Maestro')}${pic('../assets/svg', 'streamgraph', '03B / E2E Stream — Maestro Run History')}
      <a href="https://github.com/${profile.handle}" target="_blank" rel="noopener noreferrer">${pic('../live', 'languages', '04 / Most Used Languages')}
      </a>
      <a href="https://github.com/${profile.handle}" target="_blank" rel="noopener noreferrer">${pic('../live', 'heatmap', '05 / Thermal Activity Heatmap')}
      </a>
      <div class="comms-row">${profile.comms.map(commPic).join('')}
      </div>
      <a href="mailto:raihan.s.a.meilano@gmail.com">${pic('../assets/svg', 'footer', `06 / Contact — ${profile.fullName}`)}
      </a>
    </div>
  </main>
</body>
</html>
`;
}

mkdirSync(PREVIEW_DIR, { recursive: true });
writeFileSync(join(PREVIEW_DIR, 'index.html'), buildHtml(), 'utf8');
console.log('Generated preview/index.html');
