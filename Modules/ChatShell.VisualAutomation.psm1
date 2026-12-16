Add-Type -AssemblyName UIAutomationClient
Add-Type -AssemblyName UIAutomationTypes

if (-not ("ChatShell.VisualAutomation.Native" -as [type])) {
    $nativeCode = 'using System; using System.Text; using System.Runtime.InteropServices; namespace ChatShell.VisualAutomation { public static class Native { [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow(); [DllImport("user32.dll", CharSet=CharSet.Unicode)] public static extern int GetWindowText(IntPtr hWnd, StringBuilder text, int count); [DllImport("user32.dll", CharSet=CharSet.Unicode)] public static extern int GetClassName(IntPtr hWnd, StringBuilder className, int maxCount); [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint processId); } }'
    Add-Type -TypeDefinition $nativeCode
}

function Get-CSForegroundWindow {
    $handle = [ChatShell.VisualAutomation.Native]::GetForegroundWindow()
    if ($handle -eq [IntPtr]::Zero) { return }

    $pidValue = [uint32]0
    [void][ChatShell.VisualAutomation.Native]::GetWindowThreadProcessId($handle, [ref]$pidValue)

    $title = New-Object System.Text.StringBuilder 512
    $className = New-Object System.Text.StringBuilder 256

    [void][ChatShell.VisualAutomation.Native]::GetWindowText($handle, $title, 512)
    [void][ChatShell.VisualAutomation.Native]::GetClassName($handle, $className, 256)

    $process = Get-Process -Id ([int]$pidValue) -ErrorAction SilentlyContinue
    $element = $null

    try {
        $element = [System.Windows.Automation.AutomationElement]::FromHandle($handle)
    } catch {}

    [PSCustomObject]@{
        Title = $title.ToString()
        ProcessId = [int]$pidValue
        Process = if ($process) { $process.ProcessName } else { "Unknown" }
        ClassName = $className.ToString()
        Handle = $handle
        Element = $element
    }
}

function Get-CSWindowInventory {
    $foreground = Get-CSForegroundWindow
    $root = [System.Windows.Automation.AutomationElement]::RootElement
    $windows = $root.FindAll(
        [System.Windows.Automation.TreeScope]::Children,
        [System.Windows.Automation.Condition]::TrueCondition
    )

    $seen = @{}

    if ($foreground) {
        $seen[$foreground.Handle.ToInt64().ToString()] = $true
        [PSCustomObject]@{
            IsForeground = $true
            Title = $foreground.Title
            Process = $foreground.Process
            ProcessId = $foreground.ProcessId
            ClassName = $foreground.ClassName
            Handle = $foreground.Handle
        }
    }

    foreach ($window in $windows) {
        try {
            $item = $window.Current
            $hwnd = [IntPtr]([int]$item.NativeWindowHandle)
            $key = $hwnd.ToInt64().ToString()

            if ($hwnd -eq [IntPtr]::Zero -or $seen.ContainsKey($key)) { continue }

            $seen[$key] = $true
            $process = Get-Process -Id $item.ProcessId -ErrorAction SilentlyContinue

            [PSCustomObject]@{
                IsForeground = $false
                Title = $item.Name
                Process = if ($process) { $process.ProcessName } else { "Unknown" }
                ProcessId = $item.ProcessId
                ClassName = $item.ClassName
                Handle = $hwnd
            }
        } catch {}
    }
}

function Get-CSWindowControls {
    param(
        [Parameter(Mandatory)]$Window,
        [int]$Limit = 100,
        [switch]$IncludeOffscreen
    )

    $element = if ($Window.PSObject.Properties['Element']) {
        $Window.Element
    } else {
        $Window
    }

    if (-not $element) { throw "پنجره عنصر قابل بررسی ندارد." }

    $controls = $element.FindAll(
        [System.Windows.Automation.TreeScope]::Descendants,
        [System.Windows.Automation.Condition]::TrueCondition
    )

    $count = 0

    foreach ($control in $controls) {
        if ($count -ge $Limit) { break }

        try {
            $item = $control.Current
            if (-not $IncludeOffscreen -and $item.IsOffscreen) { continue }

            $invoke = $null
            $select = $null

            $hasInvoke = $control.TryGetCurrentPattern(
                [System.Windows.Automation.InvokePattern]::Pattern, [ref]$invoke
            )
            $hasSelect = $control.TryGetCurrentPattern(
                [System.Windows.Automation.SelectionItemPattern]::Pattern, [ref]$select
            )

            [PSCustomObject]@{
                Name = $item.Name
                Type = $item.ControlType.ProgrammaticName
                AutomationId = $item.AutomationId
                Enabled = $item.IsEnabled
                Offscreen = $item.IsOffscreen
                HasInvoke = $hasInvoke
                HasSelectionItem = $hasSelect
                Element = $control
            }
            $count++
        } catch {}
    }
}

function Find-CSVisualControl {
    param(
        [Parameter(Mandatory)]$Window,
        [string]$Name,
        [string]$AutomationId,
        [switch]$Exact,
        [int]$Limit = 1000
    )

    if (-not $Name -and -not $AutomationId) {
        throw "Name یا AutomationId باید مشخص شود."
    }

    foreach ($control in (Get-CSWindowControls -Window $Window -Limit $Limit)) {
        $found = $false

        if ($AutomationId -and $control.AutomationId -eq $AutomationId) {
            $found = $true
        }

        if ($Name) {
            if ($Exact -and $control.Name -eq $Name) { $found = $true }
            elseif (-not $Exact -and $control.Name -like "*$Name*") { $found = $true }
        }

        if ($found) { $control }
    }
}

function Invoke-CSVisualControl {
    param([Parameter(Mandatory)]$Control)

    if (-not $Control.Enabled) { return "کنترل غیرفعال است." }

    $pattern = $null
    if ($Control.Element.TryGetCurrentPattern(
        [System.Windows.Automation.InvokePattern]::Pattern, [ref]$pattern
    )) {
        $pattern.Invoke()
        return "درخواست فعال‌سازی کنترل ارسال شد."
    }

    return "این کنترل از InvokePattern پشتیبانی نمی‌کند."
}

function Select-CSVisualControl {
    param([Parameter(Mandatory)]$Control)

    if (-not $Control.Enabled) { return "کنترل غیرفعال است." }

    $pattern = $null
    if ($Control.Element.TryGetCurrentPattern(
        [System.Windows.Automation.SelectionItemPattern]::Pattern, [ref]$pattern
    )) {
        $pattern.Select()
        return "درخواست انتخاب کنترل ارسال شد."
    }

    return "این کنترل از SelectionItemPattern پشتیبانی نمی‌کند."
}

Export-ModuleMember -Function Get-CSForegroundWindow, Get-CSWindowInventory, Get-CSWindowControls, Find-CSVisualControl, Invoke-CSVisualControl, Select-CSVisualControl

function Set-CSDefaultApp {
    param(
        [string]$Extension = ".mp3",
        [string]$ApplicationName = "KMPlayer 64X"
    )

    if ($Extension -ne ".mp3") {
        throw "فعلاً فقط MP3 پشتیبانی می‌شود."
    }

    Add-Type -AssemblyName UIAutomationClient
    Add-Type -AssemblyName UIAutomationTypes
    Add-Type -AssemblyName System.Windows.Forms

    Write-Output "۱. پیدا کردن Settings"

    $settings = Get-CSWindowInventory |
        Where-Object {
            ($_.Process -eq "ApplicationFrameHost" -or
             $_.Process -eq "SystemSettings") -and
            $_.Title -eq "Settings"
        } |
        Select-Object -First 1

    if (!$settings) { throw "پنجره Settings پیدا نشد." }

    $root = [System.Windows.Automation.AutomationElement]::FromHandle(
        [IntPtr]$settings.Handle
    )

    $statusId = "SystemSettings_DefaultApps_FileExtensionList_.mp3DefaultAssociation_TitleTextBlock"
    $rowId = "SystemSettings_DefaultApps_FileExtensionList_.mp3_Button"

    $statusCondition = New-Object System.Windows.Automation.PropertyCondition(
        [System.Windows.Automation.AutomationElement]::AutomationIdProperty,
        $statusId
    )

    $rowCondition = New-Object System.Windows.Automation.PropertyCondition(
        [System.Windows.Automation.AutomationElement]::AutomationIdProperty,
        $rowId
    )

    $statusElement = $root.FindFirst(
        [System.Windows.Automation.TreeScope]::Descendants,
        $statusCondition
    )

    if (!$statusElement) { throw "وضعیت MP3 پیدا نشد." }

    $before = $statusElement.Current.Name
    Write-Output "وضعیت فعلی MP3: $before"

    if ($before -like "*$ApplicationName*") {
        Write-Output "MP3 از قبل به برنامه موردنظر متصل است."
        return
    }

    if ($before -notmatch "Windows Media Player") {
        throw "برنامه فعلی غیرمنتظره است؛ برای جلوگیری از تغییر اشتباه متوقف شد."
    }

    Write-Output "۲. پیدا کردن ردیف MP3"

    $row = $root.FindFirst(
        [System.Windows.Automation.TreeScope]::Descendants,
        $rowCondition
    )

    if (!$row) { throw "ردیف MP3 پیدا نشد." }

    $scrollItem = $null
    if ($row.TryGetCurrentPattern(
        [System.Windows.Automation.ScrollItemPattern]::Pattern,
        [ref]$scrollItem
    )) {
        $scrollItem.ScrollIntoView()
    }

    $row.SetFocus()
    Start-Sleep -Milliseconds 200

    $shell = New-Object -ComObject WScript.Shell
    $shell.SendKeys("{ENTER}")
    Start-Sleep -Milliseconds 700

    Write-Output "۳. پیدا کردن KMPlayer"

    $flyoutIdCondition = New-Object System.Windows.Automation.PropertyCondition(
        [System.Windows.Automation.AutomationElement]::AutomationIdProperty,
        "DefaultAppsFlyoutPresenter"
    )

    $flyout = $root.FindFirst(
        [System.Windows.Automation.TreeScope]::Descendants,
        $flyoutIdCondition
    )

    if (!$flyout) { throw "انتخابگر برنامه باز نشد." }

    $items = $flyout.FindAll(
        [System.Windows.Automation.TreeScope]::Descendants,
        [System.Windows.Automation.Condition]::TrueCondition
    )

    $target = $null

    foreach ($item in $items) {
        try {
            if (
                $item.Current.Name.Trim() -eq $ApplicationName -and
                $item.Current.ControlType -eq
                    [System.Windows.Automation.ControlType]::Button -and
                $item.Current.IsEnabled
            ) {
                $target = $item
                break
            }
        } catch {}
    }

    if (!$target) { throw "دکمه برنامه موردنظر پیدا نشد." }

    Write-Output "برنامه پیدا شد: $ApplicationName"

    Write-Output "۴. انتخاب برنامه"

    $target.SetFocus()
    Start-Sleep -Milliseconds 200
    $shell.SendKeys("{ENTER}")

    Write-Output "فرمان انتخاب ارسال شد."

    Write-Output "۵. بررسی سریع نتیجه"

    $after = $null

    for ($i = 0; $i -lt 5; $i++) {
        Start-Sleep -Milliseconds 400

        $statusElement = $root.FindFirst(
            [System.Windows.Automation.TreeScope]::Descendants,
            $statusCondition
        )

        if ($statusElement) {
            try {
                $after = $statusElement.Current.Name
                if ($after -like "*$ApplicationName*") { break }
            } catch {}
        }
    }

    if ($after -like "*$ApplicationName*") {
        Write-Output "موفقیت: MP3 به $ApplicationName متصل شد."
    } else {
        throw "فرمان انتخاب ارسال شد، اما تأیید خودکار دریافت نشد. وضعیت: $after"
    }
}

Export-ModuleMember -Function Set-CSDefaultApp
