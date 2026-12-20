#Requires -Version 5.1
# ChatShell -> Rhino 9 launcher for Moon Pendant V2.3
$ErrorActionPreference = "Stop"

$project = "F:\Moon-Project"
$pythonFile = Join-Path $project "Moon_Pendant_Convex_V2.0.py"
$rawUrl = "https://raw.githubusercontent.com/realmrhd/ChatShell-1.0-Memory/chatshell-initial-import/Moon-Project/Moon_Pendant_Convex_V2.0.py"
$reportDir = Join-Path $project "Reports"

if (-not (Test-Path $project -PathType Container)) {
    throw "Project folder not found: $project"
}
foreach ($map in @("moon_source_crop.png","moon_height_16bit.png","moon_material_mask.png")) {
    $mapPath = Join-Path $project $map
    if (-not (Test-Path $mapPath -PathType Leaf)) {
        throw "Required map is missing: $mapPath"
    }
}

if (-not (Test-Path $reportDir -PathType Container)) {
    New-Item -ItemType Directory -Path $reportDir -Force | Out-Null
}

# Download the verified script from the project repository.
Invoke-WebRequest -Uri $rawUrl -OutFile $pythonFile -UseBasicParsing
$scriptText = [System.IO.File]::ReadAllText($pythonFile)
if ($scriptText -notmatch "VERSION 2\.3" -or $scriptText -notmatch "BAIL_CENTER_OUTSET_MM = 0\.45") {
    throw "Downloaded script did not pass the V2.3 integrity check."
}

# Find a visible Rhino window in the current Windows session.
$rhino = Get-Process -Name "Rhino" -ErrorAction SilentlyContinue |
    Where-Object { $_.MainWindowHandle -ne 0 } |
    Sort-Object StartTime -Descending |
    Select-Object -First 1

if (-not $rhino) {
    throw "No visible Rhino 9 window found. Open Rhino 9 and run this again."
}

Add-Type -AssemblyName System.Windows.Forms
if (-not ("ChatShellMoonWin32" -as [type])) {
    Add-Type @"
using System;
using System.Runtime.InteropServices;
public static class ChatShellMoonWin32 {
    [DllImport("user32.dll")]
    public static extern bool SetForegroundWindow(IntPtr hWnd);
    [DllImport("user32.dll")]
    public static extern bool IsWindow(IntPtr hWnd);
}
"@
}

$handle = [IntPtr]$rhino.MainWindowHandle
if (-not [ChatShellMoonWin32]::IsWindow($handle)) {
    throw "Rhino window handle is no longer valid."
}
[void][ChatShellMoonWin32]::SetForegroundWindow($handle)
Start-Sleep -Milliseconds 900

# Send the Rhino command only after the user explicitly launches this script.
$command = '_-RunPythonScript "' + $pythonFile + '"'
[System.Windows.Forms.SendKeys]::SendWait($command)
Start-Sleep -Milliseconds 150
[System.Windows.Forms.SendKeys]::SendWait("{ENTER}")

$stamp = Get-Date -Format "yyyyMMdd_HHmmss"
$log = Join-Path $reportDir ("ChatShell_Rhino_Launch_" + $stamp + ".txt")
@(
    "STATUS=COMMAND_SENT"
    "TIME=$(Get-Date -Format o)"
    "RHINO_PROCESS_ID=$($rhino.Id)"
    "RHINO_WINDOW=$($rhino.MainWindowTitle)"
    "PYTHON_FILE=$pythonFile"
    "SCRIPT_VERSION=2.3"
    "COMMAND=$command"
    "NOTE=This confirms command dispatch only; check Rhino command history and the V2.3 JSON report for execution result."
) | Set-Content -Path $log -Encoding UTF8

Write-Output "CHAT SHELL -> RHINO COMMAND SENT"
Write-Output "Rhino PID: $($rhino.Id)"
Write-Output "Script: $pythonFile"
Write-Output "Launch log: $log"
Write-Output "Check Rhino command history for MOON PENDANT V2.3 CREATED or MOON PENDANT V2.3 ERROR."
