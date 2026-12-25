# Windows UI Automation — Project Memory

**Repository:** `realmrhd/ChatShell-1.0-Memory`  
**Branch:** `memory`  
**Folder:** `Windows-UI-Automation/`  
**Language:** Persian documentation; English technical identifiers and code.

## Mission

Build a dependable Windows method for discovering, reading, and controlling desktop application interfaces using PowerShell and Windows UI Automation (UIA), while using application-specific APIs or scripting bridges when they are more reliable.

## Operating principles

1. Identify the foreground window and its owning process before inspecting controls.
2. Inspect real UIA elements and record `Name`, `ControlType`, `AutomationId`, `Enabled`, and `Offscreen`; also capture useful supporting properties such as `ClassName`, process ID, and native window handle.
3. Never treat `AutomationId` alone as proof that an element is the intended target.
4. An element that is offscreen, unavailable, disabled, or not backed by a usable control pattern is not a successful control target.
5. Before clicking, typing, or changing a setting, identify the exact target and verify its current state and supported pattern.
6. Do not change Windows settings without the user's explicit permission.
7. Separate discovery, read, action, and post-action verification. A command returning without an exception is not proof that the UI changed.
8. Keep evidence and status separate: **confirmed**, **attempted but failed**, and **not yet tested**.

## Files in this folder

- [01 — Method and architecture](01-Method-and-Architecture.md): repeatable workflow and decision rules.
- [02 — PowerShell UIA Inspector](02-PowerShell-UIA-Inspector.ps1): read-only foreground-window and UIA tree inspector.
- [03 — Case studies and failures](03-Case-Studies-and-Failures.md): Photoshop, Rhino, Default Apps, and lessons from prior work.
- [04 — Test matrix](04-Test-Matrix.md): requested application inventory and evidence status.

## Important scope distinction

Windows UI Automation, COM automation, and application scripting are different mechanisms:

- **UIA** discovers and interacts with accessible UI controls.
- **COM** can expose an application's object model (for example, Photoshop automation).
- **Scripting/command bridges** send commands into an application (for example, Rhino Python via the ChatShell bridge).

They may be combined, but success through one mechanism must not be reported as proof that another mechanism worked.

## Current baseline

The historical work establishes several real connection paths, but not every requested application has been tested. The test matrix is the source of truth for per-application status. The included inspector is a reusable read-only baseline; it must be run and validated on the target Windows machine before its compatibility is marked confirmed.


## Universal application workflow

The research-first method applies to all desktop applications, not only Windows UI surfaces. For every task, research and verify application launch/readiness/startup dialogs first; then separately research the requested workflow inside the application; map each step to UI/API/COM/scripting operations and independent verification; execute sequentially and verify after each action. Never guess at startup dialogs with destructive or sensitive consequences. If reliable launch automation is not possible, ask the user to launch the app and leave it ready, then automate the remaining task. See the method document, section 8.
