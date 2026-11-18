---
name: to-questionnaire
description: Turn a decision the user cannot resolve alone into a questionnaire for someone else to fill in — async, or worked through together in a meeting. Use when the blocker is knowledge held by another person or team.
disable-model-invocation: true
---

# To Questionnaire

Turn something the user cannot answer alone into a **questionnaire** — a markdown document handed to
one person. The recipient holds knowledge the user lacks; the questionnaire pulls it out of them.

**Grill the send, not the subject.** Interview the user only about the *send*, which they can always
answer: who it goes to, and what they need back. The questions in the document then target the **gap**
between what the recipient knows and what the user needs. Interviewing the user about the subject is
the mistake — they do not know it, which is why the questionnaire exists.

## Process

1. **Who is it going to?** In one exchange: the recipient's role, expertise, and relationship to the
   user. This fixes the tone and how much context the document must carry. Done when you know who
   they are and what they know that the user does not.

2. **What do you need back?** In one exchange: the specific decisions or facts the user cannot resolve
   alone. Done when you have a concrete list of what the user must walk away able to decide.

3. **Write it** to `.scratch/questionnaire-<slug>.md` and report the path. Done when every item from
   step 2 is covered by a question.

## Structure

Frame it as a **discovery questionnaire**: the user lacks context, the recipient holds it. Order
questions most-important-first — async means you may only get one pass — and group them under `##`
headings by theme once there are more than a handful.

```md
# <Title>

**Purpose:** why this exists and the decision riding on it.

**From:** <user> — **To:** <recipient> — **How your answers will be used:** <where they go>

## Context
One paragraph orienting a recipient who was not in the user's head. Enough to answer well,
not a page.

## How to answer
Deadline and rough effort. Partial answers and "I don't know" are useful — flag anything
you are unsure of rather than skipping it.

## <Theme>

### What load is the system expected to handle at launch?

_Why this matters: it decides whether we provision for burst traffic now or defer it._

>

## Anything else?
Anything we did not ask that we should know?
```

One idea per question — never compound. An answer stub (`>`) directly beneath each. Add the *why this
matters* line only where the question could be misread or invite a throwaway answer.

---
Adapted from [mattpocock/skills](https://github.com/mattpocock/skills) (MIT), `84fdeff`.
