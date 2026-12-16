function Get-CSWindowControls {
    param(
        [Parameter(Mandatory)]$Window,
        [int]$Limit = 60
    )

    $controls = $Window.FindAll(
        [System.Windows.Automation.TreeScope]::Descendants,
        [System.Windows.Automation.Condition]::TrueCondition
    )

    $result = foreach ($control in $controls) {
        try {
            $item = $control.Current
            $type = $item.ControlType.ProgrammaticName

            if (
                -not $item.IsOffscreen -and
                $type -match 'Button|Edit|ListItem|ComboBox|CheckBox|RadioButton|TabItem|Text'
            ) {
                [PSCustomObject]@{
                    Name = $item.Name
                    Type = $type
                    Enabled = $item.IsEnabled
                    AutomationId = $item.AutomationId
                }
            }
        } catch {}
    }

    $result | Select-Object -First $Limit
}

Export-ModuleMember -Function Get-CSWindowControls

function Find-CSFileAssociation {
    param(
        [Parameter(Mandatory)]
        $Window,

        [Parameter(Mandatory)]
        [string]$Extension
    )

    $id = "SystemSettings_DefaultApps_FileExtensionList_${Extension}_Button"

    $condition = New-Object System.Windows.Automation.PropertyCondition(
        [System.Windows.Automation.AutomationElement]::AutomationIdProperty,
        $id
    )

    $control = $Window.FindFirst(
        [System.Windows.Automation.TreeScope]::Descendants,
        $condition
    )

    if ($control) {
        [PSCustomObject]@{
            Extension = $Extension
            Name = $control.Current.Name
            AutomationId = $control.Current.AutomationId
            Enabled = $control.Current.IsEnabled
            Element = $control
        }
    }
    else {
        Write-Output "کنترل $Extension پیدا نشد."
    }
}

Export-ModuleMember -Function Find-CSFileAssociation

function Open-CSFileAssociation {
    param(
        [Parameter(Mandatory)]$Window,
        [Parameter(Mandatory)][string]$Extension
    )

    $item = Find-CSFileAssociation -Window $Window -Extension $Extension

    if (-not $item) {
        Write-Output 'پسوند پیدا نشد.'
        return
    }

    try {
        $pattern = $null
        $supported = $item.Element.TryGetCurrentPattern(
            [System.Windows.Automation.InvokePattern]::Pattern,
            [ref]$pattern
        )

        if ($supported) {
            $pattern.Invoke()
            Start-Sleep -Milliseconds 800
            Write-Output "درخواست بازکردن انتخاب‌گر برای $Extension ارسال شد."
        }
        else {
            Write-Output 'این کنترل از Invoke پشتیبانی نمی‌کند.'
        }
    }
    catch {
        Write-Output "خطا در فعال‌سازی: $($_.Exception.Message)"
    }
}

Export-ModuleMember -Function Open-CSFileAssociation
