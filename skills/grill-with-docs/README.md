# /grill-with-docs

## What it does

`/grill-with-docs` runs the same interview as the [grilling](../grilling/SKILL.md) skill, in rounds with a recommended answer to every question, and adds the persistence half. While it grills, the [domain-modeling](../domain-modeling/SKILL.md) skill challenges your terms against `GLOSSARY.md`, sharpens vague words, invents edge-case scenarios, and cross-checks your claims against the code.

It is stateful. When a term is resolved, it goes into `GLOSSARY.md` right then, not in a batch at the end. A decision becomes an ADR in `docs/adr/` only if it is hard to reverse, surprising without context, and a real trade-off, and never without your approval.

## When to reach for it

You invoke this by typing `/grill-with-docs`, and the agent won't reach for it on its own. It is the default entry point for any non-trivial task, because the agreed terms have to be persisted before a plan exists. Use plain the [grilling](../grilling/SKILL.md) skill only when the session will not touch the domain model.

## Prerequisites

It writes into the repo: `GLOSSARY.md` at the root and `docs/adr/`, both created lazily on the first term or ADR. A legacy `CONTEXT.md` still works until you migrate it. Nothing is committed. You review the diff and commit yourself.

## Common questions

**It ran, but no `GLOSSARY.md` and no ADRs appeared.**
Either nothing qualified (no new vocabulary, no decision that passes all three ADR gates), or the skill did not load `domain-modeling`. The tell is a good interview with no paper trail. Ask it to load the skill and rerun.

**Where did my other decisions go?**
Into the conversation only. The glossary is not a spec and most answers do not earn an ADR. Feed the session straight to [/to-spec](../to-spec/README.md), then re-read the spec against your own answers.

## Where it fits

A chain step, the first one: `/grill-with-docs` → [/to-spec](../to-spec/README.md) → [/to-tickets](../to-tickets/README.md) → [/implement](../implement/README.md). `/wayfinder` sits in front when the route is unclear. See [the skill map](../README.md).
