---
name: domain-modeling
description: Build and sharpen a project's domain model — the ubiquitous language in GLOSSARY.md and the decisions in docs/adr/. Use when pinning down domain terminology, writing or editing a GLOSSARY.md, recording or editing an ADR, or when another skill needs the domain model maintained as it works.
---

# Domain Modeling

The persistence half of `CLAUDE.md §1`. This is the **active** discipline — challenging terms,
inventing edge-case scenarios, and writing the glossary and decisions down as they crystallise.

Merely *reading* `GLOSSARY.md` for vocabulary is not this skill; that is a one-line habit any skill can
do. Load this when you are **changing** the model, not just consuming it.

## Where things live

```
GLOSSARY.md         ← the ubiquitous language, at the repo root
docs/adr/           ← 0001-slug.md, 0002-slug.md, …
```

Create both **lazily** — `GLOSSARY.md` when the first term is resolved, `docs/adr/` when the first ADR
is needed. If a `GLOSSARY-MAP.md` exists at the root, the repo has multiple bounded contexts and the
map says where each one lives; infer which context the current topic belongs to, and ask if unclear.

Format: [references/glossary-format.md](references/glossary-format.md).

## During the session

**Challenge against the glossary.** When the user uses a term that conflicts with `GLOSSARY.md`, say so
immediately: "your glossary defines *cancellation* as X, but you seem to mean Y — which is it?"

**Sharpen fuzzy language.** When a term is vague or overloaded, propose a precise canonical one:
"you're saying *account* — do you mean the Customer or the User? Those are different things."

**Stress-test with concrete scenarios.** When domain relationships come up, invent specific scenarios
that probe the edges and force precision about where one concept stops and the next starts.

**Cross-reference with the code.** When the user states how something works, check whether the code
agrees. Surface contradictions: "your code cancels whole Orders, but you just said partial
cancellation is possible — which is right?"

**Write it down inline.** When a term is resolved, update `GLOSSARY.md` right there. Do not batch —
batched terms are lost terms.

`GLOSSARY.md` is a glossary and nothing else. No implementation detail, no spec, no scratch pad.

## ADRs — offer sparingly

Only offer one when **all three** hold:

1. **Hard to reverse** — changing your mind later costs something real.
2. **Surprising without context** — a future reader will ask "why on earth did they do it this way?"
3. **A genuine trade-off** — there were real alternatives and you picked one for stated reasons.

Miss any of the three and skip it. Never create an ADR without the user's approval.

Format: `docs/adr/NNNN-slug.md`, numbered from the highest existing file. The body can be a single
paragraph — context, decision, why. Add `Status`, `Considered Options`, or `Consequences` only when
they carry weight the paragraph cannot; most ADRs need none of them.

---
Adapted from [mattpocock/skills](https://github.com/mattpocock/skills) (MIT), `84fdeff`; selective backport from `4ae2317`.
