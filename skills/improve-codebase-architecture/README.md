# /improve-codebase-architecture

## What it does

`improve-codebase-architecture` explores a codebase for friction and presents **deepening opportunities**: places where a shallow module, with an interface nearly as complex as its body, could become a **deep module** with a small interface hiding a lot.

It does not change code, and it does not propose interfaces until you choose. First it lists numbered candidates. After you pick one, parallel subagents each design a radically different interface, and the skill compares them and gives its own recommendation. Its only output is a refactor RFC, written as a local file for you to take into the normal build flow.

## When to reach for it

You invoke this by typing `/improve-codebase-architecture`, and the agent won't reach for it on its own.

It is not a step in the main chain. Reach for it when:

| Situation | Use |
| --- | --- |
| Routine upkeep, so structure does not decay between features | Run it every few days |
| Before a big change | Point it at the area or spec and ask how to make the change easy |
| An unfamiliar or untidy repo | Run it as an audit |
| Code that is hard to test | Use it to find the missing seams |

For one specific bug, use [diagnosing-bugs](../diagnosing-bugs/SKILL.md). To learn the vocabulary itself, read [codebase-design](../codebase-design/SKILL.md). For an effort too big for one session, use [/wayfinder](../wayfinder/README.md).

## Prerequisites

None to run it. If `GLOSSARY.md` exists (a legacy `CONTEXT.md` still works until migrated), candidates use your domain's own nouns. The RFC lands in `.scratch/architecture/`. The agent writes it and shares the path, and you review and commit.

## Depth and the candidate list

The leading word is **depth**. Friction is the signal: understanding one concept means bouncing between many small files, or pure functions were extracted for testability while the real bugs hide in how they are called. Each candidate states four things:

- the cluster of modules involved,
- why they are coupled,
- the dependency category (in-process, local-substitutable, remote but owned, true external),
- which existing tests boundary tests would replace.

The interface designs each follow a different constraint: minimal, flexible, optimised for the common caller, and ports and adapters where a dependency crosses a boundary. The skill uses the vocabulary of `codebase-design` (module, interface, depth, seam, adapter, leverage, locality) exactly.

## Common questions

**It gave me many candidates. Do I do them all in one session?**
One candidate per session. Pick one, take the RFC into [/to-spec](../to-spec/README.md) and [/to-tickets](../to-tickets/README.md), and keep the rest as separate work.

**How is this different from `codebase-design`?**
`codebase-design` is vocabulary, not a process. This skill is the process that finds the module and uses that vocabulary.

**Will it tell me the codebase is fine?**
Rarely. The skill exists to produce candidates, so judge each one's payoff in locality and leverage, and drop the speculative ones.

## It's working if

- Candidates name your domain's concepts, not invented class names.
- The list stops before any interface is proposed and asks which candidate to explore.
- The designs differ in kind, not in detail, and the skill commits to a recommendation.
- No code changed. The only new file is the RFC.
- The RFC says which tests get replaced by boundary tests.

## Where it fits

`improve-codebase-architecture` is periodic maintenance outside the main chain. Its output, a chosen design, re-enters the chain at [/grill-with-docs](../grill-with-docs/README.md) or `/to-spec`. It improves the code the agent works in, while [/retro](../retro/README.md) improves the harness around it. For which skill fits, see [the skill map](../README.md).
