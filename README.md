# All About BESS

Battery energy storage systems (BESS), explained for complete beginners. Static site, no framework, no build step for the main site. https://allaboutbess.com

## Structure

- `index.html` — Learn: 3D tour of a storage site (Three.js, vendored in `assets/vendor/`) with 8 sections x 5 questions. Clicking a question zooms the 3D view and ticks the question off. Progress persists in localStorage.
- `news/` — News, generated statically from `news.json` (7 links per page).
- `contribute/` — how to suggest edits.
- `assets/css/style.css` — design system (adapted from germandex.com). Font stack is self-hosted Inter under the family name "SuisseIntl" as a stand-in for Suisse Intl (400 content / 500 emphasis / 600 headings). Swap in licensed Suisse Intl files by replacing the files in `assets/fonts/` and updating the `@font-face` src URLs.
- `scripts/fetch-og.mjs` — fetch preview images and dates for `news.json` items into `news-meta.json`.
- `scripts/build-news.mjs` — render `news/` pages from `news.json` + `news-meta.json`.

## Nightly news update (runs at 00:00 local)

1. Curate today's best BESS reporting/analysis into `news.json` (newest first; keep ~14-30 items; drop stale ones).
2. `node scripts/fetch-og.mjs`
3. `node scripts/build-news.mjs`
4. Commit and push; Cloudflare Pages deploys automatically.

## Design rules

- Max 2 colours; black and shades of grey on the #F5F5F3 background. Accent tints sparingly.
- Plain-text tab navigation, active tab in a grey pill (germandex pattern).
- Grey rounded boxes (18px radius), no hard lines or UI boxes.
- No cookies, no tracking, no external requests except vendored JS/fonts and news preview images (loaded from publishers with referrerpolicy="no-referrer").

## Deploy

GitHub-connected Cloudflare Pages. Push to `main` deploys production; branches get preview URLs.
