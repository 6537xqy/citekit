/*!
 * CiteKit · 引文小助手 — content.js
 * 只做一件事：把当前页面的书目信息交给 popup。
 */
(function () {
  'use strict';
  if (window.__citekitReady) return;
  window.__citekitReady = true;

  chrome.runtime.onMessage.addListener(function (msg, sender, sendResponse) {
    if (!msg || msg.type !== 'citekit:extract') return;
    try {
      var meta = window.CiteKit.cite.extract(document, location.href, new Date());
      sendResponse({ ok: true, meta: meta });
    } catch (e) {
      sendResponse({ ok: false, error: String((e && e.message) || e) });
    }
  });
})();
