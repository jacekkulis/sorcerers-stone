# /teach

## What it does

`teach` turns the directory you run it in into a standing teaching workspace and teaches you one topic across many sessions, in short, self-contained HTML lessons.

It does not teach from what the model already knows. It treats its own knowledge as untrusted: until `RESOURCES.md` is well populated, finding good sources is the work. It is also stateful, so the mission, sources, lessons and records of what you learned live as files, and the next session continues from them.

## When to reach for it

You invoke this by typing `/teach`, and the agent won't reach for it on its own.

Reach for it when learning is the project: a language, a framework, a certification. It is not for one explanation in passing.

| What you want | Use |
| --- | --- |
| To learn a topic over weeks | `/teach` |
| One idea explained now | Just ask in the current session |
| The last answer re-explained | [/wait-what](../wait-what/README.md) |
| A cited document, not lessons | [research](../research/SKILL.md) |
| Your own thinking sharpened | [grilling](../grilling/SKILL.md) |
| To learn something that came up mid-grilling | [/handoff](../handoff/README.md) to a teaching workspace, then `/teach` there |

## Prerequisites

Run it in a directory you will dedicate to one topic, not inside a project. Chat replies stay very short, because the teaching happens in files, created lazily:

| Path | Holds |
| --- | --- |
| `MISSION.md` | Why you want this. If empty, the first job is to interview you |
| `RESOURCES.md` | Trusted sources and communities |
| `GLOSSARY.md` | The workspace's own language |
| `learning-records/` | What you have actually learned |
| `lessons/` | Numbered HTML lessons |
| `reference/` | Printable cheat sheets |
| `assets/` | Shared components, starting with a stylesheet |
| `NOTES.md` | Your stated preferences |

This `GLOSSARY.md` is a learning glossary. It is unrelated to a project's `GLOSSARY.md`, which is a codebase's domain model, and the two are never merged.

## Storage strength, not fluency

The leading word is **storage strength**: long-term retention, as opposed to fluency, the in-the-moment recall that feels like mastery. For knowledge, difficulty is the enemy, so lessons stay short and inside your zone of proximal development. For skills, difficulty is the tool: retrieval practice, spacing, and a feedback loop that is as tight as possible. A question that needs judgement gets an answer plus a community where you can test it.

## Common questions

**Do I need a new session per lesson?**
Either works. The state lives in the folder, so a fresh session there continues the course.

**How do I know it isn't teaching me something made up?**
You don't, on its word alone. Every claim is cited and each lesson recommends one primary source. Read it.

**It used terms it never defined.**
There is no assessment step, and in session one there are no learning records. State your level in the first message, and correct it out loud when a lesson misses.

## It's working if

- In an empty directory it interviews you about your mission before producing a lesson.
- `RESOURCES.md` fills before the lessons do, and claims carry links.
- A lesson fits one sitting and leaves you able to do one new thing.
- A fresh session saying "next lesson" continues instead of restarting.
- Lessons look like one course because they share the stylesheet in `assets/`.

## Where it fits

`teach` is a reach-for-it-anytime standalone with its own directory and no place in the build chain. Its one real neighbour is [/handoff](../handoff/README.md): do not stop a grilling to learn, carry the question to a teaching workspace instead. For which skill fits, see [the skill map](../README.md).
