# /learn

## What it does

`/learn` captures one lesson and puts it in the retro inbox. The lesson is stated for the class of work: what to do, in which situation, and why, in one or two sentences. It is stored as a **noted lesson**, and the next [/retro](../retro/README.md) reads it as a failure case of type `noted`.

Nothing in the harness changes now. The lesson waits for a retro, where it is checked against existing rules and, if it holds, becomes a proposal that you land or reject.

## When to reach for it

You invoke this by typing `/learn`, and the agent won't reach for it on its own. Pass the lesson as an argument, or give none and it takes the correction or workaround from the last few turns.

- Reach for it right after you corrected the agent, or found a workaround you do not want to rediscover.
- Personal data and client specifics stay out. A lesson that needs them is a project fact for memory, not a harness lesson.
- For a full review of many sessions, use [/retro](../retro/README.md) instead.

## Common questions

**Does it add a rule to CLAUDE.md?**
No. It only writes a line to the inbox. A rule appears only if a retro proposes it and you land it.

**Where is the note stored?**
In the history log under `~/claude-history`, outside git. It is never a harness file.

## It's working if

- The command prints `noted for the next /retro:` followed by your lesson.
- The agent confirms in one line and carries on with the task.

## Where it fits

A reach-for-it-anytime capture step that feeds [retro](../retro/README.md), which does the analysis and holds the decision. [chief-of-staff](../chief-of-staff/README.md) sends harness improvements here too. To pick a skill for the moment, see [the skill map](../README.md).
