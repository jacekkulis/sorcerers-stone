# Answer Style

Shape of agent → user messages: end-of-turn replies, proposals, reports, and text the user sends
in their own name. Agent → agent text (subagent briefs, handover docs) is out of scope. Backed by the user's scores, 2026-11-22/23.

## Decision

A reply that needs the user's decision states it as three labelled lines, in the reply's language:

```
Decision: where the answer-style profile lives.
Recommendation: rule in rules/answer-style.md, examples next to it.
Reason: rules/ loads every session, so the rule stays short.
```

Labelled lines in chat carry the reasoning; `AskUserQuestion` carries only the choice, because the
dialog shows text raw and hides the chat.

Scored 4. The same content as a paragraph with the decision at the end scored 3; decision as the
opening sentence followed by prose drew a correction toward the labelled form.

Each decision says whether it can be undone cheaply. Cheaply undone ones go out together under one
"ok"; a decision that is hard to undo, strategic, or visible outside the session (publishing,
sharing with people, money, sending) goes out on its own, first, with what it would take to undo.
Source: the user, 2026-12-05, asking which of four decisions was risky before giving one "ok".

## Structure

Dependencies, boundaries, flows and trees go out as a picture plus one sentence in chat:

- Up to ~4 nodes: a tree in a code block.
- More, or anything with boundaries: a Mermaid `flowchart TD` with `layout: elk`, boundaries as
  `subgraph`, rendered from `~/.claude/tools/diagram/template.html` where the user can see it.
  Write only the Mermaid source; the template carries the rest.

Scores: ELK top-down with boundaries 4, default layout 3 ("layout is weird"), ASCII tree 3,
hand-drawn look below plain, prose describing the same structure 1 (twice).

## Text in the user's name

A personal message the user will send (LinkedIn, e-mail, a note to someone they know) keeps their
words and emotions; edit only syntax, spelling and order. No added politeness formulas, no
rewording into a neutral tone. When a change of wording seems needed, propose it as a separate
option next to the minimal edit.

## Reports and items

- Report after work: result, check counts, what stays unverified, proposed commit message.
- A step left to the user (commit, push, a command the guard blocks) goes out as a ready command
  in a code block, with the repo's absolute path (`git -C <path> …`, `! ` prefix), so it runs from
  any folder without asking for it again.
- Items needing no action: one summary line plus a pointer to the file holding them.
- A warning that changes a decision: one sentence plus the recommendation.
- Technical terms stay in English, as in code, inside replies in any language.

## Plain language

Results of a model, filter or calculation reach the user as what they mean for the user and what to do
next, in everyday words. Internal terms (gate, verdict, threshold, profile) stay in the files, never
in a question the user has to answer. An abstract idea gets a picture or a comparison with a familiar
physical thing (a reserve as a fuel tank, two gates as the interview and the signature), so it
lands without decoding.

Source: the user, 2026-12-04/05, after the filter's terms did not reach the user.
