#!/usr/bin/env node
// Unified CLI for Universal Web Critique (zero dependencies)
import fs from 'node:fs';
import path from 'node:path';
import { runServerCli } from './server.mjs';
import { buildSelfContainedBundle, buildBookmarklet } from './inject.mjs';

const HELP = `Universal Web Critique — repo-backed visual review tool for local dev & AI agents

Usage:
  web-critique serve [--port 4321] [--host 127.0.0.1] [--dir .] [--cors *] [--serve-demo]
  web-critique bundle [--endpoint URL] [--author NAME] [--position bottom-right|bottom-left] [--title TEXT] [--visible] [--out FILE]
  web-critique bookmarklet [--server http://127.0.0.1:4321] [--endpoint URL] [--author NAME] [--position ...] [--title TEXT] [--visible]
  web-critique status [--dir .] [--fail-on-open]
  web-critique --help
`;

function parseFlags(argv) {
  const cfg = {};
  const flags = { failOnOpen: false, out: '' };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--server' && argv[i + 1]) cfg.serverUrl = argv[++i];
    else if (a === '--endpoint' && argv[i + 1]) cfg.endpoint = argv[++i];
    else if (a === '--author' && argv[i + 1]) cfg.author = argv[++i];
    else if (a === '--position' && argv[i + 1]) cfg.position = argv[++i];
    else if (a === '--title' && argv[i + 1]) cfg.title = argv[++i];
    else if (a === '--visible') cfg.visibleByDefault = true;
    else if (a === '--out' && argv[i + 1]) flags.out = argv[++i];
    else if (a === '--dir' && argv[i + 1]) flags.dir = argv[++i];
    else if (a === '--fail-on-open') flags.failOnOpen = true;
  }
  return { cfg, flags };
}

function runStatus(argv) {
  const { flags } = parseFlags(argv);
  const dataDir = path.resolve(flags.dir || process.cwd());
  const jsonPath = path.join(dataDir, 'review-comments.json');
  let comments = [];
  if (fs.existsSync(jsonPath)) {
    const parsed = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
    comments = Array.isArray(parsed) ? parsed : [];
  }
  const open = comments.filter((c) => c.status === 'open');
  const addressed = comments.filter((c) => c.status === 'addressed');
  const resolved = comments.filter((c) => c.status === 'resolved');
  console.log(`Open: ${open.length} · Addressed: ${addressed.length} · Resolved: ${resolved.length} · Total: ${comments.length}`);
  const pending = [...open, ...addressed];
  for (const c of pending) {
    const comp = Array.isArray(c.componentChain) && c.componentChain.length ? ` [${c.componentChain.join(' > ')}]` : '';
    const note = String(c.note || '').replace(/\r?\n/g, ' ').slice(0, 100);
    console.log(`  [${c.status}] (${c.severity || 'medium'}) ${c.route} ${c.selector}${comp} — ${note}`);
  }
  if (flags.failOnOpen && pending.length > 0) {
    process.exitCode = 1;
  }
}

const [cmd, ...rest] = process.argv.slice(2);

if (!cmd || cmd === '--help' || cmd === '-h' || cmd === 'help') {
  process.stdout.write(HELP);
} else if (cmd === 'serve') {
  await runServerCli(rest);
} else if (cmd === 'bundle' || cmd === 'bookmarklet') {
  const { cfg, flags } = parseFlags(rest);
  const output = cmd === 'bookmarklet' ? buildBookmarklet(cfg) : buildSelfContainedBundle(cfg);
  if (flags.out) {
    fs.mkdirSync(path.dirname(path.resolve(flags.out)), { recursive: true });
    fs.writeFileSync(flags.out, output, 'utf8');
    console.log(`Wrote ${output.length} bytes to ${flags.out}`);
  } else {
    process.stdout.write(`${output}\n`);
  }
} else if (cmd === 'status') {
  runStatus(rest);
} else {
  console.error(`Unknown command: ${cmd}\n`);
  process.stderr.write(HELP);
  process.exitCode = 1;
}
