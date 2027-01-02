#!/usr/bin/env node
/**
 * OMEGA's DOT SIZE at 1, the finest, beside 2, in a real browser on mock data, 1920 x 1080: that the sky has as many dots as the screen has points, that a
 * marked star's name can still be read, and (on a computer with its own card) how many pictures a second come, far out and farther in.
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
        // (Each picture ends in one call that puts it on the canvas, by the card or without: when those came is the pace.)
        const ok = await worker.evaluate(() => { if (self.__told) return false; self.__told = []; const note = (kind, name) => { const was = kind?.prototype?.[name]; if (was) kind.prototype[name] = function (...given) { const now = performance.now(); if (now - (self.__told.at(-1) ?? 0) > 2) self.__told.push(now); return was.apply(this, given); }; }; note(self.OffscreenCanvasRenderingContext2D, 'putImageData'); note(self.WebGL2RenderingContext, 'drawArrays'); note(self.WebGLRenderingContext, 'drawArrays'); return true; }).catch(() => false);
        if (ok) draw.push(worker);
      }
      const times = async (name) => {
        for (const worker of draw) await worker.evaluate(() => { self.__told.length = 0; });
        await sleep(7000);
        for (const worker of draw) { const came = await worker.evaluate(() => self.__told.slice()); const gaps = came.slice(1).map((v, n) => v - came[n]); if (gaps.length > 5) console.log(`TIME ${os.hostname()} dots of ${cell}, ${name}: ${(came.length / 7).toFixed(0)} pictures a second; from one to the next ${mid(gaps, 0.5).toFixed(1)} ms, one in twenty ${mid(gaps, 0.95).toFixed(1)}`); }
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
