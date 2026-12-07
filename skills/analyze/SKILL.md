---
name: analyze
description: Analyze existing project - onboarding, architecture, modules, and documentation generation
---

# Project Analyzer

Comprehensive project analysis tool for onboarding and documentation.

`/analyze` is for onboarding an unfamiliar project: it generates the initial `doc/` set, `README.md`,
and project `CLAUDE.md` from scratch. **Never re-run it to update docs** - it regenerates and will
overwrite work done by hand. Maintenance is the staleness check plus targeted edits
(`rules/documentation.md`).

## Usage

```
/analyze [phase] [step]
```

**Examples:**
- `/analyze` - Start full analysis from Phase 1 Step 1
- `/analyze 1` - Run Phase 1 (Analysis)
- `/analyze 1 3` - Run Phase 1 Step 3 (Key Files Analysis)
- `/analyze 2` - Run Phase 2 (Create Documentation)
- `/analyze resume` - Resume from last completed step

## Phases Overview

### Phase 1: Analysis
1. Initial project analysis (git history, top modules/files/contributors)
2. Core modules deep dive
3. Key files analysis
4. Data flow diagram (Mermaid)
5. Onboarding documentation synthesis
6. Codebase overview

### Phase 2: Create Documentation
1. Create `CLAUDE.md` (project-specific config)
2. Create/update `README.md`
3. Create/update `CHANGELOG.md`

## Instructions

When invoked, launch a `general-purpose` agent using the Agent tool:

```
Agent tool with:
- subagent_type: general-purpose
- prompt: "Run project analysis [phase/step details]. Load prompts from ~/.claude/skills/analyze/prompts/ as needed for each step."
```

The agent will:
1. Check for existing `doc/analysis-state.json` to resume if needed
2. Run git scripts to gather statistics
3. Execute each step, loading the corresponding prompt file
4. Save progress after each step
5. Generate documentation in `doc/` directory

## Output Files

Analysis outputs are saved to `doc/` directory:
- `doc/onboarding.md` - Main onboarding document
- `doc/modules-overview.md` - Core modules analysis
- `doc/key-files.md` - Key files analysis
- `doc/data-flow.md` - Data flow diagrams
- `doc/codebase-overview.md` - Technology and architecture summary
- `doc/analysis-state.json` - Progress tracking

## For Complex Projects

If the project is large/complex, the agent will automatically split analysis into domains:
- `doc/domains/architecture.md` - System architecture and patterns
- `doc/domains/api-conventions.md` - API design and conventions
- `doc/domains/testing.md` - Testing strategies and patterns
- `doc/domains/database.md` - Data layer and persistence
- `doc/domains/[module-name].md` - Domain-specific modules (identity, payments, etc.)

## Prompt Loading

Prompts are stored in `~/.claude/skills/analyze/prompts/` and loaded on-demand:
- `phase1/step1-initial-analysis.md`
- `phase1/step2-modules-deep-dive.md`
- `phase1/step3-key-files.md`
- `phase1/step4-data-flow.md`
- `phase1/step5-synthesis.md`
- `phase1/step6-codebase-overview.md`
- `phase2/step1-claude-md.md`
- `phase2/step2-readme.md`
- `phase2/step3-changelog.md`
