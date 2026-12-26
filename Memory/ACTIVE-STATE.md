# Active State — ChatShell Context Monitor & Continuity Memory

Last updated: 2026-12-24 (local preflight and GitHub comparison update)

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


## Local Windows preflight and GitHub comparison — 2026-12-24

### DONE / VERIFIED from ChatShell requests 0081–0083
- Local root exists: `C:\Users\SM\Desktop\ChatShell_Updated`; extension folder exists.
- The root and its parent folders contain no `.git` metadata. Do not run Git commands there or assume it is a Git working tree.
- Local extension inventory at preflight: `background.js` 2,696 bytes; `content.js` 89,745 bytes; `manifest.json` 1,444 bytes.
- Local manifest parses as valid JSON, Manifest V3, extension name `ChatShell`. Its existing content script serves ChatGPT, Gemini and DeepSeek using `content.js`.
- Backup created and hash-verified:
  `C:\Users\SM\Desktop\ChatShell_Updated\BACKUP_BEFORE_CONTEXT_MONITOR_20261224_234056\extension`
- Backup SHA256 matches:
  - `background.js`: `41FF7CBC3A834F38254B8F63CF16B3915DCFA222D5BCA167A00EC6BFFF02F296`
  - `content.js`: `3CC58A467C753DE7BAFA253C0C5B1A7D75488C35CC3D9A97B8CBF97D266696FF`
  - `manifest.json`: `B8521F0582C8C9584740D689243FC8FBDD0179DEEA2A54097F96C174DD5A199A`
- GitHub feature files downloaded successfully into:
  `C:\Users\SM\AppData\Local\Temp\ChatShell_ContextMonitor_Compare_20261224_234323`
- Downloaded SHA256:
  - `manifest.json`: `496B0238FA9AD8B949831D939654FA74A7F61E8011193D738D5BA872992B137F`
  - `context-monitor.js`: `6416A7FA599DE24DBE55A14E6232AE38D38D2EA0CE6E84FA17853A50C4C06449`
  - `context-monitor.css`: `C720A9C4A761E47994DB3CB90F154007D849D80378146FFEC29E98DE9797C357`
- Manifest difference is limited to `content_scripts`: GitHub adds a second ChatGPT-only entry for `context-monitor.js` and `context-monitor.css`; the original multi-host ChatShell entry remains unchanged. Permissions, host_permissions, background, name and manifest_version matched.
- No local project files were modified by the comparison.

### Current NEXT
1. Run syntax/JSON validation on the three staged GitHub files. This is the next safe action; do not install yet.
2. If checks pass, copy only `context-monitor.js` and `context-monitor.css` into the backed-up local extension folder and replace only `manifest.json` with a merged version preserving the existing local content script and adding the ChatGPT-only monitor entry.
3. Verify post-copy hashes and manifest JSON, then reload the unpacked extension in Chrome and test on ChatGPT.
4. Keep browser runtime, UI accuracy, CPU/RAM, navigation and warning timing marked NOT VERIFIED until actually tested.

### Mandatory response workflow
When explaining any next step that needs code or a command, provide the complete ready-to-run command in that same answer. Do not make the user ask again for the code. This instruction is important to avoid wasting conversation turns/context.

## Context Monitor validation output — 2026-12-24 (partial)

User ran the staged-file validation command in ChatShell. The supplied output confirms:
- context-monitor.js found, 13,481 bytes.
- context-monitor.css found, 4,265 bytes.
- manifest.json found, 1,192 bytes.
- The output then stops immediately after the heading "========== JAVASCRIPT SYNTAX ==========".

Interpretation:
- File-presence checks are VERIFIED PASS.
- JavaScript syntax result is UNKNOWN because neither the node --check result nor its exit code was included.
- CSS brace check, manifest JSON/registration checks, SHA256 output, and final validation-complete marker are NOT PROVIDED / NOT VERIFIED.
- No installation or local extension-file modification is authorized by this partial output. Keep the existing backup intact.
- NEXT: ask the user to paste the remainder of the same command output (starting after the JavaScript Syntax heading). Do not rerun or install yet. If Node is missing or the command stopped, provide a focused diagnostic/validation command; once every validation passes, provide the complete one-shot backed-up install-and-rollback script in the same response.


## User decision: isolated Context Monitor test copy — 2026-12-24

User clarified that the previous validation output truly ended at the JAVASCRIPT SYNTAX heading; there was no further output. Do not assume node --check passed or failed. The earlier validation command may have stopped or stalled at the Node invocation; diagnose with a bounded process wait and capture stdout, stderr, and exit code.

User prefers an isolated experimental copy: create a separate test extension directory alongside ChatShell_Updated, cloning the existing extension into it, then add only the staged context-monitor.js/context-monitor.css and merge the monitor content-script entry into the cloned manifest. Do not modify the original ChatShell_Updated folder or its extension files. Do not replace background.js/content.js in the original. The original remains the rollback/source-of-truth copy. If the isolated copy validates, user will load that separate folder as an unpacked Chrome extension and test it; promote to the original only after user approval and successful runtime tests.

NEXT: provide one complete PowerShell 5.1 command that (1) runs node --check with a bounded timeout and captured output/exit code, (2) validates staged CSS and manifest, (3) creates a uniquely named sibling test folder only after preflight passes, (4) copies the original extension into the test folder, (5) adds monitor JS/CSS and a duplicate-safe ChatGPT-only content-script entry to the test manifest, (6) validates the test copy, and (7) reports exact test extension path and hashes. The command must never write to the original project. If the preflight still fails or times out, it must stop before creating/modifying the test copy and print diagnostics.

Memory policy reminder: keep prior verified records and append new dated state; do not erase earlier history during ordinary updates. User explicitly asked whether prior records are retained; answer that updates are additive and prior records are not deleted unless user explicitly requests removal.


## Ui.Vision Desktop automation — verified state, 2026-12-26

### Project and host
- Active Windows project: `C:\\Users\\SM\\Desktop\\ChatShell_Updated`.
- Dedicated Ui.Vision MCP Host listens on `127.0.0.1:8766`.
- Host token is read locally from `$env:LOCALAPPDATA\\ChatShell\\UiVisionMcp\\host-token.txt`; NEVER store, print, commit, or transmit the token in project memory.
- The user requested that the ChatShell UI replace the previous glass buttons with one simple **Ui.Vision** button that starts/uses this dedicated host. A backup had already been made before the UI change.
- The Ui.Vision desktop workflow has successfully opened Rhino 9; the user confirmed the app opened and then minimized it.

### Goal-Driven Visual Agent — mandatory operating standard
For every desktop mission:
1. Translate the natural-language goal into explicit substeps.
2. Before acting, identify likely obstacles and viable alternative paths.
3. Use at most three Screenshot → Analyze → Decide → Action → Verify cycles for a given step.
4. If three cycles fail, do not continue blindly; reassess evidence and choose an alternate route or stop with a precise diagnosis.
5. Distinguish DONE/TESTED, FAILED, and PROPOSED. Never claim a UI action succeeded without observable evidence or user confirmation.
6. Prefer the shortest reliable route; avoid repetitive tests and unnecessary questions.

### UiVisionMcpHost facts and successful investigations
- Host source was provided in the conversation as `tools\\UiVisionMcpHost.js` (131 lines); it exposes the local HTTP adapter on port 8766.
- Request 0180 verified that `uiv.files` is a real object and its own methods are exactly: `list`, `exists`, `remove`, `exportToDownloads`. The latter two were identified but must not be used without a specific need and authorization.
- Request 0185: calling `run_macro` without identifying a macro/script returned an error. The host interpreted `Files_API_Inspector.js` as a Browser macro, but the Ui.Vision browser side panel was not connected. Do not assume Browser macro execution works without an attached side panel.
- Request 0193: passing either `macro` or `name` as the argument to `get_macro` returned the content of `Prepared_Files_Reader.d.js` both times. These argument names did not select the intended target macro; do not repeat this unsupported assumption.
- Request 0196: a ChatShell request to the host returned `STATE: COMPLETED`, `EXIT CODE: 0`, `DURATION: 17.58 seconds`, and host response `isError=False`. The mission was to minimize Chrome, open the desktop Music folder, and double-click a music file. This response proves the host call completed without a host-level error, but does NOT independently prove every desktop action or audible playback occurred. Keep end-to-end playback status UNVERIFIED unless separately observed or confirmed.
- The user wants test output printed directly in the PowerShell window; do not create extra report/text files on Desktop. They use the free plan and prefer complete runnable code directly in chat.
- The user requires memory updates to be additive: retain earlier records and append dated facts; do not erase history unless explicitly requested.

### Current state / next
- The repository memory had not previously been updated for the recent Ui.Vision work; this entry is the first GitHub record of the 2026-12-26 Ui.Vision host investigations and Request 0196.
- Next: continue only from the verified host/API facts above. For any new macro, use confirmed method signatures and avoid speculative API names. Verify actual UI outcomes separately from a successful HTTP/host response.
