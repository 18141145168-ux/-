const DEFAULTS = { enabled: true, target: "zh-CN", fontSize: 28, bottom: 4, hideOriginal: false };
const $ = (id) => document.getElementById(id);

chrome.storage.sync.get(DEFAULTS, (s) => {
  $("enabled").checked = s.enabled;
  $("target").value = s.target;
  $("fontSize").value = s.fontSize;
  $("bottom").value = s.bottom;
  $("hideOriginal").checked = s.hideOriginal;
  $("fontSizeVal").textContent = s.fontSize;
  $("bottomVal").textContent = s.bottom;
});

$("enabled").onchange = (e) => chrome.storage.sync.set({ enabled: e.target.checked });
$("hideOriginal").onchange = (e) => chrome.storage.sync.set({ hideOriginal: e.target.checked });
$("target").onchange = (e) => chrome.storage.sync.set({ target: e.target.value });
$("fontSize").oninput = (e) => {
  $("fontSizeVal").textContent = e.target.value;
  chrome.storage.sync.set({ fontSize: Number(e.target.value) });
};
$("bottom").oninput = (e) => {
  $("bottomVal").textContent = e.target.value;
  chrome.storage.sync.set({ bottom: Number(e.target.value) });
};
