# Universal Website Review

A zero-dependency, browser-first visual commenting tool and AI agent loop for **local, non-public web apps**. Add it to your localhost dev setup, press `Alt+C` (or open `?review=1`), and **click directly on elements in the browser** to pin structured feedback straight into your repo (`review-comments.json` + `review-comments.md`).

> **You never use a CLI to comment on elements.** All pinning happens visually in the browser. Just like a local dev server saving an API key to `.env`, localhost middleware catches each browser pin and saves it to `review-comments.json` + `review-comments.md` on disk.

## What & Why

- **Click elements, not paragraphs:** pins capture a resilient CSS selector, bounding rect, viewport, route/hash, snippet, nearest landmark, and — in React/Vue dev mode — automatic `componentChain` and `source` (`file:line`) with no manual hidden IDs.
- **Durable repo storage:** writes atomically to `review-comments.json` and `review-comments.md` so feedback survives server restarts, crashes, or closed tabs.
- **Quiet by default:** invisible during normal browsing (zero DOM chrome, zero network calls) until activated with `?review=1` (`?uwc=1`) or `Alt+C`.
- **3-state Reviewer ↔ Builder loop:** `open` (`[ ]`) → `addressed` (`[~]`) → `resolved` (`[x]`), so a builder agent never closes its own work without live verification.
- **Zero dependencies, no build step:** Node.js `>=18` and plain browser JS/CSS.

## Primary Setup (Zero Separate CLI)

If your app already uses Vite or Express, add 3 lines to your dev config — pins save inside your normal `npm run dev` with no extra terminal or CLI:

### Vite (`vite.config.js`)

```js
import { createReviewCommentsMiddleware } from './path/to/Universal-Website-Review/src/server.mjs';

export default {
  plugins: [
    {
      name: 'web-critique',
      configureServer(server) {
        server.middlewares.use(createReviewCommentsMiddleware({ dataDir: process.cwd() }));
      }
    }
  ]
};
```

Add the quiet script tag to `index.html` (dev/preview only):

```html
<script src="/api/review-comments/overlay.js" data-endpoint="/api/review-comments" defer></script>
```

### Express / Node HTTP

```js
import express from 'express';
import { createReviewCommentsMiddleware } from './path/to/Universal-Website-Review/src/server.mjs';

const app = express();
app.use(createReviewCommentsMiddleware({ dataDir: '.' }));
// Also works when app.use(express.json()) runs before it.
```

### React / Next.js Client Component (dev-only)

```tsx
'use client';
import { useEffect } from 'react';

export function DevCritique() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'development') return;
    const s = document.createElement('script');
    s.src = '/api/review-comments/overlay.js';
    s.dataset.endpoint = '/api/review-comments';
    document.head.appendChild(s);
    return () => {
      window.UniversalWebCritique?.unmount();
      s.remove();
    };
  }, []);
  return null;
}
```

### Plain HTML (`localStorage` fallback when no server is running)

```html
<link rel="stylesheet" href="./src/overlay.css">
<script src="./src/overlay.js" defer></script>
```

Omitting `<link>` works too — `overlay.js` auto-loads the sibling `overlay.css`. Press `Alt+C` or append `?review=1` to activate (add `data-visible-by-default="true"` only if you want the dock always shown).

## Try the Demo

```bash
cd Universal-Website-Review
npm run demo
```

Open `http://127.0.0.1:4321/`, press **Alt+C** (or click **Comment**), click any element, pick a category and severity, and save. The demo page sets `data-visible-by-default="true"` so the dock shows immediately.

## Architecture

```text
Your Running Dev App (React / Vue / Next / Vite / Static HTML)
  └─ src/overlay.js + src/overlay.css  (quiet until ?review=1 or Alt+C)
       ├─ With Vite/Express middleware (or optional standalone server)
       │    ├─ review-comments.json  (atomic repo file — source of truth)
       │    └─ review-comments.md    (human-readable 3-state checklist)
       └─ Without a server: localStorage fallback + Copy/Export MD/JSON

Blind Reviewer Agent (no source reads) ──[open]──▶ Builder Agent (fixes code)
         ▲                                               │
         └──────[resolved or reopen]──[addressed]────────┘
```

## Optional Standalone Helper & CLI

You only need `src/cli.mjs` if you are **not** using Vite/Express middleware (for example, static HTML, Python, Rails, or Go dev servers), or if you want a quick single-file bundle / status check:

```bash
# Optional local file-writer when your dev server isn't Vite/Express
node src/cli.mjs serve --port 4321 --dir .

# Emit a single self-contained JS bundle (CSS inlined, quiet by default)
node src/cli.mjs bundle --endpoint /api/review-comments --out public/critique.js

# Generate a bookmarklet loader URI for any open localhost tab
node src/cli.mjs bookmarklet --server http://127.0.0.1:4321

# Check open / addressed / resolved counts (exit 1 if unresolved with --fail-on-open)
node src/cli.mjs status --dir . --fail-on-open
```

Pass `--visible` to `bundle` or `bookmarklet` to show the dock immediately without `?review=1` or `Alt+C`.

## Playwright / Browser Subagent Injection

```js
import { injectIntoPlaywrightPage } from './path/to/Universal-Website-Review/src/inject.mjs';

await injectIntoPlaywrightPage(page, {
  endpoint: 'http://127.0.0.1:4321/api/review-comments',
  author: 'first-time-customer',
  visibleByDefault: true
});
```

## HTTP API

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/review-comments` | List comments (`{ comments, jsonPath, markdownPath }`) |
| `POST` | `/api/review-comments` | Create `open` comment; writes JSON + MD atomically (`201`) |
| `PATCH` | `/api/review-comments/:id` | Update `note`, `category`, `severity`, `status` (`open` \| `addressed` \| `resolved`), `screenshot`, `resolutionNote` |
| `DELETE` | `/api/review-comments/:id` | Delete one comment |
| `DELETE` | `/api/review-comments?resolvedOnly=1` | Clear only `resolved` comments (keeps `open` and `addressed`) |
| `GET` | `/api/review-comments/overlay.js` | Serve overlay script |
| `GET` | `/api/review-comments/overlay.css` | Serve overlay stylesheet |

## Comment JSON Schema

Full Draft 2020-12 schema: [`src/schema.json`](./src/schema.json).

```json
[
  {
    "id": "wc-1766263115000-ab12cd",
    "route": "/#/pricing",
    "selector": "[data-testid=\"plan-team\"]",
    "tagName": "button",
    "elementText": "Choose Team",
    "landmark": "Simple pricing",
    "componentChain": ["PricingPage", "PlanCard", "ActionButton"],
    "source": "components/PlanCard.tsx:42",
    "rect": { "x": 520, "y": 290, "width": 134, "height": 38 },
    "viewport": { "width": 1280, "height": 800 },
    "category": "A11y",
    "severity": "high",
    "author": "first-time-customer",
    "screenshot": "critique-shots/plan-team.png",
    "note": "Increase contrast on the primary button hover state.",
    "status": "addressed",
    "resolutionNote": "Raised hover background contrast to #1e40af.",
    "createdAt": "2026-12-20T20:38:35.000Z",
    "updatedAt": "2026-12-20T20:42:10.000Z"
  }
]
```

- **Categories:** `UI / Layout`, `Bug`, `Copy`, `Feature`, `A11y`
- **Severities:** `low`, `medium`, `high`, `critical`
- **Statuses:** `open` (`[ ]`), `addressed` (`[~]`), `resolved` (`[x]`)
- **Keyboard shortcuts:** `Alt+C` activates / toggles Comment Mode, `Shift+Click` interacts normally while in Comment Mode, `Enter` saves, `Shift+Enter` inserts a newline, `Esc` cancels or exits.

## Agent Skills (Antigravity, Claude Code & Codex)

Each adapter is self-contained and teaches the same 3-state blind-review ↔ builder loop:

| Agent | Source in this repo | Install path |
| --- | --- | --- |
| **Antigravity** | [`plugin.json`](./plugin.json) + [`skills/web-critique/`](./skills/web-critique/SKILL.md) | `~/.gemini/config/plugins/universal-website-review` |
| **Claude Code** | [`adapters/claude/web-critique/`](./adapters/claude/web-critique/SKILL.md) | `~/.claude/skills/web-critique/` or `<repo>/.claude/skills/web-critique/` |
| **Codex** | [`adapters/codex/web-critique/`](./adapters/codex/web-critique/SKILL.md) (with `agents/openai.yaml`) | `~/.codex/skills/web-critique/` or `<repo>/.agents/skills/web-critique/` |

## Sharing & Publishing

- **GitHub repo:** Push this folder to GitHub so any team can drop in the middleware/script and copy the skill for Antigravity, Claude Code, or Codex.
- **npm package (optional):** `package.json` defines `exports`, `bin` (`web-critique`), `files` (including `src`, `skills`, and `adapters`), and `license`. Publish under your chosen name with `npm publish --access public`.

## Scope & Security Notes

- Built for **local development and non-public review** — do not expose the storage endpoint to public multi-tenant traffic.
- Standalone server binds to `127.0.0.1` by default, limits JSON bodies to 1 MB, writes files atomically, and blocks path traversal in demo static serving.
- Default CORS header is `*` for local cross-port dev and bookmarklets — override with `--cors <origin>` or `{ corsOrigin }` if needed.
- Overlay renders all user text via `textContent` (no `innerHTML`).

## License

[MIT](./LICENSE)
