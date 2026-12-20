import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import {
  createReviewCommentsServer,
  createReviewCommentsMiddleware,
  formatReviewCommentsMarkdown
} from '../src/server.mjs';
import {
  buildSelfContainedBundle,
  buildBookmarklet,
  injectIntoPlaywrightPage
} from '../src/inject.mjs';

const CLI_PATH = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src/cli.mjs');

function makeTempDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'uwc-test-'));
}

async function startTestServer(options) {
  const server = createReviewCommentsServer(options);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  return { server, baseUrl: `http://127.0.0.1:${port}` };
}

test('server 3-state CRUD lifecycle, component metadata, atomic files, and schema compliance', async () => {
  const dir = makeTempDir();
  const { server, baseUrl } = await startTestServer({ dataDir: dir, serveDemo: true });
  const schema = JSON.parse(fs.readFileSync(new URL('../src/schema.json', import.meta.url), 'utf8'));
  const required = schema.$defs.Comment.required;
  const statusEnum = schema.$defs.Comment.properties.status.enum;

  try {
    assert.deepEqual(statusEnum, ['open', 'addressed', 'resolved']);

    // Empty list
    const r0 = await fetch(`${baseUrl}/api/review-comments`);
    assert.equal(r0.status, 200);
    assert.deepEqual((await r0.json()).comments, []);

    // Reject empty note and invalid JSON
    const badNote = await fetch(`${baseUrl}/api/review-comments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ note: '   ' })
    });
    assert.equal(badNote.status, 400);

    const badJson = await fetch(`${baseUrl}/api/review-comments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{not-json'
    });
    assert.equal(badJson.status, 400);

    // Create comment with componentChain + source
    const createdRes = await fetch(`${baseUrl}/api/review-comments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        route: '/#/pricing',
        selector: '[data-testid="plan-team"]',
        tagName: 'button',
        elementText: 'Choose Team',
        componentChain: ['PricingPage', '', 'PlanCard', 'Button\nExtra'],
        source: 'components/PlanCard.tsx:42',
        rect: { x: 100.4, y: 220.6, width: 120, height: 38 },
        viewport: { width: 1280, height: 800 },
        category: 'A11y',
        severity: 'high',
        author: 'first-time-customer',
        screenshot: 'shots/plan-team.png',
        note: 'Contrast ratio looks low.\nIncrease font weight.'
      })
    });
    assert.equal(createdRes.status, 201);
    const { comment } = await createdRes.json();
    for (const key of required) assert.ok(key in comment, `missing required key: ${key}`);
    assert.equal(comment.category, 'A11y');
    assert.equal(comment.severity, 'high');
    assert.equal(comment.status, 'open');
    assert.deepEqual(comment.componentChain, ['PricingPage', 'PlanCard', 'Button Extra']);
    assert.equal(comment.source, 'components/PlanCard.tsx:42');
    assert.deepEqual(comment.rect, { x: 100, y: 221, width: 120, height: 38 });

    // Confirm durable JSON and Markdown exist on disk
    const jsonDisk = JSON.parse(fs.readFileSync(path.join(dir, 'review-comments.json'), 'utf8'));
    assert.equal(jsonDisk.length, 1);
    const mdOpen = fs.readFileSync(path.join(dir, 'review-comments.md'), 'utf8');
    assert.match(mdOpen, /Open: 1 · Addressed: 0 · Resolved: 0 · Total: 1/);
    assert.match(mdOpen, /PricingPage > PlanCard > Button Extra/);
    assert.match(mdOpen, /components\/PlanCard\.tsx:42/);
    assert.match(mdOpen, /shots\/plan-team\.png/);
    assert.match(mdOpen, /Contrast ratio looks low\. Increase font weight\./);

    // Builder marks addressed ([~])
    const addrRes = await fetch(`${baseUrl}/api/review-comments/${encodeURIComponent(comment.id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'addressed', resolutionNote: 'Raised contrast to 7.1:1.' })
    });
    assert.equal(addrRes.status, 200);
    const addressed = await addrRes.json();
    assert.equal(addressed.comment.status, 'addressed');
    const mdAddr = fs.readFileSync(path.join(dir, 'review-comments.md'), 'utf8');
    assert.match(mdAddr, /Open: 0 · Addressed: 1 · Resolved: 0 · Total: 1/);
    assert.match(mdAddr, /- \[~\] \*\*#1/);

    // Add second comment, resolve only the second, verify ?resolvedOnly=1 keeps open + addressed
    const c2Res = await fetch(`${baseUrl}/api/review-comments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ route: '/#/overview', selector: '#hero-cta', note: 'Second pin' })
    });
    const { comment: c2 } = await c2Res.json();
    await fetch(`${baseUrl}/api/review-comments/${encodeURIComponent(c2.id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'resolved', resolutionNote: 'Verified live.' })
    });

    const delResolved = await fetch(`${baseUrl}/api/review-comments?resolvedOnly=1`, { method: 'DELETE' });
    assert.equal(delResolved.status, 200);
    const afterResolved = await delResolved.json();
    assert.equal(afterResolved.comments.length, 1);
    assert.equal(afterResolved.comments[0].status, 'addressed');

    // Reviewer verifies & resolves first pin, then delete it
    const res1 = await fetch(`${baseUrl}/api/review-comments/${encodeURIComponent(comment.id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'resolved' })
    });
    assert.equal((await res1.json()).comment.status, 'resolved');

    const delOne = await fetch(`${baseUrl}/api/review-comments/${encodeURIComponent(comment.id)}`, { method: 'DELETE' });
    assert.equal(delOne.status, 200);
    assert.equal((await delOne.json()).comments.length, 0);

    // Missing ID returns 404; malformed URI returns 400
    assert.equal((await fetch(`${baseUrl}/api/review-comments/missing-id`, { method: 'DELETE' })).status, 404);
    assert.equal((await fetch(`${baseUrl}/api/review-comments/%E0%A4%A`, { method: 'DELETE' })).status, 400);

    // Overlay assets & demo static serving
    const jsAsset = await fetch(`${baseUrl}/api/review-comments/overlay.js`);
    assert.equal(jsAsset.status, 200);
    const jsText = await jsAsset.text();
    assert.match(jsText, /UniversalWebCritique/);
    assert.match(jsText, /detectComponentMeta/);

    const cssAsset = await fetch(`${baseUrl}/api/review-comments/overlay.css`);
    assert.equal(cssAsset.status, 200);
    assert.match(await cssAsset.text(), /\.uwc-addressed/);

    const demoHtml = await fetch(`${baseUrl}/`);
    assert.equal(demoHtml.status, 200);
    assert.match(await demoHtml.text(), /Fieldnote Demo/);

    // Block path traversal
    const trav = await fetch(`${baseUrl}/..%2Fpackage.json`);
    assert.ok(trav.status === 403 || trav.status === 404);
  } finally {
    await new Promise((resolve) => server.close(resolve));
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('middleware calls next() for unrelated routes', async () => {
  const mw = createReviewCommentsMiddleware({ dataDir: makeTempDir() });
  let nextCalled = false;
  await mw({ url: '/api/other', method: 'GET' }, {}, () => { nextCalled = true; });
  assert.equal(nextCalled, true);
});

test('formatReviewCommentsMarkdown handles empty and 3-state populated lists', () => {
  const emptyMd = formatReviewCommentsMarkdown([], { title: 'Test' });
  assert.match(emptyMd, /# Test/);
  assert.match(emptyMd, /Open: 0 · Addressed: 0 · Resolved: 0 · Total: 0/);
  assert.match(emptyMd, /No review comments yet/);

  const populated = formatReviewCommentsMarkdown([
    {
      id: 'wc-1',
      route: '/app',
      selector: '#btn',
      tagName: 'button',
      elementText: 'Save',
      componentChain: ['App', 'Toolbar', 'SaveBtn'],
      source: 'src/Toolbar.tsx:18',
      category: 'Bug',
      severity: 'critical',
      author: 'qa-bot',
      note: 'No response on click',
      status: 'addressed',
      viewport: { width: 390, height: 844 }
    }
  ]);
  assert.match(populated, /- \[~\] \*\*#1 \[Bug\] \(critical\)/);
  assert.match(populated, /App > Toolbar > SaveBtn/);
  assert.match(populated, /src\/Toolbar\.tsx:18/);
  assert.match(populated, /qa-bot/);
  assert.match(populated, /390x844/);
});

test('inject helpers build valid bundle, bookmarklet, and call addScriptTag', async () => {
  const bundle = buildSelfContainedBundle({
    endpoint: 'http://127.0.0.1:4321/api/review-comments',
    author: 'agent',
    visibleByDefault: false
  });
  assert.doesNotThrow(() => new vm.Script(bundle));
  assert.match(bundle, /window\.__UWC_CSS__/);
  assert.match(bundle, /127\.0\.0\.1:4321/);

  const bookmarklet = buildBookmarklet({ serverUrl: 'http://127.0.0.1:4321', visibleByDefault: true });
  assert.ok(bookmarklet.startsWith('javascript:'));
  const decoded = decodeURIComponent(bookmarklet);
  assert.match(decoded, /overlay\.js/);
  assert.match(decoded, /visibleByDefault/);

  let injectedContent = '';
  const fakePage = {
    async addScriptTag(opts) {
      injectedContent = opts.content;
    }
  };
  await injectIntoPlaywrightPage(fakePage, { author: 'playwright' });
  assert.match(injectedContent, /playwright/);
});

test('web-critique CLI supports help, bundle, bookmarklet, and status exit codes', () => {
  const dir = makeTempDir();
  try {
    const help = execFileSync(process.execPath, [CLI_PATH, '--help'], { encoding: 'utf8' });
    assert.match(help, /web-critique serve/);
    assert.match(help, /web-critique status/);

    const bundleOut = execFileSync(process.execPath, [CLI_PATH, 'bundle', '--visible'], { encoding: 'utf8' });
    assert.doesNotThrow(() => new vm.Script(bundleOut));
    assert.match(bundleOut, /"visibleByDefault":true/);

    const bm = execFileSync(process.execPath, [CLI_PATH, 'bookmarklet', '--server', 'http://127.0.0.1:4321'], { encoding: 'utf8' });
    assert.ok(bm.trim().startsWith('javascript:'));

    // Empty dir: status --fail-on-open exits 0
    const emptyStatus = execFileSync(process.execPath, [CLI_PATH, 'status', '--dir', dir, '--fail-on-open'], { encoding: 'utf8' });
    assert.match(emptyStatus, /Open: 0 · Addressed: 0 · Resolved: 0 · Total: 0/);

    // With open comment: status exits 0, status --fail-on-open exits 1
    fs.writeFileSync(path.join(dir, 'review-comments.json'), JSON.stringify([
      {
        id: 'wc-1',
        route: '/home',
        selector: '#cta',
        tagName: 'button',
        componentChain: ['Home', 'Hero'],
        severity: 'high',
        status: 'open',
        note: 'Button clips on mobile'
      }
    ]));
    const st = execFileSync(process.execPath, [CLI_PATH, 'status', '--dir', dir], { encoding: 'utf8' });
    assert.match(st, /Open: 1 · Addressed: 0 · Resolved: 0 · Total: 1/);
    assert.match(st, /\[Home > Hero\]/);

    let failedCode = 0;
    try {
      execFileSync(process.execPath, [CLI_PATH, 'status', '--dir', dir, '--fail-on-open'], { encoding: 'utf8' });
    } catch (err) {
      failedCode = err.status;
    }
    assert.equal(failedCode, 1);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('Antigravity, Claude Code, and Codex skill adapters are valid and self-consistent', () => {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const skillPaths = [
    'skills/web-critique/SKILL.md',
    'adapters/claude/web-critique/SKILL.md',
    'adapters/codex/web-critique/SKILL.md'
  ];
  for (const rel of skillPaths) {
    const content = fs.readFileSync(path.join(root, rel), 'utf8');
    assert.match(content, /^---\r?\n[\s\S]*?\bname:\s*web-critique\b[\s\S]*?\r?\n---/, `${rel} missing frontmatter name`);
    assert.match(content, /\bopen\b/, `${rel} missing open state`);
    assert.match(content, /\baddressed\b/, `${rel} missing addressed state`);
    assert.match(content, /\bresolved\b/, `${rel} missing resolved state`);
  }

  for (const rel of [
    'skills/web-critique/SKILL.md',
    'adapters/claude/web-critique/SKILL.md',
    'adapters/codex/web-critique/SKILL.md'
  ]) {
    const content = fs.readFileSync(path.join(root, rel), 'utf8');
    assert.doesNotMatch(content, /\]\(\.\.\/\.\.\//, `${rel} should stay self-contained without ../../ links`);
  }

  for (const rel of [
    'skills/web-critique/agents/openai.yaml',
    'adapters/codex/web-critique/agents/openai.yaml'
  ]) {
    const yaml = fs.readFileSync(path.join(root, rel), 'utf8');
    assert.match(yaml, /display_name:/, `${rel} missing display_name`);
    assert.match(yaml, /default_prompt:/, `${rel} missing default_prompt`);
  }
});
