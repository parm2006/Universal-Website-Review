---
name: web-critique
description: >
  Localhost visual DOM commenting overlay and blind-review loop for non-public
  web apps. Works across Antigravity, Claude Code, and Codex with bundled
  scripts/overlay.js (CSS inlined, quiet ?review=1 / Alt+C activation, auto
  React/Vue component detection) and scripts/server.mjs (saves pins atomically
  to review-comments.json and review-comments.md). Use for visual reviews,
  blind user critiques, "fix my comments", or verifying addressed pins.
---

# Universal Website Review

A single, self-contained **localhost** review skill for non-public web apps. Humans and reviewing agents click directly on DOM elements in the browser (`?review=1` or `Alt+C`); pins persist atomically inside the target repo (`review-comments.json` + `review-comments.md`) so feedback survives server restarts, crashes, or closed tabs.

Bundled scripts and runnable templates live right beside this file:
- `scripts/overlay.js` — single self-contained browser file (CSS baked in, quiet by default, auto React/Vue component detection, 3-state UI, `localStorage` and tab-scoped `sessionStorage` demo modes).
- `scripts/server.mjs` — zero-dep localhost middleware (Vite/Express) + standalone server (`node scripts/server.mjs --dir .`) + `--bundle`, `--bookmarklet`, `--status` helpers.
- `templates/try-it-now.js` — zero-dependency ES module (`launchReviewDemo`, `bindTryItNowButtons`) for launching a session-only demo overlay without overwriting an already-mounted instance.
- `templates/review-demo-page.html` — self-contained dark-theme interactive practice sandbox & guide page wired to `../scripts/overlay.js` with `data-storage="session"`.
- `templates/vite-dev-plugin.js` — ready-to-copy Vite dev middleware config mounting `/api/review-comments` and injecting the quiet overlay tag.

## Wire It Into a Localhost App

- **Vite / Express (zero separate process):** mount `createReviewCommentsMiddleware({ dataDir: process.cwd() })` from `scripts/server.mjs` in dev config, then add `<script src="/api/review-comments/overlay.js" data-endpoint="/api/review-comments" defer></script>` to dev HTML.
- **Any other dev server (Python, Rails, Go, static HTML):** run `node scripts/server.mjs --port 4321 --dir <repo>` and load `http://127.0.0.1:4321/api/review-comments/overlay.js` (or inject `buildSelfContainedBundle()` via Playwright).
- **Session-only demo mode (public showcases / interactive sandboxes):** omit `data-endpoint` (or set `endpoint: ""`) and pass `data-storage="session"` (or `storage: "session"` in `window.UWC_CONFIG`). Zero `fetch()` calls, zero server writes, private to the current browser tab via `sessionStorage`, cleared automatically when the tab closes, and displays a `"Session Demo · Private to your tab"` pill in the drawer. Pair with `templates/try-it-now.js` to wire "Try it now" buttons safely (preserving scroll position and calling `window.UniversalWebCritique.activate({ commentMode, drawerOpen })`).
- **Quiet by default:** zero DOM chrome and zero API calls until `?review=1` (`?uwc=1`), `Alt+C`, or `window.UniversalWebCritique.activate({ commentMode, drawerOpen })`. Add `data-visible-by-default="true"` (or `--visible`) only when you want the dock shown immediately.

- **Compact Pin Drawer (`Comments (N)`):** Opens on the `All` filter by default with live counts (`All / Open / Addressed / Resolved`) and separates cards into **New / Open**, **Addressed**, and **Resolved** sections (collapsible) with a **Clear Addressed** action (`DELETE /api/review-comments?addressedOnly=1`). Clicking any comment card (or its `Locate` button) smoothly scrolls to and spotlights that exact DOM element with a pulsing `#N` ring (falling back to saved `rect.y` with a toast if removed/moved), and self-guards against host `inert`.
- **Self-contained user commands:** Whenever giving the user a command to run, prefix it with a `cd` / `Set-Location` to the exact working directory so it can be pasted and run from anywhere.

## 3-State Verification Loop

| Status | Markdown | Set by | Meaning |
| --- | --- | --- | --- |
| `open` | `[ ]` | Reviewer / human | Real defect observed on the live app. |
| `addressed` | `[~]` | Builder agent | Code changed + `resolutionNote` saved; awaiting live check. |
| `resolved` | `[x]` | Reviewer / human | Re-checked live at recorded route & viewport; confirmed fixed. |

## Compact Pin Schema (`review-comments.json`)

JSON array of comment objects:
- **Required:** `id`, `route`, `selector`, `tagName`, `rect` (`{ x, y, width, height }`), `viewport` (`{ width, height }`), `category` (`"UI / Layout" | "Bug" | "Copy" | "Feature" | "A11y"`), `severity` (`"low" | "medium" | "high" | "critical"`), `note`, `status` (`"open" | "addressed" | "resolved"`), `createdAt` (ISO string).
- **Optional:** `elementText`, `ariaLabel`, `placeholder`, `className`, `landmark`, `componentChain` (auto-captured React/Vue component chain), `source` (dev `file:line`), `author`, `screenshot` (relative path), `resolutionNote`, `updatedAt`.

## Protocol A — Blind Reviewer Agent (Critique Pass)

**Strict blindness rule:** A blind reviewer **MUST NOT read, search, or edit application source files**. Interact strictly with the live running URL as a real person.

Personas:
- `first-time-customer` — Is value obvious in 5 seconds? Clear signup/pricing? Any jargon or dead ends?
- `recruiter-employer` — Load feel, credibility, concrete outcomes, effortless contact/links.
- `impatient-mobile-user` — Inspect at `390x844`: overflow, cramped tap targets (<40px), wrapping headers, occluded buttons.
- `skeptical-qa` — Exercise nav, tabs, buttons, and forms; catch console errors, empty/error states, low contrast, missing focus rings, typos.

Steps:
1. Open `<url>?review=1` (via browser automation or Playwright). If not embedded, inject `scripts/overlay.js` via `injectIntoPlaywrightPage(page, { endpoint, author })`.
2. Pin each distinct observable defect (one atomic issue per pin) with `status: "open"` and `author: "<persona>"`. Keep auto-captured `componentChain` and `source` when present.
3. Save durably: `POST` each pin to `/api/review-comments` (or write `review-comments.json` + `review-comments.md` directly if CSP blocks localhost `fetch`).
4. Never fabricate defects. Return counts (`open` / `addressed` / `resolved`), blockers, and file paths.

## Protocol B — Builder / Coding Agent (Fix Pass / "fix my comments")

1. Read pins from `GET /api/review-comments` or `review-comments.json` (JSON is the source of truth).
2. Filter `status === "open"`, sort by severity: `critical` → `high` → `medium` → `low`.
3. Locate code using `componentChain`, `source`, `route`, `selector`, `elementText`, and `landmark`.
4. Apply the smallest clean fix and run relevant checks/tests.
5. Mark each fixed pin `status: "addressed"` with a concise 1-line `resolutionNote` via `PATCH /api/review-comments/:id` (or update `review-comments.json` + regenerate `review-comments.md`). **Never self-resolve** during a multi-round agent review loop. Leave blocked/unfixed pins `open` and explain why.

## Protocol C — Reviewer Verification & Repeat Loop

1. Re-open the live app at each `status === "addressed"` pin's recorded `route` and `viewport` (without reading app source).
2. Satisfied → `PATCH` to `status: "resolved"` with a brief verification note.
3. Still broken or regressed → `PATCH` back to `status: "open"` with an updated note, and add new `open` pins for regressions.
4. Repeat **B ↔ C** until `open === 0` and `addressed === 0` (cap at **3 rounds** by default, then escalate remaining items to a human).

## Subagent Prompt Templates

**Blind Reviewer Prompt:**
```text
You are a blind reviewer inspecting a live localhost web app.
Do NOT read, search, or edit application source files.
Target URL: {{URL}}?review=1 | Persona: {{PERSONA}} | Viewports: {{VIEWPORTS}} | Round: {{ROUND}}
Endpoint: {{ENDPOINT}} | Output dir: {{OUTPUT_DIR}}

1. Open {{URL}}?review=1 (or press Alt+C) at the requested viewports.
2. If Round >= 2: check every status="addressed" pin live at its recorded route & viewport.
   Satisfied -> PATCH status="resolved". Still broken -> PATCH status="open" with follow-up note.
3. Inspect strictly as {{PERSONA}} across UI / Layout, Bug, Copy, Feature, A11y.
4. POST each distinct defect with status="open", author="{{PERSONA}}", selector, rect, viewport,
   category, severity, note, and auto-captured componentChain/source.
5. Return open/addressed/resolved counts, blockers, and saved file paths.
```

**Builder Prompt:**
```text
Fix open review pins in {{REPO_DIR}} (endpoint: {{ENDPOINT}}).
1. Read status="open" pins from GET {{ENDPOINT}} or {{REPO_DIR}}/review-comments.json.
   Sort critical -> high -> medium -> low.
2. Locate code via componentChain, source, route, selector, elementText, landmark.
3. Apply minimal clean fixes and run relevant checks.
4. PATCH each fixed pin to status="addressed" with a 1-line resolutionNote (do NOT self-resolve).
   Leave unfixed/blocked pins as "open" with the reason.
```
