// ChatShell Context — background service worker.
// Conversation text is never persisted or forwarded outside the extension.
let latestState = null;

chrome.runtime.onInstalled.addListener(async () => {
  await chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
  const current = await chrome.storage.local.get(["contextLimit"]);
  if (!Number.isFinite(current.contextLimit)) {
    await chrome.storage.local.set({ contextLimit: 27648 });
  }
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type === "CSC_STATE") {
    // Accept numeric aggregates only. Reject any accidental text-bearing payload.
    const s = message.state;
    if (s && Number.isFinite(s.totalTokens) && Number.isFinite(s.roundCount)) {
      latestState = {
        totalTokens: Math.max(0, Math.round(s.totalTokens)),
        roundCount: Math.max(0, Math.round(s.roundCount)),
        promptTokens: Math.max(0, Math.round(s.promptTokens || 0)),
        answerTokens: Math.max(0, Math.round(s.answerTokens || 0)),
        toolTokens: Math.max(0, Math.round(s.toolTokens || 0)),
        updatedAt: Date.now(),
        status: String(s.status || "ok")
      };
      chrome.runtime.sendMessage({ type: "CSC_STATE_UPDATED", state: latestState }).catch(() => {});
    }
    return;
  }
  if (message?.type === "CSC_GET_STATE") {
    sendResponse({ state: latestState });
    return true;
  }
});
