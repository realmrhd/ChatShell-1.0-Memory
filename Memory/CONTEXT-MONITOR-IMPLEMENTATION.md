# Context Monitor — Implementation Notes

## Purpose
A very small, in-page ChatShell monitor that warns before the conversation is likely to approach its usable context limit. It is an estimator, not an official ChatGPT counter.

## Current prototype
- Files: `extension/context-monitor.js`, `extension/context-monitor.css`.
- Loaded as an additional content script on ChatGPT only.
- Does not use ChatShell Bridge, PowerShell, network requests, browser storage, or new extension permissions.
- Does not patch `fetch`, `history`, or the global `MutationObserver`.
- Uses one observer scoped to the ChatGPT conversation `main` element, not the whole page body. It filters message mutations, debounces recounts, and recalculates only dirty messages. Full scans occur at startup and after navigation events.
- Keeps only per-message numeric token/media records in memory; message text is read transiently for counting and is not persisted.
- UI is a slim translucent vertical gauge at the right edge; click opens details. Green/amber/red risk state. The panel explicitly labels 27,648 as an assumed Free-tier ceiling, not a detected live value.
- It does not send messages or perform backups automatically. Red asks the user to type **«آپدیت بگیر»**.

## Estimation model
- Visible text is estimated with script-aware word/character coefficients adapted from Headroom's published ChatGPT calibration: Arabic-script words 1.84, Latin words 1.29, Cyrillic words 1.77, CJK 0.82 per character, kana 0.78, Hangul 0.65.
- Additional safety overhead: 15% of visible text plus 1,800 tokens for hidden/system context.
- Image penalty: 1,800 tokens per detected large image (detected across the full message container, not only the text root); file penalty: 3,000 per detected attachment.
- Provisional context limit: 27,648 tokens, based on Headroom's published ChatGPT Free-tier reference. This is not a verified per-account runtime value and must be calibrated.
- Recent-turn reserve: average of the last three visible user/assistant turns × 3 × 1.25, with a 4,500-token floor.
- Amber begins when remaining estimate is within 2.2× the three-turn reserve (or 9,000 tokens); red begins at the three-turn reserve.
- These numbers are intentionally conservative starting assumptions. They are not a promise that exactly three turns remain.

## Known limitations
1. The DOM may omit hidden system instructions, memory injection, some tool output, image payloads, and file extraction. Safety overhead only approximates these.
2. The context limit may differ by model, plan, product rollout, or account. The 27,648 default must not be presented as exact.
3. Message selectors and DOM structure can change without notice.
4. Virtualized or unloaded history may be absent from the DOM.
5. Text coefficients are estimates; Persian uses the Arabic-script bucket and requires calibration with actual ChatGPT examples.
6. It has not yet been run in the user's Chrome session. GitHub branch content is not the same as the local Windows extension folder.

## Integration safety
- Feature branch only: `feature/context-monitor-prototype`.
- Base: `chatshell-initial-import`.
- Existing `content.js` and `background.js` are not modified.
- Manifest adds a separate ChatGPT-only content-script entry for the two new files; the existing multi-host ChatShell entry remains unchanged. No new permissions or Bridge routes.
- Do not merge to main or copy into the live extension until local runtime and performance tests pass.

## Required live tests
1. Confirm the gauge appears on an existing long ChatGPT conversation and remains absent on Gemini/DeepSeek.
2. Confirm initial scan counts visible messages and the details panel opens/closes.
3. Send one short Persian prompt and one English/code prompt; confirm only the relevant message is recounted.
4. Stream a long answer; check Chrome Task Manager CPU and page responsiveness before/after. Expected behavior: at most one debounced update per ~1.2 seconds while streaming; no polling.
5. Test a conversation containing images and file attachments; verify penalties are applied and note misses.
6. Navigate to a different conversation without reloading; confirm the count resets to the new conversation.
7. Compare a few representative text samples with a trusted tokenizer; tune coefficients and hidden-overhead factor.
8. Confirm the red threshold appears early enough to preserve a backup window. Never label it as an exact "three messages left" counter.

## Current status
- Prototype files and isolated manifest registration committed to `feature/context-monitor-prototype`.
- A temporary GitHub Actions workflow was attempted but produced a failed run with no jobs; it was removed. A working copy of the fetched JS source passed Node v22 `node --check`, and the manifest passed JSON parsing. These are syntax checks only, not browser/runtime tests.
- Local Windows copy and live Chrome test are still pending.


## Exact prototype source links

- [context-monitor.js](https://github.com/realmrhd/ChatShell-1.0-Memory/blob/feature/context-monitor-prototype/extension/context-monitor.js)
- [context-monitor.css](https://github.com/realmrhd/ChatShell-1.0-Memory/blob/feature/context-monitor-prototype/extension/context-monitor.css)
- [manifest.json](https://github.com/realmrhd/ChatShell-1.0-Memory/blob/feature/context-monitor-prototype/extension/manifest.json)

The prototype branch is intentionally separate from main. Do not merge it until local Windows integration and live performance/accuracy checks pass.
