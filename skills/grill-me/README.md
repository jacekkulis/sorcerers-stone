# /grill-me

## What it does

`/grill-me` takes a loose idea and interviews you until you can commit to it. You do not need a worked-out plan to start; the session exists to produce one. The interview itself is the [grilling](../grilling/SKILL.md) skill, and `/grill-me` is the way in.

It asks in rounds. Each round is the whole **frontier**: every question whose prerequisites you have already settled. A question that depends on an answer it has not heard yet waits for a later round. Every question carries a recommended answer, worded so that "yes" accepts it. Facts about the code are looked up by a subagent, never asked of you. It writes no files and does not act until you confirm the shared understanding.

## When to reach for it

You invoke this by typing `/grill-me`, and the agent won't reach for it on its own. Reach for it when you have an idea worth taking seriously and the session will not change the project's vocabulary. If it will, use [/grill-with-docs](../grill-with-docs/README.md) instead. If you can already specify the thing precisely, skip the interview.

## Common questions

**How do I know it is done?**
It ends when the frontier is empty: every branch visited, nothing left as an unstated assumption. Count rounds, not questions.

**The session is huge. What went wrong?**
Usually the scope was too big for one session. Split the work, then grill each piece. A long session also degrades as the context fills, and the questions get worse.

## Where it fits

A chain step, the first one: `/grill-me` (or [/grill-with-docs](../grill-with-docs/README.md)) → [/to-spec](../to-spec/README.md) → [/to-tickets](../to-tickets/README.md) → [/implement](../implement/README.md). When the route itself is unclear, `/wayfinder` goes in front. See [the skill map](../README.md).
