# /to-tickets

## What it does

`/to-tickets` breaks the work into **tickets**: tracer-bullet vertical slices, each declaring the tickets that block it. A slice cuts a narrow but complete path through every layer it touches, is demoable or verifiable on its own, and fits in a single fresh context window. A ticket with no blockers can start immediately.

It quizzes you on the breakdown before writing anything: granularity, whether the blocking edges are real, what to merge or split. Only after you approve does it write the files.

## When to reach for it

You invoke this by typing `/to-tickets`, and the agent won't reach for it on its own. Reach for it after [/to-spec](../to-spec/README.md), or whenever the work is too big for one session. If the whole change fits in one context window, go straight to [/implement](../implement/README.md).

## What a ticket carries

Each ticket is a file at `.scratch/<feature>/tickets/<NN>-<slug>.md`, numbered blockers first. It states what to build, what blocks it, its mode, the exact command whose exit code decides done, and acceptance criteria.

| Mode | Meaning |
| ---- | ------- |
| AFK | An agent can carry it start to finish unattended |
| HITL | It needs you: a design call, a review, a credential only you can issue |

It prefers AFK, and splits the human part of a HITL ticket into its own small ticket where it can. A mechanical change that breaks everywhere at once is sequenced as expand, migrate, contract instead of a vertical slice.

## Common questions

**It produced twelve tickets for a three-line change.**
Over-decomposition is the usual failure. Fix it at the quiz step by asking it to merge tickets.

**The tickets came out one per layer.**
That is a horizontal slice. At the quiz step ask, per ticket, what you can demo when it is done. A ticket with no answer is the wrong shape.

## Where it fits

A chain step: [/to-spec](../to-spec/README.md) → `/to-tickets` → [/implement](../implement/README.md), which works the frontier. Tickets live in `.scratch/` and there is no issue tracker. See [the skill map](../README.md).
