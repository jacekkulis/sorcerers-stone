---
name: handoff
description: Compact the current conversation into a handoff document a fresh agent can pick the work up from. Use when hitting context limits, switching focus, ending a session, or splitting a task across fresh contexts.
argument-hint: "What will the next session focus on?"
disable-model-invocation: true
---

# Handoff

Write what a fresh agent — zero memory of this session — needs in order to continue without
re-asking, re-discovering, or repeating mistakes.

## Rules

**State, not instructions.** Describe what *is true*, never what the next agent *should do*. Write
"the logout endpoint is not implemented", never "implement logout next". The fresh agent decides the
actions; you supply the ground truth. This is the rule that makes handoffs survive contact with a
changed plan.

**Reference, do not duplicate.** Anything already in a spec, ticket, ADR, `GLOSSARY.md`, commit or
diff gets a path, not a copy. Re-embedded content is stale the moment it is written.

**Capture the why.** Decisions and rejected approaches are the highest-value and least recoverable
part. The code shows *what*; only this session remembers *why*, and what was tried and failed.

**Frame claims as unverified.** Everything here is context to check against the code, not fact.

**Redact.** No keys, tokens, passwords, connection strings, or personal data — say where credentials
live, never what they are.

**Be ruthless.** Cut every line the next agent could get by reading `CLAUDE.md` or the code. Read the
project's `CLAUDE.md` first precisely so you can leave out everything it already says.

## Procedure

1. Read the project's `CLAUDE.md` (and any prior handoff — update it rather than starting over).
2. If the user passed an argument, treat it as the next session's focus and slant the document that way.
3. Write the document. Omit a section only when genuinely empty; mark it `None`.
4. Save to the OS temp directory  — **not** the working tree — and report the absolute path.

## Structure

```md
# Handoff: <short title>
Session focus: <one line>

## Goal
What we are ultimately trying to accomplish. 1–3 sentences.

## Current state
DONE / PARTIAL / NOT STARTED, phrased as status:
- DONE: token refresh, tests green locally
- PARTIAL: session persistence — store wired, refresh logic missing
- NOT STARTED: logout endpoint

## Key decisions (and why)
The highest-value section. Each decision with the reasoning behind it.

## Traps and dead ends
Approaches already tried that failed, and what the next agent will be tempted to get wrong.

## Pointers
Files with line ranges and what specifically is there; specs, tickets, ADRs by path. Not copies.

## Open work
What remains, as state and ordering — dependencies, not a command list.

## Suggested skills
Which skills the next session should invoke, and for what.
```

End the document with:

> Read every file under Pointers before responding. Do not summarise or claim you already have
> context — actually read them. Treat every claim above as context to verify against the code, not
> fact. Then wait for instructions.

## Launching the next session

Only when the user asks for the work to continue right away: start a background session seeded with
the document - `claude --bg --name "<descriptive name>" -- "$(cat <handoff file>)"`. Reading the file
keeps the shell from expanding `$` or backticks in it; `--name` sets the label in the session list.
The document becomes that session's prompt, so it carries no secrets and no personal data.

---
Adapted from [mattpocock/skills](https://github.com/mattpocock/skills) (MIT), `84fdeff`; selective backport from `4ae2317`.
