#requires -Version 5.1
<#
.SYNOPSIS
  Read-only inspection of the current foreground window and its UI Automation tree.

.DESCRIPTION
  Reports foreground HWND, process information, and accessible Control View elements.
  This script does NOT click, type, invoke patterns, or change Windows settings.

.NOTES
  Baseline reference implementation. Run and validate on the target machine before
  treating its compatibility or output as confirmed for a particular application.
#>

[CmdletBinding()]
param(
    [ValidateRange(1, 12)]
    [int]$MaxDepth = 6,

    [ValidateRange(1, 5000)]
    [int]$MaxElements = 500,

    [switch]$IncludeRoot
)

$ErrorActionPreference = 'Stop'

if (-not ('Win32ForegroundWindow' -as [type])) {
    Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;

public static class Win32ForegroundWindow
{
    [DllImport("user32.dll")]
    public static extern IntPtr GetForegroundWindow();

    [DllImport("user32.dll")]
    public static extern uint GetWindowThreadProcessId(
        IntPtr hWnd,
        out uint processId
    );
}
'@
}

Add-Type -AssemblyName UIAutomationClient
Add-Type -AssemblyName UIAutomationTypes

function Get-SafeValue {
    param(
        [Parameter(Mandatory = $true)]
        [scriptblock]$Read
    )
    try {
        & $Read
    }
    catch {
        $null
    }
}

$hwnd = [Win32ForegroundWindow]::GetForegroundWindow()

if ($hwnd -eq [IntPtr]::Zero) {
    Write-Warning 'No foreground window was returned by GetForegroundWindow().'
    return
}

[uint32]$processId = 0
[void][Win32ForegroundWindow]::GetWindowThreadProcessId($hwnd, [ref]$processId)

$process = Get-SafeValue { Get-Process -Id $processId }
$windowTitle = if ($process) { $process.MainWindowTitle } else { $null }

[pscustomobject]@{
    Section          = 'ForegroundWindow'
    HWND             = ('0x{0:X}' -f $hwnd.ToInt64())
    ProcessId        = $processId
    ProcessName      = if ($process) { $process.ProcessName } else { $null }
    ExecutablePath   = if ($process) { Get-SafeValue { $process.Path } } else { $null }
    WindowTitle      = $windowTitle
} | Format-List

$root = Get-SafeValue {
    [System.Windows.Automation.AutomationElement]::FromHandle($hwnd)
}

if ($null -eq $root) {
    Write-Warning 'UIA could not create an AutomationElement from the foreground HWND.'
    return
}

$walker = [System.Windows.Automation.TreeWalker]::ControlViewWalker
$results = New-Object System.Collections.Generic.List[object]
$queue = New-Object System.Collections.Queue

if ($IncludeRoot) {
    $queue.Enqueue([pscustomobject]@{ Element = $root; Depth = 0 })
}
else {
    $first = Get-SafeValue { $walker.GetFirstChild($root) }
    if ($first) {
        $queue.Enqueue([pscustomobject]@{ Element = $first; Depth = 1 })
    }
}

while ($queue.Count -gt 0 -and $results.Count -lt $MaxElements) {
    $item = $queue.Dequeue()
    $element = $item.Element
    $depth = [int]$item.Depth

    if ($null -eq $element) { continue }

    $current = Get-SafeValue { $element.Current }
    if ($null -eq $current) { continue }

    $name = Get-SafeValue { $current.Name }
    $controlType = Get-SafeValue { $current.ControlType.ProgrammaticName }
    $automationId = Get-SafeValue { $current.AutomationId }
    $enabled = Get-SafeValue { $current.IsEnabled }
    $offscreen = Get-SafeValue { $current.IsOffscreen }
    $className = Get-SafeValue { $current.ClassName }
    $elementPid = Get-SafeValue { $current.ProcessId }
    $nativeHandle = Get-SafeValue { $current.NativeWindowHandle }
    $keyboardFocusable = Get-SafeValue { $current.IsKeyboardFocusable }

    $results.Add([pscustomobject]@{
        Depth               = $depth
        Name                = $name
        ControlType         = $controlType
        AutomationId        = $automationId
        Enabled             = $enabled
        Offscreen           = $offscreen
        ClassName           = $className
        ProcessId           = $elementPid
        NativeWindowHandle  = if ($nativeHandle) { '0x{0:X}' -f $nativeHandle } else { $null }
        IsKeyboardFocusable = $keyboardFocusable
    })

    if ($depth -ge $MaxDepth -or $results.Count -ge $MaxElements) {
        continue
    }

    $child = Get-SafeValue { $walker.GetFirstChild($element) }
    while ($child -and $results.Count -lt $MaxElements) {
        $queue.Enqueue([pscustomobject]@{
            Element = $child
            Depth   = $depth + 1
        })
        $child = Get-SafeValue { $walker.GetNextSibling($child) }
    }
}

Write-Output ''
Write-Output ('UIA Control View elements collected: {0}' -f $results.Count)
$results | Format-Table Depth, Name, ControlType, AutomationId, Enabled, Offscreen, ClassName, ProcessId -AutoSize -Wrap

if ($results.Count -ge $MaxElements) {
    Write-Warning "Element limit reached ($MaxElements); the UIA tree may be incomplete."
}

Write-Output ''
Write-Output 'READ-ONLY INSPECTION COMPLETE. No UI action or setting change was performed.'
