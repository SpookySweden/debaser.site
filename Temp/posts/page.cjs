/*
 * THE POSTS on the real page: a local dev server only (a copy of the site with POSTS.on, mock data, its clock at an hour with galaxies, and OMEGA flying into one by itself): rolled in till a galaxy's map comes by itself; its words measured on the page; a roll, and they go.
 *   node Temp/posts/page.cjs <out folder> [--base http://localhost:3977] [--theme id]
 */
'use strict';
const { chromium } = require('playwright'), out = process.argv[2], opt = (n, or) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? or : process.argv[i + 1]; }, base = opt('base', 'http://localhost:3977'); if (!/^http:\/\/localhost:\d+$/.test(base)) throw new Error('local only'); require('node:fs').mkdirSync(out, { recursive: true });
(async () => {
  const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 1920, height: 1080 } }), errors = []; page.on('pageerror', (e) => errors.push(e.message.slice(0, 200))); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 200)); });
  await page.route((u) => u.hostname !== 'localhost', (r) => r.abort());
  await page.addInitScript((theme) => { localStorage.setItem('debaser.site.backdrop.v3', 'cyclical'); localStorage.setItem('debaser.tour.v2', 'skipped'); sessionStorage.setItem('debaser.audio.love-buzz.v1', 'skipped'); localStorage.setItem('debaser.lost-account.never.v1', '1'); if (theme) localStorage.setItem('debaser.site.theme.v1', theme); }, opt('theme', null));
  await page.goto(base + '/forum', { waitUntil: 'domcontentloaded', timeout: 90000 }); await page.waitForTimeout(6000); await page.screenshot({ path: `${out}/0.png` });
  // (Everything but the background out of the way.)
  await page.evaluate(() => { document.documentElement.setAttribute('data-site-hidden', 'on'); }); await page.addStyleTag({ content: 'body > *:not(:has(canvas)):not(:has([data-post-names])) { visibility: hidden }' }); await page.waitForTimeout(500);
  const [x, y] = opt('at', '960,540').split(',').map(Number); await page.mouse.move(x, y); const up = () => page.evaluate(() => document.querySelector('[data-post-names]')?.dataset.up ?? null);
  await page.waitForTimeout(9000);
  let rolls = 0; for (; rolls < 22 && (await up()) !== 'yes'; rolls += 1) { await page.mouse.wheel(0, -120); await page.waitForTimeout(3200); if (rolls % 3 === 0) await page.screenshot({ path: `${out}/roll-${rolls}.png` }); }
  console.log('rolls', rolls, 'map', await up()); await page.waitForTimeout(2500); await page.screenshot({ path: `${out}/map.png` });
  const names = await page.evaluate(() => [...document.querySelectorAll('[data-post-name]')].map((e) => { const r = e.getBoundingClientRect(); return { t: e.textContent, placed: e.dataset.placed, seen: getComputedStyle(e).opacity, x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; })); const shown = names.filter((n) => n.placed === 'yes'); let over = 0; shown.forEach((a, i) => shown.slice(i + 1).forEach((b) => { if (a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h) over += 1; })); console.log(JSON.stringify(shown)); console.log(`${shown.length} of ${names.length} words, ${over} overlapping`);
  await page.mouse.wheel(0, -120); const t = Date.now(); while ((await up()) === 'yes' && Date.now() - t < 3000) await page.waitForTimeout(10); await page.waitForTimeout(170); const left = await page.evaluate(() => [...document.querySelectorAll('[data-post-name]')].filter((e) => Number(getComputedStyle(e).opacity) > 0.02).length); console.log(`after a roll: told in ${Date.now() - t - 170} ms, ${left} words left`);
  for (let n = 0; n < 8; n += 1) { await page.mouse.wheel(0, -120); await page.waitForTimeout(700); } await page.screenshot({ path: `${out}/arrived.png` }); console.log('on the way', await up()); console.log(errors.length ? `errors: ${[...new Set(errors)].slice(0, 6).join(' | ')}` : 'no errors'); await browser.close();
})();
