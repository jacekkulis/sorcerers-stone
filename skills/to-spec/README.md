# /to-spec

## What it does

`/to-spec` writes down what you and the agent already agreed. It does not interview you again: the interview is [/grill-with-docs](../grill-with-docs/README.md), and it either happened or you chose to skip it. Anything material that was never decided goes under *Open questions* instead of being asked about now.

It explores the repo, writes in `GLOSSARY.md` vocabulary, and respects the ADRs in the area. The spec holds the problem, the solution, a long list of user stories, implementation decisions, testing decisions, what is out of scope, and open questions. It avoids file paths and code snippets, because they go stale within days.

## When to reach for it

You invoke this by typing `/to-spec`, and the agent won't reach for it on its own. Reach for it after a grilling session, or when you say "write this up as a spec". On a single-session change you can skip it and go from grilling to [/implement](../implement/README.md); the spec earns its step on multi-session work, where tickets are disposable and the spec is the lasting record.

## Seams first

Before writing, it sketches the **seams** you will test at: the public boundary where behaviour is observable without reaching inside. It prefers existing seams, takes the highest one that works, and checks them with you. This is the step [the testing rules](../../rules/testing.md) depend on, because tests land at agreed seams or they land everywhere. The agreed seams become the spec's *Testing decisions*.

## Prerequisites

It writes `.scratch/<feature>/spec.md` and tells you the path. `.scratch/` is working state, not documentation. If the project keeps specs elsewhere, it follows that convention and says so.

## Common questions

**Should I re-read the spec?**
Yes. Synthesis can soften precise answers (ordering, negative requirements, numeric defaults) into weaker prose. Check it against your own answers.

**Does it commit the spec?**
No. The agent never commits or pushes. You review and commit.

## Where it fits

A chain step: [/grill-with-docs](../grill-with-docs/README.md) → `/to-spec` → [/to-tickets](../to-tickets/README.md) → [/implement](../implement/README.md). See [the skill map](../README.md).
