# Universal Website Review

A self-contained, 6-file visual commenting overlay and AI review skill for **localhost, non-public web apps**. Works identically across **Antigravity, Claude Code, and Codex** — zero dependencies, zero build step, CSS baked straight into `scripts/overlay.js`.

```text
Universal-Website-Review/
├── SKILL.md               # Single shared skill (all 3 agents, personas, 3-state loop, prompt templates)
├── README.md              # Quickstart & install
├── LICENSE                # MIT
├── .gitignore
└── scripts/
    ├── overlay.js         # Single drop-in browser file (JS + CSS inlined, quiet by default)
    └── server.mjs         # Localhost middleware + standalone server + bundle/bookmarklet/status helpers
```

> **All commenting happens visually in the browser** (`?review=1` or `Alt+C`). Just like a dev server saving an API key to `.env`, localhost middleware catches each browser pin and saves it atomically to `review-comments.json` and `review-comments.md` in your repo.

## Install as a Skill (Clone Once)

Clone straight into your shared hub or any agent's skills directory:

```bash
# Antigravity
git clone https://github.com/parm2006/Universal-Website-Review.git ~/.gemini/config/skills/web-critique

# Claude Code
git clone https://github.com/parm2006/Universal-Website-Review.git ~/.claude/skills/web-critique

# Codex
git clone https://github.com/parm2006/Universal-Website-Review.git ~/.codex/skills/web-critique
```

Or keep one copy in a shared AI-Hub folder and point all three agents at `SKILL.md`.

## Add to Any Localhost App

### Vite (`vite.config.js` — zero separate process)

```js
import { createReviewCommentsMiddleware } from './path/to/scripts/server.mjs';

export default {
  plugins: [{
    name: 'web-critique',
    configureServer(server) {
      server.middlewares.use(createReviewCommentsMiddleware({ dataDir: process.cwd() }));
    }
  }]
};
```

Add one quiet tag to dev HTML (invisible until `?review=1` or `Alt+C`):

```html
<script src="/api/review-comments/overlay.js" data-endpoint="/api/review-comments" defer></script>
```

### Express / Node HTTP

```js
import express from 'express';
import { createReviewCommentsMiddleware } from './path/to/scripts/server.mjs';

const app = express();
app.use(createReviewCommentsMiddleware({ dataDir: '.' }));
```

### Any Other Dev Server (Python, Rails, Go, Static HTML)

```bash
node scripts/server.mjs --port 4321 --dir /path/to/your-repo
```

Then include `<script src="http://127.0.0.1:4321/api/review-comments/overlay.js" data-endpoint="http://127.0.0.1:4321/api/review-comments" defer></script>` (or copy `scripts/overlay.js` directly for `localStorage`-only fallback with Copy/Export Markdown & JSON).

### Helpers Built Into `scripts/server.mjs`

```bash
node scripts/server.mjs --bundle --endpoint /api/review-comments --out critique.js
node scripts/server.mjs --bookmarklet --server http://127.0.0.1:4321
node scripts/server.mjs --status --dir . --fail-on-open
```

Pass `--visible` to `--bundle` or `--bookmarklet` (or `data-visible-by-default="true"` on the `<script>` tag) to show the dock immediately without `?review=1` or `Alt+C`.

### Playwright / Browser Subagent Injection

```js
import { injectIntoPlaywrightPage } from './path/to/scripts/server.mjs';

await injectIntoPlaywrightPage(page, {
  endpoint: 'http://127.0.0.1:4321/api/review-comments',
  author: 'first-time-customer',
  visibleByDefault: true
});
```

## Features

- **Quiet by default:** 0 DOM chrome and 0 API calls until `?review=1` (`?uwc=1`), `Alt+C`, or `UniversalWebCritique.activate()`.
- **Auto component detection:** reads React dev fibers (`__reactFiber$` / `_debugSource`) and Vue 2/3 component chains (`componentChain`, `source`) automatically — no manual hidden IDs.
- **3-state Reviewer ↔ Builder loop:** `open` (`[ ]`) → `addressed` (`[~]`) → `resolved` (`[x]`), with `Open | Addressed | Resolved | All` filters, cross-route `Locate`, `Edit`, `Delete`, `Copy MD`, `Export MD/JSON`.
- **Shortcuts:** `Alt+C` toggles Comment Mode, `Shift+Click` interacts normally while commenting, `Enter` saves, `Shift+Enter` inserts newline, `Esc` cancels/exits.
- **Safe for localhost:** binds to `127.0.0.1` by default, 1 MB body cap, atomic temp-file + rename writes, `textContent`-only rendering (no `innerHTML`). Default CORS is `*` for local cross-port dev — pass `--cors <origin>` if needed.

## License

[MIT](./LICENSE)
