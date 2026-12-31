

## 2026-12-31 — Simplified multi-version workspace plan

**DECISION — APPROVED IN CONVERSATION; LOCAL SETUP NOT YET EXECUTED**
- The user chose to remove the separate ChatShell1 and ChatShell2 workspaces. One single repair/development workspace is sufficient for diagnosing and fixing Bridge or Extension issues and preparing updates for ChatShell3.
- Planned Desktop root: `ChatShell`.
- Planned children: `ChatShell` (single repair workspace; replaces the proposed ChatShell1/ChatShell2 pair), `ChatShell3` (accepted stable/reference integration target), `ChatShellPublic` (copy distributed to different AI systems for proposed changes), `ChatShellUpdate` (daily operational/stable installation), and `Library\CS` (central archive/resources).
- The user's previously identified working extension baseline is `ChatShell_Updated_BACKUP_20261226_065059\extension`. Preserve it unchanged while creating the new layout.
- Workflow: external AI proposals are made against a copy of ChatShell3 in ChatShellPublic; each proposal must identify AI/tool name, version, date, Bridge version and change summary. Candidate changes are reviewed/tested in the repair workspace, then successful changes are integrated into ChatShell3, and only verified ChatShell3 releases are promoted to ChatShellUpdate.
- Each workspace must have independent files (no shared live files or junctions between versions). Extension icons should visibly identify CH3, CHP and CHU; the single repair workspace receives its own distinct CH icon. Preserve original icons in backup before replacement.
- Token policy: do not duplicate tokens blindly. Each independently running Bridge instance must have its own secret token and non-conflicting port/configuration. If only one Bridge instance is running at a time, a single token for that instance is sufficient. Never commit tokens or their values to GitHub; record only local token file paths.
- This is a plan only. No Desktop folders, project copies, icons, extension IDs, tokens, installers or Bridge configurations have been created or changed by this documentation update.


## 2026-12-31 — Four workspace token locations and Bridge health check

**OBSERVED LOCALLY BY THE USER; TOKEN AUTHENTICATION NOT YET PROVEN**
- The four active workspace token files were located at:
  - `Desktop\\ChatShell\\ChatShell\\chatshell.token`
  - `Desktop\\ChatShell\\ChatShell3\\chatshell.token`
  - `Desktop\\ChatShell\\ChatShellPublic\\chatshell.token`
  - `Desktop\\ChatShell\\ChatShellUpdate\\chatshell.token`
- The separate Ui.Vision host token is at `%LOCALAPPDATA%\\ChatShell\\UiVisionMcp\\host-token.txt`. It is not the same thing as a ChatShell Bridge token.
- On 2026-12-31, the user ran PowerShell request 0171. The local Bridge at `http://127.0.0.1:8765` responded, and GET `/health` returned HTTP 200 for each of the four workspace token files when sent in the `X-ChatShell-Token` header.
- Important limitation: `/health` may be public. HTTP 200 from that endpoint does **not** prove that the supplied token was checked or accepted. Do not record the four tokens as authenticated/verified based on request 0171.
- Earlier requests 0167 and 0169 were superseded (exit code 125); request 0171 completed successfully (exit code 0).
- Never print, paste, upload, commit, or otherwise expose token contents. GitHub stores only the local file paths and test conclusions, never secret values.
- Next verification step, if needed: inspect the actual Bridge authentication middleware and identify a protected, read-only endpoint or harmless authenticated request. Do not guess endpoint names or request bodies. Test one token at a time and avoid overlapping ChatShell commands, which can cause SUPERSEDED cancellation.
- No token files, Bridge settings, ports, or local project files were changed by this documentation entry.
