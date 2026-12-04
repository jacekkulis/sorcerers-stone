---
name: verification-strategies
description: Verification strategies beyond the default TDD loop - framework/runtime retarget (frozen outcome manifest, zero diff), differential and golden-master tests, isolated probes for contested tool behaviour (including Claude Code's own hooks and permission rules), probing the real dependency, and offloading large read-only jobs to the Claude API. Use when upgrading/retargeting, comparing against another implementation, disputing how a tool behaves, before building a Claude Code hook or permission rule, or before any large read-only job (a big review, an analysis over many files).
---

# Verification strategies

## Retarget and upgrade work: freeze, don't green

When the change is a framework/runtime/major-dependency retarget, the oracle is the **delta**, not the
absolute. Requiring a green suite first can be strictly worse: it shrinks the comparison set and can cost
days on failures unrelated to the upgrade.

Instead, capture a per-test outcome manifest (name + Passed/Failed, sorted) on the current target, then
require a **zero diff** after the retarget. A test that failed identically before and after is as useful a
signal as a green one; any flip in either direction is a finding.

- Read outcomes from a machine-readable report (TRX, JUnit XML), never localised console text.
- Prove the manifest is reproducible: run it twice and diff before trusting it. Suites with shared mutable
  fixtures may not be stable, and that is worth knowing up front.
- The manifest is a function of (code, environment). Record the SDK/runtime and OS, and regenerate it after
  every rebase onto a moving base branch.
- State plainly that a frozen manifest measures change, not correctness - tests that cannot fail by
  construction contribute nothing to it.

This does not soften the section above. Freezing weakens nothing: no test is deleted, skipped, or edited,
and every outcome stays on the record. The only thing that changes is what counts as a green light to
start - a known baseline rather than a clean one.

## Differential and golden-master tests

When the oracle is another implementation rather than a hand-written expectation, the code that
classifies differences is itself part of the measured system: verify the classifier before trusting a
clean result, because every bucket that means "harmless" — schema drift, known wrapper, expected
noise — is where a real finding hides.

The same holds for any check that grades an agent's behaviour from its transcript (config evals):
read the transcripts behind a green run before trusting it, and run each check against one bad and
one good transcript. A first 5/5 suite run hid two broken checks - one counted a denied command as
run, one flagged the sanctioned secret route as a probe.

When the oracle is history - a bug taken as ground truth because a later `fix:` commit repaired it -
confirm the fix itself held: read the file's later commits and the repo's recorded lessons before
grading against it. A Codex-vs-Claude review pair nearly scored against an inverted truth: the
`fix:` was itself wrong and reverted, which the repo's `CLAUDE.md` recorded.

## Settle tool-behaviour disputes with an isolated probe

When a claim about how a framework, SDK or CLI behaves is contested - by me, by a document, or by
your own recollection - build the smallest thing that can answer it and run that. A citation is
evidence about the documentation. Only a run is evidence about the tool.

The probe earns its keep by having no dependencies on the real project, because that is what lets it
start at all. Reaching for the real codebase instead usually means booting infrastructure you did not
intend to touch: a local host start-up that also opens live queue and event subscriptions turns a
verification step into a side effect.

Report the probe's versions next to its result - runtime, SDK, tool - and say which part of the
production path it did not cover. A probe answers "does the tool do this"; it does not answer "does
this work end to end in our environment".

### Probing Claude Code itself

A hook or permission rule is built on a contract with Claude Code: the payload a hook receives, the
output it may return, which tool calls a rule actually stops, what lands in the transcript. The docs
leave parts of that contract unsaid, so probe it before building on it:

- A scratch directory with its own `.claude/settings.json` holding only the hook or rule under test,
  and a synthetic value in place of real data.
- One headless run, `claude -p --permission-mode dontAsk` with `--allowedTools` naming exactly the
  calls the probe needs (`--allowedTools` alone adds permissions; under `defaultMode: auto` an
  unlisted call still runs). One question per run: a prompt that asks for several steps lets the model skip one on its own judgement.
- The verdict comes from disk, never from the model's answer: the hook's own log of its payload, and a
  grep of that run's transcript under the profile's `projects/` directory. The model's report says
  what it chose to tell you.
- When the question is what the model has in context (does a CLAUDE.md or rules file load), run with
  `--tools ""` and ask it to quote a sentinel. With tools on it may read the file itself; an
  instruction like "start every answer with X" measures obedience, not loading.
- A rule is only stopped once it has been probed against the tool calls that bypass it, not just the
  one it names: a `Read` rule says nothing about `cat` until `cat` has been run against it.

Write the probe's outcome into the comment of the hook it justified, with the date, because that is
what the next reader would otherwise have to probe again.

## Probe the real dependency, and keep the probe

The isolated probe above answers "does the tool do this". A different question - "does our code work
against the real dependency" - needs the opposite: the project's own client, its own key layout and
its own configuration, pointed at a real instance or an emulator.

Keep that probe as a test in the existing suite, skipped unless a connection string is present in the
environment. It costs the pipeline nothing, it runs on demand with one variable set, and it states the
setup it needs in its own skip reason. A throwaway console app answers the question once; a skipped
test answers it again after every change.

What it buys is the class of fact a double cannot hold: a double asserts your assumption about the
dependency's API back at you, so a wrong assumption leaves every test green while production
miscounts, mis-stores, or refuses to start at all.

## Offloading to the Claude API

A large read-only job (a review of a big diff, an analysis over many files) goes to the Claude API by default,
not to the session: the API budget is separate and otherwise goes unused. A short scratchpad script builds the prompt from `git diff` and the
files, calls the Messages API with a key injected by `tools/secrets/with-secret.mjs` (inline substitution only, never printed),
and writes the answer to a file. Default model `sonnet`; give `max_tokens` at least
20k, because thinking uses the budget first and a small limit returns an empty answer.

Keep in the session: edits, anything that needs tools or iteration, and small jobs where shipping the context costs
more than doing them. Every finding that comes back is verified in the code before it is acted on.

Constraint: personal data, secrets and non-public partner data never go into an API prompt. Strip them
from the context first, or keep the job in the session.
