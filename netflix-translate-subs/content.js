// 内容脚本：监听奈飞播放器里的字幕，翻译后显示在画面底部
(() => {
  const DEFAULTS = {
    enabled: true,
    targets: ["zh-CN", "ko", "en"], // 同时显示多种语言，一种一行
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

  function setOverlayLines(lines) {
    const el = ensureOverlay();
    if (!el) return;
    el.textContent = "";
    lines.forEach(({ lang, text }) => {
      const div = document.createElement("div");
      div.className = "nf-line nf-lang-" + lang;
      div.textContent = text;
      el.appendChild(div);
    });
    el.style.visibility = lines.length ? "visible" : "hidden";
  }

  function translateOne(text, target) {
    return new Promise((resolve) => {
      try {
        chrome.runtime.sendMessage({ type: "translate", text, target }, (res) => {
          if (chrome.runtime.lastError || !res || !res.ok) return resolve(null);
          resolve(res.translated);
        });
      } catch (e) {
        resolve(null); // 扩展被重新加载后旧脚本会失效，刷新页面即可恢复
      }
    });
  }

  async function onChange() {
    if (!settings.enabled) return;
    const text = readSubtitle();
    if (text === lastText) return;
    lastText = text;

    if (!text) {
      setOverlayLines([]);
      return;
    }
    const id = ++requestId;
    const targets = settings.targets || [];
    const results = await Promise.all(targets.map((t) => translateOne(text, t)));
    if (id !== requestId) return; // 字幕已经换了，丢掉旧结果
    const norm = (x) => x.replace(/\s+/g, " ").trim().toLowerCase();
    const lines = [];
    results.forEach((r, i) => {
      // 跟原字幕一样的就不重复显示（比如原字幕本来就是英语）
      if (r && norm(r) !== norm(text)) lines.push({ lang: targets[i], text: r });
    });
    setOverlayLines(lines);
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
