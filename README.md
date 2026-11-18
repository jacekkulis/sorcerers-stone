# Claude Code Configuration

Claude Code CLI configuration — multi-language; the main stack is .NET/C#, but the core is independent of it. Philosophy: **minimal core, no duplicates of built-ins, primitives with clear boundaries.**

**Three layers — the "where does it go" rule:** `CLAUDE.md` + `rules/` = language- and OS-independent invariants · language skills (on-demand) = everything stack-specific · project `CLAUDE.md` = commands, libraries, domain glossary. Language-specific content in the first layer is a mistake — move it to a skill.

> **Before you use any of it:** the scripts in `tools/` run on your machine with your permissions, whether you run them by hand or wire them as hooks. Read each one before you do. Everything here is provided as is, without warranty — MIT, see [`LICENSE`](LICENSE).

## Structure

```
~/.claude/
├── CLAUDE.md              # Behavioral guidelines + preferences
├── GLOSSARY.md            # Terms of the harness itself
├── rules/                 # Rules auto-loaded every session (7)
├── skills/                # On-demand skills (grouping, chain and left-out record in skills/README.md)
├── agents/                # Domain subagents (3)
└── tools/                 # Scripts: docs staleness check, history log, skill lifecycle, indexes
```

## History log and retrospectives

Raising `cleanupPeriodDays` (e.g. to 3650) keeps transcripts (`projects/`) instead of the default 30-day sweep. On top of them, `node ~/.claude/tools/history/extract.mjs` writes a compact log to `~/claude-history/`: your prompts, the agent's final answers, session events (interrupts, denials, Stop-hook blocks, Skill calls) and `index.jsonl` with one row per session. It is a pull script, run by `/retro` or by hand. Two scripts are meant as hooks - the session-start reminder and the docs check on `Stop`; `/setup-hooks` wires them into your `settings.json`. Each run reads only what is new, and the first run is the full import. Secrets are masked by `tools/history/redaction.txt`; personal data is not — the log stays outside git and owner-only.

`/retro` turns the failure cases from `tools/history/cases.mjs` into proposals in `~/claude-history/retro/proposals/`; nothing lands without you. `/learn` notes a lesson mid-session for the next retro. `/retro consolidate` audits the harness with `tools/index/budget.mjs` (always-loaded size), `tools/skills/lifecycle.mjs` (skill usage), `tools/skills/lint.mjs` and `tools/index/memory.mjs`. `tools/index/build.mjs <dir> [--check]` keeps a directory's `INDEX.md` in step with its files' frontmatter.

Tests, one per tool folder: `node ~/.claude/tools/history/test-extract.mjs`, `test-cases.mjs` and `test-memory-review.mjs` beside it, `node ~/.claude/tools/skills/test-skills.mjs`, `node ~/.claude/tools/index/test-index.mjs`.

## Primitives — taxonomy

The "where does it go" rule is in `rules/orchestration.md`. Summary:

| Primitive | When | Who triggers it |
|-----------|------|-----------------|
| **Tool** | deterministic, eval, RAG query | model as needed |
| **Skill** | reusable, independent, on-demand knowledge/procedure | model auto-selects or `/name` |
| **Workflow** | pipeline with evidence + resume | invocation = new run |
| **Agent** | parallel search / context isolation | model delegates or user |

**Don't duplicate built-ins.** A custom entity is created only when it is genuinely better or domain-specific (.NET/Azure).

## Agents (`agents/`)

| Agent | Role | Model |
|-------|------|-------|
| `architect` | Design/trade-offs, stack-agnostic (S2 advisor) | opus |
| `csharp-expert` | C#/.NET expert (executor/advisor) | sonnet |
| `critical-thinking` | Questioning assumptions / verify lens | opus |

## Skills (`skills/`)

The grouping of all skills, the main chain and the skills left out on purpose live in [`skills/README.md`](skills/README.md); each user-invoked skill also has a `README.md` in its folder - when to reach for it and where it fits. The machine-readable equivalent is the `route-work` skill.

## Rules (`rules/`, auto-loaded)

All language- and OS-agnostic. Stack specifics → language skill; project specifics → project `CLAUDE.md`.

| File | Contents |
|------|----------|
| `orchestration.md` | Primitive taxonomy, S1/S2 strategies, model choice |
| `coding-style.md` | Deep modules (narrow interface > small file), quality checklist |
| `security.md` | Security checks, hierarchy of secret sources |
| `testing.md` | TDD (RED/GREEN = real run), 80% coverage |
| `git-workflow.md` | Conventional commits, worktree discipline, feature workflow (with a Docs step) |
| `documentation.md` | Project docs: what to document, docs map, staleness check |
| `sessions.md` | Tasks, workspaces and sessions; handover before a session ends |

## Strategies for complex tasks

Full description in `rules/orchestration.md`.

- **S1 — Orchestrator + Workers.** Fable plans/assembles, workers (Sonnet/Haiku) work in parallel. Maps to the native `Workflow` tool (resumable, evidence in journal). For: audit, migration, completeness, research.
- **S2 — Executor + Advisor.** Sonnet holds context and implements, escalating to Fable (`Agent{model:'fable'}`) only for hard decisions. For: mostly mechanical work with rare design decisions.

## Models

Rule: **the latest released model in a given role** — check IDs via `/model` or the `claude-api` skill; the table names roles and aliases, never versions.

| Role | Alias |
|------|-------|
| Orchestrator / Advisor — deepest reasoning | `fable` |
| Session default | `opus` (`opus[1m]`) |
| Executor / main coding | `sonnet` |
| Workers — cheap, bulk | `haiku` |

Fable draws from usage credits — reserve it for planning/synthesis (S1) and escalations (S2), never for workers.

