#!/usr/bin/env node
/**
 * One short look at THE DEVICE on the live page, signed out, by the real clock and with a real mouse: nothing is faked, nothing is written. PROTECT THIS SYSTEM at three different suns (the same one must stand in the middle
 * after it, and one within), and the last of them seen through the end.
 *
 *   node scripts/look-omega-device-live.cjs --base https://debaser.site --shots Temp/shots/live
 */
const fs = require('node:fs'), path = require('node:path');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');
const opt = (name, or) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : or);
const BASE = opt('--base', 'https://debaser.site'), SHOTS = opt('--shots', 'Temp/shots/live'), sleep = (ms) => new Promise((done) => setTimeout(done, ms));
setTimeout(() => { console.error('stopped at its 7-minute limit'); process.exit(3); }, 7 * 60_000).unref();
/** Where in FRICTION the strip is clicked first; null: FIND ONE from wherever everybody's universe is. */
const PLACES = [null, 0.3, 0.6];
(async () => {
  fs.mkdirSync(SHOTS, { recursive: true });
  const browser = await chromium.launch({ executablePath: findChrome(), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars'] });
  let red = 0;
  const suns = new Set(), errors = [];
  try {
    for (const [i, place] of PLACES.entries()) {
      const context = await browser.newContext({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 });
      await context.addInitScript(`localStorage.setItem('debaser.site.backdrop.v3', 'cyclical'); localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify({ _d: 4, minutes: 10, detail: 'high', cell: 4, colours: 'true' }));`);
      const page = await context.newPage();
      page.on('pageerror', (error) => errors.push(String(error)));
      await page.goto(`${BASE}/forum?device=1`, { waitUntil: 'load', timeout: 90_000 });
      await page.waitForSelector('[data-device-shelf]', { timeout: 60_000 });
      await sleep(5000);
      const read = () => page.evaluate(() => { const shelf = document.querySelector('[data-device-shelf]'), text = (at) => document.querySelector(at)?.innerText.replace(/\s+/g, ' ') ?? '', all = document.body.innerText; return { state: shelf?.dataset.deviceState, where: Number(shelf?.dataset.deviceWhere), word: text('[data-device-word]'), says: text('[data-device-says]').slice(0, 130), heart: all.match(/([\d,.]+) LY TO THE HEART/)?.[1] ?? null, time: all.match(/TIME (\d\d:\d\d)/)?.[1] ?? null }; });
      const shot = (name) => page.screenshot({ path: path.join(SHOTS, `live-${i + 1}-${name}.png`) });
      const press = (key) => page.locator(`[data-sandbox-key="${key}"]`).click({ timeout: 15_000 });
      if (place !== null) {
        const box = await page.locator('[data-sandbox-phase]', { hasText: 'FRICTION' }).first().boundingBox();
        await page.mouse.click(box.x + box.width * place, box.y + box.height / 2);
        await sleep(3000);
      }
      const opened = await read();
      await press('device-find'); await sleep(8000);
      const found = await read(); await shot('found');
      await press('device-seal'); await sleep(6000);
      const held = await read(); await shot('protected');
      const good = found.heart !== null && held.state === 'sealed' && held.where === 1 && held.heart === found.heart;
      if (!good) red += 1;
      suns.add(held.says.match(/[A-Z]+-\d+/)?.[0]);
      console.log(`${good ? 'ok ' : 'RED'} sun ${i + 1}: opened at ${opened.time}; found ${JSON.stringify(found)}; protected ${JSON.stringify(held)}`);
      if (i === PLACES.length - 1) {
        await press('device-outlast');
        for (const [name, wait] of [['black', 20_000], ['opening', 13_000], ['next-suns', 29_000]]) { await sleep(wait); await shot(name); console.log(`    ${name}: ${JSON.stringify(await read())}`); }
        const end = await read();
        if (end.where !== 2 || !/OUTLASTED 1 END/.test(end.says)) { red += 1; console.log('RED it did not outlast the end'); }
      }
      await context.close();
    }
    console.log(`suns: ${[...suns].join(', ')}; page errors: ${errors.length === 0 ? 'none' : errors.join(' | ')}; ${red === 0 && suns.size === PLACES.length && errors.length === 0 ? 'GREEN' : 'NOT GREEN'}`);
  } finally { await browser.close(); }
})().catch((error) => { console.error(error); process.exit(1); });
