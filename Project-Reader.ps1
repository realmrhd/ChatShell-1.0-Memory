$ErrorActionPreference = "SilentlyContinue"
$root = $PSScriptRoot
$memory = Join-Path $root "Memory"
$docs = Join-Path $root "Docs"
$bridge = Join-Path $root "Start-ChatShell.ps1"

function Read-Short($path, $limit = 3500) {
    if (Test-Path -LiteralPath $path) {
        $s = Get-Content -LiteralPath $path -Raw
        if ($s.Length -gt $limit) {
            return $s.Substring(0,$limit) + "`n[ادامه در فایل اصلی]"
        }
        return $s
    }
    return "[فایل موجود نیست]"
}

$report = [System.Collections.Generic.List[string]]::new()
$report.Add("CHAT SHELL - SMART PROJECT REPORT")
$report.Add("تاریخ: $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')")
$report.Add("مسیر: $root")

$report.Add("`n===== MASTER MEMORY =====")
$report.Add((Read-Short (Join-Path $memory "CHAT-SHELL-MASTER-MEMORY.md") 3000))

$report.Add("`n===== TEMPORARY HANDOFF =====")
$report.Add((Read-Short (Join-Path $memory "TEMPORARY-HANDOFF.md") 2500))

$report.Add("`n===== PROJECT MAP =====")
$report.Add((Read-Short (Join-Path $docs "PROJECT-MAP-CHANGES.md") 2000))

$events = Join-Path $memory "MASTER-EVENTS.jsonl"
$report.Add("`n===== LAST EVENTS =====")
if (Test-Path $events) {
    $last = Get-Content $events -Tail 8
    $report.Add(($last -join "`n"))
} else {
    $report.Add("[رویدادی ثبت نشده]")
}

$report.Add("`n===== IMPORTANT BRIDGE FUNCTIONS =====")
if (Test-Path $bridge) {
    $src = Get-Content $bridge -Raw
    foreach ($name in @(
        "Wait-JobEmpty",
        "Write-MasterCommandMemory",
        "Finish-Active",
        "Stop-Active"
    )) {
        $pattern = "(?s)function\s+$name\s*\{.*?`n\}"
        $match = [regex]::Match($src,$pattern)
        if ($match.Success) {
            $part = $match.Value
            if ($part.Length -gt 2200) {
                $part = $part.Substring(0,2200) + "`n[بخش کوتاه‌شده]"
            }
            $report.Add("`n--- $name ---")
            $report.Add($part)
        } else {
            $report.Add("$name : پیدا نشد")
        }
    }
} else {
    $report.Add("[Bridge پیدا نشد]")
}

$report.Add("`n===== PROJECT FILE INVENTORY =====")
Get-ChildItem $root -File -ErrorAction SilentlyContinue |
    Select-Object Name,Length |
    ForEach-Object { $report.Add("$($_.Name) | $($_.Length) bytes") }

$out = Join-Path $memory "CHATGPT-REPORT.txt"
$result = $report -join "`n"
[IO.File]::WriteAllText(
    $out,
    $result,
    (New-Object System.Text.UTF8Encoding($true))
)

Write-Host "`nگزارش آماده شد." -ForegroundColor Green
Write-Host "فایل: $out" -ForegroundColor Cyan
Write-Host "حجم گزارش: $($result.Length) کاراکتر"
Write-Host "`n========== REPORT ==========`n"
Write-Output $result