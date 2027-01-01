/*!
 * CiteKit · 引文小助手 — cite.js
 * 从网页的 meta / JSON-LD / 标题里提取书目信息，并生成 GB/T 7714-2015、APA 7、MLA 9、BibTeX 四种引用格式。
 * 零依赖，可在浏览器和 Node 里直接跑。
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.CiteKit = root.CiteKit || {};
  root.CiteKit.cite = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var MONTHS_SHORT = ['Jan.', 'Feb.', 'Mar.', 'Apr.', 'May', 'June', 'July', 'Aug.', 'Sept.', 'Oct.', 'Nov.', 'Dec.'];

  var TRACKING = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'utm_id', 'fbclid', 'gclid', 'spm', 'from', 'share_source'];

  function clean(s) {
    return String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
  }

  function pad2(n) {
    return (n < 10 ? '0' : '') + n;
  }

  /* ---------------- 读取 meta ---------------- */

  function metaAll(doc, names) {
    var out = [];
    for (var i = 0; i < names.length; i++) {
      var list = doc.querySelectorAll('meta[name="' + names[i] + '"], meta[property="' + names[i] + '"]');
      for (var j = 0; j < list.length; j++) {
        var v = clean(list[j].getAttribute('content'));
        if (v && out.indexOf(v) === -1) out.push(v);
      }
    }
    return out;
  }

  function metaOne(doc, names) {
    var all = metaAll(doc, names);
    return all.length ? all[0] : '';
  }

  /* ---------------- JSON-LD ---------------- */

  function collectNodes(data, out, depth) {
    if (!data || depth > 6) return;
    if (Array.isArray(data)) {
      for (var i = 0; i < data.length; i++) collectNodes(data[i], out, depth + 1);
      return;
    }
    if (typeof data !== 'object') return;
    if (data['@graph']) collectNodes(data['@graph'], out, depth + 1);
    var t = data['@type'];
    var types = Array.isArray(t) ? t : (t ? [t] : []);
    var isArticle = types.some(function (x) {
      return /article|blogposting|newsarticle|report|scholarly/i.test(String(x));
    });
    if (isArticle) out.push(data);
    if (data.mainEntity) collectNodes(data.mainEntity, out, depth + 1);
  }

  function jsonLd(doc) {
    var nodes = doc.querySelectorAll('script[type="application/ld+json"]');
    var found = [];
    for (var i = 0; i < nodes.length; i++) {
      var raw = nodes[i].textContent || '';
      if (!raw.trim()) continue;
      try {
        collectNodes(JSON.parse(raw), found, 0);
      } catch (e) { /* 坏 JSON 就跳过 */ }
    }
    return found;
  }

  function namesOf(author) {
    if (!author) return [];
    if (typeof author === 'string') return [clean(author)];
    if (Array.isArray(author)) {
      var out = [];
      for (var i = 0; i < author.length; i++) out = out.concat(namesOf(author[i]));
      return out;
    }
    if (typeof author === 'object' && author.name) return [clean(author.name)];
    return [];
  }

  /* ---------------- 日期 ---------------- */

  function parseDate(input) {
    if (!input) return null;
    var s = String(input).trim();
    var m = s.match(/(\d{4})[-/年.](\d{1,2})[-/月.](\d{1,2})/);
    if (m) return { y: +m[1], m: +m[2], d: +m[3] };
    m = s.match(/(\d{4})[-/年.](\d{1,2})/);
    if (m) return { y: +m[1], m: +m[2], d: 0 };
    m = s.match(/(\d{4})/);
    if (m) return { y: +m[1], m: 0, d: 0 };
    return null;
  }

  function iso(d) {
    if (!d) return '';
    if (d.m && d.d) return d.y + '-' + pad2(d.m) + '-' + pad2(d.d);
    if (d.m) return d.y + '-' + pad2(d.m);
    return String(d.y);
  }

  /* ---------------- URL ---------------- */

  function normalizeUrl(raw) {
    if (!raw) return '';
    try {
      var u = new URL(raw);
      var params = u.searchParams;
      for (var i = 0; i < TRACKING.length; i++) params.delete(TRACKING[i]);
      var qs = params.toString();
      u.hash = '';
      return u.origin + u.pathname + (qs ? '?' + qs : '');
    } catch (e) {
      return String(raw).split('#')[0];
    }
  }

  /* ---------------- 提取 ---------------- */

  function extract(doc, url, now) {
    now = now || new Date();
    var ld = jsonLd(doc);
    var article = null;
    for (var i = 0; i < ld.length; i++) {
      if (/article|blogposting|newsarticle|report|scholarly/i.test(String(ld[i]['@type'] || ''))) {
        article = ld[i];
        break;
      }
    }
    if (!article && ld.length) article = ld[0];

    var siteName = metaOne(doc, ['og:site_name', 'application-name', 'twitter:site']);
    if (!siteName && article && article.publisher) {
      siteName = clean(typeof article.publisher === 'string' ? article.publisher : article.publisher.name);
    }

    var title = metaOne(doc, ['citation_title', 'og:title', 'twitter:title', 'DC.title']);
    if (!title && article) title = clean(article.headline || article.name);

    var docTitle = clean(doc.title || '');
    if (!title) {
      var h1 = doc.querySelector('h1');
      title = h1 ? clean(h1.textContent) : '';
    }
    if (!title) title = docTitle;
    if (title && docTitle && title === docTitle && siteName) {
      // “标题 - 站点名” 这种常见格式，把站点名摘掉
      var suffix = new RegExp('\\s*[-_|·—–]\\s*' + siteName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*$');
      title = title.replace(suffix, '');
    }

    var authors = metaAll(doc, ['citation_author', 'DC.creator']);
    if (!authors.length && article) authors = namesOf(article.author);
    if (!authors.length) {
      var a = metaOne(doc, ['author']);
      if (a && !/^https?:\/\//i.test(a) && !/@/.test(a)) authors = [a];
    }
    if (!authors.length) {
      var byline = doc.querySelector('[rel="author"], .author, .byline');
      if (byline) {
        var bt = clean(byline.textContent).replace(/^(作者|by|By)[:：\s]*/, '');
        if (bt && bt.length <= 40) authors = [bt];
      }
    }

    var dateRaw = metaOne(doc, ['citation_publication_date', 'citation_date', 'article:published_time', 'article:modified_time', 'og:published_time', 'date', 'pubdate']);
    if (!dateRaw && article) dateRaw = article.datePublished || article.dateModified || '';
    if (!dateRaw) {
      var time = doc.querySelector('time[datetime]');
      if (time) dateRaw = time.getAttribute('datetime');
    }
    var date = parseDate(dateRaw);

    var canonical = doc.querySelector('link[rel="canonical"]');
    var finalUrl = normalizeUrl((canonical && canonical.getAttribute('href')) || url || '');

    var accessed = { y: now.getFullYear(), m: now.getMonth() + 1, d: now.getDate() };

    return {
      title: title || '',
      authors: authors.slice(0, 20),
      siteName: siteName || '',
      date: date,
      accessed: accessed,
      url: finalUrl,
      doi: metaOne(doc, ['citation_doi', 'DC.identifier']),
      host: (function () { try { return new URL(finalUrl).hostname.replace(/^www\./, ''); } catch (e) { return ''; } })()
    };
  }

  /* ---------------- 格式化 ---------------- */

  function gb(m) {
    var authors = m.authors.slice(0, 3).join(', ') + (m.authors.length > 3 ? ', 等' : '');
    var head = authors ? authors + '. ' : '';
    var pub = m.date ? '(' + iso(m.date) + ')' : '';
    return head + m.title + '[EB/OL]. ' + pub + '[' + iso(m.accessed) + ']. ' + m.url + '.';
  }

  function apaName(n) {
    n = clean(n);
    if (!n) return '';
    if (/^[\u3400-\u9fff·]+$/.test(n)) return n;
    var parts = n.split(/\s+/);
    if (parts.length === 1) return n;
    var family = parts[parts.length - 1];
    var given = parts.slice(0, -1).map(function (p) { return p.charAt(0).toUpperCase() + '.'; }).join(' ');
    return family + ', ' + given;
  }

  function apa(m) {
    var names = m.authors.map(apaName).filter(Boolean).join(', ');
    var year;
    if (m.date && m.date.m && m.date.d) year = '(' + m.date.y + ', ' + MONTHS[m.date.m - 1] + ' ' + m.date.d + ')';
    else if (m.date && m.date.m) year = '(' + m.date.y + ', ' + MONTHS[m.date.m - 1] + ')';
    else if (m.date) year = '(' + m.date.y + ')';
    else year = '(n.d.)';
    var title = m.title.replace(/[.。]$/, '') + '.';
    var site = m.siteName ? ' ' + m.siteName.replace(/\.$/, '') + '.' : '';
    return (names ? names + ' ' : '') + year + '. ' + title + site + ' ' + m.url;
  }

  function mlaDate(d) {
    if (!d) return '';
    if (d.m && d.d) return d.d + ' ' + MONTHS_SHORT[d.m - 1] + ' ' + d.y;
    if (d.m) return MONTHS_SHORT[d.m - 1] + ' ' + d.y;
    return String(d.y);
  }

  function mla(m) {
    var author = m.authors.length ? m.authors[0] + (m.authors.length > 1 ? ', et al.' : '') : '';
    var title = '"' + m.title.replace(/["“”]/g, '') + '."';
    var site = m.siteName ? ' ' + m.siteName.replace(/[.,]$/, '') + ',' : '';
    var date = m.date ? ' ' + mlaDate(m.date) + ',' : '';
    return (author ? author + (/[.!?]$/.test(author) ? ' ' : '. ') : '') + title + site + date + ' ' + m.url + '.';
  }

  function slug(s) {
    return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
  }

  function citeKey(m) {
    var first = m.authors.length ? m.authors[0] : (m.siteName || 'web');
    var fam = first.split(/\s+/).pop() || 'web';
    var word = m.title.toLowerCase().replace(/[^a-z0-9\u4e00-\u9fff]+/g, ' ').trim().split(' ')[0] || '';
    var key = slug(fam) + (m.date ? m.date.y : '') + slug(word);
    return key || 'web';
  }

  function bibtex(m) {
    var fields = [];
    if (m.authors.length) fields.push('  author = {' + m.authors.join(' and ').replace(/[{}]/g, '') + '}');
    fields.push('  title = {' + m.title.replace(/[{}]/g, '') + '}');
    if (m.siteName) fields.push('  howpublished = {' + m.siteName.replace(/[{}]/g, '') + '}');
    if (m.date) fields.push('  year = {' + m.date.y + '}');
    fields.push('  url = {' + m.url + '}');
    fields.push('  urldate = {' + iso(m.accessed) + '}');
    return '@misc{' + citeKey(m) + ',\n' + fields.join(',\n') + '\n}';
  }

  function markdownLink(m) {
    return '[' + m.title.replace(/[[\]]/g, '') + '](' + m.url + ')';
  }

  var FORMATS = [
    { id: 'gb', label: 'GB/T 7714', hint: '中文学位论文 / 期刊', fn: gb },
    { id: 'apa', label: 'APA 7', hint: '社科 / 英文论文', fn: apa },
    { id: 'mla', label: 'MLA 9', hint: '人文学科', fn: mla },
    { id: 'bibtex', label: 'BibTeX', hint: 'LaTeX / 文献管理', fn: bibtex }
  ];

  function format(m, id) {
    for (var i = 0; i < FORMATS.length; i++) {
      if (FORMATS[i].id === id) return FORMATS[i].fn(m);
    }
    return gb(m);
  }

  return {
    extract: extract,
    format: format,
    FORMATS: FORMATS,
    gb: gb,
    apa: apa,
    mla: mla,
    bibtex: bibtex,
    markdownLink: markdownLink,
    parseDate: parseDate,
    normalizeUrl: normalizeUrl,
    citeKey: citeKey
  };
});
