# Documentation

Language-agnostic. Covers documentation **inside a worked-on project** (`README.md`, `docs/`,
the project's own `CLAUDE.md`, ADRs) - not this config repo.

## What belongs in a doc

The deciding question: **would the code still make this true if someone changed it?**

| Write it down | Don't |
| ------------- | ----- |
| Why a decision was made; alternatives rejected | Restating what the code says |
| Contracts with other systems, message/event shapes | Lists of classes, endpoints, fields, handlers |
| Build / test / run / deploy commands | Directory trees |
| Domain glossary (see `CLAUDE.md §1`) | Line-by-line walkthroughs |
| Operational knowledge: failure modes, runbooks | Anything a generator can re-derive on demand |

Prose that mirrors the code is stale on the next commit and cannot be maintained at any reasonable
cost. When you find a doc like that, say so and propose **deleting** it - a deleted doc is honest,
a wrong doc is worse than none.

## Knowledge base

ADRs stay in the repo; everything else the work produces leaves it. A spec, a research note or a
handover records what was true on the day it was written - once the code drifts away from it, a copy
left in the repo poisons the next read of it, so a stale one is worse than none.

- **Working state** - a spec, tickets, a map, a questionnaire, an RFC - lives in `.scratch/` while the
  work is in flight, and `.scratch/` is in the project's `.gitignore`. When the work is done, move
  what is worth keeping to the knowledge base and delete the rest.
- **Research notes**, task docs, handovers and start prompts go straight to the knowledge base, dated.
- The **knowledge base** is wherever the user keeps work knowledge outside code repos - a notes vault,
  a wiki workspace, an issue tracker. Its location is in the user's `CLAUDE.md`; with none named,
  ask before the first write.
- A decision the code still has to honour after the work is done becomes an ADR (`domain-modeling`) -
  the one record that stays.

## The project CLAUDE.md

It is the project's system prompt, loaded into every session and every subagent, so it holds what
every session needs and points to the rest. A project lacking one of these sections gets it the
first time you work there - propose it, then write it after my go:

- **Description** - one sentence: what the codebase is, on which stack.
- **Commands** - build, test, coverage, run (`CLAUDE.md §4`).
- **Routing table** - where to read before exploring: key parts of this codebase, adjacent repos,
  external docs, telemetry. Having to explore the codebase to find something is a missing row; add it.
  It is the read direction; the docs map below is the write direction, so a project has both.

  ```markdown
  ## Routing table
  | When looking for | Look into |
  | ---------------- | --------- |
  | Domain terms | `GLOSSARY.md` |
  | The API this frontend calls | `../api/CLAUDE.md` |
  ```

- **Reference implementations** - two or three paths to the best existing code per kind of work (a
  form, an endpoint, a test). New code imitates these, not the codebase average. I choose them: ask.
- **Try it** - the exact command, URL or test account to check a finished change in the running
  app, the way I would try it. A change you could not try is reported as untried.
- **Quality criteria** - measurable thresholds the output must meet (latency, error handling,
  accessibility). Only thresholds I gave you; a missing number is a question, not a guess.
- **Docs map** - next section.

## The docs map

Each project declares which docs cover which paths, so a code change can be traced to the docs it
may invalidate. Put it in the project's `CLAUDE.md`:

```markdown
## Docs map
- `README.md` — src/**
- `docs/integration.md` — src/Api/**, src/Contracts/**
- `docs/runbook.md` — deploy/**, src/Worker/**
```

Or, for a large `docs/` tree, per-file frontmatter:

```yaml
---
covers:
  - src/<module>/**
  - src/<module>.Contracts/**
---
```

No map yet? Propose one - derived from the docs that exist, not invented. Until it exists, fall
back to: grep the docs for the names of the symbols, files, and commands you touched.

## Checking staleness

Deterministic, git-based, no judgement required. **Run it from the project root:**

```sh
node ~/.claude/tools/check-docs.mjs --report
```

It reads the docs map, then asks git whether the covered code moved without the doc moving with it.
Two signals: DIRTY (uncommitted change to covered code, doc untouched) and BEHIND (covered code has a
newer commit than the doc). It prints text and never blocks on input.

**Run it as a step.** It is idempotent, so running it again costs nothing.

Code newer than the doc means the doc is **suspect**, not wrong. It is a signal to read it, nothing
more. A doc read and found still true gets `reviewed: <sha> - <where the review is recorded>` in its
frontmatter and is committed: that records the review and clears BEHIND honestly, unlike a touch
made only to silence the check. Run it when:

- You finished a change and are about to report it (see `CLAUDE.md §3` - invalidated docs are in scope).
- Preparing a commit or PR (see `rules/git-workflow.md`).
- I ask what documentation is out of date.

Report what it printed. "Docs checked" without a run is a false claim, exactly as with tests.

Verified against a fixture repo on both routes - a `## Docs map` section and `covers:` frontmatter -
for DIRTY, BEHIND, and the control case where touching the doc correctly silences it.

## Updating

- Fix the claim your change falsified. Don't rewrite the surrounding document.
- Match the doc's existing voice and structure, even if you'd write it differently.
- No changelog prose in the doc itself ("updated", "previously", "as of v2") - git holds history.
- A doc whose covered paths were deleted gets deleted, not orphaned.
- For a large stale document, propose the patch and let me review it rather than silently rewriting -
  documentation is my voice more than code is.
