# Claude Code harness

The personal harness in `~/.claude`: instructions, rules, skills, hooks and tools, and the loop that
improves them from past sessions. Terms agreed in conversation are written in English; the Polish
word used in conversation follows in brackets.

## Language

### Retrospective loop

**Failure case** (porażka):
One event in a transcript where the session went wrong - a correction, a repeated instruction, an
interrupt, a denied or blocked tool call - stored with its session id as evidence.
_Avoid_: error, incident, mistake

**Lesson** (lekcja):
A rule stated for a class of work, derived from one or more failure cases; never a retelling of one
episode.
_Avoid_: learning, insight, takeaway

**Proposal** (propozycja):
A diff to the harness or to a memory note that the retrospective puts in its queue; it changes
nothing until landed.
_Avoid_: suggestion, recommendation

**Landing** (wdrożenie):
The user's acceptance of a proposal, after which the diff is applied and committed by the user. A
memory note lies outside git: landing applies the diff and runs its check, with no commit.
_Avoid_: promotion, merge, apply

**Check**:
A deterministic guard that keeps a lesson true - a hook, test or lint whose exit code decides.
Preferred over a prose rule whenever the lesson can be checked.
_Avoid_: validation, guardrail

### Knowledge

**Knowledge base** (baza wiedzy):
Where the user keeps work knowledge outside code repos - a notes vault, a wiki workspace, an issue
tracker. Holds research notes, task docs, handovers, start prompts and finished working state. Its
location is named in the user's `CLAUDE.md`.
_Avoid_: knowledge repo, docs folder, wiki (as the place)

**Working state** (stan roboczy):
Files in `.scratch/` while the work is in flight - spec, tickets, map, questionnaire, RFC. Never in
git; when the work is done, moved to the knowledge base or deleted.
_Avoid_: draft, scratch doc

**Research note** (notatka z researchu):
A dated, cited record of what was true on the day it was written. Lives in the knowledge base.
_Avoid_: research doc, findings file

**ADR**:
A decision the code must keep honouring; the one record of the work that stays in the repo, under
`docs/adr/`.
_Avoid_: decision log, design doc

### History log

**Typed prompt**:
A message the user typed, as opposed to tool results, task notifications, peer messages and
injected context.
_Avoid_: user message, input

**Turn**:
Everything from one typed prompt until the next, or until the transcript records the turn's end.

**Final answer**:
The text the agent wrote after its last tool use in a turn - no narration, thinking or tool output.
_Avoid_: response, reply

**Session index**:
One row per session in `~/claude-history/index.jsonl`, read before opening any session's log.

**Event**:
A non-prompt record in the log - interrupt, denied, stop-block or skill-use - that
`cases.mjs` turns into failure cases (all but skill-use).

**Noted lesson**:
A lesson the user captured mid-session with `/learn`; it waits in the retro inbox as a failure case
of type `noted`.

### Skill lifecycle

**Probation**:
The period after a skill is added, measured in sessions, during which zero use is no evidence.
_Avoid_: trial, grace period

**Archive candidate**:
A skill past probation with no recorded use - a question for the user, since uses the history log did not
record are not counted.

**Archive**:
Moving a skill to `skills/.archive/`, where Claude Code no longer loads it; never a delete.
_Avoid_: remove, retire, prune

### Memory review

**Memory note** (notatka):
One file in a project's auto-memory dir (`~/.claude/projects/<sanitized cwd>/memory/`) holding one
fact, listed in that dir's `MEMORY.md`.
_Avoid_: memory entry, memory file

**Memory review** (przegląd pamięci):
`/retro memory` - judging each memory note against the turns of the history log written after it.
Unrelated to Claude Code's own background consolidation (auto-dream), which writes without approval.
_Avoid_: dream, consolidation

**Evidence** (wzmianka):
A typed prompt or final answer from any project, newer than the note and its last check, that shares
at least two of the note's keywords. A candidate for judgement, never proof.

**Verdict** (werdykt):
The agent's judgement on one memory note with evidence: `confirm`, `fix` or `delete`. Only `fix`
and `delete` become proposals; a note without evidence gets none.
