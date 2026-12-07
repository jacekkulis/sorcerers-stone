---
name: route-work
description: Name the skill that fits the work the user just described. Read this when the user opens a new piece of work — describing a feature, change, refactor, problem, bug, goal, or "I want to…" / "we need to…" — before planning or writing any code, because the flow skills are user-invoked and will otherwise be missed.
---

# Route the work

The main-flow skills are user-invoked: they cannot be reached without the user typing them. This skill
closes that gap — it reads what the user just described and names the one that fits.

## Stay silent when the work is small

**Route only when a skill would genuinely change the outcome.** A typo fix, a one-line change, a
question, a lookup, a task already mid-flight — just do the work. A router that fires on everything is
noise, and noise gets ignored, taking the useful routes down with it.

The test: would the user plausibly regret *not* having run the skill? If not, say nothing.

## Route to one, not to a menu

Name **one** skill and the step after it. Listing options makes the user do the routing, which is the
job being delegated here. One line, then ask whether to start — never take over a session with an
orchestrator the user did not ask for.

## The table

| What the user just described | Route |
|---|---|
| A change or feature where scope, edge cases, or terms are not pinned down | `/grill-with-docs` |
| Same, but the domain model is not in play (tooling, config, a one-off script) | `grilling` — fires on its own |
| Something too big to see the route through — fog, not just size | `/wayfinder` |
| Something broken, throwing, failing, or slow | `diagnosing-bugs` — fires on its own |
| A decision blocked on knowledge another person or team holds | `/to-questionnaire` |
| A conversation that has already settled what to build | `/to-spec` |
| A spec or plan that needs breaking into slices | `/to-tickets` |
| Tickets or a spec ready to build against | `/implement` |
| Built work to check against its spec and the repo's standards before merge | `/spec-review` |
| A goal that spans many tasks and sessions, worth a standing co-ordinator | `/chief-of-staff` |
| A recurring workflow the user wants to design, automate or delegate | `/loop-me` |
| Context running short, or switching focus mid-work | `/handoff` |
| Architecture drifting — shallow modules, tangled callers, hard to test | `/improve-codebase-architecture` |
| Work finishing, with choices made that were never examined | `/decisions` |
| A topic the user wants to learn across sessions | `/teach` |
| The user corrects a recurring habit of the agent, or says "remember this for next time" | `/learn` |
| The harness hooks should be installed, or the reminder or docs check never fires | `/setup-hooks` |
| The same kind of mistake keeps coming back across sessions, or the session-start reminder reports a pile of failure cases | `/retro` |

## Order

`/grill-with-docs` → `/to-spec` → `/to-tickets` → `/implement`, with `/wayfinder` in front of it when
the route itself is unclear. Entering mid-chain is fine when the earlier steps genuinely happened —
skipping the grill because it feels slow is how misalignment gets discovered at review time
(`CLAUDE.md §1`).

## Format

> This is a change with unpinned scope — start with `/grill-with-docs`; once the frontier empties,
> `/to-spec`. Want me to, or go straight at it?

Then stop. The user's answer decides.
