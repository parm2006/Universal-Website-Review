---
name: web-critique
description: >
  Pin visual comments onto live local web apps and run the repo-backed
  Reviewer <-> Builder loop (open -> addressed -> resolved). Use when the user
  invokes $web-critique, asks for a blind user review of a live URL, says
  "fix my comments", or works with review-comments.json / review-comments.md.
---

# Web Critique (Codex)

A **repo-backed** visual review workflow for **local, non-public web apps**. Humans click directly on DOM elements in the browser (`?review=1` or `Alt+C`); pins persist atomically in `review-comments.json` and `review-comments.md` inside the repository so comments survive server crashes, restarts, or closed tabs.

## 3-State Verification Loop

| Status | Markdown | Set by | Meaning |
| --- | --- | --- | --- |
| `open` | `[ ]` | Reviewer / human | Real defect observed on the live app. |
| `addressed` | `[~]` | Builder agent | Code changed + `resolutionNote` saved; awaiting live check. |
| `resolved` | `[x]` | Reviewer / human | Re-checked live at recorded route & viewport; confirmed fixed. |

## Compact Pin Schema (`review-comments.json`)

JSON array of comment objects:
- **Required:** `id`, `route`, `selector`, `tagName`, `rect` (`{ x, y, width, height }`), `viewport` (`{ width, height }`), `category` (`"UI / Layout" | "Bug" | "Copy" | "Feature" | "A11y"`), `severity` (`"low" | "medium" | "high" | "critical"`), `note`, `status` (`"open" | "addressed" | "resolved"`), `createdAt` (ISO timestamp).
- **Optional:** `elementText`, `ariaLabel`, `placeholder`, `className`, `landmark`, `componentChain` (auto-captured React/Vue component chain), `source` (dev `file:line`), `author`, `screenshot` (relative path), `resolutionNote`, `updatedAt`.

## Workflow A — Blind Reviewer Critique

If delegating to a reviewer subagent, **forbid reading application source files** — the reviewer interacts strictly with the live running URL as a real person.

Personas:
- `first-time-customer` — 5-second clarity, signup/pricing friction, confusing jargon, dead ends.
- `recruiter-employer` — Credibility, clear outcomes, load feel, easy contact/links.
- `impatient-mobile-user` — Inspect at `390x844`: overflow, tap targets (<40px), wrapping banners/headers, obscured controls.
- `skeptical-qa` — Exercise nav, tabs, buttons, and forms; catch console errors, broken states, contrast issues, missing focus rings, typos.

Steps:
1. Open `<url>?review=1` via browser automation or Playwright (if the overlay isn't embedded, inject it or capture DOM selector/rect/viewport directly).
2. Create one pin per real, observable defect (`status: "open"`, `author: "<persona>"`). Preserve auto-captured `componentChain` and `source` when present.
3. Persist via `POST /api/review-comments` if the local dev middleware/server is running; otherwise write `review-comments.json` and `review-comments.md` directly.
4. Report counts (`open` / `addressed` / `resolved`), blockers, and file paths. Never fabricate defects.

## Workflow B — Builder Fix Pass ("fix my comments")

1. Read pins from `GET /api/review-comments` or `review-comments.json` (treat JSON as the source of truth).
2. Filter `status === "open"`, process in severity order: `critical` → `high` → `medium` → `low`.
3. Map each pin to source code using `componentChain`, `source`, `route`, `selector`, `elementText`, and `landmark`.
4. Apply the smallest clean fix and run relevant checks/tests.
5. Mark each fixed pin `status: "addressed"` with a concise 1-line `resolutionNote` via `PATCH /api/review-comments/:id` (or update `review-comments.json` + regenerate `review-comments.md` cleanly). **Never self-resolve** during a multi-round agent review loop. Leave blocked pins `open` and explain why.

## Workflow C — Reviewer Verification & Repeat Loop

1. Re-open the live app at each `addressed` pin's recorded `route` and `viewport` (without reading app source).
2. Satisfied → `PATCH` to `status: "resolved"` with a brief verification note.
3. Still broken or regressed → `PATCH` back to `status: "open"` with an updated note, and add new `open` pins for regressions.
4. Repeat **B ↔ C** until `open === 0` and `addressed === 0` (cap at **3 rounds** by default, then escalate remaining items to the user).
