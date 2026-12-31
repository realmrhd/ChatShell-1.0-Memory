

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
