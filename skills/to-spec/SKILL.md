---
name: to-spec
description: Turn the current conversation into a written spec — no interview, just synthesis of what has already been discussed and agreed. Use after a grilling session, when the user says "write this up as a spec", or before breaking work into tickets.
disable-model-invocation: true
---

# To Spec

Take the current conversation and codebase understanding and produce a spec.

**Do NOT interview the user.** The interview is `/grill-with-docs`, and it either already happened or
the user chose to skip it. This skill only synthesises what you already know. If something material
was never decided, note it under *Open questions* — do not go fishing for it here.

## Process

1. **Explore the repo** to understand the current state, if you have not already. Use `GLOSSARY.md`
   vocabulary throughout the spec and respect the ADRs in the area you are touching.

2. **Sketch the seams you will test at.** A seam is the public boundary where behaviour is observable
   without reaching inside. Prefer existing seams to new ones, and take the **highest** seam that
   works — the fewer seams across the codebase, the better; the ideal number is one.

   Check with the user that the seams match their expectations before writing the spec. This is the
   step `rules/testing.md` depends on: tests land at agreed seams or they land everywhere.

3. **Write the spec** to `.scratch/<feature-slug>/spec.md` using the template below, then tell the
   user the path. Create the directory if it does not exist.

`.scratch/` is working state, not documentation — it holds the spec while the work is in flight. When
the work is done the spec moves to the knowledge base or is deleted (`rules/documentation.md`).

## Template

```md
# <Feature name>

## Problem statement
The problem the user is facing, from the user's perspective.

## Solution
The solution, from the user's perspective.

## User stories
A long, numbered list. Each one:
1. As an <actor>, I want <capability>, so that <benefit>
Cover every aspect of the feature — this list should be extensive, not indicative.

## Implementation decisions
The modules built or modified and the interfaces that change; architectural decisions;
schema changes; API contracts; specific interactions; technical clarifications the user gave.

Do NOT include file paths or code snippets — they go stale within days.
Exception: a snippet that encodes a decision more precisely than prose can (a state machine,
a schema, a type shape). Inline only the decision-rich part, never a working demo.

## Testing decisions
The seams agreed in step 2, which modules are tested at each, and prior art in the codebase
for that kind of test. State what makes a good test here: external behaviour only, never
implementation detail.

## Out of scope
What this spec deliberately does not cover.

## Open questions
Anything material that was never decided. Empty is the goal.
```

## Next

`/to-tickets` breaks this into vertical slices. `/implement` builds it.

---
Adapted from [mattpocock/skills](https://github.com/mattpocock/skills) (MIT), `84fdeff`.
