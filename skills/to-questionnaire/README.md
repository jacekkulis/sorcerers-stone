# /to-questionnaire

## What it does

`to-questionnaire` turns something you cannot answer alone into a **questionnaire**: a markdown document for one person who holds the knowledge you lack, to fill in async or to work through together in a meeting.

It grills you about the **send**, not the subject. Interviewing you about the topic is pointless, because not knowing it is why the questionnaire exists. It asks only what you can always answer, who it goes to and what you need back, and aims the questions at the **gap** between the two.

## When to reach for it

You invoke this by typing `/to-questionnaire`, and the agent won't reach for it on its own.

Reach for it when the blocker is knowledge in one other person's head: a client, a domain expert, a colleague on another team. Which skill fits depends on where the answers are:

| The answers are in | Use |
| --- | --- |
| Your own head, unsharpened | the [grilling](../grilling/SKILL.md) skill |
| The codebase | [/grill-with-docs](../grill-with-docs/README.md) |
| Someone else's head | `/to-questionnaire` |

## The send, not the subject

The interview is two exchanges, then it stops:

- **Who is it going to?** Role, expertise, relationship to you. This fixes tone and how much context the document carries.
- **What do you need back?** The concrete decisions or facts you cannot resolve alone. Every item gets a question.

Then it writes `.scratch/questionnaire-<slug>.md` and reports the path. The agent does not send it anywhere, and delivery is yours.

The document is a discovery questionnaire:

- a purpose line naming the decision riding on it, and a short context section,
- a "how to answer" section with deadline and effort, where "I don't know" is welcome,
- questions ordered most-important-first, one idea each, with an answer stub beneath,
- a closing "anything else?".

## Common questions

**Does it extract questions from my grilling session?**
Not as a separate step. Run it in the same conversation, so the session is already in context, or state the topic again when it asks what you need back.

**Several people hold the answers. Can it split them?**
No. It writes one document for one recipient. Run it once per person.

**Does the document branch on earlier answers?**
No. It is a flat, grouped list.

## It's working if

- It asks about the recipient and what you need back, then stops asking. If it asks about the subject, it has gone wrong.
- Every item you named maps to a question in the file.
- A person who was not in the conversation can tell why they got it and when to reply.
- The answers come back usable as input for another grilling round.

## Where it fits

`to-questionnaire` is a reach-for-it-anytime standalone, most often used mid-flow when planning stalls on something that is not yours to decide. Bring the answers back into the [grilling](../grilling/SKILL.md) skill, [/grill-with-docs](../grill-with-docs/README.md) or [/to-spec](../to-spec/README.md). For which skill fits, see [the skill map](../README.md).
