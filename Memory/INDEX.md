# ChatShell Memory Index

This file is the navigation map for the project memory. Do not put all project code, logs, and decisions into one large document. Keep each subject in its own focused file and use this index to decide what to read.

## How to retrieve project knowledge

1. Read this index first.
2. Identify the task category.
3. Read only the relevant category overview and the specific implementation/history files needed.
4. If a task crosses categories, read the smallest relevant set from each category.
5. Prefer current architecture/decision documents over old request logs. Use history to recover context, not as the default source of truth.
6. Never fetch the entire repository memory for an ordinary task.

## Current categories

| Category | Purpose | Current files |
|---|---|---|
| Architecture | System design, component responsibilities, end-to-end agent flow | [AI Agent Architecture](architecture/AI-AGENT-ARCHITECTURE.md) |
| UI and workspaces | Extension UI, workspace layout, icons, release organization | [UI README](ui/README.md), [UI Request History](ui/REQUEST-HISTORY.md) |
| Bridge | Bridge implementation, routes, authentication, runtime and configuration | Bridge-specific documents are to be split out as this area grows; source code remains in the project repository, not duplicated here |
| Ui.Vision | Desktop/browser automation, adapter, macros, authoring and verification | Ui.Vision-specific guide is to be added as a separate focused document |
| Knowledge and memory | Retrieval rules, GitHub raw-file selection, memory conventions | This index and the architecture document define the initial retrieval approach |
| Operations and releases | Setup, backups, tests, promotion and rollback | Release workflow is currently documented in [UI Request History](ui/REQUEST-HISTORY.md); split into its own file when it becomes substantial |
| Request history | Chronological record of decisions and work outcomes | [UI Request History](ui/REQUEST-HISTORY.md) |

## File organization rules

- One file should have one clear subject and a useful title.
- Keep architecture/decisions separate from chronological request logs.
- Keep source code in the actual project repository; memory should explain where it is, why it exists, how to use it, and its verified status.
- Do not copy large code files into memory. Link to repository paths and record commit/hash/version when useful.
- Separate verified facts, user-approved decisions, proposals, and pending work. Never present a proposal as implemented.
- Keep secrets, token values, credentials, private keys, and personal data out of GitHub.
- Update this index whenever a new memory category or important document is added.
- When asked to "read the memory", start here and return a categorized reading plan: what to read now, what is optional, and what is historical/not needed for the current task.
