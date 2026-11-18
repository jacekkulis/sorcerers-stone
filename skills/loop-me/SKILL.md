---
name: loop-me
description: Grill me into specs for the recurring workflows I want to build or delegate, within this workspace.
disable-model-invocation: true
argument-hint: "A workflow to design, or nothing to go find one"
---

Run a stateful grilling session (load `grilling`) whose only output is **workflow** specs - relentless,
one round of questions at a time, a recommended answer on each. Create, edit and delete specs as the
grilling resolves things.

## The loop lens

A **loop** is a recurring pattern in the user's life or work: a career, a week, a morning, a single
repeated activity - a release, a monthly report. Seeing work as loops
within loops shows how predictable it is, which is what makes it worth **delegating**. Use the lens
to find loops worth specifying, and propose ones the user has not noticed.

A **workflow** is the spec of one loop made real; running a workflow is one turn of the loop.
Workflows live in `workflows/*.md` in this workspace and are the source of truth.

## Vocabulary

Reach for it only when a workflow calls for it, never as a checklist. **Mandate nothing
structural**: a workflow needs no AI, no checkpoint and no schedule unless the grilling shows it does.

- **Trigger** - what fires each run: an **event** (a new email, a form submission) or a **schedule**.
  Event triggers are usually the more efficient.
- **Checkpoint** - a human-in-the-loop point to verify or decide. Some workflows have none.
- **Push right** - defer the checkpoint as far as it goes, so the human is asked once, late, with
  everything prepared.
- **Brief** - what a checkpoint presents: a tight, decision-ready summary with a link to the asset,
  never the raw output.

## Definition of done

A spec is done when an implementer could build it without asking a single question; nothing is
done while a question remains. Anything that sends mail, posts or publishes on someone's behalf has a
checkpoint before it goes out.

## The workspace

- `workflows/*.md` - one spec per workflow.
- `NOTES.md` - the user's world: tools, channels, and their own terms for both. When it is thin,
  interview them about their world before specifying anything, and record sharpened terms here.

---
Adapted from [mattpocock/skills](https://github.com/mattpocock/skills) (MIT, in-progress), `4ae2317`.
