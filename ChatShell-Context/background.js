// ChatShell Context — background service worker.
// Only numeric aggregates and status metadata are persisted; conversation text is never stored.
const STATE_KEY = "cscLatestNumericState";
let latestState = null;

async function readState() {
  const saved = await chrome.storage.local.get([STATE_KEY]);
  latestState = saved[STATE_KEY] || null;
  return latestState;
}

async function saveAndBroadcast(state) {
  latestState = state;
  await chrome.storage.local.set({ [STATE_KEY]: state });
  chrome.runtime.sendMessage({ type: "CSC_STATE_UPDATED", state }).catch(() => {});
}

chrome.runtime.onInstalled.addListener(async () => {
  await chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
  const current = await chrome.storage.local.get(["contextLimit"]);
  if (!Number.isFinite(current.contextLimit)) {
    await chrome.storage.local.set({ contextLimit: 27648 });
  }
  await readState();
});

chrome.runtime.onStartup.addListener(() => { readState(); });
readState();

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type === "CSC_STATE") {
    const s = message.state;
    if (s && Number.isFinite(s.totalTokens) && Number.isFinite(s.roundCount)) {
      const state = {
        conversationId: String(s.conversationId || ""),
        totalTokens: Math.max(0, Math.round(s.totalTokens)),
        roundCount: Math.max(0, Math.round(s.roundCount)),
        promptTokens: Math.max(0, Math.round(s.promptTokens || 0)),
        answerTokens: Math.max(0, Math.round(s.answerTokens || 0)),
        toolTokens: Math.max(0, Math.round(s.toolTokens || 0)),
        updatedAt: Date.now(),
        status: String(s.status || "ok")
      };
      saveAndBroadcast(state);
    }
    return;
  }

  if (message?.type === "CSC_LOADING") {
    const id = String(message.state?.conversationId || "");
    const previous = latestState;
    const state = previous && previous.conversationId === id ? {
      ...previous, updatedAt: Date.now(),
      status: String(message.state?.status || "در حال به‌روزرسانی…")
    } : {
      conversationId: id, totalTokens: 0, roundCount: 0,
      promptTokens: 0, answerTokens: 0, toolTokens: 0,
      updatedAt: Date.now(), status: String(message.state?.status || "در حال بارگذاری…")
    };
    saveAndBroadcast(state);
    return;
  }

  if (message?.type === "CSC_ERROR") {
    const id = String(message.state?.conversationId || "");
    const previous = latestState;
    const sameConversation = previous && previous.conversationId === id;
    const state = sameConversation ? {
      ...previous,
      updatedAt: Date.now(),
      status: String(message.state?.status || "خطا در دریافت تاریخچه؛ آمار قبلی حفظ شد")
    } : {
      conversationId: id, totalTokens: 0, roundCount: 0,
      promptTokens: 0, answerTokens: 0, toolTokens: 0,
      updatedAt: Date.now(),
      status: String(message.state?.status || "خطا در دریافت تاریخچه")
    };
    saveAndBroadcast(state);
    return;
  }

  if (message?.type === "CSC_GET_STATE") {
    chrome.storage.local.get([STATE_KEY]).then(saved => {
      latestState = saved[STATE_KEY] || latestState;
      sendResponse({ state: latestState });
    }).catch(() => sendResponse({ state: latestState }));
    return true;
  }
});