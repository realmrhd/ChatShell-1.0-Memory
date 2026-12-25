#requires -Version 5.1
<#
.SYNOPSIS
  Diagnostic-only Notepad top-level window and foreground identity test.
.DESCRIPTION
  Starts classic Windows Notepad, enumerates top-level windows, compares HWND/PID,
  requests foreground activation for an exact visible Notepad-owned window, and
  reads foreground identity back. NEVER types, clicks, invokes UIA, or saves files.
#>
[CmdletBinding()]
param([int]$WaitSeconds = 10)

$ErrorActionPreference = 'Stop'
if (-not ('NotepadWindowDiagnosticNative' -as [type])) {
    Add-Type -TypeDefinition @'
using System;
using System.Text;
using System.Runtime.InteropServices;
public static class NotepadWindowDiagnosticNative
{
    public delegate bool EnumWindowsProc(IntPtr hWnd, IntPtr lParam);
    [StructLayout(LayoutKind.Sequential)]
    public struct RECT { public int Left; public int Top; public int Right; public int Bottom; }
    [DllImport("user32.dll")] public static extern bool EnumWindows(EnumWindowsProc callback, IntPtr lParam);
    [DllImport("user32.dll", CharSet=CharSet.Unicode)] public static extern int GetWindowText(IntPtr hWnd, StringBuilder text, int maxCount);
    [DllImport("user32.dll", CharSet=CharSet.Unicode)] public static extern int GetClassName(IntPtr hWnd, StringBuilder className, int maxCount);
    [DllImport("user32.dll")] public static extern bool IsWindow(IntPtr hWnd);
    [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr hWnd);
    [DllImport("user32.dll")] public static extern bool IsIconic(IntPtr hWnd);
    [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr hWnd, out RECT rect);
    [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
    [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint processId);
    [DllImport("user32.dll")] public static extern bool ShowWindowAsync(IntPtr hWnd, int command);
    [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr hWnd);
}
'@
}

function Get-WindowTextSafe([IntPtr]$Handle) {
    $b = New-Object System.Text.StringBuilder 1024
    [void][NotepadWindowDiagnosticNative]::GetWindowText($Handle, $b, $b.Capacity)
    $b.ToString()
}
function Get-ClassSafe([IntPtr]$Handle) {
    $b = New-Object System.Text.StringBuilder 256
    [void][NotepadWindowDiagnosticNative]::GetClassName($Handle, $b, $b.Capacity)
    $b.ToString()
}
function Get-OwnerPid([IntPtr]$Handle) {
    [uint32]$owner = 0
    [void][NotepadWindowDiagnosticNative]::GetWindowThreadProcessId($Handle, [ref]$owner)
    [int]$owner
}
function Get-ProcessNameSafe([int]$Id) {
    try { (Get-Process -Id $Id -ErrorAction Stop).ProcessName } catch { '<exited-or-inaccessible>' }
}
function Get-WindowRecord([IntPtr]$Handle) {
    $ownerProcessId = Get-OwnerPid $Handle
    $rect = New-Object NotepadWindowDiagnosticNative+RECT
    $hasRect = [NotepadWindowDiagnosticNative]::GetWindowRect($Handle, [ref]$rect)
    [pscustomobject]@{
        HWND = ('0x{0:X}' -f $Handle.ToInt64())
        HWNDDecimal = $Handle.ToInt64()
        IsWindow = [NotepadWindowDiagnosticNative]::IsWindow($Handle)
        Visible = [NotepadWindowDiagnosticNative]::IsWindowVisible($Handle)
        Minimized = [NotepadWindowDiagnosticNative]::IsIconic($Handle)
        OwnerPID = $ownerProcessId
        ProcessName = Get-ProcessNameSafe $ownerProcessId
        Title = Get-WindowTextSafe $Handle
        ClassName = Get-ClassSafe $Handle
        Rect = if ($hasRect) { '{0},{1},{2},{3}' -f $rect.Left,$rect.Top,$rect.Right,$rect.Bottom } else { $null }
    }
}
function Get-AllTopLevelWindows {
    $list = New-Object System.Collections.Generic.List[object]
    $callback = [NotepadWindowDiagnosticNative+EnumWindowsProc]{
        param([IntPtr]$hWnd, [IntPtr]$lParam)
        try { $list.Add((Get-WindowRecord $hWnd)) } catch {}
        return $true
    }
    [void][NotepadWindowDiagnosticNative]::EnumWindows($callback, [IntPtr]::Zero)
    $list
}
function Get-ForegroundRecord {
    $h = [NotepadWindowDiagnosticNative]::GetForegroundWindow()
    if ($h -eq [IntPtr]::Zero) { return $null }
    Get-WindowRecord $h
}

$notepadPath = Join-Path $env:WINDIR 'System32\notepad.exe'
if (-not (Test-Path -LiteralPath $notepadPath)) { throw "Classic Notepad executable not found: $notepadPath" }

Write-Output '=== NOTEPAD FOREGROUND DIAGNOSTIC — NO TYPING / NO SAVE ==='
$started = Start-Process -FilePath $notepadPath -PassThru
$launchedPid = [int]$started.Id
Write-Output ("Launched Process: PID={0}; Name={1}; Path={2}" -f $launchedPid,$started.ProcessName,$notepadPath)

$deadline = (Get-Date).AddSeconds($WaitSeconds)
$windows = @()
do {
    Start-Sleep -Milliseconds 500
    $windows = @(Get-AllTopLevelWindows)
    $owned = @($windows | Where-Object { $_.OwnerPID -eq $launchedPid })
} while ($owned.Count -eq 0 -and (Get-Date) -lt $deadline)

$procInfo = $null
try {
    $p = Get-Process -Id $launchedPid -ErrorAction Stop
    $procPath = $null
    try { $procPath = $p.Path } catch {}
    $procInfo = [pscustomobject]@{
        PID = $p.Id
        ProcessName = $p.ProcessName
        Path = $procPath
        MainWindowHandle = if ($p.MainWindowHandle -ne [IntPtr]::Zero) { '0x{0:X}' -f $p.MainWindowHandle.ToInt64() } else { '0x0' }
        MainWindowTitle = $p.MainWindowTitle
        HasExited = $p.HasExited
    }
} catch { $procInfo = [pscustomobject]@{ PID=$launchedPid; ProcessName='<not-running>'; Path=$null; MainWindowHandle=$null; MainWindowTitle=$null; HasExited=$true } }

Write-Output ([Environment]::NewLine + '--- Launched process snapshot ---')
$procInfo | Format-List | Out-String | Write-Output
Write-Output '--- Foreground BEFORE activation ---'
$before = Get-ForegroundRecord
$before | Format-List | Out-String | Write-Output

Write-Output '--- Top-level windows owned by launched PID ---'
$owned = @($windows | Where-Object { $_.OwnerPID -eq $launchedPid })
if ($owned.Count -eq 0) { Write-Output 'NONE FOUND for launched PID.' }
else { $owned | Format-Table HWND,OwnerPID,ProcessName,Visible,Minimized,ClassName,Title,Rect -AutoSize -Wrap | Out-String | Write-Output }

Write-Output '--- All visible top-level windows (diagnostic context) ---'
$windows | Where-Object { $_.Visible -or $_.Title } |
    Sort-Object OwnerPID,Title |
    Format-Table HWND,OwnerPID,ProcessName,Visible,Minimized,ClassName,Title -AutoSize -Wrap |
    Out-String | Write-Output

if ($owned.Count -gt 0) {
    $candidate = $owned | Where-Object { $_.Visible -and $_.IsWindow } | Select-Object -First 1
    if ($candidate) {
        $candidateHandle = [IntPtr]([Int64]$candidate.HWNDDecimal)
        if ($candidate.Minimized) {
            [void][NotepadWindowDiagnosticNative]::ShowWindowAsync($candidateHandle, 9)
            Start-Sleep -Milliseconds 300
        }
        $activationReturn = [NotepadWindowDiagnosticNative]::SetForegroundWindow($candidateHandle)
        Start-Sleep -Milliseconds 700
        $after = Get-ForegroundRecord
        Write-Output '--- Activation request ---'
        [pscustomobject]@{
            CandidateHWND = $candidate.HWND
            CandidatePID = $candidate.OwnerPID
            SetForegroundWindowReturn = $activationReturn
        } | Format-List | Out-String | Write-Output
        Write-Output '--- Foreground AFTER activation ---'
        $after | Format-List | Out-String | Write-Output
        $match = ($after -and $after.OwnerPID -eq $launchedPid -and $after.HWND -eq $candidate.HWND)
        Write-Output ("FOREGROUND_MATCH={0}" -f [bool]$match)
        if (-not $match) {
            Write-Warning 'STOP: foreground identity did not match the exact Notepad candidate. No UI action was performed.'
        } else {
            Write-Output 'IDENTITY VERIFIED ONLY. This diagnostic still performed no UIA inspection, typing, or saving.'
        }
    } else {
        Write-Warning 'No visible valid top-level window was found for the launched PID. No activation or UI action attempted.'
    }
} else {
    Write-Warning 'No top-level window owned by the launched PID appeared within the wait period. No activation or UI action attempted.'
}

Write-Output ([Environment]::NewLine + 'DIAGNOSTIC COMPLETE. No text was entered. No file was created or modified.')
