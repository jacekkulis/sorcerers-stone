# /implement

## What it does

`/implement` builds what a spec or ticket describes, one ticket at a time, from the **frontier**: any ticket whose blockers are all done. It works test-first at the seams agreed in the spec's *Testing decisions*, and it verifies with the project's real build and test commands. If those commands are not written in the project's `CLAUDE.md`, it asks. It does not guess them.

It stops before the commit. The agent never commits or pushes, and you review the diff and commit yourself.

## When to reach for it

You invoke this by typing `/implement`, and the agent won't reach for it on its own. Reach for it after [/to-tickets](../to-tickets/README.md) with a ticket reference, or after [/to-spec](../to-spec/README.md) when the change fits one session. For a bug rather than a feature, use the [diagnosing-bugs](../diagnosing-bugs/SKILL.md) skill.

## The loop

Per ticket, in vertical slices: one test, one implementation, repeat. Never all the tests first, because bulk tests verify imagined behaviour.

1. A test at a pre-agreed seam. No test at an unconfirmed seam.
2. Red: run it and watch it fail. Reasoning that it would fail does not count.
3. Green: the minimal implementation that passes.
4. Run the real command and report actual output.
5. Tick the acceptance criteria in the ticket file.

The rules are in [testing](../../rules/testing.md): never delete, weaken, or skip a test to get green. The [tdd](../tdd/SKILL.md) skill is the reference for good tests.

## When it finishes

It runs `/code-review` on the diff, runs the docs staleness check and fixes only the claims this change falsified, then reports tickets completed, files changed, commands run with results, and what is left open. Run [/spec-review](../spec-review/README.md) on the result - committed or not, it reviews the working tree too.

## Common questions

**Why doesn't it commit?**
By design: you review everything and commit yourself.

**Can I give it all my tickets at once?**
You can point it at the whole set, but it works them one at a time from the frontier, finishing each
ticket - tests, real command, acceptance criteria - before starting the next.

## Where it fits

A chain step: [/to-tickets](../to-tickets/README.md) → `/implement` → `/code-review` and [/spec-review](../spec-review/README.md). See [the skill map](../README.md).
