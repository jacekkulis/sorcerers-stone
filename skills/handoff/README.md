# /handoff

## What it does

`handoff` writes what a fresh agent, with zero memory of this session, needs in order to continue without re-asking, re-discovering or repeating mistakes. The result is one markdown file in your OS temp directory, not in the working tree. The skill reports its absolute path.

The document states what is true and never what the next agent should do. It says "the logout endpoint is not implemented", not "implement logout next", so the handoff survives a changed plan.

## When to reach for it

You invoke this by typing `/handoff`, and the agent won't reach for it on its own. Pass an argument saying what the next session will focus on, and the document is slanted that way.

| Situation | Why a file |
| --- | --- |
| Context limit is near | The next session starts clean and still knows the state |
| Switching focus or ending a session | The thread survives you |
| Moving to a different directory or repo | A new session cannot see this one |
| Splitting a task across fresh contexts | A second agent takes the fork |

## What goes in, and what stays out

The leading rule is **state, not instructions**. The rest follow from it:

- **Reference, do not duplicate.** Specs, tickets, ADRs, `GLOSSARY.md`, commits and diffs get a path, never a copy.
- **Capture the why.** Decisions, rejected approaches and traps are the least recoverable part.
- **Frame claims as unverified.** The next agent checks them against the code.
- **Redact.** No keys, tokens, passwords or personal data. Say where credentials live, not what they are.
- **Be ruthless.** Nothing that `CLAUDE.md` or the code already says.

The document has goal, current state, key decisions, traps and dead ends, pointers, open work and suggested skills. It ends by telling the next agent to read every pointed-to file first.

## Launching the next session

Only when you ask for the work to continue right away, the skill starts a background session with `claude --bg`, seeded with the document. The document becomes that session's prompt, which is one more reason it holds no secrets.

## Common questions

**Where did my handoff file go?**
The temp directory (`$TMPDIR`, else `/tmp`). Ask for the path and keep it. Temp is not durable, so copy the file elsewhere if the next session starts much later.

**Handoff or a handover in the task's doc?**
Different jobs. A handoff is a transit document for the next agent. Status, decisions and open items that must outlive the work belong in the task's doc before the session ends, as [rules/sessions.md](../../rules/sessions.md) describes.

**It captures the what, not the why.**
Pass the argument so the reasoning that bears on the next task is kept, and read the file before handing it over. Downgrade anything you only assumed.

## It's working if

- The document is a small fraction of the conversation, with specs and diffs referenced by path.
- You can read it cold and know where things stand.
- The fresh agent starts working instead of asking you to re-explain.
- Nothing in it is a key, token or password.

## Where it fits

`handoff` is a reach-for-it-anytime standalone between sessions, not a step in the build chain. It also carries a too-big conversation into [/wayfinder](../wayfinder/README.md). For which skill fits, see [the skill map](../README.md).
