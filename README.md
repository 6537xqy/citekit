# CiteKit · 引文小助手

> 点一下，把当前网页变成一条规范引用：**GB/T 7714-2015**、**APA 7**、**MLA 9**、**BibTeX** 四种格式随你挑，标题、作者、站点、日期自动识别。

[![Release](https://img.shields.io/github/v/release/6537xqy/citekit?color=0f8a6c&label=release)](https://github.com/6537xqy/citekit/releases)
[![Stars](https://img.shields.io/github/stars/6537xqy/citekit?style=social)](https://github.com/6537xqy/citekit/stargazers)
[![License](https://img.shields.io/github/license/6537xqy/citekit?color=0f8a6c)](LICENSE)
[![Manifest](https://img.shields.io/badge/Manifest-V3-0f8a6c)](manifest.json)
[![Dependencies](https://img.shields.io/badge/dependencies-0-brightgreen)](package.json)

---

## 为什么做这个

写论文、写报告、做课程作业的人，每天都要干一件事：**给网页加引用**。

市面上的做法都不太顺手：

| 做法 | 问题 |
| --- | --- |
| 手工敲 | 格式记不住，作者名、日期、访问日期一个个填，一条要 3 分钟 |
| 在线引用生成器 | 要复制链接、打开网站、贴进去、选格式、再复制回来，还弹广告 |
| 文献管理器（Zotero 等） | 能力很强，但要装客户端、建库、同步，只为引用一篇文章太重了 |
| 网页翻译/剪藏插件 | 顺带做了「复制链接」，但不会按国标排版 |

所以 CiteKit 只做一件事：**打开网页 → 点图标 → 复制**。三秒钟，一条格式正确的引用。

它属于「**单一动作做到顺手**」那一类工具：不建库、不同步、不登录，零依赖、零网络请求。

## 功能

- 📎 **四种格式**：GB/T 7714-2015（`[EB/OL]` 电子资源）、APA 7、MLA 9、BibTeX
- 🔍 **自动识别**：`citation_*` 学术元标签 → `og:*` / `twitter:*` → JSON-LD（`BlogPosting` / `NewsArticle`）→ `<h1>` / `<title>`
- 🧹 **链接清洗**：自动去掉 `utm_*`、`fbclid`、`gclid`、`#hash`，优先用 `<link rel="canonical">`
- 👥 **作者处理**：多人作者（GB/T 超过 3 位自动「等」收尾）、英文名自动转 `Writer, A.`
- 📅 **日期解析**：`2026-12-20` / `2026年12月20日` / `2026/12` / ISO 带时区，都能认
- 📋 **一键复制**：还有「MD 链接」按钮，直接复制 `[标题](链接)`
- 🪶 **零依赖**：纯原生 JS，没有构建步骤，没有第三方库，没有网络请求
- 🌏 中英文界面文案

## 预览

```
标题：把网页内容干净地粘进文档的三个习惯
作者：林小满、周予安 · 效率笔记 · 2026-12-20

[GB/T 7714] 林小满, 周予安. 把网页内容干净地粘进文档的三个习惯[EB/OL]. (2026-12-20)[2027-01-01]. https://notes.example.com/p/clean-copy.
[APA 7]     Lin, X., & Zhou, Y. (2026, December 20). ... （英文名自动转 Last, F. 格式）
[MLA 9]     ...
[BibTeX]    @misc{lin2026clean, author = {...}, title = {...}, ...}
```

## 安装

### 从源码加载（30 秒）

1. 下载 [Releases](https://github.com/6537xqy/citekit/releases) 里的 `Source code (zip)` 并解压；
2. 打开 `chrome://extensions`（Edge 是 `edge://extensions`）；
3. 打开右上角「开发者模式」；
4. 点「加载已解压的扩展程序」，选中解压出来的文件夹（里面有 `manifest.json` 的那一层）；
5. 把 CiteKit 固定到工具栏。

## 使用

1. 打开任意文章页（新闻、博客、公众号、arXiv、知乎专栏……）；
2. 点工具栏里的 CiteKit 图标；
3. 弹窗里会列出识别到的标题 / 作者 / 站点 / 日期；
4. 选格式 → 点「复制这条引用」→ 粘贴到论文或文档里。

**识别不准怎么办？** 网页没有写作者或日期时，会显示为空；可以复制后手动补一下（或者把网页链接发个 Issue 给我，我给它加适配）。

## 权限说明

| 权限 | 用途 |
| --- | --- |
| `activeTab` | 只在你点击图标时读取当前这一个标签页 |
| `scripting` | 按需注入提取脚本（不常驻、不后台扫描） |
| `clipboardWrite` | 把生成的引用写进剪贴板 |

**没有** `host_permissions`、**没有** `storage`、**没有**后台 service worker。

## 隐私

- 不联网：代码里没有任何 `fetch` / `XMLHttpRequest` / WebSocket
- 不上传：引用是在你的浏览器里拼出来的
- 不登录、不统计、不埋点
- 只读你点开图标那一刻的当前页面

## 开发

```bash
# 没有任何依赖，直接改就行
npm test        # node --test，11 组单元测试（需要 jsdom）
```

目录：

```
citekit/
├─ manifest.json          # MV3
├─ icons/                 # 16 / 32 / 48 / 128
├─ src/
│  ├─ core/cite.js        # 提取 + 四种格式化（纯函数，可单独在 Node 里用）
│  ├─ content.js          # 把页面信息交给 popup
│  ├─ popup.html / .css / .js
└─ tests/                 # jsdom 单元测试 + 两个样例页面
```

## 已知限制

- 用 `div` 画出来的「表格 / 卡片」式排版（非语义标签）识别不到作者
- 微信公众号文章的「作者」是公众号名，会归到 `siteName` 而不是 `authors`
- BibTeX 只输出 `@misc`（网页资源本来就该用 misc）

欢迎提 Issue 补充站点适配 🌱

## License

[MIT](LICENSE)
