---
description: "Frustration reflex for agent sessions: detect fruitless retry loops from tool behaviour and interrupt them, starting in observe mode."
---

# Frustration hook

## Status

2026-12-01: chosen by the user as the first experiment from an article on "biological" agent
harnesses (reflexes and signals instead of more rules). Observer built, tested and registered in observe
mode as `PostToolUse` and `PostToolUseFailure` hooks, matcher `*`. End to end on Claude Code 2.1.333: a headless session with three
identical failing `ls` calls logged `rung: 1, count: 3`. Observe-log review: **2026-12-15**, with the user, before
any enforce. The decaying per-file failure map ("pheromones") is the possible next step,
after this one has data.

## Why

Agents retry the same failing fix many times; the model cannot tell it is stuck. `rules/testing.md`
already says "still red after three fix rounds: stop and report", but as prose a session can miss.
A hook turns it into a measured mechanism.

## Shape from the source (to be validated, not a spec)

- Signals over a sliding window: repeated failures with the same signature, edits oscillating on
  the same lines, commands yielding no new diagnostic information. Rises on fruitless repetition,
  decays on a green check or new state.
- Rung 1: block the next blind edit and require the falsified assumption plus a read-only probe.
- Rung 2: stop and report the blocker upstream.

## Decisions (2026-12-01, user)

- **Signal from hook events plus a per-session state file**, not from the transcript. The probe below
  showed that hooks miss failed Edits and permission denials, and only the transcript holds them. Its
  JSONL format is undocumented, while the hook payloads are a documented contract. Known gap, accepted
  for v1.
- **One signal in v1: repeated failures with the same signature.** It also covers "commands yielding
  no new diagnostic information". Edit oscillation is left out until the log shows it is needed.
- **Rung 1 at 3, rung 2 at 5** consecutive same-signature failures. 3 matches `rules/testing.md`
  ("three fix rounds").
- **Progress** is a success of a call that failed in the streak (same tool and input, description
  ignored), or a failure with a new signature. A success of an unrelated call (`cat`, `git diff`)
  is not progress.
- Log: guard observe log, `gate: 'loop'`, one entry per failure from rung 1 on, with `rung`, `count`
  and the redacted error excerpt (`excerpt()` in `guard-log.mjs`).

## Probe (Claude Code 2.1.333, 2026-12-01, headless, scratch settings)

| Event | Hook fired | Payload |
|---|---|---|
| Bash exit != 0 | `PostToolUseFailure` | `error`: "Exit code N\n<output>", `tool_input`, `tool_use_id` |
| Bash success | `PostToolUse` | `tool_response.{stdout,stderr,interrupted}` |
| Edit rejected ("String to replace not found") | none | only in the transcript, `is_error: true` |
| Permission denied (`dontAsk`) | none | - |

## Known gaps (v1)

- Failed Edits and permission denials are invisible (probe above).
- Alternating between two signatures (A, B, A, B) never builds a streak.
- State files in `<history>/guard/loop-state/` are not pruned.

## Open items

- Observe-mode log: how often it would have fired, and how many of those were real loops -
  owner: user with an agent session, 2026-12-15, before enforce.
