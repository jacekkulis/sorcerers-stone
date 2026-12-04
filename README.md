# sorcerers-stone 🧙

**Turns an eager apprentice's work into something you can trust.**

> *Slow is smooth, smooth is fast.*

A personal harness for AI coding agents, built on [Claude Code](https://code.claude.com): the rules, spellbooks and guards I work inside every day.
Explained for **Muggles** first, for **wizards** below.

![How it works: a wizard, an eager AI apprentice, and what keeps the apprentice safe](docs/img/how-it-works.svg)

## For Muggles

Programmers who work with AI are a bit like wizards now: they say what they want, and an AI apprentice does it.
The apprentice is brilliant and eager - and forgets everything overnight.
This repo is everything I gave my apprentice so that eagerness never turns into a mess.

| | | |
|:-:|---|---|
| 📜 | **House rules** | A short list the apprentice reads every morning: *ask before you change things, never guess a password.* |
| 📚 | **Spellbooks** | It reads only the titles, then opens the one book today's job needs. |
| 💂 | **Gate guard** | Covers secrets with a sticker before the apprentice sees them, and stops dangerous moves. |
| 👀 | **New guards watch first** | A new guard stops nobody at first. It writes down whom it *would* have stopped, so I can check how often it is wrong. |
| 🌀 | **Going-in-circles alarm** | Pulling the same stuck door ten times won't open it. Three identical failures in a row, and the alarm notices. |
| 📝 | **Exam before new rules** | Every old mistake becomes an exam question. A rule change passes only if the apprentice gets all of them right three times. |
| 📔 | **Diary and looking back** | Every day is written down. Mistakes turn into better rules - but only the ones I approve. |

### 🎩 No Sorting Hat

No hat decides which AI house you belong to. The house rules and spellbooks are plain text that any apprentice can read -
Claude, Codex, or a model running on your own laptop - and you can keep several at once.
Moving from Gryffindor to Slytherin means refitting a few doors (the guards and the exam speak Claude Code's dialect today),
not rebuilding the castle. In my own setup a second vendor and a local model already work next to Claude.

### 🏛️ Organization or 🌿 nature?

Most ways to keep AI in line copy a company: a tree of bosses and one more rule for every new problem.
Nature does it differently. Living things - from ants to people - run on signals that rise, act and fade by themselves.
No ant reads a rulebook, yet the colony finds food. This harness is slowly growing from the left side to the right.

![Organization: a tree of bosses and a pile of rules. Nature: reflex, immune memory, fading trails, a hive](docs/img/organization-vs-nature.svg)

The going-in-circles reflex runs in watch-only mode until its log shows how often it would have been wrong.
Design notes: [`docs/frustration-hook-2026-12/`](docs/frustration-hook-2026-12/README.md).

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
| `tools/guard/`, `tools/check-docs.mjs` | 💂 Gate guard, 🌀 alarm | Hook scripts |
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
In a test run, removing a rule turned its eval red.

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
