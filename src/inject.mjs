#!/usr/bin/env node
// Build self-contained overlay bundle, bookmarklet URI, or inject into Playwright
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC_DIR = path.dirname(fileURLToPath(import.meta.url));

export function buildSelfContainedBundle(config = {}) {
  const css = fs.readFileSync(path.join(SRC_DIR, 'overlay.css'), 'utf8');
  const js = fs.readFileSync(path.join(SRC_DIR, 'overlay.js'), 'utf8');
  const safeCfg = JSON.stringify(config).replace(/<\/script/gi, '<\\/script');
  const safeCss = JSON.stringify(css).replace(/<\/script/gi, '<\\/script');
  return [
    `window.UWC_CONFIG = Object.assign({}, window.UWC_CONFIG || {}, ${safeCfg});`,
    `window.__UWC_CSS__ = ${safeCss};`,
    js
  ].join('\n');
}

export function buildBookmarklet(config = {}) {
  const serverUrl = String(config.serverUrl || 'http://127.0.0.1:4321').replace(/\/+$/, '');
  const prefix = String(config.routePrefix || '/api/review-comments').replace(/\/+$/, '');
  const overlayCfg = {
    endpoint: config.endpoint || `${serverUrl}${prefix}`,
    ...(config.visibleByDefault ? { visibleByDefault: true } : {}),
    ...(config.position ? { position: config.position } : {}),
    ...(config.author ? { author: config.author } : {}),
    ...(config.title ? { title: config.title } : {})
  };
  const snippet =
    `(()=>{if(window.UniversalWebCritique){window.UniversalWebCritique.setCommentMode(true);return;}` +
    `window.UWC_CONFIG=${JSON.stringify(overlayCfg)};` +
    `const s=document.createElement('script');s.src=${JSON.stringify(`${serverUrl}${prefix}/overlay.js`)};` +
    `s.defer=true;document.head.appendChild(s);})();`;
  return `javascript:${encodeURIComponent(snippet)}`;
}

export async function injectIntoPlaywrightPage(page, config = {}) {
  if (!page || typeof page.addScriptTag !== 'function') {
    throw new TypeError('Expected a Playwright Page object with addScriptTag().');
  }
  await page.addScriptTag({ content: buildSelfContainedBundle(config) });
  return page;
}

function isDirectRun() {
  if (!process.argv[1]) return false;
  try {
    return fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
}

if (isDirectRun()) {
  const argv = process.argv.slice(2);
  let mode = 'bundle';
  let out = '';
  const cfg = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--bookmarklet') mode = 'bookmarklet';
    else if (a === '--bundle') mode = 'bundle';
    else if (a === '--server' && argv[i + 1]) cfg.serverUrl = argv[++i];
    else if (a === '--endpoint' && argv[i + 1]) cfg.endpoint = argv[++i];
    else if (a === '--author' && argv[i + 1]) cfg.author = argv[++i];
    else if (a === '--position' && argv[i + 1]) cfg.position = argv[++i];
    else if (a === '--title' && argv[i + 1]) cfg.title = argv[++i];
    else if (a === '--visible') cfg.visibleByDefault = true;
    else if (a === '--out' && argv[i + 1]) out = argv[++i];
  }
  const output = mode === 'bookmarklet' ? buildBookmarklet(cfg) : buildSelfContainedBundle(cfg);
  if (out) {
    fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
    fs.writeFileSync(out, output, 'utf8');
    console.log(`Wrote ${output.length} bytes to ${out}`);
  } else {
    process.stdout.write(`${output}\n`);
  }
}
