# Rules and tiers

How to word a rule in `CLAUDE.md` or `rules/`, and which file a rule belongs in.

## How to phrase a rule

- **Split hard negatives from defaults.** Absolute "MUST NOT" rules are *constraints*; "usually do X"
  patterns are *conventions*. Filing them together makes both read as advisory, and adherence to the
  constraints drops. Keep them under separate headings.
- **No absolute ALWAYS/NEVER without its exception.** A rule with an unstated edge case gets ignored
  wholesale the first time reality contradicts it. "Never commit secrets EXCEPT `.env.example`" beats
  "never commit secrets".
- **Prompt the positive.** Steering by prohibition drags the forbidden behaviour into context and
  makes it *more* available, not less. State the target behaviour so the banned one is never named.
  Keep a prohibition only as a guardrail that cannot be phrased positively - and pair it with the
  positive target.
- **Never auto-shorten these files.** Summarising collapses the context that makes a rule bind. Grow
  deliberately, prune by hand.

## Where a rule belongs

This config is shared via git and used across many languages, so the tiers are strict:

| Tier | Holds | Never holds |
| ---- | ----- | ----------- |
| `CLAUDE.md` + `rules/` | Language-agnostic, OS-agnostic invariants: how to think, verify, review, commit | Syntax, formatters, frameworks, package managers, OS-specific commands, absolute paths |
| Language skills (on-demand) | Everything stack-specific: formatting, idiom, framework patterns, per-stack workflow limits | Project-specific names and commands |
| Project `CLAUDE.md` | Build/test/coverage commands, stack, chosen libraries, domain glossary, deployment | Restated global rules |

Hygiene for these files: refer to `~/.claude/...`, never an absolute path; keep shell-specific invocations out of the generic tier; anything genuinely per-machine goes in local settings, not here.
