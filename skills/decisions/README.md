# /decisions

## What it does

`decisions` asks the agent which choices it made during the current work that it is **not confident** about. It goes back over the choices actually made, including the ones made silently by picking a default without flagging it. For each one it names the real alternatives and why they might have been better.

It deliberately leaves out decisions where the current solution is clearly right. A list of everything is a list of nothing.

## When to reach for it

You invoke this by typing `/decisions`, and the agent won't reach for it on its own. Reach for it after a stretch of work, before you review or commit, when you suspect defaults slipped through unflagged.

## Common questions

**How is this different from surfacing choices up front?**
`CLAUDE.md` §1 surfaces choices before the work. `/decisions` is the retrospective counterpart: it catches what slipped through anyway.

**Is it for lessons about the harness itself?**
No. Those belong to [/retro](../retro/README.md) and [/learn](../learn/README.md).

## It's working if

- The list is short and each item is a real fork, not a restated fact.
- Each item names an alternative that was never properly weighed.
- At least one item is a default the agent never flagged.

## Where it fits

`decisions` is a reach-for-it-anytime standalone, best used at the end of a block of work before `/code-review` or your own review. For which skill fits, see [the skill map](../README.md).
