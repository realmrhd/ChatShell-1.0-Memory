Add-Type -AssemblyName UIAutomationClient
Add-Type -AssemblyName UIAutomationTypes

function Get-CSWindow {
    $root = [System.Windows.Automation.AutomationElement]::RootElement
    $windows = $root.FindAll(
        [System.Windows.Automation.TreeScope]::Children,
        [System.Windows.Automation.Condition]::TrueCondition
    )

    foreach ($window in $windows) {
        try {
            [PSCustomObject]@{
                Name = $window.Current.Name
                ProcessId = $window.Current.ProcessId
                Element = $window
            }
        } catch {}
    }
}

function Get-CSControl {
    param(
        [Parameter(Mandatory)]
        $Window,
        [Parameter(Mandatory)]
        [string]$Name
    )

    $controls = $Window.FindAll(
        [System.Windows.Automation.TreeScope]::Descendants,
        [System.Windows.Automation.Condition]::TrueCondition
    )

    foreach ($control in $controls) {
        try {
            if ($control.Current.Name -like "*$Name*") {
                [PSCustomObject]@{
                    Name = $control.Current.Name
                    Type = $control.Current.ControlType.ProgrammaticName
                    Enabled = $control.Current.IsEnabled
                    Element = $control
                }
            }
        } catch {}
    }
}

function Invoke-CSControl {
    param([Parameter(Mandatory)]$Control)

    $pattern = $null
    if ($Control.TryGetCurrentPattern(
        [System.Windows.Automation.InvokePattern]::Pattern,
        [ref]$pattern
    )) {
        $pattern.Invoke()
        return 'عملیات با موفقیت ارسال شد.'
    }

    return 'این کنترل از روش Invoke پشتیبانی نمی‌کند.'
}

function Set-CSFocus {
    param([Parameter(Mandatory)]$Control)
    return $Control.SetFocus()
}

function Send-CSKeys {
    param([Parameter(Mandatory)][string]$Keys)
    $shell = New-Object -ComObject WScript.Shell
    $shell.SendKeys($Keys)
}

Export-ModuleMember -Function Get-CSWindow, Get-CSControl, Invoke-CSControl, Set-CSFocus, Send-CSKeys
