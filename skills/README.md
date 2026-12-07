# Skills

**This directory must stay flat.** Claude Code reads `~/.claude/skills/<name>/SKILL.md` and the
directory name *is* the command name, so category subfolders would hide every skill inside them.
Symlinks would be the supported alternative, but they do not survive every checkout — so the grouping
lives here, in prose, not on disk.

Two other groupings already exist and this file does not duplicate them:

- **`route-work`** is the machine-facing version — a decision table mapping a situation to one skill.
  It is what fires when work is being defined. Update it whenever a skill is added or removed.
- **The frontmatter** carries the invocation split. `disable-model-invocation: true` means only you can
  reach it by typing `/name`; without it, Claude reaches for it on its own.

## Main flow

The chain for building something, in order. All user-invoked — they orchestrate, so they never fire
on their own.

```mermaid
flowchart LR
    W["/wayfinder"] -.->|route unclear| G
    G["/grill-with-docs<br/>grilling"] --> S["/to-spec"] --> T["/to-tickets"] --> I["/implement"]
    I --> CR["/code-review<br/>(built-in, bugs)"]
    I --> SR["/spec-review<br/>(standards + spec)"]
```

| Skill | Comes in when |
|---|---|
| `wayfinder` | The work is too big to see the route through. Charts a map of decision tickets. Sits *before* the rest. |
| `grill-with-docs` | Scope, edge cases, or terms are not pinned down. Interviews, and writes the result into `GLOSSARY.md` and ADRs. |
| `to-spec` | The conversation has settled. Synthesises it into a spec — deliberately does *not* interview. |
| `to-tickets` | A spec needs breaking into vertical slices, each marked HITL or AFK. |
| `implement` | Tickets are ready. Test-first at agreed seams, then `/code-review`. Stops before committing. |
| `spec-review` | The diff is ready. Two axes in parallel - Standards and Spec - beside the bug-hunting `/code-review`. |

## Disciplines

Reusable method, reached for automatically when the task fits. These hold the substance the flow
skills delegate to.

| Skill | Holds |
|---|---|
| `grilling` | The interview itself — design tree, frontier, one round at a time. |
| `domain-modeling` | The ubiquitous language in `GLOSSARY.md` and decisions in `docs/adr/`. |
| `codebase-design` | Deep-module vocabulary: module, interface, depth, seam, adapter, leverage, locality. |
| `diagnosing-bugs` | The six-phase diagnosis loop. Phase 1 — a tight, red-capable feedback loop — is the whole skill. |
| `writing-for-agents` | How to write anything an agent reads, including these files. |
| `tdd` | What a good test is, seams, anti-patterns, mocking - the reference behind `rules/testing.md`. |
| `verification-strategies` | Retarget freeze (zero-diff manifest), differential tests, isolated probes, real-dependency probes, Claude API offload. |
| `research` | A background agent reads primary sources and files a cited note in the repo. |
| `pr` | The PR body: smallest visual, before/after evidence, test plan, merge danger. |
| `worktrees` | Bootstrapping a fresh worktree: local config, dependencies, services, ports, generated output. |
| `ollama` | Task to a local model when the data must not leave the machine; bulk labelling over private data, weaker on review, design and tests. |

## Productivity

Session and knowledge management. User-invoked except where noted.

| Skill | Comes in when |
|---|---|
| `route-work` | *(automatic)* You describe new work and a flow skill would help. |
| `handoff` | Context is running short, or focus is switching. |
| `to-questionnaire` | A decision is blocked on knowledge someone else holds. |
| `decisions` | Work is finishing and unexamined choices were made along the way. |
| `wait-what` | The last message did not land - re-pitch it plainly in the glossary's terms. |
| `chief-of-staff` | One long-running goal across many tasks: subagents, a dated wiki, environment improvements. |
| `loop-me` | Grilling into specs for recurring workflows worth delegating. |
| `learn` | A lesson surfaced mid-session; note it for the next retro without changing the harness now. |
| `setup-hooks` | Wiring the session-start reminder and the docs check into your settings. |
| `retro` | Failure cases have piled up (the session-start reminder says so). Turns them into proposals you land or reject; `/retro consolidate` audits budget, skill usage, lint and memory instead. |
| `teach` | A topic worth learning across many sessions. |

## Architecture and craft

| Skill | Comes in when |
|---|---|
| `improve-codebase-architecture` | *(user-invoked)* Shallow modules, tangled callers, hard to test. Designs the interface several ways in parallel. |
| `design-patterns` | Naming or implementing a GoF pattern. |
| `analyze` | Onboarding an unfamiliar project. Generates the initial docs — never re-run to update them. |

## Stack and project

| Skill | Scope |
|---|---|
| `dotnet-reference` | C# / ASP.NET Core / EF Core conventions and patterns. |

## Adding a skill

1. Read `writing-for-agents`, and `references/authoring-checklist.md` in it before shipping.
2. Directory name must equal frontmatter `name`.
3. Single-quote the `description` if its value contains a colon followed by a space — strict YAML
   parsers reject it and the skill vanishes with no error.
4. Decide the invocation mode: orchestrators that take over a session are user-invoked; reusable
   method is not.
5. Add it to `route-work` and to the right table above. A user-invoked skill also gets a `README.md`
   beside its `SKILL.md`: when to reach for it and where it fits, never the steps.
6. `node ~/.claude/tools/skills/lint.mjs` exits 0.

Retiring a skill is `git mv skills/<name> skills/.archive/<name>` - the dot-folder is invisible to
Claude Code and skipped by the lint. `/retro consolidate` proposes it; usage comes from
`tools/skills/lifecycle.mjs`.

## Left out on purpose

Each entry is a decision, not an oversight; proposing one again needs its reason to have changed.
Source: mattpocock/skills at `4ae2317` unless noted.

| Skill | Why it is out | Would change if |
|---|---|---|
| `implement-spec` | Creates branches, merges through a merger subagent and opens draft PRs - the agent here never commits or pushes. `/implement`, one ticket at a time, covers the build. | Commit and push policy changes. |
| `triage` | An issue and PR state machine built on tracker labels; there is no issue tracker in this workflow - specs and tickets are local files. | Work moves onto GitHub or GitLab issues. |
| `setup-matt-pocock-skills` | Configures the tracker and triage labels for the skills above, and offers to `git mv` the glossary - nothing here needs it. | `triage` comes in. |
| `ask-matt` | A router over that repo's skills; `route-work` already routes, and two routers would compete. | - |
| `setup-ts-deep-modules`, `migrate-to-shoehorn`, `setup-pre-commit`, `scaffold-exercises` | TypeScript and course tooling; the main stack here is .NET. | A TypeScript project becomes a main line of work. |
| `software-factory` | A factory vocabulary for autonomous ticket runners, CI runners and observability platforms - assumes infrastructure this workflow does not run. | Unattended agent runs become a goal. |
| `writing-beats`, `writing-fragments`, `writing-shape` | Article-writing workflows, outside the coding harness. | - |
| `claude-handoff` (as a skill) | Folded into `/handoff` as an optional `claude --bg` launch instead of a second handoff skill. | - |
| autoharness plugin (tigerless-labs) | Lands skills without review, runs background sessions with `--dangerously-skip-permissions`, and sends transcript slices to an extra model. Its mechanisms were taken instead. | - |
