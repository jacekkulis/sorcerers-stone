# /wayfinder

## What it does

`wayfinder` takes an effort too big for one agent session: you can name the **destination**, but you cannot yet see the route. It charts the effort as a **map** of **decision tickets** and resolves them one at a time until the route is clear.

It plans and does not build. Every ticket asks a question, and the answer is a decision, not a slice of a build. The map is finished when nothing is left to decide before someone goes and does the work. When it clears, wayfinder hands off to `/to-spec` and does not continue into code.

## When to reach for it

You invoke this by typing `/wayfinder`, and the agent won't reach for it on its own.

The trigger is narrow: the effort is larger than one session can hold and the route is unclear. The split is session count.

| What you have | What to run |
| --- | --- |
| A feature you can settle in one sitting | [/grill-with-docs](../grill-with-docs/README.md), or the [grilling](../grilling/SKILL.md) skill without a codebase |
| A large or foggy effort spanning many sessions | `/wayfinder` |
| Deciding already done | [/to-spec](../to-spec/README.md), skip the map |
| A cleared map | [/to-spec](../to-spec/README.md), then [/to-tickets](../to-tickets/README.md) and [/implement](../implement/README.md) |

If the opening breadth-first grill finds no fog, the skill says so and stops. You do not need a map.

## Prerequisites

There is no issue tracker. The map and tickets are local files:

- `.scratch/wayfinder/<effort-slug>/MAP.md`, the canonical artifact.
- `tickets/NN-slug.md`, one file per ticket.
- `assets/`, for prototypes and research notes produced along the way.

The agent writes these files and never commits them. You review and commit.

## The map, the fog, and the frontier

The map is an **index, not a store**. A decision lives in exactly one place, its ticket. The map holds the destination, notes, one-line gists of closed tickets, the fog, and what is out of scope.

- **Fog of war** (*Not yet specified*) holds decisions you can tell are coming but cannot yet phrase. The test is whether you can state the question precisely now, not whether you can answer it.
- **Frontier** is the set of open, unblocked tickets.
- **Out of scope** is work past the destination. It never graduates.

Tickets are named by title, never by bare number. Each is **HITL** (worked with you) or **AFK** (agent alone):

| Type | Mode | Use when |
| --- | --- | --- |
| grilling | HITL | The default: talking it through settles it. Uses [grilling](../grilling/SKILL.md) and [domain-modeling](../domain-modeling/SKILL.md) |
| prototype | HITL | "How should it look or behave" needs something concrete - a throwaway to react to |
| research | AFK | A fact outside the repo blocks a decision, see [research](../research/SKILL.md) |
| task | Either | Manual work must happen before a decision can be made |

A session resolves one ticket, except research tickets. The agent never answers your side of a HITL ticket.

## Common questions

**How is this different from `/grill-with-docs`?**
Session count, not project size. If the whole thing fits one conversation, grilling is cheaper. Wayfinder is for planning across sessions.

**The map is cleared. Why do I still need `/to-spec` and `/to-tickets`?**
The map is linked decisions, not a build plan. `/to-spec` collapses it into one spec, and `/to-tickets` slices that into implementation tickets.

**The agent started writing production code.**
The `task` type is the usual cause: it is the only type that does rather than decides. A ticket that reads like a slice of the build is mis-typed. Also read the map's Notes, since an effort can override "plan, don't do" there.

## It's working if

- The destination is written down before any ticket exists.
- Every open ticket reads as a question, not "build the X".
- A session resolves one ticket, records the answer, adds a gist to *Decisions so far*, and stops.
- *Not yet specified* shrinks as fog graduates into tickets.
- The end of the map points you to a spec, not a pull request.

## Where it fits

`wayfinder` is a situational on-ramp in front of the main chain: `/grill-with-docs` → `/to-spec` → `/to-tickets` → `/implement` → `/code-review` and [/spec-review](../spec-review/README.md). Use it when the route itself is unclear, and rejoin the chain at `/to-spec`. When a session grows too big, [/handoff](../handoff/README.md) carries the work to a fresh one. For which skill fits, see [the skill map](../README.md).
