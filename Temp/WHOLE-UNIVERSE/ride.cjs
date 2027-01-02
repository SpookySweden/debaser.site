#!/usr/bin/env node
/**
 * THE WHOLE's speed in a real browser with its graphics card: the map at rest, rolling out, the whole at rest, turned by the hand, rolled in, the map again. For each: what a picture costs the sky's thread (middle, one in twenty, the longest), and how many of the
 * screen's beats had nothing new. Never on SERVER.   node Temp/run-mock-drive.cjs Temp/WHOLE-UNIVERSE/ride.cjs --built [--window 2400x1292] [--rounds 2]
 */
'use strict';
const os = require('node:os'), { chromium } = require('playwright-core'), { findChrome } = require('../../scripts/browser.cjs');
const opt = (name, or) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : or), BASE = opt('--base', null), [W, H] = opt('--window', '2400x1292').split('x').map(Number), ROUNDS = Number(opt('--rounds', 2));
if (os.hostname().toUpperCase() === 'SERVER') throw new Error('speed is never measured on SERVER');
if (BASE === null) throw new Error('run it through Temp/run-mock-drive.cjs --built');
setTimeout(() => process.exit(3), 8 * 60_000).unref();
/** In the sky's thread, before the site's own scripts: how long each picture took, and when it was done. */
function timer() {
  if (typeof document !== 'undefined' || self.__ride) return;
  self.__ride = new BroadcastChannel('whole-ride');
  let mine = null;
  Object.defineProperty(self, 'onmessage', { configurable: true, get: () => mine, set(fn) { if (mine === null) self.addEventListener('message', (event) => { const t0 = performance.now(); mine.call(self, event); if (event.data?.type === 'step') self.__ride.postMessage({ ms: performance.now() - t0, at: performance.timeOrigin + performance.now() }); }); mine = fn; } });
}
const at = (v, u) => [...v].sort((a, b) => a - b)[Math.min(v.length - 1, Math.floor(u * v.length))] ?? NaN;
(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), headless: !process.argv.includes('--seen'), args: ['--enable-gpu', '--hide-scrollbars'] }), all = {};
  for (let round = 0; round < ROUNDS; round += 1) {
    const context = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
    await context.addInitScript(() => { localStorage.setItem('debaser.site.backdrop.v3', 'cyclical'); localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify({ _d: 4, minutes: 10, detail: 'high', cell: 4, colours: 'true' })); localStorage.setItem('debaser.site.theme.v3', 'signal');
      const seen = (window.__ride = { beats: [], done: [] }), beat = (t) => { seen.beats.push(performance.timeOrigin + t); requestAnimationFrame(beat); }; requestAnimationFrame(beat); new BroadcastChannel('whole-ride').onmessage = ({ data }) => seen.done.push(data); });
    await context.route(/\/_next\/.*\.js(\?|$)/, async (route) => { const answer = await route.fetch(); await route.fulfill({ response: answer, body: `(${timer})();\n${await answer.text()}` }); });
    await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
    const page = await context.newPage(); await page.goto(`${BASE}/forum?truemap=674&whole=1`, { waitUntil: 'load', timeout: 120_000 }); const opened = Date.now(); await page.waitForSelector('[data-cyclical-clock]', { timeout: 60_000 });
    await page.evaluate(() => document.documentElement.setAttribute('data-site-hidden', 'on')); const middle = [W * 0.62, H * 0.45]; await page.mouse.move(...middle);
    const line = () => page.evaluate(() => document.querySelector('[data-cyclical-whole]')?.textContent ?? ''), roll = async (way, times, gap = 120) => { for (let i = 0; i < times; i += 1) { await page.mouse.wheel(0, way * 100); await page.waitForTimeout(gap); } };
    const part = async (name, act) => { const from = Date.now(); await act(); const to = Date.now(), { beats, done } = await page.evaluate(([a, b]) => ({ beats: window.__ride.beats.filter((t) => t >= a && t <= b), done: window.__ride.done.filter((d) => d.at >= a && d.at <= b) }), [from, to]);
      let none = 0, j = 0; for (let i = 1; i < beats.length; i += 1) { let some = false; while (j < done.length && done[j].at <= beats[i]) { some ||= done[j].at > beats[i - 1]; j += 1; } none += some ? 0 : 1; } (all[name] ??= { ms: [], none: [], beats: [] }); all[name].ms.push(...done.map((d) => d.ms)); all[name].none.push((none / Math.max(1, beats.length - 1)) * 100); all[name].beats.push(beats.length / ((to - from) / 1000)); };
    await page.keyboard.press('w'); await page.waitForTimeout(9000); await part('map', () => page.waitForTimeout(5000));
    await roll(1, 1); while (/GATHERING/.test(await line()) && Date.now() - opened < 90_000) await page.waitForTimeout(100); console.log(`round ${round + 1}: the body was there ${((Date.now() - opened) / 1000).toFixed(1)} s after the page opened, at the latest`);
    await part('out', async () => { await roll(1, 8); await page.waitForTimeout(900); }); await page.waitForTimeout(1500); await part('whole', () => page.waitForTimeout(5000));
    await part('turning', async () => { await page.mouse.down(); for (let i = 1; i <= 160; i += 1) { await page.mouse.move(middle[0] + Math.sin(i / 25) * 500, middle[1] + Math.sin(i / 40) * 120); await page.waitForTimeout(16); } await page.mouse.up(); });
    await page.waitForTimeout(1000); await part('in', async () => { await roll(-1, 10); await page.waitForTimeout(600); }); await page.waitForTimeout(2500); await part('home', () => page.waitForTimeout(4000)); await context.close();
  }
  await browser.close(); console.log(`THE WHOLE, ${os.hostname()}, ${W} x ${H}, cells of 4, CYCLE 10, ${ROUNDS} rounds`);
  for (const [name, { ms, none, beats }] of Object.entries(all)) console.log(`${name.padEnd(8)} a picture ${at(ms, 0.5).toFixed(1)} ms, one in twenty over ${at(ms, 0.95).toFixed(1)}, the longest ${Math.max(...ms).toFixed(1)} · beats with nothing new, in 100: ${none.map((v) => v.toFixed(1)).join(', ')} (${beats.map((v) => v.toFixed(0)).join(', ')} beats a second)`);
})().catch((error) => { console.error(error); process.exit(1); });
