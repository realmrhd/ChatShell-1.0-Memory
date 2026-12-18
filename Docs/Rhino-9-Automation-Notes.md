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

## 2026-12-16 — V3.1 screenshot review and V3.2 design direction

### Evidence from the user's four-viewport Rhino screenshot
- The user supplied a Rhino 9 screenshot showing Top, Perspective, Front, and Right viewports with the V3.1 model selected in wireframe display.
- The vertical ring-shank orientation is now visibly established: Front shows a near-circular shank profile, while Right shows the shank edge-on/vertical. This is a meaningful improvement over the earlier incorrectly oriented ring.
- Perspective shows the ring shank and three-lobed flower head as separate readable masses, but the flower still reads more like three overlapping round, radially wired discs than softly sculpted petals.
- Top shows long, straight horizontal extensions on both sides of the flower head. These visually dominate the transition and should be investigated and replaced with shaped, curved shoulder/support transitions if they are indeed the support geometry.
- Front and Right indicate that the head is raised above the shank, but the head-to-shank transition still appears narrow and mechanically simple compared with the delicate reference jewelry.
- The screenshot is in wireframe; it does not establish how the surfaces shade, whether all surfaces are closed/manifold, or whether the model is suitable for casting or manufacture.

### Visual diagnosis — observations versus interpretation
Observed:
1. Three lobes are present and arranged as a flower.
2. Radial wire structures are dense and visually prominent.
3. The lobes appear relatively disc-like in Perspective rather than visibly cupped/volumetric.
4. Straight lateral extensions are visible in Top.
5. The ring shank is upright and the head is elevated.

Interpretation / proposed improvement:
- Preserve the corrected shank orientation and use it as the V3.2 foundation.
- Rebuild the three petals as distinct shallow, cupped 3D forms with a clear inner and outer rim; avoid merely adding more radial wires.
- Make the wirework conform to each petal's 3D surface, with a more deliberate and less visually crowded pattern.
- Rework the three raised woven centers/domes so their relief is legible and proportionate to the petal frames.
- Replace the visually straight lateral extensions with two graceful curved shoulder arms that emerge from the shank and support the underside of the flower head. Confirm which existing objects create the extensions before deleting or replacing them.
- Refine the tilt and elevation of the flower head relative to the shank, while retaining the current overall upright ring plane.
- Keep the geometry as separate editable objects on clearly named layers.

### V3.2 build strategy
1. Retain the V3.1 shank as the geometric baseline unless later screenshots reveal a shank defect.
2. Rebuild the head and petal geometry rather than layering additional detail onto the current disc-like construction.
3. Build and inspect the petal volumes and rims first; add surface-following filigree only after the petal surfaces look correct.
4. Build the curved shoulder/support arms and verify their transitions in Front, Right, and Perspective.
5. Add the raised lattice centers last and tune wire density for visual delicacy.
6. Keep V3.1 in its own Rhino file or preserve a duplicate before testing V3.2.

### Validation requirements
- Review Top, Front, Right, and Perspective after each major geometry stage.
- Switch from Wireframe to Shaded or Rendered to inspect actual surface volume and intersections.
- Check for unintended overlaps, naked edges, invalid surfaces, and non-closed solids before making any manufacturing-readiness claims.
- Do not infer hidden geometry, exact dimensions, or manufacturing suitability from the screenshot alone.
- The user's feedback that V3.1 is better is comparative approval of the improvement, not final approval of the ring design.



## 2026-12-18 — Rhino 9 window discovery through ChatShell

### Confirmed evidence from ChatShell requests 0003–0008

- ChatShell authentication was restored: request 0002 completed with exit code 0.
- Rhino process was found dynamically as PID 11172. PID is session-specific and must not be hardcoded.
- `Get-Process Rhino` returned `MainWindowHandle=8390738`, but this was NOT the visible Rhino document window. Its Win32 class was `Afx:00007FFA73F60000:20`, with an empty title.
- UI Automation against that handle found zero Edit controls; RawViewWalker also returned an element whose properties could not be read. These results do not indicate that Rhino has no command control; they indicate the wrong handle was used.
- Win32 `EnumWindows` enumeration identified the actual visible document window:
  - HWND observed: `2425436`
  - Title: `moon_full - Rhinoceros 9 Commercial`
  - Class: `Afx:00007FFA7E500000:8:0000000000010003:0000000000000000:00000000035A08D3`
  - Visible: True
- The same enumeration found a hidden Script Editor window (title `Script Editor`) and other Rhino-owned windows. Do not select a window by process ID alone; identify the visible document window by its title/class and visibility.
- UI Automation against HWND 2425436 successfully exposed the real control tree (169 elements inspected). It contains the four viewport windows (Top, Front, Perspective, Right), dock bars, and the command-area controls.
- The command-area subtree contains two adjacent `ControlType.Edit` elements with class `TextBox`, with a `ControlType.Text` element named `Command:` between them. The same tree also contains many unrelated Edit controls in the Render panel. Therefore, do NOT select the first Edit found globally.
- This is the first confirmed live UIA evidence identifying the command area in the current Rhino 9 session. Next step is to inspect the two command-area Edit controls' bounding rectangles, focusability, and parent context, then focus the correct one and verify focused ProcessId equals the Rhino PID before sending a harmless test command.
- No Rhino command was sent in requests 0003–0008; no test sphere creation has been confirmed.
- The latest Win32 window enumeration code completed successfully in request 0006/0007, and the UIA ControlViewWalker inspection completed successfully in request 0008.

### Corrected automation rule

1. Find the Rhino process dynamically.
2. Enumerate its top-level Win32 windows.
3. Select the visible document window whose title contains `Rhinoceros 9 Commercial` (do not hardcode the observed HWND).
4. Build the UIA root from that window handle, not blindly from `Process.MainWindowHandle`.
5. Identify the command input by its relationship to the `Command:` label and its parent/geometry; ignore Render-panel Edit controls.
6. Only then call `SetFocus()`, verify the focused element's ProcessId, and send a command.


## 2026-12-18 — Command-area Edit controls isolated (ChatShell request 0009)

- UIA enumeration of the correctly identified visible Rhino document window returned 10 Edit controls.
- The first two controls are spatially separate from the Render-panel numeric fields:
  - Edit index 0: visible/focusable, class TextBox, bounding rectangle (781, 87, 1105, 62).
  - Edit index 1: visible/focusable, class TextBox, bounding rectangle (883, 153, 979, 31).
  - Edit indices 2–9 are lower/right-side fields in the Render panel and must not be used as the command input.
- Based on the control-tree ordering and geometry, index 0 is likely the command history/display area and index 1 is likely the command-entry field adjacent to the Command: label. This identification is a strong hypothesis, not yet confirmed by a focus/send test.
- Next test: focus Edit index 1, verify FocusedElement belongs to the Rhino PID and its bounding rectangle matches the selected control, then send the harmless/obvious test command _Sphere 0,0,0 5. Confirm visually in Rhino that the sphere appears before treating command delivery as successful.


## 2026-12-18 — Moon source image inserted as Rhino picture frame

- User successfully ran a Rhino 9 Python 3 Script Editor script that inserted `F:\\Moon-Project\\moon_source_crop.png` as a picture frame.
- Confirmed API: `sc.doc.Objects.AddPictureFrame(plane, image_path, False, width, height, True, True)`.
- The plane was WorldXY with origin at (-diameter/2, -diameter/2, 0), centering the image on the origin.
- Dimensions are specified in millimeters and converted to active document units with `Rhino.RhinoMath.UnitScale(Rhino.UnitSystem.Millimeters, sc.doc.ModelUnitSystem)`. The user's Rhino document is in centimeters; 200 mm therefore becomes 20 document units.
- The script removes only an existing object named `MOON_IMAGE_REFERENCE`, then creates and names the new frame.
- User-confirmed Rhino output:
  `SUCCESS: Moon image inserted.`
  `Reference diameter: 200 mm`
- Failed API assumptions to avoid:
  - `rhinoscriptsyntax.AddPicture` does not exist in this Rhino environment.
  - `Rhino.DocObjects.RhinoObject.CreatePictureFrame` is not a valid callable API here.
- The confirmed full script is archived at `Moon-Project/Scripts/Moon_Image_Reference_V1.0.py`.
- Next Moon stage: create a diagnostic image-derived crater-boundary overlay only. Do not generate crater patches or alter the base mesh until the user visually approves the traced boundaries against the source image. V1.3 independent crater patches remain rejected and must not be reused.
