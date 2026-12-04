# slowissmooth

A personal harness for Claude Code: the rules, skills, hooks, evals and scripts I work inside every day.
"Slow is smooth, smooth is fast" - the harness prefers a careful step it can check over a fast one it cannot.

It is **not** an agent loop written from scratch. Claude Code runs the loop (plan, call a tool, read the result, repeat).
This repo is the layer around it: what the agent knows, what it may do, and how I find out that it behaves.

> **Before you use any of it:** the scripts in `tools/` run on your machine with your permissions, whether you run them by hand or wire them as hooks. Read each one before you do. Everything here is provided as is, without warranty — MIT, see [`LICENSE`](LICENSE).

## How it works, simply

Imagine a helper who is very fast, very eager, knows a lot - and forgets everything when the day ends.
This repo is everything I gave that helper so that eagerness does not turn into mess.

- **House rules on the fridge** (`CLAUDE.md`, `rules/`). A short list the helper reads every morning:
  "ask before you write", "never guess a password", "if you change the toy, change its instructions".
  Short on purpose - a long list on the fridge is a list nobody reads.
- **Recipe books on a shelf** (`skills/`). The helper does not read all of them every day. It reads the titles
  and takes down only the book for today's job: how to write a test first, how to hunt a bug, how to hand work over.
- **A notebook** (memory, `GLOSSARY.md`). Words we agreed on, so tomorrow "order" still means the same thing as today.
- **A guard at the door** (hooks in `tools/guard/`, `tools/check-docs.mjs`). Some things are stopped before they happen.
  If a secret, like a password, shows up in something the helper is about to read, the guard covers it with a sticker first.
  If the helper changes code and forgets the instructions that describe it, the guard does not let it finish the turn.
- **A new guard first only watches** (observe mode). A brand-new guard does not stop anybody on day one. It writes down
  whom it *would* have stopped. I read that list, count how often it was wrong, and only then let it stop people.
  A guard that is wrong too often makes everyone ignore guards.
- **Noticing you are going in circles** (`tools/guard/retry-loop.mjs`). A child pulling the same stuck door ten times
  is not getting closer to opening it. When the helper tries the same failing thing three times in a row with the
  same error, this notices. Today it only writes it down; later it may say "stop, look again before you push".
- **A quiz before changing the rules** (`evals/`, `tools/evals/`). Each quiz question is a real mistake the helper once made.
  Before I change the house rules, the helper takes the quiz three times. If it gets a question wrong even once, the
  change does not go in. When I removed one rule as a test, the matching question went red - so the quiz can catch it.
- **Looking back at the end of the day** (`tools/history/`, `/retro`). Every session is written down. A script picks out
  the moments that went wrong (I interrupted, I said "no", a guard said "no") and turns them into suggestions for better
  rules. Only I decide which suggestions become rules.

### Two ways to keep a helper in line: an office and a body

Most of the harness works like an **office**: written rules, a chain of who reports to whom, checklists.
It is clear, but every new problem means one more rule, and rules pile up.

Some of it is starting to work like a **body**: instead of a rule for every case, a **reflex** that fires on a
signal and fades when the signal goes away - the way your hand pulls back from a hot plate without you
reading a rule about plates. The retry-loop observer is the first such reflex: frustration that rises with
fruitless repetition and resets when something changes. Status, honestly:

| Idea | State |
|---|---|
| Frustration reflex (retry-loop observer) | Built, 8-case test suite, verified end to end in a headless session; running in observe mode since 2026-12-01. No real loop logged yet; the log is reviewed before it may block. [`docs/frustration-hook-2026-12/`](docs/frustration-hook-2026-12/README.md) |
| "Pheromones": a per-file memory of failures that fades over time, so the agent is more careful where it failed before | Idea, not built. Waits for data from the reflex above. |
| Sessions reacting to signals on a shared board instead of reporting up a chain | Decided as an experiment, not run yet. Today sessions still report up a chain (`rules/sessions.md`). |

### The picture

```mermaid
flowchart TD
    U([Me]) -->|prompt| A[Claude Code agent loop]
    subgraph Knows["What the agent knows"]
        R[CLAUDE.md + rules: always loaded, kept small]
        S[Skills: loaded on demand by description]
        M[Memory + glossary]
    end
    subgraph MayDo["What it may do - hooks"]
        G1[Block: prompt with a secret]
        G2[Mask: secrets in tool output]
        G3[Block turn: code changed, doc did not]
        O[Observe only: retry loops, local secrets]
    end
    subgraph Checked["How I know it behaves"]
        E[Evals: real past failures, 3 runs, any failure fails]
        H[History log] --> RT[Retro: failure cases become proposals]
    end
    Knows --> A
    A -->|tool call| MayDo
    MayDo -->|result| A
    A -->|transcript| H
    RT -->|I approve| Knows
    E -->|before a change lands| Knows
```

## Structure

```
~/.claude/
├── CLAUDE.md              # Behavioral guidelines + preferences
├── GLOSSARY.md            # Terms of the harness itself
├── rules/                 # Rules auto-loaded every session (8)
├── skills/                # On-demand skills (grouping, chain and left-out record in skills/README.md)
├── agents/                # Domain subagents (3)
├── evals/                 # Config evals: one folder per eval (prompt, fixture, checks)
├── docs/                  # Design notes for experiments still running
└── tools/                 # Scripts: guards, evals runner, history log, docs check, skill lifecycle, indexes
```

## Hooks

`/setup-hooks` wires these into your `settings.json`. Every hook fails open (an internal error exits 0); all but `local-secrets.mjs`, which only prints, have an off switch.

| Event | Script | What it does |
|-------|--------|--------------|
| `SessionStart` (`startup`) | `tools/history/reminder.mjs` | Brings the history log up to date; says in one line when failure cases piled up since the last `/retro`. |
| `SessionStart` (`startup`) | `tools/guard/local-secrets.mjs` | Observe only: path and count of secret-like values in local settings and memory, never the value. |
| `UserPromptSubmit` | `tools/guard/prompt-secrets.mjs` | Blocks a prompt with a secret-like value before it reaches the model. `#nosecretcheck` for a false positive. |
| `PostToolUse` (`Bash\|Read\|Grep`) | `tools/guard/redact-output.mjs` | Masks secret-like values in the tool result, so neither the model nor the transcript gets them. |
| `PostToolUse`, `PostToolUseFailure` (`*`) | `tools/guard/retry-loop.mjs` | Observe only: logs a retry loop - 3+ consecutive failures with the same signature (rung 1; rung 2 at 5). |
| `Stop` | `tools/check-docs.mjs` | Docs staleness per `rules/documentation.md`: an uncommitted change to covered code with the doc untouched blocks the turn once. |

Secret patterns live in `tools/history/redaction.txt`, shared by the history log, the hooks and the scanner
(`tools/publish/scan.mjs`, which also needs a local `publish.deny` with your private terms).

**Not published:** the blocking denylist of dangerous shell commands, the pattern files of the observe-mode
injection and risky-action gates, and the export tooling. A public list of what a guard looks for is a map for
getting around it. They work the same way as the hooks above: a rule set, a log, observe first.

## Config evals

A change to `CLAUDE.md`, a rule, a skill or a hook can quietly break a lesson learned earlier.
`node tools/evals/run.mjs [name...]` runs each eval in `evals/` headless (`claude -p`) on a fresh copy of its
fixture, under a snapshot of the configuration being tested, then runs the eval's checks against the transcript
and the files. Three runs per eval; the eval fails when any run fails - a retry would be buying green.
Each eval comes from a real failure case found by `/retro`. `tools/evals/test-checks.mjs` proves every check
can both pass and fail on synthesised transcripts, so a check that can never fail is caught before it is trusted.

Runs cost real model usage, so the suite runs on demand, not on every edit.

The runner is written for my setup: it loads the snapshot through a dedicated, logged-in Claude Code config
directory prepared by a bootstrap script that is not published. Read it as a reference; the eval format, the
checks and `tools/evals/transcript.mjs` work on their own.

## History log and retrospectives

Raising `cleanupPeriodDays` (e.g. to 3650) keeps transcripts (`projects/`) instead of the default 30-day sweep. On top of them, `node ~/.claude/tools/history/extract.mjs` writes a compact log to `~/claude-history/`: your prompts, the agent's final answers, session events (interrupts, denials, Stop-hook blocks, Skill calls) and `index.jsonl` with one row per session. It is a pull script, run by `/retro`, by the session-start reminder or by hand. Each run reads only what is new, and the first run is the full import. Secrets are masked by `tools/history/redaction.txt`; personal data is not — the log stays outside git and owner-only.

`/retro` turns the failure cases from `tools/history/cases.mjs` into proposals in `~/claude-history/retro/proposals/`; nothing lands without you. `/learn` notes a lesson mid-session for the next retro. `/retro consolidate` audits the harness with `tools/index/budget.mjs` (always-loaded size), `tools/skills/lifecycle.mjs` (skill usage), `tools/skills/lint.mjs` and `tools/index/memory.mjs`. `tools/index/build.mjs <dir> [--check]` keeps a directory's `INDEX.md` in step with its files' frontmatter.

## Secrets in the agent's own commands

`node tools/secrets/with-secret.mjs NAME -- <command>` runs a command with a value from the OS secret store,
substituted for `{{NAME}}`, and masks it in the output. The model only ever writes the name. See `rules/security.md`.

## Tests

One per tool folder, plain Node, no dependencies:

```
node tools/history/test-extract.mjs        node tools/history/test-cases.mjs
node tools/history/test-memory-review.mjs  node tools/skills/test-skills.mjs
node tools/index/test-index.mjs            node tools/test-check-docs.mjs
node tools/guard/test-retry-loop.mjs       node tools/guard/test-secret-hooks.mjs
node tools/guard/test-local-secrets.mjs    node tools/publish/test-scan.mjs
node tools/secrets/test-with-secret.mjs    node tools/evals/test-checks.mjs
node tools/evals/test-transcript.mjs       node tools/evals/test-aggregate.mjs
```

## Primitives — taxonomy

The "where does it go" rule is in `rules/orchestration.md`. Summary:

| Primitive | When | Who triggers it |
|-----------|------|-----------------|
| **Tool** | deterministic, eval, RAG query | model as needed |
| **Skill** | reusable, independent, on-demand knowledge/procedure | model auto-selects or `/name` |
| **Workflow** | pipeline with evidence + resume | invocation = new run |
| **Agent** | parallel search / context isolation | model delegates or user |

**Three layers — the "where does it go" rule:** `CLAUDE.md` + `rules/` = language- and OS-independent invariants · language skills (on-demand) = everything stack-specific · project `CLAUDE.md` = commands, libraries, domain glossary. Language-specific content in the first layer is a mistake — move it to a skill.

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
| `security.md` | Security checks, hierarchy of secret sources, secrets in the agent's own commands |
| `testing.md` | TDD (RED/GREEN = real run), never buy green, observe mode for new gates |
| `git-workflow.md` | Conventional commits, worktree discipline, feature workflow (with a Docs step) |
| `documentation.md` | Project docs: what to document, docs map, staleness check |
| `sessions.md` | Tasks, workspaces and sessions; reporting chain; handover before a session ends |
| `answer-style.md` | Shape of replies: decisions as labelled lines, structure as a picture |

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
