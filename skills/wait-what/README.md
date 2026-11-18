# /wait-what

## What it does

`/wait-what` tells the agent that its last message did not land. It re-pitches it: a little context first, then the point, in short plain sentences with one idea each. It names each term the way your `GLOSSARY.md` does, and follows `GLOSSARY-MAP.md` when the repo has several glossaries.

The skill is a few lines long on purpose. It names your state as the listener, not the output, so the agent backs up and explains instead of clipping words.

## When to reach for it

You invoke this by typing `/wait-what`, and the agent won't reach for it on its own. Only you know when you stopped following.

- Reach for it when you start skimming: invented jargon, a pile of acronyms, a decision whose premise you never saw.
- It repairs the conversation you are already in. To agree the language before the jargon appears, use [grill-with-docs](../grill-with-docs/README.md).

## Common questions

**What if the repo has no GLOSSARY.md?**
It still works. You lose only the project vocabulary, and the agent uses plain words.

## It's working if

- The re-pitch is clearer, not just shorter.
- It adds the premise you were missing instead of only cutting words.
- Terms from `GLOSSARY.md` replace invented ones.

## Where it fits

A reach-for-it-anytime standalone, usable inside any other skill. The lasting fix is a shared language agreed upfront with [grill-with-docs](../grill-with-docs/README.md). To pick a skill for the moment, see [the skill map](../README.md).
