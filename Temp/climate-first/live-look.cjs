// ONE LOOK AT THE LIVE SITE, from a GitHub computer: the public page, signed out, no key, one browser, under two minutes. What the site runs, each address once: does the sky draw, is the address known to the files it serves, does anything fail. Presses nothing but the wheel.
//   node -r ./Temp/worlds-let-go/chrome.cjs Temp/climate-first/live-look.cjs <folder> [addresses by commas: weather,gas]
'use strict';
const fs = require('node:fs'), path = require('node:path'), { chromium } = require('../gas-way/chrome.cjs'), [out, keys = 'weather,gas'] = process.argv.slice(2), nap = (ms) => new Promise((r) => setTimeout(r, ms));
setTimeout(() => { console.log('RED: two minutes are over'); process.exit(3); }, 115_000).unref(); fs.mkdirSync(out, { recursive: true });
(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] }); let red = 0;
  for (const key of keys.split(',')) {
    const context = await browser.newContext({ viewport: { width: 1280, height: 720 } }), errors = [], known = new Set(); await context.addInitScript(() => { localStorage.setItem('debaser.site.backdrop.v3', 'cyclical'); const Real = window.Worker; window.Worker = class extends Real { constructor(...a) { super(...a); this.addEventListener('message', (e) => { if (e.data?.type === 'drawn') window.__first ??= performance.now(); }); } }; });
    const page = await context.newPage(); page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
    page.on('response', async (r) => { if (!/\.js(\?|$)/.test(r.url())) return; const t = await r.text().catch(() => ''); if (t.includes(`get("${key}")`) || t.includes(`key:"${key}"`)) known.add(path.basename(new URL(r.url()).pathname)); });
    await page.goto(`https://debaser.site/forum?${key}=1`, { waitUntil: 'load', timeout: 40_000 }); await page.waitForSelector('.backdrop-canvas', { timeout: 20_000 });
    await nap(14_000); await page.evaluate(() => document.documentElement.setAttribute('data-site-hidden', 'on')); await nap(600);
    const corner = await page.evaluate(() => document.querySelector('[data-cyclical-readout]')?.innerText.replace(/\s*\n\s*/g, ' | ').slice(0, 220) ?? null); const first = await page.evaluate(() => window.__first ?? null); await page.screenshot({ path: path.join(out, `live-${key}.png`) });
    const ok = errors.length === 0 && known.size > 0 && corner !== null; if (!ok) red += 1;
    console.log(`${ok ? 'ok ' : 'RED'} ?${key}=1: known in ${known.size} of the files served, ${errors.length} errors${errors.length ? ` (${errors[0]})` : ''}; first sky drawn ${first === null ? 'not told' : `${(first / 1000).toFixed(1)} s after opening`}; the corner says ${corner}`); await context.close();
  }
  await browser.close(); process.exit(red === 0 ? 0 : 1);
})().catch((e) => { console.log('RED', String(e).slice(0, 300)); process.exit(1); });
