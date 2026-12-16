# Rhino 9 Automation Notes

Updated: 2026-12-16

## Confirmed working path

- ChatShell can enumerate the Rhino 9 process and its main window using PowerShell.
- Rhino process observed during testing: `Rhino`, PID was 3776 (PID is session-specific and must never be hardcoded).
- Rhino exposes multiple UI Automation `Edit` controls; the command area includes visible `Command:` text.
- The reliable activation method demonstrated in this session is:
  1. Load UI Automation assemblies in every fresh PowerShell process:
     `Add-Type -AssemblyName UIAutomationClient`
     `Add-Type -AssemblyName UIAutomationTypes`
  2. Obtain the Rhino main window with `AutomationElement.FromHandle($rhino.MainWindowHandle)`.
  3. Enumerate descendant controls of type `Edit`.
  4. Call `SetFocus()` on a suitable Edit control and verify `AutomationElement.FocusedElement.Current.ProcessId -eq $rhino.Id`.
  5. Send the Rhino command with `WScript.Shell.SendKeys()`.
- Do not depend on `WScript.Shell.AppActivate($rhino.Id)` for this setup. It failed.
- Do not depend on `SetForegroundWindow`/ShowWindow as the sole activation mechanism. Windows kept Chrome (PID 5444) in the foreground instead of Rhino (PID 3776).
- The UI Automation focus approach succeeded sufficiently to send the Rhino command `ScriptEditor` from ChatShell (request 0296); the user subsequently confirmed that Script Editor opened.

## Important PowerShell detail

ChatShell runs each request in a separate PowerShell process. Assemblies loaded with Add-Type in one request are not loaded in the next request. Every script using UI Automation must load both assemblies again before referencing `System.Windows.Automation.AutomationElement`.

## Rhino Python workflow

- Rhino 9 Script Editor is the intended Python authoring/execution environment.
- User confirmed Script Editor opened through the ChatShell workflow.
- Next step: use Script Editor's Python 3 support and establish a reliable automated way to load/run a saved .py file, or send the appropriate Rhino command after focusing the command Edit control.
- The exact Rhino file-run command has NOT yet been verified in this project session.
- A simple test circle (center 0,0,0; radius 5) has NOT yet been confirmed as created.
- Do not report the circle or ring prototype as created until Rhino-side success is independently verified.

## Failed / unverified attempts

- Request 0292: `WScript.Shell.AppActivate` failed to activate Rhino; Python script was written but not sent.
- Request 0293: Windows foreground activation APIs did not change foreground process from Chrome to Rhino; command was not sent.
- Request 0295 and 0297: failed because the fresh PowerShell process had not loaded UIAutomationClient/UIAutomationTypes before referencing AutomationElement.
- Request 0296: after loading the assemblies and using UI Automation SetFocus on an Edit control, ChatShell sent `ScriptEditor`; user confirmed Script Editor opened.
- Attempts to run `_-RunPythonScript` and create the circle remain unverified; do not repeat the same code blindly.

## Operating rules for future work

1. Reuse this proven UI Automation focus workflow rather than restarting with AppActivate or foreground-window APIs.
2. Always load UI Automation assemblies in every ChatShell PowerShell request.
3. Identify the correct command input control rather than assuming the first Edit is the Rhino command line.
4. Keep test geometry minimal and clearly named; verify it exists before proceeding to jewelry geometry.
5. Never claim local Rhino execution succeeded based only on a PowerShell exit code or a message saying a command was sent. Require a Rhino-side result or object verification.
6. User prefers complete runnable PowerShell blocks and minimal repetitive diagnostics.
