# /chief-of-staff

## What it does

`/chief-of-staff` makes the agent the directly responsible individual for one long-running goal. It thinks on two tracks: **tactical** (how do I finish the task in front of me?) and **strategic** (how do I change the environment so the next task goes better?).

It delegates the work to background subagents and keeps its own context for co-ordination and decisions. Memory lives in a **wiki** that outlives the session, and every claim in it is dated. It recommends and co-ordinates; you decide and you commit.

## When to reach for it

You invoke this by typing `/chief-of-staff`, and the agent won't reach for it on its own.

| Situation | Use |
| --- | --- |
| A goal that spans many sessions, tickets and research threads | `/chief-of-staff` |
| One well-defined feature | [to-spec](../to-spec/README.md), [to-tickets](../to-tickets/README.md), [implement](../implement/README.md) directly |
| A repeated activity to specify or delegate | [loop-me](../loop-me/README.md) |

## Subagents and context pointers

Each subagent brief holds everything it knows: goal, what is ruled out, files to read, the exact shape of the answer. The chief talks to them through **context pointers** (wiki pages, notes, commits, specs) instead of pasting what a pointer already holds. Parallel subagents never touch the same files.

## The wiki: write history, not the present

It first looks for an existing wiki, such as the project's `docs/` or a knowledge folder with an `INDEX.md`, and follows its conventions. With none, it agrees a location with you before the first write.

- An index lists every page with a one-line description. `tools/index/build.mjs` can regenerate it.
- Each page covers one thing: a decision, a recurring problem, a subsystem.
- Three operations keep it alive: ingest, query, lint.
- Claims carry a date and, for code, a commit. An old claim is superseded by a new dated one, never rewritten.

## The strategic view

Before any piece of work it asks how the environment could be better: narrow interfaces, checks that force correctness, the data the agent needs. It does not bypass an established process with a one-off workaround. Harness improvements go through [retro](../retro/README.md) or [learn](../learn/README.md), and it only recommends them.

## Common questions

**Does it decide to land retro proposals?**
No. It recommends, and you land or reject.

**Does it commit or push?**
No. For code, it runs the spec, tickets and implement chain, and you commit.

**Can it run checks on a schedule?**
It can propose one, such as a wiki lint, through `/schedule` or `/loop`. Nothing is scheduled without your approval.

## It's working if

- The main context stays on decisions while subagents do the work.
- You can read the wiki index and know what was decided and when.
- The next task starts easier than the last one.

## Where it fits

A long-horizon coordinator that sits above the chain [to-spec](../to-spec/README.md), [to-tickets](../to-tickets/README.md), [implement](../implement/README.md), and uses [retro](../retro/README.md) to improve the harness as it goes. To pick a skill for the moment, see [the skill map](../README.md).
