#!/bin/bash
# Git Statistics Script for Project Analysis
# Usage: ./git-stats.sh [output-dir]

OUTPUT_DIR="${1:-.ai}"

# Create output directory if it doesn't exist
mkdir -p "$OUTPUT_DIR"

echo "Gathering git statistics..."

# Top modules (directories with most commits in last year)
echo "=== TOP MODULES ===" > "$OUTPUT_DIR/git-stats.txt"
git log --since="1 year ago" --name-only --pretty=format: 2>/dev/null | \
    grep -v '^$' | \
    cut -d'/' -f1-2 | \
    sort | \
    uniq -c | \
    sort -rn | \
    head -20 >> "$OUTPUT_DIR/git-stats.txt"

echo "" >> "$OUTPUT_DIR/git-stats.txt"

# Top files (most frequently changed)
echo "=== TOP FILES ===" >> "$OUTPUT_DIR/git-stats.txt"
git log --since="1 year ago" --name-only --pretty=format: 2>/dev/null | \
    grep -v '^$' | \
    sort | \
    uniq -c | \
    sort -rn | \
    head -30 >> "$OUTPUT_DIR/git-stats.txt"

echo "" >> "$OUTPUT_DIR/git-stats.txt"

# Top contributors
echo "=== TOP CONTRIBUTORS ===" >> "$OUTPUT_DIR/git-stats.txt"
git shortlog -sn --since="1 year ago" 2>/dev/null | head -10 >> "$OUTPUT_DIR/git-stats.txt"

echo "" >> "$OUTPUT_DIR/git-stats.txt"

# Recent activity summary
echo "=== RECENT ACTIVITY (last 30 days) ===" >> "$OUTPUT_DIR/git-stats.txt"
git log --since="30 days ago" --oneline 2>/dev/null | wc -l | xargs echo "Commits:" >> "$OUTPUT_DIR/git-stats.txt"
git log --since="30 days ago" --format='%an' 2>/dev/null | sort -u | wc -l | xargs echo "Active contributors:" >> "$OUTPUT_DIR/git-stats.txt"

echo "" >> "$OUTPUT_DIR/git-stats.txt"

# Commit frequency by day of week
echo "=== COMMIT FREQUENCY BY DAY ===" >> "$OUTPUT_DIR/git-stats.txt"
git log --since="1 year ago" --format='%ad' --date=format:'%A' 2>/dev/null | \
    sort | \
    uniq -c | \
    sort -rn >> "$OUTPUT_DIR/git-stats.txt"

echo "" >> "$OUTPUT_DIR/git-stats.txt"

# File types distribution
echo "=== FILE TYPES ===" >> "$OUTPUT_DIR/git-stats.txt"
git ls-files 2>/dev/null | \
    sed 's/.*\.//' | \
    sort | \
    uniq -c | \
    sort -rn | \
    head -15 >> "$OUTPUT_DIR/git-stats.txt"

# Tags/versions
echo "" >> "$OUTPUT_DIR/git-stats.txt"
echo "=== TAGS/VERSIONS ===" >> "$OUTPUT_DIR/git-stats.txt"
git tag --sort=-version:refname 2>/dev/null | head -10 >> "$OUTPUT_DIR/git-stats.txt"

echo "Statistics saved to $OUTPUT_DIR/git-stats.txt"
