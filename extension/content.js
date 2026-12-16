// === ChatShell Safe Runtime Guard, Observer Debounce & Long-Text Chunk Helper ===
(function () {
  if (window.__CHATSHELL_SAFE_PATCH_V2__) return;
  window.__CHATSHELL_SAFE_PATCH_V2__ = true;

  // ۱) جلوگیری از خطای Cannot read properties of undefined (reading 'sendMessage') پس از Reload
  try {
    const rt = (typeof chrome !== "undefined" && chrome && chrome.runtime) ? chrome.runtime : null;
    if (rt && typeof rt.sendMessage === "function" && !rt.__csWrapped) {
      const origSend = rt.sendMessage.bind(rt);
      rt.sendMessage = function (...args) {
        if (!chrome?.runtime?.id) {
          const msg = "ارتباط اکستنشن قطع شده است؛ لطفاً صفحه را یک بار Refresh (F5) کنید.";
          const cb = args.find(a => typeof a === "function");
          if (cb) {
            try { cb({ ok: false, error: msg }); } catch {}
            return;
          }
          return Promise.reject(new Error(msg));
        }
        return origSend(...args);
      };
      rt.__csWrapped = true;
    }
  } catch {}

  // ۲) Debounce روی MutationObserver برای کاهش فشار روی مرورگر هنگام تولید پاسخ‌های طولانی
  const OrigObserver = window.MutationObserver;
  if (typeof OrigObserver === "function" && !OrigObserver.__csWrapped) {
    function WrappedObserver(callback) {
      let timer = null;
      let queued = [];
      const debounced = function (mutations, observer) {
        if (Array.isArray(mutations)) {
          for (let i = 0; i < mutations.length; i++) queued.push(mutations[i]);
        }
        if (timer) return;
        timer = setTimeout(() => {
          const batch = queued;
          queued = [];
          timer = null;
          try {
            callback(batch, observer);
          } catch (err) {
            console.warn("ChatShell Observer warning:", err);
          }
        }, 220);
      };
      const inst = new OrigObserver(debounced);
      this.observe = (...args) => inst.observe(...args);
      this.disconnect = () => {
        if (timer) { clearTimeout(timer); timer = null; }
        queued = [];
        return inst.disconnect();
      };
      this.takeRecords = () => inst.takeRecords();
    }
    WrappedObserver.prototype = OrigObserver.prototype;
    WrappedObserver.__csWrapped = true;
    window.MutationObserver = WrappedObserver;
  }

  // ۳) درج تکه‌تکه (Chunked) برای متن‌های طولانی تا کادر پیام هنگام پیست فریز نشود
  window.chatShellInsertLongTextSmart = async function (targetEl, rawText, options = {}) {
    const chunkSize = options.chunkSize || 4000;
    const maxTotalChars = options.maxTotalChars || 30000;
    const delayMs = options.delayMs || 15;

    let text = String(rawText ?? "").replace(/\r\n/g, "\n");
    let truncated = false;

    if (text.length > maxTotalChars) {
      const half = Math.floor(maxTotalChars / 2) - 120;
      const head = text.slice(0, Math.max(500, half));
      const tail = text.slice(-Math.max(500, half));
      text = head + "\n\n... [متن بسیار طولانی بود و برای جلوگیری از کندی مرورگر خلاصه شد] ...\n\n" + tail;
      truncated = true;
    }

    if (!targetEl) return { ok: false, reason: "no-target", truncated };

    targetEl.focus();
    for (let i = 0; i < text.length; i += chunkSize) {
      const part = text.slice(i, i + chunkSize);
      let inserted = false;
      try {
        inserted = document.execCommand("insertText", false, part);
      } catch {}

      if (!inserted) {
        if ("value" in targetEl) {
          targetEl.value = (targetEl.value || "") + part;
          targetEl.dispatchEvent(new Event("input", { bubbles: true }));
        } else {
          targetEl.textContent = (targetEl.textContent || "") + part;
          targetEl.dispatchEvent(new Event("input", { bubbles: true }));
        }
      }

      if (i + chunkSize < text.length && delayMs > 0) {
        await new Promise(r => setTimeout(r, delayMs));
      }
    }

    return { ok: true, length: text.length, truncated };
  };
})();

// === ChatShell Multi-Host Helper (ChatGPT / Gemini / DeepSeek) ===
const CHATSHELL_SUPPORTED_HOSTS = [
  "chatgpt.com",
  "chat.openai.com",
  "gemini.google.com",
  "chat.deepseek.com"
];

function chatshellIsSupportedHost() {
  const h = (location.hostname || "").toLowerCase();
  return CHATSHELL_SUPPORTED_HOSTS.some(d => h === d || h.endsWith("." + d));
}

function chatshellFindComposer() {
  const selectors = [
    "#prompt-textarea",
    "div.ProseMirror[contenteditable='true']",
    "rich-textarea div[contenteditable='true']",
    "div[contenteditable='true'][role='textbox']",
    "textarea[placeholder*='DeepSeek' i]",
    "textarea[placeholder*='Ask' i]",
    "textarea[placeholder*='پیام' i]",
    "textarea:not([readonly])",
    "div[contenteditable='true']"
  ];
  for (const sel of selectors) {
    const el = document.querySelector(sel);
    if (el && el.offsetParent !== null) return el;
  }
  return null;
}

function chatshellInsertIntoComposer(text) {
  const box = chatshellFindComposer();
  if (!box) return false;
  box.focus();

  if (box.tagName === "TEXTAREA" || box.tagName === "INPUT") {
    const current = box.value || "";
    box.value = current ? (current + "\n\n" + text) : text;
    box.dispatchEvent(new Event("input", { bubbles: true }));
    box.dispatchEvent(new Event("change", { bubbles: true }));
    return true;
  }

  // حالت contenteditable (مانند Gemini / ProseMirror)
  const existingText = (box.innerText || "").trim();
  const payloadText = existingText ? ("\n\n" + text) : text;
  try {
    document.execCommand("insertText", false, payloadText);
  } catch {
    box.textContent = (box.textContent || "") + payloadText;
  }
  box.dispatchEvent(new InputEvent("input", { bubbles: true, data: payloadText }));
  return true;
}

// ==========================================
// ChatShell Extension - Content UI
// Version 1.0.0
// Project Summary Memory
// Based on 0.7.8
// ==========================================

(() => {
    if (window.__chatShellLoaded080) return;
    window.__chatShellLoaded080 = true;

    const STYLE_ID = "chatshell-style-078";
    const TOOLBAR_CLASS = "cs078-toolbar";
    const PANEL_CLASS = "cs078-panel";
    const UNIT_CLASS = "cs078-code-unit";

    const TXT = {
    token: "\u062a\u0648\u06a9\u0646 ChatShell \u0631\u0627 \u0648\u0627\u0631\u062f \u06a9\u0646:",
    noToken: "\u062a\u0648\u06a9\u0646 \u0648\u0627\u0631\u062f \u0646\u0634\u062f\u0647.",
    ready: "\u0622\u0645\u0627\u062f\u0647",
    run: "\u0627\u062c\u0631\u0627 \u062f\u0631 \u0648\u06cc\u0646\u062f\u0648\u0632",
    copy: "\u06a9\u067e\u06cc \u062e\u0631\u0648\u062c\u06cc",
    send: "\u0627\u0631\u0633\u0627\u0644 \u062e\u0631\u0648\u062c\u06cc \u0628\u0647 \u0686\u062a",
    stop: "\u062a\u0648\u0642\u0641",
    retry: "\u062a\u0644\u0627\u0634 \u0645\u062c\u062f\u062f",
    details: "\u0646\u0645\u0627\u06cc\u0634 \u062e\u0631\u0648\u062c\u06cc \u0648 \u062c\u0632\u0626\u06cc\u0627\u062a",
    noOutput: "\u0647\u0646\u0648\u0632 \u062e\u0631\u0648\u062c\u06cc\u200c\u0627\u06cc \u062f\u0631\u06cc\u0627\u0641\u062a \u0646\u0634\u062f\u0647 \u0627\u0633\u062a.",
    starting: "\u062f\u0631 \u062d\u0627\u0644 \u0634\u0631\u0648\u0639 \u0641\u0631\u0645\u0627\u0646...",
    running: "\u062f\u0631 \u062d\u0627\u0644 \u0627\u062c\u0631\u0627",
    stopped: "\u0641\u0631\u0645\u0627\u0646 \u0645\u062a\u0648\u0642\u0641 \u0634\u062f",
    copied: "\u062e\u0631\u0648\u062c\u06cc ChatShell \u06a9\u067e\u06cc \u0634\u062f.",
    inserted: "\u062e\u0631\u0648\u062c\u06cc \u0628\u0647 \u06a9\u0627\u062f\u0631 \u067e\u06cc\u0627\u0645 \u0645\u0646\u062a\u0642\u0644 \u0634\u062f\u061b \u062e\u0648\u062f\u062a \u062f\u06a9\u0645\u0647 \u0627\u0631\u0633\u0627\u0644 \u0631\u0627 \u0628\u0632\u0646.",
    empty: "\u06a9\u062f \u062e\u0627\u0644\u06cc \u0627\u0633\u062a.",
    busy: "\u06cc\u06a9 \u0641\u0631\u0645\u0627\u0646 \u062f\u06cc\u06af\u0631 \u062f\u0631 \u062d\u0627\u0644 \u0627\u062c\u0631\u0627\u0633\u062a.",
    progress: "\u06af\u0632\u0627\u0631\u0634 \u067e\u06cc\u0634\u0631\u0641\u062a:",
    indeterminate: "\u062f\u0631 \u062d\u0627\u0644 \u0627\u062c\u0631\u0627\u061b \u062f\u0631\u0635\u062f \u0648\u0627\u0642\u0639\u06cc \u0627\u0639\u0644\u0627\u0645 \u0646\u0634\u062f\u0647",
    noProgress: "\u0639\u0645\u0644\u06cc\u0627\u062a \u067e\u0627\u06cc\u0627\u0646 \u06cc\u0627\u0641\u062a\u061b \u062f\u0631\u0635\u062f \u06af\u0632\u0627\u0631\u0634 \u0646\u0634\u062f\u0647 \u0628\u0648\u062f",
    outputWait: "\u062f\u0631 \u0627\u0646\u062a\u0638\u0627\u0631 \u062e\u0631\u0648\u062c\u06cc...",
    stopWait: "\u062f\u0631 \u062d\u0627\u0644 \u062a\u0648\u0642\u0641 \u0641\u0631\u0645\u0627\u0646...",
    stopSent: "\u062f\u0631\u062e\u0648\u0627\u0633\u062a \u062a\u0648\u0642\u0641 \u0627\u0631\u0633\u0627\u0644 \u0634\u062f.",
    pid: "\u0634\u0646\u0627\u0633\u0647 \u0641\u0631\u0627\u06cc\u0646\u062f:",
    time: "\u0632\u0645\u0627\u0646:",
    error: "\u062e\u0637\u0627:",
    exit: "\u06a9\u062f \u062e\u0631\u0648\u062c:",
    success: "\u0627\u062c\u0631\u0627 \u0645\u0648\u0641\u0642",
    noComposer: "\u06a9\u0627\u062f\u0631 \u067e\u06cc\u0627\u0645 ChatGPT \u067e\u06cc\u062f\u0627 \u0646\u0634\u062f.",
    noResult: "\u0647\u0646\u0648\u0632 \u062e\u0631\u0648\u062c\u06cc \u0648\u0627\u0642\u0639\u06cc \u0627\u0632 ChatShell \u062f\u0631\u06cc\u0627\u0641\u062a \u0646\u0634\u062f\u0647 \u0627\u0633\u062a."
};

    let token = sessionStorage.getItem("chatshell_token") || "";
    let activeRun = null;

    // ---------- Persistent Project Memory ----------
    const MEMORY_MARKER = "[CHAT SHELL PROJECT MEMORY]";
    let memoryRoute = location.pathname;
    let memoryAttempted = false;
    let memoryLoading = false;

    function isNewChatRoute() {
        const path = location.pathname.replace(/\/+$/, "") || "/";
        return path === "/" || path === "/c/new";
    }

    function getComposer() {
        const selectors = [
            'main [role="textbox"].ProseMirror',
            'main [role="textbox"][aria-label="Ask ChatGPT"]',
            '#prompt-textarea',
            'main [role="textbox"]',
            'div.ProseMirror[contenteditable="true"]',
            'rich-textarea div[contenteditable="true"]',
            'textarea:not([readonly])'
        ];

        for (const selector of selectors) {
            const elements = Array.from(
                document.querySelectorAll(selector)
            );

            const visible = elements.find(el =>
                el.getClientRects().length > 0 &&
                !el.disabled
            );

            if (visible) return visible;
        }

        return null;
    }
    function getComposerText(composer) {
        if (!composer) return "";

        let value = "";

        if (
            composer.tagName === "TEXTAREA" ||
            composer.tagName === "INPUT"
        ) {
            value = String(composer.value || "");
        } else {
            value = String(
                composer.innerText || composer.textContent || ""
            );
        }

        return value
            .replace(/[\u200B\u200C\u200D\uFEFF\u00A0\u2060]/g, "")
            .trim();
    }
    async function checkNewChatMemory() {
        const currentPath = location.pathname;

        if (currentPath !== memoryRoute) {
            memoryRoute = currentPath;

            if (!isNewChatRoute()) {
                memoryAttempted = false;
                memoryLoading = false;
                return;
            }

            memoryAttempted = false;
            memoryLoading = false;
        }

        if (!isNewChatRoute()) return;
        if (memoryAttempted || memoryLoading) return;

        const composer = getComposer();

        if (!composer) return;

        // Never overwrite a message already typed by the user.
        if (getComposerText(composer)) {
            memoryAttempted = true;
            return;
        }

        memoryLoading = true;

        try {
            const result = await api("/memory/full");

            if (!isNewChatRoute()) return;

            const latestComposer = getComposer();

            if (!latestComposer || getComposerText(latestComposer)) {
                memoryAttempted = true;
                return;
            }

            const memory = String(result.content || "").trim();

            if (!memory) {
                memoryAttempted = true;
                return;
            }

            const message =
                MEMORY_MARKER +
                "\nÃ˜Â§Ã›Å’Ã™â€  Ã™â€¦Ã˜ÂªÃ™â€ Ã˜Å’ Ã˜Â­Ã˜Â§Ã™ÂÃ˜Â¸Ã™â€¡ Ã™Â¾Ã˜Â±Ã™Ë†ÃšËœÃ™â€¡ ChatShell Ã˜Â§Ã˜Â² Ã™ÂÃ˜Â§Ã›Å’Ã™â€ž Ã™â€¦Ã˜Â­Ã™â€žÃ›Å’ Ã˜Â§Ã˜Â³Ã˜Âª. " +
                "Ã˜Â¢Ã™â€  Ã˜Â±Ã˜Â§ Ã˜Â¨Ã™â€¡Ã¢â‚¬Å’Ã˜Â¹Ã™â€ Ã™Ë†Ã˜Â§Ã™â€  Ã˜Â²Ã™â€¦Ã›Å’Ã™â€ Ã™â€¡ Ã™Â¾Ã˜Â±Ã™Ë†ÃšËœÃ™â€¡ Ã˜Â¯Ã˜Â± Ã™â€ Ã˜Â¸Ã˜Â± Ã˜Â¨ÃšÂ¯Ã›Å’Ã˜Â± Ã™Ë† Ã™â€¦Ã™â€ Ã˜ÂªÃ˜Â¸Ã˜Â± Ã˜Â¯Ã˜Â±Ã˜Â®Ã™Ë†Ã˜Â§Ã˜Â³Ã˜Âª ÃšÂ©Ã˜Â§Ã˜Â±Ã˜Â¨Ã˜Â± Ã˜Â¨Ã™â€¦Ã˜Â§Ã™â€ .\n\n" +
                memory;

            insertIntoComposer(message);
            memoryAttempted = true;

            console.info("ChatShell: Project memory inserted. Not sent.");
        } catch (error) {
            console.warn("ChatShell memory:", error.message);
            // Do not repeatedly prompt for the token or retry on every mutation.
            memoryAttempted = true;
        } finally {
            memoryLoading = false;
        }
    }

    // ---------- Token ----------
    function getToken() {
        if (token) return token;

        const value = prompt(TXT.token);

        if (!value || !value.trim()) {
            throw new Error(TXT.noToken);
        }

        token = value.trim();
        sessionStorage.setItem("chatshell_token", token);

        return token;
    }

    // ---------- API ----------
    function api(path, method = "GET", body = {}) {
        return new Promise((resolve, reject) => {
            let currentToken;

            try {
                currentToken = getToken();
            } catch (error) {
                reject(error);
                return;
            }

            chrome.runtime.sendMessage({
                type: "CHAT_SHELL_API",
                path,
                method,
                body,
                token: currentToken
            }, response => {
                if (chrome.runtime.lastError) {
                    reject(new Error(chrome.runtime.lastError.message));
                    return;
                }

                if (!response || !response.ok) {
                    reject(new Error(
                        response?.error || "No response from ChatShell."
                    ));
                    return;
                }

                resolve(response.data);
            });
        });
    }

    // ---------- Styles ----------
    function addStyles() {
        if (document.getElementById(STYLE_ID)) return;

        const style = document.createElement("style");
        style.id = STYLE_ID;

        style.textContent = `
            .${UNIT_CLASS} {
                display: block !important;
                width: 100% !important;
                max-width: 100% !important;
                min-width: 0 !important;
                flex: 0 0 100% !important;
                align-self: stretch !important;
                clear: both !important;
                float: none !important;
                box-sizing: border-box !important;
                direction: rtl !important;
            }

            .cs078-code-scroll {
                display: block !important;
                width: 100% !important;
                max-width: 100% !important;
                min-width: 0 !important;
                max-height: 420px !important;
                overflow: auto !important;
                overscroll-behavior: contain !important;
                border-radius: 8px !important;
                box-sizing: border-box !important;
            }

            .cs078-code-scroll > pre {
                display: block !important;
                width: 100% !important;
                max-width: 100% !important;
                min-width: 0 !important;
                max-height: none !important;
                overflow: visible !important;
                box-sizing: border-box !important;
                margin-top: 0 !important;
            }

            .cs078-sticky-controls {
    position: sticky !important;
    top: 0 !important;
    z-index: 999 !important;
    width: 100%;
    background: var(--main-surface-primary, #fff);
    isolation: isolate;
}
.${TOOLBAR_CLASS} {
                display: flex !important;
                flex-wrap: wrap !important;
                gap: 7px !important;
                align-items: center !important;
                justify-content: flex-start !important;
                width: 100% !important;
                max-width: 100% !important;
                min-width: 0 !important;
                box-sizing: border-box !important;
                margin: 8px 0 5px !important;
                padding: 7px !important;
                border: 1px solid var(--border-light, #777) !important;
                border-radius: 9px !important;
                background: var(--main-surface-secondary, #292929) !important;
                direction: rtl !important;
                position: static !important;
                z-index: 100 !important;
                float: none !important;
            }

            .${TOOLBAR_CLASS} button {
                border: 0 !important;
                border-radius: 7px !important;
                padding: 8px 13px !important;
                color: #fff !important;
                font-family: Tahoma, Arial, sans-serif !important;
                font-size: 13px !important;
                font-weight: 600 !important;
                cursor: pointer !important;
                line-height: 1.7 !important;
                white-space: nowrap !important;
                direction: rtl !important;
                unicode-bidi: isolate !important;
            }

            .${TOOLBAR_CLASS} button:hover {
                opacity: .86 !important;
            }

            .${TOOLBAR_CLASS} button:disabled {
                opacity: .45 !important;
                cursor: wait !important;
            }

            .cs078-run { background: #176b43 !important; }
            .cs078-copy { background: #315b91 !important; }
            .cs078-send { background: #75539b !important; }

            .${PANEL_CLASS} {
                display: block !important;
                width: 100% !important;
                max-width: 100% !important;
                min-width: 0 !important;
                box-sizing: border-box !important;
                margin: 5px 0 12px !important;
                padding: 11px !important;
                border: 1px solid var(--border-light, #777) !important;
                border-radius: 9px !important;
                background: var(--main-surface-secondary, #292929) !important;
                color: var(--text-primary, #eee) !important;
                direction: rtl !important;
                position: static !important;
                float: none !important;
                font-family: Tahoma, Arial, sans-serif !important;
                font-size: 13px !important;
                line-height: 1.8 !important;
            }

            .cs078-panel-head {
                display: flex;
                flex-wrap: wrap;
                align-items: center;
                justify-content: space-between;
                gap: 8px;
                margin-bottom: 9px;
            }

            .cs078-status {
                font-weight: 600;
                overflow-wrap: anywhere;
            }

            .cs078-meta {
                display: flex;
                flex-wrap: wrap;
                gap: 12px;
                color: var(--text-secondary, #aaa);
                font-size: 11px;
            }

            .cs078-progress-track {
                width: 100%;
                height: 9px;
                overflow: hidden;
                border-radius: 20px;
                background: rgba(130,130,130,.28);
                margin: 8px 0 5px;
            }

            .cs078-progress-fill {
                width: 0%;
                height: 100%;
                border-radius: inherit;
                background: #16a36a;
                transition: width .2s ease;
            }

            .cs078-indeterminate {
                width: 35% !important;
                background: linear-gradient(90deg,#176b43,#54d69b,#176b43);
                animation: cs078-move 1.25s ease-in-out infinite;
            }

            @keyframes cs078-move {
                0% { transform: translateX(190%); }
                100% { transform: translateX(-290%); }
            }

            .cs078-progress-label {
                color: var(--text-secondary, #aaa);
                font-size: 11px;
            }

            .cs078-actions {
                display: flex;
                flex-wrap: wrap;
                gap: 7px;
                margin-top: 10px;
            }

            .cs078-actions button {
                border: 1px solid rgba(150,150,150,.45);
                border-radius: 6px;
                padding: 6px 11px;
                color: var(--text-primary, #eee);
                background: var(--main-surface, #383838);
                cursor: pointer;
                font-family: Tahoma, Arial, sans-serif;
                font-size: 12px;
                line-height: 1.7;
            }

            .cs078-actions button:disabled {
                opacity: .4;
                cursor: not-allowed;
            }

            .cs078-stop {
                background: #873333 !important;
                color: white !important;
            }

            .cs078-retry {
                background: #315b91 !important;
                color: white !important;
            }

            .cs078-details {
                margin-top: 10px;
                border-top: 1px solid rgba(140,140,140,.3);
                padding-top: 8px;
                font-size: 11px;
            }

            .cs078-details summary {
                cursor: pointer;
                user-select: none;
            }

            .cs078-output {
                max-height: 220px;
                overflow: auto;
                margin: 8px 0 0;
                padding: 9px;
                border-radius: 6px;
                background: rgba(0,0,0,.28);
                color: var(--text-primary, #eee);
                direction: ltr;
                text-align: left;
                white-space: pre-wrap;
                overflow-wrap: anywhere;
                font: 11px/1.5 Consolas, monospace;
            }

            @media (prefers-reduced-motion: reduce) {
                .cs078-indeterminate { animation: none; }
            }

            /* ChatShell 1.0 - Sidebar layout */
            .cs078-code-unit {
                display: flex !important;
                flex-direction: row !important;
                align-items: stretch !important;
                direction: ltr !important;
                gap: 10px !important;
                width: 100% !important;
                max-width: 100% !important;
                min-width: 0 !important;
                box-sizing: border-box !important;
                clear: both !important;
                float: none !important;
            }

            .cs078-sidebar {
                position: static !important;
                inset: auto !important;
                flex: 0 0 164px !important;
                width: 164px !important;
                min-width: 164px !important;
                max-width: 164px !important;
                display: flex !important;
                flex-direction: column !important;
                align-self: stretch !important;
                gap: 8px !important;
                direction: rtl !important;
                box-sizing: border-box !important;
                background: transparent !important;
                isolation: auto !important;
                z-index: auto !important;
            }

            .cs078-toolbar {
                display: flex !important;
                flex-direction: column !important;
                flex-wrap: nowrap !important;
                align-items: stretch !important;
                gap: 7px !important;
                width: 100% !important;
                min-width: 0 !important;
                margin: 0 !important;
                box-sizing: border-box !important;
                direction: rtl !important;
            }

            .cs078-toolbar button {
                width: 100% !important;
                max-width: 100% !important;
                box-sizing: border-box !important;
                white-space: normal !important;
            }

            .cs078-sidebar .cs078-panel {
                width: 100% !important;
                min-width: 0 !important;
                max-width: 100% !important;
                margin: 0 !important;
                box-sizing: border-box !important;
                direction: rtl !important;
            }

            .cs078-sidebar .cs078-panel[style*="display: block"] {
                display: flex !important;
                flex-direction: column-reverse !important;
                align-items: stretch !important;
                gap: 7px !important;
            }

            .cs078-panel-head {
                display: flex !important;
                flex-direction: column !important;
                align-items: flex-start !important;
                gap: 5px !important;
                margin: 0 !important;
            }

            .cs078-meta {
                display: flex !important;
                flex-direction: column !important;
                gap: 3px !important;
            }

            .cs078-progress-track {
                margin: 3px 0 !important;
            }

            .cs078-actions {
                display: flex !important;
                flex-direction: column !important;
                flex-wrap: nowrap !important;
                gap: 6px !important;
                margin: 0 !important;
            }

            .cs078-actions button {
                width: 100% !important;
                box-sizing: border-box !important;
            }

            .cs078-details {
                margin: 0 !important;
            }

            .cs078-code-unit > pre {
                display: block !important;
                flex: 1 1 auto !important;
                width: auto !important;
                max-width: none !important;
                min-width: 0 !important;
                max-height: none !important;
                height: auto !important;
                overflow-x: auto !important;
                overflow-y: visible !important;
                overscroll-behavior-y: auto !important;
                box-sizing: border-box !important;
                direction: ltr !important;
                text-align: left !important;
                align-self: stretch !important;
            }

            /* Ú©Ø¯ Ø§Ø³Ú©Ø±ÙˆÙ„ Ø¹Ù…ÙˆØ¯ÛŒ Ù…Ø³ØªÙ‚Ù„ Ù†Ø¯Ø§Ø±Ø¯Ø› ÙÙ‚Ø· Ø®Ø±ÙˆØ¬ÛŒ ÙØ±Ù…Ø§Ù† Ù…Ø­Ø¯ÙˆØ¯ Ù…ÛŒâ€ŒÙ…Ø§Ù†Ø¯. */
            .cs078-code-scroll {
                max-height: none !important;
                overflow-y: visible !important;
            }

            @media (max-width: 700px) {
                .cs078-code-unit {
                    flex-direction: column !important;
                }

                .cs078-sidebar {
                    flex: 0 0 auto !important;
                    width: 100% !important;
                    min-width: 0 !important;
                    max-width: 100% !important;
                }

                .cs078-toolbar {
                    flex-direction: row !important;
                    flex-wrap: wrap !important;
                }

                .cs078-toolbar button {
                    width: auto !important;
                    flex: 1 1 120px !important;
                }
            }
        `;

        document.head.appendChild(style);
    }

    // ---------- Helpers ----------
    function formatTime(seconds) {
        const value = Math.max(0, Math.floor(Number(seconds) || 0));
        const minutes = Math.floor(value / 60);
        const remaining = value % 60;

        return String(minutes).padStart(2, "0") + ":" +
            String(remaining).padStart(2, "0");
    }

    function createButton(label, className, action) {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = label;
        button.className = className;

        button.addEventListener("click", async event => {
            event.preventDefault();
            event.stopPropagation();

            if (button.disabled) return;

            try {
                await action(button);
            } catch (error) {
                console.error("ChatShell:", error);
            }
        });

        return button;
    }

    function setPanelStatus(panel, message) {
        panel.elements.status.textContent = message;
    }

    function setProgress(panel, percent) {
        const fill = panel.elements.progressFill;
        const label = panel.elements.progressLabel;

        if (Number.isFinite(percent)) {
            const safe = Math.max(0, Math.min(100, percent));
            fill.classList.remove("cs078-indeterminate");
            fill.style.width = safe + "%";
            label.textContent = TXT.progress + " " + safe + "%";
        } else {
            fill.classList.add("cs078-indeterminate");
            fill.style.width = "35%";
            label.textContent = TXT.indeterminate;
        }
    }

    function extractProgress(output) {
        const expression = /COPY_PROGRESS:\s*(\d{1,3})%/g;
        let match;
        let latest = null;

        while ((match = expression.exec(output)) !== null) {
            latest = Math.max(0, Math.min(100, Number(match[1])));
        }

        return latest;
    }

    // ---------- Panel ----------
    function createPanel() {
        const panel = document.createElement("section");
        panel.className = PANEL_CLASS;

        const head = document.createElement("div");
        head.className = "cs078-panel-head";

        const status = document.createElement("span");
        status.className = "cs078-status";
        status.textContent = TXT.ready;

        const meta = document.createElement("div");
        meta.className = "cs078-meta";

        const pid = document.createElement("span");
        pid.textContent = TXT.pid + " Ã¢â‚¬â€";

        const elapsed = document.createElement("span");
        elapsed.textContent = TXT.time + " 00:00";

        meta.append(pid, elapsed);
        head.append(status, meta);

        const progressTrack = document.createElement("div");
        progressTrack.className = "cs078-progress-track";

        const progressFill = document.createElement("div");
        progressFill.className = "cs078-progress-fill";
        progressTrack.appendChild(progressFill);

        const progressLabel = document.createElement("div");
        progressLabel.className = "cs078-progress-label";
        progressLabel.textContent = TXT.ready;

        const actions = document.createElement("div");
        actions.className = "cs078-actions";

        const stop = document.createElement("button");
        stop.type = "button";
        stop.className = "cs078-stop";
        stop.textContent = TXT.stop;
        stop.disabled = true;

        const retry = document.createElement("button");
        retry.type = "button";
        retry.className = "cs078-retry";
        retry.textContent = TXT.retry;
        retry.disabled = true;

        actions.append(stop, retry);

        const details = document.createElement("details");
        details.className = "cs078-details";

        const summary = document.createElement("summary");
        summary.textContent = TXT.details;

        const output = document.createElement("pre");
        output.className = "cs078-output";
        output.textContent = TXT.noOutput;

        details.append(summary, output);

        panel.append(head, progressTrack, progressLabel, actions, details);

        panel.elements = {
            status,
            pid,
            elapsed,
            progressFill,
            progressLabel,
            stop,
            retry,
            details,
            output
        };

        return panel;
    }

    // ---------- Composer ----------
    function insertIntoComposer(text) {
        const composer = getComposer();

        if (!composer) {
            throw new Error(TXT.noComposer);
        }

        composer.focus();

        if (
            composer.tagName === "TEXTAREA" ||
            composer.tagName === "INPUT"
        ) {
            const prototype = Object.getPrototypeOf(composer);
            const setter = Object.getOwnPropertyDescriptor(
                prototype,
                "value"
            )?.set;

            if (setter) setter.call(composer, text);
            else composer.value = text;

            composer.dispatchEvent(new Event("input", { bubbles: true }));
            composer.dispatchEvent(new Event("change", { bubbles: true }));
            return;
        }

        const inserted = document.execCommand("insertText", false, text);

        if (!inserted) {
            composer.textContent = text;
            composer.dispatchEvent(new InputEvent("input", {
                bubbles: true,
                inputType: "insertText",
                data: text
            }));
        }
    }

    // ---------- Clipboard ----------
    async function copyText(text) {
        if (navigator.clipboard?.writeText) {
            await navigator.clipboard.writeText(text);
            return;
        }

        const area = document.createElement("textarea");
        area.value = text;
        area.style.position = "absolute";
        area.style.left = "-10000px";
        area.style.top = "0";

        document.body.appendChild(area);
        area.select();

        const success = document.execCommand("copy");
        area.remove();

        if (!success) {
            throw new Error("Copy failed.");
        }
    }

    // ---------- Output Reader ----------
    function getExecutionOutput(panel) {
        const output = panel.elements.output.textContent || "";
        const result = output.trim();

        if (
            !result ||
            result === TXT.noOutput ||
            result === TXT.outputWait
        ) {
            throw new Error(TXT.noResult);
        }

        return result;
    }

    // ---------- Monitoring ----------
    async function pollRun(run) {
        if (activeRun !== run || run.polling) return;

        run.polling = true;

        try {
            const [status, output] = await Promise.all([
                api("/status"),
                api("/output")
            ]);

            if (activeRun !== run) return;

            const stdout = output.stdout || "";
            const stderr = output.stderr || "";
            const combined = stdout +
                (stderr ? "\n[STDERR]\n" + stderr : "");

            if (combined.trim()) {
                run.lastOutput = combined;
                run.panel.elements.output.textContent = combined;
            }

            const percent = extractProgress(combined);
            setProgress(run.panel, percent);

            if (status.pid) {
                run.panel.elements.pid.textContent =
                    TXT.pid + " " + status.pid;
            }

            run.panel.elements.elapsed.textContent =
                TXT.time + " " + formatTime(status.elapsedSeconds);

            if (status.busy && !run.cancelRequested) {
                setPanelStatus(run.panel, TXT.running);
            }
        } catch (error) {
            if (activeRun === run && !run.cancelRequested) {
                setPanelStatus(
                    run.panel,
                    TXT.error + " " + error.message
                );
            }
        } finally {
            run.polling = false;
        }
    }

    // ---------- Run ----------
    async function runCommand(command, runButton, panel) {
        if (activeRun) {
            panel.style.display = "block";
            setPanelStatus(panel, TXT.busy);
            return;
        }

        if (!command.trim()) {
            panel.style.display = "block";
            setPanelStatus(panel, TXT.empty);
            return;
        }

        const run = {
            command,
            runButton,
            panel,
            timer: null,
            polling: false,
            cancelRequested: false,
            lastOutput: ""
        };

        activeRun = run;
        panel.style.display = "block";

        runButton.disabled = true;
        panel.elements.stop.disabled = false;
        panel.elements.retry.disabled = true;
        panel.elements.details.open = false;
        panel.elements.output.textContent = TXT.outputWait;
        panel.elements.pid.textContent = TXT.pid + " ...";
        panel.elements.elapsed.textContent = TXT.time + " 00:00";

        setPanelStatus(panel, TXT.starting);
        setProgress(panel, null);

        run.timer = setInterval(() => {
            pollRun(run);
        }, 1200);

        try {
            const result = await api("/run", "POST", { command });

            if (activeRun !== run) return;

            const stdout = result.stdout || "";
            const stderr = result.stderr || "";
            const combined = stdout +
                (stderr ? "\n[STDERR]\n" + stderr : "");

            run.lastOutput = combined;

            panel.elements.output.textContent =
                combined || JSON.stringify(result, null, 2);

            const exitCode = result.exitCode ??
                result.exit_code ??
                "?";

            if (Number(exitCode) === 0) {
                setPanelStatus(
                    panel,
                    TXT.success + " Ã‚Â· " + TXT.exit + " 0"
                );
            } else if (run.cancelRequested) {
                setPanelStatus(
                    panel,
                    TXT.stopped + " Ã‚Â· " + TXT.exit + " " + exitCode
                );
            } else {
                setPanelStatus(panel, TXT.exit + " " + exitCode);
            }

            const finalProgress = extractProgress(combined);

            if (finalProgress !== null) {
                setProgress(panel, finalProgress);
            } else {
                panel.elements.progressFill.classList.remove(
                    "cs078-indeterminate"
                );
                panel.elements.progressFill.style.width = "0%";
                panel.elements.progressLabel.textContent = TXT.noProgress;
            }
        } catch (error) {
            if (activeRun === run) {
                setPanelStatus(
                    panel,
                    TXT.error + " " + error.message
                );

                panel.elements.output.textContent =
                    error.stack || error.message;
            }
        } finally {
            if (run.timer) clearInterval(run.timer);

            if (activeRun === run) {
                activeRun = null;
            }

            runButton.disabled = false;
            panel.elements.stop.disabled = true;
            panel.elements.retry.disabled = false;
        }
    }

    // ---------- Stop ----------
    async function stopRun(panel) {
        const run = activeRun;

        if (!run || run.panel !== panel) return;

        run.cancelRequested = true;
        panel.elements.stop.disabled = true;
        setPanelStatus(panel, TXT.stopWait);

        try {
            await api("/cancel", "POST", {});
            setPanelStatus(panel, TXT.stopSent);
        } catch (error) {
            setPanelStatus(
                panel,
                TXT.error + " " + error.message
            );
            panel.elements.stop.disabled = false;
        }
    }

    // ---------- Toolbar ----------
    
// CS_SMART_TRANSFER_V1
function csSmartIsTechnicalLine(line) {
    const s = line.trim();

    if (!s) return false;

    return (
        /^```/.test(s) ||
        /^[-]{3,}$/.test(s) ||
        /^(error|exception|warning|stack trace|exit code|request number|command id|process id|pid|http status)\b/i.test(s) ||
        /^(at\s+\S+|file:\/\/|https?:\/\/)/i.test(s) ||
        /^(?:[A-Za-z]:\\|\\\\)/.test(s) ||
        /^(?:PS\s+[^>]*>|npm |node |python |ollama |git |curl |dotnet |winget |pip )/i.test(s) ||
        /^[A-Za-z0-9_.-]+\s*=\s*\S/.test(s) ||
        /^\{|\}|\[|\]|<\/?[A-Za-z]/.test(s) ||
        /(?:\.ps1|\.psm1|\.js|\.json|\.py|\.dll|\.exe|\.gguf)\b/i.test(s) ||
        /(?:0x[0-9a-f]+|https?:\/\/|\\\\)/i.test(s)
    );
}

// CS_SMART_TRANSFER_V2
function csSmartCompact(source, mode) {
    const original = String(source ?? "");

    // FULL: preserve the source exactly.
    if (mode === "full") return original;

    const lines = (mode === "compact" ? csSmartCompact(original, "smart") : original).replace(/\r\n?/g, "\n").split("\n");
    const result = [];
    const seen = new Set();

    function addBlank() {
        if (result.length && result[result.length - 1] !== "") {
            result.push("");
        }
    }

    // SMART: remove duplicate ordinary lines only.
    if (mode === "smart") {
        for (const line of lines) {
            const trimmed = line.trim();

            if (!trimmed) {
                addBlank();
                continue;
            }

            // Technical lines are always preserved.
            if (csSmartIsTechnicalLine(line)) {
                result.push(line);
                continue;
            }

            const key = trimmed.toLowerCase();

            if (seen.has(key)) continue;

            seen.add(key);
            result.push(line);
        }

        while (result.length && result[result.length - 1] === "") {
            result.pop();
        }

        return result.join("\n");
    }

    // COMPACT: preserve critical sections and technical lines.
    const criticalSection =
        /(goal|status|decision|remaining|task|error|technical|final|future|idea|requirement|critical|development|project|\u0647\u062f\u0641|\u0648\u0636\u0639\u06cc\u062a|\u062a\u0635\u0645\u06cc\u0645|\u0648\u0638\u06cc\u0641\u0647|\u06a9\u0627\u0631|\u062e\u0637\u0627|\u0641\u0646\u06cc|\u067e\u0627\u06cc\u0627\u0646\u06cc|\u0622\u06cc\u0646\u062f\u0647|\u0627\u06cc\u062f\u0647|\u0627\u0644\u0632\u0627\u0645|\u0636\u0631\u0648\u0631\u06cc|\u0628\u062d\u0631\u0627\u0646\u06cc|\u062a\u0648\u0633\u0639\u0647|\u067e\u0631\u0648\u0698\u0647)/i;

    const importantContent =
        /(must|should|never|important|priority|error|exception|warning|failed|success|\u0646\u0628\u0627\u06cc\u062f|\u0628\u0627\u06cc\u062f|\u0645\u0647\u0645|\u0627\u0648\u0644\u0648\u06cc\u062a|\u062e\u0637\u0627|\u062a\u0635\u0645\u06cc\u0645|\u062d\u0630\u0641|\u062d\u0641\u0638|\u0628\u0627\u0642\u06cc|\u067e\u0631\u0648\u0698\u0647)/i;

    let currentSection = "";
    let ordinaryLinesKept = 0;

    for (const line of lines) {
        const trimmed = line.trim();

        if (!trimmed) {
            addBlank();
            continue;
        }

        const heading =
            /^[A-Z][A-Z0-9 _/-]{2,}:?$/.test(trimmed) ||
            /^[\u0600-\u06FF\s]{3,}:$/.test(trimmed);

        if (heading) {
            currentSection = trimmed;
            ordinaryLinesKept = 0;
            result.push(line);
            continue;
        }

        // Technical information is never removed.
        if (csSmartIsTechnicalLine(line)) {
            result.push(line);
            continue;
        }

        const key = currentSection.toLowerCase() + "|" + trimmed.toLowerCase();

        if (seen.has(key)) continue;
        seen.add(key);

        // Keep every unique line in critical sections.
        if (criticalSection.test(currentSection)) {
            result.push(line);
            continue;
        }

        // Keep important statements in all sections.
        if (importantContent.test(trimmed)) {
            result.push(line);
            continue;
        }

        // Limit ordinary content in non-critical sections.
        if (ordinaryLinesKept < 2) {
            result.push(line);
            ordinaryLinesKept++;
        }
    }

    while (result.length && result[result.length - 1] === "") {
        result.pop();
    }

    return result.join("\n");
}

// CS_SMART_TRANSFER_V4
function csSmartTransfer(panel) {
    const source = getExecutionOutput(panel);

    let section = panel.querySelector(".cs-smart-transfer");

    if (section) {
        section.remove();
    }

    section = document.createElement("section");
    section.className = "cs-smart-transfer";
    section.style.cssText =
        "display:flex;flex-direction:column;gap:8px;margin-top:12px;padding:10px;border:1px solid #8886;border-radius:9px;direction:rtl;";

    const heading = document.createElement("strong");
    heading.textContent = "\u0622\u0631\u0634\u06cc\u0648 \u062d\u0627\u0641\u0638\u0647 ChatShell";

    const mode = document.createElement("select");
    mode.style.cssText = "width:100%;padding:7px;border-radius:6px;";

    const options = [
        ["full", "\u06a9\u0627\u0645\u0644"],
        ["smart", "\u0647\u0648\u0634\u0645\u0646\u062f"],
        ["compact", "\u0641\u0634\u0631\u062f\u0647"]
    ];

    for (const item of options) {
        const option = document.createElement("option");
        option.value = item[0];
        option.textContent = item[1];
        mode.appendChild(option);
    }

    mode.value = "smart";

    const stats = document.createElement("div");
    stats.style.cssText = "font-size:12px;opacity:.85;";

    const preview = document.createElement("textarea");
    preview.readOnly = true;
    preview.spellcheck = false;
    preview.style.cssText =
        "width:100%;min-height:180px;box-sizing:border-box;resize:vertical;padding:9px;border-radius:6px;direction:ltr;text-align:left;white-space:pre;";

    const actions = document.createElement("div");
    actions.style.cssText = "display:flex;flex-wrap:wrap;gap:7px;";

    const makeAction = (label, callback) => {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = label;
        button.style.cssText = "padding:7px 10px;border-radius:6px;cursor:pointer;";
        button.addEventListener("click", async () => {
            try {
                await callback();
            } catch (error) {
                stats.textContent = "\u062e\u0637\u0627: " + error.message;
            }
        });
        return button;
    };

    const copyButton = makeAction(
        "\u06a9\u067e\u06cc \u0645\u062a\u0646",
        async () => {
            await copyText(preview.value);
            stats.textContent += " \u2014 \u06a9\u067e\u06cc \u0634\u062f";
        }
    );

    const sendButton = makeAction(
        "\u0627\u0631\u0633\u0627\u0644 \u0628\u0647 \u0686\u062a",
        async () => {
            insertIntoComposer(preview.value);
            stats.textContent += " \u2014 \u0628\u0647 \u0686\u062a \u0627\u0646\u062a\u0642\u0627\u0644 \u06cc\u0627\u0641\u062a";
        }
    );

    const closeButton = makeAction(
        "\u0628\u0633\u062a\u0646",
        async () => section.remove()
    );

    actions.append(copyButton, sendButton, closeButton);

    function refresh() {
        const output = csSmartCompact(source, mode.value);
        preview.value = output;

        const before = source.length;
        const after = output.length;
        const saved = before > 0
            ? Math.max(0, Math.round((1 - after / before) * 100))
            : 0;

        stats.textContent =
            "\u0627\u0635\u0644\u06cc: " + before +
            " \u06a9\u0627\u0631\u0627\u06a9\u062a\u0631  |  \u062c\u062f\u06cc\u062f: " + after +
            " \u06a9\u0627\u0631\u0627\u06a9\u062a\u0631  |  \u06a9\u0627\u0647\u0634: " + saved + "%";
    }

    mode.addEventListener("change", refresh);

    section.append(heading, mode, stats, preview, actions);
    panel.appendChild(section);

    refresh();
    section.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

    function addToolbar(pre) {
        if (pre.dataset.cs078Ready === "1") return;

        const code = pre.querySelector("code") || pre;
        const toolbar = document.createElement("div");
        toolbar.className = TOOLBAR_CLASS;

        const panel = createPanel();

        const run = createButton(
            TXT.run,
            "cs078-run",
            async button => {
                await runCommand(code.innerText, button, panel);
            }
        );

        const copy = createButton(
            TXT.copy,
            "cs078-copy",
            async () => {
                const result = getExecutionOutput(panel);
                await copyText(result);

                panel.style.display = "block";
                setPanelStatus(panel, TXT.copied);
            }
        );

        const send = createButton(
            TXT.send,
            "cs078-send",
            async () => {
                const result = getExecutionOutput(panel);
                insertIntoComposer(result);

                panel.style.display = "block";
                setPanelStatus(panel, TXT.inserted);
            }
        );

        const smart = createButton(
        "\u0627\u0646\u062a\u0642\u0627\u0644 \u0647\u0648\u0634\u0645\u0646\u062f",
        "cs078-smart-transfer",
        async () => {
            csSmartTransfer(panel);
            panel.style.display = "block";
        }
    );

    toolbar.append(run, copy, send, smart);

        panel.elements.stop.addEventListener("click", () => {
            stopRun(panel);
        });

        panel.elements.retry.addEventListener("click", () => {
            run.click();
        });

        const unit = document.createElement("div");
        unit.className = UNIT_CLASS;

        const parent = pre.parentNode;
        if (!parent) return;

        parent.insertBefore(unit, pre);

        const stickyControls = document.createElement("div");
        stickyControls.className = "cs078-sidebar";
        stickyControls.append(toolbar, panel);

        const codeScroll = document.createElement("div");
  codeScroll.className = "cs078-code-scroll";
  codeScroll.appendChild(pre);
  unit.append(stickyControls, codeScroll);

        pre.dataset.cs078Ready = "1";
    }

    // ---------- Page scan ----------
    function scanPage() {
        if (!document.body) return;

        addStyles();

        document.querySelectorAll("pre").forEach(pre => {
            if (
                pre.closest("." + PANEL_CLASS) ||
                pre.dataset.cs078Ready === "1"
            ) {
                return;
            }

            addToolbar(pre);
        });

        checkNewChatMemory();
    }

    // ---------- SPA Navigation ----------
    function watchNavigation() {
        const originalPushState = history.pushState;
        const originalReplaceState = history.replaceState;

        history.pushState = function () {
            const result = originalPushState.apply(this, arguments);
            setTimeout(scanPage, 300);
            return result;
        };

        history.replaceState = function () {
            const result = originalReplaceState.apply(this, arguments);
            setTimeout(scanPage, 300);
            return result;
        };

        window.addEventListener("popstate", () => {
            setTimeout(scanPage, 300);
        });
    }

    // ---------- Start ----------
    function start() {
        scanPage();
        watchNavigation();

        const observer = new MutationObserver(() => {
            scanPage();
        });

        observer.observe(document.body, {
            childList: true,
            subtree: true
        });
    }

    if (document.readyState === "loading") {
        document.addEventListener(
            "DOMContentLoaded",
            start,
            { once: true }
        );
    } else {
        start();
    }

    // ==========================================================
    // CHAT_SHELL_MEMORY_UI_10
    // Local conversation archive + user-controlled context panel
    // ==========================================================

    const CS10 = {
        timer: null,
        lastFingerprint: "",
        panel: null,
        selected: new Set(),
        saving: false
    };

    function cs10ChatId() {
        const match = location.pathname.match(/\/c\/([a-zA-Z0-9_-]+)/);
        if (match) return match[1];
        return "new-" + sessionStorage.getItem("chatshell_local_chat_id") ||
            ("new-" + Date.now().toString(36));
    }

    function cs10Messages() {
        const main = document.querySelector("main");
        if (!main) return [];

        const nodes = Array.from(
            main.querySelectorAll(
                ".group.flex.flex-col:not(.min-w-0), .group.flex.min-w-0.flex-col"
            )
        );

        const messages = [];

        nodes.forEach(node => {
            const isAssistant = node.classList.contains("min-w-0");
            const role = isAssistant ? "assistant" : "user";

            const text = String(
                node.innerText || node.textContent || ""
            ).trim();

            if (!text) return;

            messages.push({
                role,
                text: text.slice(0, 30000)
            });
        });

        return messages.slice(-500);
    }

    function cs10Title(messages) {
        const first = messages.find(m => m.role === "user");
        if (!first) return document.title || "Ú¯ÙØªÚ¯ÙˆÛŒ Ø¬Ø¯ÛŒØ¯";
        return first.text.replace(/\s+/g, " ").slice(0, 90);
    }

    async function cs10SaveConversation() {
        if (CS10.saving || !location.pathname.includes("/c/")) return;

        const messages = cs10Messages();
        if (!messages.length) return;

        const fingerprint = JSON.stringify(messages);
        if (fingerprint === CS10.lastFingerprint) return;

        CS10.saving = true;
        try {
            await api("/archive/save", "POST", {
                chatId: cs10ChatId(),
                title: cs10Title(messages),
                url: location.href,
                messages
            });
            CS10.lastFingerprint = fingerprint;
        } catch (error) {
            console.warn("ChatShell archive save:", error.message);
        } finally {
            CS10.saving = false;
        }
    }

    function cs10Button(label, action) {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = label;
        button.addEventListener("click", action);
        return button;
    }

    function cs10AddStyles() {
        if (document.getElementById("cs10-memory-style")) return;

        const style = document.createElement("style");
        style.id = "cs10-memory-style";
        style.textContent = `
            #cs10-memory-launcher {
                position: fixed; right: 18px; bottom: 20px; z-index: 999999;
                border: 1px solid rgba(255,255,255,.25);
                border-radius: 16px; padding: 11px 15px;
                color: white; background: rgba(30,75,95,.88);
                
                 cursor: move;
                font: 13px Tahoma,Arial,sans-serif;
            }
            #cs10-memory-panel {
                position: fixed; right: 18px; bottom: 70px; z-index: 999999;
                width: min(390px, calc(100vw - 36px)); max-height: 65vh;
                overflow: auto; display: none; direction: rtl;
                color: var(--text-primary,#eee);
                background: rgba(35,38,43,.96);
                border: 1px solid rgba(255,255,255,.2);
                border-radius: 14px; padding: 13px;
                
                
                font: 13px/1.8 Tahoma,Arial,sans-serif;
            }
            #cs10-memory-panel button {
                border: 1px solid rgba(255,255,255,.2);
                border-radius: 7px; padding: 7px 10px; margin: 3px;
                color: white; background: #315b91; cursor: pointer;
                font: 12px Tahoma,Arial,sans-serif;
            }
            #cs10-memory-panel .cs10-item {
                display: flex; gap: 8px; align-items: flex-start;
                padding: 7px 2px; border-bottom: 1px solid rgba(255,255,255,.1);
                overflow-wrap: anywhere;
            }
            #cs10-memory-panel .cs10-muted { opacity: .7; font-size: 11px; }
            #cs10-memory-panel input { margin-top: 6px; }
        `;
        document.head.appendChild(style);
    }

        function cs10CreatePanel() {
        if (document.getElementById("cs10-memory-launcher")) return;

        cs10AddStyles();

        const launcher = document.createElement("button");
        launcher.id = "cs10-memory-launcher";
        launcher.type = "button";
        launcher.textContent = "\u062d\u0627\u0641\u0638\u0647 \u0648 \u06af\u0641\u062a\u06af\u0648\u0647\u0627";

        const panel = document.createElement("section");
        panel.id = "cs10-memory-panel";
        panel.style.display = "none";
        panel.style.direction = "rtl";
        panel.style.fontFamily = "Tahoma,Arial,sans-serif";
        panel.style.padding = "14px";
        panel.style.minWidth = "250px";

        const heading = document.createElement("strong");
        heading.textContent = "\u0645\u062f\u06cc\u0631\u06cc\u062a \u062d\u0627\u0641\u0638\u0647 ChatShell";
        heading.style.display = "block";
        heading.style.marginBottom = "12px";

        const status = document.createElement("div");
        status.id = "cs10-memory-status";
        status.textContent = "\u0622\u0645\u0627\u062f\u0647";
        status.style.marginBottom = "12px";
        status.style.fontSize = "12px";

        const actions = document.createElement("div");
        actions.style.display = "flex";
        actions.style.flexDirection = "column";
        actions.style.gap = "8px";

        function makeMemoryButton(label, color, action) {
            const button = document.createElement("button");
            button.type = "button";
            button.textContent = label;
            button.style.cssText =
                "width:100%;border:0;border-radius:8px;padding:10px;" +
                "color:white;background:" + color +
                ";font:13px Tahoma,Arial,sans-serif;cursor:pointer;";
            button.addEventListener("click", action);
            return button;
        }

        actions.append(
            makeMemoryButton(
                "\u0627\u0633\u062a\u062e\u0631\u0627\u062c \u067e\u0631\u0648\u0698\u0647",
                "#67539a",
                cs10ExtractProjectRequest
            ),
            makeMemoryButton(
                "\u0627\u0641\u0632\u0648\u062f\u0646 \u0628\u0647 \u062d\u0627\u0641\u0638\u0647",
                "#287a55",
                cs10AddCurrentConversation
            ),
            makeMemoryButton(
                "\u062e\u0648\u0627\u0646\u062f\u0646 \u062d\u0627\u0641\u0638\u0647",
                "#286b9b",
                cs10ReadAndSendMemory
            ),
            makeMemoryButton(
                "\u067e\u0634\u062a\u06cc\u0628\u0627\u0646\u200c\u06af\u06cc\u0631\u06cc",
                "#496b75",
                cs10CreateMemoryBackup
            ),
            makeMemoryButton(
                "\u0628\u0627\u0632\u06cc\u0627\u0628\u06cc \u067e\u0634\u062a\u06cc\u0628\u0627\u0646",
                "#80612c",
                cs10RestoreMemoryBackup
            ),
            makeMemoryButton(
                "\u067e\u0627\u06a9\u200c\u06a9\u0631\u062f\u0646 \u062d\u0627\u0641\u0638\u0647",
                "#873333",
                cs10ClearProjectMemory
            ),
            makeMemoryButton(
                "\u0628\u0633\u062a\u0646",
                "#555",
                () => { panel.style.display = "none"; }
            )
        );

        panel.append(heading, status, actions);

        launcher.addEventListener("click", () => {
            panel.style.display = panel.style.display === "block" ? "none" : "block";
        });

        let dragging = false;
        let offsetX = 0;
        let offsetY = 0;

        launcher.addEventListener("pointerdown", event => {
            dragging = true;
            offsetX = event.clientX - launcher.getBoundingClientRect().left;
            offsetY = event.clientY - launcher.getBoundingClientRect().top;
            launcher.setPointerCapture(event.pointerId);
        });

        launcher.addEventListener("pointermove", event => {
            if (!dragging) return;
            launcher.style.left = (event.clientX - offsetX) + "px";
            launcher.style.top = (event.clientY - offsetY) + "px";
            launcher.style.right = "auto";
            launcher.style.bottom = "auto";
        });

        launcher.addEventListener("pointerup", () => { dragging = false; });
        launcher.addEventListener("pointercancel", () => { dragging = false; });

        document.body.append(launcher, panel);
    }

    function cs10SetMemoryStatus(message) {
        const status = document.getElementById("cs10-memory-status");
        if (status) status.textContent = message;
    }

    function cs10LatestMemoryPackage() {
        const captured = cs10Messages();

        for (let i = captured.length - 1; i >= 0; i--) {
            const message = captured[i];
            if (message.role !== "assistant") continue;

            const matches = String(message.text || "").match(
                /⟦CHAT_SHELL_MEMORY_START⟧[\s\S]*?⟦CHAT_SHELL_MEMORY_END⟧/g
            );

            if (matches && matches.length) {
                return matches[matches.length - 1];
            }
        }

        throw new Error(
            "بسته معتبر حافظه در پیام‌های دستیار پیدا نشد. ابتدا از دکمه «استخراج پروژه» استفاده کن و پاسخ نهایی دارای نشانگرها را بگیر."
        );
    }

    function cs10ExtractProjectRequest() {
    const composer = getComposer();
    if (!composer) throw new Error(TXT.noComposer);

    if (getComposerText(composer)) {
        throw new Error("کادر پیام خالی نیست. ابتدا متن فعلی را ارسال یا پاک کن.");
    }

    const request = [
        "می‌خواهم گزارش جامع و قابل انتقال از وضعیت واقعی پروژه ChatShell تهیه کنی.",
        "این دستور ثابت است و باید در هر بار اجرا همین مراحل را انجام بدهی.",
        "",
        "مسیر پروژه:",
        "C:\\Users\\SM\\Desktop\\ChatShell-1.0-Memory",
        "",
        "مرحله اول: بررسی گفتگو",
        "از اطلاعات گفتگوهای در دسترس خودت، فقط اطلاعات مرتبط با پروژه را استخراج کن:",
        "- تاریخچه توسعه و تغییرات مهم",
        "- وضعیت واقعی دکمه‌ها و نتیجه آزمایش‌های انجام‌شده",
        "- خطاهای مشاهده‌شده و راه‌حل‌های امتحان‌شده",
        "- تصمیم‌ها، محدودیت‌ها و خواسته‌های تثبیت‌شده کاربر",
        "- کارهای باقی‌مانده و مرحله بعدی",
        "نتیجه آزمایش را فقط وقتی موفق اعلام کن که شواهد آن در دسترس باشد.",
        "",
        "مرحله دوم: ساخت اسکریپت بررسی فایل‌های محلی",
        "یک اسکریپت کامل و قابل اجرای Windows PowerShell 5.1 تولید کن.",
        "اسکریپت باید کاملاً READ-ONLY باشد و فقط اطلاعات را بخواند.",
        "هیچ فایل یا پوشه‌ای را ایجاد، ویرایش، حذف، جابه‌جا یا کپی نکند.",
        "هیچ برنامه‌ای را اجرا یا متوقف نکند و تنظیمات سیستم را تغییر ندهد.",
        "فایل chatshell.token و هرگونه رمز، کلید، توکن یا اطلاعات محرمانه را نخواند و نمایش ندهد.",
        "",
        "اسکریپت باید این موارد را بررسی کند:",
        "1. ساختار پوشه‌ها و فهرست فایل‌های پروژه، همراه با اندازه و تاریخ تغییر.",
        "2. اسناد Docs و Memory، شامل معماری، نقشه‌ها، اساس‌نامه‌ها، اصول طراحی، تصمیم‌ها، گزارش توسعه و تداوم پروژه.",
        "3. فایل‌های اصلی Start-ChatShell.ps1، extension\\background.js، extension\\content.js و extension\\manifest.json.",
        "4. ماژول‌ها و اسکریپت‌های مرتبط با اجرای پروژه.",
        "5. مسیرهای API، روش‌های HTTP، ارتباط میان سه فایل اصلی و عملکرد دکمه‌ها.",
        "6. مسیرهای حافظه اصلی، حافظه موقت، آرشیو، گزارش‌ها و پشتیبان‌ها.",
        "7. محل توابع مهم و ارتباط آن‌ها با یکدیگر، به‌خصوص ذخیره و بازیابی حافظه و آرشیو.",
        "8. محل فراخوانی توابع ذخیره آرشیو و اینکه آیا ذخیره خودکار واقعاً فعال است یا خیر.",
        "",
        "برای اسناد مهم، محتوای واقعی را بخوان؛ فقط نام فایل کافی نیست.",
        "فایل‌های حجیم را بی‌دلیل کامل چاپ نکن؛ بخش‌های مرتبط، نام توابع و شماره خطوط را گزارش کن.",
        "محتوای مدل‌ها، فایل‌های اجرایی، کش، لاگ‌های حجیم و نسخه‌های پشتیبان را چاپ نکن.",
        "اگر سند یا فایل قابل خواندن نبود، آن را صریحاً نامشخص اعلام کن.",
        "اسکریپت باید خطاهای خواندن را ثبت کند و در صورت نبود یک فایل متوقف نشود.",
        "گزارش خروجی باید محدود، دسته‌بندی‌شده و مناسب ارسال در چت باشد.",
        "",
        "مرحله سوم: پس از دریافت خروجی اسکریپت",
        "پس از اینکه خروجی اسکریپت را برایت فرستادم، اطلاعات گفتگو و شواهد فایل‌های محلی را با هم ترکیب کن.",
        "اطلاعات تکراری را حذف کن، اما جزئیات مهم فنی را از دست نده.",
        "",
        "گزارش نهایی باید شامل این بخش‌ها باشد:",
        "- هدف، معماری و وضعیت نسخه فعلی پروژه",
        "- نقشه‌ها، اساس‌نامه‌ها و اصول تثبیت‌شده",
        "- ساختار فایل‌ها و نقش فایل‌های اصلی",
        "- APIها، مسیرها و ارتباط میان اجزا",
        "- فهرست تمام دکمه‌ها، عملکرد و وضعیت آزمایش هرکدام",
        "- وضعیت حافظه، آرشیو، پشتیبان‌گیری و بازیابی",
        "- تغییرات انجام‌شده و شواهد آن‌ها",
        "- مشکلات حل‌شده و حل‌نشده",
        "- تصمیم‌های قبلی و کارهایی که نباید تکرار شوند",
        "- کارهای باقی‌مانده به ترتیب اولویت",
        "- قدم بعدی دقیق برای ادامه توسعه",
        "- فایل‌هایی که پیش از هر تغییر باید دوباره بررسی شوند",
        "",
        "اعتبار اطلاعات را مشخص کن:",
        "تأییدشده با شواهد، گزارش‌شده توسط کاربر، استنباطی، یا نامشخص.",
        "اطلاعات محرمانه، رمزها و توکن‌ها را هرگز وارد گزارش نکن.",
        "اطلاعات شخصی و گفتگوهای نامرتبط را وارد گزارش نکن.",
        "",
        "فعلاً فقط اسکریپت مرحله دوم را تولید کن.",
        "اسکریپت باید کامل، یکپارچه و آماده اجرا در PowerShell 5.1 باشد.",
        "اسکریپت را داخل یک بلوک کد واحد قرار بده.",
        "هیچ تغییری در فایل‌های پروژه انجام نده.",
        "منتظر بمان تا خروجی اجرای اسکریپت را برایت ارسال کنم.",
        "",
        "پس از دریافت خروجی، گزارش نهایی را دقیقاً بین این نشانگرها قرار بده:",
        "⟦CHAT_SHELL_MEMORY_START⟧",
        "[گزارش جامع و به‌روز پروژه]",
        "⟦CHAT_SHELL_MEMORY_END⟧",
        "خارج از نشانگرهای گزارش نهایی، متن اضافی قرار نده."
    ].join("\n");

    insertIntoComposer(request);

    cs10SetMemoryStatus(
        "دستور جامع استخراج پروژه در کادر پیام قرار گرفت؛ هنوز ارسال نشده است."
    );
}
    async function cs10AddCurrentConversation() {
        try {
            cs10SetMemoryStatus("در حال جست‌وجوی آخرین بسته معتبر...");
            const packageText = cs10LatestMemoryPackage();
            const match = packageText.match(
                /⟦CHAT_SHELL_MEMORY_START⟧([\s\S]*?)⟦CHAT_SHELL_MEMORY_END⟧/
            );
            const inner = match ? match[1].trim() : "";

            if (!inner) throw new Error("محتوای بسته حافظه خالی است.");
            if (inner.length > 30000) {
                throw new Error("بسته بیش از 30000 کاراکتر است؛ ابتدا آن را کوتاه‌تر کن.");
            }

            const accepted = window.confirm(
                "بسته خلاصه پروژه پیدا شد.\nحجم: " + inner.length +
                " کاراکتر\n\nفقط همین بسته ذخیره شود؟"
            );
            if (!accepted) {
                cs10SetMemoryStatus("ذخیره لغو شد؛ حافظه تغییری نکرد.");
                return;
            }

            cs10SetMemoryStatus("در حال ذخیره بسته خلاصه...");
            const result = await api(
                "/memory/knowledge/add",
                "POST",
                { content: packageText }
            );

            if (result.duplicate) {
                cs10SetMemoryStatus("این بسته قبلاً ذخیره شده است؛ مورد تکراری اضافه نشد.");
            } else {
                cs10SetMemoryStatus(
                    "بسته ذخیره شد؛ " + result.length +
                    " کاراکتر | مجموع بسته‌ها: " + result.total
                );
            }
        }
        catch (error) {
            cs10SetMemoryStatus("خطا: " + error.message);
        }
    }

    async function cs10ReadAndSendMemory() {
        try {
            const composer = getComposer();
            if (!composer) throw new Error(TXT.noComposer);
            if (getComposerText(composer)) {
                throw new Error("کادر پیام خالی نیست؛ متن فعلی حفظ شد.");
            }

            cs10SetMemoryStatus("در حال بازیابی خلاصه‌های ذخیره‌شده...");
            const result = await api("/memory/knowledge/read");
            const summaries = Array.isArray(result.summaries)
                ? result.summaries
                : [];

            if (!summaries.length) {
                throw new Error("هنوز بسته خلاصه‌ای ذخیره نشده است.");
            }

            const sections = [];
            let totalLength = 0;
            for (let i = summaries.length - 1; i >= 0; i--) {
                const item = summaries[i];
                const section = [
                    "===== بسته پروژه " + (item.savedAt || "") + " =====",
                    String(item.content || "").trim()
                ].join("\n");
                if (!section.trim()) continue;
                if (totalLength + section.length > 32000) break;
                sections.unshift(section);
                totalLength += section.length;
            }

            const memoryText = [
                "[CHAT SHELL - SAVED PROJECT SUMMARIES]",
                "این متن شامل خلاصه‌های ذخیره‌شده پروژه است؛ آن را به‌عنوان زمینه پروژه در نظر بگیر.",
                "",
                sections.join("\n\n"),
                "",
                "[END CHAT SHELL PROJECT SUMMARIES]",
                "این متن فقط در کادر پیام قرار گرفته است؛ بدون اجازه کاربر آن را ارسال نکن."
            ].join("\n");

            const latestComposer = getComposer();
            if (!latestComposer || getComposerText(latestComposer)) {
                throw new Error("کادر پیام در این فاصله تغییر کرده؛ برای حفظ متن، حافظه درج نشد.");
            }

            insertIntoComposer(memoryText);
            cs10SetMemoryStatus(
                "خلاصه‌ها در کادر پیام درج شدند؛ برای ارسال، خودت دکمه ارسال را بزن."
            );
        }
        catch (error) {
            cs10SetMemoryStatus("خطا: " + error.message);
        }
    }

    async function cs10CreateMemoryBackup() {
        try {
            cs10SetMemoryStatus("در حال ساخت پشتیبان...");
            const result = await api("/memory/knowledge/backup", "POST", {});
            cs10SetMemoryStatus(
                "پشتیبان ساخته شد: " + result.backupId +
                " | حجم: " + result.bytes + " بایت"
            );
        } catch (error) {
            cs10SetMemoryStatus("خطا در پشتیبان‌گیری: " + error.message);
        }
    }

    async function cs10RestoreMemoryBackup() {
        try {
            cs10SetMemoryStatus("در حال دریافت فهرست پشتیبان‌ها...");
            const result = await api("/memory/knowledge/backups");
            const items = Array.isArray(result.items) ? result.items : [];

            if (!items.length) {
                throw new Error("هیچ پشتیبانی برای بازیابی پیدا نشد.");
            }

            const choices = items.map((item, index) =>
                (index + 1) + ") " + item.id + " (" + item.createdAt + ")"
            ).join("\n");

            const answer = window.prompt(
                "شماره پشتیبانی را برای بازیابی وارد کن:\n\n" + choices,
                "1"
            );
            if (answer === null) {
                cs10SetMemoryStatus("بازیابی لغو شد.");
                return;
            }

            const index = Number.parseInt(answer, 10) - 1;
            if (!Number.isInteger(index) || index < 0 || index >= items.length) {
                throw new Error("شماره انتخاب‌شده معتبر نیست.");
            }

            const selected = items[index];
            const accepted = window.confirm(
                "حافظه فعلی با این نسخه جایگزین می‌شود:\n" +
                selected.id +
                "\n\nقبل از جایگزینی، از حافظه فعلی نیز یک نسخه ایمنی ساخته می‌شود. ادامه می‌دهی؟"
            );
            if (!accepted) {
                cs10SetMemoryStatus("بازیابی لغو شد؛ حافظه تغییر نکرد.");
                return;
            }

            const restored = await api(
                "/memory/knowledge/restore",
                "POST",
                { backupId: selected.id }
            );
            cs10SetMemoryStatus("بازیابی انجام شد: " + restored.backupId);
        } catch (error) {
            cs10SetMemoryStatus("خطا در بازیابی: " + error.message);
        }
    }

    async function cs10ClearProjectMemory() {
        const accepted = window.confirm(
            "فقط بسته‌های خلاصه پروژه پاک می‌شوند.\nفایل‌های پشتیبان و لاگ‌های فنی دست‌نخورده می‌مانند.\n\nآیا مطمئنی؟"
        );
        if (!accepted) {
            cs10SetMemoryStatus("پاک‌سازی لغو شد.");
            return;
        }

        const finalWord = window.prompt(
            "برای تأیید نهایی، عبارت CLEAR را وارد کن:"
        );
        if (finalWord !== "CLEAR") {
            cs10SetMemoryStatus("تأیید نهایی انجام نشد؛ حافظه پاک نشد.");
            return;
        }

        try {
            cs10SetMemoryStatus("در حال پاک‌کردن بسته‌های حافظه...");
            await api(
                "/memory/knowledge/clear",
                "POST",
                { confirm: "CLEAR_PROJECT_MEMORY" }
            );
            cs10SetMemoryStatus("بسته‌های حافظه پاک شدند؛ پشتیبان‌ها و لاگ‌ها حفظ شدند.");
        } catch (error) {
            cs10SetMemoryStatus("خطا در پاک‌سازی: " + error.message);
        }
    }

    async function cs10LoadReport() {
        const status = document.getElementById("cs10-memory-status");
        const list = document.getElementById("cs10-memory-list");
        if (!status || !list) return;

        status.textContent = "\u06af\u0641\u062a\u06af\u0648\u0647\u0627\u06cc \u0630\u062e\u06cc\u0631\u0647\u200c\u0634\u062f\u0647";
        list.replaceChildren();

        try {
            const report = await api("/memory/report");

            if (!report || !report.ok) {
                throw new Error(report?.error || "Report unavailable");
            }

            const m = report.master || {};
            const e = report.events || {};

            const lines = [
                "گزارش وضعیت حافظه ChatShell",
                "زمان گزارش: " + (report.generatedAt || "-"),
                "",
                "===== تاریخچه فرمان‌ها =====",
                "فایل موجود: " + (m.exists ? "بله" : "خیر"),
                "کل خطوط: " + (m.total ?? 0),
                "رکورد معتبر: " + (m.valid ?? 0),
                "رکورد خراب: " + (m.invalid ?? 0),
                "خط خالی: " + (m.blank ?? 0),
                "حجم فایل: " + (m.bytes ?? 0) + " bytes",
                "وضعیت فرمان‌ها:"
            ];

            Object.entries(m.groups || {}).forEach(([key,value]) => {
                lines.push("  " + key + ": " + value);
            });

            lines.push(
                "",
                "===== رویدادهای سیستم =====",
                "فایل موجود: " + (e.exists ? "بله" : "خیر"),
                "کل خطوط: " + (e.total ?? 0),
                "رویداد معتبر: " + (e.valid ?? 0),
                "رویداد خراب: " + (e.invalid ?? 0),
                "خط خالی: " + (e.blank ?? 0),
                "حجم فایل: " + (e.bytes ?? 0) + " bytes",
                "تعداد نشست‌ها: " + (report.sessionCount ?? 0),
                "انواع رویداد:"
            );

            Object.entries(e.groups || {}).forEach(([key,value]) => {
                lines.push("  " + key + ": " + value);
            });

            lines.push("", "===== آخرین فرمان‌ها =====");

            (m.recent || []).slice().reverse().forEach(item => {
                lines.push(
                    (item.time || "-") +
                    " | " + (item.state || "-") +
                    " | " + (item.commandSummary || "فرمان ثبت‌شده")
                );
            });

            lines.push("", "===== آخرین رویدادها =====");

            (e.recent || []).slice().reverse().forEach(item => {
                lines.push(
                    (item.timestamp || "-") +
                    " | " + (item.type || "-") +
                    " | " + (item.text || "")
                );
            });

            const output = document.createElement("pre");
            output.textContent = lines.join("\n");
            output.style.cssText =
                "white-space:pre-wrap;overflow-wrap:anywhere;" +
                "font:12px/1.8 Tahoma,Arial,sans-serif;" +
                "direction:rtl;text-align:right;margin:8px 0;";

            list.replaceChildren(output);
            status.textContent = "\u06af\u0641\u062a\u06af\u0648\u0647\u0627\u06cc \u0630\u062e\u06cc\u0631\u0647\u200c\u0634\u062f\u0647";
        }
        catch (error) {
            status.textContent = "\u062e\u0637\u0627 \u062f\u0631 \u06af\u0632\u0627\u0631\u0634: " + error.message;
        }
    }
    async function cs10LoadArchive() {
        const status = document.getElementById("cs10-memory-status");
        const list = document.getElementById("cs10-memory-list");
        if (!status || !list) return;

        status.textContent = "\u06af\u0641\u062a\u06af\u0648\u0647\u0627\u06cc \u0630\u062e\u06cc\u0631\u0647\u200c\u0634\u062f\u0647";
        list.replaceChildren();

        try {
            const result = await api("/archive/list");
            const items = Array.isArray(result.items) ? result.items : [];

            if (!items.length) {
                status.textContent = "\u06af\u0641\u062a\u06af\u0648\u0647\u0627\u06cc \u0630\u062e\u06cc\u0631\u0647\u200c\u0634\u062f\u0647";
                return;
            }

            status.textContent = items.length + " Ú¯ÙØªÚ¯Ùˆ Ø¯Ø± Ø¢Ø±Ø´ÛŒÙˆ";

            items.forEach(item => {
                const row = document.createElement("label");
                row.className = "cs10-item";

                const checkbox = document.createElement("input");
                checkbox.type = "checkbox";
                checkbox.checked = CS10.selected.has(item.id);
                checkbox.addEventListener("change", () => {
                    if (checkbox.checked) CS10.selected.add(item.id);
                    else CS10.selected.delete(item.id);
                });

                const text = document.createElement("span");
                text.textContent = item.title || item.id;

                const meta = document.createElement("div");
                meta.className = "cs10-muted";
                meta.textContent = (item.messageCount || 0) + " Ù¾ÛŒØ§Ù… Â· " +
                    (item.updatedAt || "");

                const wrap = document.createElement("div");
                wrap.append(text, meta);
                row.append(checkbox, wrap);
                list.appendChild(row);
            });
        } catch (error) {
            status.textContent = "Ø®Ø·Ø§ Ø¯Ø± Ø®ÙˆØ§Ù†Ø¯Ù† Ø¢Ø±Ø´ÛŒÙˆ: " + error.message;
        }
    }

    async function cs10InsertSelected() {
        const status = document.getElementById("cs10-memory-status");
        if (!CS10.selected.size) {
            status.textContent = "\u06af\u0641\u062a\u06af\u0648\u0647\u0627\u06cc \u0630\u062e\u06cc\u0631\u0647\u200c\u0634\u062f\u0647";
            return;
        }

        status.textContent = "\u06af\u0641\u062a\u06af\u0648\u0647\u0627\u06cc \u0630\u062e\u06cc\u0631\u0647\u200c\u0634\u062f\u0647";
        const excerpts = [];

        try {
            for (const id of CS10.selected) {
                const result = await api("/archive/get?id=" + encodeURIComponent(id));
                const item = result.item;
                if (!item) continue;

                const messages = Array.isArray(item.messages) ? item.messages : [];
                const relevant = messages.slice(-24);

                excerpts.push(
                    "===== Ú¯ÙØªÚ¯ÙˆÛŒ Ù‚Ø¨Ù„ÛŒ: " + (item.title || id) + " =====\n" +
                    relevant.map(m => (m.role === "user" ? "Ú©Ø§Ø±Ø¨Ø±: " : "Ø¯Ø³ØªÛŒØ§Ø±: ") + m.text).join("\n\n")
                );
            }

            if (!excerpts.length) throw new Error("Ù…ØªÙ†ÛŒ Ø¨Ø±Ø§ÛŒ Ø¯Ø±Ø¬ Ù¾ÛŒØ¯Ø§ Ù†Ø´Ø¯.");

            const payload =
                "[CHAT SHELL - SELECTED CONVERSATION CONTEXT]\n" +
                "Ø§ÛŒÙ† Ù…ØªÙ† Ø§Ø² Ø¢Ø±Ø´ÛŒÙˆ Ù…Ø­Ù„ÛŒ Ùˆ Ú¯ÙØªÚ¯ÙˆÙ‡Ø§ÛŒ Ø§Ù†ØªØ®Ø§Ø¨â€ŒØ´Ø¯Ù‡ Ø¨Ø§Ø²ÛŒØ§Ø¨ÛŒ Ø´Ø¯Ù‡ Ø§Ø³Øª. " +
                "Ø¢Ù† Ø±Ø§ Ø¨Ù‡â€ŒØ¹Ù†ÙˆØ§Ù† Ø²Ù…ÛŒÙ†Ù‡ Ø¯Ø± Ù†Ø¸Ø± Ø¨Ú¯ÛŒØ±Ø› Ù‡ÛŒÚ† Ù¾ÛŒØ§Ù…ÛŒ Ø®ÙˆØ¯Ú©Ø§Ø± Ø§Ø±Ø³Ø§Ù„ Ù†Ø´ÙˆØ¯.\n\n" +
                excerpts.join("\n\n");

            insertIntoComposer(payload);
            status.textContent = "\u06af\u0641\u062a\u06af\u0648\u0647\u0627\u06cc \u0630\u062e\u06cc\u0631\u0647\u200c\u0634\u062f\u0647";
            WriteMemoryEventSafe("progress", "Conversation context inserted", "Selected count: " + CS10.selected.size);
        } catch (error) {
            status.textContent = "Ø®Ø·Ø§: " + error.message;
        }
    }

    function WriteMemoryEventSafe(type, text, details) {
        api("/memory/event", "POST", { type, text, details }).catch(() => {});
    }

    function cs10Start() {
        // Restore the ChatShell memory launcher and panel.
        if (document.body && !document.getElementById("cs10-memory-launcher")) {
            cs10CreatePanel();
        }

        // Automatic full-conversation archiving is intentionally disabled.
        if (CS10.timer) clearInterval(CS10.timer);
        CS10.timer = null;
    }

    // Observe route changes and recover UI after SPA navigation.
    const cs10OriginalPush = history.pushState;
    history.pushState = function () {
        const result = cs10OriginalPush.apply(this, arguments);
        setTimeout(cs10Start, 700);
        return result;
    };

    window.addEventListener("popstate", () => setTimeout(cs10Start, 700));

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", cs10Start, { once: true });
    } else {
        cs10Start();
    }

    // ---------- END CHAT_SHELL_MEMORY_UI_10 ----------

})();


/* CHAT_SHELL_SIDEBAR_LAYOUT_FIX_20261213 */
(function () {
    const styleId = "cs078-sidebar-layout-fix";

    if (document.getElementById(styleId)) return;

    const style = document.createElement("style");
    style.id = styleId;

    style.textContent = `
        .cs078-code-unit {
            display: grid !important;
            grid-template-columns: 136px minmax(0, 1fr) !important;
            direction: ltr !important;
            align-items: start !important;
            gap: 10px !important;
            width: 100% !important;
            max-width: 100% !important;
            min-width: 0 !important;
            box-sizing: border-box !important;
            clear: both !important;
            float: none !important;
        }

        .cs078-sticky-controls {
            grid-column: 1 !important;
            grid-row: 1 !important;
            position: sticky !important;
            top: 12px !important;
            align-self: start !important;
            display: flex !important;
            flex-direction: column !important;
            width: 100% !important;
            min-width: 0 !important;
            max-width: 100% !important;
            height: auto !important;
            max-height: none !important;
            overflow: visible !important;
            box-sizing: border-box !important;
            z-index: 20 !important;
            background: var(--main-surface-primary, #fff) !important;
            gap: 8px !important;
        }

        .cs078-toolbar {
            display: flex !important;
            flex-direction: column !important;
            flex-wrap: nowrap !important;
            align-items: stretch !important;
            width: 100% !important;
            min-width: 0 !important;
            gap: 7px !important;
            position: static !important;
            box-sizing: border-box !important;
        }

        .cs078-toolbar button {
            width: 100% !important;
            max-width: 100% !important;
            min-width: 0 !important;
            white-space: normal !important;
            box-sizing: border-box !important;
        }

        .cs078-panel {
            display: flex !important;
            flex-direction: column-reverse !important;
            width: 100% !important;
            min-width: 0 !important;
            max-width: 100% !important;
            box-sizing: border-box !important;
            position: static !important;
            overflow: visible !important;
        }

        .cs078-code-unit > pre {
            grid-column: 2 !important;
            grid-row: 1 !important;
            width: 100% !important;
            max-width: 100% !important;
            min-width: 0 !important;
            margin: 0 !important;
            box-sizing: border-box !important;
            overflow-x: auto !important;
            overflow-y: visible !important;
            max-height: none !important;
            white-space: pre !important;
        }

        .cs078-code-unit > pre code {
            max-width: none !important;
        }

        .cs078-output {
            max-height: 220px !important;
            overflow: auto !important;
        }

        @media (max-width: 600px) {
            .cs078-code-unit {
                grid-template-columns: 104px minmax(0, 1fr) !important;
                gap: 7px !important;
            }
        }
    `;

    (document.head || document.documentElement).appendChild(style);
})();

/* CHAT_SHELL_CODE_SCROLL_WRAPPER_FIX_20261213 */
(function () {
    const styleId = "cs078-code-scroll-wrapper-fix";

    if (document.getElementById(styleId)) return;

    const style = document.createElement("style");
    style.id = styleId;

    style.textContent = `
        .cs078-code-unit {
            display: grid !important;
            grid-template-columns: 136px minmax(0, 1fr) !important;
            align-items: start !important;
            direction: ltr !important;
            width: 100% !important;
            min-width: 0 !important;
            box-sizing: border-box !important;
        }

        .cs078-sticky-controls {
            grid-column: 1 !important;
            grid-row: 1 !important;
            align-self: start !important;
        }

        .cs078-code-scroll {
            grid-column: 2 !important;
            grid-row: 1 !important;
            display: block !important;
            width: 100% !important;
            min-width: 0 !important;
            max-width: 100% !important;
            height: auto !important;
            max-height: 320px !important;
            overflow: auto !important;
            overscroll-behavior: contain !important;
            box-sizing: border-box !important;
            border-radius: 8px !important;
        }

        .cs078-code-scroll > pre {
            display: block !important;
            width: max-content !important;
            min-width: 100% !important;
            max-width: none !important;
            max-height: none !important;
            height: auto !important;
            margin: 0 !important;
            overflow: visible !important;
            white-space: pre !important;
            box-sizing: border-box !important;
        }

        .cs078-code-scroll > pre > code {
            white-space: pre !important;
            max-width: none !important;
        }

        @media (max-width: 600px) {
            .cs078-code-unit {
                grid-template-columns: 104px minmax(0, 1fr) !important;
                gap: 7px !important;
            }
        }
    `;

    (document.head || document.documentElement).appendChild(style);
})();
