# ChatShell Memory

This folder is the human-readable continuity layer for ChatShell and its AI-assisted development.

## Manual update command

When the user writes **«آپدیت بگیر»** (or simply **«آپدیت»** when clearly used as the update command), prepare a checkpoint from the current conversation.

The checkpoint must:
1. Record the current date, active project, objective, and exact current state.
2. Separate **DONE / VERIFIED**, **FAILED**, **IN PROGRESS**, and **NEXT**.
3. Preserve decisions, constraints, paths, filenames, versions, commands, test results, and unresolved errors that are needed to continue.
4. Record only facts supported by the conversation or verified tool output. Never turn assumptions into completed work.
5. Update the relevant files in this folder and any directly affected project documentation.
6. Keep unrelated local changes and staged files untouched.
7. Never include passwords, API keys, session tokens, private credentials, personal identifiers, or raw conversation captures.
8. Verify every GitHub write by fetching the resulting file/commit. Report local-PC sync separately; a GitHub update does not mean the user's Windows working copy was updated.

## Suggested structure

- `README.md` — this protocol and folder index.
- `ACTIVE-STATE.md` — latest compact project and feature checkpoint.
- `PROJECTS/` — one continuity file per substantial project when needed.
- `SESSIONS/` — dated checkpoint notes for important work sessions.
- `DECISIONS.md` — durable architecture and workflow decisions.
- `CHANGELOG.md` — concise history of memory updates.

Do not create a new dated session file for every tiny message. Prefer updating `ACTIVE-STATE.md`; create a session note when a meaningful milestone, handoff, or failure needs a durable record.

## Safety and synchronization

- The GitHub repository is the shared reference, not proof that local files are synchronized.
- Before modifying code, inspect the current repository branch and relevant files.
- Do not overwrite or commit unrelated changes.
- Prefer small, reviewable memory updates.
- After each update, report the exact branch, changed paths, commit SHA, verification result, and whether local sync remains pending.

## Current repository

- Repository: `realmrhd/ChatShell-1.0-Memory`
- Default branch observed: `main`
- Development branch previously used: `chatshell-initial-import`
- Main extension paths: `extension/content.js`, `extension/background.js`, `extension/manifest.json`

