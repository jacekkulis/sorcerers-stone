# Answer Style

Shape of agent → user messages: end-of-turn replies, proposals, reports. Agent → agent text
(subagent briefs, handover docs) is out of scope. Backed by the user's scores, 2026-11-22/23.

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

## Structure

Dependencies, boundaries, flows and trees go out as a picture plus one sentence in chat:

- Up to ~4 nodes: a tree in a code block.
- More, or anything with boundaries: a Mermaid `flowchart TD` with `layout: elk`, boundaries as
  `subgraph`, rendered from `~/.claude/tools/diagram/template.html` where the user can see it.
  Write only the Mermaid source; the template carries the rest.

Scores: ELK top-down with boundaries 4, default layout 3 ("layout is weird"), ASCII tree 3,
hand-drawn look below plain, prose describing the same structure 1 (twice).

## Reports and items

- Report after work: result, check counts, what stays unverified, proposed commit message.
- Items needing no action: one summary line plus a pointer to the file holding them.
- A warning that changes a decision: one sentence plus the recommendation.
- Technical terms stay in English, as in code, inside replies in any language.
