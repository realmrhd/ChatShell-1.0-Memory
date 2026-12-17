# ChatShell Practical Automation Training Archive

Updated: 2026-12-17  
Purpose: preserve reusable methods learned in hands-on ChatGPT sessions. This is a curated technical record, not a verbatim transcript of every chat.

## Evidence labels

- **CONFIRMED**: a user-visible result or explicit user confirmation was recorded.
- **PARTIAL**: a method ran or a step was reached, but the end result was not verified.
- **FAILED**: the attempt failed; preserve the cause to avoid repeating it blindly.
- **PROPOSED**: a design or workflow was suggested but not demonstrated.

Never upgrade PARTIAL/FAILED/PROPOSED to CONFIRMED without new evidence.

---

## 1. Windows UI inspection and automation

### 1.1 Inspecting Windows Settings with UI Automation

**Environment:** Windows 10; PowerShell 5.1; Windows Settings > Default apps.

**Observed method (PARTIAL/CONFIRMED for inspection):**
1. Load UI Automation assemblies in each fresh PowerShell process:
   ```powershell
   Add-Type -AssemblyName UIAutomationClient
   Add-Type -AssemblyName UIAutomationTypes
   ```
2. Identify the relevant process/window first; do not assume the chooser is a separate process/window.
3. Obtain the Settings window as an AutomationElement.
4. Search descendants using control types, names, and AutomationIds; use `FindAll`, `FindFirst`, `TreeScope.Descendants`, and `PropertyCondition`.
5. Inspect available patterns before invoking them. `InvokePattern` can report success without proving that the desired UI transition occurred.
6. Verify the resulting visible selection and/or file association independently.

**Observed controls:**
- Music player button: `SystemSettings_DefaultApps_Audio_Button`
- Email button: `SystemSettings_DefaultApps_Email_Button`
- File extension rows included `.3dm` and `.3dmbak`, associated with Rhino 9.
- The MP3 row was found and initially associated with Windows Media Player.

**Important distinction:** Reading the Settings UI and locating controls was successful. An InvokePattern call on the MP3 row did not, by itself, prove that the app picker opened or that the association changed.

### 1.2 Changing the default MP3 player

**User's exact scope:** change only `.mp3` to KMPlayer; leave other music settings and file associations unchanged.

**Recorded outcome:** An earlier session ultimately reported that the MP3 association was changed between Windows Media Player and KMPlayer in both directions using a visual/UI workflow. The 2026-12-11 continuity note records the successful sequence:
`Find -> Focus -> Enter -> Find Target -> Focus -> Enter -> Verify`.

**Caution:** The earlier 2026-12-10 UI Automation-only attempt was incomplete. A successful `InvokePattern` return was not sufficient. The later end-to-end UI sequence is the evidence to prefer.

**Do not:**
- Change unrelated extensions.
- Edit Windows UserChoice registry hashes.
- Assume an exit code of 0 proves the association changed.
- Repeat the old chooser attempt without inspecting the current window and focus state.

### 1.3 PowerShell diagnostic lessons

- PowerShell's automatic variable `$matches` conflicted with a script variable named `$matches`, causing `AddHashTableToNonHashTable` errors. Use a different variable name (for example, `$foundControls`).
- ChatShell starts a fresh PowerShell process per request. Assemblies loaded with `Add-Type` do not carry over; load them again in every request.
- Inspect foreground process/window and control tree before repeated UI probing.
- A button/control being discoverable is not the same as its action succeeding.
- Verify with independent evidence after every UI action.

---

## 2. Windows music playback

### 2.1 Playlist-based playback attempt

**Recorded method (PARTIAL):**
- Search Desktop music folders with names such as Music / موزیک / موسیقی.
- Recursively scan common audio extensions:
  `.mp3, .wav, .wma, .m4a, .aac, .flac, .ogg, .mid, .midi`.
- Generate a temporary Windows Media Player playlist at:
  `%TEMP%\\ChatShell-Music.wpl`
- The playlist uses WPL (XML/SMIL-style) format.
- Launch `wmplayer.exe` with `Start-Process` and check whether the process exists.

**Verification gap:** The transcript summary records playlist creation and launching the player, but does not contain a user-confirmed audible playback result. Treat this as a repeatable candidate workflow, not a proven successful playback lesson, until audio output is checked.

### 2.2 Verification requirements for future playback

A future ChatShell playback routine should separately verify:
1. Files were found (count and representative paths).
2. Playlist file was written and is valid XML/WPL.
3. Player process launched.
4. The intended playlist or track is loaded.
5. Playback state is active, and the user confirms sound is audible when necessary.

A running player process alone does not prove that music is playing or that sound is audible.

---

## 3. Adobe Photoshop CS4 automation

### 3.1 COM + ExtendScript experiment

**Environment observed:** Adobe Photoshop CS4 was running on Windows 10.

**User's test goal:** as a pre-core automation test, create a square in Photoshop in one to three code attempts, without modifying or saving over existing documents.

**Chosen approach:** use Photoshop COM automation and ExtendScript through `Photoshop.Application` / `DoJavaScript`, rather than relying only on mouse clicks.

**Intended test document and geometry:**
- Document name: `ChatShell_Square_Test`
- Canvas: 800 × 800 pixels, RGB, white background.
- Layer: `ChatShell - Black Square`
- Black square selection bounds: (150,150) to (650,650), i.e. 500 × 500 pixels.
- Do not save or alter pre-existing documents.

**Attempt 1 — FAILED verification:**
- COM connection to Photoshop was reached.
- The returned result included `Units.CM`.
- PowerShell reported that Photoshop had not confirmed square creation.
- Therefore, do not claim the square was created by this attempt.

**Attempt 2 — PARTIAL / outcome missing:**
- Revised script was designed to find or reuse `ChatShell_Square_Test`, find or create the named layer, create/fill the square, restore ruler units, and return explicit `SUCCESS` or `ERROR`.
- The available conversation summary does not contain a final user confirmation of the resulting square.

**Reusable lesson:** COM connection success is not task success. Require an explicit script result and inspect the actual Photoshop document/layer/bounds. Preserve the non-destructive constraint: do not modify existing user documents or save without permission.

**Still missing:** the complete final ExtendScript/PowerShell source and a confirmed screenshot/result. Recover these from the original chat export before treating this as a finished Photoshop recipe.

---

## 4. Rhino 9: reference image to geometry

### 4.1 Place and inspect a reference image

**CONFIRMED user session:** 2026-12-10.

- Rhino 9 command used: `_Picture`.
- Image path: `C:\\Users\\SM\\Desktop\\z2.png`.
- Image size: 884 × 809 pixels.
- Rhino created a textured Brep image surface, one face / four edges, and the image object was locked.
- Reported dimensions: approximately 35.896 × 32.850 mm.
- Reported bounds: X 0.254–36.150, Y 0.382–33.233.
- Texture/material display was confirmed.

This establishes that a 2D reference image can be placed in the Rhino model space and inspected as a surface. It does not mean Rhino has inferred the hidden 3D geometry from the photo.

### 4.2 Pixel-threshold mesh experiment

**PARTIAL: technically valid mesh, visually unsuitable as final jewelry.**

A RhinoPython script used:
- `Rhino`
- `scriptcontext`
- `System.Drawing`
- `System`
- RhinoCommon mesh APIs

The script located the textured Brep, sampled/thresholded dark pixels, filtered connected components smaller than 5 pixels, and generated a mesh with nominal 0.8 mm thickness on layer `03_AUTO_3D_MESH`.

**First run issue:** `name 'System' is not defined`. The corrected run imported/used the required namespace.

**Verified technical result:**
- Valid, closed mesh.
- 31,132 vertices.
- 30,406 faces.
- Nominal thickness: 0.800 mm.
- Object ID: `b8550508-02a3-4fc5-900c-5d112e2fabfe`.

**User's visual assessment:** the perspective view showed many thin pixel walls/columns rather than a clean unified jewelry form. This was explicitly incomplete and not final jewelry geometry.

**Lesson:** a watertight/closed mesh and high vertex count do not prove good design geometry. Pixel extrusion can preserve image noise and create disconnected or column-like structures. For jewelry, inspect silhouette, connectedness, smoothness, thickness, and editability; use the image as a reference, not as a direct source of pixel columns.

---

## 5. Rhino 9: Python automation and jewelry modeling

The more detailed, evolving Rhino execution record is maintained separately:
[Rhino-9-Automation-Notes.md](Rhino-9-Automation-Notes.md).

Key lessons recovered from sessions dated 2026-12-16:

### 5.1 Opening Script Editor through ChatShell

- Rhino process discovery was successful; PID values are session-specific and must not be hardcoded.
- UI Automation found multiple Edit controls and the visible `Command:` area.
- `WScript.Shell.AppActivate($rhino.Id)` failed in the tested setup.
- Foreground-window API attempts alone did not reliably activate Rhino.
- Reliable observed route: load UI Automation assemblies in each PowerShell process, obtain Rhino's main AutomationElement, enumerate Edit descendants, focus the suitable command input, verify the focused element's ProcessId matches Rhino, then send the command.
- ChatShell successfully sent `ScriptEditor`; user confirmed Script Editor opened.

### 5.2 Rhino Python 3 compatibility lessons

- Rhino 9 Script Editor uses Python 3 in the recorded workflow.
- Avoid invalid import syntax such as `import System.Drawing.Color as Color`.
- If using `System.Guid.Empty`, explicitly import `System`; better avoid unnecessary .NET imports when possible.
- `rs.AddLayer(name, (r, g, b))` accepts RGB tuples.
- Normalize `rs.AddPipe` return values: do not assume the result is always a list.
- `rs.AddCircle()` accepted center and radius only in the tested environment; passing a third plane/normal argument raised an error. Create in XY and rotate with `rs.RotateObject` when needed.
- Convert millimeter parameters to document units with:
  `Rhino.RhinoMath.UnitScale(Rhino.UnitSystem.Millimeters, doc.ModelUnitSystem)`.
- Provide complete replacement scripts rather than asking the user to patch individual lines.

### 5.3 Ring prototype and three-petal ring iterations

A corrected complete Python 3 script was run in Rhino 9 Script Editor on 2026-12-16. Rhino returned:

```text
RING MODEL BUILD FINISHED
Gold bypass shank
Five point raised star
Faceted center diamond
Four gold prongs
Separate editable layers
```

This confirms that the script reached its completion report. It does not alone prove visual correctness or manufacturing readiness.

A later three-petal openwork ring V3.1 iteration received positive comparative feedback from the user. The model used a vertical ring shank, tilted flower-head coordinate system, curved petal paths, radial wires, three raised lattice domes, and curved supports. Screenshot review found:
- Shank orientation visibly improved.
- Flower lobes still read too much like overlapping wired discs rather than cupped petals.
- Straight lateral extensions were visually dominant.
- Wire density was visually prominent.
- Shaded/rendered surface quality and manufacturing suitability were not established by the wireframe screenshot.

**V3.2 direction:** preserve the improved shank; rebuild petals as shallow cupped 3D forms with distinct rims; make wirework follow the 3D surface; replace straight extensions with graceful curved supports after identifying the responsible objects; inspect Top, Front, Right, Perspective, and Shaded/Rendered views. Preserve V3.1 before experimentation.

### 5.4 Execution and quality gates

- Opening Script Editor is confirmed; automated loading/running of a saved .py file through ChatShell was not confirmed in the earlier notes.
- A sent command or PowerShell exit code is not proof that Rhino created geometry.
- Require Rhino-side completion output and object verification.
- Inspect at least Top, Front, Right, and Perspective; use Shaded/Rendered for volume and intersections.
- Check naked edges, invalid surfaces, closed solids, overlaps, and dimensions before manufacturing claims.
- Keep objects on separate named layers and preserve earlier versions before major rebuilds.

---

## 6. IDM download automation and installer verification

**CONFIRMED user result (2026-12-11):**
- IDM executable: `C:\\Program Files (x86)\\Internet Download Manager\\IDMan.exe`
- Command-line pattern:
  ```text
  /d <url> /p <folder> /f <filename> /n
  ```
- Download completed to `F:\\ChatShell-Downloads\\OllamaSetup.exe`.

**Installer verification workflow:**
- Check file existence and metadata with PowerShell.
- Use `Get-AuthenticodeSignature`.
- Require `Status = Valid` and a signer matching Ollama Inc. before launching.
- Configure model storage separately (recorded target: `F:\\ChatShell-Models`).
- Launch installer with `Start-Process`, then verify installation using `Get-Command ollama` and `ollama --version`.

Do not treat download completion as proof of installer authenticity or successful installation.

---

## 7. General operating principles learned

1. Observe the actual target application/window before acting.
2. Prefer semantic UI Automation controls over blind coordinates when available.
3. Use keyboard focus and visible state verification when UI Automation patterns do not trigger the expected transition.
4. Distinguish command sent, process launched, script completed, object created, and user-approved visual result. These are different evidence levels.
5. Preserve the user's explicit scope; for the default-player task, only MP3 was in scope.
6. Keep operations non-destructive unless the user explicitly authorizes saving or changing existing work.
7. Give the user complete, runnable replacement scripts and concise execution steps.
8. Keep exact errors and failed approaches in the archive so they are not repeated without reason.
9. Record the date, application version, environment, exact inputs, observed output, and verification method for every new lesson.
10. Never present a proposed workflow as something already learned through successful execution.

---

## 8. Recovery gaps / next archive pass

The current record is a curated recovery from available conversation summaries and existing project notes. It is not yet a complete verbatim archive.

Still to recover from ChatGPT data export / original conversations:
- Full chronological transcripts and exact message timestamps.
- Exact Photoshop COM/ExtendScript source and final visual evidence.
- Full source scripts for the Rhino reference-image mesh experiment and ring iterations.
- Any additional Photoshop tasks beyond the square test.
- The final audible result of the WPL music playback experiment.
- Any other hands-on application lessons not surfaced in the recovered summaries.

**Do not delete old ChatGPT conversations yet.** First export the ChatGPT data, retain the original export in a safe local backup, import the relevant conversations into this repository, then compare the imported archive against this index. Delete old chats only after the user has checked that the raw transcripts and important attachments are preserved and readable.
