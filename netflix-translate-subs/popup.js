const DEFAULTS = { enabled: true, targets: ["zh-CN", "ko", "en"], fontSize: 28, bottom: 4, hideOriginal: false };
const $ = (id) => document.getElementById(id);

chrome.storage.sync.get(DEFAULTS, (s) => {
  $("enabled").checked = s.enabled;
  document.querySelectorAll(".lang").forEach((c) => (c.checked = s.targets.includes(c.value)));
  $("fontSize").value = s.fontSize;
  $("bottom").value = s.bottom;
  $("hideOriginal").checked = s.hideOriginal;
  $("fontSizeVal").textContent = s.fontSize;
  $("bottomVal").textContent = s.bottom;
});

$("enabled").onchange = (e) => chrome.storage.sync.set({ enabled: e.target.checked });
$("hideOriginal").onchange = (e) => chrome.storage.sync.set({ hideOriginal: e.target.checked });
document.querySelectorAll(".lang").forEach((c) => {
  c.onchange = () => {
    const targets = [...document.querySelectorAll(".lang:checked")].map((x) => x.value);
    chrome.storage.sync.set({ targets });
  };
});
$("fontSize").oninput = (e) => {
  $("fontSizeVal").textContent = e.target.value;
  chrome.storage.sync.set({ fontSize: Number(e.target.value) });
};
$("bottom").oninput = (e) => {
  $("bottomVal").textContent = e.target.value;
  chrome.storage.sync.set({ bottom: Number(e.target.value) });
};
