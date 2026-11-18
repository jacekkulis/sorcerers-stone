---
name: setup-hooks
description: Wire this harness's hook scripts into the user's Claude Code settings - the session-start retro reminder and the docs staleness check on Stop. Use when the user wants the harness hooks installed, or asks why the reminder or the docs check never fires.
disable-model-invocation: true
---

# Set up the harness hooks

Two scripts in `tools/` are written to run as hooks. They live in the harness and import its
`tools/lib` and `tools/history`, so they are wired in place, never copied out.

| Script | Event | What it does |
|---|---|---|
| `tools/history/reminder.mjs` | `SessionStart`, matcher `startup` | Brings the history log up to date and says in one line when failure cases have piled up for `/retro` or a memory dir is due for review. |
| `tools/check-docs.mjs` | `Stop` | Checks the project's docs map (`rules/documentation.md`). Uncommitted change to covered code with the doc untouched blocks the turn once per session; a doc behind newer commits is advisory only. |

Both fail open: an internal error exits 0 and says nothing, so neither can stop a session from
starting or ending.

## Steps

### 1. Locate the harness

Find the directory that holds `tools/history/reminder.mjs` - `~/.claude` when the harness is the
user's config dir. Use its path as `<harness>` below. Done when `node <harness>/tools/check-docs.mjs
--report` prints a verdict or "No docs map found" from inside a repo.

### 2. Ask which hooks

Ask the user: the reminder, the docs check, or both. Scope is always the user settings
(`~/.claude/settings.json`), because both scripts serve every project.

### 3. Add them to settings

Merge into the existing `hooks` object - append to `hooks.SessionStart` and `hooks.Stop` when they
exist, and leave every other key untouched:

```json
{
  "hooks": {
    "SessionStart": [
      {
        "matcher": "startup",
        "hooks": [
          { "type": "command", "command": "node \"<harness>/tools/history/reminder.mjs\"", "timeout": 20 }
        ]
      }
    ],
    "Stop": [
      {
        "hooks": [
          { "type": "command", "command": "node \"<harness>/tools/check-docs.mjs\"", "timeout": 15, "statusMessage": "Checking documentation…" }
        ]
      }
    ]
  }
}
```

Show the user the merged diff before writing the file.

### 4. Verify

- `node <harness>/tools/history/reminder.mjs` exits 0 (silent when nothing is due).
- `node <harness>/tools/check-docs.mjs --report`, run in a repo with a docs map, prints its verdict.
- `/hooks` in a new session lists both entries.

Report what each command printed.

### 5. Off switches

Tell the user the two environment variables that silence a hook without editing settings:
`CLAUDE_RETRO_REMINDER=off` and `CLAUDE_DOCS_CHECK=off`.

---
Shape adapted from `git-guardrails-claude-code` in [mattpocock/skills](https://github.com/mattpocock/skills) (MIT).
