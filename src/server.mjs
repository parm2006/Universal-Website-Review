#!/usr/bin/env node
// Zero-dependency file-backed storage server & Express/Connect/Vite middleware
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const SRC_DIR = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(SRC_DIR, '..');
const MAX_BODY_BYTES = 1_000_000;

export const ALLOWED_CATEGORIES = ['UI / Layout', 'Bug', 'Copy', 'Feature', 'A11y'];
export const ALLOWED_SEVERITIES = ['low', 'medium', 'high', 'critical'];
export const ALLOWED_STATUSES = ['open', 'addressed', 'resolved'];

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.md': 'text/markdown; charset=utf-8'
};

function writeAtomic(filePath, content) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const tmpPath = `${filePath}.${process.pid}.${randomBytes(4).toString('hex')}.tmp`;
  fs.writeFileSync(tmpPath, content, 'utf8');
  fs.renameSync(tmpPath, filePath);
}

function loadComments(jsonPath) {
  try {
    if (!fs.existsSync(jsonPath)) return [];
    const parsed = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function sanitizeLine(value, maxLen) {
  return String(value ?? '').replace(/\r?\n/g, ' ').replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

export function formatReviewCommentsMarkdown(comments, options = {}) {
  const title = options.title || 'Web Critique Comments';
  const openCount = comments.filter((c) => c.status === 'open').length;
  const addressedCount = comments.filter((c) => c.status === 'addressed').length;
  const resolvedCount = comments.filter((c) => c.status === 'resolved').length;
  const lines = [
    `# ${title}`,
    '',
    `Updated: ${new Date().toISOString()} · Open: ${openCount} · Addressed: ${addressedCount} · Resolved: ${resolvedCount} · Total: ${comments.length}`,
    '',
    '> 3-state loop: `[ ]` open · `[~]` addressed (awaiting reviewer check) · `[x]` resolved. Read `review-comments.json` as source of truth.',
    ''
  ];

  if (comments.length === 0) {
    lines.push('_No review comments yet._');
    return `${lines.join('\n')}\n`;
  }

  const byRoute = new Map();
  comments.forEach((c, idx) => {
    const key = c.route || '/';
    if (!byRoute.has(key)) byRoute.set(key, []);
    byRoute.get(key).push({ c, index: idx + 1 });
  });

  for (const [route, items] of byRoute.entries()) {
    lines.push(`## ${route} (${items.length})`, '');
    for (const { c, index } of items) {
      const box = c.status === 'resolved' ? 'x' : c.status === 'addressed' ? '~' : ' ';
      const sev = c.severity && c.severity !== 'medium' ? ` (${c.severity})` : '';
      const snippet = c.elementText ? ` — "${sanitizeLine(c.elementText, 90)}"` : '';
      lines.push(`- [${box}] **#${index} [${c.category || 'UI / Layout'}]${sev}** \`<${c.tagName || 'element'}>\`${snippet}`);
      lines.push(`  - **Note:** ${sanitizeLine(c.note, 4000)}`);
      lines.push(`  - **Selector:** \`${sanitizeLine(c.selector, 500)}\``);
      if (Array.isArray(c.componentChain) && c.componentChain.length > 0) {
        lines.push(`  - **Component:** \`${c.componentChain.map((n) => sanitizeLine(n, 64)).filter(Boolean).join(' > ')}\``);
      }
      if (c.source) lines.push(`  - **Source:** \`${sanitizeLine(c.source, 300)}\``);
      const extras = [
        c.ariaLabel ? `aria-label="${sanitizeLine(c.ariaLabel, 160)}"` : '',
        c.placeholder ? `placeholder="${sanitizeLine(c.placeholder, 160)}"` : '',
        c.landmark ? `landmark="${sanitizeLine(c.landmark, 80)}"` : ''
      ].filter(Boolean);
      if (extras.length > 0) lines.push(`  - **Meta:** ${extras.join(' · ')}`);
      if (c.author && c.author !== 'human') lines.push(`  - **Author:** ${sanitizeLine(c.author, 64)}`);
      if (c.screenshot) lines.push(`  - **Screenshot:** \`${sanitizeLine(c.screenshot, 500)}\``);
      if (c.resolutionNote) lines.push(`  - **Resolution:** ${sanitizeLine(c.resolutionNote, 1000)}`);
      if (c.viewport?.width) {
        lines.push(`  - **Viewport:** \`${c.viewport.width}x${c.viewport.height}\` · **ID:** \`${c.id}\``);
      }
      lines.push('');
    }
  }
  return `${lines.join('\n')}\n`;
}

function saveComments(jsonPath, mdPath, comments, title) {
  writeAtomic(jsonPath, `${JSON.stringify(comments, null, 2)}\n`);
  writeAtomic(mdPath, formatReviewCommentsMarkdown(comments, { title }));
}

function toFiniteInt(value, min = null) {
  const n = Math.round(Number(value));
  if (!Number.isFinite(n)) return 0;
  return min !== null ? Math.max(min, n) : n;
}

function sendJson(res, status, payload, corsOrigin) {
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': corsOrigin,
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type'
  };
  res.writeHead(status, headers);
  res.end(JSON.stringify(payload));
}

function sendAsset(res, filePath, contentType, corsOrigin) {
  res.writeHead(200, {
    'Content-Type': contentType,
    'Access-Control-Allow-Origin': corsOrigin,
    'Cache-Control': 'no-cache'
  });
  res.end(fs.readFileSync(filePath));
}

function readJsonBody(req) {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
    return Promise.resolve(req.body);
  }
  return new Promise((resolve, reject) => {
    let bytes = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      bytes += chunk.length;
      if (bytes > MAX_BODY_BYTES) {
        const err = new Error('Payload too large');
        err.statusCode = 413;
        reject(err);
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (chunks.length === 0) return resolve({});
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) return resolve({});
      try {
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          const err = new Error('JSON body must be an object');
          err.statusCode = 400;
          return reject(err);
        }
        resolve(parsed);
      } catch {
        const err = new Error('Invalid JSON body');
        err.statusCode = 400;
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

function buildComment(body) {
  const note = String(body.note ?? '').trim();
  if (!note) {
    const err = new Error('Comment note cannot be empty.');
    err.statusCode = 400;
    throw err;
  }
  const comment = {
    id: `wc-${Date.now()}-${randomBytes(3).toString('hex')}`,
    route: String(body.route || '/').slice(0, 400),
    selector: String(body.selector || '').slice(0, 500),
    tagName: String(body.tagName || 'div').toLowerCase().slice(0, 40),
    rect: {
      x: toFiniteInt(body.rect?.x),
      y: toFiniteInt(body.rect?.y),
      width: toFiniteInt(body.rect?.width, 0),
      height: toFiniteInt(body.rect?.height, 0)
    },
    viewport: {
      width: toFiniteInt(body.viewport?.width, 0),
      height: toFiniteInt(body.viewport?.height, 0)
    },
    category: ALLOWED_CATEGORIES.includes(body.category) ? body.category : ALLOWED_CATEGORIES[0],
    severity: ALLOWED_SEVERITIES.includes(body.severity) ? body.severity : 'medium',
    note: note.slice(0, 4000),
    status: 'open',
    createdAt: new Date().toISOString()
  };
  if (body.pageUrl) comment.pageUrl = String(body.pageUrl).slice(0, 1000);
  if (body.elementText) {
    const txt = sanitizeLine(body.elementText, 240);
    if (txt) comment.elementText = txt;
  }
  if (body.ariaLabel) comment.ariaLabel = String(body.ariaLabel).slice(0, 160);
  if (body.placeholder) comment.placeholder = String(body.placeholder).slice(0, 160);
  if (body.className) comment.className = String(body.className).slice(0, 240);
  if (body.landmark) comment.landmark = String(body.landmark).slice(0, 80);
  if (Array.isArray(body.componentChain)) {
    const chain = body.componentChain.map((item) => sanitizeLine(item, 64)).filter(Boolean).slice(0, 8);
    if (chain.length > 0) comment.componentChain = chain;
  }
  if (body.source) {
    const src = sanitizeLine(body.source, 300);
    if (src) comment.source = src;
  }
  if (body.author) comment.author = String(body.author).slice(0, 64);
  if (body.screenshot) comment.screenshot = String(body.screenshot).slice(0, 500);
  return comment;
}

export function createReviewCommentsMiddleware(options = {}) {
  const dataDir = path.resolve(options.dataDir || process.cwd());
  const routePrefix = String(options.routePrefix || '/api/review-comments').replace(/\/+$/, '');
  const jsonPath = path.join(dataDir, options.jsonFile || 'review-comments.json');
  const mdPath = path.join(dataDir, options.markdownFile || 'review-comments.md');
  const title = options.title || 'Web Critique Comments';
  const corsOrigin = options.corsOrigin || '*';
  const escapedPrefix = routePrefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const itemRe = new RegExp(`^${escapedPrefix}/([^/]+)$`);

  return async function reviewCommentsMiddleware(req, res, next) {
    const rawUrl = req.originalUrl || req.url || '/';
    let parsedUrl;
    try {
      parsedUrl = new URL(rawUrl, 'http://127.0.0.1');
    } catch {
      if (typeof next === 'function') return next();
      return sendJson(res, 400, { error: 'Invalid URL' }, corsOrigin);
    }
    const pathname = parsedUrl.pathname;

    if (pathname !== routePrefix && !pathname.startsWith(`${routePrefix}/`)) {
      if (typeof next === 'function') return next();
      return sendJson(res, 404, { error: `Unknown route: ${pathname}` }, corsOrigin);
    }

    if (req.method === 'OPTIONS') {
      res.writeHead(204, {
        'Access-Control-Allow-Origin': corsOrigin,
        'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type'
      });
      res.end();
      return;
    }

    try {
      if (req.method === 'GET' && pathname === `${routePrefix}/overlay.js`) {
        return sendAsset(res, path.join(SRC_DIR, 'overlay.js'), 'text/javascript; charset=utf-8', corsOrigin);
      }
      if (req.method === 'GET' && pathname === `${routePrefix}/overlay.css`) {
        return sendAsset(res, path.join(SRC_DIR, 'overlay.css'), 'text/css; charset=utf-8', corsOrigin);
      }

      if (pathname === routePrefix) {
        if (req.method === 'GET') {
          return sendJson(res, 200, { comments: loadComments(jsonPath), jsonPath, markdownPath: mdPath }, corsOrigin);
        }
        if (req.method === 'POST') {
          const body = await readJsonBody(req);
          const comment = buildComment(body);
          const comments = loadComments(jsonPath);
          comments.push(comment);
          saveComments(jsonPath, mdPath, comments, title);
          return sendJson(res, 201, { comment, comments }, corsOrigin);
        }
        if (req.method === 'DELETE') {
          const resolvedOnly = parsedUrl.searchParams.get('resolvedOnly') === '1';
          const comments = loadComments(jsonPath);
          const nextComments = resolvedOnly ? comments.filter((c) => c.status !== 'resolved') : [];
          saveComments(jsonPath, mdPath, nextComments, title);
          return sendJson(res, 200, { ok: true, comments: nextComments }, corsOrigin);
        }
      }

      const match = pathname.match(itemRe);
      if (match) {
        let id;
        try {
          id = decodeURIComponent(match[1]);
        } catch {
          return sendJson(res, 400, { error: 'Invalid comment ID encoding' }, corsOrigin);
        }
        const comments = loadComments(jsonPath);

        if (req.method === 'PATCH') {
          const body = await readJsonBody(req);
          const target = comments.find((c) => c.id === id);
          if (!target) return sendJson(res, 404, { error: 'Review comment not found' }, corsOrigin);
          if (typeof body.note === 'string' && body.note.trim()) target.note = body.note.trim().slice(0, 4000);
          if (ALLOWED_CATEGORIES.includes(body.category)) target.category = body.category;
          if (ALLOWED_SEVERITIES.includes(body.severity)) target.severity = body.severity;
          if (ALLOWED_STATUSES.includes(body.status)) target.status = body.status;
          if (typeof body.screenshot === 'string') {
            if (body.screenshot.trim()) target.screenshot = body.screenshot.trim().slice(0, 500);
            else delete target.screenshot;
          }
          if (typeof body.resolutionNote === 'string') {
            if (body.resolutionNote.trim()) target.resolutionNote = body.resolutionNote.trim().slice(0, 1000);
            else delete target.resolutionNote;
          }
          target.updatedAt = new Date().toISOString();
          saveComments(jsonPath, mdPath, comments, title);
          return sendJson(res, 200, { comment: target, comments }, corsOrigin);
        }

        if (req.method === 'DELETE') {
          const nextComments = comments.filter((c) => c.id !== id);
          if (nextComments.length === comments.length) {
            return sendJson(res, 404, { error: 'Review comment not found' }, corsOrigin);
          }
          saveComments(jsonPath, mdPath, nextComments, title);
          return sendJson(res, 200, { ok: true, comments: nextComments }, corsOrigin);
        }
      }

      return sendJson(res, 404, { error: `Unknown review-comments route: ${req.method} ${pathname}` }, corsOrigin);
    } catch (err) {
      return sendJson(res, err?.statusCode || 500, { error: err?.message || 'Internal server error' }, corsOrigin);
    }
  };
}

function serveStatic(res, rootDir, urlPath) {
  const cleanPath = decodeURIComponent(urlPath.split('?')[0]);
  const rel = cleanPath === '/' ? 'index.html' : cleanPath.replace(/^\/+/, '');
  const resolved = path.resolve(rootDir, rel);
  // Prevent directory traversal outside rootDir
  if (resolved !== rootDir && !resolved.startsWith(rootDir + path.sep)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Forbidden');
    return;
  }
  if (!fs.existsSync(resolved) || fs.statSync(resolved).isDirectory()) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found');
    return;
  }
  const ext = path.extname(resolved).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
  res.end(fs.readFileSync(resolved));
}

function parseCliArgs(argv) {
  const args = { port: 4321, host: '127.0.0.1', dir: process.cwd(), serveDemo: false, corsOrigin: '*' };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--port' && argv[i + 1]) args.port = Number(argv[++i]);
    else if (a === '--host' && argv[i + 1]) args.host = argv[++i];
    else if (a === '--dir' && argv[i + 1]) args.dir = argv[++i];
    else if (a === '--cors' && argv[i + 1]) args.corsOrigin = argv[++i];
    else if (a === '--serve-demo') args.serveDemo = true;
  }
  return args;
}

export function createReviewCommentsServer(options = {}) {
  const middleware = createReviewCommentsMiddleware(options);
  const demoRoot = path.join(PROJECT_ROOT, 'demo');
  const srcRoot = SRC_DIR;
  return http.createServer((req, res) => {
    middleware(req, res, () => {
      if (!options.serveDemo) {
        sendJson(res, 404, { error: 'Not found. Pass --serve-demo to serve demo/index.html.' }, options.corsOrigin || '*');
        return;
      }
      try {
        const pathname = new URL(req.url || '/', 'http://127.0.0.1').pathname;
        if (pathname.startsWith('/src/')) {
          serveStatic(res, srcRoot, pathname.slice(4));
        } else {
          serveStatic(res, demoRoot, pathname);
        }
      } catch {
        res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Bad request');
      }
    });
  });
}

function isDirectRun() {
  if (!process.argv[1]) return false;
  try {
    return fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
}

export function runServerCli(argv = []) {
  const args = parseCliArgs(argv);
  const server = createReviewCommentsServer({
    dataDir: args.dir,
    serveDemo: args.serveDemo,
    corsOrigin: args.corsOrigin
  });
  return new Promise((resolve) => {
    server.listen(args.port, args.host, () => {
      const base = `http://${args.host}:${args.port}`;
      console.log(`[universal-web-critique] API listening at ${base}/api/review-comments`);
      console.log(`[universal-web-critique] Files saved in ${path.resolve(args.dir)}`);
      if (args.serveDemo) console.log(`[universal-web-critique] Demo page: ${base}/`);
      resolve(server);
    });
  });
}

if (isDirectRun()) {
  runServerCli(process.argv.slice(2));
}
