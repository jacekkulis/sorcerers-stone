# Git Workflow

## Sync with the remote

Several people commit to the same branches, so divergence is caught at
`git fetch`, where it costs a look, not at push, where it costs a merge.

- Fetch and compare the branch with its upstream (`git rev-list --left-right --count HEAD...@{u}`):
  at session start, before planning a change, and before handing over for commit.
- Report incoming commits and name those that touch files of the current or planned change.
- Integrating them (pull/rebase) rewrites the working tree: propose it, it runs on the user's word.
- No upstream or no network: say so in one line and continue.

## Commit Message Format

```
<type>: <description>

<optional body>
```

Types: feat, fix, refactor, docs, test, chore, perf, ci

No attribution in commits or PRs: no Co-Authored-By trailer, no "Generated with" line, no mention of
Claude Code or any model. `~/.claude/settings.json` sets `attribution` to empty strings so the harness
adds none either.

## Worktrees

One task = one worktree = one agent session. The primary checkout stays on the main branch and is the
integration point, not a scratchpad. Nothing auto-merges: the diff is reviewed, then merged, then the
worktree is removed. Before creating or working in one, load the `worktrees` skill - a fresh worktree
lacks every gitignored file and needs bootstrapping.

Say when you create a worktree, and name its folder (not only the branch) in every report of work
done there. The user looks in the primary checkout by default.

## Feature Implementation Workflow

1. **Plan First**
   - Use plan mode or the **Plan** agent to create the implementation plan
   - Identify dependencies and risks
   - Break down into phases

2. **TDD Approach**
   - Use the **tdd** skill
   - Write tests first (RED)
   - Implement to pass tests (GREEN)
   - Refactor (IMPROVE)
   - Verify 80%+ coverage

3. **Code Review**
   - Run `/code-review` on the working diff immediately after writing code
   - Address CRITICAL and HIGH issues
   - Fix MEDIUM issues when possible

4. **Docs**
   - Run the staleness check over the project's docs map (`rules/documentation.md`)
   - Fix the claims this change falsified — nothing more
   - `docs:` commit type, or fold into the feature commit when the doc change is part of it

5. **Persist what worked**
   - If this session produced a workflow or correction worth keeping, offer to make it permanent (`CLAUDE.md §6`)

6. **Hand over for commit**
   - I review and commit myself - run commit only when I explicitly ask for it, never push
   - Propose a detailed conventional-commit message for me to use (or to commit with, when I ask)
