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
| Photoshop CS4 | NOT TESTED (UIA) | COM + ExtendScript | PARTIAL / COM path reported successful | Simple drawing test reported; not evidence of UIA support. |
| Rhino 9 | NOT TESTED (UIA) | ChatShell bridge + Rhino Python | PARTIAL | Script launch/bridge evidence exists; final geometry from the cited launch not confirmed. |
| Windows Default Apps | PARTIAL | ChatShell VisualAutomation / UIA | PARTIAL | MP3 entry and current app discovered; switch to KMPlayer not verified. |

## Next test sequence

1. Run `02-PowerShell-UIA-Inspector.ps1` while the target application window is foreground.
2. Save raw output and record Windows/application versions.
3. Identify the target control using multiple properties and its parent hierarchy.
4. Check whether a suitable UIA Pattern exists; do not invoke it during discovery.
5. Only after explicit user authorization, perform one minimal action.
6. Read back the resulting UI/application state and update this matrix.

## Evidence rule

Do not change a row to `CONFIRMED` merely because the application process exists, a window title was found, an AutomationId was returned, or a command completed without an exception.
