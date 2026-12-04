// 后台：负责调用翻译接口（避开网页的跨域限制），并缓存结果
const cache = new Map();
const MAX_CACHE = 2000;

async function translate(text, target) {
  const key = target + "|" + text;
  if (cache.has(key)) return cache.get(key);

  const url =
    "https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&dt=t" +
    "&tl=" + encodeURIComponent(target) +
    "&q=" + encodeURIComponent(text);

  const res = await fetch(url);
  if (!res.ok) throw new Error("翻译请求失败：" + res.status);
  const data = await res.json();
  const result = (data[0] || []).map((part) => part[0]).join("");

  cache.set(key, result);
  if (cache.size > MAX_CACHE) cache.delete(cache.keys().next().value);
  return result;
}

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg && msg.type === "translate") {
    translate(msg.text, msg.target)
      .then((translated) => sendResponse({ ok: true, translated }))
      .catch((err) => sendResponse({ ok: false, error: String(err) }));
    return true; // 异步返回
  }
});
