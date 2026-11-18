---
name: pr
description: Template and guidance for a pull-request body - the smallest visual of the change, before/after evidence, test plan, merge danger. Use when writing or reviewing a PR description.
---

Write the PR body from `git diff <base>...HEAD` and the full commit list, not the last commit alone.
Skip preambles, keep prose brief, and use the domain language from `GLOSSARY.md`. A new branch is
pushed with `-u`.

```markdown
## Summary

<one or two sentences, then the smallest visual that makes the point>

## Evidence

- **Before:** <failing test run / output / screenshot>
  **After:** <passing test run / output / screenshot>

## Test plan

- [ ] <command run and its result, or a manual check still to do>

## Merge danger

**Door:** <one-way or two-way>
**Blast radius:** <one word>
<optional: what could break, for whom>
```

## Summary - pick the smallest view

One of these, rarely more than two, each placed beside the sentence it supports; keep only the
calls, files and boundaries the reader needs. The full menu with examples is in
[visuals](references/visuals.md):

- logic → pseudocode; runtime flow → a call tree; UI → a component tree with state boundaries;
- file responsibility or a broad refactor → a shallow file tree;
- interaction or data flow → a Mermaid sequence diagram;
- what changes in an existing shape → a `diff` of that shape (call tree, file tree, state flow).

## Evidence

Show that it works, before and after. Screenshots when the change is visual and the environment
can take them; otherwise execution: the exact test that failed and now passes, or the console output.

## Test plan

What was run, with its result, and what is left to check by hand - unchecked boxes for the latter.

## Merge danger

A **two-way door** can be walked back cheaply; a **one-way door** cannot - destructive migrations,
deleted data, published contracts, hard-to-reverse decisions. The **blast radius** is who or what
the change can hurt: consumers of an API, a deployed environment, data, layout. Consider all of them.

---
Adapted from [mattpocock/skills](https://github.com/mattpocock/skills) (MIT), `4ae2317`, whose
Summary visuals come from Dex Horthy's `show-me` skill (humanlayer/humanlayer).
