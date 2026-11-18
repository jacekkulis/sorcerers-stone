---
name: verification-strategies
description: Verification strategies beyond the default TDD loop - framework/runtime retarget (frozen outcome manifest, zero diff), differential and golden-master tests, isolated probes for contested tool behaviour, probing the real dependency, and offloading large read-only jobs to the Claude API. Use when upgrading/retargeting, comparing against another implementation, disputing how a tool behaves, or before any large read-only job (a big review, an analysis over many files).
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
files, calls the Messages API with a key read from the OS keychain (inline substitution only, never printed),
and writes the answer to a file. Default model `sonnet`; give `max_tokens` at least
20k, because thinking uses the budget first and a small limit returns an empty answer.

Keep in the session: edits, anything that needs tools or iteration, and small jobs where shipping the context costs
more than doing them. Every finding that comes back is verified in the code before it is acted on.

Constraint: personal data, secrets and non-public partner data never go into an API prompt. Strip them
from the context first, or keep the job in the session.
