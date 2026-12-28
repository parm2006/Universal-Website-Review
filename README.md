# Universal Website Review

A self-contained visual commenting overlay and AI review skill for **localhost, non-public web apps** (plus a tab-scoped session demo mode for interactive showcases). Works identically across **Antigravity, Claude Code, and Codex** — zero dependencies, zero build step, CSS baked straight into `scripts/overlay.js`.

```text
Universal-Website-Review/
├── SKILL.md               # Single shared skill (all 3 agents, personas, 3-state loop, prompt templates)
├── README.md              # Quickstart & install
├── LICENSE                # MIT
├── .gitignore
├── scripts/
│   ├── overlay.js         # Single drop-in browser file (JS + CSS inlined, quiet by default, session demo mode)
│   └── server.mjs         # Localhost middleware + standalone server + bundle/bookmarklet/status helpers
└── templates/
    ├── try-it-now.js          # Zero-dep ES module to launch session-only demo mode from any button
    ├── review-demo-page.html  # Self-contained interactive practice sandbox & walkthrough page
    └── vite-dev-plugin.js     # Ready-to-copy Vite dev middleware + quiet overlay tag plugin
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

### Ready-to-Copy Templates (`templates/`)

- **`templates/try-it-now.js`:** ES module exporting `launchReviewDemo()` and `bindTryItNowButtons()` to start a private `sessionStorage` demo from any button without double-loading an existing overlay or losing scroll position.
- **`templates/review-demo-page.html`:** Standalone dark-theme sandbox page teaching pin creation, card jump/locate, the 3-state loop, and skill installation (`data-storage="session"`).
- **`templates/vite-dev-plugin.js`:** Copy into a Vite project to mount `createReviewCommentsMiddleware` at `/api/review-comments` and inject the quiet dev overlay tag automatically.

### Session-Only Demo Mode (`storage: "session"`)

Use `data-storage="session"` on the `<script>` tag (or `storage: "session"` with `endpoint: ""` in `window.UWC_CONFIG`) to run the full overlay with zero server writes. Pins stay private to the current browser tab in `sessionStorage`, clear when the tab closes, and the drawer shows a **Session Demo · Private to your tab** status pill.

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

- **Quiet by default:** 0 DOM chrome and 0 API calls until `?review=1` (`?uwc=1`), `Alt+C`, or `UniversalWebCritique.activate({ commentMode, drawerOpen })`.
- **Session-only demo mode:** `storage: "session"` / `data-storage="session"` keeps pins in `sessionStorage` (private to the tab, cleared on close) with zero server calls.
- **Auto component detection:** reads React dev fibers (`__reactFiber$` / `_debugSource`) and Vue 2/3 component chains (`componentChain`, `source`) automatically — no manual hidden IDs.
- **3-state Reviewer ↔ Builder loop:** `open` (`[ ]`) → `addressed` (`[~]`) → `resolved` (`[x]`), with `Open | Addressed | Resolved | All` filters, cross-route `Locate`, `Edit`, `Delete`, `Copy MD`, `Export MD/JSON`.
- **Shortcuts:** `Alt+C` toggles Comment Mode, `Shift+Click` interacts normally while commenting, `Enter` saves, `Shift+Enter` inserts newline, `Esc` cancels/exits.
- **Safe for localhost:** binds to `127.0.0.1` by default, 1 MB body cap, atomic temp-file + rename writes, `textContent`-only rendering (no `innerHTML`). Default CORS is `*` for local cross-port dev — pass `--cors <origin>` if needed.

## License

[MIT](./LICENSE)
