---
name: learn
description: Note a lesson mid-session so the next /retro turns it into a proposal, without changing the harness now.
disable-model-invocation: true
---

Capture the lesson the user just pointed at - or, with no argument, the correction or workaround from
the last few turns - for the next `/retro`. Nothing in the harness changes now.

1. **State the lesson for the class of work**, not the episode: what to do, in which situation, and
   why - one or two sentences. Leave out personal data and client specifics;
   a lesson that needs them is a project fact for memory, not a harness lesson.
2. **Record it** through a quoted heredoc, so backticks and `$` in the lesson stay literal:
   ```sh
   node ~/.claude/tools/history/note.mjs "$(cat <<'EOF'
   <lesson>
   EOF
   )"
   ```
   The closing `EOF` starts its line. Done when it prints
   `noted for the next /retro:` with your text.
3. **Confirm in one line** what was noted, and carry on with the task.
