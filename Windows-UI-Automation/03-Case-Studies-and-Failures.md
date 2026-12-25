# Case Studies, Errors, and Lessons Learned

This document preserves the historical results available in project conversation records. It deliberately distinguishes UI Automation from COM and application scripting.

## 1. Photoshop CS4 — COM automation

**Application:** Adobe Photoshop CS4, version 11.0.0  
**Mechanism:** PowerShell + COM + ExtendScript (`DoJavaScript`)  
**Status:** Connection and a simple drawing operation were reported as successful in prior work.

Connection pattern used:

```powershell
$photoshop = [Runtime.InteropServices.Marshal]::GetActiveObject("Photoshop.Application")
```

JavaScript/ExtendScript was then sent through the Photoshop COM object's `DoJavaScript` method. A simple black square was drawn as a functional test. The result was checked against the actual document/layer state rather than treating a returned string alone as proof.

**Important classification:** This is COM automation, not Windows UI Automation. It proves an application-specific automation path, not that Photoshop controls were exposed through UIA.

**Known implementation context:** PowerShell 5.1, Photoshop CS4. For JSX tests, include explicit SUCCESS/ERROR reporting and verify the actual document and layer state.

## 2. Rhino 9 — ChatShell bridge and Python script

**Application:** Rhinoceros 9 Commercial  
**Mechanism:** ChatShell PowerShell Bridge + Rhino command/script execution  
**Status:** Bridge communication and at least one script-launch attempt were reported. Final geometry success was not established by that launch record.

Historical details:

- Bridge endpoint: `127.0.0.1:8765`
- Authentication header: `X-ChatShell-Token`
- Rhino window title observed: `moon_full - Rhinoceros 9 Commercial`
- A later Rhino process ID observed: `8476`
- Script launch target: `F:\Moon-Project\Moon_Pendant_Convex_V2.0.py`
- Wrapper/log: `Run_Moon_Pendant_Through_ChatShell.ps1`
- Launch log: `ChatShell_Rhino_Launch_20261221_031205.txt`

The command route involved Rhino's `-RunPythonScript` mechanism. One earlier mistake was entering a Rhino command into ChatShell in a way that caused PowerShell to interpret it as a PowerShell command; the resulting “not recognized” error was a command-context mismatch, not proof that Rhino lacked the feature.

Subsequent Python script attempts had syntax/indentation errors, including:
- `SyntaxError: '[' was never closed` around line 711.
- `unindent does not match any outer indentation level`.

**Important classification:** A bridge request or script launch is not proof that the intended geometry was created. Verify Rhino command history, script output, object count, object names, and geometry/audit results.

## 3. Windows Default Apps — UI Automation

**Target:** Windows Settings > Apps > Default apps; MP3 extension association.  
**Mechanism:** ChatShell VisualAutomation / PowerShell UI Automation.  
**Status:** Navigation and target discovery were reported; changing the default application was NOT confirmed.

Historical evidence:
- Settings host process observed as `ApplicationFrameHost`.
- Default Apps controls were identified.
- An AutomationId resembling the following was observed for the MP3 entry:

```text
SystemSettings_DefaultApps_FileExtensionList_.mp3_Button
```

- Windows Media Player was observed as the current application.
- Attempts to open the chooser and switch to KMPlayer did not produce a verified final association.

**Do not report this as a successful default-app change.** The next valid test must read the current association before and after the operation and confirm the selected application in the actual Settings UI or through a reliable Windows association query. Any change requires explicit user authorization.

## 4. Notepad — foreground activation and UIA test (2026-12-25)

**Target:** New Notepad window; intended action was to enter the verified branch names of `realmrhd/ChatShell-1.0-Memory` and save `%USERPROFILE%\Desktop\memory.txt`.  
**Mechanism:** ChatShell request 0105, PowerShell 5.1, Win32 foreground APIs, UI Automation, and SendKeys.  
**Status:** `FAILED` at foreground verification. No text entry or save was attempted.

Exact execution evidence supplied by the user:

- Request number: `0105`
- Command ID: `15ff5c3c6b264fe7b19ed93d739b52d8`
- Time: `2026-12-25 09:05:49`
- State: `FAILED`
- Exit code: `1`
- Duration: `7.04 seconds`
- Error: `STOP: Foreground verification failed. Expected PID=11712, actual PID=360`
- Error location: temporary ChatShell script, line 91.
- The script had started Notepad and obtained a nonzero MainWindowHandle. It then called ShowWindowAsync and SetForegroundWindow, but the subsequent GetForegroundWindow/GetWindowThreadProcessId check did not identify the Notepad PID as foreground.

**What is proven:** The safety guard detected that the foreground window's PID did not equal the launched Notepad process PID and stopped before the UIA control lookup, typing, or saving stages.

**What is not proven:** The identity of PID 360, why Windows did not grant/retain foreground activation, whether the returned Notepad HWND was the intended top-level window, and whether Notepad exposed an Edit control. Do not assign a root cause from this one result.

**Data safety:** The script was designed to refuse overwriting an existing `memory.txt`. Since execution stopped before save, file creation and content are not confirmed. No claim of a saved file should be made.

**Next diagnostic test:** Before any typing, log the launched process name/PID, MainWindowHandle, window title, IsWindow/IsWindowVisible status, and foreground HWND/PID/process name/title both before and after activation. Enumerate top-level windows for the Notepad PID and compare their HWNDs. If foreground activation still fails, stop; do not send keystrokes to whichever window happens to be foreground. Only continue after the exact Notepad HWND and PID are verified as foreground. Consider Windows foreground-lock restrictions as a hypothesis, not a confirmed cause.

## 5. UIA inspection principles learned

- A matching AutomationId is not enough; validate parent window, process, Name, ControlType, Enabled, and Offscreen.
- A UIA element can exist in the tree but still be unavailable or unusable.
- Offscreen or inaccessible elements must not count as controlled successfully.
- Dynamic UI can replace elements between discovery and action; reacquire the element immediately before an action.
- A successful command/API response is not proof of the desired state. Read back the state.
- A successful call to `SetForegroundWindow` is not sufficient proof that focus changed. Read back the actual foreground HWND and owning PID, and stop on mismatch.
- Never use SendKeys after a foreground mismatch; doing so could type into an unrelated application.

## 6. Error reporting format

For every new failure, preserve:

1. Exact command or script version.
2. Exact error text and line number.
3. Active window title, HWND, Process name and PID.
4. Target element properties and supported Pattern availability.
5. Whether the element was enabled and offscreen.
6. What was attempted and what actually changed.
7. A minimal next test that distinguishes likely causes.

Never convert an unverified hypothesis into a root cause.


### Follow-up diagnostic plan (after request 0105)

The next run is intentionally **diagnostic-only**. It must not type, click, open a Save dialog, or create/overwrite `memory.txt`. It should:

1. Start a known classic Notepad executable and record the returned Process object (PID, process name, path, MainWindowHandle, MainWindowTitle).
2. Enumerate all top-level windows with `EnumWindows`; for each record HWND, owner PID, process name, title, class name, visibility, minimized state, and window rectangle.
3. List all top-level windows owned by the launched PID and compare them with `MainWindowHandle`.
4. Capture foreground HWND/PID/process/title before activation.
5. Request restore/foreground for a candidate only when it is a visible top-level window owned by the launched PID; then independently capture foreground HWND/PID/process/title again.
6. Report exact match/mismatch. On mismatch, stop with no keyboard/mouse/UIA action.

This separates a bad/stale `MainWindowHandle`, a launcher-versus-window PID mismatch, and a foreground activation failure. PID 360 from request 0105 remains unidentified until the diagnostic output identifies it. Do not treat any of these explanations as established in advance.

**Expected outcome of the next run:** a diagnostic report only. UIA inspection, text entry, and saving are deliberately deferred until the exact Notepad foreground HWND/PID is verified. The desired eventual file remains the Desktop file `memory.txt`; the previous attempt did not create it.


## 5. Notepad diagnostic request 0106 — PowerShell automatic variable collision

**Date/time:** 2026-12-25 09:17:54  
**Request:** 0106  
**Command ID:** `e1703561976f484383f7660186a15d5a`  
**Status:** `FAILED` — diagnostic script stopped before foreground capture.

User-provided output confirms:
- Classic executable launched: `C:\Windows\System32\notepad.exe`
- Launched process: `notepad`, PID `8916`
- MainWindowHandle: `0x9020A`
- MainWindowTitle: `Untitled - Notepad`
- Process had not exited.
- Failure occurred while capturing the foreground record, at script line 101:
  `Cannot overwrite variable PID because it is read-only or constant.`
- PowerShell variable names are case-insensitive. The script's local assignment `$pid = Get-OwnerPid $Handle` collided with the built-in read-only automatic variable `$PID`.

**Root cause:** Confirmed script defect: local variable name collision with PowerShell's automatic `$PID`. This is not evidence of a Windows foreground-lock problem. The diagnostic did not finish, so the identity of the foreground window and PID 360 from request 0105 remain unknown.

**Correction:** Rename the local variable to `$ownerProcessId` in `Get-WindowRecord`. The corrected script is saved in `05-Notepad-Foreground-Diagnostic.ps1`. Re-run diagnostic only; no typing, UIA invocation, or saving is authorized by this diagnostic.



## 7. Notepad text file — successful filesystem write and content verification (request 0111)

**Date/time:** 2026-12-25 09:23:32  
**Request:** 0111  
**Command ID:** `40e4a186c35c41968ddead4a4abe663b`  
**Status:** `COMPLETED`, exit code `0`, duration `1.33 seconds`.

After two foreground-activation failures, the workflow was correctly changed: instead of trying to force keyboard input into Notepad, PowerShell wrote the requested text directly to the Desktop file using .NET filesystem APIs, read the file back, compared the saved content with the expected text, and then launched Notepad with that file as its argument.

User-provided ChatShell output:

```text
SUCCESS
FILE: C:\Users\SM\Desktop\memory.txt
CONTENT VERIFIED: TRUE
NOTEPAD PID: 10416
FILE SIZE: 334
REQUEST NUMBER: 0111
COMMAND ID: 40e4a186c35c41968ddead4a4abe663b
TIME: 2026-12-25 09:23:32
STATE: COMPLETED
EXIT CODE: 0
DURATION: 1.33 seconds
```

**Confirmed:**
- `C:\Users\SM\Desktop\memory.txt` was created.
- The script read the file back and confirmed its content matched the expected branch list.
- Notepad was launched with the saved file; the returned process ID was `10416`.
- The file size reported by the script was 334 bytes.

**Not confirmed:**
- Notepad becoming the foreground window.
- Any keyboard typing into Notepad.
- UI Automation tree discovery or UIA control interaction.

**Classification:** Successful filesystem operation + read-back verification + application launch. This is **not** a successful UIA test and does not resolve the foreground activation failure.

**Key lesson:** Choose the least fragile mechanism that fulfills the user's actual goal. If the task is to create a text file, direct file I/O followed by exact read-back verification is preferable to sending keystrokes through a window whose foreground identity cannot be verified. Preserve the foreground safety gate for tasks that genuinely require UI interaction; never bypass it by sending input to the current foreground window.
