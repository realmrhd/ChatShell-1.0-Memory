# ==========================================
# ChatShell - Local PowerShell Bridge
# Version 1.0 - Project Summary Memory
# Windows PowerShell 5.1
# ==========================================

$ErrorActionPreference = "Stop"
$ProgressPreference = "SilentlyContinue"

$port = 8765
$tokenPath = Join-Path $PSScriptRoot "chatshell.token"
$docsPath = Join-Path $PSScriptRoot "Docs"
$logPath = Join-Path $docsPath "Session-Log.txt"
$memoryPath = Join-Path $docsPath "Project-Memory.md"

# Limits
$script:maxRequestChars = 1200000
$script:maxCommandChars = 1000000
$script:maxMemoryChars = 100000
$script:captureLimit = 300000
$script:responseStdoutLimit = 100000
$script:responseStderrLimit = 50000
$script:commandTimeoutSeconds = 60

$script:active = $null
$script:listener = $null
$script:history = New-Object System.Collections.ArrayList
$script:requestCounter = 0

# ---------- Prepare Docs ----------
if (-not (Test-Path -LiteralPath $docsPath)) {
    New-Item -ItemType Directory -Path $docsPath -Force | Out-Null
}

if (-not (Test-Path -LiteralPath $logPath)) {
    [IO.File]::WriteAllText(
        $logPath,
        "ChatShell Session Log - Version 1.0`r`n",
        (New-Object System.Text.UTF8Encoding($true))
    )
}

# ---------- Create initial project memory ----------
if (-not (Test-Path -LiteralPath $memoryPath)) {
    $initialMemory = @'
# ChatShell - Project Memory

## Project purpose
ChatShell is a Windows desktop assistant project. It connects ChatGPT in the browser to a local PowerShell bridge and local tools.

## User preferences
- Persian language is preferred.
- The user is a beginner in programming.
- Provide complete, ready-to-copy files rather than small patches.
- Prefer free and local-first solutions.
- Explain actions simply and avoid repeated tests.
- Do not automatically send inserted text to ChatGPT; the user must press Send.

## Current architecture
- Project folder: C:\Users\SM\Desktop\ChatShell
- Local bridge: http://127.0.0.1:8765
- Bridge token file: chatshell.token
- Persistent command log: Docs\Session-Log.txt
- Persistent project memory: Docs\Project-Memory.md
- Browser extension files: extension\content.js, extension\background.js, extension\manifest.json

## Current bridge features
- Windows PowerShell 5.1
- HTTP listener bound to 127.0.0.1:8765
- Token-protected API
- One active command at a time
- Windows Job Object process-tree management
- Stop/cancel support
- 60-second command timeout
- Live stdout and stderr capture
- Progress marker support through COPY_PROGRESS
- In-memory history of the latest 30 commands
- Persistent Session-Log.txt
- UTF-8 output handling

## Current extension features
- Three code-block buttons:
  1. Run in Windows
  2. Copy ChatShell execution output
  3. Insert ChatShell execution output into the chat composer
- Live command manager panel
- Stop and Retry controls
- PID, elapsed time, progress and output display
- Independent code-block scrolling
- Fixed-width toolbar layout with wrapping
- Persian Unicode labels

## Project memory behavior
- On a new ChatGPT conversation, the extension requests GET /memory.
- The memory is inserted into the message composer.
- The extension must never send the message automatically.
- Existing conversations must not receive automatic memory insertion.
- User-entered text must never be overwritten.
- The Session-Log.txt and Project-Memory.md files remain separate.

## Important safety notes
- Never store passwords, API keys, access tokens or other secrets in this file.
- Do not put chatshell.token contents in project memory.
- Keep a backup before replacing project files.

## Current next steps
- Replace the three coordinated files: Start-ChatShell.ps1, extension\background.js, extension\content.js.
- Restart the local bridge.
- Reload the browser extension.
- Test GET /health.
- Open a new ChatGPT conversation and verify memory insertion.
- Confirm that the inserted memory is not sent automatically.
- Verify code buttons, output copy/send, Stop and Retry.

## Update notes
Add important architecture changes, completed work and next steps below.
'@

    [IO.File]::WriteAllText(
        $memoryPath,
        $initialMemory,
        (New-Object System.Text.UTF8Encoding($true))
    )
}

# ---------- Restore sequence number from existing log ----------
try {
    $existingLog = Get-Content -LiteralPath $logPath -Raw -ErrorAction Stop
    $matches = [regex]::Matches($existingLog, 'REQUEST_NUMBER=(\d+)')

    foreach ($match in $matches) {
        $number = 0
        if ([int]::TryParse($match.Groups[1].Value, [ref]$number)) {
            if ($number -gt $script:requestCounter) {
                $script:requestCounter = $number
            }
        }
    }
}
catch {}

# ---------- Preserve or create token ----------
if (-not (Test-Path -LiteralPath $tokenPath)) {
    $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    $bytes = New-Object byte[] 32
    $rng.GetBytes($bytes)
    $rng.Dispose()

    $token = [Convert]::ToBase64String($bytes).Replace("+","-").Replace("/","_").TrimEnd("=")
    [IO.File]::WriteAllText($tokenPath, $token, [Text.Encoding]::ASCII)
}
else {
    $token = (Get-Content -LiteralPath $tokenPath -Raw).Trim()
}

if ([string]::IsNullOrWhiteSpace($token)) {
    throw "ChatShell token is empty."
}

# ---------- Logging protection ----------
function Protect-LogText {
    param([string]$Text)

    if ($null -eq $Text) { return "" }

    $safe = $Text

    $patterns = @(
        '(?i)(api[\-_]?key\s*[:=]\s*)[^\s;,"'']+',
        '(?i)(password\s*[:=]\s*)[^\s;,"'']+',
        '(?i)(token\s*[:=]\s*)[^\s;,"'']+',
        '(?i)(authorization\s*[:=]\s*bearer\s+)[^\s;,"'']+'
    )

    foreach ($pattern in $patterns) {
        $safe = [regex]::Replace($safe, $pattern, '$1[REDACTED]')
    }

    return $safe
}

function Write-SessionLog {
    param([string]$Text)

    try {
        $safeText = Protect-LogText $Text
        $encoding = New-Object System.Text.UTF8Encoding($false)

        [IO.File]::AppendAllText(
            $logPath,
            $safeText + "`r`n",
            $encoding
        )
    }
    catch {
        Write-Host "Session log warning: $($_.Exception.Message)" -ForegroundColor Yellow
    }
}

# ---------- Native Windows Job Object and live capture ----------
if (-not ("ChatShellNative.Job" -as [type]) -or
    -not ("ChatShellNative.Capture" -as [type])) {

    Add-Type -TypeDefinition @'
using System;
using System.Text;
using System.Diagnostics;
using System.Runtime.InteropServices;

namespace ChatShellNative {

    public static class Job {

        [StructLayout(LayoutKind.Sequential)]
        struct BasicLimit {
            public long PerProcessUserTimeLimit;
            public long PerJobUserTimeLimit;
            public uint LimitFlags;
            public UIntPtr MinimumWorkingSetSize;
            public UIntPtr MaximumWorkingSetSize;
            public uint ActiveProcessLimit;
            public UIntPtr Affinity;
            public uint PriorityClass;
            public uint SchedulingClass;
        }

        [StructLayout(LayoutKind.Sequential)]
        struct IoCounters {
            public ulong ReadOperationCount;
            public ulong WriteOperationCount;
            public ulong OtherOperationCount;
            public ulong ReadTransferCount;
            public ulong WriteTransferCount;
            public ulong OtherTransferCount;
        }

        [StructLayout(LayoutKind.Sequential)]
        struct ExtendedLimit {
            public BasicLimit BasicLimitInformation;
            public IoCounters IoInfo;
            public UIntPtr ProcessMemoryLimit;
            public UIntPtr JobMemoryLimit;
            public UIntPtr PeakProcessMemoryUsed;
            public UIntPtr PeakJobMemoryUsed;
        }

        [StructLayout(LayoutKind.Sequential)]
        struct BasicAccounting {
            public long TotalUserTime;
            public long TotalKernelTime;
            public long ThisPeriodTotalUserTime;
            public long ThisPeriodTotalKernelTime;
            public uint TotalPageFaultCount;
            public uint TotalProcesses;
            public uint ActiveProcesses;
            public uint TotalTerminatedProcesses;
        }

        [DllImport("kernel32.dll", CharSet=CharSet.Unicode, SetLastError=true)]
        static extern IntPtr CreateJobObject(IntPtr attributes, string name);

        [DllImport("kernel32.dll", SetLastError=true)]
        static extern bool SetInformationJobObject(
            IntPtr job, int infoClass,
            ref ExtendedLimit info, uint length);

        [DllImport("kernel32.dll", SetLastError=true)]
        static extern bool AssignProcessToJobObject(IntPtr job, IntPtr process);

        [DllImport("kernel32.dll", SetLastError=true)]
        static extern bool TerminateJobObject(IntPtr job, uint code);

        [DllImport("kernel32.dll", SetLastError=true)]
        static extern bool QueryInformationJobObject(
            IntPtr job, int infoClass, IntPtr info,
            uint length, out uint returned);

        [DllImport("kernel32.dll", SetLastError=true)]
        static extern bool CloseHandle(IntPtr handle);

        public static IntPtr Create() {
            return CreateJobObject(IntPtr.Zero, null);
        }

        public static bool Configure(IntPtr job) {
            ExtendedLimit info = new ExtendedLimit();
            info.BasicLimitInformation.LimitFlags = 0x2000;
            return SetInformationJobObject(
                job, 9, ref info,
                (uint)Marshal.SizeOf(typeof(ExtendedLimit)));
        }

        public static bool Assign(IntPtr job, IntPtr process) {
            return AssignProcessToJobObject(job, process);
        }

        public static bool Terminate(IntPtr job, uint code) {
            if (job == IntPtr.Zero) return false;
            return TerminateJobObject(job, code);
        }

        public static uint ActiveCount(IntPtr job) {
            int size = Marshal.SizeOf(typeof(BasicAccounting));
            IntPtr buffer = Marshal.AllocHGlobal(size);
            try {
                uint returned;
                if (!QueryInformationJobObject(
                    job, 1, buffer, (uint)size, out returned))
                    return UInt32.MaxValue;

                BasicAccounting data =
                    (BasicAccounting)Marshal.PtrToStructure(
                        buffer, typeof(BasicAccounting));

                return data.ActiveProcesses;
            }
            finally {
                Marshal.FreeHGlobal(buffer);
            }
        }

        public static bool Close(IntPtr job) {
            if (job == IntPtr.Zero) return true;
            return CloseHandle(job);
        }
    }

    public sealed class Capture {

        private readonly object sync = new object();
        private readonly StringBuilder stdout = new StringBuilder();
        private readonly StringBuilder stderr = new StringBuilder();
        private readonly int maxChars;

        public Capture(Process process, int limit) {
            maxChars = limit;

            process.OutputDataReceived +=
                new DataReceivedEventHandler(OnOutput);

            process.ErrorDataReceived +=
                new DataReceivedEventHandler(OnError);

            process.BeginOutputReadLine();
            process.BeginErrorReadLine();
        }

        private void Append(StringBuilder target, string value) {
            if (value == null) return;

            lock (sync) {
                target.Append(value);
                target.Append(Environment.NewLine);

                if (target.Length > maxChars) {
                    target.Remove(0, target.Length - maxChars);
                }
            }
        }

        private void OnOutput(object sender, DataReceivedEventArgs e) {
            Append(stdout, e.Data);
        }

        private void OnError(object sender, DataReceivedEventArgs e) {
            Append(stderr, e.Data);
        }

        public string Stdout {
            get {
                lock (sync) {
                    return stdout.ToString();
                }
            }
        }

        public string Stderr {
            get {
                lock (sync) {
                    return stderr.ToString();
                }
            }
        }
    }
}
'@ -ErrorAction Stop
}

# ---------- HTTP helpers ----------
function Send-Json {
    param($Response, [int]$Status, $Data)

    try {
        $json = $Data | ConvertTo-Json -Depth 10 -Compress
        $bytes = [Text.Encoding]::UTF8.GetBytes($json)

        $Response.StatusCode = $Status
        $Response.ContentType = "application/json; charset=utf-8"
        $Response.ContentLength64 = $bytes.Length
        $Response.OutputStream.Write($bytes, 0, $bytes.Length)
        $Response.Close()
    }
    catch {
        try { $Response.Close() } catch {}
    }
}

function Test-Authorized {
    param($Request)
    return ($Request.Headers["X-ChatShell-Token"] -ceq $token)
}

function Read-JsonPayload {
    param($Request)

    if ($Request.ContentLength64 -gt $script:maxRequestChars) {
        throw "Request is too large."
    }

    $reader = New-Object System.IO.StreamReader(
        $Request.InputStream,
        (New-Object System.Text.UTF8Encoding($false)),
        $true
    )

    try {
        $body = $reader.ReadToEnd()
    }
    finally {
        $reader.Dispose()
    }

    if ($body.Length -gt $script:maxRequestChars) {
        throw "Request is too large."
    }

    if ([string]::IsNullOrWhiteSpace($body)) {
        throw "Empty request body."
    }

    return ($body | ConvertFrom-Json -ErrorAction Stop)
}

function Wait-JobEmpty {
    param($Item, [int]$Seconds = 10)

    $watch = [Diagnostics.Stopwatch]::StartNew()

    while ($watch.Elapsed.TotalSeconds -lt $Seconds) {
        $count = [ChatShellNative.Job]::ActiveCount($Item.Job)

        if ($count -eq 0) { return $true }
        if ($count -eq [uint32]::MaxValue) { return $false }

        Start-Sleep -Milliseconds 50
    }

    return ([ChatShellNative.Job]::ActiveCount($Item.Job) -eq 0)
}

function Add-History {
    param(
        $Item,
        [int]$ExitCode,
        [string]$State,
        [string]$Stdout,
        [string]$Stderr,
        [string]$Report
    )

    $ended = [DateTime]::UtcNow
    $duration = [Math]::Round(($ended - $Item.Started).TotalSeconds, 2)

    $entry = [ordered]@{
        requestNumber = $Item.Sequence
        id = $Item.Id
        pid = $Item.Process.Id
        command = $Item.CommandPreview
        state = $State
        exitCode = $ExitCode
        startedAt = $Item.Started.ToString("o")
        endedAt = $ended.ToString("o")
        durationSeconds = $duration
        stdout = $Stdout
        stderr = $Stderr
        report = $Report
    }

    [void]$script:history.Insert(0, $entry)

    while ($script:history.Count -gt 30) {
        $script:history.RemoveAt($script:history.Count - 1)
    }
}


# CHAT_SHELL_MASTER_AUTO_LOG_V1
function Write-MasterCommandMemory {
    param(
        $Item,
        [int]$ExitCode,
        [string]$State,
        [string]$Message = ""
    )

    try {
        $memoryDir = Join-Path $PSScriptRoot "Memory"
        $docsDir = Join-Path $PSScriptRoot "Docs"

        $masterPath = Join-Path $memoryDir "CHAT-SHELL-MASTER-MEMORY.md"
        $eventsPath = Join-Path $memoryDir "MASTER-EVENTS.jsonl"
        $mapPath = Join-Path $docsDir "PROJECT-MAP-CHANGES.md"
        $handoffPath = Join-Path $memoryDir "TEMPORARY-HANDOFF.md"

        New-Item -ItemType Directory -Force -Path $memoryDir,$docsDir |
            Out-Null

        # Read Hashtable keys correctly; support ordinary objects too.
        $getValue = {
            param($Object, [string[]]$Names)

            foreach ($name in $Names) {
                if ($Object -is [System.Collections.IDictionary]) {
                    if ($Object.Contains($name) -and $null -ne $Object[$name]) {
                        return $Object[$name]
                    }
                }
                else {
                    $property = $Object.PSObject.Properties[$name]
                    if ($null -ne $property -and $null -ne $property.Value) {
                        return $property.Value
                    }
                }
            }

            return $null
        }

        $command = [string](& $getValue $Item @("Command","Script","Code","Text"))
        $sequence = [string](& $getValue $Item @("Sequence","RequestNumber"))
        $commandId = [string](& $getValue $Item @("Id","CommandId"))
        $startedValue = & $getValue $Item @("Started")

        if ([string]::IsNullOrWhiteSpace($command)) {
            $command = [string](& $getValue $Item @("CommandPreview"))
        }

        if ([string]::IsNullOrWhiteSpace($command)) {
            $command = "(Command text unavailable)"
        }

        $nowUtc = [DateTime]::UtcNow
        $now = $nowUtc.ToLocalTime().ToString("yyyy-MM-dd HH:mm:ss")

        $duration = ""
        if ($null -ne $startedValue) {
            try {
                $startTime = [DateTime]$startedValue
                $duration = [Math]::Round(
                    ($nowUtc - $startTime.ToUniversalTime()).TotalSeconds, 2
                )
            } catch {}
        }

        # Detect paths mentioned in the command text only.
        # This does NOT prove that a file was actually read or changed.
        $paths = @()
        $matches = [regex]::Matches(
            $command,
            '(?i)(?:[A-Z]:\\[^"\r\n;|<>]+|\.{1,2}\\[^"\r\n;|<>]+)'
        )

        foreach ($match in $matches) {
            $candidate = $match.Value.Trim().TrimEnd(')',',','.')
            if ($candidate -and $candidate -notin $paths) {
                $paths += $candidate
            }
        }

        $summary = ($command -replace '\s+', ' ').Trim()
        if ($summary.Length -gt 350) {
            $summary = $summary.Substring(0,350) + "..."
        }

        $entry = [ordered]@{
            time = $now
            sequence = $sequence
            commandId = $commandId
            state = $State
            exitCode = $ExitCode
            durationSeconds = $duration
            commandSummary = $summary
            detectedPaths = @($paths)
            message = $Message
        }

        $json = $entry | ConvertTo-Json -Depth 5 -Compress
        Add-Content -LiteralPath $eventsPath -Value $json -Encoding UTF8

        $pathSummary = if ($paths.Count) {
            $paths -join ", "
        } else {
            "No file path detected in command text."
        }

        $record = @"

### $now | Command $sequence | $State
- Command ID: $commandId
- Exit code: $ExitCode
- Duration (seconds): $duration
- Command: $summary
- Paths mentioned in command: $pathSummary
- Result note: $Message
"@

        Add-Content -LiteralPath $masterPath -Value $record -Encoding UTF8

        if (!(Test-Path -LiteralPath $mapPath)) {
            "# Project Map - Automatic Change Log" |
                Set-Content -LiteralPath $mapPath -Encoding UTF8
        }

        Add-Content -LiteralPath $mapPath `
            -Value "- $now | Request $sequence | $State | $pathSummary" `
            -Encoding UTF8

        # Refresh the temporary handoff with the latest known checkpoint.
        $handoffText = @"
# TEMPORARY HANDOFF
Project: ChatShell-1.0-Memory

Latest recorded command:
- Time: $now
- Request: $sequence
- Command ID: $commandId
- State: $State
- Exit code: $ExitCode
- Duration: $duration seconds
- Summary: $summary
- Paths mentioned: $pathSummary
- Result note: $Message

Memory files:
- Memory\CHAT-SHELL-MASTER-MEMORY.md
- Memory\MASTER-EVENTS.jsonl
- Memory\TEMPORARY-HANDOFF.md
- Docs\MASTER-MEMORY-DESIGN.md
- Docs\PROJECT-MAP-CHANGES.md

Important:
Paths mentioned in a command are not proof of actual file reads or modifications.
The one-shot Review Memory operation is not implemented yet.

Next:
Test automatic command logging, then inspect all Finish-Active completion paths.
After that implement the one-shot Review Memory operation.
"@

        Set-Content -LiteralPath $handoffPath `
            -Value $handoffText -Encoding UTF8
    }
    catch {
        # Memory logging must never interrupt command completion.
    }
}
# END CHAT_SHELL_MASTER_AUTO_LOG_V1
function Finish-Active {
    param(
        $Item,
        [int]$ExitCode,
        [string]$State = "completed",
        [string]$Message = ""
    )

    if ($Item.Finished) { return }

    $Item.Finished = $true

    try {
        $Item.Process.WaitForExit()
        $Item.Process.WaitForExit()

        $stdout = [string]$Item.Capture.Stdout
        $stderr = [string]$Item.Capture.Stderr

        if ($Message) {
            $stderr += "`r`n$Message"
        }

        $responseStdout = $stdout
        $responseStderr = $stderr

        if ($responseStdout.Length -gt $script:responseStdoutLimit) {
            $responseStdout = $responseStdout.Substring(
                $responseStdout.Length - $script:responseStdoutLimit
            )
        }

        if ($responseStderr.Length -gt $script:responseStderrLimit) {
            $responseStderr = $responseStderr.Substring(
                $responseStderr.Length - $script:responseStderrLimit
            )
        }

        $ended = [DateTime]::UtcNow
        $duration = [Math]::Round(($ended - $Item.Started).TotalSeconds, 2)
        $statusTime = $ended.ToLocalTime().ToString("yyyy-MM-dd HH:mm:ss")

        $report = @"
========== CHAT SHELL RESULT ==========
REQUEST NUMBER: $($Item.Sequence)
COMMAND ID: $($Item.Id)
TIME: $statusTime
STATE: $($State.ToUpperInvariant())
EXIT CODE: $ExitCode
DURATION: $duration seconds

---------- COMMAND ----------
$($Item.CommandPreview)

========== END RESULT $($Item.Sequence) ==========
"@

        if (Get-Command Write-MemoryEvent -ErrorAction SilentlyContinue) {
            Write-MemoryEvent -Type "command_finished" -Text $Item.CommandPreview -Details ("State=" + $State + "; Exit=" + $ExitCode) -CommandId ([string]$Item.Id) -Sequence ([string]$Item.Sequence) | Out-Null
        }
        # Persistent log: complete command and captured output
        $logEntry = @"

============================================================
REQUEST_NUMBER=$($Item.Sequence)
COMMAND_ID=$($Item.Id)
STARTED=$($Item.Started.ToLocalTime().ToString("yyyy-MM-dd HH:mm:ss"))
ENDED=$statusTime
STATE=$State
EXIT_CODE=$ExitCode
DURATION_SECONDS=$duration
============================================================

---------- FULL COMMAND ----------
$($Item.Command)

---------- STANDARD OUTPUT ----------
$responseStdout

---------- STANDARD ERROR ----------
$responseStderr

---------- RESULT ENVELOPE ----------
$report

============================================================
END_REQUEST_NUMBER=$($Item.Sequence)
============================================================

"@

        Write-SessionLog $logEntry

        # Append result envelope to stdout for the extension.
        $displayStdout = $responseStdout + "`r`n" + $report

        Add-History `
            -Item $Item `
            -ExitCode $ExitCode `
            -State $State `
            -Stdout $displayStdout `
            -Stderr $responseStderr `
            -Report $report

        Send-Json $Item.Response 200 @{
            ok = ($ExitCode -eq 0)
            requestNumber = $Item.Sequence
            id = $Item.Id
            state = $State
            exitCode = $ExitCode
            startedAt = $Item.Started.ToString("o")
            endedAt = $ended.ToString("o")
            durationSeconds = $duration
            stdout = $displayStdout
            stderr = $responseStderr
            resultReport = $report
        }
    }
    catch {
        try {
            Send-Json $Item.Response 500 @{
                ok = $false
                requestNumber = $Item.Sequence
                error = $_.Exception.Message
            }
        } catch {}
    }
    finally {
        try { $Item.Gate.Dispose() } catch {}
        try { [ChatShellNative.Job]::Close($Item.Job) | Out-Null } catch {}
        try { $Item.Process.Dispose() } catch {}
        try {
            if (Test-Path -LiteralPath $Item.TempFile) {
                Remove-Item -LiteralPath $Item.TempFile -Force
            }
        } catch {}
    }

    try {
        Write-MasterCommandMemory -Item $Item -ExitCode $ExitCode -State $State -Message $Message
    } catch {
        # Never interrupt command completion because of memory logging.
    }}

function Stop-Active {
    param($Item, [int]$ExitCode, [string]$Reason, [string]$State = "canceled")

    [void][ChatShellNative.Job]::Terminate($Item.Job, [uint32]$ExitCode)

    if (-not (Wait-JobEmpty -Item $Item -Seconds 10)) {
        return $false
    }

    Finish-Active -Item $Item -ExitCode $ExitCode -State $State -Message $Reason
    return $true
}

# ---------- Start a command behind a safety gate ----------
function Start-Command {
    param($Command, $Response)

    $tempFile = Join-Path $env:TEMP (
        "ChatShell-" + [guid]::NewGuid().ToString("N") + ".ps1"
    )

    $gateName = "Local\ChatShell-" + [guid]::NewGuid().ToString("N")
    $gate = $null
    $job = [IntPtr]::Zero
    $process = $null

    try {
        $gateScript = @"
`$gate = [System.Threading.EventWaitHandle]::OpenExisting('$gateName')
`$go = `$gate.WaitOne(30000)
`$gate.Dispose()
if (-not `$go) { exit 125 }
"@

        $scriptBody = @'
$ProgressPreference = "SilentlyContinue"
$utf8 = New-Object System.Text.UTF8Encoding($false)
[Console]::OutputEncoding = $utf8
$OutputEncoding = $utf8
'@ + "`r`n" + $gateScript + "`r`n" + $Command

        $utf8Bom = New-Object System.Text.UTF8Encoding($true)
        [IO.File]::WriteAllText($tempFile, $scriptBody, $utf8Bom)

        $job = [ChatShellNative.Job]::Create()
        if ($job -eq [IntPtr]::Zero) {
            throw "Could not create Windows Job Object."
        }

        if (-not [ChatShellNative.Job]::Configure($job)) {
            throw "Could not configure Windows Job Object."
        }

        $gate = New-Object System.Threading.EventWaitHandle(
            $false,
            [System.Threading.EventResetMode]::ManualReset,
            $gateName
        )

        $psi = New-Object System.Diagnostics.ProcessStartInfo
        $psi.FileName = "$env:SystemRoot\System32\WindowsPowerShell\v1.0\powershell.exe"
        $psi.Arguments = '-NoLogo -NoProfile -NonInteractive -ExecutionPolicy Bypass -File "' + $tempFile + '"'
        $psi.UseShellExecute = $false
        $psi.CreateNoWindow = $true
        $psi.RedirectStandardOutput = $true
        $psi.RedirectStandardError = $true
        $psi.StandardOutputEncoding = [Text.Encoding]::UTF8
        $psi.StandardErrorEncoding = [Text.Encoding]::UTF8

        $process = New-Object System.Diagnostics.Process
        $process.StartInfo = $psi

        [void]$process.Start()

        $capture = [ChatShellNative.Capture]::new(
            $process,
            $script:captureLimit
        )

        if (-not [ChatShellNative.Job]::Assign($job, $process.Handle)) {
            [void][ChatShellNative.Job]::Terminate($job, 1)
            $process.WaitForExit()
            throw "Could not assign command to Job Object. Command was not started."
        }

        $preview = $Command
        if ($preview.Length -gt 300) {
            $preview = $preview.Substring(0, 300)
        }

        $script:requestCounter++
        $sequence = $script:requestCounter.ToString("D4")

        $item = @{
            Id = [guid]::NewGuid().ToString("N")
            Sequence = $sequence
            Process = $process
            Job = $job
            Gate = $gate
            TempFile = $tempFile
            Capture = $capture
            Response = $Response
            Started = [DateTime]::UtcNow
            Command = $Command
            CommandPreview = $preview
            Finished = $false
        }

        if (Get-Command Write-MemoryEvent -ErrorAction SilentlyContinue) {
            Write-MemoryEvent -Type "command_started" -Text $preview -Details ("Request " + $sequence) -CommandId ([string]$item.Id) -Sequence ([string]$sequence) | Out-Null
        }
        $script:active = $item
        [void]$gate.Set()

        Write-Host "Command #$sequence started. PID: $($process.Id)" -ForegroundColor Green

        return $true
    }
    catch {
        try {
            if ($job -ne [IntPtr]::Zero) {
                [void][ChatShellNative.Job]::Terminate($job, 1)
            }
        } catch {}

        try {
            if ($process -and -not $process.HasExited) {
                $process.WaitForExit(3000) | Out-Null
            }
        } catch {}

        try { if ($gate) { $gate.Dispose() } } catch {}
        try {
            if ($job -ne [IntPtr]::Zero) {
                [void][ChatShellNative.Job]::Close($job)
            }
        } catch {}
        try { if ($process) { $process.Dispose() } } catch {}
        try {
            Remove-Item -LiteralPath $tempFile -Force -ErrorAction SilentlyContinue
        } catch {}

        Send-Json $Response 500 @{
            ok = $false
            error = $_.Exception.Message
        }

        return $false
    }
}


# ---------- CHAT_SHELL_MEMORY_INTEGRATION_10 ----------
$script:memoryRoot = Join-Path $PSScriptRoot "Memory"
$script:archiveRoot = Join-Path $script:memoryRoot "Archive"
$script:eventRoot = Join-Path $script:memoryRoot "Logs"
$script:eventFile = Join-Path $script:eventRoot "Events.jsonl"
$script:decisionFile = Join-Path $script:memoryRoot "Decisions.jsonl"
$script:questionFile = Join-Path $script:memoryRoot "Questions.jsonl"
$script:archiveIndex = Join-Path $script:archiveRoot "index.json"
$script:continuityFile = Join-Path $script:memoryRoot "Continuity.json"
$script:bridgeSessionId = [guid]::NewGuid().ToString("N")

foreach ($folder in @($script:memoryRoot,$script:archiveRoot,$script:eventRoot)) {
    if (!(Test-Path -LiteralPath $folder)) {
        New-Item -ItemType Directory -Path $folder -Force | Out-Null
    }
}

function Add-JsonLine {
    param([string]$Path, $Object)
    $json = $Object | ConvertTo-Json -Depth 12 -Compress
    [IO.File]::AppendAllText(
        $Path,
        $json + [Environment]::NewLine,
        (New-Object System.Text.UTF8Encoding($false))
    )
}

function Write-MemoryEvent {
    param(
        [string]$Type,
        [string]$Text = "",
        [string]$Details = "",
        [string]$CommandId = "",
        [string]$Sequence = ""
    )

    $entry = [ordered]@{
        id = [guid]::NewGuid().ToString("N")
        timestamp = [DateTime]::UtcNow.ToString("o")
        type = $Type
        text = Protect-LogText $Text
        details = Protect-LogText $Details
        sessionId = $script:bridgeSessionId
    }

    if (-not [string]::IsNullOrWhiteSpace($CommandId)) {
        $entry.commandId = $CommandId
    }
    if (-not [string]::IsNullOrWhiteSpace($Sequence)) {
        $entry.sequence = $Sequence
    }

    Add-JsonLine -Path $script:eventFile -Object $entry

    if ($Type -eq "decision") {
        Add-JsonLine -Path $script:decisionFile -Object $entry
    }
    elseif ($Type -eq "question") {
        Add-JsonLine -Path $script:questionFile -Object $entry
    }

    return $entry
}

function Read-ArchiveIndex {
    if (!(Test-Path -LiteralPath $script:archiveIndex)) {
        return @()
    }
    try {
        $raw = [IO.File]::ReadAllText($script:archiveIndex, [Text.Encoding]::UTF8)
        if ([string]::IsNullOrWhiteSpace($raw)) { return @() }
        $data = ConvertFrom-Json $raw
        return @($data)
    }
    catch {
        return @()
    }
}

function Save-ArchiveEntry {
    param($Payload)

    $chatId = [string]$Payload.chatId
    if ($chatId -notmatch '^[a-zA-Z0-9_-]{1,120}$') {
        throw "Invalid conversation ID."
    }

    $title = [string]$Payload.title
    $url = [string]$Payload.url
    $messages = @($Payload.messages)

    if ($messages.Count -gt 500) {
        $messages = @($messages | Select-Object -Last 500)
    }

    $safeMessages = @()
    foreach ($message in $messages) {
        $role = [string]$message.role
        if ($role -notin @("user","assistant","system")) { continue }

        $text = [string]$message.text
        if ($text.Length -gt 30000) {
            $text = $text.Substring(0,30000)
        }
        if ([string]::IsNullOrWhiteSpace($text)) { continue }

        $safeMessages += [ordered]@{
            role = $role
            text = Protect-LogText $text
        }
    }

    $now = [DateTime]::UtcNow.ToString("o")
    $index = @(Read-ArchiveIndex)
    $old = $index | Where-Object { $_.id -eq $chatId } | Select-Object -First 1

    $created = $now
    if ($old -and $old.createdAt) { $created = $old.createdAt }

    $entry = [ordered]@{
        id = $chatId
        title = $(if ($title) { $title } else { "گفتگوی بدون عنوان" })
        url = $url
        createdAt = $created
        updatedAt = $now
        messageCount = $safeMessages.Count
        messages = $safeMessages
    }

    $file = Join-Path $script:archiveRoot ($chatId + ".json")
    $json = $entry | ConvertTo-Json -Depth 12
    [IO.File]::WriteAllText(
        $file,
        $json,
        (New-Object System.Text.UTF8Encoding($false))
    )

    $newIndex = @($index | Where-Object { $_.id -ne $chatId })
    $newIndex += [ordered]@{
        id = $chatId
        title = $entry.title
        url = $url
        createdAt = $created
        updatedAt = $now
        messageCount = $safeMessages.Count
    }

    $newIndex = @($newIndex | Sort-Object updatedAt -Descending | Select-Object -First 300)
    [IO.File]::WriteAllText(
        $script:archiveIndex,
        ($newIndex | ConvertTo-Json -Depth 8),
        (New-Object System.Text.UTF8Encoding($false))
    )

    Write-MemoryEvent -Type "conversation_saved" -Text $entry.title -Details $chatId | Out-Null

    return @{
        saved = $true
        id = $chatId
        messageCount = $safeMessages.Count
        updatedAt = $now
    }
}

function Get-ArchiveEntry {
    param([string]$Id)

    if ($Id -notmatch '^[a-zA-Z0-9_-]{1,120}$') {
        throw "Invalid archive ID."
    }

    $file = Join-Path $script:archiveRoot ($Id + ".json")
    if (!(Test-Path -LiteralPath $file)) {
        throw "Conversation archive not found."
    }

    return (ConvertFrom-Json ([IO.File]::ReadAllText($file,[Text.Encoding]::UTF8)))
}
# ---------- END CHAT_SHELL_MEMORY_INTEGRATION_10 ----------

# ---------- Start HTTP server ----------
$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://127.0.0.1:$port/")

try {
    $listener.Start()
}
catch {
    Write-Host "Could not start ChatShell: $($_.Exception.Message)" -ForegroundColor Red
    Read-Host "Press Enter to exit"
    exit
}

# ---------- Bridge lifecycle and interrupted-session recovery ----------
try {
    $openSessions = @{}

    if (Test-Path -LiteralPath $script:eventFile) {
        $eventLines = [IO.File]::ReadAllLines($script:eventFile)

        foreach ($eventLine in $eventLines) {
            if ([string]::IsNullOrWhiteSpace($eventLine)) { continue }

            try {
                $event = ConvertFrom-Json -InputObject $eventLine
                $sid = [string]$event.sessionId

                if ([string]::IsNullOrWhiteSpace($sid)) { continue }

                if ($event.type -eq "bridge_started") {
                    $openSessions[$sid] = $true
                }
                elseif ($event.type -eq "bridge_stopped") {
                    [void]$openSessions.Remove($sid)
                }
                elseif ($event.type -eq "bridge_recovered") {
                    $match = [regex]::Match(
                        [string]$event.details,
                        'Interrupted session:\s*([a-fA-F0-9]{32})'
                    )
                    if ($match.Success) {
                        [void]$openSessions.Remove($match.Groups[1].Value)
                    }
                }
            }
            catch {
                # Ignore malformed historical entries.
            }
        }
    }

    foreach ($previousSession in @($openSessions.Keys)) {
        Write-MemoryEvent `
            -Type "bridge_recovered" `
            -Text "A previous Bridge session ended without a recorded stop." `
            -Details ("Interrupted session: " + $previousSession) | Out-Null
    }

    Write-MemoryEvent `
        -Type "bridge_started" `
        -Text "ChatShell Bridge started." `
        -Details ("Version 1.0; Session " + $script:bridgeSessionId) | Out-Null
}
catch {
    Write-Warning ("Bridge lifecycle startup logging failed: " + $_.Exception.Message)
}
# ---------- END BRIDGE LIFECYCLE STARTUP ----------

Write-Host ""
Write-Host "====================================" -ForegroundColor Green
Write-Host "       ChatShell is RUNNING         " -ForegroundColor Green
Write-Host "       Version: 1.0                 " -ForegroundColor Green
Write-Host "       Live Manager Enabled         " -ForegroundColor Green
Write-Host "       Session Logger Enabled       " -ForegroundColor Green
Write-Host "       Project Memory Enabled       " -ForegroundColor Green
Write-Host "====================================" -ForegroundColor Green
Write-Host "Address: http://127.0.0.1:$port/"
Write-Host "Session Log: $logPath"
Write-Host "Project Memory: $memoryPath"
Write-Host "Keep this window open. Ctrl+C to stop."
Write-Host ""

$acceptTask = $listener.GetContextAsync()

try {
    while ($listener.IsListening) {

        # Monitor active command
        if ($script:active) {
            $item = $script:active

            if ($item.Process.HasExited) {
                [void][ChatShellNative.Job]::Terminate($item.Job, 0)

                if (Wait-JobEmpty -Item $item -Seconds 10) {
                    $code = $item.Process.ExitCode
                    $state = if ($code -eq 0) { "completed" } else { "failed" }

                    Finish-Active -Item $item -ExitCode $code -State $state
                    $script:active = $null

                    Write-Host "Command #$($item.Sequence) completed. Exit: $code" -ForegroundColor Green
                }
            }
            elseif ((([DateTime]::UtcNow - $item.Started).TotalSeconds) -ge $script:commandTimeoutSeconds) {
                if (Stop-Active -Item $item -ExitCode 124 -Reason "Execution stopped: $($script:commandTimeoutSeconds)-second timeout." -State "timed_out") {
                    $script:active = $null
                    Write-Host "Command timed out and process tree stopped." -ForegroundColor Yellow
                }
            }
        }

        if (-not $acceptTask.IsCompleted) {
            Start-Sleep -Milliseconds 40
            continue
        }

        $context = $acceptTask.GetAwaiter().GetResult()
        $acceptTask = $listener.GetContextAsync()

        $request = $context.Request
        $response = $context.Response

        $response.Headers["Access-Control-Allow-Origin"] = "*"
        $response.Headers["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS"
        $response.Headers["Access-Control-Allow-Headers"] = "Content-Type, X-ChatShell-Token"
        $response.Headers["Cache-Control"] = "no-store"

        if ($request.HttpMethod -eq "OPTIONS") {
            $response.StatusCode = 204
            $response.Close()
            continue
        }

        $path = $request.Url.AbsolutePath

        if ($request.HttpMethod -eq "GET" -and $path -eq "/health") {
            Send-Json $response 200 @{
                status = "ready"
                app = "ChatShell"
                version = "1.0"
                busy = [bool]($null -ne $script:active)
                lastRequestNumber = $script:requestCounter
                memory = $true
            }
            continue
        }

        if (-not (Test-Authorized $request)) {
            Send-Json $response 401 @{ ok = $false; error = "Unauthorized" }
            continue
        }


        # ---------- UIVISION_BRIDGE_START ----------
        if ($request.HttpMethod -eq "POST" -and $path -eq "/uivision/start") {
            try {
                $hostScript = Join-Path $PSScriptRoot "tools\UiVisionMcpHost.js"

                if (-not (Test-Path -LiteralPath $hostScript)) {
                    Send-Json $response 500 @{ ok = $false; error = "UiVisionMcpHost.js not found"; }
                    continue
                }

                try {
                    $health = Invoke-RestMethod -Uri "http://127.0.0.1:8766/health" -TimeoutSec 2
                    if ($health.ready -eq $true) {
                        Send-Json $response 200 @{ ok = $true; alreadyRunning = $true; ready = $true; }
                    }
                    else {
                        Send-Json $response 503 @{ ok = $false; error = "Ui.Vision host is responding but not ready"; }
                    }
                    continue
                }
                catch {
                    # Host health endpoint is not responding; check whether its port is occupied.
                }

                $listener = @(Get-NetTCPConnection -LocalPort 8766 -State Listen -ErrorAction SilentlyContinue)
                if ($listener.Count -gt 0) {
                    Send-Json $response 409 @{ ok = $false; error = "Port 8766 is occupied by another process"; }
                    continue
                }

                $node = Get-Command "node.exe" -ErrorAction Stop
                Start-Process -FilePath $node.Source `
                    -ArgumentList ('"{0}"' -f $hostScript) `
                    -WorkingDirectory (Split-Path -Parent $hostScript) `
                    -WindowStyle Hidden | Out-Null

                $ready = $false
                for ($attempt = 0; $attempt -lt 15; $attempt++) {
                    Start-Sleep -Seconds 1
                    try {
                        $health = Invoke-RestMethod -Uri "http://127.0.0.1:8766/health" -TimeoutSec 2
                        if ($health.ready -eq $true) {
                            $ready = $true
                            break
                        }
                    }
                    catch {}
                }

                if ($ready) {
                    Send-Json $response 200 @{ ok = $true; started = $true; ready = $true; }
                }
                else {
                    Send-Json $response 504 @{ ok = $false; error = "Ui.Vision host did not become ready within 15 seconds"; }
                }
            }
            catch {
                Send-Json $response 500 @{ ok = $false; error = $_.Exception.Message; }
            }
            continue
        }
        # ---------- END UIVISION_BRIDGE_START ----------
        # ---------- CHAT_SHELL_MEMORY_REPORT_10 ----------
        if ($request.HttpMethod -eq "GET" -and $path -eq "/memory/report") {
            try {
                $readJsonl = {
                    param($filePath, $groupField)

                    $valid = New-Object System.Collections.Generic.List[object]
                    $groups = @{}
                    $invalid = 0
                    $blank = 0

                    if (Test-Path -LiteralPath $filePath) {
                        $allLines = [IO.File]::ReadAllLines(
                            $filePath,
                            [Text.Encoding]::UTF8
                        )

                        foreach ($line in $allLines) {
                            if ([string]::IsNullOrWhiteSpace($line)) {
                                $blank++
                                continue
                            }

                            try {
                                $record = ConvertFrom-Json -InputObject $line -ErrorAction Stop
                                $valid.Add($record)

                                $groupValue = [string]$record.$groupField
                                if ([string]::IsNullOrWhiteSpace($groupValue)) {
                                    $groupValue = "(نامشخص)"
                                }

                                if (!$groups.ContainsKey($groupValue)) {
                                    $groups[$groupValue] = 0
                                }
                                $groups[$groupValue]++
                            }
                            catch {
                                $invalid++
                            }
                        }

                        return @{
                            exists = $true
                            path = $filePath
                            bytes = (Get-Item -LiteralPath $filePath).Length
                            total = $allLines.Count
                            valid = $valid.Count
                            invalid = $invalid
                            blank = $blank
                            groups = $groups
                            recent = @($valid | Select-Object -Last 8)
                        }
                    }

                    return @{
                        exists = $false
                        path = $filePath
                        bytes = 0
                        total = 0
                        valid = 0
                        invalid = 0
                        blank = 0
                        groups = @{}
                        recent = @()
                    }
                }

                $masterFile = Join-Path $PSScriptRoot "Memory\MASTER-EVENTS.jsonl"
                $eventsFile = Join-Path $PSScriptRoot "Memory\Logs\Events.jsonl"

                $masterReport = & $readJsonl $masterFile "state"
                $eventsReport = & $readJsonl $eventsFile "type"

                $sessionSet = @{}
                if (Test-Path -LiteralPath $eventsFile) {
                    foreach ($line in [IO.File]::ReadAllLines(
                        $eventsFile,
                        [Text.Encoding]::UTF8
                    )) {
                        if ([string]::IsNullOrWhiteSpace($line)) { continue }
                        try {
                            $ev = ConvertFrom-Json -InputObject $line -ErrorAction Stop
                            if (![string]::IsNullOrWhiteSpace([string]$ev.sessionId)) {
                                $sessionSet[[string]$ev.sessionId] = $true
                            }
                        } catch {}
                    }
                }

                Send-Json $response 200 @{
                    ok = $true
                    generatedAt = (Get-Date).ToString("o")
                    master = $masterReport
                    events = $eventsReport
                    sessionCount = $sessionSet.Count
                }
            }
            catch {
                Send-Json $response 500 @{
                    ok = $false
                    error = $_.Exception.Message
                }
            }
            continue
        }
        # ---------- END CHAT_SHELL_MEMORY_REPORT_10 ----------
        # ---------- CHAT_SHELL_ARCHIVE_ENDPOINTS_10 ----------
        if ($request.HttpMethod -eq "GET" -and $path -eq "/archive/list") {
            Send-Json $response 200 @{
                ok = $true
                items = @(Read-ArchiveIndex)
            }
            continue
        }

        if ($request.HttpMethod -eq "GET" -and $path -eq "/archive/get") {
            try {
                $archiveId = [string]$request.QueryString["id"]
                $entry = Get-ArchiveEntry $archiveId
                Send-Json $response 200 @{ ok = $true; item = $entry }
            }
            catch {
                Send-Json $response 404 @{ ok = $false; error = $_.Exception.Message }
            }
            continue
        }

        if ($request.HttpMethod -eq "POST" -and $path -eq "/archive/save") {
            try {
                $payload = Read-JsonPayload $request
                $saved = Save-ArchiveEntry $payload
                Send-Json $response 200 (@{ ok = $true } + $saved)
            }
            catch {
                Send-Json $response 400 @{ ok = $false; error = $_.Exception.Message }
            }
            continue
        }

        if ($request.HttpMethod -eq "POST" -and $path -eq "/memory/event") {
            try {
                $payload = Read-JsonPayload $request
                $type = [string]$payload.type
                if ($type -notin @("question","decision","error","progress","note")) {
                    throw "Unsupported event type."
                }

                $entry = Write-MemoryEvent `
                    -Type $type `
                    -Text ([string]$payload.text) `
                    -Details ([string]$payload.details)

                Send-Json $response 200 @{ ok = $true; event = $entry }
            }
            catch {
                Send-Json $response 400 @{ ok = $false; error = $_.Exception.Message }
            }
            continue
        }

        if ($request.HttpMethod -eq "GET" -and $path -eq "/memory/search") {
            try {
                $query = [string]$request.QueryString["q"]
                if ([string]::IsNullOrWhiteSpace($query)) {
                    throw "Search query is empty."
                }

                $searchFiles = @(
                    (Join-Path $PSScriptRoot "PROJECT-DIRECTORY-MAP.txt"),
                    (Join-Path $PSScriptRoot "PROJECT-TREE-MAP.txt"),
                    (Join-Path $docsPath "MASTER-TECHNICAL-MAP.md"),
                    (Join-Path $docsPath "ChatShell-Intelligence-and-Continuity.md"),
                    (Join-Path $docsPath "Project-Memory.md"),
                    (Join-Path $docsPath "AI-Working-Notes.md"),
                    (Join-Path $docsPath "AI-Requirements.md")
                )

                $hits = @()
                foreach ($filePath in $searchFiles) {
                    if (!(Test-Path -LiteralPath $filePath)) { continue }
                    $lines = Get-Content -LiteralPath $filePath -ErrorAction SilentlyContinue
                    for ($i=0; $i -lt $lines.Count; $i++) {
                        if ($lines[$i] -like "*$query*") {
                            $hits += [ordered]@{
                                file = [IO.Path]::GetFileName($filePath)
                                line = $i + 1
                                text = [string]$lines[$i]
                            }
                            if ($hits.Count -ge 40) { break }
                        }
                    }
                    if ($hits.Count -ge 40) { break }
                }

                Send-Json $response 200 @{
                    ok = $true
                    query = $query
                    count = $hits.Count
                    results = @($hits)
                }
            }
            catch {
                Send-Json $response 400 @{ ok = $false; error = $_.Exception.Message }
            }
            continue
        }
        # ---------- END CHAT_SHELL_ARCHIVE_ENDPOINTS_10 ----------

            # ChatShell 1.0 - Combined Project Context
            if ($request.HttpMethod -eq "GET" -and $path -eq "/memory/full") {
                $contextFiles = @(
                    @{ Name = "PROJECT MEMORY"; Path = (Join-Path $docsPath "Project-Memory.md") },
                    @{ Name = "WORKING MAP"; Path = (Join-Path $docsPath "AI-Working-Notes.md") },
                    @{ Name = "REQUIREMENTS"; Path = (Join-Path $docsPath "AI-Requirements.md") }
                )

                $contextParts = @()
                foreach ($entry in $contextFiles) {
                    if (Test-Path -LiteralPath $entry.Path) {
                        $body = Get-Content -LiteralPath $entry.Path -Raw
                        $contextParts += "===== $($entry.Name) =====`r`n$body"
                    }
                }

                $combinedContext = $contextParts -join "`r`n`r`n"
                Send-Json $response 200 @{
                    ok = $true
                    memory = $combinedContext
                    content = $combinedContext
                    source = "ChatShell 1.0 Persistent Project Context"
                }
                continue
            }


        # ---------- Project Memory: GET ----------
        if ($request.HttpMethod -eq "GET" -and $path -eq "/memory") {
            try {
                if (-not (Test-Path -LiteralPath $memoryPath)) {
                    throw "Project memory file was not found."
                }

                $memoryContent = [IO.File]::ReadAllText(
                    $memoryPath,
                    [Text.Encoding]::UTF8
                )

                Send-Json $response 200 @{
                    ok = $true
                    content = $memoryContent
                    length = $memoryContent.Length
                    file = "Docs/Project-Memory.md"
                }
            }
            catch {
                Send-Json $response 500 @{
                    ok = $false
                    error = $_.Exception.Message
                }
            }

            continue
        }

        # ---------- Project Memory: SAVE ----------
        if ($request.HttpMethod -eq "POST" -and $path -eq "/memory/save") {
            try {
                $payload = Read-JsonPayload $request
                $content = [string]$payload.content

                if ([string]::IsNullOrWhiteSpace($content)) {
                    throw "Memory content is empty."
                }

                if ($content.Length -gt $script:maxMemoryChars) {
                    throw "Memory is too large. Maximum is $($script:maxMemoryChars) characters."
                }

                $encoding = New-Object System.Text.UTF8Encoding($true)

                [IO.File]::WriteAllText(
                    $memoryPath,
                    $content,
                    $encoding
                )

                Send-Json $response 200 @{
                    ok = $true
                    saved = $true
                    length = $content.Length
                    file = "Docs/Project-Memory.md"
                }

                Write-Host "Project memory saved." -ForegroundColor Green
            }
            catch {
                Send-Json $response 400 @{
                    ok = $false
                    error = $_.Exception.Message
                }
            }

            continue
        }

        
        # ---------- ChatShell Project Summary Memory ----------
        $memoryFolder = Join-Path $PSScriptRoot "Memory"
        $backupFolder = Join-Path $memoryFolder "Backups"
        $knowledgePath = Join-Path $memoryFolder "PROJECT-SUMMARIES.jsonl"

        if ($request.HttpMethod -eq "POST" -and $path -eq "/memory/knowledge/add") {
            try {
                $payload = Read-JsonPayload $request
                $rawContent = [string]$payload.content

                if ([string]::IsNullOrWhiteSpace($rawContent)) {
                    throw "بسته حافظه خالی است."
                }

                $matches = [regex]::Matches(
                    $rawContent,
                    '(?s)⟦CHAT_SHELL_MEMORY_START⟧(.*?)⟦CHAT_SHELL_MEMORY_END⟧'
                )

                if ($matches.Count -eq 0) {
                    throw "نشانگرهای شروع و پایان بسته حافظه پیدا نشدند؛ چیزی ذخیره نشد."
                }

                # The newest complete package in the supplied assistant message wins.
                $summary = [string]$matches[$matches.Count - 1].Groups[1].Value
                $summary = $summary.Trim()

                if ([string]::IsNullOrWhiteSpace($summary)) {
                    throw "محتوای داخل نشانگرهای حافظه خالی است."
                }
                if ($summary.Length -gt 30000) {
                    throw "بسته حافظه بیش از 30000 کاراکتر است."
                }

                New-Item -ItemType Directory -Path $memoryFolder -Force | Out-Null

                $sha = [Security.Cryptography.SHA256]::Create()
                try {
                    $bytes = [Text.Encoding]::UTF8.GetBytes($summary)
                    $hash = [BitConverter]::ToString(
                        $sha.ComputeHash($bytes)
                    ).Replace("-", "").ToLowerInvariant()
                }
                finally {
                    $sha.Dispose()
                }

                $known = @{}
                if (Test-Path -LiteralPath $knowledgePath) {
                    foreach ($line in [IO.File]::ReadAllLines($knowledgePath, [Text.Encoding]::UTF8)) {
                        if ([string]::IsNullOrWhiteSpace($line)) { continue }
                        try {
                            $old = ConvertFrom-Json -InputObject $line -ErrorAction Stop
                            if ($old.hash) { $known[[string]$old.hash] = $true }
                        } catch {}
                    }
                }

                if ($known.ContainsKey($hash)) {
                    Send-Json $response 200 @{
                        ok = $true
                        added = $false
                        duplicate = $true
                        length = $summary.Length
                        total = $known.Count
                        file = "Memory/PROJECT-SUMMARIES.jsonl"
                    }
                    continue
                }

                $record = [ordered]@{
                    hash = $hash
                    content = Protect-LogText $summary
                    savedAt = [DateTime]::UtcNow.ToString("o")
                }
                $json = $record | ConvertTo-Json -Depth 5 -Compress
                [IO.File]::AppendAllText(
                    $knowledgePath,
                    $json + "`r`n",
                    (New-Object System.Text.UTF8Encoding($false))
                )

                Send-Json $response 200 @{
                    ok = $true
                    added = $true
                    duplicate = $false
                    length = $summary.Length
                    total = ($known.Count + 1)
                    file = "Memory/PROJECT-SUMMARIES.jsonl"
                }
            }
            catch {
                Send-Json $response 400 @{
                    ok = $false
                    error = $_.Exception.Message
                }
            }
            continue
        }

        if ($request.HttpMethod -eq "GET" -and $path -eq "/memory/knowledge/read") {
            try {
                $stored = New-Object System.Collections.Generic.List[object]
                if (Test-Path -LiteralPath $knowledgePath) {
                    foreach ($line in [IO.File]::ReadAllLines($knowledgePath, [Text.Encoding]::UTF8)) {
                        if ([string]::IsNullOrWhiteSpace($line)) { continue }
                        try {
                            $entry = ConvertFrom-Json -InputObject $line -ErrorAction Stop
                            if (![string]::IsNullOrWhiteSpace([string]$entry.content)) {
                                $stored.Add([ordered]@{
                                    content = [string]$entry.content
                                    savedAt = [string]$entry.savedAt
                                })
                            }
                        } catch {}
                    }
                }

                Send-Json $response 200 @{
                    ok = $true
                    summaries = @($stored.ToArray())
                    count = $stored.Count
                    file = "Memory/PROJECT-SUMMARIES.jsonl"
                }
            }
            catch {
                Send-Json $response 500 @{
                    ok = $false
                    error = $_.Exception.Message
                }
            }
            continue
        }

        if ($request.HttpMethod -eq "GET" -and $path -eq "/memory/knowledge/backups") {
            try {
                $items = @()
                if (Test-Path -LiteralPath $backupFolder) {
                    $items = @(
                        Get-ChildItem -LiteralPath $backupFolder -File -Filter "Project-Summaries-*.jsonl" |
                        Where-Object { $_.Name -match '^Project-Summaries-\d{8}-\d{6}-\d{3}\.jsonl$' } |
                        Sort-Object LastWriteTime -Descending |
                        Select-Object -First 50 |
                        ForEach-Object {
                            [ordered]@{
                                id = $_.Name
                                createdAt = $_.LastWriteTime.ToString("yyyy-MM-dd HH:mm:ss")
                                bytes = $_.Length
                            }
                        }
                    )
                }
                Send-Json $response 200 @{ ok = $true; items = $items; count = $items.Count }
            }
            catch {
                Send-Json $response 500 @{ ok = $false; error = $_.Exception.Message }
            }
            continue
        }

        if ($request.HttpMethod -eq "POST" -and $path -eq "/memory/knowledge/backup") {
            try {
                if (!(Test-Path -LiteralPath $knowledgePath)) {
                    throw "هنوز بسته‌ای در حافظه وجود ندارد."
                }
                New-Item -ItemType Directory -Path $backupFolder -Force | Out-Null
                $backupName = "Project-Summaries-" + (Get-Date -Format "yyyyMMdd-HHmmss-fff") + ".jsonl"
                $backupFile = Join-Path $backupFolder $backupName
                Copy-Item -LiteralPath $knowledgePath -Destination $backupFile -Force
                Send-Json $response 200 @{
                    ok = $true
                    backupId = $backupName
                    bytes = (Get-Item -LiteralPath $backupFile).Length
                }
            }
            catch {
                Send-Json $response 400 @{ ok = $false; error = $_.Exception.Message }
            }
            continue
        }

        if ($request.HttpMethod -eq "POST" -and $path -eq "/memory/knowledge/restore") {
            try {
                $payload = Read-JsonPayload $request
                $backupId = [string]$payload.backupId
                if ($backupId -notmatch '^Project-Summaries-\d{8}-\d{6}-\d{3}\.jsonl$') {
                    throw "شناسه پشتیبان معتبر نیست."
                }
                $backupFile = Join-Path $backupFolder $backupId
                if (!(Test-Path -LiteralPath $backupFile -PathType Leaf)) {
                    throw "فایل پشتیبان پیدا نشد."
                }

                # Validate the selected backup before replacing anything.
                $backupLines = [IO.File]::ReadAllLines($backupFile, [Text.Encoding]::UTF8)
                foreach ($line in $backupLines) {
                    if ([string]::IsNullOrWhiteSpace($line)) { continue }
                    $entry = ConvertFrom-Json -InputObject $line -ErrorAction Stop
                    if ([string]::IsNullOrWhiteSpace([string]$entry.content)) {
                        throw "پشتیبان دارای رکورد نامعتبر است؛ بازیابی انجام نشد."
                    }
                }

                New-Item -ItemType Directory -Path $memoryFolder -Force | Out-Null
                if (Test-Path -LiteralPath $knowledgePath) {
                    New-Item -ItemType Directory -Path $backupFolder -Force | Out-Null
                    $safetyName = "Project-Summaries-PreRestore-" + (Get-Date -Format "yyyyMMdd-HHmmss-fff") + ".jsonl"
                    Copy-Item -LiteralPath $knowledgePath -Destination (Join-Path $backupFolder $safetyName) -Force
                }
                Copy-Item -LiteralPath $backupFile -Destination $knowledgePath -Force
                Send-Json $response 200 @{
                    ok = $true
                    restored = $true
                    backupId = $backupId
                    count = $backupLines.Count
                }
            }
            catch {
                Send-Json $response 400 @{ ok = $false; error = $_.Exception.Message }
            }
            continue
        }

        if ($request.HttpMethod -eq "POST" -and $path -eq "/memory/knowledge/clear") {
            try {
                $payload = Read-JsonPayload $request
                if ([string]$payload.confirm -cne "CLEAR_PROJECT_MEMORY") {
                    throw "تأیید پاک‌سازی دریافت نشد."
                }
                if (Test-Path -LiteralPath $knowledgePath) {
                    Remove-Item -LiteralPath $knowledgePath -Force
                }
                Send-Json $response 200 @{
                    ok = $true
                    cleared = $true
                    backupsPreserved = $true
                    logsPreserved = $true
                }
            }
            catch {
                Send-Json $response 400 @{ ok = $false; error = $_.Exception.Message }
            }
            continue
        }
        # ---------- END ChatShell Project Summary Memory ----------

        # ---------- Status ----------
        if ($request.HttpMethod -eq "GET" -and $path -eq "/status") {
            if ($script:active) {
                $item = $script:active

                Send-Json $response 200 @{
                    busy = $true
                    id = $item.Id
                    requestNumber = $item.Sequence
                    pid = $item.Process.Id
                    command = $item.CommandPreview
                    startedAt = $item.Started.ToString("o")
                    elapsedSeconds = [Math]::Round(([DateTime]::UtcNow - $item.Started).TotalSeconds, 2)
                    stdoutLength = $item.Capture.Stdout.Length
                    stderrLength = $item.Capture.Stderr.Length
                }
            }
            else {
                Send-Json $response 200 @{
                    busy = $false
                    id = $null
                    pid = $null
                    elapsedSeconds = 0
                    lastRequestNumber = $script:requestCounter
                }
            }

            continue
        }

        # ---------- Live Output ----------
        if ($request.HttpMethod -eq "GET" -and $path -eq "/output") {
            if ($script:active) {
                Send-Json $response 200 @{
                    busy = $true
                    id = $script:active.Id
                    requestNumber = $script:active.Sequence
                    stdout = $script:active.Capture.Stdout
                    stderr = $script:active.Capture.Stderr
                }
            }
            else {
                Send-Json $response 200 @{
                    busy = $false
                    stdout = ""
                    stderr = ""
                }
            }

            continue
        }

        # ---------- History ----------
        if ($request.HttpMethod -eq "GET" -and $path -eq "/history") {
            Send-Json $response 200 @{
                items = @($script:history.ToArray())
            }
            continue
        }

        # ---------- Cancel ----------
        if ($request.HttpMethod -eq "POST" -and $path -eq "/cancel") {
            if (-not $script:active) {
                Send-Json $response 200 @{
                    ok = $true
                    canceled = $false
                    message = "No active command."
                }
                continue
            }

            $old = $script:active

            if (Stop-Active -Item $old -ExitCode 125 -Reason "Canceled by user." -State "canceled") {
                $script:active = $null

                Send-Json $response 200 @{
                    ok = $true
                    canceled = $true
                    id = $old.Id
                    requestNumber = $old.Sequence
                }

                Write-Host "Command canceled by user." -ForegroundColor Yellow
            }
            else {
                Send-Json $response 503 @{
                    ok = $false
                    canceled = $false
                    error = "Process tree could not be fully stopped."
                }
            }

            continue
        }

        # ---------- Run ----------
        if ($request.HttpMethod -ne "POST" -or $path -ne "/run") {
            Send-Json $response 404 @{ ok = $false; error = "Not found" }
            continue
        }

        try {
            $payload = Read-JsonPayload $request
            $command = [string]$payload.command

            if ([string]::IsNullOrWhiteSpace($command)) {
                throw "No command received."
            }

            if ($command.Length -gt $script:maxCommandChars) {
                throw "Command is too long. Maximum command size is $($script:maxCommandChars) characters."
            }
        }
        catch {
            Send-Json $response 400 @{
                ok = $false
                error = $_.Exception.Message
            }
            continue
        }

        # Stop previous command before starting another.
        if ($script:active) {
            $old = $script:active

            if (Stop-Active -Item $old -ExitCode 125 -Reason "Canceled by a newer command." -State "superseded") {
                $script:active = $null
                Write-Host "Previous command stopped before new command." -ForegroundColor Yellow
            }
            else {
                Send-Json $response 503 @{
                    ok = $false
                    error = "Previous command could not be fully stopped. New command was not started."
                }
                continue
            }
        }

        [void](Start-Command -Command $command -Response $response)
    }
}
finally {
    try {
    if ($script:active) {
        $item = $script:active
        [void][ChatShellNative.Job]::Terminate($item.Job, 125)

        if (Wait-JobEmpty -Item $item -Seconds 10) {
            Finish-Active -Item $item -ExitCode 125 -State "server_stopped" -Message "ChatShell server stopped."
        }

        $script:active = $null
    }

    if ($listener.IsListening) {
        $listener.Stop()
    }

    $listener.Close()

        }
    finally {
        try {
            Write-MemoryEvent `
                -Type "bridge_stopped" `
                -Text "ChatShell Bridge stopped gracefully." `
                -Details ("Session " + $script:bridgeSessionId) | Out-Null
        }
        catch {
            Write-Warning ("Bridge stop logging failed: " + $_.Exception.Message)
        }
    }
Write-Host "ChatShell stopped." -ForegroundColor Yellow
}

