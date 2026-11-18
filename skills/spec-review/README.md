# /spec-review

## What it does

`/spec-review` reviews the diff between `HEAD` and a fixed point you name (a SHA, branch, tag, `HEAD~5`) along two axes, and reports them separately. A change can pass one and fail the other, and keeping them apart stops one masking the other.

| Axis | Question |
| ---- | -------- |
| Standards | Does the code follow the documented rules for this repo and stack? |
| Spec | Does it build what the spec or ticket asked, no less and no more? |

Each axis runs in its own subagent so neither pollutes the other's context. Uncommitted work is part of the review.

## When to reach for it

You invoke this by typing `/spec-review`, and the agent won't reach for it on its own. Reach for it once the implementation is in, before you merge. It does not hunt correctness bugs. That is the built-in `/code-review`, and the two complement each other.

## What each axis checks

- **Standards** reads the project's `CLAUDE.md`, the [rules](../../rules/coding-style.md), the stack's language reference, `GLOSSARY.md`, and ADRs in the area. On top it carries a **smell baseline**, Fowler's code smells as labelled judgement calls. A documented rule always overrides a smell, and anything tooling already enforces is skipped.
- **Spec** reads `.scratch/<feature>/spec.md` and its tickets. It reports what is missing or partial, behaviour nobody asked for, and requirements that look implemented but wrong, quoting the spec line for each.

If there is no spec, the Spec axis says so and is skipped.

## Common questions

**It asked me for a ref.**
It needs a fixed point and will not guess one. A bad ref fails up front, before any subagent starts.

**Does it fix what it finds?**
No. It reports. Fixing is a separate step, and committing is yours.

## Where it fits

The last chain step: [/implement](../implement/README.md) → `/code-review` (correctness bugs) and `/spec-review` (Standards and Spec). The spec it checks against comes from [/to-spec](../to-spec/README.md) and [/to-tickets](../to-tickets/README.md). See [the skill map](../README.md).
