# Step 1: Initial Project Analysis

You are analyzing a project to create comprehensive onboarding documentation.

## Input Data

Before running this step, gather git statistics:

```bash
# Top modules (directories with most commits)
git log --since="1 year ago" --name-only --pretty=format: | grep -v '^$' | cut -d'/' -f1-2 | sort | uniq -c | sort -rn | head -20

# Top files (most frequently changed)
git log --since="1 year ago" --name-only --pretty=format: | grep -v '^$' | sort | uniq -c | sort -rn | head -30

# Top contributors
git shortlog -sn --since="1 year ago" | head -10
```

## Analysis Tasks

Using the git data and file exploration tools:

1. **Identify main development focus areas** in the past year
2. **Find frequently updated modules/directories/files**
3. **Detect architectural changes** from commit patterns
4. **Discover project structure** by exploring directories

## Required Exploration

**For Core Modules:**
- Verify file paths by listing directories
- Read key files to understand their roles
- Correlate with git statistics

**For Development Environment:**
- Search for: README.md, README.rst, CONTRIBUTING.md, docs/
- Find build config: package.json, pom.xml, build.gradle, requirements.txt, *.csproj, Directory.Build.props
- Extract actual commands for: install, build, run, test
- Identify prerequisites (runtime versions, tools, env vars)

**For Resources:**
- Find documentation links in README/docs
- Locate issue tracker URLs
- Find communication channels (Slack, Discord, etc.)

## Output Format

Save to `doc/onboarding.md`:

```markdown
# Project Onboarding: [Project Name]

## Welcome
[Brief description from README]

## Project Overview & Structure
[Architecture type: monorepo/multi-project/single app]
[Key components overview]

## Core Modules

### `[Module Name]`
- **Role:** [Purpose in 2-3 sentences]
- **Key Files/Areas:** [Categorized file paths]
- **Top Contributed Files:** [From git stats]
- **Recent Focus:** [Recent work based on commits]

## Key Contributors
- **[Name]:** [Areas of focus, key contributions]

## Overall Takeaways & Recent Focus
1. [Major theme/initiative]
2. [Feature development focus]
3. [Specific area improvements]

## Potential Complexity/Areas to Note
- [Complex area]: [Why it's complex, what to watch]

## Questions for the Team
1. [Architecture/design question]
2. [Build/deployment question]
3. [Testing/quality question]

## Next Steps
1. [Actionable step with specific details]

## Development Environment Setup
1. **Prerequisites:** [Actual requirements found]
2. **Install:** `[actual command or "Not specified"]`
3. **Build:** `[actual command]`
4. **Run:** `[actual command]`
5. **Test:** `[actual command]`

## Helpful Resources
- **Documentation:** [Actual links or "Not found"]
- **Issue Tracker:** [Link]
- **Contribution Guide:** [Link]
```

## Important

- Use ACTUAL information discovered, not placeholders
- If information not found, explicitly state that
- Include file paths and line numbers where relevant
