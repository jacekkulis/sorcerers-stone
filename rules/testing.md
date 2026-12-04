# Testing Requirements

## Minimum Test Coverage: 80%

Language-agnostic. Test framework, runner and coverage tooling are per-project - the project's
CLAUDE.md must name the exact commands (see `CLAUDE.md §4`).

Test Types (ALL required):
1. **Unit Tests** - Individual functions, utilities, components
2. **Integration Tests** - API endpoints, database operations
3. **E2E Tests** - Critical user flows, via whatever runner the project already uses

## Test-Driven Development

MANDATORY workflow:
1. Write test first (RED)
2. Run test - it should FAIL
3. Write minimal implementation (GREEN)
4. Run test - it should PASS
5. Refactor (IMPROVE)
6. Verify coverage (80%+)

Steps 2 and 4 mean *executing* the suite. Reasoning about whether a test would fail is not a RED
step - without a real run there is no loop.

Tests are written at **pre-agreed seams** - the public boundary where behaviour is observable without
reaching inside. Agree them before writing the first test; no test at an unconfirmed seam. You cannot
test everything, and agreeing the seams up front is what puts the effort on critical paths instead of
spreading it evenly over every edge case. Vocabulary for seams and interfaces: the `codebase-design`
skill.

## Never buy green

The suite is only an oracle while it can disagree with the code. Two ways that is lost:

- **Weakening the test to reach the goal.** Do not delete, skip, disable, weaken, or narrow a test to
  make a task pass. A failing test is the loop working. If a test is genuinely wrong, say so and fix
  it as its own change with the reason stated - never silently as part of making something green.
  The same holds for every other gate a change is judged by (CI step, lint rule, hook, guard
  pattern, threshold): editing one goes in its own change, never in the change it judges. A flaky
  test is diagnosed to its root cause; a sleep, a retry or a skip is the same weakening. Root cause
  not found → report it and leave the call (quarantine or delete) to me.
- **The tautological test.** The assertion recomputes the expected value the same way the code does -
  `Assert.Equal(a + b, Add(a, b))`, a snapshot derived by hand through the same logic, a constant
  asserted against itself. It passes by construction and can never catch a bug. Expected values come
  from an independent source: a known-good literal, a worked example, the spec.

## A green check must run what production runs

A check that reproduces your *intent* rather than the real invocation fails in the same direction as
the mistake, so it confirms instead of catching. Before trusting a pass, name the difference between
where it ran and where the code will run:

- **Environment**: timezone, locale, filesystem case sensitivity, OS. A setting your machine shares
  with nothing else in the pipeline hides every bug that setting masks.
- **Invocation**: run the exact command the CI job builds, including arguments a task or wrapper
  injects on your behalf — not the command you meant to write.
- **Ambient state**: caches, globally installed packages, credentials in a user profile, sources
  configured outside the repo. Clean-room it, or the check proves only that your machine already
  had the answer.
- **Data source**: a mirror or proxy may not serve the metadata a check depends on, and answers
  "nothing found" where it should answer "cannot tell".

When a check cannot run where it matters, say what remains unverified rather than reporting the
weaker check as if it were the stronger one.

## A blocked dependency gets a local stand-in

When an external dependency the user must supply (API key, account, partner data) blocks a
walkthrough, build a local stand-in behind an explicit switch (an env var, never "missing key =
stand-in"), returning the real dependency's shape, so the whole flow can be walked now. Report
what the stand-in cannot prove (model quality, cost) as unverified.

## A new gate starts in observe mode

A gate that blocks (hook, guard pattern, CI check, commit rule) first logs what it would have
blocked. Review that log for false positives, then switch to enforce with the false-alarm count
known. An enforcing gate keeps an exit: a blocked step proceeds with a stated reason, so a wrong
gate stalls nobody.

## Upgrades, differential tests, probes, API offload

Load the `verification-strategies` skill when retargeting a framework/runtime, comparing against another
implementation, settling a contested claim about tool behaviour, probing a real dependency, or before any
large read-only job, which goes to the Claude API by default.

## A fix that works is not a diagnosis

When a change makes a failure go away, you have evidence that the change is *sufficient* - not that
you know why. Those are different claims, and only the second one is safe to write into a comment,
a commit message, or a report.

Before stating a cause, reproduce it in isolation: strip the fix down to the single smallest element
that still triggers the failure. If you cannot make it fail on demand, you have a workaround, and it
goes on the record as one.

This matters most where the two look identical from the outside - reordering registrations, adding a
flag, moving a call. A workaround written up as a root cause survives review, then breaks silently
later and points the next person at the wrong suspect.

## Troubleshooting Test Failures

1. Use the **tdd** skill
2. Check test isolation
3. Verify mocks are correct
4. Fix implementation, not tests (unless tests are wrong)
5. Still red after three fix rounds: stop and report what was tried and the current failure; a
   fourth round is mine to call

