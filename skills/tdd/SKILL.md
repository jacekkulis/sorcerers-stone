---
name: tdd
description: Test-driven development reference - what a good test is, seams, anti-patterns, mocking. Use when writing tests first for a feature or a bug fix, choosing where tests go, or when a test smells coupled or tautological.
---

The workflow itself - red, green, refactor, coverage, never buying green - is `rules/testing.md` and
is always loaded. This skill is the reference that makes each cycle produce tests worth keeping;
consult it before and during the loop, not after.

Read `GLOSSARY.md` (if it exists) so test names and interface vocabulary match the project's domain
language, and respect the ADRs in the area you are touching.

## What a good test is

A test verifies behaviour through a public interface, not implementation details. The code can
change entirely; the test should not. A good test reads like a specification - "user can check out
with a valid cart" names a capability and survives refactors because it does not care about
internal structure. Examples: [tests](references/tests.md). Mocking: [mocking](references/mocking.md).

## Seams: where tests go

A **seam** is the public boundary you test at - where behaviour is observable without reaching
inside. Tests live at seams, never against internals.

Before the first test, write down the seams under test and confirm them with the user; no test at an
unconfirmed seam. Give each proposed seam a one-line note on **what it catches and what it misses**,
so the choice of seams is a visible trade-off rather than a default. When the shape of the interface
itself is in question - depth, where the seam belongs, what to expose - load `codebase-design` for
the vocabulary.

## Anti-patterns

- **Implementation-coupled** - mocks internal collaborators, tests private methods, or verifies
  through a side channel (querying the database instead of the interface). The tell: it breaks on a
  refactor while behaviour did not change.
- **Tautological** - the expected value is recomputed the way the code computes it, so the test
  passes by construction. Expected values come from an independent source: a known literal, a worked
  example, the spec.
- **Horizontal slicing** - all tests first, then all implementation. Bulk tests verify imagined
  behaviour and fix the test structure before the implementation taught you anything. Work in
  **vertical slices**: one test, one implementation, each a **tracer bullet** shaped by the last cycle.

## Rules of the loop

- **Red before green.** The failing test first, run and seen failing; then only enough code to pass.
- **One slice at a time.** One seam, one test, one minimal implementation per cycle.
- **Refactor on green only**, with the suite as the oracle - behaviour-preserving, never mixed into a
  red or green step. Larger structural change waits for review (`/code-review`, `/spec-review`).

---
Adapted from [mattpocock/skills](https://github.com/mattpocock/skills) (MIT), `4ae2317`; examples
rewritten for the .NET test stack (xUnit, Shouldly, NSubstitute).
