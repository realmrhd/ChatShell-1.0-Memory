# Active State — ChatShell Context Monitor & Continuity Memory

Last updated: 2026-12-24

## User goal

Build a lightweight ChatShell feature that estimates how much usable context remains in the current ChatGPT conversation and warns early enough to preserve a backup before the final approximately three message-turns.

The visible UI should be a slim translucent glass rail at the right edge of the ChatGPT page, with a green → amber → red risk scale. Red means: stop normal work and ask the user to run **«آپدیت بگیر»** immediately.

The monitor is an estimator, not an official ChatGPT counter. Never promise an exact number of remaining messages.

## Canonical memory reload

When the user says **«مموری گیت‌هابمون رو بخون»**, fetch these files from the repository's main branch:
1. `Memory/README.md`
2. `Memory/ACTIVE-STATE.md`
3. `Memory/CONTEXT-MONITOR-IMPLEMENTATION.md`
4. Then fetch the source files linked by the implementation document from the exact feature branch.

Do not rely only on current-chat context or saved model memory. The main branch Memory folder is the canonical index; experimental code stays separate until tested.

## Repository and branch facts

Repository: `realmrhd/ChatShell-1.0-Memory`

- Default branch: `main`.
- Existing development branch: `chatshell-initial-import`.
- GitHub compare showed these branches are DIVERGED: when comparing main (base) to chatshell-initial-import (head), the development branch is 11 commits ahead and 40 commits behind main. Do not merge or rebase them blindly.
- Their manifest was identical at the time checked, but their extension/content.js files differ.
- The development-branch content.js begins with an existing global MutationObserver wrapper that batches callbacks at 220 ms, plus a long-text insertion helper. Do not add another global observer patch.
- User's known Windows project folder from prior project context: `C:\Users\SM\Desktop\ChatShell_Updated`. This path was NOT inspected locally during this task.
- User said ChatShell and its Bridge are running. This assistant's tools did not have a direct connection to the user's localhost Bridge or Windows filesystem; do not claim local testing or local synchronization.

## Research conclusion

Candidates reviewed:
- joostmbakker/context-window-meter (MIT): useful idea for reading the conversation data ChatGPT already loads and active-branch parsing, but its actual current token estimator is heuristic, not true BPE; its model-limit table is manually hard-coded and may be stale.
- ZM-BAD/headroom (Apache-2.0): more mature multi-platform adapter architecture, per-turn breakdown and calibrated script-aware estimator. Its ChatGPT adapter describes the newer POST /backend-api/f/conversation send path and a history API flow requiring a bearer token. Integrating the complete architecture would be much heavier.
- katemptiness/chatgpt-context-meter: bundled o200k tokenizer and visible-DOM estimate with manual image/file penalties; useful as a reference, but visible DOM can omit hidden/virtualized context.

Decision: build a small isolated ChatShell prototype first. Do not import an entire extension or make invasive fetch/XHR patches.

## Current prototype

Feature branch: `feature/context-monitor-prototype`
Base branch: `chatshell-initial-import`
Latest feature-branch update commit: `7339b1a536c0372135c7130b5bb579a7342acb97`.

Files:
- `extension/context-monitor.js`
- `extension/context-monitor.css`
- `extension/manifest.json` (adds a separate ChatGPT-only content-script entry)

- `Memory/CONTEXT-MONITOR-IMPLEMENTATION.md`

The existing ChatShell content.js and background.js were not edited on the feature branch. The monitor adds no permissions, no Bridge route, no network request, no PowerShell operation, and no browser storage. It does not patch fetch/history/global MutationObserver. It creates one observer scoped to the ChatGPT main conversation element, uses event-driven navigation hooks, debounces updates by 1.2 seconds, and recalculates only dirty messages between full scans. Image and attachment detection checks the full message container. No polling loop is used.

The gauge is right-edge, translucent, vertical and clickable. It shows estimated remaining percentage; clicking opens a detail panel. The panel clearly labels the 27,648-token Free-tier ceiling as assumed, not detected. It is ChatGPT-only; Gemini and DeepSeek remain unaffected.

## Estimation assumptions — provisional, not verified

- Context limit default: 27,648 tokens, borrowed from Headroom's published ChatGPT Free-tier reference. This is not a verified live per-account or GPT-6 context limit.
- Visible text uses script-aware coefficients adapted from Headroom's published ChatGPT calibration: Arabic-script words 1.84, Latin words 1.29, Cyrillic words 1.77, CJK 0.82 per character, kana 0.78, Hangul 0.65.
- Hidden/system overhead: 15% of visible text plus 1,800 tokens.
- Large image penalty: 1,800 tokens each; detected file attachment penalty: 3,000 tokens each.
- Recent-turn reserve: average of the last three visible user/assistant turns × 3 × 1.25, with a 4,500-token floor.
- Amber threshold: 2.2× the three-turn reserve or 9,000 tokens, whichever is larger.
- Red threshold: the three-turn reserve.
- These are cautious starting assumptions only. DOM text, image/file payloads, tool outputs, system instructions, memory injection and context-limit selection may be incomplete or wrong. Persian is estimated in the Arabic-script bucket and needs calibration.

## Status

### DONE / VERIFIED
- Created Memory folder and its index/protocol on main.
- Created a dedicated feature branch from chatshell-initial-import.
- Added isolated monitor JS and CSS.
- Added a separate ChatGPT-only manifest entry; no existing ChatShell runtime file was replaced.
- Added detailed implementation and validation notes.
- Re-fetched GitHub files to verify they exist on the feature branch.
- Updated the main-branch Memory index and detailed implementation document so a new chat can reload this work.

### NOT VERIFIED / NOT DONE
- A temporary GitHub Actions workflow produced a failed run with no jobs and was removed.
- A working copy of the fetched JS source passed Node v22 `node --check`; the manifest passed JSON parsing. This is syntax validation only, not a browser/runtime test.
- The prototype has NOT been copied into the Windows ChatShell_Updated folder.
- Chrome has NOT been reloaded with this prototype.
- The live UI, CPU/RAM cost, accuracy, image/file penalties, SPA navigation and warning timing have NOT been tested.
- No local PC backup or local Git commit/push was performed.
- No exact remaining context for the current conversation is available.

## Next actions — in order

1. Read the full prototype source from feature/context-monitor-prototype and run a syntax check before local use.
2. Ask the user to run a read-only local status check in ChatShell_Updated: current path, Git branch/status, extension folder path, and manifest/content.js hashes. Do not overwrite or reset anything.
3. Back up the local extension folder before copying the two new files and manifest change.
4. Load the prototype on a long ChatGPT conversation and verify gauge, panel, route changes and counts.
5. Compare Chrome Task Manager CPU/memory and page responsiveness during a long streamed answer; if slow, disable immediately and revise observer scope/debounce.
6. Test Persian, English, code, images, files, web/tool results and conversation switching.
7. Calibrate context limit and token coefficients. Keep UI language explicit: “estimated”, not “exact”.
8. Only after tests pass, decide whether to merge the feature branch or cherry-pick the minimal files into the actual active local branch.
9. Later implement the manual “آپدیت بگیر” workflow that writes a safe checkpoint to local project memory and GitHub, with verification and no secrets.

## Manual update protocol

When the user says **«آپدیت بگیر»**, update this file and the detailed implementation document with verified current state, exact paths, commit IDs, test outcomes, failures and next actions. Verify each GitHub write by fetching the resulting file. Always report GitHub and local-PC synchronization separately.
