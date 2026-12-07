# Phase 2 Step 3: Create/Update CHANGELOG.md

Create or update the project changelog based on git history.

## Prerequisites

Analyze git history:

```bash
# Get all tags
git tag --sort=-version:refname

# Get commits since last tag (or last 50 if no tags)
git log --oneline -50

# Get commits with full messages for categorization
git log --pretty=format:"%h %s" -100
```

## Changelog Format

Follow [Keep a Changelog](https://keepachangelog.com/) format.

### Categories

- **Added** - New features
- **Changed** - Changes to existing functionality
- **Deprecated** - Features to be removed in future
- **Removed** - Removed features
- **Fixed** - Bug fixes
- **Security** - Security fixes

### Commit Prefix Mapping

| Prefix | Category |
|--------|----------|
| feat: | Added |
| add: | Added |
| change: | Changed |
| update: | Changed |
| refactor: | Changed |
| deprecate: | Deprecated |
| remove: | Removed |
| delete: | Removed |
| fix: | Fixed |
| bugfix: | Fixed |
| security: | Security |
| sec: | Security |

## Template

```markdown
# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- [Feature description from recent feat: commits]

### Changed
- [Change description from recent change:/refactor: commits]

### Fixed
- [Fix description from recent fix: commits]

## [X.Y.Z] - YYYY-MM-DD

### Added
- [Features added in this version]

### Changed
- [Changes in this version]

### Fixed
- [Bugs fixed in this version]

[Continue for previous versions based on tags]

---

[X.Y.Z]: https://github.com/[owner]/[repo]/compare/vX.Y.Z-1...vX.Y.Z
[Unreleased]: https://github.com/[owner]/[repo]/compare/vX.Y.Z...HEAD
```

## Generation Process

1. **Find existing tags/versions**
   ```bash
   git tag --sort=-version:refname | head -10
   ```

2. **Get commits between versions**
   ```bash
   git log --oneline v1.0.0..v1.1.0
   ```

3. **Categorize commits** by their prefixes

4. **Group by version** using tags as version markers

5. **Format entries** with clear descriptions

## Quality Guidelines

- Write user-facing descriptions (not commit messages verbatim)
- Group related changes
- Include PR/issue references if available
- Keep entries concise but informative
- Most recent version at top

## If No Tags Exist

Create initial changelog with:
- `[Unreleased]` section with recent commits
- Note that project uses informal versioning
- Suggest adopting semantic versioning

## Example Entry

```markdown
### Added
- User authentication with JWT tokens (#123)
- Dashboard analytics page with real-time updates
- Export data to CSV functionality

### Changed
- Improved API response times by caching frequently accessed data
- Updated dependencies to latest versions

### Fixed
- Fixed memory leak in background job processor (#145)
- Corrected timezone handling in scheduled reports
```
