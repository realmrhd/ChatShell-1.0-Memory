const $ = id => document.getElementById(id);
let state = null;
let contextLimit = 27648;
const fmt = n => Number(n || 0).toLocaleString("en-US");

function render() {
  if (!state) {
    $("status").textContent = "در انتظار دریافت اطلاعات از صفحه ChatGPT…";
    return;
  }
  const total = state.totalTokens || 0;
  const pct = contextLimit > 0 ? total / contextLimit * 100 : 0;
  $("percent").textContent = pct.toFixed(1) + "%";
  $("fill").style.width = Math.min(100, Math.max(0, pct)) + "%";
  $("used").textContent = fmt(total);
  $("limit").textContent = fmt(contextLimit);
  $("prompt").textContent = fmt(state.promptTokens);
  $("answer").textContent = fmt(state.answerTokens);
  $("tools").textContent = fmt(state.toolTokens);
  $("rounds").textContent = fmt(state.roundCount);
  $("status").textContent = state.status === "ok"
    ? "به‌روزرسانی زنده · آخرین محاسبه: " + new Date(state.updatedAt).toLocaleTimeString()
    : (state.status || "در انتظار داده از ChatGPT…");
  $("fill").style.background = pct >= 85 ? "#ef4444" : pct >= 65 ? "#f59e0b" : "#3b82f6";
}

async function load() {
  const saved = await chrome.storage.local.get(["contextLimit"]);
  contextLimit = Number(saved.contextLimit) || 27648;
  $("limitInput").value = contextLimit;
  try {
    const reply = await chrome.runtime.sendMessage({ type: "CSC_GET_STATE" });
    state = reply?.state || null;
    render();
  } catch {
    $("status").textContent = "ارتباط با سرویس افزونه برقرار نشد؛ افزونه را Reload کنید.";
  }
}

$("save").addEventListener("click", async () => {
  const n = Number($("limitInput").value);
  if (!Number.isFinite(n) || n < 1000 || n > 2000000) {
    $("status").textContent = "ظرفیت باید بین ۱٬۰۰۰ و ۲٬۰۰۰٬۰۰۰ باشد.";
    return;
  }
  contextLimit = Math.round(n);
  await chrome.storage.local.set({ contextLimit });
  render();
  $("status").textContent = "تنظیم ظرفیت ذخیره شد.";
});

chrome.runtime.onMessage.addListener(message => {
  if (message?.type === "CSC_STATE_UPDATED") {
    state = message.state;
    render();
  }
});
load();