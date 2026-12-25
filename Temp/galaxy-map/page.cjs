/*
 * THE GALAXY'S MAP on the real page: a local dev server only (`npx next dev -p 3977`, which keeps its data in the browser): `/forum?galaxymap=1`, rolled into a galaxy till its map comes by itself; its words measured on the page; a roll, and they go.
 *   node Temp/galaxy-map/page.cjs <out folder> [--base http://localhost:3977] [--size 1920x1080] [--theme id]        (It waits for the part of the cycle that has galaxies.)
 */
'use strict';
const { chromium } = require('playwright'), out = process.argv[2], opt = (n, or) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? or : process.argv[i + 1]; }, base = opt('base', 'http://localhost:3977'); if (!/^http:\/\/localhost:\d+$/.test(base)) throw new Error('local only'); require('node:fs').mkdirSync(out, { recursive: true });
const [W, H] = opt('size', '1920x1080').split('x').map(Number), scale = Number(opt('scale', 1));
(async () => {
  const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: scale }), errors = []; page.on('pageerror', (e) => errors.push(e.message.slice(0, 200))); page.on('console', (m) => { if (m.type() === 'error' && !/ERR_FAILED/.test(m.text())) errors.push(m.text().slice(0, 200)); });
  await page.route((u) => u.hostname !== 'localhost', (r) => r.abort());
  await page.addInitScript((theme) => { localStorage.setItem('debaser.site.backdrop.v3', 'cyclical'); localStorage.setItem('debaser.tour.v2', 'skipped'); sessionStorage.setItem('debaser.audio.love-buzz.v1', 'skipped'); localStorage.setItem('debaser.lost-account.never.v1', '1'); if (theme) localStorage.setItem('debaser.site.theme.v1', theme); localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify({ detail: 'high', _d: 4 })); }, opt('theme', null));
  await page.goto(`${base}/forum${process.argv.includes('--without') ? '' : '?galaxymap=1'}`, { waitUntil: 'domcontentloaded', timeout: 90000 }); await page.waitForTimeout(4000);
  await page.evaluate(() => { document.documentElement.setAttribute('data-site-hidden', 'on'); }); await page.addStyleTag({ content: 'nextjs-portal { display: none }' });
  const [x, y] = opt('at', `${W / 2},${H / 2}`).split(',').map(Number); await page.mouse.move(x, y); const up = () => page.evaluate(() => document.querySelector('[data-post-names]')?.dataset.up ?? null);
  await page.waitForTimeout(3000); await page.screenshot({ path: `${out}/web.png` });
  const kind = opt('kind', 'SPIRAL'), words = () => page.evaluate(() => [...document.querySelectorAll('.cyclical-label, [data-cyclical-label]')].map((e) => e.textContent).join(' '));
  // (Nearer the web, then the pointer goes over it till it is on a lit galaxy of that kind, and from there in.)
  let rolls = 0; for (; rolls < Number(opt('near', 14)); rolls += 1) { await page.mouse.wheel(0, -120); await page.waitForTimeout(250); } await page.waitForTimeout(800); await page.screenshot({ path: `${out}/near.png` });
  // (The lit ones are the light heaps of dots: the ones with the most light first.)
  const sharp = require('sharp'), shot = await sharp(await page.screenshot()).removeAlpha().raw().toBuffer(), heaps = []; for (let gy = 60; gy < H * 0.7; gy += 16) for (let gx = 60; gx < W * 0.85; gx += 16) { let s = 0; for (let j = 0; j < 32; j += 4) for (let i = 0; i < 32; i += 4) { const n = ((gy + j) * W + gx + i) * 3; if (shot[n + 2] > 120) s += 1; } if (s >= 5) heaps.push({ x: gx + 16, y: gy + 16, s }); }
  heaps.sort((a, b) => b.s - a.s); const tried = []; let found = null;
  for (const p of heaps) { if (found !== null || tried.length > 30) break; if (tried.some((q) => Math.hypot(q.x - p.x, q.y - p.y) < 40)) continue; tried.push(p); await page.mouse.move(p.x, p.y); await page.waitForTimeout(450); const t = await words(); if (process.argv.includes('--say')) console.log(p.x, p.y, p.s, t.slice(0, 90)); if (t.includes(kind) && !/UNLIT|SPENT|MEETING|SWALLOW|BURNT|DEAD/.test(t)) found = t; }
  console.log('found', found); for (; rolls < Number(opt('rolls', 44)) && (await up()) !== 'yes'; rolls += 1) { await page.mouse.wheel(0, -120); await page.waitForTimeout((await page.evaluate(() => /· GALAXY/.test(document.body.innerText))) ? 1900 : 350); }
  console.log('rolls', rolls, 'map', await up()); await page.waitForTimeout(2500); await page.screenshot({ path: `${out}/map.png` });
  const names = await page.evaluate(() => [...document.querySelectorAll('[data-post-name]')].map((e) => { const r = e.getBoundingClientRect(); return { t: e.textContent, placed: e.dataset.placed, seen: getComputedStyle(e).opacity, x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), px: getComputedStyle(e).fontSize }; })); const shown = names.filter((n) => n.placed === 'yes'); let over = 0; shown.forEach((a, i) => shown.slice(i + 1).forEach((b) => { if (a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h) over += 1; })); console.log(JSON.stringify(shown)); console.log(`${shown.length} of ${names.length} words, ${over} overlapping`);
  await page.mouse.wheel(0, -120); const t = Date.now(); while ((await up()) === 'yes' && Date.now() - t < 3000) await page.waitForTimeout(10); await page.waitForTimeout(170); const left = await page.evaluate(() => [...document.querySelectorAll('[data-post-name]')].filter((e) => Number(getComputedStyle(e).opacity) > 0.02).length); console.log(`after a roll: told in ${Date.now() - t - 170} ms, ${left} words left`);
  console.log(errors.length ? `errors: ${[...new Set(errors)].slice(0, 6).join(' | ')}` : 'no errors'); await browser.close();
})();
