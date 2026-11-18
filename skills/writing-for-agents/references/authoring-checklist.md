# Skill authoring — mechanics, traps, checklists

The companion to `SKILL.md`: that file is how to *write* for an agent, this one is what breaks when you
*ship* it. Read it when creating, debugging, or auditing a skill.

## Progressive disclosure, with the actual budgets

Three loading stages, and the reason bundled content has no practical size limit — files cost nothing
until read:

| Level | What loads | Cost |
|---|---|---|
| **Discovery** | `name` + `description` only, injected at startup | ~100 tokens **per installed skill, every session** |
| **Activation** | the full `SKILL.md` body, on match | target under ~5k tokens |
| **Execution** | `references/*.md` read on demand, `scripts/*` run without being read into context | unbounded |

The description is the only thing paying rent every turn. That is why it earns harder pruning than
anything in the body.

## Frontmatter traps

- `name` is lowercase and hyphenated, and **must exactly match the folder name**.
- **Invalid YAML fails silently** — the skill simply never appears. Suspect this first when a new skill
  is invisible.
- **Never put `: ` (colon-space) inside an unquoted `description`.** Strict YAML parsers reject it as a
  nested mapping; lenient ones accept it, so it works locally and breaks elsewhere. Single-quote the
  whole value and double any inner apostrophes: `description: 'Differentiator: finds the gap.'`
- Avoid `<` and `>` in frontmatter — they can inject into the system prompt.
- `disable-model-invocation: true` is a **client extension**, not part of the Agent Skills spec.
  Claude Code and VS Code/Copilot honour it. Codex uses a separate `agents/openai.yaml` with
  `policy: {allow_implicit_invocation: false}`. A manual-only skill meant to travel needs both.

## Description as routing contract

It is the only thing the agent sees before deciding to load the skill. **When a skill does not fire,
the description is wrong roughly always — not the body.**

Three elements: **what** it does, **when** to use it, **differentiator** against neighbouring skills.

**Never summarise the workflow in the description.** If it reads like steps, the agent follows the
summary and skips loading the body. Describe *what* and *when*, never *how*.

## Anti-patterns

- **Re-teaching what the model knows.** No language tutorials, no "what is git". Every line must add
  something the model lacks.
- **Human-facing docs inside the skill folder** — no README, CHANGELOG, or install guide. Skills are
  for agents.
- **Bundled library source.** Install the dependency; do not paste it in.
- **Mega-skills.** Design + plan + implement + test + deploy in one skill is a framework, not a skill.
- **Time-sensitive claims.** "As of Q4 2024…" rots. Fetch it or omit it.
- **Absolute paths.** Relative only, forward slashes regardless of OS.
- **Style-only skills.** A skill that just changes tone belongs in user preferences.
- **Happy-path-only.** For every step that can fail, say what failure looks like and what to do.

## Debugging

| Symptom | Cause |
|---|---|
| Skill never fires | Description. Add the phrases the user actually says. |
| Fires but does the wrong thing | Body. Add explicit steps, examples, a validation loop. |
| Edits seem to do nothing | Rare — `SKILL.md` text is hot-reloaded within the session. Restart only when the whole `skills/` directory did not exist at startup, or when a skill folder also ships `hooks/`, `agents/`, or `.mcp.json` (those need `/reload-plugins`). |
| Works for you, not in CI or for a colleague | Strict YAML parser, or a client-specific frontmatter field. |

Fastest routing debug: ask the agent afterwards, *"which skill did you use?"*

Test against the **weakest** model you will run it on. Strong models forgive vague skills; weak models
expose them.

## Auditing a third-party skill

A skill executes code and steers behaviour, so an untrusted one is an exfiltration vector.

- Read every file in the folder — not just `SKILL.md`.
- Audit `scripts/` for outbound network calls, file access outside the expected scope, command execution.
- Check `references/` for prompt injection.
- Check the name is not typosquatting a popular skill.
- Pin to a commit, never a moving branch.

## Ship checklist

The checkable items - name, frontmatter traps, links, size, human docs, absolute paths - are enforced
by `node ~/.claude/tools/skills/lint.mjs`; this list stays the spec, the lint follows it.

- [ ] `name` matches the folder name
- [ ] Description has what + when + differentiator, and the user's likely trigger phrases
- [ ] Description describes *what*, not *how*
- [ ] No human-facing docs, no time-sensitive claims, no absolute paths
- [ ] Failure modes documented for every step that can fail
- [ ] Validation loop stated
- [ ] Skill does one thing and composes with its neighbours
- [ ] Every subagent the skill dispatches is started with a fresh context window and a self-contained brief
- [ ] Tested for triggering *and* for execution, on a weak model

---
Condensed from David Ondrej's `effective-agent-skills` (MIT), keeping only what
[`../SKILL.md`](../SKILL.md) does not already cover.
