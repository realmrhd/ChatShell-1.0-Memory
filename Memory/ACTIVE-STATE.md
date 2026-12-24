# Active State — ChatShell Continuity & Context Monitor

Last updated: 2026-12-24

## Objective

Add a lightweight Chat Continuity Monitor to ChatShell:
- A slim, translucent, docked glass-style gauge at the edge of the ChatGPT page.
- Green → amber → red risk indication.
- Estimate context consumption and remaining headroom; do not claim exact remaining messages.
- Trigger an early backup warning with enough margin to save the conversation before the final three expected message turns.
- A manual **«آپدیت بگیر»** command creates/updates the continuity checkpoint and synchronizes selected safe project files to GitHub.

## Key design decision

The final three expected message turns are an emergency reserve, not the point at which backup begins.
- Green: normal monitoring.
- Amber: prepare/refresh the checkpoint.
- Red: urgent backup immediately.
- Threshold should be predictive and conservative: compare estimated remaining context with a safety reserve based on recent turn sizes. Never promise an exact count of remaining messages.

## Research — candidate projects inspected

### 1. joostmbakker/context-window-meter
- Public GitHub: https://github.com/joostmbakker/context-window-meter
- MIT license (confirmed from repository listing).
- Manifest V3, ChatGPT-only.
- Wraps the page's existing fetch in a MAIN-world script to read the conversation response already fetched by ChatGPT; README says it makes no additional network calls.
- Walks the active conversation branch and estimates token categories including user, assistant, tools/search, reasoning, and system.
- Local-only; no conversation content stored or transmitted.
- Risks: relies on undocumented ChatGPT response shape; its estimator is heuristic rather than BPE; its model-limit table is manually hard-coded and may be stale; needs careful integration with ChatShell's existing MV3 manifest/content script.

### 2. ZM-BAD/headroom
- Public GitHub: https://github.com/ZM-BAD/headroom
- Apache-2.0 license (confirmed).
- Matureer multi-platform architecture; 131 commits observed.
- Native browser side panel, green/yellow/red gauge, per-round prompt/answer and tool/search estimates.
- Heuristic six-writing-system estimation engine; ChatGPT default shown as 27K in README, which must not be assumed correct for every model/account.
- Requires a modern browser; README states Chrome >=149. User's recorded Chrome is 159.
- Reads conversation text transiently; stores counts, not conversation text. Optional user-owned Upstash sync is not required.
- Risks: different UI (browser side panel rather than in-page slim glass strip), larger integration surface, heuristic estimate.

### 3. DrGenAI/Token-Counter
- Public GitHub: https://github.com/DrGenAI/Token-Counter
- MIT license.
- Uses o200k_base tokenizer and active-branch tracking; has context and usage bars plus Markdown export.
- README explicitly says counts are a floor: hidden system prompt, tool definitions, memory injections, and attachments are excluded. Default 128K is a placeholder, not a verified ChatGPT limit.
- Implementation patches fetch/XHR and parses SSE; invasive integration risk must be assessed before reuse.

### 4. namerror/context-estimator
- Public GitHub: https://github.com/namerror/context-estimator
- Chrome/Chromium MV3; Fast heuristic and Precise tokenizer modes.
- Explicitly excludes attachments, only counts visible DOM history, may undercount unloaded/virtualized history, and does not auto-detect model.
- Useful architecture reference, but not a trustworthy sole source for the warning threshold.

## Preliminary recommendation

Do not install or merge a whole extension yet.
- Best first technical base to evaluate: context-window-meter's MAIN-world interception and active-branch parser, because it reads the conversation payload ChatGPT already fetches and has an MIT license. Important correction after source inspection: its current `estimateTokens()` implementation is a lightweight word/punctuation/character heuristic, not a true BPE tokenizer, despite the README's BPE wording. Treat its percentage as a rough estimate until its tokenizer and limit assumptions are replaced or validated.
- Borrow the lightweight warning/gauge concept from Headroom.
- Do not import Headroom's full side-panel stack unless tests show it is needed.
- First inspect source files, exact tokenizer logic, message/attachment handling, current context-limit assumptions, and runtime cost. Then make a minimal isolated ChatShell module.

## ChatShell repository state observed during review

Repository: `realmrhd/ChatShell-1.0-Memory`

- `main` and `chatshell-initial-import` both exist; the README blob SHA observed on both was identical.
- The `extension/manifest.json` blob SHA on main was `1e5bfd3b8f9276662d0dcb6e5ee85f797c642c38`.
- The `extension/content.js` blob SHA differs between main (`d8c5e2514d10a1e2f3a22d487e5559b0fc20a927`) and `chatshell-initial-import` (`c4d3a96b98885f73c6b33ec21c618528c31ccb43`). Do not assume the branches are identical.
- The inspected development-branch `content.js` starts with a global MutationObserver wrapper that batches callbacks at 220 ms, plus a long-text insertion helper. This is a sensitive existing runtime modification: do not add another global observer patch.
- The inspected manifest is MV3 and currently injects `extension/content.js` in the isolated content-script world. It does not yet list a separate MAIN-world page script.
- Prior conversation context reports the Windows project folder as `C:\Users\SM\Desktop\ChatShell_Updated`; no local filesystem verification was performed in this review.

## Current status

### DONE / VERIFIED
- Reviewed README/source/manifest of the four candidate projects listed above, including the Context Window Meter's MAIN-world fetch interceptor and its actual heuristic token-counting function.
- Confirmed the repository has no `Memory/README.md` at the time this folder was created.
- Created this Memory folder on the repository default branch (see commit history / latest update).

### NOT DONE
- No candidate extension has been installed or benchmarked in Chrome.
- No ChatShell source code has been modified for the monitor.
- No exact context capacity or current remaining capacity has been measured for this conversation.
- No local Windows files have been changed or synchronized.

### NEXT
1. Inspect the complete `context-window-meter` source: `manifest.json`, `page_script.js`, token estimator, branch walker, and tests.
2. Inspect Headroom's ChatGPT adapter and token coefficient logic only as needed.
3. Compare against both ChatShell branches and identify the correct active local baseline before editing.
4. Prototype the smallest isolated monitor module; avoid global MutationObserver replacement, polling loops, and extra network requests.
5. Test CPU/RAM impact and estimate stability on a long conversation with text, code, images, and attachments.
6. Implement backup trigger + explicit manual checkpoint command; verify GitHub and local synchronization separately.
