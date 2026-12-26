# ChatShell Memory

This folder is the canonical, human-readable continuity layer for ChatShell and the AI-assisted work maintained in this repository.

## How to reload this memory in a new ChatGPT chat

When the user says **«مموری گیت‌هابمون رو بخون»**, do not guess from the current chat or rely only on model memory. Fetch the latest files from the repository's **main** branch in this order:

1. `Memory/README.md` — this index and the update protocol.
2. `Memory/ACTIVE-STATE.md` — the current project state, verified work, failures, and next actions.
3. `Memory/CONTEXT-MONITOR-IMPLEMENTATION.md` — the detailed design, code branch, assumptions, tests, and known limitations for the Context Monitor.
4. Any additional project-specific files named by `ACTIVE-STATE.md`.

Then fetch the exact code files from the feature branch named in `ACTIVE-STATE.md` before proposing edits. The **main branch Memory folder is the index of record**; experimental code may remain on a separate feature branch until locally tested.

Never say a local PC file is synchronized just because the GitHub version exists.

## Manual update command

When the user writes **«آپدیت بگیر»** (or simply **«آپدیت»** when clearly used as the update command), prepare a checkpoint from the current conversation.

The checkpoint must:
1. Record the current date, active project, objective, and exact current state.
2. Separate **DONE / VERIFIED**, **FAILED**, **IN PROGRESS**, and **NEXT**.
3. Preserve decisions, constraints, paths, filenames, versions, commands, test results, and unresolved errors needed to continue.
4. Record only facts supported by the conversation or verified tool output. Never turn assumptions into completed work.
5. Update `ACTIVE-STATE.md` and the relevant detailed memory file(s).
6. Keep unrelated local changes and staged files untouched.
7. Never include passwords, API keys, session tokens, private credentials, personal identifiers, or raw conversation captures.
8. Verify every GitHub write by fetching the resulting file/commit. Report local-PC sync separately; a GitHub update does not mean the user's Windows working copy was updated.

## Suggested structure

- `README.md` — this protocol and folder index.
- `ACTIVE-STATE.md` — latest compact project and feature checkpoint.
- `CONTEXT-MONITOR-IMPLEMENTATION.md` — detailed context monitor architecture, branch, assumptions, test plan, and outcomes.
- `PROJECTS/` — one continuity file per substantial project when needed.
- `SESSIONS/` — dated checkpoint notes for important milestones or handoffs.
- `DECISIONS.md` — durable architecture and workflow decisions.
- `CHANGELOG.md` — concise history of memory updates.

Do not create a new dated session file for every tiny message. Prefer updating `ACTIVE-STATE.md`; create a session note when a meaningful milestone, handoff, or failure needs a durable record.

## Safety and synchronization

- The GitHub repository is the shared reference, not proof that local files are synchronized.
- Before modifying code, inspect the current repository branch and relevant files.
- Do not overwrite or commit unrelated changes.
- Prefer small, reviewable memory updates.
- Keep experimental changes on a feature branch until tests pass.
- After each update, report the exact branch, changed paths, commit SHA, verification result, and whether local sync remains pending.

## Repository

- Repository: `realmrhd/ChatShell-1.0-Memory`
- Default branch: `main`
- Current Context Monitor prototype branch: `feature/context-monitor-prototype`
- Prototype base branch: `chatshell-initial-import`
- Main extension paths: `extension/content.js`, `extension/background.js`, `extension/manifest.json`


## Response and execution-code rule

When proposing a concrete next step or solution that requires a command or code, include the complete, ready-to-run code in the SAME response as the explanation and analysis. Do not merely announce that code will be provided later, ask the user to request it again, or end with a vague offer to provide it. Prefer one consolidated runnable block, with safe defaults, explicit paths, checks, and clear statements of what it changes. If a step is analysis-only, provide the exact command that performs that analysis. If code cannot safely be supplied yet, explain the specific blocker and provide the safest useful diagnostic command in that same response. The user should not need to spend another message asking for the code; this is also important to conserve conversation context.


## Ui / Ui.Vision Desktop Automation

Dedicated history and code archive: [Memory/ui/README.md](ui/README.md). Start there for the Ui.Vision host architecture, request/error history, verified outcomes, and archived Host source. The original source remains at `tools/UiVisionMcpHost.js`.
