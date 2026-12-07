# Git Statistics Script for Project Analysis (PowerShell)
# Usage: .\git-stats.ps1 [-OutputDir ".ai"]

param(
    [string]$OutputDir = ".ai"
)

# Create output directory if it doesn't exist
if (-not (Test-Path $OutputDir)) {
    New-Item -ItemType Directory -Path $OutputDir -Force | Out-Null
}

$outputFile = Join-Path $OutputDir "git-stats.txt"

Write-Host "Gathering git statistics..."

# Initialize output file
"Git Statistics Report" | Out-File $outputFile
"Generated: $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')" | Out-File $outputFile -Append
"" | Out-File $outputFile -Append

# Top modules (directories with most commits in last year)
"=== TOP MODULES (by commits in last year) ===" | Out-File $outputFile -Append
$modules = git log --since="1 year ago" --name-only --pretty=format: 2>$null |
    Where-Object { $_ -ne "" } |
    ForEach-Object { ($_ -split '/')[0..1] -join '/' } |
    Group-Object |
    Sort-Object Count -Descending |
    Select-Object -First 20

foreach ($module in $modules) {
    "{0,6} {1}" -f $module.Count, $module.Name | Out-File $outputFile -Append
}
"" | Out-File $outputFile -Append

# Top files (most frequently changed)
"=== TOP FILES (by change frequency) ===" | Out-File $outputFile -Append
$files = git log --since="1 year ago" --name-only --pretty=format: 2>$null |
    Where-Object { $_ -ne "" } |
    Group-Object |
    Sort-Object Count -Descending |
    Select-Object -First 30

foreach ($file in $files) {
    "{0,6} {1}" -f $file.Count, $file.Name | Out-File $outputFile -Append
}
"" | Out-File $outputFile -Append

# Top contributors
"=== TOP CONTRIBUTORS ===" | Out-File $outputFile -Append
git shortlog -sn --since="1 year ago" 2>$null | Select-Object -First 10 | Out-File $outputFile -Append
"" | Out-File $outputFile -Append

# Recent activity summary
"=== RECENT ACTIVITY (last 30 days) ===" | Out-File $outputFile -Append
$recentCommits = (git log --since="30 days ago" --oneline 2>$null | Measure-Object).Count
$activeContributors = (git log --since="30 days ago" --format='%an' 2>$null | Sort-Object -Unique | Measure-Object).Count
"Commits: $recentCommits" | Out-File $outputFile -Append
"Active contributors: $activeContributors" | Out-File $outputFile -Append
"" | Out-File $outputFile -Append

# Commit frequency by day of week
"=== COMMIT FREQUENCY BY DAY ===" | Out-File $outputFile -Append
$dayStats = git log --since="1 year ago" --format='%ad' --date=format:'%A' 2>$null |
    Group-Object |
    Sort-Object Count -Descending

foreach ($day in $dayStats) {
    "{0,6} {1}" -f $day.Count, $day.Name | Out-File $outputFile -Append
}
"" | Out-File $outputFile -Append

# File types distribution
"=== FILE TYPES ===" | Out-File $outputFile -Append
$fileTypes = git ls-files 2>$null |
    ForEach-Object { [System.IO.Path]::GetExtension($_) } |
    Where-Object { $_ -ne "" } |
    Group-Object |
    Sort-Object Count -Descending |
    Select-Object -First 15

foreach ($type in $fileTypes) {
    "{0,6} {1}" -f $type.Count, $type.Name | Out-File $outputFile -Append
}
"" | Out-File $outputFile -Append

# Tags/versions
"=== TAGS/VERSIONS ===" | Out-File $outputFile -Append
$tags = git tag --sort=-version:refname 2>$null | Select-Object -First 10
if ($tags) {
    $tags | Out-File $outputFile -Append
} else {
    "No tags found" | Out-File $outputFile -Append
}

Write-Host "Statistics saved to $outputFile"
