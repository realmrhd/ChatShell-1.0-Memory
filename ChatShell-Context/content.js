// ChatShell Context — ChatGPT-only, transient history reader.
// Only numeric aggregates are sent to the extension background; message text is never persisted.
(() => {
  "use strict";
  if (window.__chatShellContextStarted) return;
  window.__chatShellContextStarted = true;

  let activeConversation = "";
  let refreshTimer = 0;
  let lastUrl = location.href;
  let inFlight = false;
  let queued = false;
  let retryDelay = 30000;
  let nextAllowedRequestAt = 0;

  function partsText(parts) {
    if (!Array.isArray(parts)) return "";
    const out = [];
    for (const p of parts) {
      if (typeof p === "string") out.push(p);
      else if (p && typeof p === "object") {
        if (typeof p.text === "string") out.push(p.text);
        else if (typeof p.caption === "string") out.push(p.caption);
      }
    }
    return out.join("\n").trim();
  }

  function estimate(text) {
    if (!text) return 0;
    let total = 0;
    for (const ch of text) {
      if (/\s/u.test(ch)) total += 0.12;
      else if (/[\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af]/u.test(ch)) total += 0.82;
      else if (/[\u0600-\u06ff\u0750-\u077f\u08a0-\u08ff]/u.test(ch)) total += 1.25;
      else if (/[A-Za-z0-9]/u.test(ch)) total += 0.29;
      else total += 0.42;
    }
    return Math.ceil(total);
  }

  function answerCandidate(message) {
    if (!message || message.author?.role !== "assistant") return false;
    const type = message.content?.content_type;
    if (["thoughts", "reasoning_recap", "model_editable_context"].includes(type)) return false;
    return message.recipient == null || message.recipient === "all";
  }

  function bfsAnswer(mapping, childIds) {
    const queue = (childIds || []).map(id => ({ id, path: [id] }));
    const seen = new Set();
    while (queue.length) {
      const item = queue.shift();
      if (!item || seen.has(item.id)) continue;
      seen.add(item.id);
      const node = mapping[item.id];
      if (!node) continue;
      if (answerCandidate(node.message)) {
        const txt = partsText(node.message.content?.parts);
        if (txt || node.message.content?.content_type === "text") return { node, path: item.path };
      }
      for (const child of node.children || []) queue.push({ id: child, path: [...item.path, child] });
    }
    return null;
  }

  function toolTextForPath(mapping, path) {
    const chunks = [];
    for (const id of path) {
      const msg = mapping[id]?.message;
      if (!msg) continue;
      if (msg.author?.role === "tool") {
        const groups = msg.metadata?.search_result_groups;
        if (Array.isArray(groups)) {
          for (const group of groups) for (const entry of (group?.entries || [])) {
            const val = [entry?.title, entry?.snippet].filter(x => typeof x === "string").join("\n").trim();
            if (val) chunks.push(val);
          }
        }
        if (!chunks.length) {
          const fallback = (typeof msg.content?.text === "string" ? msg.content.text : partsText(msg.content?.parts)).trim();
          if (fallback) chunks.push(fallback);
        }
      } else if (msg.author?.role === "assistant" && msg.recipient && msg.recipient !== "all") {
        const call = (typeof msg.content?.text === "string" ? msg.content.text : partsText(msg.content?.parts)).trim();
        if (call) chunks.push(call);
      }
    }
    return chunks.join("\n");
  }

  function parseHistory(payload) {
    const mapping = payload?.mapping;
    if (!mapping || typeof mapping !== "object") throw new Error("پاسخ API فاقد mapping معتبر است");
    const rounds = [];
    for (const node of Object.values(mapping)) {
      if (node?.message?.author?.role !== "user") continue;
      const prompt = partsText(node.message.content?.parts);
      if (!prompt) continue;
      const answer = bfsAnswer(mapping, node.children);
      if (!answer) continue;
      const answerText = partsText(answer.node.message.content?.parts);
      const tools = toolTextForPath(mapping, answer.path);
      rounds.push({
        prompt: estimate(prompt),
        answer: estimate(answerText),
        tools: estimate(tools),
        order: Number(answer.node.message.create_time || 0)
      });
    }
    rounds.sort((a, b) => a.order - b.order);
    return rounds;
  }

  async function fetchHistory(id) {
    const session = await fetch("https://chatgpt.com/api/auth/session", { credentials: "include", cache: "no-store" });
    if (!session.ok) throw new Error("دریافت نشست ناموفق: HTTP " + session.status);
    const sessionData = await session.json();
    if (typeof sessionData?.accessToken !== "string") throw new Error("توکن نشست در پاسخ موجود نیست");
    const response = await fetch("https://chatgpt.com/backend-api/conversation/" + encodeURIComponent(id), {
      credentials: "include",
      cache: "no-store",
      headers: { authorization: "Bearer " + sessionData.accessToken }
    });
    if (!response.ok) {
      const error = new Error("دریافت تاریخچه ناموفق: HTTP " + response.status);
      error.status = response.status;
      error.retryAfter = response.headers.get("Retry-After");
      throw error;
    }
    return response.json();
  }

  function conversationId() {
    return location.pathname.match(/\/c\/([^/?#]+)/)?.[1] || "";
  }

  function send(type, state) {
    chrome.runtime.sendMessage({ type, state }).catch(() => {});
  }

  async function refresh() {
    if (inFlight) return;
    const wait = nextAllowedRequestAt - Date.now();
    if (wait > 0) { scheduleRefresh(wait); return; }
    const id = conversationId();
    if (!id) {
      activeConversation = "";
      send("CSC_STATE", {
        conversationId: "", totalTokens: 0, roundCount: 0, promptTokens: 0,
        answerTokens: 0, toolTokens: 0, status: "برای محاسبه، یک گفتگوی ChatGPT باز کنید"
      });
      return;
    }
    if (id !== activeConversation) {
      activeConversation = id;
      send("CSC_LOADING", { conversationId: id, status: "در حال خواندن تاریخچه گفتگو…" });
    }
    inFlight = true;
    try {
      const payload = await fetchHistory(id);
      if (id !== conversationId()) return;
      const rounds = parseHistory(payload);
      const promptTokens = rounds.reduce((n, r) => n + r.prompt, 0);
      const answerTokens = rounds.reduce((n, r) => n + r.answer, 0);
      const toolTokens = rounds.reduce((n, r) => n + r.tools, 0);
      send("CSC_STATE", {
        conversationId: id,
        totalTokens: promptTokens + answerTokens + toolTokens,
        roundCount: rounds.length, promptTokens, answerTokens, toolTokens, status: "ok"
      });
      retryDelay = 30000;
      nextAllowedRequestAt = Date.now() + 30000;
    } catch (error) {
      if (id === conversationId()) {
        const detail = String(error?.message || error || "خطای نامشخص").slice(0, 180);
        let delay = retryDelay;
        if (error?.status === 429) {
          const header = Number(error.retryAfter);
          delay = Number.isFinite(header) && header > 0 ? Math.max(60000, header * 1000) : Math.max(120000, retryDelay);
          delay = Math.min(delay, 15 * 60 * 1000);
        } else {
          delay = Math.min(Math.max(30000, retryDelay), 5 * 60 * 1000);
        }
        nextAllowedRequestAt = Date.now() + delay;
        send("CSC_ERROR", { conversationId: id, status: "خطا در خواندن تاریخچه: " + detail + (error?.status === 429 ? " · توقف درخواست‌ها برای " + Math.ceil(delay / 60000) + " دقیقه" : "") });
        scheduleRefresh(delay);
        retryDelay = Math.min(Math.max(retryDelay * 2, 30000), 5 * 60 * 1000);
      }
    } finally {
      inFlight = false;
    }
  }

  function scheduleRefresh(delay = 1200) {
    clearTimeout(refreshTimer);
    refreshTimer = setTimeout(refresh, delay);
  }

  // No whole-page DOM observer: ChatGPT mutates frequently and can cause API request storms.
  setInterval(() => {
    if (location.href !== lastUrl) {
      lastUrl = location.href;
      if (conversationId() !== activeConversation) {
        nextAllowedRequestAt = 0;
        retryDelay = 30000;
        scheduleRefresh(1500);
      }
    }
  }, 1500);
  scheduleRefresh(1500);
})();