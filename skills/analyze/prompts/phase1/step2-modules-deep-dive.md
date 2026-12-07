# Step 2: Core Modules Deep Dive

You are analyzing the core modules identified in the onboarding document.

## Prerequisites

Read `doc/onboarding.md` to identify core modules.

## Analysis Process

For each core module:

### 1. Extract Onboarding Info
Quote relevant information about the module from onboarding document.

### 2. Git History Analysis

```bash
git --no-pager log --pretty=format:"Commit: %H%nAuthor: %an <%ae>%nDate: %ad%nSubject: %s%n%n----" --date=iso -n 10 -- [path-to-module]
```

Identify patterns in commit messages:
- Feature additions
- Bug fixes
- Refactoring efforts
- Performance improvements

### 3. Module Structure Analysis

```bash
# List module structure
find [module-path] -type f -name "*.cs" -o -name "*.ts" -o -name "*.py" | head -50

# Or use Glob tool to explore
```

### 4. Module Summary

For each module, document:
- **Name**: Module/directory name
- **Role**: Primary purpose (2-3 sentences)
- **Structure**: Key components and organization
- **Dependencies**: What it depends on, what depends on it
- **Recent Focus**: Areas of recent development

## Cross-Module Analysis

After analyzing all modules:
1. Compare and contrast modules
2. Identify shared patterns
3. Map dependencies between modules
4. Note integration points

## Output Format

Save to `doc/modules-overview.md`:

```markdown
# Core Modules Overview

## Module Dependency Map

```mermaid
graph TD
    A[Module A] --> B[Module B]
    B --> C[Shared Services]
```

## Modules

### 1. [Module Name]

**Role:** [2-3 sentence description]

**Structure:**
```
[module]/
├── [subfolder]/  - [purpose]
├── [file.ext]    - [purpose]
```

**Key Components:**
- `[Component]` - [description]

**Dependencies:**
- Depends on: [list]
- Used by: [list]

**Recent Focus (from git):**
- [Pattern 1]: [description]
- [Pattern 2]: [description]

**Key Files:**
| File | Purpose | Recent Changes |
|------|---------|----------------|
| path/to/file | description | N commits |

---

[Repeat for each module]

## Cross-Cutting Concerns

### Shared Patterns
- [Pattern observed across modules]

### Integration Points
- [How modules communicate]

### Potential Issues
- [Areas of concern or complexity]
```
