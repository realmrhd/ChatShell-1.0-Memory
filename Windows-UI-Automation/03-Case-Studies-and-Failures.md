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

## 4. Notepad — initial foreground activation failures (2026-12-25)

**Target:** Windows 10 Notepad; create `%USERPROFILE%\Desktop\memory.txt` containing the verified GitHub branch list.  
**Mechanism:** ChatShell + PowerShell 5.1 + Win32 foreground APIs + planned UIA/SendKeys.  
**Status:** Initial UI input attempt stopped safely; later file creation succeeded through filesystem I/O, but UIA typing remains untested.

### Request 0105

- Launched Notepad PID 11712.
- Foreground owner PID was 360 after activation attempt.
- The safety guard stopped before UIA lookup, typing, or saving.
- Exact error: `STOP: Foreground verification failed. Expected PID=11712, actual PID=360`.
- Cause of activation mismatch was not established.

### Request 0106 — PowerShell automatic variable collision

- Launched classic Notepad PID 8916, HWND `0x9020A`, title `Untitled - Notepad`.
- Diagnostic stopped because local `$pid` collided with PowerShell's automatic read-only `$PID` variable. PowerShell variable names are case-insensitive.
- Exact error: `Cannot overwrite variable PID because it is read-only or constant.`
- Correction: use a distinct name such as `$ownerProcessId`.
- This was a script defect, not evidence of a Windows foreground-lock problem.

### Request 0108 — foreground and window enumeration

User-provided output:
- Notepad PID 12324; window HWND `0x1206B2`; title `Untitled - Notepad`; class `Notepad`; visible and not minimized.
- Foreground HWND `0x2038E`; owner PID 360; process `chrome`; title was the active ChatGPT Chrome tab.
- `SetForegroundWindow` returned `False`.
- Foreground remained Chrome; `FOREGROUND_MATCH=False`; script stopped without UI action.
- This confirms the observed mismatch at that run, not the underlying cause.

### Request 0109 and 0110

- Request 0109 relied on stale PID 12324; PowerShell reported that the process no longer existed.
- Request 0110 launched Notepad PID 4896, but foreground remained PID 360; guard stopped before input.
- No keystrokes were sent after mismatch.

### Request 0111 — successful file creation, not UIA

- Request 0111 completed with exit code 0.
- Created `C:\Users\SM\Desktop\memory.txt`.
- Read-back content comparison passed; file size reported 334 bytes.
- Notepad was launched with PID 10416.
- This is confirmed filesystem write + read-back verification + application launch. It does **not** prove foreground activation, UIA discovery, or UIA typing.

### Request 0112 — title-based window discovery failed

- Script searched Notepad processes for a MainWindowTitle containing `memory.txt`.
- It found no match and stopped before UIA inspection.
- Exact error: `STOP: No Notepad window with memory.txt in its title was found.`
- No typing, clicking, or file modification occurred.
- Interpretation: the title/MainWindowTitle discovery assumption was too narrow; this does not prove that Notepad was absent or that UIA was unavailable. Possible causes (not yet distinguished) include a different title, tabbed Notepad behavior, a different process/window association, or stale process metadata.

### Request 0113 — EnumWindows diagnostic script failed

User supplied a result whose heading said `NOTEPAD UI AUTOMATION 0114` and printed `LAUNCHED PID: 10140`, while the ChatShell envelope identified request `0113`, command ID `a13d7f1ad9c047ff82e12ae09f4e604c`, time `2026-12-25 09:28:38`, state `FAILED`, exit code `1`, duration `0.91 seconds`.

- The diagnostic failed at temporary script line 121 on `return @($List)`.
- Exact error: `Argument types do not match`.
- The intended diagnostic was read-only top-level window enumeration using Win32 `EnumWindows`.
- The output proves that a Notepad launch PID 10140 was printed before the failure; it does not prove the enumeration completed or that the target window was identified.
- Likely code area to inspect next: conversion/return of a generic .NET collection through PowerShell array syntax. Do not label the error as a Windows UIA or Win32 failure; it occurred in PowerShell collection handling.
- Corrective implementation should avoid returning a generic List through `@($List)`; enumerate items explicitly (for example, `foreach ($item in $List) { $item }`) or use a PowerShell-native array/list with a verified conversion. Then rerun discovery and inspect the complete output before any UI action.

## 5. UIA inspection principles learned

- A matching AutomationId is not enough; validate parent window, process, Name, ControlType, Enabled, and Offscreen.
- A UIA element can exist in the tree but still be unavailable or unusable.
- Offscreen or inaccessible elements must not count as controlled successfully.
- Dynamic UI can replace elements between discovery and action; reacquire the element immediately before an action.
- A successful command/API response is not proof of the desired state. Read back the state.
- A successful call to `SetForegroundWindow` is not sufficient proof that focus changed. Read back the actual foreground HWND and owning PID, and stop on mismatch.
- Never use SendKeys after a foreground mismatch; doing so could type into an unrelated application.

## 6. Required research-first workflow for future tasks

The user explicitly corrected the working method: do not jump straight to another diagnostic script or guess at UI structure. Complete research and implementation planning in one coherent session, in this order:

1. Search how to perform the requested task in the exact Windows version and target application (for Notepad: launch, enter text, save to Desktop).
2. Search where the relevant controls and windows exist in the Windows UI and how they are exposed/identified (Win32 window discovery, UIA tree, control types, AutomationIds where documented, and supported Patterns).
3. Reconcile both research tracks into one end-to-end plan: actual user workflow, target windows/controls, interaction method, safety gates, and independent verification.
4. Only then write the complete PowerShell/ChatShell script. Avoid a chain of isolated speculative probes when the research can establish the intended route.
5. Execute and assess the complete workflow in the same session, preserving exact outputs and distinguishing confirmed facts from assumptions.

Research must be performed before code is written. If external documentation or search is needed, do it in the current session; do not silently substitute recollection for research. The final script should implement the researched workflow rather than merely print another inventory unless discovery itself is the requested deliverable.

## 7. Error reporting format

For every new failure, preserve:
1. Exact command or script version.
2. Exact error text and line number.
3. Active window title, HWND, Process name and PID.
4. Target element properties and supported Pattern availability.
5. Whether the element was enabled and offscreen.
6. What was attempted and what actually changed.
7. A minimal next test that distinguishes likely causes.

Never convert an unverified hypothesis into a root cause.


## 7. Generalized application workflow rule (user requirement, 2026-12-25)

The research-first method is not limited to Windows or Notepad. It applies to every desktop application and every requested task within that application. Example: “Launch Photoshop and draw a simple house.”

Required sequence:

1. Research how to launch the exact target application/version, including executable/shortcut options, startup behavior, expected readiness signals, and a sensible initial wait/timeout. Do not treat a guessed fixed sleep or process existence as proof of readiness; poll real process/window/UI state.
2. Research likely startup screens and dialogs (splash, first-run, sign-in, license, recovery, update, crash recovery, permissions). Determine safe choices from the actual dialog text and context. Never guess on destructive, privacy-sensitive, purchase, licensing, reset, overwrite, or data-loss choices.
3. Launch and verify readiness. Handle only recognized, researched, safe dialogs. If launch or startup-dialog handling cannot be automated reliably, ask the user to launch the app and leave it at its ready/main workspace; then continue automating the task itself. This is an acceptable fallback, not a reason to abandon the task.
4. Separately research how to perform the requested task inside that application and version. Launch research does not replace task-workflow research.
5. Map the task to exact menus, tools, panels, controls, document/canvas state, parameters, ordering, save/export behavior, and independent verification.
6. Select the appropriate mechanism per step: UIA/Win32, application API/COM, scripting/plugin API, command line, or a clearly identified combination. Do not call COM/API/scripting success “UIA success.”
7. Execute sequentially. After each meaningful action, read back the actual application/document/layer/object/file state. Stop if a step does not match its expected result; do not continue on an unknown state.
8. Verify the final artifact independently and report CONFIRMED, PARTIAL, FAILED, or NOT TESTED accurately.

For visual tasks, derive geometry and coordinates from the live document/canvas, window size, DPI, zoom, and panel layout. Do not rely on fixed screen coordinates without validation.

The user explicitly authorizes asking them to launch the application first when startup is not safely/reliably automatable; the assistant must then provide the complete researched automation for the remaining work rather than asking the user to perform the whole task manually.
