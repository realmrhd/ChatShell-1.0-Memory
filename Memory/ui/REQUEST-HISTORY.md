

## 2026-12-31 — Workspace architecture simplified: one repair ChatShell, ChatShell3, Public and Update

**DECISION — USER APPROVED; IMPLEMENTATION PENDING**
- The user reconsidered the original two-way ChatShell1/ChatShell2 update arrangement and proposed removing both numbered workspaces. One single ChatShell repair/development workspace is enough; it is used when the Bridge or Extension needs troubleshooting/fixing and to prepare updates for ChatShell3.
- The intended Desktop structure is now:
  - `Desktop\ChatShell\ChatShell` — single repair/development workspace (replaces ChatShell1 and ChatShell2).
  - `Desktop\ChatShell\ChatShell3` — stable integration/reference version. Only reviewed and successful changes are promoted here.
  - `Desktop\ChatShell\ChatShellPublic` — distributable copy of ChatShell3 for independent AI systems to work on. Each AI must record its identity/name, date, version, Bridge version and changes.
  - `Desktop\ChatShell\ChatShellUpdate` — daily operational version; updated only from a tested/approved ChatShell3 release.
  - `Desktop\ChatShell\Library\CS` — central project archive/resources.
- Version icons should be distinct and visually recognizable: repair ChatShell gets its own CH identity; ChatShell3 = CH3; Public = CHP; Update = CHU. The previous idea of CH1/CH2 is dropped. Preserve existing icon files before replacing them.
- Tokens: use one token per independently running Bridge instance, not one token shared across simultaneously running instances. If the workflow runs only one Bridge instance at a time, one token for that instance is enough. Keep token values local and out of GitHub. Separate Bridge instances also require non-conflicting ports and isolated configuration/state paths.
- Previously identified known-good extension baseline: `ChatShell_Updated_BACKUP_20261226_065059\extension`. Keep it intact as the source baseline during initial setup.
- The user asked whether manual assistance is required. Folder creation, independent copying, icon generation, metadata and installer packaging should be automated with PowerShell where feasible. User may still need to run the script locally and approve Chrome extension loading/installation or Windows prompts.
- **No local implementation has been performed yet.** This entry records the approved design only; do not claim folders, tokens, icons, Bridge instances, Extension IDs or installers already exist.

### Release flow
1. Repair workspace diagnoses/fixes Bridge or Extension defects.
2. Prepare candidate changes for ChatShell3; verify them before integration.
3. ChatShell3 is the stable integration point and source for public copies.
4. ChatShellPublic is given to external AI systems; collect each AI's version/build metadata and change record, then review/test candidates in isolation before integrating.
5. Promote only verified ChatShell3 releases to ChatShellUpdate.
6. Keep backups and rollback paths for every promotion; do not share live mutable files between workspaces.
