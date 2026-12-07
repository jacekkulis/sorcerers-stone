# Learning record format

Records live in `learning-records/`, numbered sequentially: `0001-slug.md`. Create the directory
lazily, when the first record is written.

They are the teaching equivalent of ADRs — non-obvious lessons, key insights, and stated prior
knowledge that steer future sessions. They are how the zone of proximal development is calculated.

## Template

```md
# {Short title of what was learned or established}

{1-3 sentences: what was learned (or what prior knowledge was established), and why it
matters for future sessions.}
```

That is the whole format. A record can be one paragraph. The value is recording *that* this is now
known and *why* it changes what to teach next — not in filling out sections.

Add `Status` frontmatter (`active | superseded by LR-NNNN`), **Evidence** (how the understanding was
demonstrated), or **Implications** (what this unlocks or rules out) only where they carry real weight.
Most records need none.

## When to write one

1. **Genuine understanding of something non-trivial** — evidence they can use the concept correctly,
   not merely that it was covered. This sets a new floor.
2. **Disclosed prior knowledge** — "I already know X." Record it, and the depth claimed, so future
   sessions do not re-teach it.
3. **A corrected misconception** — high value: these predict stumbling blocks in related topics.
4. **The mission shifted in response to learning** — cross-link [[MISSION.md]] and update it.

### What does not qualify

- Material merely covered. Coverage is not learning; wait for evidence.
- Anything already captured as a term in [[GLOSSARY.md]]. Do not duplicate.
- Session activity logs. These are decision-grade insights, not a journal.

## Supersession

When a later record contradicts an earlier one, mark the old one `Status: superseded by LR-NNNN`
rather than deleting it. How the understanding evolved is itself signal.
