---
name: implement
description: Build the work described by a spec or a set of tickets, test-first at the agreed seams, verified with the project's real commands. Use after /to-spec or /to-tickets, or when the user points at a spec and says build it.
disable-model-invocation: true
---

# Implement

Build what the spec or tickets describe. One ticket at a time, from the **frontier** — any ticket
whose blockers are all done.

## Before starting

If the user passes a ticket reference, resolve it to its file (`.scratch/<feature>/tickets/<NN>-<slug>.md`)
and state its title before starting; if the reference is ambiguous, ask. Read the spec or ticket in full, plus `GLOSSARY.md` and the ADRs in the area. Confirm the project's
build, test and coverage commands from its `CLAUDE.md`. **If they are not written down, ask** — do
not guess them, and do not substitute reading the code for running it (`CLAUDE.md §4`).

## The loop, per ticket

1. **Test first, at a pre-agreed seam.** The seams come from the spec's *Testing decisions*. No test
   at an unconfirmed seam — go back and agree it instead. Use the `tdd` skill (good tests, seams, mocking); the rules are in
   `rules/testing.md`.
2. **Red** — run the test, watch it fail. Reasoning that it would fail is not a red step.
3. **Green** — the minimal implementation that passes. Nothing speculative (`CLAUDE.md §2`).
4. **Run the real command.** Typecheck and the single test file after each slice; the full suite once
   at the end. Report actual output — "tests pass" without a run is a false claim.
5. Tick the acceptance criteria in the ticket file as they land.

Work in vertical slices: one test, one implementation, repeat. Never write all the tests first — bulk
tests verify imagined behaviour and go insensitive to real change.

## When done

1. Call the Skill tool with "code-review" on the diff. Fix CRITICAL and HIGH; fix MEDIUM where it is cheap.
2. Run `node ~/.claude/tools/check-docs.mjs --report` from the project root and fix only the claims
   this change falsified (`rules/documentation.md`). Run it as a step.
3. **Stop. Do not commit.** The user reviews and commits — `rules/git-workflow.md`, "Hand over for commit".
4. Report: tickets completed, files changed, commands run with their results, and anything left open.

## Scope

Build what the ticket says and nothing adjacent. If you find a real problem with the ticket as
written, say so in a sentence or two and keep going under a stated assumption — narrowing the scope is
the user's call, not yours.

---
Adapted from [mattpocock/skills](https://github.com/mattpocock/skills) (MIT), `84fdeff`; selective backport from `4ae2317`.
