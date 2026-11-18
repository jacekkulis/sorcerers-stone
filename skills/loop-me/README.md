# /loop-me

## What it does

`/loop-me` runs a stateful [grilling](../grilling/SKILL.md) session whose only output is **workflow** specs. It asks one round of questions at a time, with a recommended answer on each, and creates, edits and deletes specs as the answers settle things. It produces specs, not automations: nothing is built or run.

## When to reach for it

You invoke this by typing `/loop-me`, and the agent won't reach for it on its own. Give a workflow to design, or nothing, and it goes looking for one.

- Reach for it when you do the same thing again and again: a release, a monthly report.
- For a one-off feature, use [grill-with-docs](../grill-with-docs/README.md) instead.

## The loop lens

A **loop** is a recurring pattern in your work, from a career down to one repeated activity. A **workflow** is the spec of one loop made real, and one run is one turn of the loop. Loops are predictable, which is what makes them worth delegating.

A spec is done when an implementer could build it without asking a question. These ideas appear only when a workflow needs them:

- **Trigger**: an event or a schedule.
- **Checkpoint**: a human decision point. Anything that sends mail or publishes has one before it goes out.
- **Push right**: defer the checkpoint, so you are asked once, late.
- **Brief**: what a checkpoint shows, a decision-ready summary and never raw output.

## Prerequisites

It writes into the current workspace: `workflows/*.md`, one spec per workflow, and `NOTES.md` for your tools, channels and terms. When `NOTES.md` is thin, it interviews you about your world first.

## Common questions

**Does a workflow have to use AI or a schedule?**
No. Nothing structural is mandated. The grilling decides whether a workflow needs a checkpoint, a schedule or AI at all.

## It's working if

- Each spec in `workflows/` can be built without a follow-up question.
- You found loops you had not noticed.

## Where it fits

A reach-for-it-anytime standalone that feeds delegation: [chief-of-staff](../chief-of-staff/README.md) can later run a workflow, and a big one can go through [to-spec](../to-spec/README.md). To pick a skill for the moment, see [the skill map](../README.md).
