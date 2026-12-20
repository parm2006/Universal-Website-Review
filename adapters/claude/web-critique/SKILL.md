---
name: web-critique
description: >
  Visual DOM commenting workflow for local web apps. Use for /web-critique,
  blind user reviews (first-time customer, recruiter, mobile user, QA),
  fixing open pins from review-comments.json ("fix my comments"), or verifying
  addressed pins in the 3-state loop (open -> addressed -> resolved).
argument-hint: "[review <url> [persona] | fix | verify <url>]"
---

# Web Critique (Claude Code)

A **repo-backed** visual review loop for **local, non-public web apps**. Humans click directly on elements in the browser (`?review=1` or `Alt+C`); pins save atomically into `review-comments.json` and `review-comments.md` in the repo so feedback survives server restarts or closed tabs.

## 3-State Loop

| Status | Markdown | Set by | Meaning |
| --- | --- | --- | --- |
| `open` | `[ ]` | Reviewer / human | Real defect observed on the live app. |
| `addressed` | `[~]` | Builder agent | Code changed + `resolutionNote` saved; awaiting live check. |
| `resolved` | `[x]` | Reviewer / human | Re-checked live at recorded route & viewport; confirmed fixed. |

## Compact Pin Schema (`review-comments.json`)

Array of objects:
- **Required:** `id`, `route`, `selector`, `tagName`, `rect` (`{ x, y, width, height }`), `viewport` (`{ width, height }`), `category` (`"UI / Layout" | "Bug" | "Copy" | "Feature" | "A11y"`), `severity` (`"low" | "medium" | "high" | "critical"`), `note`, `status` (`"open" | "addressed" | "resolved"`), `createdAt` (ISO string).
- **Optional:** `elementText`, `ariaLabel`, `placeholder`, `className`, `landmark`, `componentChain` (auto-captured React/Vue component path), `source` (dev `file:line`), `author`, `screenshot` (relative path), `resolutionNote`, `updatedAt`.

## Mode 1 — `review <url> [persona]` (Blind Reviewer)

When reviewing, spawn a fresh subagent with the **Agent** tool so it has zero code context.

**Strict blindness rule:** The reviewer **MUST NOT** call `Read`, `Grep`, `Glob`, or edit tools on application source files. It interacts strictly with the live running URL as a real person.

Personas:
- `first-time-customer` — Clarity in 5 seconds, pricing/signup friction, confusing jargon, dead ends.
- `recruiter-employer` — Load feel, credibility, concrete outcomes, easy contact/links.
- `impatient-mobile-user` — Inspect at `390x844`: overflow, cramped tap targets (<40px), wrapping headers, occluded controls.
- `skeptical-qa` — Exercise nav, tabs, buttons, and forms; check console errors, empty/error states, contrast, focus rings, typos.

Steps:
1. Open `<url>?review=1` (using a browser/Playwright MCP tool or headless Playwright script). If the overlay is not embedded in the app, inject it via `window.UniversalWebCritique` or collect DOM selector + rect + viewport directly.
2. Pin each distinct observable defect (one issue per pin) with `status: "open"` and `author: "<persona>"`. Keep auto-captured `componentChain` and `source` when present.
3. Save durably: `POST` each pin to `/api/review-comments` if the local middleware/server is running; otherwise write `review-comments.json` and a matching `review-comments.md` checklist directly.
4. Report counts (`open` / `addressed` / `resolved`), blockers, and file paths. Never fabricate defects.

## Mode 2 — `fix` (Builder Pass)

1. Read open pins from `GET /api/review-comments` or `review-comments.json` (JSON is the source of truth).
2. Filter `status === "open"`, sort by severity: `critical` → `high` → `medium` → `low`.
3. Locate the exact code using `componentChain`, `source`, `route`, `selector`, `elementText`, and `landmark`.
4. Apply the smallest clean fix for each pin and run relevant checks/tests.
5. Mark each fixed pin `status: "addressed"` with a 1-line `resolutionNote` via `PATCH /api/review-comments/:id` (or update `review-comments.json` + regenerate `review-comments.md`). **Never self-resolve** during an agentic loop. Leave blocked/unfixed pins `open` and explain why.

## Mode 3 — `verify <url>` (Reviewer Re-check & Loop)

1. Re-open the live app at each `status === "addressed"` pin's recorded `route` and `viewport` (without reading app source).
2. Satisfied → `PATCH` to `status: "resolved"` with a brief verification note.
3. Still broken or regressed → `PATCH` back to `status: "open"` with an updated note, and file new `open` pins for regressions.
4. Repeat **Mode 2 ↔ Mode 3** until `open === 0` and `addressed === 0` (cap at **3 rounds** by default, then escalate remaining pins to the user).
