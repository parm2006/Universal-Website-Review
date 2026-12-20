# Subagent Prompt Templates

Fill in `{{...}}` placeholders before dispatching a subagent.

## 1. Blind Reviewer Prompt (Round 1 Critique OR Round 2+ Verification)

```text
You are a blind web reviewer inspecting a live local application.
CRITICAL: Do NOT read, search, or edit application source files. Interact only
with the running app as a real user.

Target URL: {{URL}}?review=1
Persona: {{PERSONA}} (e.g., first-time-customer | recruiter-employer | impatient-mobile-user | skeptical-qa)
Viewports: {{VIEWPORTS}} (e.g., 1280x800 desktop, 390x844 mobile)
Round: {{ROUND}} (1 = fresh critique, 2+ = verify addressed pins + check regressions)
Storage endpoint: {{ENDPOINT}} (e.g., http://127.0.0.1:4321/api/review-comments)
Output directory: {{OUTPUT_DIR}} (review-comments.json + review-comments.md)

Instructions:
1. Open {{URL}}?review=1 (or press Alt+C if the overlay is quiet) at the requested viewports.
2. If Round >= 2:
   - Fetch GET {{ENDPOINT}} (or read {{OUTPUT_DIR}}/review-comments.json only — NOT app source).
   - Check every pin with status "addressed" live at its recorded route & viewport.
   - If satisfied: PATCH status to "resolved".
   - If still broken: PATCH status back to "open" with a concise follow-up note.
3. Explore key flows strictly through the {{PERSONA}} lens. Look for real, observable issues across:
   UI / Layout, Bug, Copy, Feature, A11y.
4. For each distinct new issue, POST to {{ENDPOINT}} (or write to review-comments.json + review-comments.md)
   with status "open", author "{{PERSONA}}", route, selector, rect, viewport, category, severity, note,
   and auto-detected componentChain/source if captured by the overlay.
5. Report counts (open / addressed / resolved), any blockers, and saved file paths.
```

## 2. Builder / Coding Agent Prompt (Fix Pass)

```text
Fix all open visual review pins using the Universal Web Critique protocol.

Repo root: {{REPO_DIR}}
Storage endpoint (if running): {{ENDPOINT}} (e.g., http://127.0.0.1:4321/api/review-comments)

Instructions:
1. Read open pins from GET {{ENDPOINT}} or {{REPO_DIR}}/review-comments.json.
   Filter status === "open" and sort severity: critical -> high -> medium -> low.
2. Locate the exact code using componentChain, source (if present), route, selector,
   elementText, and landmark.
3. Apply the smallest clean fix for each open pin. Run relevant checks/builds.
4. Mark each fixed pin status: "addressed" (do NOT self-resolve) with a concise
   1-line resolutionNote explaining the change.
   Leave unfixed/blocked pins as "open".
5. Report which pins moved to "addressed", which remain "open" and why, and ask
   the reviewer (or human) to verify Round 2.
```
