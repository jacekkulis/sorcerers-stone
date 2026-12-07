---
name: dotnet-reference
description: .NET / ASP.NET Core / EF Core reference — C# formatting and language-feature conventions, .NET workflow constraints (build/test yes, EF migrations no), coding standards (naming, immutability, async, error handling) and backend patterns (repository, service layer, middleware, caching, EF query optimization, auth, rate limiting, background jobs). Load whenever working on C#/.NET code.
---

# .NET Reference

On-demand reference for .NET conventions and backend patterns. Three documents:

- **`references/csharp-conventions.md`** — formatting and layout (4 spaces, Allman, `_camelCase`, explicit visibility, parameters on one line), use of language features, secrets via `IConfiguration`, and **.NET workflow constraints**: we run build and tests, we do not generate EF migrations.
- **`references/coding-standards.md`** — C# conventions: naming, immutability (records/with), async/await, error handling, type safety, controller structure, validation (FluentValidation), response format, file organization, code smells, tests (AAA).
- **`references/backend-patterns.md`** — ASP.NET Core / EF Core patterns: RESTful API, repository, service layer, middleware, EF query optimization + N+1, transactions, distributed cache, global exception handler, Polly, JWT auth, rate limiting, background jobs (IHostedService), logging, reading Application Insights from the CLI.

Division of responsibility: `~/.claude/CLAUDE.md` + `rules/` = language- and OS-independent rules; **this skill = everything specific to C#/.NET**; project `CLAUDE.md` = project specifics (build/test commands, stack, domain glossary). When a generic rule and this reference disagree about C#, this reference wins.

## External guidelines (optional)

Consult when a project has no convention of its own for the question; the project's conventions and
this reference win over them.

- REST API design: [Azure REST API Guidelines](https://github.com/microsoft/api-guidelines/blob/vNext/azure/Guidelines.md)
  and [Considerations for Service Design](https://github.com/microsoft/api-guidelines/blob/vNext/azure/ConsiderationsForServiceDesign.md).
  The old `Guidelines.md` at the repo root is deprecated.
- Engineering practice: [ASP.NET Core engineering guidelines](https://github.com/dotnet/aspnetcore/wiki/Engineering-guidelines)
  (written for contributors to that repo; take the practices, not its process).

---

`references/backend-patterns.md` and `references/coding-standards.md` port the `backend-patterns` and
`coding-standards` skills of [affaan-m/everything-claude-code](https://github.com/affaan-m/everything-claude-code)
(MIT) to C#, ASP.NET Core and EF Core; the example domain (markets) is theirs.
