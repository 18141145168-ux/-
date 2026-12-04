// 内容脚本：监听奈飞播放器里的字幕，翻译后显示在画面底部
(() => {
  const DEFAULTS = {
    enabled: true,
    target: "zh-CN",
    fontSize: 28,
    bottom: 4,          // 距离画面底部的百分比
    hideOriginal: false
  };
  let settings = { ...DEFAULTS };
  let lastText = "";
  let requestId = 0;
  let overlay = null;

  chrome.storage.sync.get(DEFAULTS, (s) => {
    settings = { ...DEFAULTS, ...s };
    applyStyle();
  });
  chrome.storage.onChanged.addListener((changes) => {
    for (const k in changes) settings[k] = changes[k].newValue;
    lastText = ""; // 语言等变了，强制重新翻译
    applyStyle();
  });

  function getPlayer() {
    return (
      document.querySelector(".watch-video--player-view") ||
      document.querySelector(".watch-video") ||
      document.querySelector(".NFPlayer")
    );
  }

  function ensureOverlay() {
    const player = getPlayer();
    if (!player) return null;
    if (!overlay) {
      overlay = document.createElement("div");
      overlay.id = "nf-translate-subs";
    }
    if (overlay.parentElement !== player) player.appendChild(overlay);
    applyStyle();
    return overlay;
  }

  function applyStyle() {
    if (overlay) {
      overlay.style.fontSize = settings.fontSize + "px";
      overlay.style.bottom = settings.bottom + "%";
      overlay.style.display = settings.enabled ? "" : "none";
    }
    document.documentElement.classList.toggle(
      "nf-translate-hide-original",
      !!(settings.enabled && settings.hideOriginal)
    );
  }

  function readSubtitle() {
    const box = document.querySelector(".player-timedtext");
    if (!box) return "";
    const lines = [];
    box.querySelectorAll(".player-timedtext-text-container").forEach((c) => {
      const t = c.innerText.trim();
      if (t) lines.push(t);
    });
    return lines.join("\n").trim();
  }

  function setOverlayText(text) {
    const el = ensureOverlay();
    if (!el) return;
    el.textContent = text;
    el.style.visibility = text ? "visible" : "hidden";
  }

  function onChange() {
    if (!settings.enabled) return;
    const text = readSubtitle();
    if (text === lastText) return;
    lastText = text;

    if (!text) {
      setOverlayText("");
      return;
    }
    const id = ++requestId;
    try {
      chrome.runtime.sendMessage(
        { type: "translate", text, target: settings.target },
        (res) => {
          if (chrome.runtime.lastError || id !== requestId) return;
          if (res && res.ok) setOverlayText(res.translated);
        }
      );
    } catch (e) {
      // 扩展被重新加载后旧脚本会失效，忽略即可（刷新页面即可恢复）
    }
  }

  // 奈飞是单页应用，直接观察整个页面的变化，再节流处理
  let scheduled = false;
  new MutationObserver(() => {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false;
      onChange();
    });
  }).observe(document.body, { childList: true, subtree: true, characterData: true });
})();
