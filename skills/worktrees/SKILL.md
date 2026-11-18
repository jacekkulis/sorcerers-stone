---
name: worktrees
description: Bootstrap and run a git worktree for one task - copying local config and secrets, restoring dependencies, local services, ports, generated output. Use when creating, entering, or working in a git worktree.
---

A fresh worktree contains **only tracked files**, so everything gitignored is missing and an agent
dropped into it fails in confusing ways. Bootstrap before starting work:

- **Secrets and local config** — copy `.env`, `appsettings.Development.json`, and equivalents from the
  primary checkout. Copy, never symlink: an agent editing a symlinked file corrupts the original.
- **Dependencies** — run the real restore/install. Never share a dependency directory between
  worktrees; it breaks builds in both.
- **Local services** — a shared container needs a pinned project identity, or every worktree spawns a
  duplicate fighting for the same port. Per-worktree state (a local database file) gets copied or
  re-seeded.
- **Ports** — dev servers, test servers and debuggers bind fixed ports. Either run one worktree at a
  time, or make the port configurable per worktree.
- **Generated output** — rebuild it; codegen and build artifacts are gitignored and will not be there.

Create the branch with `git worktree add --no-track -b <branch> <path> origin/<base>`. Without
`--no-track` a branch started from a remote-tracking ref gets that ref as its upstream, and a
plain push from the worktree lands on the base branch, bypassing the PR.

Commit inside the worktree early: deleting the folder discards uncommitted work, while commits
survive in the shared repo. A worktree left for days rots — rebase it onto main or restart it.
