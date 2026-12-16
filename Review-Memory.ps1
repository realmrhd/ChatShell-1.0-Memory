$ErrorActionPreference = "Stop"

$root = $PSScriptRoot
$memory = Join-Path $root "Memory"
$docs = Join-Path $root "Docs"
$output = Join-Path $memory "CHATGPT-REVIEW.txt"
$eventsFile = Join-Path $memory "MASTER-EVENTS.jsonl"

$report = New-Object System.Collections.Generic.List[string]

function Add-Line {
    param([string]$Text = "")
    $report.Add($Text)
}

function Add-FileSection {
    param(
        [string]$Title,
        [string]$Path,
        [int]$MaxLines = 100
    )

    Add-Line ""
    Add-Line ("=" * 72)
    Add-Line $Title
    Add-Line ("=" * 72)

    if (-not (Test-Path -LiteralPath $Path -PathType Leaf)) {
        Add-Line "[FILE NOT FOUND]"
        return
    }

    try {
        $content = @(Get-Content -LiteralPath $Path -Encoding UTF8)
        $total = $content.Count
        $take = [Math]::Min($total, $MaxLines)

        Add-Line "Path: $Path"
        Add-Line "Total lines: $total"
        Add-Line "Included lines: $take"
        Add-Line ""

        for ($i = 0; $i -lt $take; $i++) {
            Add-Line $content[$i]
        }

        if ($total -gt $take) {
            Add-Line ""
            Add-Line "[TRUNCATED: remaining $($total - $take) lines omitted]"
        }
    }
    catch {
        Add-Line "[READ ERROR] $($_.Exception.Message)"
    }
}

Add-Line "CHATSHELL - MEMORY REVIEW REPORT"
Add-Line "Generated: $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')"
Add-Line "Project: $root"
Add-Line "PowerShell: $($PSVersionTable.PSVersion)"
Add-Line ""
Add-Line "PURPOSE"
Add-Line "This report gathers project memory, core documentation and recent events."
Add-Line "It is a review snapshot, not proof that a file was read or modified."
Add-Line "Detected paths in event records mean paths were mentioned, not verified access."
Add-Line ""

# حافظه اصلی
Add-FileSection `
    -Title "MASTER MEMORY" `
    -Path (Join-Path $memory "CHAT-SHELL-MASTER-MEMORY.md") `
    -MaxLines 180

# نقشه تغییرات
Add-FileSection `
    -Title "PROJECT MAP CHANGES" `
    -Path (Join-Path $docs "PROJECT-MAP-CHANGES.md") `
    -MaxLines 120

# تحویل موقت
Add-FileSection `
    -Title "TEMPORARY HANDOFF" `
    -Path (Join-Path $memory "TEMPORARY-HANDOFF.md") `
    -MaxLines 100

# اسناد پایه پروژه
Add-FileSection `
    -Title "PROJECT ARCHITECTURE" `
    -Path (Join-Path $docs "ChatShell-Architecture.md") `
    -MaxLines 130

Add-FileSection `
    -Title "PROJECT CONTINUITY" `
    -Path (Join-Path $docs "ChatShell-Project-Continuity.md") `
    -MaxLines 130

Add-FileSection `
    -Title "DEVELOPMENT LOG" `
    -Path (Join-Path $docs "ChatShell-Development-Log.md") `
    -MaxLines 110

# آخرین رویدادهای ثبت‌شده
Add-Line ""
Add-Line ("=" * 72)
Add-Line "RECENT MASTER EVENTS"
Add-Line ("=" * 72)

if (Test-Path -LiteralPath $eventsFile) {
    try {
        $eventLines = @(Get-Content -LiteralPath $eventsFile -Encoding UTF8 |
            Where-Object { -not [string]::IsNullOrWhiteSpace($_) })

        $lastEvents = @($eventLines | Select-Object -Last 15)

        Add-Line "Total event lines: $($eventLines.Count)"
        Add-Line "Included recent events: $($lastEvents.Count)"
        Add-Line ""

        foreach ($line in $lastEvents) {
            try {
                $event = $line | ConvertFrom-Json
                Add-Line ($event | ConvertTo-Json -Depth 8 -Compress)
            }
            catch {
                Add-Line "[INVALID JSON EVENT] $line"
            }
        }
    }
    catch {
        Add-Line "[EVENT READ ERROR] $($_.Exception.Message)"
    }
}
else {
    Add-Line "[EVENT FILE NOT FOUND]"
}

# فهرست فایل‌های کلیدی و وضعیت وجودشان
Add-Line ""
Add-Line ("=" * 72)
Add-Line "IMPORTANT PROJECT FILES"
Add-Line ("=" * 72)

$importantFiles = @(
    "Start-ChatShell.ps1",
    "Review-Memory.ps1",
    "Project-Reader.ps1",
    "extension\content.js",
    "extension\background.js",
    "extension\manifest.json",
    "Memory\CHAT-SHELL-MASTER-MEMORY.md",
    "Memory\TEMPORARY-HANDOFF.md",
    "Memory\MASTER-EVENTS.jsonl",
    "Docs\PROJECT-MAP-CHANGES.md",
    "Docs\ChatShell-Architecture.md",
    "Docs\ChatShell-Project-Continuity.md",
    "Docs\ChatShell-Development-Log.md",
    "Docs\MASTER-TECHNICAL-MAP.md"
)

foreach ($relative in $importantFiles) {
    $path = Join-Path $root $relative

    if (Test-Path -LiteralPath $path -PathType Leaf) {
        $item = Get-Item -LiteralPath $path
        Add-Line ("[FOUND] {0} | {1} bytes | {2}" -f
            $relative, $item.Length, $item.LastWriteTime.ToString("yyyy-MM-dd HH:mm:ss"))
    }
    else {
        Add-Line "[MISSING] $relative"
    }
}

# شمارش فایل‌های پروژه بدون ورود به پوشه‌های حجیم و پشتیبان
Add-Line ""
Add-Line ("=" * 72)
Add-Line "PROJECT INVENTORY SUMMARY"
Add-Line ("=" * 72)

try {
    $allFiles = @(Get-ChildItem -LiteralPath $root -File -Recurse -ErrorAction SilentlyContinue |
        Where-Object {
            $_.FullName -notmatch '\\(Backups|node_modules|\.git)\\'
        })

    Add-Line "Project file count (excluding Backups, node_modules and .git): $($allFiles.Count)"
    Add-Line "Inventory is a count only; it does not imply that all files were inspected."
}
catch {
    Add-Line "[INVENTORY ERROR] $($_.Exception.Message)"
}

Add-Line ""
Add-Line ("=" * 72)
Add-Line "REVIEW NOTES"
Add-Line ("=" * 72)
Add-Line "1. This report is generated from the current contents of the listed files."
Add-Line "2. Missing files are reported explicitly."
Add-Line "3. Long documents are intentionally limited to the first specified number of lines."
Add-Line "4. Event path mentions are not evidence of actual file access or modification."
Add-Line "5. Historical information may be outdated and must be checked against newer evidence."
Add-Line "6. Do not delete project files or models based only on this report."
Add-Line ""
Add-Line "END OF REPORT"

$utf8 = New-Object System.Text.UTF8Encoding($true)
[System.IO.File]::WriteAllLines($output, $report, $utf8)

Write-Host ""
Write-Host "MEMORY REVIEW COMPLETED" -ForegroundColor Green
Write-Host "Report: $output"
Write-Host "Lines: $($report.Count)"
Write-Host "Size: $((Get-Item -LiteralPath $output).Length) bytes"