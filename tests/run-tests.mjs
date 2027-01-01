import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { createRequire } from 'node:module';
import { JSDOM } from 'jsdom';

const require = createRequire(import.meta.url);
const here = path.dirname(fileURLToPath(import.meta.url));
const cite = require('../src/core/cite.js');

const NOW = new Date('2027-01-01T10:00:00+08:00');

function load(name, url) {
  const html = readFileSync(path.join(here, 'fixtures', name), 'utf8');
  const dom = new JSDOM(html, { url });
  return dom.window.document;
}

test('从 meta 标签里读出标题 / 作者 / 站点 / 日期', () => {
  const doc = load('article-meta.html', 'https://notes.example.com/p/clean-copy');
  const m = cite.extract(doc, 'https://notes.example.com/p/clean-copy', NOW);

  assert.equal(m.title, '把网页内容干净地粘进文档的三个习惯');
  assert.deepEqual(m.authors, ['林小满', '周予安']);
  assert.equal(m.siteName, '效率笔记');
  assert.deepEqual(m.date, { y: 2026, m: 12, d: 20 });
  assert.deepEqual(m.accessed, { y: 2027, m: 1, d: 1 });
});

test('canonical 链接会去掉 utm 追踪参数', () => {
  const doc = load('article-meta.html', 'https://notes.example.com/p/clean-copy');
  const m = cite.extract(doc, 'https://notes.example.com/p/clean-copy', NOW);
  assert.equal(m.url, 'https://notes.example.com/p/clean-copy?id=42');
});

test('没有 citation_* 时回退到 JSON-LD', () => {
  const doc = load('article-jsonld.html', 'https://slowweb.example.com/calm');
  const m = cite.extract(doc, 'https://slowweb.example.com/calm', NOW);

  assert.equal(m.title, 'Designing Calm Software');
  assert.deepEqual(m.authors, ['Ada Writer', 'Bo Reader']);
  assert.equal(m.siteName, 'Slow Web');
  assert.deepEqual(m.date, { y: 2026, m: 11, d: 3 });
});

test('什么都没有时回退到 <title>，并摘掉站点后缀', () => {
  const dom = new JSDOM(
    '<html><head><title>一篇没有 meta 的文章 - 小站</title><meta property="og:site_name" content="小站"></head><body><h1>一篇没有 meta 的文章</h1></body></html>',
    { url: 'https://x.example.com/a' }
  );
  const m = cite.extract(dom.window.document, 'https://x.example.com/a', NOW);
  assert.equal(m.title, '一篇没有 meta 的文章');
  assert.deepEqual(m.authors, []);
  assert.equal(m.date, null);
});

test('GB/T 7714 格式', () => {
  const doc = load('article-meta.html', 'https://notes.example.com/p/clean-copy');
  const m = cite.extract(doc, 'https://notes.example.com/p/clean-copy', NOW);
  const text = cite.gb(m);
  assert.equal(
    text,
    '林小满, 周予安. 把网页内容干净地粘进文档的三个习惯[EB/OL]. (2026-12-20)[2027-01-01]. https://notes.example.com/p/clean-copy?id=42.'
  );
});

test('APA 7 格式', () => {
  const doc = load('article-jsonld.html', 'https://slowweb.example.com/calm');
  const m = cite.extract(doc, 'https://slowweb.example.com/calm', NOW);
  assert.equal(
    cite.apa(m),
    'Writer, A., Reader, B. (2026, November 3). Designing Calm Software. Slow Web. https://slowweb.example.com/calm'
  );
});

test('MLA 9 格式', () => {
  const doc = load('article-jsonld.html', 'https://slowweb.example.com/calm');
  const m = cite.extract(doc, 'https://slowweb.example.com/calm', NOW);
  assert.equal(
    cite.mla(m),
    'Ada Writer, et al. "Designing Calm Software." Slow Web, 3 Nov. 2026, https://slowweb.example.com/calm.'
  );
});

test('BibTeX 格式与引用键', () => {
  const doc = load('article-jsonld.html', 'https://slowweb.example.com/calm');
  const m = cite.extract(doc, 'https://slowweb.example.com/calm', NOW);
  const bib = cite.bibtex(m);
  assert.match(bib, /^@misc\{writer2026designing,/);
  assert.match(bib, /title = \{Designing Calm Software\}/);
  assert.match(bib, /urldate = \{2027-01-01\}/);
});

test('作者超过 3 位时 GB/T 用「等」收尾', () => {
  const m = {
    title: 'T', authors: ['A', 'B', 'C', 'D'], siteName: '', date: null,
    accessed: { y: 2027, m: 1, d: 1 }, url: 'https://e.com'
  };
  assert.match(cite.gb(m), /^A, B, C, 等\. T\[EB\/OL\]\. \[2027-01-01\]\. https:\/\/e\.com\.$/);
});

test('日期解析的几种写法', () => {
  assert.deepEqual(cite.parseDate('2026-12-20T08:00:00+08:00'), { y: 2026, m: 12, d: 20 });
  assert.deepEqual(cite.parseDate('2026年12月20日'), { y: 2026, m: 12, d: 20 });
  assert.deepEqual(cite.parseDate('2026/12'), { y: 2026, m: 12, d: 0 });
  assert.deepEqual(cite.parseDate('2026'), { y: 2026, m: 0, d: 0 });
  assert.equal(cite.parseDate(''), null);
});

test('format() 能按 id 分发，未知 id 回退到 GB/T', () => {
  const doc = load('article-meta.html', 'https://notes.example.com/p/clean-copy');
  const m = cite.extract(doc, 'https://notes.example.com/p/clean-copy', NOW);
  assert.equal(cite.format(m, 'gb'), cite.gb(m));
  assert.equal(cite.format(m, 'nope'), cite.gb(m));
  assert.equal(cite.FORMATS.length, 4);
});
