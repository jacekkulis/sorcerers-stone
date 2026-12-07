# Step 3: Key Files Analysis

Analyze the most important files in the project.

## Prerequisites

Use the top files list from git statistics gathered in Step 1.

## Three-Phase Analysis

### PHASE 1: Initial Identification

From the top files list, identify 10 most important files based on:
- Change frequency
- Contributor involvement
- File location (core paths vs peripheral)
- File type (entry points, configs, core logic)

List each file with:
- Full path
- Why it appears significant

### PHASE 2: Git History Analysis

For each of the 10 key files:

```bash
git --no-pager log --pretty=format:"Commit: %H%nAuthor: %an <%ae>%nDate: %ad%nSubject: %s%n" --date=iso -n 5 -- [file-path]
```

Document:
- Commit patterns (features, fixes, refactoring)
- Key contributors to this file
- Recent focus areas

**COMPLETE PHASE 2 FOR ALL FILES BEFORE PHASE 3**

### PHASE 3: File Content Analysis

Read each file and document:
- **Purpose and function** (2-3 sentences)
- **Content organization** and key components (2-3 sentences)
- **Connections** to other parts of the system (1-2 sentences)
- **Key code sections** with line numbers

## Output Format

Save to `doc/key-files.md`:

```markdown
# Key Files Analysis

## Summary

| File | Role | Recent Activity | Complexity |
|------|------|-----------------|------------|
| path/to/file | brief role | N commits | Low/Med/High |

## Detailed Analysis

### 1. `[file-path]`

**Purpose:** [2-3 sentence description]

**Why It's Important:**
- [Reason based on git activity]
- [Role in architecture]

**Structure:**
```
Lines 1-50:    [section description]
Lines 51-100:  [section description]
Lines 101-200: [section description]
```

**Key Components:**
- `[ClassName/FunctionName]` (line X): [description]
- `[ClassName/FunctionName]` (line Y): [description]

**Dependencies:**
- Imports: [key imports]
- Used by: [files that reference this]

**Git History (last 5 commits):**
| Date | Author | Change |
|------|--------|--------|
| YYYY-MM-DD | Name | Subject |

**Recent Focus:** [Summary of recent changes]

---

[Repeat for all 10 files]

## Architectural Insights

### How These Files Work Together
[Diagram or description of interactions]

### Entry Points
- [Main entry point files]

### Configuration Chain
- [How config flows through key files]

### Data Flow
- [How data moves between key files]
```
