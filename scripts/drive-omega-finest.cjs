#!/usr/bin/env node
/**
 * OMEGA's DOT SIZE at 1, the finest, beside 2, in a real browser on mock data, 1920 x 1080: that the sky has as many dots as the screen has points, that a
 * marked star's name can still be read, and (on a computer with its own card) what a picture costs the drawing thread, far out and farther in.
 *   node Temp/run-mock-drive.cjs scripts/drive-omega-finest.cjs --built
 * Pictures: Temp/shots/finest-*.png. The times say nothing on a computer that reckons pictures in software or is shared.
 */
'use strict';
const assert = require('node:assert/strict');
const { mkdirSync } = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');

const at = process.argv.indexOf('--base');
const BASE = (at >= 0 ? process.argv[at + 1] : 'http://localhost:3362').replace(/\/$/, '');
if (!/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(BASE)) throw new Error('Local servers only.');
const OUT = path.join(__dirname, '../Temp/shots');
mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const mid = (a, q) => [...a].sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * q))] ?? NaN;
const software = os.platform() === 'linux';

(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: software ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] : ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=d3d11'] });
  let red = 0;
  for (const cell of [2, 1]) {
    try {
      const context = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
      await context.addInitScript((size) => localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify({ detail: 'high', cycle: 10, cell: size })), cell);
      const page = await context.newPage();
      const wrong = [];
      page.on('pageerror', (e) => wrong.push(String(e).slice(0, 200)));
      await page.goto(`${BASE}/universe`, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('[data-omega-show-words]', { timeout: 60000 });
      await sleep(4000);
      const size = await page.evaluate(() => { const c = document.querySelector('canvas[data-cell]'); return { cell: c.dataset.cell, shown: [c.clientWidth, c.clientHeight] }; });
      assert.equal(size.cell, String(cell), `the page draws at ${size.cell}`);
      const draw = [];
      for (const worker of page.workers()) {
        const ok = await worker.evaluate(() => { if (typeof self.requestAnimationFrame !== 'function' || self.__told) return false; const ask = self.requestAnimationFrame.bind(self); self.__told = { took: [], between: [], last: 0 }; self.requestAnimationFrame = (f) => ask((t) => { const t0 = performance.now(); if (self.__told.last) self.__told.between.push(t - self.__told.last); self.__told.last = t; f(t); self.__told.took.push(performance.now() - t0); }); return true; }).catch(() => false);
        if (ok) draw.push(worker);
      }
      const times = async (name) => {
        for (const worker of draw) await worker.evaluate(() => { self.__told.took.length = 0; self.__told.between.length = 0; });
        await sleep(7000);
        for (const worker of draw) { const t = await worker.evaluate(() => ({ took: self.__told.took, between: self.__told.between })); if (t.took.length > 5 && mid(t.took, 0.9) > 0.3) console.log(`TIME ${os.hostname()} dots of ${cell}, ${name}: a picture ${mid(t.took, 0.5).toFixed(1)} ms in the middle, one in twenty ${mid(t.took, 0.95).toFixed(1)}; from one to the next ${mid(t.between, 0.5).toFixed(1)} / ${mid(t.between, 0.95).toFixed(1)} (${t.took.length})`); }
        await page.screenshot({ path: path.join(OUT, `finest-${cell}-${name.replace(/ /g, '-')}.png`) });
      };
      await times('the map');
      await page.mouse.move(1000, 560);
      for (let n = 0; n < 14; n += 1) { await page.mouse.wheel(0, -120); await sleep(70); }
      await sleep(4000);
      await times('farther in');
      assert.deepEqual(wrong, []);
      console.log(`ok   dots of ${cell}: the page draws at ${size.cell}, ${size.shown.join(' x ')} screen points, nothing red`);
      await context.close();
    } catch (e) { red += 1; console.log(`RED  dots of ${cell}: ${e.message.slice(0, 300)}`); }
  }
  await browser.close();
  process.exit(red ? 1 : 0);
})();
