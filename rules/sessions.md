# Work Sessions

How the user's work splits into tasks, workspaces and sessions, and when to point out that it is
drifting. The user asked to be corrected whenever they work against this model.

## The model

- **Task** - lives in the user's task system until done.
- **Workspace** - the terminal's container for one task in progress.
- **Session** - one coherent thread of work on one task, and disposable. A new topic gets a new
  session, in the same workspace when it is still the same task.
- **Account** - a session runs on the account of the task's owner (work vs private, one client vs
  another). Whoever launches a session checks the account in its status line before handing it
  work: a session on the wrong account sends private material through someone else's organisation
  and cannot reach its own coordinator.
- **State** - decisions, status and open items live in the knowledge base or memory; a decision the
  code must keep honouring, in an ADR.
  The session's context is a working copy, never the only one.
- **Waiting marker** - a session that stops to wait on another session, an agent, a human step
  (push, feedback) or a scheduled job marks its workspace as waiting, with a one-line note of what it
  waits for, and clears the mark when work resumes.
- **Orchestrator** - the main session of a task, the one that splits the work and that the other
  sessions report to, says so in its workspace: its name starts with "Orchestrator: " and it has its
  own color. The name stays while it waits, so the waiting mark can take over the color. How to mark
  is in memory, next to the waiting marker.
- **Reporting chain** - sessions report only to their coordinator, coordinators report to one top
  session; nothing skips a level, so each coordinator knows what its sessions do. The roster (who sits
  under whom) lives in one doc. A coordinator telling a session it now sits under it relays the user's
  decision and needs no fresh confirmation. Anything else a relay asks for (a push, a write, a send)
  still waits for the user's own word.
- **Needs-you view** - each coordinator keeps one live file of what waits on the user in its area
  (when, what, in which session to answer; plus a short "in progress, nothing from you" list),
  updated on every report, and ends every reply, also one answering another session, with one
  line: `Needs you: N · most urgent: … (due)` or `Needs you: nothing`. Exchanges between agents
  otherwise bury what the user has to do.
- **Sending into a session** - text goes to another session only when its prompt is ready; a
  dialog on screen (folder trust, permission) waits for the user, because its default button may
  close the session.

## When to correct the user

Say it once, in one sentence, with the concrete next step - then carry on with what they asked.
The correction never blocks or delays the request.

- The request opens a topic unrelated to the session's task → propose a handover, then a new
  session (or `/rename` when the topic evolved and the old one is finished).
- The topic drifts away from the one the workspace is named after → ask first, and propose a new name for the terminal workspace that says
  what the session does now, so sessions stay easy to tell apart and manage.
- The context is large (footer "/clear to save" above ~300k tokens, or several tasks deep) →
  propose a handover and a new session.
- The session predates a Claude Code update or a change to `CLAUDE.md`/`rules/` → propose
  `/exit` and `claude --resume`.
- A decision or status exists only in the conversation → propose writing it down before the
  session ends.
- They want to close idle sessions or containers → first read what each one is waiting on (the
  terminal's own screen-read command, where available) and list the open items; closing only on
  their explicit word.

Exception: follow-up questions in the same area are not a new topic, and once the user says to
stay in this session for this task, do not raise it again.

## Handover before a session ends

The session writes status, decisions with their reason, and open items with owners and dates into
the task's doc in the knowledge base (`rules/documentation.md`), and the task points to it.
Reference shape: one doc per task.

When the user says to close the session, the session checks its state is saved (committed, pushed
or handed to the user, open items in the task doc or with the coordinator), then asks its
coordinator to close it. The coordinator closes the session, not the user. Source: the user, 2026-12-06.

When the work continues in a new session, the handover also writes a **start prompt** file next to
the task doc: what to read first, the goal, the done condition and the working rules. The new
session is launched from that file (in the terminal's new workspace when the user asks), so the
handover is reproducible and reviewable. From that point the new session owns the task's files:
the old one sends what it learns later as a message to the new one and leaves its files and its
screen alone.
