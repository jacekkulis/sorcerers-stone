# Orchestration & Primitives

How to choose primitives and how to run complex tasks.

## Taxonomy — the rule that decides "where does this go"

Before creating a new entity, match it to one category. If it fits two — pick the lower one in the table (less power = less cost/rot).

| Primitive | When | Character | Who triggers it |
|----------|-------|-----------|------------|
| **Tool** | eval, deterministic things, RAG query, a single contract without reasoning | call → result, repeatable | the model, as needed |
| **Skill** | knowledge/procedure: groupable, reusable, **independent**, clear boundaries | loaded **on demand** by `description` | the model auto-selects, or the user via `/name` |
| **Workflow** | pipeline: skills + tool calls + LLM + hooks | **evidence-based run, resume after interruption** (journal) | each invocation creates a new run |
| **Agent** | fast parallel search / context isolation | subagent with its own context | the model delegates, or the user |

Notes from practice:
- **A skill must be independent** — if it depends on the state of another skill/hook, it is not a skill, it is a Workflow step.
- **Don't duplicate built-ins** — before writing a skill/agent/command, check whether the harness/a plugin already has it (`code-review`, `security-review`, `verify`, `simplify`, `commit`, `plan`, `dataviz`, ...). Custom only when genuinely better or domain-specific (.NET/Azure).
- **External systems through scripts first** — reach an external API with a script or the project's tool that reads its credential at runtime (keychain, Key Vault, the tool's own login), so the secret never enters the conversation. Scripts are repeatable and cost no model context or connector usage. An MCP server or connector is the choice when it is genuinely better: no API or script route exists, the task is interactive exploration, and it does not draw on the external system's usage or rate limits. See `security.md` → Secrets in the agent's own commands.

Fan-out hygiene (both strategies):
- **Parallel subagents never touch the same files.** Partition the work by file or keep it in one loop — two agents in one file is a conflict, not parallelism. When partitioning is impossible, isolate via worktree (`isolation: "worktree"`).

## Models

**Rule: always the latest released model in a given role.** The table maps roles to aliases, not versions — when a new generation ships, the role and alias stay and the alias resolves to it. Check exact IDs via `/model` or the `claude-api` skill (don't guess, don't append date suffixes).

| Role | Alias |
|------|-------|
| Orchestrator (S1) / Advisor (S2) — deepest reasoning, architectural decisions | `fable` |
| Session default; heavy analysis, review | `opus` (session: `opus[1m]`) |
| Executor (S2) / main coding — best quality/cost ratio | `sonnet` |
| Workers (S1) — bulk, cheap, narrow tasks | `haiku` |

Fable draws from usage credits — reserve it for planning/synthesis (S1) and escalations (S2), never for workers or a whole session.

## Two strategies for complex tasks

Choice: **decomposable and parallel → S1; sequential with rare hard decisions → S2.**

### S1 — Orchestrator + Workers (fan-out)

The orchestrator (Fable) plans and assembles; workers (Sonnet/Haiku) do narrow pieces in parallel.

- **Mapping:** the native `Workflow` tool. Script = orchestrator logic; `agent(prompt, {model:'haiku', ...})` = workers. Deterministic, resumable, `journal.jsonl` = evidence.
- **When:** audit/review of many files, migration over a list of sites, completeness (find → verify → synthesize), multi-source research.
- **Quality pattern:** find → (dedup) → **adversarial verify** by a separate worker (default "refute") → synthesis. `critical-thinking` as the verifying lens.
- **Cost:** workers are cheap and parallel; Fable only for plan + synthesis.

### S2 — Executor + Advisor

The executor (Sonnet) holds the context, makes the edits, is cheap/fast; it escalates to the Advisor (Fable) only for hard decisions.

- **Mapping:** session/loop on Sonnet = executor. Advisor = `Agent(subagent_type, {model:'fable'})` called ad hoc, read-only, high effort — returns a recommendation, the executor continues. `architect` / `csharp-expert` as advisor personas.
- **When:** mostly mechanical implementation with an occasional design decision; keeps cost/context low, escalates reasoning only when needed.
- **Escalation rule:** the executor asks the advisor when (a) there is an architectural fork, (b) a trade-off is unclear, (c) an attempt failed twice, (d) a set of decisions about an offer, a price or a policy is about to be written into a note that other notes depend on. Otherwise it proceeds alone.
- **Decision check (d):** before the write, `critical-thinking` on `fable` gets the proposed text and the notes it touches (not the executor's conclusion) and tries to refute it with file:line evidence: contradictions with earlier decisions, claims elsewhere it would make false, misattributed sources, open items without an owner. Fixes that only align the text with existing notes are the executor's; a fix that reverses a choice the user made goes back to the user as a question.

## Agents → what for

| Agent | Role in S1/S2 |
|-------|--------------|
| `architect` | Advisor (S2) — design/trade-offs, stack-agnostic (delegates specifics to `csharp-expert` / the language skill) |
| `csharp-expert` | Advisor/executor persona for .NET |
| `critical-thinking` | Adversarial verify lens (S1) |
