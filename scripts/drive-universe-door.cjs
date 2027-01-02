#!/usr/bin/env node
/**
 * /universe in a real browser on mock data: somebody who was sent the link, with nothing kept and with another background of their own.
 *   node Temp/run-mock-drive.cjs scripts/drive-universe-door.cjs --built
 * 1 opens into the universe by itself: windows and dock out of sight, the act's name large, the corner there, the sky not black
 * 2 the wheel changes the picture; 3 ESC brings the window with its two keys, SHOW puts it away again
 * 4 their own background is never written over, and is back on the front page
 * Pictures: Temp/shots/universe-*.png
 */
'use strict';
const assert = require('node:assert/strict');
const { mkdirSync } = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');

const at = process.argv.indexOf('--base');
const BASE = (at >= 0 ? process.argv[at + 1] : 'http://localhost:3362').replace(/\/$/, '');
if (!/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(BASE)) throw new Error('Local servers only.');
const OUT = path.join(__dirname, '../Temp/shots');
mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const KEY = 'debaser.site.backdrop.v3';

/** How much of the middle of the screen is lit, and its numbers, read from a screenshot in the page. */
async function sky(page, name) {
  const png = await page.screenshot(name ? { path: path.join(OUT, `universe-${name}.png`) } : {});
  return page.evaluate(async (text) => {
    const picture = await createImageBitmap(new Blob([Uint8Array.from(atob(text), (c) => c.charCodeAt(0))], { type: 'image/png' }));
    const c = new OffscreenCanvas(picture.width, picture.height);
    const g = c.getContext('2d');
    g.drawImage(picture, 0, 0);
    const d = g.getImageData(c.width * 0.2, c.height * 0.25, c.width * 0.6, c.height * 0.5).data;
    const out = [];
    for (let n = 0; n < d.length; n += 28) out.push(d[n] + d[n + 1] + d[n + 2]);
    return out;
  }, png.toString('base64'));
}
const lit = (a) => (100 * a.filter((v) => v > 60).length) / a.length;
const off = (a, b) => (100 * a.filter((v, n) => Math.abs(v - b[n]) > 48).length) / a.length;

(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] });
  let red = 0;
  for (const own of [null, 'sand']) {
    const who = own === null ? 'a stranger' : `somebody with ${own}`;
    try {
      const context = await browser.newContext({ viewport: { width: 1440, height: 810 } });
      if (own !== null) await context.addInitScript(([key, id]) => { if (localStorage.getItem(key) === null) localStorage.setItem(key, id); }, [KEY, own]);
      const page = await context.newPage();
      const wrong = [];
      page.on('pageerror', (e) => wrong.push(String(e).slice(0, 200)));
      const t0 = Date.now();
      await page.goto(`${BASE}/universe`, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('[data-omega-show-words]', { timeout: 60000 });
      const took = Date.now() - t0;
      await page.waitForFunction(() => document.querySelector('[data-cyclical-readout]')?.getBoundingClientRect().width > 0, null, { timeout: 30000 });
      await sleep(5000);
      const now = await page.evaluate(() => ({
        back: document.documentElement.dataset.backdrop,
        door: getComputedStyle(document.querySelector('[data-universe-door]')).visibility,
        seen: document.elementFromPoint(innerWidth / 2, innerHeight / 2)?.closest('[data-universe-door], [data-dock]') === null,
        name: document.querySelector('[data-omega-show-name]').textContent,
        side: document.documentElement.scrollWidth - innerWidth,
      }));
      const first = await sky(page, own ?? 'stranger');
      console.log(`     ${who}: "${now.name}" after ${took} ms; ${lit(first).toFixed(1)} in 100 of the middle lit; ${JSON.stringify(now)}`);
      assert.equal(now.back, 'cyclical');
      assert.ok(now.name.length > 2 && now.seen && now.side <= 0);
      assert.ok(lit(first) > 0.2, 'the sky is black');
      await page.mouse.move(720, 400);
      for (let n = 0; n < 12; n += 1) { await page.mouse.wheel(0, -120); await sleep(60); }
      await sleep(3500);
      const near = await sky(page, `${own ?? 'stranger'}-near`);
      assert.ok(off(first, near) > 2, `the wheel changed only ${off(first, near).toFixed(2)} in 100`);
      await page.keyboard.press('Escape');
      await page.waitForFunction(() => document.querySelector('[data-omega-show-words]') === null);
      const key = page.locator('[data-universe-show]');
      await key.waitFor({ state: 'visible' });
      await sky(page, `${own ?? 'stranger'}-window`);
      await key.click();
      await page.waitForSelector('[data-omega-show-words]');
      await page.keyboard.press('Escape');
      await page.getByRole('link', { name: 'FRONT PAGE' }).click();
      await page.waitForURL((u) => u.pathname !== '/universe');
      await sleep(1500);
      const left = await page.evaluate((k) => [document.documentElement.dataset.backdrop, localStorage.getItem(k), document.documentElement.hasAttribute('data-omega-show')], KEY);
      assert.deepEqual(left, [own ?? 'cyclical', own, false], `left behind: ${left}`);
      assert.deepEqual(wrong, []);
      console.log(`ok   ${who}: straight in, the wheel moves it, ESC and back, and their own background is theirs`);
      await context.close();
    } catch (e) { red += 1; console.log(`RED  ${who}: ${e.message.slice(0, 400)}`); }
  }
  await browser.close();
  process.exit(red ? 1 : 0);
})();
