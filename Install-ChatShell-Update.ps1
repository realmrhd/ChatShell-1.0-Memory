# ChatShell 1.0 - Project Summary Memory Update
# Windows PowerShell 5.1
$ErrorActionPreference = "Stop"

$projectRoot = Join-Path $env:USERPROFILE "Desktop\ChatShell-1.0-Memory"
$sourceRoot = $PSScriptRoot
$stamp = Get-Date -Format "yyyyMMdd-HHmmss"
$backupRoot = Join-Path $projectRoot ("Backups\Before-Project-Summary-Memory-" + $stamp)

$files = @(
    @{ Source = (Join-Path $sourceRoot "Start-ChatShell.ps1"); Target = (Join-Path $projectRoot "Start-ChatShell.ps1"); Relative = "Start-ChatShell.ps1" },
    @{ Source = (Join-Path $sourceRoot "extension\background.js"); Target = (Join-Path $projectRoot "extension\background.js"); Relative = "extension\background.js" },
    @{ Source = (Join-Path $sourceRoot "extension\content.js"); Target = (Join-Path $projectRoot "extension\content.js"); Relative = "extension\content.js" }
)

if (!(Test-Path -LiteralPath $projectRoot -PathType Container)) {
    throw "Project folder not found: $projectRoot"
}

foreach ($file in $files) {
    if (!(Test-Path -LiteralPath $file.Source -PathType Leaf)) {
        throw "Update package is incomplete. Missing: $($file.Source)"
    }
    if (!(Test-Path -LiteralPath $file.Target -PathType Leaf)) {
        throw "Existing project file not found. No files were changed: $($file.Target)"
    }
}

# Parse-check the new Bridge before backing up or replacing anything.
$parseTokens = $null
$parseErrors = $null
[void][System.Management.Automation.Language.Parser]::ParseFile(
    (Join-Path $sourceRoot "Start-ChatShell.ps1"),
    [ref]$parseTokens,
    [ref]$parseErrors
)
if ($parseErrors.Count -gt 0) {
    $details = ($parseErrors | ForEach-Object { $_.Message }) -join "`r`n"
    throw "New Start-ChatShell.ps1 has PowerShell syntax errors. No project files were changed:`r`n$details"
}

New-Item -ItemType Directory -Path $backupRoot -Force | Out-Null

# Back up all three existing files before replacing any of them.
foreach ($file in $files) {
    $backupFile = Join-Path $backupRoot $file.Relative
    $backupDir = Split-Path -Parent $backupFile
    New-Item -ItemType Directory -Path $backupDir -Force | Out-Null
    Copy-Item -LiteralPath $file.Target -Destination $backupFile -Force
}

# Install the coordinated files.
foreach ($file in $files) {
    Copy-Item -LiteralPath $file.Source -Destination $file.Target -Force
}

Write-Host ""
Write-Host "CHAT SHELL UPDATE INSTALLED" -ForegroundColor Green
Write-Host "Project: $projectRoot"
Write-Host "Backup:  $backupRoot" -ForegroundColor Cyan
Write-Host ""
Write-Host "Installed files:"
foreach ($file in $files) {
    $item = Get-Item -LiteralPath $file.Target
    Write-Host (" - " + $file.Relative + " | " + $item.Length + " bytes")
}
Write-Host ""
Write-Host "Next: restart the ChatShell Bridge, then reload the browser extension." -ForegroundColor Yellow
