# ChatShell Memory Edition - Master Technical Map

Generated: 2026-12-13 03:48:47
Project root: %USERPROFILE%\Desktop\ChatShell-1.0-Memory
Main project: %USERPROFILE%\Desktop\ChatShell
Main project is READ ONLY.

## Project inventory

- **Start-ChatShell.ps1**
  - Size: 36371 bytes
  - SHA256: F51C39351704E799440770C992EDFEFB7E172C26D5E61C655CE39360BB8C6A03
  - Modified: 2026-12-13 03:14:09
- **extension\manifest.json**
  - Size: 522 bytes
  - SHA256: 4872691BCAD4C2480E655A6FF9F9FF405CC1AA37000C54E9824DA9C83C6AC0CF
  - Modified: 2026-12-13 03:14:09
- **extension\background.js**
  - Size: 2394 bytes
  - SHA256: 9D681854D7DA1F10C3D9344D68B07801C4EDFBE90F2D287D88779A071E159F8B
  - Modified: 2026-12-13 03:14:09
- **extension\content.js**
  - Size: 31239 bytes
  - SHA256: 180039A5C866C47E28F6EFF177C82BE709C40F2FCC3C23326F79717C4A4F778D
  - Modified: 2026-12-13 03:14:09
- **Docs\Project-Memory.md**
  - Size: 3427 bytes
  - SHA256: 2877554AF2613BFC1E90ADE8713737EDBBD3C515C2C422375F5277648BB06E30
  - Modified: 2026-12-13 03:14:09
- **Docs\AI-Requirements.md**
  - Size: 1520 bytes
  - SHA256: C0C6AEDDAE0A6A432932291171CF8C0D319F700A2A4FBA24125A248AA9BD99AD
  - Modified: 2026-12-13 03:14:09
- **Docs\AI-Working-Notes.md**
  - Size: 17345 bytes
  - SHA256: A5793625B3B56D29FFF5ABB6F4CDBF1FDAB13D6E2919D021B5931F57A3683CA6
  - Modified: 2026-12-13 02:32:18
- **Docs\ChatShell-Architecture.md**
  - Size: 11334 bytes
  - SHA256: CEF02C4CEC62017ADB5B51BE58B014C1AF786E6FF6C0FD7F8A8E720425FC04C1
  - Modified: 2026-12-11 02:13:52
- **Docs\ChatShell-Development-Log.md**
  - Size: 5378 bytes
  - SHA256: 54384634DCB5179942E92F3A934DC944AEFC70EB72841B70580237191A62B179
  - Modified: 2026-12-11 02:13:52
- [NOT FOUND] Docs\Project-Tree-Map.txt

## Detected versions

- Extension version: 1.0.0
- Manifest name: ChatShell
- Bridge version detected: 0.9
- Bridge version detected: 0.9

## Detected Bridge routes

- /cancel
- /health
- /history
- /memory
- /memory/full
- /memory/save
- /output
- /run
- /status

## Architecture and source snapshots

The following sections contain the actual local source at generation time.
This file is a local reference snapshot, not an automatically loaded AI memory.

## SOURCE: Start-ChatShell.ps1

SHA256: F51C39351704E799440770C992EDFEFB7E172C26D5E61C655CE39360BB8C6A03

~~~
# ==========================================
# ChatShell - Local PowerShell Bridge
# Version 0.9 - Persistent Project Memory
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
        "ChatShell Session Log - Version 0.9`r`n",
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
- Project folder: %USERPROFILE%\Desktop\ChatShell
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
}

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

Write-Host ""
Write-Host "====================================" -ForegroundColor Green
Write-Host "       ChatShell is RUNNING         " -ForegroundColor Green
Write-Host "       Version: 0.9                 " -ForegroundColor Green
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
                version = "0.9"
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

    Write-Host "ChatShell stopped." -ForegroundColor Yellow
}

~~~

## SOURCE: extension\manifest.json

SHA256: 4872691BCAD4C2480E655A6FF9F9FF405CC1AA37000C54E9824DA9C83C6AC0CF

~~~
{
  "manifest_version": 3,
  "name": "ChatShell",
  "version": "1.0.0",
  "description": "PowerShell bridge for ChatGPT",
  "permissions": [
    "activeTab",
    "clipboardWrite"
  ],
  "host_permissions": [
    "http://127.0.0.1:8765/*"
  ],
  "background": {
    "service_worker": "background.js"
  },
  "content_scripts": [
    {
      "matches": [
        "https://chatgpt.com/*",
        "https://chat.openai.com/*"
      ],
      "js": [
        "content.js"
      ],
      "run_at": "document_idle"
    }
  ]
}

~~~

## SOURCE: extension\background.js

SHA256: 9D681854D7DA1F10C3D9344D68B07801C4EDFBE90F2D287D88779A071E159F8B

~~~
// ==========================================
// ChatShell Extension - Background Bridge
// Version 0.8.0 - Persistent Project Memory
// ==========================================

"use strict";

const CHAT_SHELL_URL = "http://127.0.0.1:8765";

const ALLOWED_PATHS = new Set([
    "/run",
    "/status",
    "/output",
    "/history",
    "/cancel",
    "/memory",
    "/memory/full",
    "/memory/save"
]);

const ALLOWED_METHODS = new Set(["GET", "POST"]);

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (!message || message.type !== "CHAT_SHELL_API") {
        return false;
    }

    (async () => {
        try {
            const token = String(message.token || "").trim();

            if (!token) {
                throw new Error("ChatShell token is missing.");
            }

            const path = String(message.path || "");

            if (!ALLOWED_PATHS.has(path)) {
                throw new Error("Unsupported ChatShell endpoint.");
            }

            const method = String(message.method || "GET").toUpperCase();

            if (!ALLOWED_METHODS.has(method)) {
                throw new Error("Unsupported HTTP method.");
            }

            const options = {
                method,
                headers: {
                    "X-ChatShell-Token": token,
                    "Content-Type": "application/json"
                },
                cache: "no-store"
            };

            if (method === "POST") {
                options.body = JSON.stringify(message.body || {});
            }

            const response = await fetch(
                CHAT_SHELL_URL + path,
                options
            );

            let data;

            try {
                data = await response.json();
            } catch (_) {
                data = {
                    error: "Invalid response from ChatShell."
                };
            }

            if (!response.ok) {
                throw new Error(
                    data.error || ("ChatShell HTTP error: " + response.status)
                );
            }

            sendResponse({
                ok: true,
                data
            });

        } catch (error) {
            sendResponse({
                ok: false,
                error: String(error.message || error)
            });
        }
    })();

    return true;
});

~~~

## SOURCE: extension\content.js

SHA256: 180039A5C866C47E28F6EFF177C82BE709C40F2FCC3C23326F79717C4A4F778D

~~~
// ==========================================
// ChatShell Extension - Content UI
// Version 0.8.0
// Persistent Project Memory
// Based on 0.7.8
// ==========================================

(() => {
    if (window.__chatShellLoaded080) return;
    window.__chatShellLoaded080 = true;

    const STYLE_ID = "chatshell-style-078";
    const TOOLBAR_CLASS = "cs078-toolbar";
    const PANEL_CLASS = "cs078-panel";
    const UNIT_CLASS = "cs078-code-unit";

    const TXT = {
        token: "ØªÙˆÚ©Ù† ChatShell Ø±Ø§ ÙˆØ§Ø±Ø¯ Ú©Ù†:",
        noToken: "ØªÙˆÚ©Ù† ChatShell ÙˆØ§Ø±Ø¯ Ù†Ø´Ø¯.",
        ready: "Ø¢Ù…Ø§Ø¯Ù‡",
        run: "Ø§Ø¬Ø±Ø§ Ø¯Ø± ÙˆÛŒÙ†Ø¯ÙˆØ²",
        copy: "Ú©Ù¾ÛŒ Ø®Ø±ÙˆØ¬ÛŒ",
        send: "Ø§Ø±Ø³Ø§Ù„ Ø®Ø±ÙˆØ¬ÛŒ Ø¨Ù‡ Ú†Øª",
        stop: "ØªÙˆÙ‚Ù",
        retry: "ØªÙ„Ø§Ø´ Ù…Ø¬Ø¯Ø¯",
        details: "Ù†Ù…Ø§ÛŒØ´ Ø®Ø±ÙˆØ¬ÛŒ Ùˆ Ø¬Ø²Ø¦ÛŒØ§Øª ÙØ±Ù…Ø§Ù†",
        noOutput: "Ù‡Ù†ÙˆØ² Ø®Ø±ÙˆØ¬ÛŒâ€ŒØ§ÛŒ Ø¯Ø±ÛŒØ§ÙØª Ù†Ø´Ø¯Ù‡ Ø§Ø³Øª.",
        starting: "Ø¯Ø± Ø­Ø§Ù„ Ø´Ø±ÙˆØ¹ ÙØ±Ù…Ø§Ù†...",
        running: "Ø¯Ø± Ø­Ø§Ù„ Ø§Ø¬Ø±Ø§",
        stopped: "ÙØ±Ù…Ø§Ù† Ù…ØªÙˆÙ‚Ù Ø´Ø¯",
        copied: "Ø®Ø±ÙˆØ¬ÛŒ ChatShell Ø¨Ø§ Ù…ÙˆÙÙ‚ÛŒØª Ú©Ù¾ÛŒ Ø´Ø¯.",
        inserted: "Ø®Ø±ÙˆØ¬ÛŒ ChatShell Ø¨Ù‡ Ú©Ø§Ø¯Ø± Ù¾ÛŒØ§Ù… Ù…Ù†ØªÙ‚Ù„ Ø´Ø¯Ø› Ø®ÙˆØ¯Øª Ø¯Ú©Ù…Ù‡ Ø§Ø±Ø³Ø§Ù„ Ø±Ø§ Ø¨Ø²Ù†.",
        empty: "Ú©Ø¯ Ø®Ø§Ù„ÛŒ Ø§Ø³Øª.",
        busy: "ÛŒÚ© ÙØ±Ù…Ø§Ù† Ø¯ÛŒÚ¯Ø± Ø¯Ø± Ø­Ø§Ù„ Ø§Ø¬Ø±Ø§Ø³Øª.",
        progress: "Ù¾ÛŒØ´Ø±ÙØª Ú¯Ø²Ø§Ø±Ø´â€ŒØ´Ø¯Ù‡:",
        indeterminate: "Ø¯Ø± Ø­Ø§Ù„ Ø§Ø¬Ø±Ø§Ø› Ø¯Ø±ØµØ¯ ÙˆØ§Ù‚Ø¹ÛŒ Ø§Ø¹Ù„Ø§Ù… Ù†Ø´Ø¯Ù‡",
        noProgress: "Ø¹Ù…Ù„ÛŒØ§Øª Ù¾Ø§ÛŒØ§Ù† ÛŒØ§ÙØªØ› Ø¯Ø±ØµØ¯ÛŒ Ú¯Ø²Ø§Ø±Ø´ Ù†Ø´Ø¯Ù‡ Ø¨ÙˆØ¯",
        outputWait: "Ø¯Ø± Ø§Ù†ØªØ¸Ø§Ø± Ø®Ø±ÙˆØ¬ÛŒ...",
        stopWait: "Ø¯Ø± Ø­Ø§Ù„ ØªÙˆÙ‚Ù ÙØ±Ù…Ø§Ù†...",
        stopSent: "Ø¯Ø±Ø®ÙˆØ§Ø³Øª ØªÙˆÙ‚Ù Ø§Ø±Ø³Ø§Ù„ Ø´Ø¯.",
        pid: "PID:",
        time: "Ø²Ù…Ø§Ù†:",
        error: "Ø®Ø·Ø§:",
        exit: "Ú©Ø¯ Ø®Ø±ÙˆØ¬:",
        success: "Ø§Ø¬Ø±Ø§ÛŒ Ù…ÙˆÙÙ‚",
        noComposer: "Ú©Ø§Ø¯Ø± Ù¾ÛŒØ§Ù… ChatGPT Ù¾ÛŒØ¯Ø§ Ù†Ø´Ø¯.",
        noResult: "Ù‡Ù†ÙˆØ² Ø®Ø±ÙˆØ¬ÛŒ ÙˆØ§Ù‚Ø¹ÛŒ Ø§Ø² Ø§Ø¬Ø±Ø§ÛŒ ChatShell Ø¯Ø±ÛŒØ§ÙØª Ù†Ø´Ø¯Ù‡ Ø§Ø³Øª."
    };

    let token = sessionStorage.getItem("chatshell_token") || "";
    let activeRun = null;

    // ---------- Persistent Project Memory ----------
    const MEMORY_MARKER = "[CHAT SHELL PROJECT MEMORY]";
    let memoryRoute = location.pathname;
    let memoryAttempted = false;
    let memoryLoading = false;

    function isNewChatRoute() {
        const path = location.pathname.replace(/\/+$/, "") || "/";
        return path === "/" || path === "/c/new";
    }

    function getComposer() {
        return document.querySelector("#prompt-textarea") ||
            document.querySelector('[contenteditable="true"]') ||
            document.querySelector("textarea");
    }

    function getComposerText(composer) {
        if (!composer) return "";

        if (
            composer.tagName === "TEXTAREA" ||
            composer.tagName === "INPUT"
        ) {
            return String(composer.value || "").trim();
        }

        return String(
            composer.innerText || composer.textContent || ""
        ).trim();
    }

    async function checkNewChatMemory() {
        const currentPath = location.pathname;

        if (currentPath !== memoryRoute) {
            memoryRoute = currentPath;

            if (!isNewChatRoute()) {
                memoryAttempted = false;
                memoryLoading = false;
                return;
            }

            memoryAttempted = false;
            memoryLoading = false;
        }

        if (!isNewChatRoute()) return;
        if (memoryAttempted || memoryLoading) return;

        const composer = getComposer();

        if (!composer) return;

        // Never overwrite a message already typed by the user.
        if (getComposerText(composer)) {
            memoryAttempted = true;
            return;
        }

        memoryLoading = true;

        try {
            const result = await api("/memory/full");

            if (!isNewChatRoute()) return;

            const latestComposer = getComposer();

            if (!latestComposer || getComposerText(latestComposer)) {
                memoryAttempted = true;
                return;
            }

            const memory = String(result.content || "").trim();

            if (!memory) {
                memoryAttempted = true;
                return;
            }

            const message =
                MEMORY_MARKER +
                "\nØ§ÛŒÙ† Ù…ØªÙ†ØŒ Ø­Ø§ÙØ¸Ù‡ Ù¾Ø±ÙˆÚ˜Ù‡ ChatShell Ø§Ø² ÙØ§ÛŒÙ„ Ù…Ø­Ù„ÛŒ Ø§Ø³Øª. " +
                "Ø¢Ù† Ø±Ø§ Ø¨Ù‡â€ŒØ¹Ù†ÙˆØ§Ù† Ø²Ù…ÛŒÙ†Ù‡ Ù¾Ø±ÙˆÚ˜Ù‡ Ø¯Ø± Ù†Ø¸Ø± Ø¨Ú¯ÛŒØ± Ùˆ Ù…Ù†ØªØ¸Ø± Ø¯Ø±Ø®ÙˆØ§Ø³Øª Ú©Ø§Ø±Ø¨Ø± Ø¨Ù…Ø§Ù†.\n\n" +
                memory;

            insertIntoComposer(message);
            memoryAttempted = true;

            console.info("ChatShell: Project memory inserted. Not sent.");
        } catch (error) {
            console.warn("ChatShell memory:", error.message);
            // Do not repeatedly prompt for the token or retry on every mutation.
            memoryAttempted = true;
        } finally {
            memoryLoading = false;
        }
    }

    // ---------- Token ----------
    function getToken() {
        if (token) return token;

        const value = prompt(TXT.token);

        if (!value || !value.trim()) {
            throw new Error(TXT.noToken);
        }

        token = value.trim();
        sessionStorage.setItem("chatshell_token", token);

        return token;
    }

    // ---------- API ----------
    function api(path, method = "GET", body = {}) {
        return new Promise((resolve, reject) => {
            let currentToken;

            try {
                currentToken = getToken();
            } catch (error) {
                reject(error);
                return;
            }

            chrome.runtime.sendMessage({
                type: "CHAT_SHELL_API",
                path,
                method,
                body,
                token: currentToken
            }, response => {
                if (chrome.runtime.lastError) {
                    reject(new Error(chrome.runtime.lastError.message));
                    return;
                }

                if (!response || !response.ok) {
                    reject(new Error(
                        response?.error || "No response from ChatShell."
                    ));
                    return;
                }

                resolve(response.data);
            });
        });
    }

    // ---------- Styles ----------
    function addStyles() {
        if (document.getElementById(STYLE_ID)) return;

        const style = document.createElement("style");
        style.id = STYLE_ID;

        style.textContent = `
            .${UNIT_CLASS} {
                display: block !important;
                width: 100% !important;
                max-width: 100% !important;
                min-width: 0 !important;
                flex: 0 0 100% !important;
                align-self: stretch !important;
                clear: both !important;
                float: none !important;
                box-sizing: border-box !important;
                direction: rtl !important;
            }

            .cs078-code-scroll {
                display: block !important;
                width: 100% !important;
                max-width: 100% !important;
                min-width: 0 !important;
                max-height: 420px !important;
                overflow: auto !important;
                overscroll-behavior: contain !important;
                border-radius: 8px !important;
                box-sizing: border-box !important;
            }

            .cs078-code-scroll > pre {
                display: block !important;
                width: 100% !important;
                max-width: 100% !important;
                min-width: 0 !important;
                max-height: none !important;
                overflow: visible !important;
                box-sizing: border-box !important;
                margin-top: 0 !important;
            }

            .${TOOLBAR_CLASS} {
                display: flex !important;
                flex-wrap: wrap !important;
                gap: 7px !important;
                align-items: center !important;
                justify-content: flex-start !important;
                width: 100% !important;
                max-width: 100% !important;
                min-width: 0 !important;
                box-sizing: border-box !important;
                margin: 8px 0 5px !important;
                padding: 7px !important;
                border: 1px solid var(--border-light, #777) !important;
                border-radius: 9px !important;
                background: var(--main-surface-secondary, #292929) !important;
                direction: rtl !important;
                position: static !important;
                float: none !important;
            }

            .${TOOLBAR_CLASS} button {
                border: 0 !important;
                border-radius: 7px !important;
                padding: 8px 13px !important;
                color: #fff !important;
                font-family: Tahoma, Arial, sans-serif !important;
                font-size: 13px !important;
                font-weight: 600 !important;
                cursor: pointer !important;
                line-height: 1.7 !important;
                white-space: nowrap !important;
                direction: rtl !important;
                unicode-bidi: isolate !important;
            }

            .${TOOLBAR_CLASS} button:hover {
                opacity: .86 !important;
            }

            .${TOOLBAR_CLASS} button:disabled {
                opacity: .45 !important;
                cursor: wait !important;
            }

            .cs078-run { background: #176b43 !important; }
            .cs078-copy { background: #315b91 !important; }
            .cs078-send { background: #75539b !important; }

            .${PANEL_CLASS} {
                display: block !important;
                width: 100% !important;
                max-width: 100% !important;
                min-width: 0 !important;
                box-sizing: border-box !important;
                margin: 5px 0 12px !important;
                padding: 11px !important;
                border: 1px solid var(--border-light, #777) !important;
                border-radius: 9px !important;
                background: var(--main-surface-secondary, #292929) !important;
                color: var(--text-primary, #eee) !important;
                direction: rtl !important;
                position: static !important;
                float: none !important;
                font-family: Tahoma, Arial, sans-serif !important;
                font-size: 13px !important;
                line-height: 1.8 !important;
            }

            .cs078-panel-head {
                display: flex;
                flex-wrap: wrap;
                align-items: center;
                justify-content: space-between;
                gap: 8px;
                margin-bottom: 9px;
            }

            .cs078-status {
                font-weight: 600;
                overflow-wrap: anywhere;
            }

            .cs078-meta {
                display: flex;
                flex-wrap: wrap;
                gap: 12px;
                color: var(--text-secondary, #aaa);
                font-size: 11px;
            }

            .cs078-progress-track {
                width: 100%;
                height: 9px;
                overflow: hidden;
                border-radius: 20px;
                background: rgba(130,130,130,.28);
                margin: 8px 0 5px;
            }

            .cs078-progress-fill {
                width: 0%;
                height: 100%;
                border-radius: inherit;
                background: #16a36a;
                transition: width .2s ease;
            }

            .cs078-indeterminate {
                width: 35% !important;
                background: linear-gradient(90deg,#176b43,#54d69b,#176b43);
                animation: cs078-move 1.25s ease-in-out infinite;
            }

            @keyframes cs078-move {
                0% { transform: translateX(190%); }
                100% { transform: translateX(-290%); }
            }

            .cs078-progress-label {
                color: var(--text-secondary, #aaa);
                font-size: 11px;
            }

            .cs078-actions {
                display: flex;
                flex-wrap: wrap;
                gap: 7px;
                margin-top: 10px;
            }

            .cs078-actions button {
                border: 1px solid rgba(150,150,150,.45);
                border-radius: 6px;
                padding: 6px 11px;
                color: var(--text-primary, #eee);
                background: var(--main-surface, #383838);
                cursor: pointer;
                font-family: Tahoma, Arial, sans-serif;
                font-size: 12px;
                line-height: 1.7;
            }

            .cs078-actions button:disabled {
                opacity: .4;
                cursor: not-allowed;
            }

            .cs078-stop {
                background: #873333 !important;
                color: white !important;
            }

            .cs078-retry {
                background: #315b91 !important;
                color: white !important;
            }

            .cs078-details {
                margin-top: 10px;
                border-top: 1px solid rgba(140,140,140,.3);
                padding-top: 8px;
                font-size: 11px;
            }

            .cs078-details summary {
                cursor: pointer;
                user-select: none;
            }

            .cs078-output {
                max-height: 220px;
                overflow: auto;
                margin: 8px 0 0;
                padding: 9px;
                border-radius: 6px;
                background: rgba(0,0,0,.28);
                color: var(--text-primary, #eee);
                direction: ltr;
                text-align: left;
                white-space: pre-wrap;
                overflow-wrap: anywhere;
                font: 11px/1.5 Consolas, monospace;
            }

            @media (prefers-reduced-motion: reduce) {
                .cs078-indeterminate { animation: none; }
            }
        `;

        document.head.appendChild(style);
    }

    // ---------- Helpers ----------
    function formatTime(seconds) {
        const value = Math.max(0, Math.floor(Number(seconds) || 0));
        const minutes = Math.floor(value / 60);
        const remaining = value % 60;

        return String(minutes).padStart(2, "0") + ":" +
            String(remaining).padStart(2, "0");
    }

    function createButton(label, className, action) {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = label;
        button.className = className;

        button.addEventListener("click", async event => {
            event.preventDefault();
            event.stopPropagation();

            if (button.disabled) return;

            try {
                await action(button);
            } catch (error) {
                console.error("ChatShell:", error);
            }
        });

        return button;
    }

    function setPanelStatus(panel, message) {
        panel.elements.status.textContent = message;
    }

    function setProgress(panel, percent) {
        const fill = panel.elements.progressFill;
        const label = panel.elements.progressLabel;

        if (Number.isFinite(percent)) {
            const safe = Math.max(0, Math.min(100, percent));
            fill.classList.remove("cs078-indeterminate");
            fill.style.width = safe + "%";
            label.textContent = TXT.progress + " " + safe + "%";
        } else {
            fill.classList.add("cs078-indeterminate");
            fill.style.width = "35%";
            label.textContent = TXT.indeterminate;
        }
    }

    function extractProgress(output) {
        const expression = /COPY_PROGRESS:\s*(\d{1,3})%/g;
        let match;
        let latest = null;

        while ((match = expression.exec(output)) !== null) {
            latest = Math.max(0, Math.min(100, Number(match[1])));
        }

        return latest;
    }

    // ---------- Panel ----------
    function createPanel() {
        const panel = document.createElement("section");
        panel.className = PANEL_CLASS;

        const head = document.createElement("div");
        head.className = "cs078-panel-head";

        const status = document.createElement("span");
        status.className = "cs078-status";
        status.textContent = TXT.ready;

        const meta = document.createElement("div");
        meta.className = "cs078-meta";

        const pid = document.createElement("span");
        pid.textContent = TXT.pid + " â€”";

        const elapsed = document.createElement("span");
        elapsed.textContent = TXT.time + " 00:00";

        meta.append(pid, elapsed);
        head.append(status, meta);

        const progressTrack = document.createElement("div");
        progressTrack.className = "cs078-progress-track";

        const progressFill = document.createElement("div");
        progressFill.className = "cs078-progress-fill";
        progressTrack.appendChild(progressFill);

        const progressLabel = document.createElement("div");
        progressLabel.className = "cs078-progress-label";
        progressLabel.textContent = TXT.ready;

        const actions = document.createElement("div");
        actions.className = "cs078-actions";

        const stop = document.createElement("button");
        stop.type = "button";
        stop.className = "cs078-stop";
        stop.textContent = TXT.stop;
        stop.disabled = true;

        const retry = document.createElement("button");
        retry.type = "button";
        retry.className = "cs078-retry";
        retry.textContent = TXT.retry;
        retry.disabled = true;

        actions.append(stop, retry);

        const details = document.createElement("details");
        details.className = "cs078-details";

        const summary = document.createElement("summary");
        summary.textContent = TXT.details;

        const output = document.createElement("pre");
        output.className = "cs078-output";
        output.textContent = TXT.noOutput;

        details.append(summary, output);

        panel.append(head, progressTrack, progressLabel, actions, details);

        panel.elements = {
            status,
            pid,
            elapsed,
            progressFill,
            progressLabel,
            stop,
            retry,
            details,
            output
        };

        return panel;
    }

    // ---------- Composer ----------
    function insertIntoComposer(text) {
        const composer = getComposer();

        if (!composer) {
            throw new Error(TXT.noComposer);
        }

        composer.focus();

        if (
            composer.tagName === "TEXTAREA" ||
            composer.tagName === "INPUT"
        ) {
            const prototype = Object.getPrototypeOf(composer);
            const setter = Object.getOwnPropertyDescriptor(
                prototype,
                "value"
            )?.set;

            if (setter) setter.call(composer, text);
            else composer.value = text;

            composer.dispatchEvent(new Event("input", { bubbles: true }));
            composer.dispatchEvent(new Event("change", { bubbles: true }));
            return;
        }

        const inserted = document.execCommand("insertText", false, text);

        if (!inserted) {
            composer.textContent = text;
            composer.dispatchEvent(new InputEvent("input", {
                bubbles: true,
                inputType: "insertText",
                data: text
            }));
        }
    }

    // ---------- Clipboard ----------
    async function copyText(text) {
        if (navigator.clipboard?.writeText) {
            await navigator.clipboard.writeText(text);
            return;
        }

        const area = document.createElement("textarea");
        area.value = text;
        area.style.position = "absolute";
        area.style.left = "-10000px";
        area.style.top = "0";

        document.body.appendChild(area);
        area.select();

        const success = document.execCommand("copy");
        area.remove();

        if (!success) {
            throw new Error("Copy failed.");
        }
    }

    // ---------- Output Reader ----------
    function getExecutionOutput(panel) {
        const output = panel.elements.output.textContent || "";
        const result = output.trim();

        if (
            !result ||
            result === TXT.noOutput ||
            result === TXT.outputWait
        ) {
            throw new Error(TXT.noResult);
        }

        return result;
    }

    // ---------- Monitoring ----------
    async function pollRun(run) {
        if (activeRun !== run || run.polling) return;

        run.polling = true;

        try {
            const [status, output] = await Promise.all([
                api("/status"),
                api("/output")
            ]);

            if (activeRun !== run) return;

            const stdout = output.stdout || "";
            const stderr = output.stderr || "";
            const combined = stdout +
                (stderr ? "\n[STDERR]\n" + stderr : "");

            if (combined.trim()) {
                run.lastOutput = combined;
                run.panel.elements.output.textContent = combined;
            }

            const percent = extractProgress(combined);
            setProgress(run.panel, percent);

            if (status.pid) {
                run.panel.elements.pid.textContent =
                    TXT.pid + " " + status.pid;
            }

            run.panel.elements.elapsed.textContent =
                TXT.time + " " + formatTime(status.elapsedSeconds);

            if (status.busy && !run.cancelRequested) {
                setPanelStatus(run.panel, TXT.running);
            }
        } catch (error) {
            if (activeRun === run && !run.cancelRequested) {
                setPanelStatus(
                    run.panel,
                    TXT.error + " " + error.message
                );
            }
        } finally {
            run.polling = false;
        }
    }

    // ---------- Run ----------
    async function runCommand(command, runButton, panel) {
        if (activeRun) {
            panel.style.display = "block";
            setPanelStatus(panel, TXT.busy);
            return;
        }

        if (!command.trim()) {
            panel.style.display = "block";
            setPanelStatus(panel, TXT.empty);
            return;
        }

        const run = {
            command,
            runButton,
            panel,
            timer: null,
            polling: false,
            cancelRequested: false,
            lastOutput: ""
        };

        activeRun = run;
        panel.style.display = "block";

        runButton.disabled = true;
        panel.elements.stop.disabled = false;
        panel.elements.retry.disabled = true;
        panel.elements.details.open = false;
        panel.elements.output.textContent = TXT.outputWait;
        panel.elements.pid.textContent = TXT.pid + " ...";
        panel.elements.elapsed.textContent = TXT.time + " 00:00";

        setPanelStatus(panel, TXT.starting);
        setProgress(panel, null);

        run.timer = setInterval(() => {
            pollRun(run);
        }, 1200);

        try {
            const result = await api("/run", "POST", { command });

            if (activeRun !== run) return;

            const stdout = result.stdout || "";
            const stderr = result.stderr || "";
            const combined = stdout +
                (stderr ? "\n[STDERR]\n" + stderr : "");

            run.lastOutput = combined;

            panel.elements.output.textContent =
                combined || JSON.stringify(result, null, 2);

            const exitCode = result.exitCode ??
                result.exit_code ??
                "?";

            if (Number(exitCode) === 0) {
                setPanelStatus(
                    panel,
                    TXT.success + " Â· " + TXT.exit + " 0"
                );
            } else if (run.cancelRequested) {
                setPanelStatus(
                    panel,
                    TXT.stopped + " Â· " + TXT.exit + " " + exitCode
                );
            } else {
                setPanelStatus(panel, TXT.exit + " " + exitCode);
            }

            const finalProgress = extractProgress(combined);

            if (finalProgress !== null) {
                setProgress(panel, finalProgress);
            } else {
                panel.elements.progressFill.classList.remove(
                    "cs078-indeterminate"
                );
                panel.elements.progressFill.style.width = "0%";
                panel.elements.progressLabel.textContent = TXT.noProgress;
            }
        } catch (error) {
            if (activeRun === run) {
                setPanelStatus(
                    panel,
                    TXT.error + " " + error.message
                );

                panel.elements.output.textContent =
                    error.stack || error.message;
            }
        } finally {
            if (run.timer) clearInterval(run.timer);

            if (activeRun === run) {
                activeRun = null;
            }

            runButton.disabled = false;
            panel.elements.stop.disabled = true;
            panel.elements.retry.disabled = false;
        }
    }

    // ---------- Stop ----------
    async function stopRun(panel) {
        const run = activeRun;

        if (!run || run.panel !== panel) return;

        run.cancelRequested = true;
        panel.elements.stop.disabled = true;
        setPanelStatus(panel, TXT.stopWait);

        try {
            await api("/cancel", "POST", {});
            setPanelStatus(panel, TXT.stopSent);
        } catch (error) {
            setPanelStatus(
                panel,
                TXT.error + " " + error.message
            );
            panel.elements.stop.disabled = false;
        }
    }

    // ---------- Toolbar ----------
    function addToolbar(pre) {
        if (pre.dataset.cs078Ready === "1") return;

        const code = pre.querySelector("code") || pre;
        const toolbar = document.createElement("div");
        toolbar.className = TOOLBAR_CLASS;

        const panel = createPanel();

        const run = createButton(
            TXT.run,
            "cs078-run",
            async button => {
                await runCommand(code.innerText, button, panel);
            }
        );

        const copy = createButton(
            TXT.copy,
            "cs078-copy",
            async () => {
                const result = getExecutionOutput(panel);
                await copyText(result);

                panel.style.display = "block";
                setPanelStatus(panel, TXT.copied);
            }
        );

        const send = createButton(
            TXT.send,
            "cs078-send",
            async () => {
                const result = getExecutionOutput(panel);
                insertIntoComposer(result);

                panel.style.display = "block";
                setPanelStatus(panel, TXT.inserted);
            }
        );

        toolbar.append(run, copy, send);

        panel.elements.stop.addEventListener("click", () => {
            stopRun(panel);
        });

        panel.elements.retry.addEventListener("click", () => {
            run.click();
        });

        const unit = document.createElement("div");
        unit.className = UNIT_CLASS;

        const parent = pre.parentNode;
        if (!parent) return;

        const codeScroll = document.createElement("div");
        codeScroll.className = "cs078-code-scroll";

        parent.insertBefore(unit, pre);
        codeScroll.appendChild(pre);

        unit.append(toolbar, panel, codeScroll);

        pre.dataset.cs078Ready = "1";
    }

    // ---------- Page scan ----------
    function scanPage() {
        if (!document.body) return;

        addStyles();

        document.querySelectorAll("pre").forEach(pre => {
            if (
                pre.closest("." + PANEL_CLASS) ||
                pre.dataset.cs078Ready === "1"
            ) {
                return;
            }

            addToolbar(pre);
        });

        checkNewChatMemory();
    }

    // ---------- SPA Navigation ----------
    function watchNavigation() {
        const originalPushState = history.pushState;
        const originalReplaceState = history.replaceState;

        history.pushState = function () {
            const result = originalPushState.apply(this, arguments);
            setTimeout(scanPage, 300);
            return result;
        };

        history.replaceState = function () {
            const result = originalReplaceState.apply(this, arguments);
            setTimeout(scanPage, 300);
            return result;
        };

        window.addEventListener("popstate", () => {
            setTimeout(scanPage, 300);
        });
    }

    // ---------- Start ----------
    function start() {
        scanPage();
        watchNavigation();

        const observer = new MutationObserver(() => {
            scanPage();
        });

        observer.observe(document.body, {
            childList: true,
            subtree: true
        });
    }

    if (document.readyState === "loading") {
        document.addEventListener(
            "DOMContentLoaded",
            start,
            { once: true }
        );
    } else {
        start();
    }
})();

~~~

## SOURCE: Docs\Project-Memory.md

SHA256: 2877554AF2613BFC1E90ADE8713737EDBBD3C515C2C422375F5277648BB06E30

~~~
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
- Project folder: %USERPROFILE%\Desktop\ChatShell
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
## ChatShell 1.0 - Persistent Context Edition
- Separate test installation: ChatShell-1.0-Memory.
- Shared authentication token with the original installation.
- Combined context endpoint: GET /memory/full.
- Context sources: Project-Memory.md, AI-Working-Notes.md, AI-Requirements.md.
- The extension requests combined context for a new conversation.
- Context is inserted into the composer; the user must send it manually.
- No automatic command execution.
- Conversation archive and branch tree are planned requirements, not yet verified features.
- Original ChatShell folder must remain untouched.

~~~

## SOURCE: Docs\AI-Requirements.md

SHA256: C0C6AEDDAE0A6A432932291171CF8C0D319F700A2A4FBA24125A248AA9BD99AD

~~~
# ChatShell 1.0 - Requirements

## Memory and conversation architecture
R01 - Stable toolbar.
R02 - Command management panel.
R03 - Detect new chat and show a temporary notification.
R04 - Archive conversations locally.
R05 - Conversation branch browser at upper-left.
R06 - Allow toolbar movement by mouse.
R07 - Lock and unlock toolbar position.
R08 - Display conversation tree.
R09 - Select one or multiple previous conversations.
R10 - Continue a conversation or use selected conversations as context.
R11 - Docs/Projects project memory folder.
R12 - Docs/Chats conversation archive folder.
R13 - Project-Memory.md primary memory.
R14 - Memory-Registry.json conversation and project index.
R15 - Session-Log.txt event log.
R16 - Unique ID for every conversation.
R17 - Parent conversation relationship.
R18 - Project relationship for every conversation.
R19 - Parent context transfers to a new child chat by default.
R20 - Other conversations enter active context only by explicit user selection.

## Context safety rules
- Archive conversations without loading all history into every new chat.
- Parent context is the default context for a child conversation.
- Never send a prompt automatically.
- Never execute a command without user approval.
- Keep project memory, working map and requirements distinct.
- Preserve the previous working version for rollback.

## Implementation status
The combined context endpoint is being added.
Conversation archiving and branch-tree behavior remain implementation tasks.

~~~

## SOURCE: Docs\AI-Working-Notes.md

SHA256: A5793625B3B56D29FFF5ABB6F4CDBF1FDAB13D6E2919D021B5931F57A3683CA6

~~~
# ChatShell - AI Working Notes

## Purpose
Compact technical memory for continuing development across ChatGPT conversations.
This file is an index and analysis record, not a replacement for source code.

## Project Location
%USERPROFILE%\Desktop\ChatShell

## Working Rules
- Never modify source files before inspecting their current contents.
- Record findings with exact file names and version numbers.
- Distinguish verified facts from assumptions.
- Record dependencies between files.
- Keep summaries concise and useful for future development.
- Update this file after every significant inspection or modification.
- Never assume an old analysis still matches a changed source file.

## Project Architecture
Pending detailed verification.

## Source File Map
| File | Responsibility | Version | Inspection Status |
|---|---|---|---|
| Start-ChatShell.ps1 | Local PowerShell bridge | Unknown/current | Pending |
| extension/background.js | Browser extension background bridge | Unknown/current | Pending |
| extension/content.js | ChatGPT page interface | Unknown/current | Pending |
| extension/manifest.json | Extension configuration | Unknown/current | Pending |
| Modules/ChatShell.Inspection.psm1 | UI inspection functions | Unknown/current | Pending |
| Modules/ChatShell.VisualAutomation.psm1 | Visual automation functions | Unknown/current | Pending |

## Dependencies
Pending verification.

## Current Development Goals
- ChatShell version 1.0
- Stable toolbar positioning
- Persian interface and RTL support
- Reliable command status and output panel
- Safe stop, retry and shutdown controls
- Persistent project memory
- Evidence-based desktop automation

## Verified Findings
No detailed source inspection recorded yet.

## Known Problems
Pending verification.

## Decisions
Pending.

## Change History
- Initial working-notes file created.
===== START-CHAT SHELL STRUCTURE =====
File: %USERPROFILE%\Desktop\ChatShell\Start-ChatShell.ps1
Lines: 1109
Characters: 35221
SHA256: B082D9DD870AA4A060C11F52B42A9EA87846407E60104038DC3B9BE7434AF6C6

FUNCTIONS:
Add-History
Finish-Active
Protect-LogText
Read-JsonPayload
Send-Json
Start-Command
Stop-Active
Test-Authorized
Wait-JobEmpty
Write-SessionLog

API ROUTES:
/cancel
/health
/history
/memory
/memory/save
/output
/run
/status

MODULE IMPORTS:

ASSIGNED VARIABLES:
$acceptTask
$active
$body
$bytes
$capture
$captureLimit
$code
$command
$commandTimeoutSeconds
$content
$context
$count
$displayStdout
$docsPath
$duration
$encoding
$ended
$entry
$ErrorActionPreference
$existingLog
$gate
$gateName
$gateScript
$history
$initialMemory
$item
$job
$json
$listener
$logEntry
$logPath
$matches
$maxCommandChars
$maxMemoryChars
$maxRequestChars
$memoryContent
$memoryPath
$number
$old
$OutputEncoding
$path
$patterns
$payload
$port
$preview
$process
$ProgressPreference
$psi
$reader
$report
$request
$requestCounter
$response
$responseStderr
$responseStderrLimit
$responseStdout
$responseStdoutLimit
$rng
$safe
$safeText
$scriptBody
$sequence
$state
$statusTime
$stderr
$stdout
$tempFile
$token
$tokenPath
$utf8
$utf8Bom
$watch
===== END STRUCTURE =====

## Start-ChatShell.ps1 - Location Index
SHA256: B082D9DD870AA4A060C11F52B42A9EA87846407E60104038DC3B9BE7434AF6C6
Generated: 2026-12-13 02:24:19

### Function locations
- Line 161: Protect-LogText
- Line 181: Write-SessionLog
- Line 390: Send-Json
- Line 407: Test-Authorized
- Line 412: Read-JsonPayload
- Line 443: Wait-JobEmpty
- Line 460: Add-History
- Line 495: Finish-Active
- Line 631: Stop-Active
- Line 646: Start-Command

### HTTP route references
- /cancel: lines 1009
- /health: lines 861
- /history: lines 1001
- /memory: lines 879
- /memory/save: lines 908
- /output: lines 979
- /run: lines 1045
- /status: lines 949

### Important structural statements
- Line 449: while ($watch.Elapsed.TotalSeconds -lt $Seconds) {
- Line 491: while ($script:history.Count -gt 30) {
- Line 810: while ($listener.IsListening) {
- Line 127: try {
- Line 185: try {
- Line 305: try {
- Line 393: try {
- Line 404: try { $Response.Close() } catch {}
- Line 426: try {
- Line 508: try {
- Line 612: try {
- Line 621: try { $Item.Gate.Dispose() } catch {}
- Line 622: try { [ChatShellNative.Job]::Close($Item.Job) | Out-Null } catch {}
- Line 623: try { $Item.Process.Dispose() } catch {}
- Line 624: try {
- Line 658: try {
- Line 748: try {
- Line 754: try {
- Line 760: try { if ($gate) { $gate.Dispose() } } catch {}
- Line 761: try {
- Line 766: try { if ($process) { $process.Dispose() } } catch {}
- Line 767: try {
- Line 784: try {
- Line 809: try {
- Line 880: try {
- Line 909: try {
- Line 1050: try {
- Line 140: catch {}
- Line 195: catch {
- Line 403: catch {
- Line 611: catch {
- Line 747: catch {
- Line 787: catch {
- Line 897: catch {
- Line 938: catch {
- Line 1062: catch {
- Line 317: finally {
- Line 429: finally {
- Line 620: finally {
- Line 1090: finally {
- Line 781: $listener = New-Object System.Net.HttpListener
- Line 10: $port = 8765
- Line 14: $memoryPath = Join-Path $docsPath "Project-Memory.md"
- Line 11: $tokenPath = Join-Path $PSScriptRoot "chatshell.token"

## Start-ChatShell.ps1 - Function Dependency Map
SHA256: B082D9DD870AA4A060C11F52B42A9EA87846407E60104038DC3B9BE7434AF6C6
Generated: 2026-12-13 02:25:03

### Protect-LogText
Lines: 161-180
Parameters: $Text
Commands/calls: None detected

### Write-SessionLog
Lines: 182-198
Parameters: $Text
Commands/calls: New-Object, Protect-LogText, Write-Host

### Send-Json
Lines: 390-406
Parameters: $Response, $Status, $Data
Commands/calls: ConvertTo-Json

### Test-Authorized
Lines: 408-411
Parameters: $Request
Commands/calls: None detected

### Read-JsonPayload
Lines: 413-442
Parameters: $Request
Commands/calls: ConvertFrom-Json, New-Object

### Wait-JobEmpty
Lines: 444-459
Parameters: $Item, $Seconds
Commands/calls: Start-Sleep

### Add-History
Lines: 461-494
Parameters: $Item, $ExitCode, $State, $Stdout, $Stderr, $Report
Commands/calls: None detected

### Finish-Active
Lines: 496-630
Parameters: $Item, $ExitCode, $State, $Message
Commands/calls: Add-History, Out-Null, Remove-Item, Send-Json, Test-Path, Write-SessionLog

### Stop-Active
Lines: 632-643
Parameters: $Item, $ExitCode, $Reason, $State
Commands/calls: Finish-Active, Wait-JobEmpty

### Start-Command
Lines: 646-778
Parameters: $Command, $Response
Commands/calls: Join-Path, New-Object, Out-Null, Remove-Item, Send-Json, Write-Host


## Start-ChatShell.ps1 - Request Flow Structure
SHA256: B082D9DD870AA4A060C11F52B42A9EA87846407E60104038DC3B9BE7434AF6C6
Generated: 2026-12-13 02:25:38

### WHILE LOOPS
- Lines 449-456: $watch.Elapsed.TotalSeconds -lt $Seconds
- Lines 491-493: $script:history.Count -gt 30
- Lines 810-1088: $listener.IsListening

## Complete Project File Inventory
Generated: 2026-12-13 02:28:02
Project: %USERPROFILE%\Desktop\ChatShell
File count: 20

### Docs\AI-Working-Notes.md
Lines: 261 | Bytes: 6956
SHA256: 3F36902C35EA4B910CD60277C0EFC34956364C0440A355D5A088BB6395643D21

### Docs\ChatShell-Architecture.md
Lines: 156 | Bytes: 11334
SHA256: CEF02C4CEC62017ADB5B51BE58B014C1AF786E6FF6C0FD7F8A8E720425FC04C1

### Docs\ChatShell-Development-Log.md
Lines: 74 | Bytes: 5378
SHA256: 54384634DCB5179942E92F3A934DC944AEFC70EB72841B70580237191A62B179

### Docs\ChatShell-Knowledge-Pack-v1.md
Lines: 221 | Bytes: 17747
SHA256: B9917D0507D879139C765A05C4D964B2C02EB873040A13969398E96D34C289D2

### Docs\ChatShell-Project-Continuity.md
Lines: 103 | Bytes: 8106
SHA256: 6FDC0E6BEF05A8FC26B679610BF1F64C0F8D62BC415CD6DE19A0FF185817969B

### Docs\Project-Memory.md
Lines: 62 | Bytes: 2823
SHA256: 1043CB652143884C5D474E6092EBABED96D036C12A2E80AFC57047317AC67C9A

### extension\background.js
Lines: 75 | Bytes: 2368
SHA256: FB07E751302EC1CA445257CEF3E6082B7A3B12E9AB08A7AF4A4D70CCA4406272

### extension\backup-0.7.3-20261212-205621\background.js
Lines: 70 | Bytes: 2353
SHA256: A49D507FDB1E3695382309DF05EC4BD7DE8F059EFF71A2973F86D344A6849F27

### extension\backup-0.7.3-20261212-205621\content.js
Lines: 612 | Bytes: 23667
SHA256: C63AED0D490A485B47BF1577EC7597D2C0E290F07654F7B634BD21ABEE2105AA

### extension\backup-0.7.3-20261212-205621\manifest.json
Lines: 28 | Bytes: 548
SHA256: 7AD93B73BE3D2468662C7E13CF4E6F8F53F3F1488A6582BA392E85FAD02A3C95

### extension\content.js
Lines: 803 | Bytes: 30073
SHA256: C80352B7D6AF980165912AC9A0F681B8BDDCF0C517B48363EB0B9AB0ECFD0DE8

### extension\content-old.js  چپ به راست 2\content.js
Lines: 258 | Bytes: 11152
SHA256: BAC9DDDDAB3EAA5DD206675E6C6489A47125493210B0671AA0CBC255AEA639A1

### extension\content-old.js  چپ به راست 3\content.js
Lines: 259 | Bytes: 11048
SHA256: 9E4558652FA26A77C9CBC879D9B9EDABBF5BD67F92B7A1A8A02689ACDF74F6C9

### extension\content-old.js  چپ به راست\content.js
Lines: 239 | Bytes: 9798
SHA256: 8C4C3D12DBB3A7D38186029C3CBC3FA8451140E8398A0E5F77BBE5CDA72E1B56

### extension\manifest.json
Lines: 28 | Bytes: 517
SHA256: 318655983D4986EC174CDB0243C80CED62119F02F86475C85766CB3AD6FF3D49

### Modules\ChatShell.Inspection.psm1
Lines: 89 | Bytes: 2907
SHA256: 3B751DF7DFAA5449FA34644E6C9D730E6AD2A7EC544AC9DF3C12C9768A8BB5A6

### Modules\ChatShell.VisualAutomation.psm1
Lines: 281 | Bytes: 11662
SHA256: D7A2CC41A230B61EF1CC29691B823E8999171C4DF57A7EC07FAFC30B87C80317

### Modules\ChatShell.Windows.psm1
Lines: 64 | Bytes: 2077
SHA256: CA81261808DB5D00E19A7233B349FD0EF09C2C32A3718E291F6E3381A44BC285

### Start-ChatShell.ps1
Lines: 914 | Bytes: 35221
SHA256: B082D9DD870AA4A060C11F52B42A9EA87846407E60104038DC3B9BE7434AF6C6

### Start-ChatShell-v07-BACKUP.ps1
Lines: 602 | Bytes: 23973
SHA256: C632BBA52858BD9C48E6F1EE6B328E7E67861307F1A51FBEC4EC2BA920FDC602


# FINAL ARCHITECTURE REVIEW
Generated: 2026-12-13 02:32:17

## PART A - POWERSHELL MODULES

### Modules\ChatShell.Inspection.psm1
SHA256: 3B751DF7DFAA5449FA34644E6C9D730E6AD2A7EC544AC9DF3C12C9768A8BB5A6
Parser errors: 0
Functions:
- Get-CSWindowControls (lines 1-32)
- Find-CSFileAssociation (lines 36-69)
- Open-CSFileAssociation (lines 73-105)
Exports:
Export-ModuleMember -Function Get-CSWindowControls
Export-ModuleMember -Function Find-CSFileAssociation
Export-ModuleMember -Function Open-CSFileAssociation
Imports/dot-sourcing:
- None detected

### Modules\ChatShell.VisualAutomation.psm1
SHA256: D7A2CC41A230B61EF1CC29691B823E8999171C4DF57A7EC07FAFC30B87C80317
Parser errors: 0
Functions:
- Get-CSForegroundWindow (lines 9-37)
- Get-CSWindowInventory (lines 39-82)
- Get-CSWindowControls (lines 84-136)
- Find-CSVisualControl (lines 138-165)
- Invoke-CSVisualControl (lines 167-181)
- Select-CSVisualControl (lines 183-197)
- Set-CSDefaultApp (lines 201-359)
Exports:
Export-ModuleMember -Function Get-CSForegroundWindow, Get-CSWindowInventory, Get-CSWindowControls, Find-CSVisualControl, Invoke-CSVisualControl, Select-CSVisualControl
Export-ModuleMember -Function Set-CSDefaultApp
Imports/dot-sourcing:
- None detected

### Modules\ChatShell.Windows.psm1
SHA256: CA81261808DB5D00E19A7233B349FD0EF09C2C32A3718E291F6E3381A44BC285
Parser errors: 0
Functions:
- Get-CSWindow (lines 4-20)
- Get-CSControl (lines 22-47)
- Invoke-CSControl (lines 49-62)
- Set-CSFocus (lines 64-67)
- Send-CSKeys (lines 69-73)
Exports:
Export-ModuleMember -Function Get-CSWindow, Get-CSControl, Invoke-CSControl, Set-CSFocus, Send-CSKeys
Imports/dot-sourcing:
- None detected

## PART B - BROWSER EXTENSION AND BRIDGE

### manifest.json
Version: 0.7.3
Manifest version: 3
Service worker: background.js
Permissions: activeTab, clipboardWrite
Host permissions: http://127.0.0.1:8765/*
Content script matches: https://chatgpt.com/*, https://chat.openai.com/*
Content script files: content.js

### background.js
SHA256: FB07E751302EC1CA445257CEF3E6082B7A3B12E9AB08A7AF4A4D70CCA4406272
Characters: 2368
- CHAT_SHELL_URL : lines 8, 61
- CHAT_SHELL_API : lines 23
- chrome.runtime.onMessage : lines 22
- fetch\( : lines 60
- 127\.0\.0\.1:8765 : lines 8
- X-ChatShell-Token : lines 50
- "/run" : lines 11
- "/status" : lines 12
- "/output" : lines 13
- "/history" : lines 14
- "/cancel" : lines 15
- "/memory : lines 16, 17

### content.js
SHA256: C80352B7D6AF980165912AC9A0F681B8BDDCF0C517B48363EB0B9AB0ECFD0DE8
Characters: 30073
- CHAT_SHELL_API : lines 183
- chrome.runtime.sendMessage : lines 182
- "/run" : lines 760
- "/status" : lines 675
- "/output" : lines 676
- "/cancel" : lines 837
- "/memory : lines 117

## PART C - EXISTING DOCUMENTATION

### Docs\ChatShell-Architecture.md
- # ChatShell — سند معماری و طراحی
- ## 1. هدف پروژه
- ## 2. اصل اصلی طراحی
- ## 3. معماری کلی
- ## 4. ابزارهای قابل توسعه
- ## 5. قابلیت VisualAutomation
- ## 6. اولویت روش‌های تعامل
- ## 7. نمونهٔ آزمایشی: تغییر برنامهٔ پیش‌فرض MP3
- ## 8. اصول اجرایی
- ## 9. وضعیت فعلی پروژه
- ## 10. اصل توسعه
- ## 11. فهرست ماژول‌ها و وضعیت توسعه
- ## 12. اصول تشخیص و کنترل پنجره‌ها
- ## UI Automation: تعامل هوشمند با تنظیمات پیش‌فرض ویندوز
- ### قابلیت‌های آزمایش‌شده
- ### نتیجه عملی: تغییر برنامه پیش‌فرض MP3
- ### محدودیت شناسایی‌شده
- ### اصل طراحی
- ## آزمایش موفق تغییر برنامه پیش‌فرض MP3 در هر دو جهت
- ### نتیجه آزمایش واقعی
- ### روش مؤثر
- ### تصمیم معماری
- ### وضعیت قابلیت

### Docs\ChatShell-Knowledge-Pack-v1.md
- # ChatShell — بسته دانش و تجربه
- ## 1. مأموریت ChatShell
- ## 2. اصول اجرایی مهم
- ### 2.1 فقط یک کار اجرایی فعال
- ### 2.2 مشاهده‌محور، نه اسکریپت خطیِ مبتنی بر حدس
- ### 2.3 پاسخ‌گویی فنی
- ## 3. محیط محلی شناخته‌شده
- ## 4. Ollama و Qwen در معماری ChatShell
- ### Ollama چیست؟
- ### Qwen چیست؟
- ### تفاوت دو مسیر ارتباطی
- ## 5. تجربه آزمایش‌شده: ارسال پیام به رابط گرافیکی Ollama
- ### هدف
- ### آنچه بررسی شد
- ### نتیجه
- ### نمونه کد پایه PowerShell
- ## 6. UI Automation — راهنمای عملی
- ### الگوهای مهم
- ### قاعده مهم
- ### InvokePattern و ValuePattern
- ### مختصات
- ## 7. محدودیت‌های مدل محلی فعلی
- ## 8. معماری پیشنهادی حافظه دانش
- ### سطح A — قوانین و خلاصه اصلی
- ### سطح B — دانش موضوعی
- ### سطح C — دفتر ثبت آزمایش‌ها
- ### بازیابی دانش هنگام درخواست
- ## 9. گردش‌کار پیشنهادی برای هر کار ویندوزی
- ## 10. وضعیت قابلیت‌ها
- ## 11. دستورالعمل برای مدل محلی
- ## 12. نگهداری و به‌روزرسانی

### Docs\ChatShell-Project-Continuity.md
- # ChatShell - Project Continuity
- ## هدف
- ## اسناد اصلی
- ## هدف ChatShell
- ## اصول طراحی
- ## شیوه همکاری
- ## مشخصات آخرین سیستم شناخته‌شده
- ## مسیر پروژه
- ## هسته اجرایی
- ## افزونه Chrome
- ## ماژول‌ها
- ## آزمایش MP3
- ## معماری آینده: هسته تفکر
- ## مشاهده بصری
- ## هوش مصنوعی رایگان
- ## امنیت
- ## وضعیت قابلیت‌ها
- ## دستورالعمل دستیار آینده
- ## هدف نهایی

### Docs\Project-Memory.md
- # ChatShell - Project Memory
- ## Project purpose
- ## User preferences
- ## Current architecture
- ## Current bridge features
- ## Current extension features
- ## Project memory behavior
- ## Important safety notes
- ## Current next steps
- ## Update notes

### Docs\ChatShell-Development-Log.md
- # ChatShell — تاریخچه توسعه
- ## 2026-12-11
- ### وضعیت موجود
- ### تصمیم معماری
- ### آزمایش در حال پیگیری
- ## 2026-12-11 — تکمیل آزمایش UI Automation و تغییر برنامه پیش‌فرض MP3
- ### هدف
- ### یافته‌ها
- ### آزمایش روش‌های فعال‌سازی
- ### نتیجه
- ### درس فنی
- ### مرحله بعد
- ## 2026-12-11 — آزمایش موفق تغییر MP3 در هر دو جهت
- ### آزمایش اول
- ### آزمایش دوم
- ### نتیجه فنی
- ### تصمیم توسعه
- ### وضعیت نهایی قابلیت

## REVIEW NOTES
- This report records structural evidence, not a complete behavioral audit.
- Module imports and runtime relationships must be confirmed from the main script.
- Documentation headings are indexed; their claims have not all been independently verified.
- Source hashes identify the exact files inspected.

~~~

## SOURCE: Docs\ChatShell-Architecture.md

SHA256: CEF02C4CEC62017ADB5B51BE58B014C1AF786E6FF6C0FD7F8A8E720425FC04C1

~~~
# ChatShell — سند معماری و طراحی

## 1. هدف پروژه
ساخت یک دستیار هوشمند ویندوز که درخواست عادی کاربر را بفهمد،
ابزار مناسب را انتخاب کند، عملیات را انجام دهد و نتیجه را بررسی کند.

کاربر نباید برای انجام کارهای عادی دانش فنی یا آشنایی با PowerShell داشته باشد.

## 2. اصل اصلی طراحی
دستیار باید خودش مسیر انجام کار را پیدا کند.
کاربر هدف را بیان می‌کند؛ دستیار ابزار و مراحل را انتخاب می‌کند.

## 3. معماری کلی
User Request
    ↓
ChatGPT — فهم درخواست و برنامه‌ریزی
    ↓
ChatShell — انتخاب ابزار و مدیریت عملیات
    ↓
ابزار مناسب ویندوز
    ↓
بررسی نتیجه
    ↓
گزارش متنی یا صوتی به کاربر

## 4. ابزارهای قابل توسعه
- PowerShell / Windows Shell
- File System
- Windows UI Automation
- Window Management
- Keyboard and Mouse Automation
- OCR و تحلیل تصویری
- WMI / CIM
- COM و Windows APIs
- Browser Automation

## 5. قابلیت VisualAutomation
هدف: دستیار بتواند محیط ویندوز را مانند یک کاربر مشاهده و کنترل کند.

مراحل:
1. شناسایی پنجره‌های باز و پنجرهٔ پیش‌زمینه.
2. تشخیص برنامهٔ متعلق به پنجره با عنوان و Process ID.
3. انتخاب پنجرهٔ هدف، بدون اشتباه گرفتن آن با پنجره‌های دیگر.
4. خواندن عناصر رابط کاربری همان پنجره.
5. شناسایی دکمه، متن، منو، شناسه و نوع کنترل.
6. بررسی روش‌های قابل استفاده برای فعال‌سازی کنترل.
7. کلیک یا اجرای عملیات.
8. بررسی پنجره یا پنل جدید پس از عملیات.
9. تأیید نتیجهٔ نهایی.

## 6. اولویت روش‌های تعامل
1. UI Automation و شناسهٔ واقعی کنترل.
2. الگوهای استاندارد مانند InvokePattern و SelectionItemPattern.
3. OCR و تحلیل تصویر در صورت ناکافی بودن اطلاعات ساختاری.
4. صفحه‌کلید و ماوس در صورت نیاز.

## 7. نمونهٔ آزمایشی: تغییر برنامهٔ پیش‌فرض MP3
هدف: اختصاص دادن فقط پسوند .mp3 به KMPlayer.

مراحل:
- شناسایی پنجرهٔ Settings.
- یافتن کنترل مربوط به .mp3.
- شناسایی AutomationId و قابلیت Invoke.
- فعال‌کردن ردیف MP3.
- تشخیص پنجره یا پنل انتخاب برنامه.
- یافتن KMPlayer و فعال‌کردن گزینه.
- بررسی نتیجهٔ نهایی.

نکته: نباید UserChoice یا Hash رجیستری جعل یا مستقیماً دستکاری شود.
پسوندهای دیگر نباید ناخواسته تغییر کنند.

## 8. اصول اجرایی
- قبل از هر عملیات، پنجرهٔ هدف مشخص شود.
- پنجره‌های نامرتبط مانند Photoshop و Chrome با پنجرهٔ هدف اشتباه نشوند.
- بعد از هر تغییر محیط، وضعیت جدید دوباره بررسی شود.
- مسیر کوتاه و قابل‌اعتماد بر مسیر طولانی و پیچیده ترجیح دارد.
- اگر یک روش جواب نداد، سریع روش جایگزین بررسی شود.
- عملیات حساس متناسب با پیامدشان تأیید مشخص داشته باشند.

## 9. وضعیت فعلی پروژه
- ChatShell PowerShell Bridge نسخه 0.4 پایدار است.
- UTF-8 و دستورات چندخطی آزمایش شده‌اند.
- ماژول ChatShell.Windows ساخته شده است.
- ماژول ChatShell.Inspection ساخته شده است.
- UI Automation برای شناسایی پنجره‌ها و کنترل‌ها آزمایش شده است.
- قابلیت VisualAutomation هنوز باید به شکل یک ماژول مستقل توسعه یابد.

## 10. اصل توسعه
قابلیت‌های جدید باید ماژولار باشند.
نسخهٔ پایدار موجود بدون ضرورت تغییر نکند.
قبل از تغییرات مهم، نسخهٔ پشتیبان تهیه شود.

## 11. فهرست ماژول‌ها و وضعیت توسعه

| ماژول | مسئولیت | وضعیت |
|---|---|---|
| ChatShell.Windows | تعامل با پنجره‌ها و کنترل‌های ویندوز | ساخته‌شده؛ آزمایش اولیه موفق |
| ChatShell.Inspection | بررسی و شناسایی عناصر رابط کاربری | ساخته‌شده؛ آزمایش اولیه موفق |
| ChatShell.VisualAutomation | تشخیص پنجره هدف، بررسی کنترل‌ها و اجرای عملیات گرافیکی | برنامه‌ریزی‌شده |
| ChatShell.Files | مدیریت فایل‌ها و پوشه‌ها | برنامه‌ریزی‌شده |
| ChatShell.System | اطلاعات و تنظیمات سیستم | برنامه‌ریزی‌شده |
| ChatShell.Browser | خودکارسازی مرورگر | برنامه‌ریزی‌شده |

توجه: وضعیت هر ماژول باید بر اساس آزمایش واقعی به‌روزرسانی شود.
برنامه‌ریزی‌شده به معنی ساخته‌شده یا آزمایش‌شده نیست.

## 12. اصول تشخیص و کنترل پنجره‌ها

- ابتدا پنجره پیش‌زمینه و هویت برنامه آن تشخیص داده شود.
- پنجره هدف با پنجره‌های نامرتبط مانند Photoshop و Chrome اشتباه نشود.
- کنترل‌ها فقط در پنجره هدف جست‌وجو شوند.
- نام، نوع، AutomationId و الگوهای قابل اجرای کنترل بررسی شوند.
- پس از هر عملیات، وضعیت جدید صفحه دوباره بررسی شود.
- در صورت شکست UI Automation، روش جایگزین مانند OCR یا صفحه‌کلید بررسی شود.
- نتیجه نهایی عملیات باید مستقلاً تأیید شود.

## UI Automation: تعامل هوشمند با تنظیمات پیش‌فرض ویندوز

### قابلیت‌های آزمایش‌شده

- شناسایی پنجره Settings از طریق ApplicationFrameHost و عنوان پنجره.
- دسترسی به درخت عناصر رابط کاربری با UI Automation.
- جست‌وجوی کنترل‌ها بر اساس AutomationId.
- خواندن نام، نوع کنترل، وضعیت فعال‌بودن و Offscreen بودن عناصر.
- استفاده از ScrollItemPattern برای آوردن کنترل خارج از محدوده دید به صفحه.
- استفاده از SetFocus و ارسال کلید Enter برای فعال‌کردن کنترل.
- شناسایی انتخابگر برنامه‌ها درون درخت رابط کاربری Settings، با شناسه DefaultAppsFlyoutPresenter.
- شناسایی گزینه KMPlayer 64X به‌عنوان ControlType.Button.

### نتیجه عملی: تغییر برنامه پیش‌فرض MP3

در آزمایش 2026-12-11، پسوند .mp3 از Windows Media Player به KMPlayer 64X تغییر کرد.

مراحل موفق:
1. خواندن وضعیت اولیه MP3.
2. پیدا کردن ردیف MP3 با AutomationId.
3. بازکردن انتخابگر برنامه.
4. پیدا کردن دکمه KMPlayer 64X.
5. فعال‌سازی دکمه با SetFocus و ارسال Enter.

نکته فنی: اجرای InvokePattern به‌تنهایی تغییر را ثبت نکرد؛ اما فعال‌سازی دکمه با SetFocus و Enter باعث تغییر برنامه پیش‌فرض شد.

### محدودیت شناسایی‌شده

در آزمایش نهایی، پس از ارسال Enter، مرحله خواندن مجدد وضعیت در محدوده زمانی 60 ثانیه‌ای ChatShell تکمیل نشد. با این حال، کاربر تغییر موفق برنامه پیش‌فرض MP3 را در ویندوز مشاهده و تأیید کرد.

بنابراین:
- تغییر MP3: انجام‌شده و توسط کاربر تأییدشده.
- تأیید خودکار پس از تغییر: هنوز نیازمند اصلاح و آزمایش.
- تغییر سایر پسوندها: انجام نشده و نباید از نتیجه MP3 درباره آن‌ها فرض‌سازی شود.

### اصل طراحی

در تعامل با رابط کاربری، صرفاً پیدا کردن یک کنترل کافی نیست. دستیار باید:
- کنترل را پیدا کند.
- در صورت نیاز آن را به محدوده دید بیاورد.
- روش مناسب فعال‌سازی را انتخاب کند.
- نتیجه عملیات را دوباره بررسی کند.
- در صورت شکست، روش جایگزین را آزمایش کند.

برای تغییر برنامه‌های پیش‌فرض ویندوز از رابط رسمی Settings استفاده شود و از دستکاری مستقیم UserChoice یا Hash خودداری شود.
## آزمایش موفق تغییر برنامه پیش‌فرض MP3 در هر دو جهت

تاریخ: 2026-12-11

### نتیجه آزمایش واقعی

تغییر برنامه پیش‌فرض پسوند `.mp3` در هر دو جهت با رابط رسمی Settings ویندوز انجام شد:

- Windows Media Player به KMPlayer 64X
- KMPlayer 64X به Windows Media Player

هر دو تغییر توسط کاربر و بررسی خودکار وضعیت ویندوز تأیید شدند.

### روش مؤثر

1. شناسایی پنجره Settings.
2. پیدا کردن وضعیت و ردیف MP3 با AutomationId.
3. استفاده از ScrollItemPattern فقط در صورت نیاز.
4. فوکوس روی ردیف و ارسال Enter.
5. پیدا کردن انتخابگر DefaultAppsFlyoutPresenter.
6. پیدا کردن دکمه برنامه مقصد.
7. فوکوس روی دکمه و ارسال Enter.
8. خواندن مجدد وضعیت MP3 و تأیید نتیجه.

### تصمیم معماری

برای کنترل‌های رابط کاربری، روش ساده و مؤثر را ترجیح بده. اگر SetFocus و Enter در آزمایش واقعی جواب می‌دهد، نیازی به پیچیده‌کردن عملیات با الگوهای متعدد UI Automation نیست.

کد و API زمانی استفاده شوند که واقعاً مزیت دارند یا روش رابط کاربری پاسخ‌گو نیستند.

### وضعیت قابلیت

- شناسایی وضعیت MP3: ساخته‌شده و آزمایش‌شده
- بازکردن انتخابگر برنامه: آزمایش‌شده
- شناسایی برنامه مقصد: آزمایش‌شده
- انتخاب با SetFocus و Enter: آزمایش‌شده
- تأیید خودکار تغییر: آزمایش‌شده
- تغییر در هر دو جهت: تأییدشده
- محدودیت دامنه: فقط MP3؛ سایر پسوندها تغییر داده نشده‌اند.
~~~

## SOURCE: Docs\ChatShell-Development-Log.md

SHA256: 54384634DCB5179942E92F3A934DC944AEFC70EB72841B70580237191A62B179

~~~
# ChatShell — تاریخچه توسعه

## 2026-12-11

### وضعیت موجود
- PowerShell Bridge نسخه 0.4 پایدار است.
- پشتیبانی UTF-8 و دستورات چندخطی آزمایش شده است.
- ChatShell.Windows.psm1 ساخته شده است.
- ChatShell.Inspection.psm1 ساخته شده است.
- شناسایی اولیه پنجره‌ها و کنترل‌های ویندوز آزمایش شده است.

### تصمیم معماری
- ساختار پروژه ماژولار خواهد بود.
- قابلیت VisualAutomation به‌عنوان ماژول مستقل توسعه می‌یابد.
- پیش از تعامل با رابط گرافیکی، پنجره هدف باید شناسایی شود.
- پس از هر عملیات، نتیجه باید بررسی شود.

### آزمایش در حال پیگیری
تغییر برنامه پیش‌فرض پسوند MP3 از Windows Media Player به KMPlayer،
فقط برای پسوند MP3 و از مسیر رسمی تنظیمات ویندوز.

## 2026-12-11 — تکمیل آزمایش UI Automation و تغییر برنامه پیش‌فرض MP3

### هدف
تغییر برنامه پیش‌فرض فایل‌های MP3 از Windows Media Player به KMPlayer 64X، بدون تغییر سایر پسوندها.

### یافته‌ها
- پنجره Settings با Process برابر ApplicationFrameHost شناسایی شد.
- صفحه Choose default apps by file type از طریق کنترل رابط کاربری باز شد.
- ردیف MP3 با AutomationId زیر شناسایی شد:

  SystemSettings_DefaultApps_FileExtensionList_.mp3_Button

- متن وضعیت برنامه پیش‌فرض از TextBlock مربوط به MP3 خوانده شد.
- ردیف MP3 در برخی شرایط Offscreen بود؛ ScrollItemPattern.ScrollIntoView آن را قابل دسترسی کرد.
- انتخابگر برنامه با شناسه DefaultAppsFlyoutPresenter در درخت عناصر Settings پیدا شد.
- گزینه KMPlayer 64X با نوع ControlType.Button شناسایی شد.

### آزمایش روش‌های فعال‌سازی
- InvokePattern روی دکمه KMPlayer به تغییر برنامه پیش‌فرض منجر نشد.
- روش SetFocus و ارسال Enter برای دکمه آزمایش شد.
- کاربر پس از این آزمایش تأیید کرد که MP3 اکنون با KMPlayer باز می‌شود.

### نتیجه
- تغییر .mp3 به KMPlayer 64X: انجام‌شده و توسط کاربر تأییدشده.
- پسوندهای دیگر: عمداً تغییر داده نشدند.
- تأیید خودکار نتیجه: به دلیل توقف اجرای فرمان در محدودیت 60 ثانیه، کامل نشد.

### درس فنی
در UI Automation، موفقیت در پیدا کردن و شناسایی یک Button لزوماً به معنی موفقیت InvokePattern نیست. باید الگوی فعال‌سازی متناسب با رفتار واقعی کنترل انتخاب شود. در این آزمایش، SetFocus به‌همراه Enter روش مؤثر بود.

### مرحله بعد
1. بررسی علت توقف مرحله خواندن وضعیت پس از فعال‌سازی.
2. بهینه‌سازی تابع Set-CSDefaultApp در ChatShell.VisualAutomation.psm1.
3. افزودن تأیید نتیجه با روشی که باعث انتظار طولانی UI Automation نشود.
4. آزمایش قابلیت روی یک پسوند دیگر فقط با درخواست و تأیید کاربر.
## 2026-12-11 — آزمایش موفق تغییر MP3 در هر دو جهت

### آزمایش اول
تغییر برنامه پیش‌فرض MP3 از Windows Media Player به KMPlayer 64X.

نتیجه:
- کاربر تغییر واقعی را در ویندوز تأیید کرد.
- روش فعال‌سازی با SetFocus و Enter مؤثر بود.
- تأیید خودکار اجرای اولیه به دلیل محدودیت زمانی کامل نشد.

### آزمایش دوم
بازگرداندن برنامه پیش‌فرض MP3 از KMPlayer 64X به Windows Media Player.

نتیجه ثبت‌شده:
- وضعیت اولیه: KMPlayer 64X
- ردیف MP3 پیدا شد.
- انتخابگر برنامه باز شد.
- Windows Media Player پیدا شد.
- دکمه با SetFocus و Enter فعال شد.
- وضعیت نهایی: Windows Media Player
- تأیید خودکار: موفق
- کد خروج: 0
- خطا: صفر

### نتیجه فنی

مسیر کامل تغییر برنامه پیش‌فرض MP3 در آزمایش دوم بدون خطا اجرا شد.

روش کوتاه و مؤثر:
Find → Focus → Enter → Find Target → Focus → Enter → Verify

### تصمیم توسعه

از پیچیده‌کردن بی‌دلیل عملیات UI Automation خودداری شود. روش‌های پیچیده‌تر فقط در صورت شکست روش ساده یا وجود نیاز واقعی به کار گرفته شوند.

### وضعیت نهایی قابلیت
- تغییر MP3 به KMPlayer: تأییدشده توسط کاربر
- تغییر MP3 به Windows Media Player: تأییدشده خودکار
- اجرای کامل مسیر انتخاب برنامه: آزمایش‌شده
- تأیید نتیجه: آزمایش‌شده
- سایر پسوندها: خارج از محدوده این قابلیت
~~~

## Memory implementation requirements

- Preserve existing Memory Edition functionality.
- Preserve the existing Bridge and extension toolbar.
- Archive conversations locally.
- Assign unique IDs to conversations.
- Preserve parent-child conversation relationships.
- Provide a draggable, lockable floating archive control.
- Show archived conversations with selectable checkboxes.
- Apply stores selected conversation references, not full transcripts.
- Parent conversation is inherited by default.
- Deselected conversations are removed from active context.
- Retrieve relevant excerpts only when context is explicitly requested.
- Never send messages or execute commands without user approval.
- Never modify the main ChatShell project.

## Maintenance

- Regenerate this map after source changes.
- Compare SHA256 hashes to identify changed files.
- Inspect actual source before editing executable files.
- Do not treat planned features as implemented features.


## Intelligence and Continuity
- Document: Docs\ChatShell-Intelligence-and-Continuity.md
- Operational memory: Memory\Continuity.json
- Decision log: Memory\Decisions.jsonl
- Question log: Memory\Questions.jsonl
- Event log folder: Memory\Logs
- Status: Requirements documented; source integration pending.