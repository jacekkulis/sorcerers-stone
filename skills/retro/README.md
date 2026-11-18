# /retro

## What it does

`/retro` looks back over past sessions and proposes changes to the agent's **environment**: `CLAUDE.md`, `rules/`, skills, hooks, tools and memory. It reads **failure cases** mined from the history log (interrupts, denied tool calls, corrections, repeated prompts, and lessons you noted with [/learn](../learn/README.md)). It groups them by cause into **lessons** and writes a queue of **proposals**.

It changes the environment, never the work. Nothing lands until you accept a proposal, and you commit the result yourself. The agent never commits or pushes.

## When to reach for it

You invoke this by typing `/retro`, and the agent won't reach for it on its own. A session-start reminder says when new failure cases have piled up; where `/hooks` does not list it, start from `node ~/.claude/tools/history/extract.mjs` by hand.

| Situation | Use |
| --- | --- |
| A batch of sessions had interrupts, corrections or repeated mistakes | `/retro` |
| You want a wider window than since the last retro | `/retro` and name the start date |
| One specific session went badly | `/retro` pointed at that session id |
| You want to audit the harness itself: size, overlapping skills, lint errors | `/retro consolidate` |
| The reminder says a memory review is due, or you suspect a memory note is out of date | `/retro memory` |
| You want to keep one lesson for later, without a full retro | [/learn](../learn/README.md) |

## From failure case to landing

The leading idea is the **check**. A mechanical mistake (a banned command, a file location, a format) gets a deterministic check: a guard pattern, a hook, a test, a lint rule. Prose is the fallback for judgement calls. A **lesson** is stated for the class of work, never as a retelling of the episode.

Each proposal carries a `Check`, a command whose exit code proves the lesson holds after **landing**. Before it writes a proposal, `/retro` reconciles the lesson with existing rules, so a new rule never sits beside an old opposing one. Then you decide one proposal at a time: land, reject, or keep open.

Proposals live in `~/claude-history/retro/proposals/`, outside git. Landed ones become ordinary diffs in this repo.

## Common questions

**Does it change my rules by itself?**
No. It only proposes. Each landing is your decision, and the diff is applied only after you accept it.

**Why does consolidate say most skills are archive candidates?**
The log counts only the skill uses `extract.mjs` recorded; skills used where the log does not run look unused. An archive candidate is a question for you, never a verdict. Archiving moves a skill to `skills/.archive/` and is never a delete.

**What does `/retro memory` change?**
Nothing by itself. For each memory note it picks later turns that share its rarest keywords, and the agent proposes a fix or delete only when a later turn states a new fact. Keyword matching misses paraphrase, and a note with no later mentions stays unexamined. Memory lies outside git, so landing applies the diff without a commit.

**Is personal data in the log?**
Yes, in `~/claude-history`: prompts and answers are kept, only secrets are masked. The log stays outside git. Lessons in harness files are class-level and carry no personal data.

**A case looks wrong. What then?**
`/retro` reads each case in its session context and drops false positives, such as a new instruction counted as a correction. Tell it if it kept one that should go.

## It's working if

- Every proposal points to specific failure cases, not generic advice.
- Repeated mechanical mistakes turn into failing checks, not longer rules files.
- `CLAUDE.md` and `rules/` stop growing with each retro.
- A landed lesson's `Check` exits 0 when you run it.

## Where it fits

Periodic maintenance of the harness, run after a batch of failures rather than on a calendar. [learn](../learn/README.md) feeds it mid-session, and [chief-of-staff](../chief-of-staff/README.md) routes harness improvements through it. Every proposal that touches a document follows [writing-for-agents](../writing-for-agents/SKILL.md). To pick a skill for the moment, see [the skill map](../README.md).
