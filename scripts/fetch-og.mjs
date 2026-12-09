#!/usr/bin/env node
// Fetch og:image + published date for each news.json item -> news-meta.json
// Run by the nightly news agent after curating news.json.
import { readFileSync, writeFileSync } from 'node:fs';

const news = JSON.parse(readFileSync(new URL('../news.json', import.meta.url)));
const meta = {};

for (const item of news.items) {
  try {
    const res = await fetch(item.url, {
      headers: { 'user-agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36' },
      signal: AbortSignal.timeout(15000), redirect: 'follow'
    });
    const html = (await res.text()).slice(0, 400000);
    const pick = (...names) => {
      for (const n of names) {
        const m = html.match(new RegExp(`<meta[^>]+(?:property|name)=["']${n}["'][^>]+content=["']([^"']+)["']`, 'i'))
          || html.match(new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${n}["']`, 'i'));
        if (m) return m[1];
      }
    };
    const image = pick('og:image', 'twitter:image', 'twitter:image:src');
    const date = pick('article:published_time', 'datePublished', 'og:published_time', 'parsely-pub-date');
    meta[item.url] = {
      image: image && image.startsWith('http') ? image : null,
      date: date ? date.slice(0, 10) : null
    };
    console.log('ok  ', item.url, meta[item.url].image ? '[img]' : '[no img]', meta[item.url].date || '');
  } catch (e) {
    meta[item.url] = { image: null, date: null };
    console.log('fail', item.url, String(e.message || e).slice(0, 80));
  }
}
writeFileSync(new URL('../news-meta.json', import.meta.url), JSON.stringify(meta, null, 2));
console.log('wrote news-meta.json');
