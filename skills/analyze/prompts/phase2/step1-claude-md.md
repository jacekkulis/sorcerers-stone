# Phase 2 Step 1: Create Project CLAUDE.md

Create project-specific Claude Code configuration.

## Prerequisites

Review all Phase 1 analysis outputs:
- `doc/onboarding.md`
- `doc/modules-overview.md`
- `doc/key-files.md`
- `doc/data-flow.md`
- `doc/codebase-overview.md`

## Output Location

Create `.claude/CLAUDE.md` in the project root.

## Template

```markdown
# CLAUDE.md - [Project Name]

## Overview

[2-3 sentence description from onboarding analysis]

## Tech Stack

- **Runtime:** [From codebase-overview]
- **Framework:** [From codebase-overview]
- **Database:** [From codebase-overview]
- **ORM:** [From codebase-overview]
- **Testing:** [From codebase-overview]
- **Key Libraries:** [From codebase-overview]

## Project Structure

```
[Actual structure from analysis]
[ProjectName]/
├── [Folder]/         - [Purpose from modules-overview]
├── [Folder]/         - [Purpose]
└── [File]            - [Purpose]
```

## Commands

```bash
# Build
[Actual command from analysis]

# Test
[Actual command from analysis]

# Run
[Actual command from analysis]
```

## Architecture

**Pattern:** [From codebase-overview]

### Main Flow

```
[Simplified data flow from data-flow.md]
[Input] --> [Processing] --> [Output]
```

## Key Services/Components

### [ServiceName]

[From modules-overview]. Key methods: `Method1()`, `Method2()`

[Repeat for 3-5 most important components]

## Configuration

Key settings in `appsettings.json` (or equivalent):

```json
{
  "[Section]": {
    "[Key]": "[description of what it configures]"
  }
}
```

Environment variables:
- `[VAR_NAME]` - [Purpose]

## Code Conventions

### Patterns We Use

[Extract from codebase analysis]
- [Pattern 1 with brief explanation]
- [Pattern 2 with brief explanation]

### Patterns We DON'T Use (Never Suggest)

[Based on what's NOT in the codebase]
- [Anti-pattern 1 - why we avoid it]
- [Anti-pattern 2 - why we avoid it]

### Naming Conventions

- Classes: [Observed convention]
- Methods: [Observed convention]
- Files: [Observed convention]

### Error Handling

- `[ExceptionType]` - [When to use, from code analysis]

## Testing

- **Unit tests:** `[actual path]`
- **Integration tests:** `[actual path]`
- **E2E tests:** `[actual path if exists]`
- **Naming pattern:** [Observed pattern like `Method_Should_When`]
- **Minimum coverage:** [If CI enforces, otherwise "Not enforced"]

## Key Domain Terms

[From business domain analysis]
- **[Term]** - [Maps to Entity/Concept]
- **[Term]** - [Maps to Entity/Concept]

## Known Considerations

[From complexity analysis in onboarding]
1. [Technical debt or quirk]
2. [Area requiring caution]
3. [Known limitation]

## Before Completing Any Task

1. Run tests: `[actual test command]`
2. Check build: `[actual build command]`
3. [Any project-specific checks]

## Available Commands

[If project has custom commands/skills]
- `/[command]` - [Description]

## Git Workflow

[From repository analysis]
- Branch naming: [Observed pattern]
- Commit style: [Observed pattern]
- PR process: [If documented]
```

## Customization

- Remove sections not applicable to the project
- Add project-specific sections if needed
- Ensure all paths and commands are verified
- Reference analysis documents where helpful
