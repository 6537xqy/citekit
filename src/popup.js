/*!
 * CiteKit · 引文小助手 — popup.js
 */
'use strict';

const $ = (sel) => document.querySelector(sel);

const CORE_FILES = ['src/core/cite.js', 'src/content.js'];

let meta = null;
let current = 'gb';

function show(id) {
  ['loading', 'error', 'content'].forEach((k) => {
    const el = document.getElementById(k);
    if (el) el.hidden = k !== id;
  });
}

function fail(text) {
  $('#error-text').textContent = text || '这个页面暂时读不了呢';
  show('error');
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (e) {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
    ta.remove();
    return ok;
  }
}

function flash(btn, text) {
  const original = btn.textContent;
  btn.textContent = text;
  setTimeout(() => { btn.textContent = original; }, 1400);
}

function renderMeta() {
  $('#meta-title').textContent = meta.title || '（没有识别到标题）';

  const bits = [];
  if (meta.authors.length) bits.push(meta.authors.join('、'));
  if (meta.siteName) bits.push(meta.siteName);
  if (meta.date) bits.push(meta.date.y + '-' + String(meta.date.m || 0).padStart(2, '0') + (meta.date.d ? '-' + String(meta.date.d).padStart(2, '0') : ''));
  if (!bits.length) bits.push(meta.host || '');
  $('#meta-sub').textContent = bits.join(' · ');

  $('#footnote').textContent =
    '引用日期按今天（' + meta.accessed.y + '-' + String(meta.accessed.m).padStart(2, '0') + '-' + String(meta.accessed.d).padStart(2, '0') + '）算；标题、作者、日期都来自网页自带的 meta 信息，如果页面没写，可以手动改一下再复制哦。';
}

function renderTabs() {
  const box = $('#tabs');
  box.innerHTML = '';
  window.CiteKit.cite.FORMATS.forEach((f) => {
    const b = document.createElement('button');
    b.className = 'tab';
    b.type = 'button';
    b.textContent = f.label;
    b.title = f.hint;
    b.setAttribute('role', 'tab');
    b.setAttribute('aria-selected', String(f.id === current));
    b.addEventListener('click', () => {
      current = f.id;
      renderTabs();
      renderPreview();
    });
    box.appendChild(b);
  });
}

function renderPreview() {
  const text = window.CiteKit.cite.format(meta, current);
  $('#preview').textContent = text;
}

async function boot() {
  let tab;
  try {
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    tab = tabs[0];
  } catch (e) {
    return fail();
  }
  if (!tab || !tab.id) return fail();
  if (/^(chrome|edge|about|chrome-extension|devtools):/i.test(tab.url || '')) {
    return fail('这个页面不允许扩展读取呢');
  }

  try {
    await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: CORE_FILES });
    const res = await chrome.tabs.sendMessage(tab.id, { type: 'citekit:extract' });
    if (!res || !res.ok) return fail(res && res.error);
    meta = res.meta;
    if (!meta.title && !meta.url) return fail('没有从这个页面里读到书目信息');
    renderMeta();
    renderTabs();
    renderPreview();
    show('content');
  } catch (e) {
    fail(String((e && e.message) || e));
  }
}

$('#copy').addEventListener('click', async () => {
  const btn = $('#copy');
  const ok = await copyText(window.CiteKit.cite.format(meta, current));
  flash(btn, ok ? '已复制 ✓' : '复制失败，再试一次');
});

$('#copy-md').addEventListener('click', async () => {
  const btn = $('#copy-md');
  const ok = await copyText(window.CiteKit.cite.markdownLink(meta));
  flash(btn, ok ? '已复制 ✓' : '失败');
});

boot();
