#!/usr/bin/env node
// Generate static News pages from news.json (+ news-meta.json for images/dates).
// 7 links per page: /news/ , /news/page/2/ , ...
// Run after every news.json update, then commit and push.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const news = JSON.parse(readFileSync(join(root, 'news.json')));
const metaPath = join(root, 'news-meta.json');
const meta = existsSync(metaPath) ? JSON.parse(readFileSync(metaPath)) : {};

const PER_PAGE = 7;
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const HEAD = (page) => `<!DOCTYPE html><html lang="en"><head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>News${page > 1 ? ' — page ' + page : ''} | All About BESS</title>
<meta name="description" content="High-quality reporting and analysis on battery energy storage systems (BESS), curated nightly.">
<meta property="og:title" content="All About BESS — News">
<meta property="og:description" content="High-quality reporting and analysis on battery energy storage, curated nightly.">
<meta property="og:type" content="website">
<meta property="og:image" content="https://allaboutbess.com/og-image.png">
<meta name="robots" content="index, follow">
<link rel="canonical" href="https://allaboutbess.com/news/${page > 1 ? 'page/' + page + '/' : ''}">
<meta name="theme-color" content="#F5F5F3">
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<link rel="stylesheet" href="/assets/css/style.css">
</head>
<body>
<header class="top">
  <a class="wordmark" href="/">
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="2" y="7" width="18" height="11" rx="3" stroke="#141414" stroke-width="1.8"/><rect x="21.2" y="10.5" width="2.2" height="4" rx="1" fill="#141414"/><path d="M11.4 9.4 9 12.8h2.2l-.9 3.4 3.3-4.3h-2.3l1.1-2.5z" fill="#141414"/></svg>
    All About BESS
  </a>
  <nav class="tabs" aria-label="Sections">
    <a class="tab" href="/">Learn</a>
    <a class="tab active" href="/news/" aria-current="page">News</a>
    <a class="tab" href="/contribute/">Contribute</a>
  </nav>
</header>
<main class="col">
  <div class="page-head">
    <h1>News</h1>
    <p class="lede">The best reporting and analysis on battery storage, <em>curated every night</em>.</p>
    <p class="note news-updated">Last updated ${esc(news.updated)} · ${news.items.length} stories</p>
  </div>
  <div class="news-list">`;

const FOOT = `
</main>
<footer class="foot">
  <span>All About BESS — battery energy storage, in plain language.</span>
  <span><a href="/contribute/">Contribute</a> · No cookies, no tracking.</span>
</footer>
</body></html>
`;

function card(item) {
  const m = meta[item.url] || {};
  const img = m.image ? `<img class="news-thumb" src="${esc(m.image)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.style.display='none'">` : '';
  const date = (m.date || item.date || '').slice(0, 10);
  return `    <a class="news-item${m.image ? '' : ' no-thumb'}" href="${esc(item.url)}" target="_blank" rel="noopener">
      ${img}
      <span>
        <span class="news-meta"><span>${esc(item.source)}</span>${date ? `<span>·</span><span>${esc(date)}</span>` : ''}</span>
        <span class="news-title">${esc(item.title)}</span>
        <span class="news-sum">${esc(item.summary)}</span>
      </span>
    </a>`;
}

const pages = Math.max(1, Math.ceil(news.items.length / PER_PAGE));
for (let p = 1; p <= pages; p++) {
  const items = news.items.slice((p - 1) * PER_PAGE, p * PER_PAGE);
  let html = HEAD(p) + '\n' + items.map(card).join('\n') + '\n  </div>\n';
  if (pages > 1) {
    html += '  <nav class="news-pager" aria-label="More news">\n';
    html += p > 1
      ? `    <a href="${p === 2 ? '/news/' : '/news/page/' + (p - 1) + '/'}">&larr; Newer</a>\n`
      : '    <span></span>\n';
    html += p < pages
      ? `    <a href="/news/page/${p + 1}/">Older &rarr;</a>\n`
      : '    <span></span>\n';
    html += '  </nav>\n';
  }
  html += FOOT;
  const dir = p === 1 ? join(root, 'news') : join(root, 'news', 'page', String(p));
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'index.html'), html);
  console.log('wrote', join(dir, 'index.html'), `(${items.length} items)`);
}
