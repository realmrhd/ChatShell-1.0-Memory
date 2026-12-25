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
| Notepad | PARTIAL | PowerShell/.NET filesystem write + read-back verification + process launch | PARTIAL | File creation is confirmed by request 0111. UIA tree discovery and UIA typing are still NOT TESTED. Requests 0105/0108/0110 failed foreground verification; 0112 title lookup failed; 0113 EnumWindows diagnostic failed in PowerShell collection conversion. See case study 4. |
| Photoshop CS4 | NOT TESTED (UIA) | COM + ExtendScript | PARTIAL / COM path reported successful | Simple drawing test reported; not evidence of UIA support. |
| Rhino 9 | NOT TESTED (UIA) | ChatShell bridge + Rhino Python | PARTIAL | Script launch/bridge evidence exists; final geometry from the cited launch not confirmed. |
| Windows Default Apps | PARTIAL | ChatShell VisualAutomation / UIA | PARTIAL | MP3 entry and current app discovered; switch to KMPlayer not verified. |

## Research-first execution sequence (mandatory)

For each new Windows UI automation task, in the same work session:

1. Search the exact user-level workflow for the installed Windows/application version.
2. Search the relevant Windows UI structure and the UIA/Win32 mechanism needed to identify and operate its controls.
3. Build an end-to-end mapping from user steps to windows, UIA elements, patterns, and verification.
4. Write the complete PowerShell script only after both research steps.
5. Run the workflow and verify the actual result; retain exact logs and error messages.

Do not skip research and jump directly to speculative diagnostics. Do not confuse a successful file API operation with successful UIA interaction.

## Evidence rule

Do not change a row to `CONFIRMED` merely because the application process exists, a window title was found, an AutomationId was returned, or a command completed without an exception.

A foreground-activation failure is a real failed test of the activation sequence, but it is not evidence that UI Automation itself is unavailable in the target application.
