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

## Rhino Python 3 workflow and compatibility fixes

- Rhino 9 Script Editor is the intended Python authoring/execution environment.
- User confirmed Script Editor opened through the ChatShell workflow.
- The user prefers receiving one complete replacement script, not partial edits or instructions to patch individual lines. When code fails, provide the entire corrected code block.
- The Script Editor language is Python 3, not Persian; all executable syntax and API names must be valid English Python/Rhino APIs.
- Error observed: `ModuleNotFoundError: No module named 'System.Drawing.Color'` caused by the invalid statement `import System.Drawing.Color as Color`. Do not use that import form.
- A suggested `clr.AddReference("System.Drawing"); from System.Drawing import Color` was followed by `NameError: name 'System' is not defined` because the script also referenced `System.Guid.Empty` without importing `System`.
- Prefer avoiding unnecessary .NET imports entirely when possible. For layer colors, RhinoScriptSyntax `rs.AddLayer(name, (r, g, b))` can use RGB tuples. If `System.Guid.Empty` is used, explicitly import `System`; otherwise compare against a known empty GUID string or use another safe validity check.
- When handling `rs.AddPipe` results, do not assume the result is always iterable; normalize a single Guid versus a list before naming returned objects.
- Use `Rhino.Geometry`, `rhinoscriptsyntax`, and `scriptcontext` APIs supported by Rhino 9 Python 3. Verify method signatures and return types instead of assuming IronPython behavior.
- The first ring prototype script had errors and has NOT been confirmed to create geometry. Do not claim it was successfully built.
- A simple test circle (center 0,0,0; radius 5) has NOT yet been confirmed as created.
- The exact Rhino file-run command has NOT yet been verified in this project session. Script Editor was opened, but automated loading/running of a saved .py file remains unverified.

## Failed / unverified attempts

- Request 0292: `WScript.Shell.AppActivate` failed to activate Rhino; Python script was written but not sent.
- Request 0293: Windows foreground activation APIs did not change foreground process from Chrome to Rhino; command was not sent.
- Request 0295 and 0297: failed because the fresh PowerShell process had not loaded UIAutomationClient/UIAutomationTypes before referencing AutomationElement.
- Request 0296: after loading the assemblies and using UI Automation SetFocus on an Edit control, ChatShell sent `ScriptEditor`; user confirmed Script Editor opened.
- Attempts to run `_-RunPythonScript` and create the circle remain unverified; do not repeat the same code blindly.
- Ring script run errors: invalid `System.Drawing.Color` import, then missing `System` name. The complete script must be corrected and reissued rather than asking the user to patch lines.

## Operating rules for future work

1. Reuse this proven UI Automation focus workflow rather than restarting with AppActivate or foreground-window APIs.
2. Always load UI Automation assemblies in every ChatShell PowerShell request.
3. Identify the correct command input control rather than assuming the first Edit is the Rhino command line.
4. Keep test geometry minimal and clearly named; verify it exists before proceeding to jewelry geometry.
5. Never claim local Rhino execution succeeded based only on a PowerShell exit code or a message saying a command was sent. Require a Rhino-side result or object verification.
6. User prefers complete runnable code blocks and minimal repetitive diagnostics.
7. For Rhino Script Editor tasks, provide a complete Python 3 script that the user can replace the editor contents with and run once; do not make the user perform manual line-by-line fixes.


## Confirmed Rhino 9 ring-script execution (2026-12-16)

- A later, corrected complete Python 3 script was pasted into Rhino 9 Script Editor and run by the user.
- Rhino's console returned the following completion report without a Python exception:

  ```text
  RING MODEL BUILD FINISHED
  Gold bypass shank
  Five point raised star
  Faceted center diamond
  Four gold prongs
  Separate editable layers
  ```

- This confirms that the corrected script reached its completion message in Rhino. It does **not**, by itself, confirm that the model's visual proportions, placement, or every surface are correct; those still require inspection in Rhino's Perspective and Top views.
- Intended editable components:
  - asymmetric gold bypass shank
  - raised five-point gold star
  - faceted central diamond mesh
  - four gold prongs
  - fine shoulder details
- The script creates separate layers:
  - `01 - GOLD SHANK`
  - `02 - GOLD STAR`
  - `03 - DIAMOND`
  - `04 - GOLD PRONGS`
  - `05 - DETAILS`
- The corrected script avoids the earlier invalid `System.Drawing.Color` import and missing `System` reference, uses RGB tuples for layer colors, and normalizes `rs.AddPipe` return values before naming objects.
- Workflow confirmed for this model: replace the contents of Rhino 9 Script Editor with the complete script and press Run. Do not rely on ChatShell's automated script-file execution, which remains unverified.
- Next validation step: inspect screenshots of the model in Perspective and Top views, then adjust geometry if needed. Do not describe the design as visually approved until this inspection is complete.


## 2026-12-16 — Three-petal openwork ring, V3.1

### User feedback and design iteration
- The first two generated versions were visually too similar and did not adequately address the three-dimensional orientation.
- The user specifically identified that the flower head and its connections needed to rotate/tilt in perspective.
- The next design iteration was rebuilt around a vertical ring shank (XZ plane), a tilted flower-head coordinate system, curved petal profiles, curved radial wires, three raised lattice domes, and curved head supports.
- The user reported that the changes in V3.1 were better. This is user-confirmed qualitative feedback; the final visual match to the reference and manufacturing readiness have not yet been established.

### Rhino 9 Python compatibility fix
- RhinoScriptSyntax `rs.AddCircle()` accepts only center and radius in this environment; passing a third plane/normal argument raised:
  `AddCircle() takes 2 positional arguments but 3 were given`.
- Correct approach used in V3.1: create the circle in the default XY plane, then rotate it 90 degrees around the X axis with `rs.RotateObject(..., axis=(1, 0, 0))` to place the ring shank in the XZ plane.
- Keep this API behavior in mind for future RhinoScriptSyntax scripts; do not pass a normal as a third positional argument to `rs.AddCircle()`.

### Unit handling
- Design parameters are specified in millimeters.
- Convert values to the active Rhino document units using `Rhino.RhinoMath.UnitScale(Rhino.UnitSystem.Millimeters, doc.ModelUnitSystem)`.
- This avoids treating millimeter dimensions as centimeters when the Rhino document is set to centimeters.

### V3.1 modeling approach
- Separate layers for shank, petal frames, radial wires, dome lattice, curved supports, and details.
- Three petal frames and their radial wires use curved 3D point paths rather than planar-only curves.
- Three raised lattice domes are formed from latitude rings and meridian arches.
- Curved supports connect the ring shoulders to the flower head.
- The geometry remains composed of separate objects on named layers for subsequent editing.

### Workflow and quality-control notes
- Continue delivering complete replacement scripts, not isolated line edits, because the user prefers to paste one complete script into Rhino 9 Python 3 Script Editor.
- For each iteration, inspect Top, Front, Right, and Perspective views before claiming the model matches the reference.
- Treat a successful script run as evidence of script execution only; inspect the resulting geometry before claiming visual correctness.
- The V3.1 iteration received positive comparative feedback ("the changes are better"). Further proportion, intersection, and jewelry-manufacturing checks remain necessary.
