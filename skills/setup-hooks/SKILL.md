---
name: setup-hooks
description: Wire this harness's hook scripts into the user's Claude Code settings - the session-start retro reminder, the docs staleness check on Stop, and the guards (secret masking and blocking, retry-loop observer). Use when the user wants the harness hooks installed, or asks why the reminder or the docs check never fires.
disable-model-invocation: true
---

# Set up the harness hooks

These scripts in `tools/` are written to run as hooks. They live in the harness and import its
`tools/lib` and `tools/history`, so they are wired in place, never copied out.

| Script | Event | What it does |
|---|---|---|
| `tools/history/reminder.mjs` | `SessionStart`, matcher `startup` | Brings the history log up to date and says in one line when failure cases have piled up for `/retro` or a memory dir is due for review. |
| `tools/check-docs.mjs` | `Stop` | Checks the project's docs map (`rules/documentation.md`). Uncommitted change to covered code with the doc untouched blocks the turn once per session; a doc behind newer commits is advisory only. |
| `tools/guard/redact-output.mjs` | `PostToolUse`, matcher `Bash\|Read\|Grep` | Masks secret-like values in the tool result before the model or the transcript sees them. Never blocks. |
| `tools/guard/prompt-secrets.mjs` | `UserPromptSubmit` | Blocks a prompt that carries a secret-like value. Start the prompt with `#nosecretcheck` for a false positive. |
| `tools/guard/local-secrets.mjs` | `SessionStart`, matcher `startup` | Observe only: prints path and count of secret-like values in local settings and memory, never the value. |
| `tools/guard/retry-loop.mjs` | `PostToolUse` and `PostToolUseFailure`, matcher `*` | Observe only: logs a retry loop (3+ consecutive failures with the same signature) to the guard log. No output. |

All fail open: an internal error exits 0 and says nothing, so none can stop a session from
starting or ending. The secret guards skip a value whose fingerprint is listed in the optional
`tools/publish/publish.allow`.

## Steps

### 1. Locate the harness

Find the directory that holds `tools/history/reminder.mjs` - `~/.claude` when the harness is the
user's config dir. Use its path as `<harness>` below. Done when `node <harness>/tools/check-docs.mjs
--report` prints a verdict or "No docs map found" from inside a repo.

### 2. Ask which hooks

Ask the user which of the scripts above to wire. Scope is always the user settings
(`~/.claude/settings.json`), because the scripts serve every project.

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
    ],
    "PostToolUse": [
      { "matcher": "Bash|Read|Grep", "hooks": [ { "type": "command", "command": "node \"<harness>/tools/guard/redact-output.mjs\"", "timeout": 10 } ] },
      { "matcher": "*", "hooks": [ { "type": "command", "command": "node \"<harness>/tools/guard/retry-loop.mjs\"", "timeout": 10 } ] }
    ],
    "PostToolUseFailure": [
      { "matcher": "*", "hooks": [ { "type": "command", "command": "node \"<harness>/tools/guard/retry-loop.mjs\"", "timeout": 10 } ] }
    ],
    "UserPromptSubmit": [
      { "hooks": [ { "type": "command", "command": "node \"<harness>/tools/guard/prompt-secrets.mjs\"", "timeout": 10 } ] }
    ]
  }
}
```

Leave out the entries the user did not pick; `local-secrets.mjs` goes into the `SessionStart` group beside the reminder. Show the user the merged diff before writing the file.

### 4. Verify

- `node <harness>/tools/history/reminder.mjs` exits 0 (silent when nothing is due).
- `node <harness>/tools/check-docs.mjs --report`, run in a repo with a docs map, prints its verdict.
- `node <harness>/tools/guard/test-secret-hooks.mjs` and `test-retry-loop.mjs` pass.
- `/hooks` in a new session lists every wired entry.

Report what each command printed.

### 5. Off switches

Tell the user the environment variables that silence a hook without editing settings:
`CLAUDE_RETRO_REMINDER=off`, `CLAUDE_DOCS_CHECK=off`, `CLAUDE_REDACT_OUTPUT=off`,
`CLAUDE_PROMPT_SECRETS=off` and `CLAUDE_GUARD_OBSERVE=off` (retry-loop).

---
Shape adapted from `git-guardrails-claude-code` in [mattpocock/skills](https://github.com/mattpocock/skills) (MIT).
