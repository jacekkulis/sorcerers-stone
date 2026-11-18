---
name: spec-review
description: Two-axis review of the changes since a fixed point - Standards (repo rules plus a code-smell baseline) and Spec (does it build what the spec or ticket asked) - in parallel subagents, reported side by side.
disable-model-invocation: true
---

Review the diff between `HEAD` and a fixed point along two axes that are reported separately:

- **Standards** - does the code follow the documented rules for this repo and stack?
- **Spec** - does the code build what the spec or ticket asked for, no less and no more?

This complements the built-in `/code-review`, which hunts correctness bugs. Run both axes as
**parallel subagents** so neither pollutes the other's context; each brief is all the subagent knows.

## 1. Pin the fixed point

The user names it (a SHA, branch, tag, `main`, `HEAD~5`); ask when they did not. Confirm it resolves
(`git rev-parse <ref>`) and that `git diff <ref>...HEAD` is non-empty - a bad ref fails here, not
inside two subagents. Capture the diff command and `git log <ref>..HEAD --oneline`. Uncommitted work
is part of the review: include `git diff` of the working tree when it is non-empty.

## 2. Find the spec

In order: a path the user passed; `.scratch/<feature>/spec.md` and its tickets (where `/to-spec` and
`/to-tickets` write) matching the branch or feature; a spec under `docs/`. Nothing found → ask; if
there is none, the Spec axis reports "no spec available" and is skipped.

## 3. Find the standards

Every source that says how code is written here: the project's `CLAUDE.md`, `~/.claude/rules/`
(`coding-style.md`, `testing.md`, `security.md`), the language reference for the stack (for C#,
`dotnet-reference`), `GLOSSARY.md` for naming, ADRs in the touched area. On top, the Standards axis
always carries the **smell baseline** in [smells](references/smells.md): Fowler's smells as labelled
judgement calls, overridden by any documented rule, and skipped where tooling already enforces.

## 4. Spawn both subagents together

**Standards brief:** the diff command and commit list; the standards files from step 3 and the full
smell baseline pasted in; "Report per file/hunk (a) every breach of a documented rule, citing file
and rule, and (b) any baseline smell, named, quoting the hunk. Mark documented breaches as hard and
smells as judgement calls; skip what tooling enforces. Under 400 words."

**Spec brief:** the diff command and commit list; the spec and tickets; "Report (a) what the spec
asked for that is missing or partial, (b) behaviour nobody asked for (scope creep), (c) requirements
that look implemented but wrong. Quote the spec line for each. Under 400 words."

## 5. Report

The two reports under `## Standards` and `## Spec`, lightly cleaned, never merged or re-ranked
across axes - a change can pass one and fail the other, and separation stops one masking the other.
End with one line: findings per axis and the worst issue within each.

---
Adapted from mattpocock/skills `code-review` (MIT), `4ae2317`: renamed to sit beside the built-in
`/code-review`, issue tracker removed, spec and standards sources mapped to this harness.
