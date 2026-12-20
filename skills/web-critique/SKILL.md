---
name: web-critique
description: >
  Repo-backed local visual review tool and multi-round Reviewer ↔ Builder loop
  for non-public web apps. Supports blind-review personas (customer, recruiter,
  mobile user, QA), automatic React/Vue component detection, quiet ?review=1 /
  Alt+C activation, and 3-state pin verification (open → addressed → resolved).
---

# Universal Website Review

A **localhost, repo-first** visual review tool for non-public web apps (dev servers, local prototypes, staging previews behind auth). Pins persist atomically to `review-comments.json` and `review-comments.md` inside the repository so comments survive server crashes, restarts, or closed tabs.

Subagent prompt templates: [references/subagent-prompt.md](references/subagent-prompt.md).

## Compact Pin Schema (`review-comments.json`)

Array of objects:
- **Required:** `id`, `route`, `selector`, `tagName`, `rect` (`{ x, y, width, height }`), `viewport` (`{ width, height }`), `category` (`"UI / Layout" | "Bug" | "Copy" | "Feature" | "A11y"`), `severity` (`"low" | "medium" | "high" | "critical"`), `note`, `status` (`"open" | "addressed" | "resolved"`), `createdAt` (ISO string).
- **Optional:** `elementText`, `ariaLabel`, `placeholder`, `className`, `landmark`, `componentChain` (auto-captured React/Vue component path), `source` (dev `file:line`), `author`, `screenshot` (relative path), `resolutionNote`, `updatedAt`.

## 3-State Verification Loop

| Status | Markdown | Who sets it | Meaning |
| --- | --- | --- | --- |
| `open` | `[ ]` | Reviewer (or human) | Defect observed on live app; needs a fix. |
| `addressed` | `[~]` | Builder / coding agent | Code changed and `resolutionNote` recorded; waiting for reviewer verification. |
| `resolved` | `[x]` | Reviewer (or human) | Re-checked live at the recorded route & viewport and confirmed fixed. |

Check queue status at any time with:

```bash
node src/cli.mjs status --dir .
```

## Protocol A — Blind Reviewer Agent (Critique Pass)

**Strict blindness rule:** A blind reviewer **MUST NOT read application source code**. Interact strictly with the live running URL as a real person.

1. **Pick a persona** (or use the one assigned):
   - `first-time-customer` — Is the value proposition obvious in 5 seconds? Is signup/pricing clear and trustworthy? Any confusing jargon or dead ends?
   - `recruiter-employer` — Does the site load fast, look credible, highlight real outcomes clearly, and make contact/links effortless?
   - `impatient-mobile-user` — Inspect at `390x844`. Check horizontal overflow, tiny tap targets (<40px), wrapping banners/headers, obscured buttons, and slow forms.
   - `skeptical-qa` — Click every nav link, button, tab, and form. Look for console errors, broken empty/error states, low contrast, missing focus rings, and copy typos.
2. **Activate the overlay** on the target URL:
   - If already installed in the repo (quiet mode by default): open with `?review=1` (or press `Alt+C`).
   - Otherwise: inject the self-contained bundle from `web-critique bundle` (with `--endpoint http://127.0.0.1:4321/api/review-comments` when the local storage server is running).
   - If CSP blocks `fetch` to localhost, collect pins via `window.UniversalWebCritique.addComment(...)` or DOM inspection and write `review-comments.json` + `review-comments.md` directly.
3. **Pin every real defect** with `status: "open"`, `author: "<persona>"`:
   - Capture `route`, resilient `selector`, `tagName`, `elementText`, `ariaLabel`/`placeholder`/`landmark`, `rect`, `viewport`, `category` (`UI / Layout` | `Bug` | `Copy` | `Feature` | `A11y`), `severity` (`low` | `medium` | `high` | `critical`), actionable `note`, and optional relative `screenshot` path.
   - In React/Vue dev apps, `overlay.js` automatically captures `componentChain` and `source` when available — keep them in the saved JSON.
4. **Save durably** to the repo via `POST /api/review-comments` (or write `review-comments.json` + `review-comments.md` directly).

### Critique Rules
- Report only issues actually observed at the inspected viewport/state; never fabricate defects.
- One atomic issue per pin.
- Keep notes actionable: state what is wrong and what "good" looks like from the persona's perspective.

## Protocol B — Builder / Coding Agent (Fix Pass)

1. **Read the queue:** Prefer `GET /api/review-comments` or read `review-comments.json` directly (JSON is the source of truth).
2. **Select open work:** Filter `status === "open"`. Process in severity order: `critical` → `high` → `medium` → `low`.
3. **Jump straight to code:** Use `componentChain` + `source` (when present), plus `route`, `selector`, `elementText`, and `landmark`.
4. **Make the smallest real fix:** Fix the root cause cleanly without touching unrelated files.
5. **Mark `addressed` — never self-resolve** during an agentic loop:
   - With server: `PATCH /api/review-comments/:id` with `{ "status": "addressed", "resolutionNote": "<1-line summary of change>" }`.
   - Without server: update `status`, `resolutionNote`, and `updatedAt` in `review-comments.json` and regenerate `review-comments.md` (via `formatReviewCommentsMarkdown` from `src/server.mjs`).
6. Leave pins you could not fix as `open` and explain the blocker clearly.

## Protocol C — Reviewer Verification & Repeat Loop

1. Re-open the live app at each pin's recorded `route` and `viewport` for every item with `status === "addressed"`.
2. **Satisfied?** `PATCH` to `{ "status": "resolved", "resolutionNote": "<brief verification note>" }`.
3. **Not satisfied or regressed?** `PATCH` back to `{ "status": "open" }` with an updated `note` explaining what still fails, and file new `open` pins for any new regressions.
4. **Repeat Protocols B ↔ C** until `open === 0` and `addressed === 0` (cap at **3 rounds** by default to avoid infinite loops; escalate remaining open pins to a human).
