// ChatShell Context Monitor — isolated, event-driven prototype.
// Does not call the ChatShell Bridge, patch fetch, poll, or modify global observers.
(() => {
  "use strict";

  if (!/^(chatgpt\.com|chat\.openai\.com)$/i.test(location.hostname)) return;
  if (window.__CHATSHELL_CONTEXT_MONITOR_V1__) return;
  window.__CHATSHELL_CONTEXT_MONITOR_V1__ = true;

  const CONFIG = Object.freeze({
    // Provisional ChatGPT Free web reference. This is NOT runtime telemetry.
    contextLimit: 27648,
    hiddenOverheadFloor: 1800,
    hiddenOverheadRate: 0.15,
    imagePenalty: 1800,
    filePenalty: 3000,
    fallbackTurnTokens: 1600,
    minimumThreeTurnReserve: 4500,
    amberMultiplier: 2.2,
    redSafetyMultiplier: 1.25,
    debounceMs: 1200
  });

  const MESSAGE_SELECTOR = '[data-message-author-role="user"], [data-message-author-role="assistant"], [data-message-author-role="tool"]';
  const records = new Map();
  const dirty = new Set();

  let mainElement = null;
  let observer = null;
  let updateTimer = null;
  let panelOpen = false;
  let latest = null;
  let ui = null;

  const RE_ARABIC_WORD = /[\p{Script=Arabic}\p{M}]+/gu;
  const RE_CYRILLIC_WORD = /[\p{Script=Cyrillic}\p{M}]+/gu;
  const RE_LATIN_WORD = /[\p{Script=Latin}\p{M}]+/gu;
  const RE_CJK = /\p{Unified_Ideograph}/gu;
  const RE_KANA = /[\p{Script=Hiragana}\p{Script=Katakana}]/gu;
  const RE_HANGUL = /\p{Script=Hangul}/gu;
  const RE_NUMBER = /\p{N}+/gu;
  const RE_PUNCT = /[\p{P}\p{S}]/gu;

  function countMatches(text, regex) {
    const matches = text.match(regex);
    return matches ? matches.length : 0;
  }

  // Coefficients are adapted from Headroom's published ChatGPT calibration.
  // They are estimates, not the model's internal tokenizer output.
  function estimateTokens(text) {
    if (!text) return 0;
    const value =
      countMatches(text, RE_ARABIC_WORD) * 1.84 +
      countMatches(text, RE_CYRILLIC_WORD) * 1.77 +
      countMatches(text, RE_LATIN_WORD) * 1.29 +
      countMatches(text, RE_CJK) * 0.82 +
      countMatches(text, RE_KANA) * 0.78 +
      countMatches(text, RE_HANGUL) * 0.65 +
      countMatches(text, RE_NUMBER) * 0.5 +
      countMatches(text, RE_PUNCT) * 0.15;
    return Math.max(0, Math.ceil(value));
  }

  function getContentRoot(message) {
    return message.querySelector('[data-message-content]') ||
      message.querySelector('.markdown') ||
      message.querySelector('.prose') ||
      message;
  }

  function extractMessageRecord(message) {
    const root = getContentRoot(message);
    // Re-read only a message marked dirty by a DOM mutation.
    const text = (root.innerText || root.textContent || '')
      .replace(/\u00a0/g, ' ')
      .replace(/\r/g, '')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
    
    const imageCount = Array.from(message.querySelectorAll('img')).filter(img => {
      const rect = img.getBoundingClientRect();
      return (img.naturalWidth > 80 || rect.width > 100) &&
             (img.naturalHeight > 80 || rect.height > 100);
    }).length;

    const fileCount = root.querySelectorAll(
      'a[href*="/files/"], [data-testid*="attachment"], [data-testid*="file"]'
    ).length;

    return {
      role: message.getAttribute('data-message-author-role') || 'assistant',
      tokens: estimateTokens(text),
      images: imageCount,
      files: fileCount
    };
  }

  function allMessageNodes() {
    const root = document.querySelector('main');
    if (!root) return [];
    return Array.from(root.querySelectorAll(MESSAGE_SELECTOR));
  }

  function fullScan() {
    records.clear();
    for (const message of allMessageNodes()) {
      records.set(message, extractMessageRecord(message));
    }
    dirty.clear();
    mainElement = document.querySelector('main');
    render();
  }

  function addMessageNodes(node, targetSet) {
    if (!node || node.nodeType !== Node.ELEMENT_NODE) return;
    if (node.matches && node.matches(MESSAGE_SELECTOR)) targetSet.add(node);
    if (node.querySelectorAll) {
      for (const message of node.querySelectorAll(MESSAGE_SELECTOR)) targetSet.add(message);
    }
  }

  function nearestMessage(node) {
    const element = node && node.nodeType === Node.ELEMENT_NODE
      ? node
      : node && node.parentElement;
    return element ? element.closest(MESSAGE_SELECTOR) : null;
  }

  function scheduleUpdate() {
    if (updateTimer) clearTimeout(updateTimer);
    updateTimer = setTimeout(() => {
      updateTimer = null;
      applyChanges();
    }, CONFIG.debounceMs);
  }

  function observePage() {
    if (observer) observer.disconnect();
    mainElement = document.querySelector('main');
    if (!mainElement) return;

    observer = new MutationObserver(mutations => {
      let relevant = false;

      for (const mutation of mutations) {
        const target = mutation.target && mutation.target.nodeType === Node.ELEMENT_NODE
          ? mutation.target
          : mutation.target && mutation.target.parentElement;

        if (target && target.closest && target.closest('#cs-context-monitor')) continue;

        const owner = nearestMessage(mutation.target);
        if (owner) {
          dirty.add(owner);
          relevant = true;
        }

        for (const added of mutation.addedNodes || []) {
          const found = new Set();
          addMessageNodes(added, found);
          for (const message of found) dirty.add(message);
          if (found.size) relevant = true;
        }

        for (const removed of mutation.removedNodes || []) {
          const found = new Set();
          addMessageNodes(removed, found);
          for (const message of found) {
            records.delete(message);
            dirty.delete(message);
          }
          if (found.size) relevant = true;
        }
      }

      if (relevant) scheduleUpdate();
    });

    observer.observe(mainElement, {
      childList: true,
      subtree: true,
      characterData: true
    });
  }

  let routeTimer = null;
  function refreshAfterNavigation() {
    if (routeTimer) clearTimeout(routeTimer);
    routeTimer = setTimeout(() => {
      routeTimer = null;
      const nextMain = document.querySelector('main');
      if (nextMain !== mainElement) {
        if (observer) observer.disconnect();
        fullScan();
        observePage();
      } else {
        // Same main element, but the active conversation may have changed.
        fullScan();
      }
    }, 900);
  }

  function applyChanges() {
    for (const [message] of records) {
      if (!message.isConnected) records.delete(message);
    }

    for (const message of dirty) {
      if (message.isConnected) records.set(message, extractMessageRecord(message));
    }
    dirty.clear();
    render();
  }

  function calculate() {
    let visibleTextTokens = 0;
    let images = 0;
    let files = 0;
    const turns = [];
    let currentTurn = null;

    for (const record of records.values()) {
      visibleTextTokens += record.tokens;
      images += record.images;
      files += record.files;

      if (record.role === 'user') {
        currentTurn = { tokens: record.tokens };
        turns.push(currentTurn);
      } else if (currentTurn && (record.role === 'assistant' || record.role === 'tool')) {
        currentTurn.tokens += record.tokens;
      }
    }

    const recentTurns = turns.slice(-3).filter(turn => turn.tokens > 0);
    const averageTurn = recentTurns.length
      ? recentTurns.reduce((sum, turn) => sum + turn.tokens, 0) / recentTurns.length
      : CONFIG.fallbackTurnTokens;

    const threeTurnReserve = Math.max(
      CONFIG.minimumThreeTurnReserve,
      Math.ceil(averageTurn * 3 * CONFIG.redSafetyMultiplier)
    );

    const hiddenOverhead = Math.ceil(
      visibleTextTokens * CONFIG.hiddenOverheadRate
    ) + CONFIG.hiddenOverheadFloor;

    const mediaOverhead = images * CONFIG.imagePenalty + files * CONFIG.filePenalty;
    const estimatedUsed = visibleTextTokens + hiddenOverhead + mediaOverhead;
    const remaining = Math.max(0, CONFIG.contextLimit - estimatedUsed);
    const remainingPct = Math.max(0, Math.min(100, (remaining / CONFIG.contextLimit) * 100));
    const amberThreshold = Math.max(threeTurnReserve * CONFIG.amberMultiplier, 9000);

    let risk = 'green';
    if (remaining <= threeTurnReserve) risk = 'red';
    else if (remaining <= amberThreshold) risk = 'amber';

    return {
      visibleTextTokens,
      hiddenOverhead,
      mediaOverhead,
      estimatedUsed,
      remaining,
      remainingPct,
      averageTurn: Math.round(averageTurn),
      threeTurnReserve,
      amberThreshold,
      images,
      files,
      turnCount: turns.length,
      risk
    };
  }

  function formatNumber(value) {
    return new Intl.NumberFormat('en-US').format(Math.round(value || 0));
  }

  function createUI() {
    if (ui || !document.body) return;

    ui = document.createElement('div');
    ui.id = 'cs-context-monitor';
    ui.innerHTML =
      '<button class="cs-cm-rail" type="button" aria-label="Context risk monitor" title="Context risk monitor">' +
        '<span class="cs-cm-gradient"></span>' +
        '<span class="cs-cm-marker"></span>' +
      '</button>' +
      '<div class="cs-cm-chip" aria-live="polite">در حال اندازه‌گیری…</div>' +
      '<section class="cs-cm-panel" hidden>' +
        '<div class="cs-cm-head"><strong>ظرفیت چت</strong><button class="cs-cm-close" type="button" aria-label="بستن">×</button></div>' +
        '<div class="cs-cm-status">در حال اندازه‌گیری مکالمه…</div>' +
        '<div class="cs-cm-meter"><span class="cs-cm-meter-fill"></span></div>' +
        '<div class="cs-cm-grid">' +
          '<div><small>مصرف تخمینی</small><b class="cs-cm-used">—</b></div>' +
          '<div><small>باقی‌مانده تخمینی</small><b class="cs-cm-remaining">—</b></div>' +
          '<div><small>میانگین نوبت اخیر</small><b class="cs-cm-average">—</b></div>' +
          '<div><small>حاشیه امن سه نوبت</small><b class="cs-cm-reserve">—</b></div><div><small>سقف فرضی Free</small><b class="cs-cm-limit">27,648</b></div>' +
        '</div>' +
        '<p class="cs-cm-note">تخمین محافظه‌کارانه از متن قابل مشاهده صفحه؛ شمارنده رسمی ChatGPT نیست. سقف 27,648 فعلاً فرضی است. تصاویر، فایل‌ها و دستورالعمل‌های پنهان با ضریب احتیاط تخمین زده می‌شوند.</p>' +
        '<p class="cs-cm-action" hidden>اکنون دستور «آپدیت بگیر» را در همین چت اجرا کن.</p>' +
      '</section>';

    document.body.appendChild(ui);

    const rail = ui.querySelector('.cs-cm-rail');
    rail.addEventListener('click', () => {
      panelOpen = !panelOpen;
      ui.querySelector('.cs-cm-panel').hidden = !panelOpen;
    });
    ui.querySelector('.cs-cm-close').addEventListener('click', () => {
      panelOpen = false;
      ui.querySelector('.cs-cm-panel').hidden = true;
    });
  }

  function render() {
    createUI();
    if (!ui) return;

    if (!records.size) {
      ui.classList.add('cs-cm-loading');
      ui.querySelector('.cs-cm-chip').textContent = 'در حال اندازه‌گیری…';
      return;
    }

    latest = calculate();
    ui.classList.remove('cs-cm-loading');
    ui.classList.toggle('cs-cm-red', latest.risk === 'red');
    ui.classList.toggle('cs-cm-amber', latest.risk === 'amber');

    const position = 100 - latest.remainingPct;
    ui.querySelector('.cs-cm-marker').style.top = position + '%';
    ui.querySelector('.cs-cm-chip').textContent =
      'باقی‌مانده ≈ ' + Math.round(latest.remainingPct) + '%';

    const status = latest.risk === 'red'
      ? 'هشدار قرمز: به ذخیره سه نوبت پایانی نزدیک شده‌ایم.'
      : latest.risk === 'amber'
        ? 'هشدار زرد: نسخه پشتیبان را آماده کن.'
        : 'وضعیت عادی؛ مانیتور فعال است.';

    ui.querySelector('.cs-cm-status').textContent = status;
    ui.querySelector('.cs-cm-used').textContent = formatNumber(latest.estimatedUsed);
    ui.querySelector('.cs-cm-remaining').textContent = formatNumber(latest.remaining);
    ui.querySelector('.cs-cm-average').textContent = formatNumber(latest.averageTurn);
    ui.querySelector('.cs-cm-reserve').textContent = formatNumber(latest.threeTurnReserve);
    ui.querySelector('.cs-cm-limit').textContent = formatNumber(CONFIG.contextLimit);
    ui.querySelector('.cs-cm-meter-fill').style.width = latest.remainingPct + '%';
    ui.querySelector('.cs-cm-action').hidden = latest.risk !== 'red';
  }

  function start() {
    createUI();
    fullScan();
    observePage();

    // Navigation hooks are event-driven; there is no timer/polling loop.
    document.addEventListener('click', event => {
      const target = event.target && event.target.closest
        ? event.target.closest('a[href*="/c/"], a[href="/"], button[data-testid*="new-chat"]')
        : null;
      if (target) refreshAfterNavigation();
    }, true);
    window.addEventListener('popstate', refreshAfterNavigation);
    window.addEventListener('hashchange', refreshAfterNavigation);
    window.addEventListener('pageshow', refreshAfterNavigation);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start, { once: true });
  } else {
    start();
  }
})();