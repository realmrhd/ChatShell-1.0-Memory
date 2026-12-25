# Application Test Matrix

**Status vocabulary**

- `CONFIRMED`: the stated capability was exercised and the expected result was verified.
- `PARTIAL`: some discovery or connection worked, but the requested end result was not verified.
- `FAILED`: a real test was attempted and failed; record the exact reason.
- `NOT TESTED`: no reliable test evidence is available in the project record.

| Application | UIA discovery | Other automation path | Current evidence status | Notes |
|---|---|---|---|---|
| Claude Code | NOT TESTED | NOT TESTED | NOT TESTED | No verified app-specific UIA inspection in the record. |
| Codex CLI | NOT TESTED | NOT TESTED | NOT TESTED | Do not assume CLI terminal content is fully exposed through UIA. |
| OpenClaw | NOT TESTED | NOT TESTED | NOT TESTED | No verified inspection. |
| OpenCode | NOT TESTED | NOT TESTED | NOT TESTED | No verified inspection. |
| Hermes | NOT TESTED | NOT TESTED | NOT TESTED | No verified inspection. |
| Droid | NOT TESTED | NOT TESTED | NOT TESTED | No verified inspection. |
| Pi | NOT TESTED | NOT TESTED | NOT TESTED | No verified inspection. |
| Cline | NOT TESTED | NOT TESTED | NOT TESTED | No verified inspection. |
| Copilot CLI | NOT TESTED | NOT TESTED | NOT TESTED | No verified inspection. |
| Oh My Pi | NOT TESTED | NOT TESTED | NOT TESTED | No verified inspection. |
| DeepSeek Harness | NOT TESTED | NOT TESTED | NOT TESTED | No verified inspection. |
| Qwen Code | NOT TESTED | NOT TESTED | NOT TESTED | No verified inspection. |
| Windows Terminal | NOT TESTED | NOT TESTED | NOT TESTED | General UIA behavior must be tested on the actual installed version. |
| Notepad (foreground test) | FAILED before UIA tree inspection | Win32 foreground API + SendKeys planned | FAILED | ChatShell request 0105: launched PID 11712; foreground owner PID was 360 after activation attempt. Safety guard stopped before UIA lookup, typing, or save. Cause unknown; see case study 4. |
| Photoshop CS4 | NOT TESTED (UIA) | COM + ExtendScript | PARTIAL / COM path reported successful | Simple drawing test reported; not evidence of UIA support. |
| Rhino 9 | NOT TESTED (UIA) | ChatShell bridge + Rhino Python | PARTIAL | Script launch/bridge evidence exists; final geometry from the cited launch not confirmed. |
| Windows Default Apps | PARTIAL | ChatShell VisualAutomation / UIA | PARTIAL | MP3 entry and current app discovered; switch to KMPlayer not verified. |

## Next test sequence

1. For foreground-sensitive UI work, enumerate and log the target process's top-level windows and validate the exact HWND/PID/title.
2. Request foreground activation, then independently read back the actual foreground HWND/PID/process/title. Never infer focus from the API return value.
3. If foreground verification fails, stop before any keyboard or mouse input.
4. Run `02-PowerShell-UIA-Inspector.ps1` while the target application window is verified foreground.
5. Save raw output and record Windows/application versions.
6. Identify the target control using multiple properties and its parent hierarchy.
7. Check whether a suitable UIA Pattern exists; do not invoke it during discovery.
8. Only after explicit user authorization, perform one minimal action.
9. Read back the resulting UI/application state and update this matrix.

## Evidence rule

Do not change a row to `CONFIRMED` merely because the application process exists, a window title was found, an AutomationId was returned, or a command completed without an exception.

A foreground-activation failure is a real failed test of the activation sequence, but it is not evidence that UI Automation itself is unavailable in the target application.


### Notepad follow-up diagnostic

The next Notepad run is a read-only window-identity/foreground diagnostic (see `05-Notepad-Foreground-Diagnostic.ps1`). It records all top-level windows and identifies the owner of the previously observed foreground PID 360. It does not type, invoke UIA patterns, open Save, or write a file. Only a later run may proceed to UIA discovery after a verified foreground HWND/PID match.

| Notepad diagnostic (request 0106) | FAILED before foreground read-back | PowerShell + Win32 diagnostic | FAILED | Launched classic Notepad PID 8916, HWND 0x9020A, title Untitled - Notepad. Script stopped because local $pid collided with automatic read-only $PID. Corrected script renames it to $ownerProcessId; foreground identity still unmeasured. |


| Notepad file creation (request 0111) | NOT TESTED (UIA) | PowerShell/.NET filesystem write + read-back verification + launch Notepad with file path | CONFIRMED for file creation/content; UIA remains NOT TESTED | ChatShell request 0111 completed, exit 0. Created `C:\\Users\\SM\\Desktop\\memory.txt`; exact content comparison passed; Notepad launched with PID 10416; reported size 334 bytes. This does not demonstrate foreground activation or UIA typing. |
