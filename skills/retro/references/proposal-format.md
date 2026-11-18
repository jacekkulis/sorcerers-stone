# Proposal file format

One file per retrospective: `~/claude-history/retro/proposals/YYYY-MM-DD.md` (a second run on the
same day appends `-2`). `tools/history/cases.mjs` reads `until:` to start the next window, and the
session-start reminder counts the `Status:` lines - keep both exactly as shown.

~~~md
---
description: Retro 2026-11-08 - 3 proposals (guard pattern, rule patch, skill archive)
since: 2026-11-01T10:00:00.000Z
until: 2026-11-08T09:30:00.000Z
---

# Retro 2026-11-08

Window: 41 failure cases (12 interrupt, 9 correction, ...). Dropped as false positives: 6.

## P1 - Never weaken a test to reach green

Status: open
Kind: rule
Target: rules/testing.md
Lesson: A failing test is the loop working; deleting or skipping it hides the bug.
Evidence: 3 cases - correction 2026-11-03 (session 1a2b...), correction 2026-11-05 (session 9f8e...)
Check: none - judgement, not mechanically checkable

```diff
+- Do not delete, skip or weaken a test to make a task pass.
```
~~~

Fields:

- `Status` - `open` until the user decides, then `landed` or `rejected` (append the reason after
  `rejected - `).
- `Kind` - `check` (hook, guard, test, lint, permission), `rule` (CLAUDE.md or rules/), `skill`,
  `memory`, `docs`, or `archive`.
- `Target` - the file(s) the diff changes, by the tier table.
- `Lesson` - one or two sentences, class-level, no personal data or client names.
- `Evidence` - case types, dates and session ids; quote at most a short phrase, never personal data.
- `Check` - the command whose exit code proves the lesson holds after landing. A prose rule with no
  possible check says `Check: none - judgement call` and why. A check that searches the history log
  targets `prompts/`, `answers/` and `events/` only: `retro/` holds the proposal itself, so its own
  diff would match.
