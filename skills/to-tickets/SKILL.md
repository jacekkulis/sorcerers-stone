---
name: to-tickets
description: Break a spec, plan, or conversation into tracer-bullet tickets, each declaring which tickets block it, written as one markdown file per ticket. Use when work is too big for one session, or after /to-spec.
disable-model-invocation: true
---

# To Tickets

Break the work into **tickets** — tracer-bullet vertical slices, each declaring the tickets that
**block** it.

## 1. Gather context

Work from what is already in the conversation. If the user passes a path (a spec, a plan), read it in
full first.

## 2. Explore the codebase

If you have not already, explore enough to know the current state. Ticket titles and bodies use
`GLOSSARY.md` vocabulary and respect the ADRs in the area.

Look for **prefactoring** opportunities — "make the change easy, then make the easy change." Any
prefactoring becomes the first tickets.

## 3. Draft vertical slices

- Each slice cuts a **narrow but complete** path through every layer it touches — schema, API, UI,
  tests. Vertical, never a horizontal slice of one layer.
- A finished slice is **demoable or verifiable on its own**.
- Each slice fits in a **single fresh context window**.
- Give each ticket its **blocking edges** — the tickets that must finish before it can start. A ticket
  with no blockers can start immediately.
- Mark each ticket **HITL** or **AFK**. AFK means an agent can carry it start to finish unattended;
  HITL means it needs the user — an architectural decision, a design review, a credential only they
  can issue. **Prefer AFK**, and when a ticket comes out HITL, check whether the human part can split
  into its own small ticket that unblocks an AFK remainder. This marking is what makes a batch of
  tickets safe to hand to an agent unattended; without it, every ticket might be waiting on you.

### The exception: wide refactors

A **wide refactor** is one mechanical change — rename a column, retype a shared symbol, swap a
library — whose **blast radius** fans across the codebase, so a single edit breaks thousands of call
sites at once and no vertical slice can land green. Do not force it into a tracer bullet. Sequence it
as **expand–contract**:

1. **Expand** — add the new form beside the old one. Nothing breaks; both exist.
2. **Migrate** — move call sites over in batches sized by blast radius (per project, per namespace,
   per directory). Each batch is its own ticket, blocked by the expand. CI stays green batch to batch
   because the old form is still there.
3. **Contract** — delete the old form once no caller remains. One ticket, blocked by every migrate
   batch.

When even a single batch cannot stay green alone, keep the sequence but let the batches share an
integration branch, and make them all block one final integrate-and-verify ticket. Green is promised
only there — say so explicitly in that ticket rather than letting it look like every batch is safe.

## 4. Quiz the user

Present the breakdown as a numbered list. Per ticket: **title**, **mode** (HITL/AFK), **blocked by**,
**what it delivers** (the end-to-end behaviour it makes work).

Then ask:
- Is the granularity right — too coarse, too fine?
- Are the blocking edges real, or did you invent an ordering that does not actually gate anything?
- Should anything be merged or split further?
- Are the HITL/AFK marks right — is anything marked HITL that an agent could actually finish alone?

Iterate until the user approves. Do not write files before that.

## 5. Write the tickets

One file per ticket — never one combined file — at
`.scratch/<feature-slug>/tickets/<NN>-<slug>.md`, numbered from `01` in dependency order, blockers
first.

```md
# <NN> — <Ticket title>

**What to build:** the end-to-end behaviour this ticket makes work, from the user's
perspective — not a layer-by-layer implementation list.

**Blocked by:** the numbers and titles that gate this one, or "None — can start immediately".

**Mode:** AFK (an agent can finish this alone) or HITL (needs the user, and what for).

**Verify:** the exact command whose exit code decides done (CLAUDE.md §4).

- [ ] Acceptance criterion 1
- [ ] Acceptance criterion 2
```

No file paths, no code snippets — same rule and same exception as `/to-spec`.

Report the directory path and the tickets that can start immediately.

## Next

`/implement` works the **frontier** — any ticket whose blockers are all done.

---
Adapted from [mattpocock/skills](https://github.com/mattpocock/skills) (MIT), `84fdeff`.
