# Coding Style

Language-agnostic. Formatting, naming and idiom are per-language and live in the language
reference for the stack in use (C#/.NET → `dotnet-reference` skill). When no language reference
exists, follow the style already present in the repo and its formatter/linter config.

## Module Design

Prefer **deep modules**: narrow interface, substantial implementation. A module earns its keep by
how much it hides, not by how little it contains.

- High cohesion, low coupling.
- Splitting is justified by a boundary (a distinct responsibility, a hidden decision, a reuse site),
  never by line count. A split that adds interface without hiding anything makes things worse.
- Extract when a helper has its own reason to exist - not to satisfy a size target.
- Organize by feature/domain, not by type.

Size is a **symptom, not a target**: past ~800 lines a file is almost certainly carrying more than
one responsibility - look for the boundary. If you cannot name one, leave it long.

## Language

Everything that ships in the repository is written in English: code comments, doc comments, commit
messages, identifiers, log and exception messages, and the project's own documentation. This holds
regardless of the language we are speaking in the conversation - talking in Polish and committing
English comments is the normal case, not a contradiction.

The exception is text quoted from elsewhere: localised tool output pasted into a report, a message
from an upstream system, or a domain term that has no English equivalent and is the name the business
actually uses. Quote those verbatim rather than translating them.

Localised tool output is worth one further note when reporting: a build or test summary in another
language still has to be read accurately, so quote the counts rather than the wording.

## Bulk edits

Regex edits across many files on macOS go through `perl -pi -e`, not `sed`: BSD sed has no
alternation and fails silently. After any bulk link rewrite, verify by resolving every link, not by
counting changed files.

## Code Quality Checklist

Before marking work complete:
- [ ] Interface is narrow relative to what it hides; no leaked internals
- [ ] Code is readable and well-named
- [ ] Each function does one thing; long functions have a reason, not just a length
- [ ] No deep nesting (>4 levels) - prefer guard clauses
- [ ] Proper error handling; no swallowed exceptions
- [ ] No hardcoded values
- [ ] Formatting matches the project's formatter, not your preference
