---
name: csharp-conventions
description: C# formatting, layout and language-feature conventions, plus .NET-specific workflow constraints (build/test allowed, EF migrations not). Extracted from the global rules so the generic ruleset stays language-agnostic.
---

# C# Conventions & .NET Workflow Constraints

Language-specific counterpart to the language-agnostic rules in `~/.claude/rules/`. Naming,
immutability, async, error handling and code smells live in `coding-standards.md`; this file covers
formatting/layout and the .NET-specific workflow limits.

## Formatting & Layout

- Four spaces of indentation, no tabs.
- Open braces (`{`) go on a new line (Allman).
- `_camelCase` for private fields.
- Always specify member visibility explicitly, even when it is the default:
  `private string _foo;` not `string _foo;`.
- Avoid `this.` unless genuinely required (name collision in a constructor, fluent extension).
- Method parameters on a single line. Wrap only when the line becomes unreadable, and then one
  parameter per line - never a partial wrap.

## Language Features

Use whatever the target language version offers - expression-bodied members, pattern matching,
tuples, `throw` expressions, collection expressions - as long as it stays readable. Density is not
the goal. This is too much in one expression:

```csharp
// BAD: three concerns fused into one line
public (int, string) GetData(string filter)
    => (Data.Status, Data.GetWithFilter(filter ?? throw new ArgumentNullException(nameof(filter))));
```

```csharp
// GOOD: guard separated, named results
public (int Status, string Payload) GetData(string filter)
{
    ArgumentNullException.ThrowIfNull(filter);

    return (Data.Status, Data.GetWithFilter(filter));
}
```

## Secrets & Configuration

Never hardcode secrets. In .NET the canonical source is configuration, resolved per environment
(`appsettings.json` + `appsettings.{Environment}.json` + user secrets / environment variables /
Key Vault):

```json
{
  "ConnectionStrings": {
    "DefaultConnection": "Server=.;Database=MyApp;Trusted_Connection=True;"
  },
  "AppSettings": {
    "ApiKey": "set-via-user-secrets-or-key-vault"
  }
}
```

```csharp
var builder = WebApplication.CreateBuilder(args);

var connectionString = builder.Configuration.GetConnectionString("DefaultConnection");
var apiKey = builder.Configuration["AppSettings:ApiKey"];
```

Real values belong in user secrets locally and Key Vault / environment variables in deployed
environments - never in a committed `appsettings.json`.

**Reading settings straight from `Environment.GetEnvironmentVariable` in a constructor turns a
missing setting into a `null` that travels.** It fails on the data path, one request at a time,
instead of refusing to start; `IOptions<T>` with validation fails once, at start-up, where it is
obvious. When you meet the environment-variable style in existing code, treat every read as
nullable and guard at the point of use rather than assuming deployment got it right.

Two values, not one, need handling: absent **and** blank. `Environment.SetEnvironmentVariable(name, "")`
preserves the empty string rather than deleting the variable, so a blank app setting arrives as `""` -
and `"anything".StartsWith("")` is `true`. A prefix or filter read this way therefore matches
everything when the setting is blank, which is silent and total where the `null` case is at least
loud. Verify which of the two you have before choosing a fallback: `?? string.Empty` looks like the
safe default and is the dangerous one.

## Workflow Constraints (.NET)

- **Build and test: run them.** `dotnet build`, `dotnet test`, coverage collection - these are the
  verification loop from `CLAUDE.md §4`, not optional extras. A claim of "compiles" or "tests pass"
  without a run is a false claim.
- **Pass `--configuration` on every step, because the defaults disagree.** Since .NET 8,
  `dotnet publish` and `dotnet pack` default to **Release** while `dotnet build` and `dotnet test`
  still default to **Debug**. A pipeline that omits the flag therefore tests Debug binaries and ships
  a separately compiled Release artifact no test ever ran against - the exact gap in
  `rules/testing.md` under "A green check must run what production runs". Verify by wiping `obj`/`bin`
  and checking which configuration directory the run creates; a leftover directory from an earlier
  command makes the check read wrong.
- **An undefined `$(var)` in Azure Pipelines macro syntax stays a literal**, it does not become empty.
  An artifact path built from an undefined `$(buildConfiguration)` produces a directory named
  `$(buildConfiguration)`, and it "works" only because the deploy step references the same undefined
  variable.
- **EF Core migrations: do not generate them.** No `dotnet ef migrations add`, no hand-written
  migration files. Describe the required model change and let the user run the tooling.
- **Do not touch the database schema** through any other route either (raw DDL, `EnsureCreated`)
  as a substitute for a migration.
- **No workarounds for stale data.** If a failure traces to old data, say so - the user deletes it.
- **Lock files: regenerate against the feeds CI restores from, with a cold cache.** `--force` does
  *not* re-resolve - it keeps the existing pins; `--force-evaluate` does. And a warm global package
  folder lets NuGet satisfy a version straight from disk that the feed cannot serve, producing a
  lock file that works only on your machine and fails the pipeline with NU1102.
  ```sh
  dotnet restore <lib>.csproj --force-evaluate --no-cache --packages <empty dir>
  dotnet restore <solution>.sln --locked-mode --no-cache --packages <another empty dir>  # must pass
  ```
- **Vulnerability and deprecation scans: state the source explicitly.** Private feeds and mirrors
  commonly serve no advisory or deprecation metadata, so a scan against them prints nothing and
  reads as clean. That is "cannot tell", not "nothing found".
  ```sh
  dotnet list <solution>.sln package --vulnerable --include-transitive --source https://api.nuget.org/v3/index.json
  dotnet list <solution>.sln package --deprecated --source https://api.nuget.org/v3/index.json
  ```
