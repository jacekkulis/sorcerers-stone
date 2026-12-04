# sorcerers-stone 🧙

**Turns an eager apprentice's work into something you can check.**

> *Slow is smooth, smooth is fast.*

**Abstract.** A Node.js reliability layer for [Claude Code](https://code.claude.com). Claude Code runs the agent loop;
this repo adds tool hooks, regression evals for rules and skills, and a workflow that turns recurring failures into
proposed changes. New guards watch before they block. A closing section asks whether agents should be steered less like
an organization and more like a living system: [Organization vs nature](#organization-vs-nature).

**Verify it yourself** (plain Node, no dependencies):

```
node tools/guard/test-retry-loop.mjs   # the retry-loop observer, 8 cases
node tools/evals/test-checks.mjs       # every eval check can both pass and fail
```

Full eval runs call the model and need a private config directory; see [Config evals](#for-wizards).

**Contents:** [The harness, for Muggles](#the-harness-for-muggles) · [For wizards](#for-wizards) · [Organization vs nature](#organization-vs-nature)

## The harness, for Muggles

Programmers who work with AI are a bit like wizards now: they say what they want, and an AI apprentice does it.
The apprentice is brilliant and eager - and forgets everything overnight.
This repo is everything I gave my apprentice so that its work stays checkable.

![How it works: a wizard, an eager AI apprentice, and what keeps the apprentice safe](docs/img/how-it-works.svg)

| | | |
|:-:|---|---|
| 👀 | **New guards watch first** | A new guard stops nobody at first. It writes down whom it *would* have stopped, so I can check how often it is wrong. |
| 🌀 | **Going-in-circles alarm** | Pulling the same stuck door ten times won't open it. Three identical failures in a row, and the alarm notes it. |
| 📝 | **Exam before new rules** | Some old mistakes became exam questions (5 so far). Before changing a rule I run the exam: 3 tries each, one miss fails. |

The gate guard's list of dangerous moves is not published; the secret-covering part is.

### 🎩 No Sorting Hat

No hat decides which AI house you belong to. The house rules and spellbooks are plain text that any apprentice can read -
Claude, Codex, or a model running on your own laptop - and you can keep several at once.
Moving from Gryffindor to Slytherin means refitting a few doors (the guards and the exam speak Claude Code's dialect today),
not rebuilding the castle. In my private setup a second vendor and a local model already work next to Claude.

## For wizards

> **Before you use any of it:** the scripts in `tools/` run on your machine with your permissions, whether you run them by hand or wire them as hooks. Read each one first. Provided as is, without warranty — MIT, see [`LICENSE`](LICENSE).

This is not an agent loop written from scratch. Claude Code runs the loop; this is the layer around it:
what the agent knows, what it may do, and how I find out that it behaves.

**Portability:** `CLAUDE.md`, `rules/` and `skills/` are plain Markdown any agent can load. The hooks read Claude Code's hook payloads and the eval runner calls `claude -p`; another vendor needs an adapter for those two, not a rewrite.

<details>
<summary><b>📁 What is where</b></summary>

| Path | Muggle name | What it is |
|---|---|---|
| `CLAUDE.md`, `rules/` | 📜 House rules | Always-loaded instructions, kept small; [`rules/`](rules) has 8 language-agnostic files |
| `skills/` | 📚 Spellbooks | On-demand skills, loaded by description; map in [`skills/README.md`](skills/README.md) |
| `agents/` | | 3 subagents: `architect`, `csharp-expert`, `critical-thinking` |
| `tools/guard/`, `tools/check-docs.mjs` | 💂 Gate guard, 🌀 alarm | Hook scripts; the alarm is `retry-loop.mjs`, the retry-loop observer |
| `evals/`, `tools/evals/` | 📝 Exam | Config evals |
| `tools/history/`, `skills/retro/` | 📔 Diary, looking back | History log and `/retro` |
| `GLOSSARY.md` | | Terms of the harness itself |
| `docs/` | | Notes for experiments still running |

</details>

<details>
<summary><b>💂 Hooks</b></summary>

`/setup-hooks` wires them into your `settings.json`. Every hook fails open (an internal error exits 0); all but `local-secrets.mjs`, which only prints, have an off switch.

| Event | Script | What it does |
|-------|--------|--------------|
| `SessionStart` (`startup`) | `tools/history/reminder.mjs` | Updates the history log; one line when failure cases piled up since the last `/retro`. |
| `SessionStart` (`startup`) | `tools/guard/local-secrets.mjs` | Observe only: path and count of secret-like values in local settings and memory. |
| `UserPromptSubmit` | `tools/guard/prompt-secrets.mjs` | Blocks a prompt with a secret-like value. `#nosecretcheck` for a false positive. |
| `PostToolUse` (`Bash\|Read\|Grep`) | `tools/guard/redact-output.mjs` | Masks secret-like values in the tool result before the model or the transcript sees them. |
| `PostToolUse`, `PostToolUseFailure` (`*`) | `tools/guard/retry-loop.mjs` | Observe only: logs 3+ consecutive failures with the same signature. Design: [`docs/frustration-hook-2026-12/`](docs/frustration-hook-2026-12/README.md). |
| `Stop` | `tools/check-docs.mjs` | Covered code changed, its doc did not: blocks the turn once (`rules/documentation.md`). |

Secret patterns: `tools/history/redaction.txt`, shared by the log, the hooks and `tools/publish/scan.mjs` (which needs a local `publish.deny`).
Secrets in the agent's own commands go through `tools/secrets/with-secret.mjs NAME -- <command>`; the model only writes the name.

**Not published:** the blocking denylist of shell commands and the pattern files of the observe-mode injection and risky-action gates. A public list of what a guard looks for is a map for getting around it.

</details>

<details>
<summary><b>📝 Config evals</b></summary>

Each eval in `evals/` is a real failure found by `/retro`: a prompt, a fixture and checks.
`node tools/evals/run.mjs [name...]` runs each one headless on a fresh copy of its fixture, under a snapshot of the configuration being tested, 3 times; one failed run fails the eval.
`tools/evals/test-checks.mjs` proves every check can both pass and fail before it is trusted.
In a test run, removing a rule turned its eval red; a single run caught it 3 times in 5, hence 3 runs per eval.

The runner is written for my setup (a dedicated, logged-in config directory prepared by an unpublished bootstrap script). Read it as a reference; the eval format, checks and `tools/evals/transcript.mjs` work on their own.

</details>

<details>
<summary><b>📔 History log and retro</b></summary>

`node tools/history/extract.mjs` turns transcripts into a compact log in `~/claude-history/` (raise `cleanupPeriodDays` to keep them): prompts, final answers, interrupts, denials, Stop-hook blocks, skill calls. Secrets are masked; personal data is not, so the log stays outside git.

`/retro` turns failure cases from `tools/history/cases.mjs` into proposals; nothing lands without you. `/learn` notes a lesson mid-session. `/retro consolidate` audits always-loaded size (`tools/index/budget.mjs`), skill usage (`tools/skills/lifecycle.mjs`), skill lint and memory.

</details>

<details>
<summary><b>🧪 Tests</b></summary>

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

</details>

<details>
<summary><b>🧭 Where does a new thing go</b></summary>

`CLAUDE.md` + `rules/` = language- and OS-independent invariants · language skills = everything stack-specific · a project's own `CLAUDE.md` = its commands, libraries and glossary.

| Primitive | When | Who triggers it |
|-----------|------|-----------------|
| **Tool** | deterministic, eval, RAG query | model as needed |
| **Skill** | reusable, independent, on-demand knowledge/procedure | model auto-selects or `/name` |
| **Workflow** | pipeline with evidence + resume | invocation = new run |
| **Agent** | parallel search / context isolation | model delegates or user |

Don't duplicate built-ins. Complex tasks: orchestrator + workers, or executor + advisor ([`rules/orchestration.md`](rules/orchestration.md)). Models: always the latest one in a role - `fable` to plan, `opus` by default, `sonnet` to execute, `haiku` for bulk.

</details>

## Organization vs nature

Many agent harnesses borrow their control model from organizations: a hierarchy that routes reports upward and a
rule set that grows with every incident (Fig. 1A). Rules are explicit and easy to audit, but they accumulate, and a
failure reaches the right place only through the chain. Living systems control behaviour differently: local signals
that rise with a stimulus and reset or fade without central coordination (Fig. 1B).

![Fig. 1. A: hierarchical control with a growing rule set. B: the retry-loop observer signal crossing two thresholds and resetting on progress](docs/img/organization-vs-nature.svg)

| Mechanism in living systems | Principle | Counterpart in this harness | Status |
|---|---|---|---|
| Reflex arc | Fixed local response to a stimulus, no central decision | Retry-loop observer: a same-signature failure streak, thresholds at 3 and 5, reset on progress. Today it only logs; the response is proposed | Observe-only since 2026-12-01 |
| Adaptive immune memory | Past exposure is stored and re-checked on the next contact | Config evals seeded from real failures | In use, run by hand |
| Stigmergy, pheromone decay | Agents coordinate by marking a shared environment; marks fade | Per-file failure history with decay, raising caution where things broke recently | Idea |
| Colony coordination | No central controller; members react to shared state | Sessions reacting to a shared board instead of reporting up a chain | Decided in my private setup, not piloted |

The observer is allowed to block only after its log shows how often it would have fired wrongly. Known blind spots:
failed edits and permission denials never reach it. Design notes: [`docs/frustration-hook-2026-12/`](docs/frustration-hook-2026-12/README.md).
