# ChatShell Context

Standalone experimental Chrome extension for estimating ChatGPT conversation context usage.

## Install in Chrome
1. Download this branch as a ZIP: https://github.com/realmrhd/ChatShell-1.0-Memory/archive/refs/heads/feature/chatshell-context-extension.zip
2. Extract the ZIP.
3. Open `chrome://extensions` in Chrome.
4. Enable **Developer mode**.
5. Click **Load unpacked**.
6. Select the extracted `ChatShell-1.0-Memory-feature-chatshell-context-extension/ChatShell-Context` folder (the folder containing `manifest.json`).
7. Open a ChatGPT conversation at `https://chatgpt.com`.
8. Click the extension's toolbar icon to open the Chrome side panel.

After changing source files, click **Reload** for this extension on `chrome://extensions`.

## Privacy
- This prototype reads the active ChatGPT conversation history from ChatGPT's own session and history endpoints.
- Conversation text is parsed in memory to estimate tokens. It is not written to extension storage or logs.
- Only numeric aggregates and a short status string are sent to the extension service worker for display.
- No analytics, telemetry, external API, remote server, or cloud sync is included.
- Host access is limited to `https://chatgpt.com/*`.
- Local storage contains the numeric context-limit setting only.

Never commit chat exports, prompts, answers, screenshots containing conversation text, browser profiles, cookies, access tokens, or personal test data to GitHub.

## Prototype limitations
- The token counter is heuristic, not the exact OpenAI tokenizer.
- The default context limit is 27,648 and is not an account-tier detector; it can be changed in the side panel.
- This first build is ChatGPT-only and currently recalculates the active conversation from history. Per-conversation saved history, accurate tokenization, richer Headroom-style controls, and robust error diagnostics remain future work.
- ChatGPT's private endpoints may change. A failed request should display an error rather than fabricate a reading.
- This first version has not yet been verified in the user's browser.

## Test checklist
Compare numeric readings only (do not copy chat text) after opening an old conversation, sending a text-only prompt, using a search/tool turn, reloading the tab, and switching between conversations.
