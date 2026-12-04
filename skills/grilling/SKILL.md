---
name: grilling
description: Interrogate the user relentlessly about a plan, decision, or design until nothing is silently assumed. Use only when the user asks to be grilled or says "grill me", or when another skill calls for the interview discipline.
---

# Grilling

The executable form of `CLAUDE.md §1` — assumptions surfaced before a plan exists, not after a rewrite.
This skill is the discipline, run on request only (5 uses in 224 sessions, 2026-11-30); `/grill-with-docs` adds persisting the domain model.

Interview the user until you reach a shared understanding. Model the work as a **design tree**: every
decision branches into the decisions that hang off it.

## The loop

Work the tree in **rounds**. The **frontier** is every decision whose prerequisites are already
settled — the questions answerable *now*, without guessing at answers you have not heard yet.

1. Ask the **whole frontier in one round**. Number each question, give your recommended answer.
2. Stop. Wait for the user.
3. Their answers settle decisions and push the frontier outward, unblocking questions that depended
   on them. Recompute the frontier and ask the next round.

A question whose answer depends on another question still open *in this round* belongs to a **later
round**, not this one. That ordering is the whole point — asking it early forces the user to answer
against an assumption you both then forget was an assumption.

Done when the frontier is empty: every branch visited, nothing silently assumed. **Do not act on it
until the user confirms** the shared understanding.

## Format

Each round goes through the **question tool** (AskUserQuestion): one question per decision, at most 4
per call, so a wider frontier takes consecutive calls in the same round. Each question stands on its
own — the dialog may hide the text you wrote before it — and its first option is your recommended
answer, labelled "(Recommended)". Context that does not fit a question goes in a short line before
the call.

A question whose answer is free text rather than a choice (a name, a number, a description) goes out
as prose instead:

```
❓ **Q1** — **<question title>**: <body>

➡️ <your recommended answer>
```

Word each prose question so "yes" accepts your recommended answer.

## Facts are yours, decisions are theirs

Never ask the user for something you could look up. When a frontier question needs a fact from the
environment — what the code currently does, which package version is pinned, whether a table exists —
dispatch a subagent with a fresh context window to find it.

Do not block on it. A running exploration is an unsettled prerequisite, so only the questions
*downstream* of it wait; ask the rest of the frontier now.

The **decisions** are the user's. Put each one to them and wait.

## Vocabulary

Use the project's `GLOSSARY.md` vocabulary in every question, and challenge any term that conflicts
with it. When the session is *changing* the domain model rather than just consuming it, run
`/domain-modeling` alongside this skill — that is what `/grill-with-docs` does.

---
Adapted from [mattpocock/skills](https://github.com/mattpocock/skills) (MIT), `84fdeff`; selective backport from `4ae2317`.
