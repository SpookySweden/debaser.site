#!/usr/bin/env node
/**
 * One short look at LIFE SEEN FROM AFAR on the live page (`?life=1`), signed out, by the real clock, with a real mouse: nothing faked, nothing written. Under two minutes, from a computer of GitHub's.
 *
 *   node scripts/look-omega-life-live.cjs --base https://debaser.site --shots Temp/shots
 */
const fs = require('node:fs'), path = require('node:path');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');
const opt = (name, or) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : or);
const BASE = opt('--base', 'https://debaser.site'), SHOTS = opt('--shots', 'Temp/shots'), sleep = (ms) => new Promise((done) => setTimeout(done, ms));
setTimeout(() => { console.error('stopped at its two minutes'); process.exit(3); }, 120_000).unref();
(async () => {
  fs.mkdirSync(SHOTS, { recursive: true });
  const browser = await chromium.launch({ executablePath: findChrome(), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars'] }), errors = [];
  let red = 0;
  const say = (good, what) => { if (!good) red += 1; console.log(`${good ? 'ok ' : 'RED'} ${new Date().toISOString().slice(11, 19)}Z ${what}`); };
  try {
    const context = await browser.newContext({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 });
    await context.addInitScript(`localStorage.setItem('debaser.site.backdrop.v3', 'cyclical'); localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify({ _d: 4, minutes: 10, detail: 'high', cell: 4, colours: 'true' }));`);
    const page = await context.newPage();
    page.on('pageerror', (error) => errors.push(String(error)));
    await page.goto(`${BASE}/forum?device=1&life=1`, { waitUntil: 'load', timeout: 45_000 });
    await page.waitForSelector('[data-device-shelf]', { timeout: 30_000 });
    await sleep(3000);
    const shot = (name) => page.screenshot({ path: path.join(SHOTS, `live-life-${name}.png`) });
    const line = () => page.evaluate(() => document.querySelector('[data-cyclical-life]')?.textContent ?? null);
    const box = await page.locator('[data-sandbox-phase]', { hasText: 'FRICTION' }).first().boundingBox();
    await page.mouse.click(box.x + box.width * 0.4, box.y + box.height / 2);
    await sleep(1500);
    await page.locator('[data-sandbox-key="device-find"]').click({ timeout: 10_000 });
    await page.waitForFunction(() => /LY TO THE HEART/.test(document.body.innerText), null, { timeout: 25_000 });
    await sleep(4000);
    const said = await line();
    await shot('1-marked');
    say(/^LIFE: .*GREEN.* WORLDS HERE$/.test(said ?? ''), `the corner: ${said}`);
    await page.mouse.move(798, 402); await sleep(200); await page.mouse.move(800, 400); await sleep(1300);
    const sun = await page.evaluate(() => document.querySelector('[data-cyclical-label]')?.innerText ?? null);
    await shot('2-hover');
    say(/SUN/.test(sun ?? '') && /(GREEN|STIRRING|OVER|NO LIFE)/.test(sun ?? ''), `the sun: ${sun}`);
    await page.locator('[data-omega-life-key]').click({ timeout: 8000 }); await sleep(1400);
    await shot('3-plain');
    say((await page.locator('[data-omega-life-key]').getAttribute('aria-pressed')) === 'false' && (await line()) !== null, 'the key puts the marks away, the words stay');
    say(errors.length === 0, `page errors: ${errors.length === 0 ? 'none' : errors.join(' | ')}`);
  } finally { await browser.close(); }
  console.log(red === 0 ? 'GREEN' : 'RED');
  process.exit(red === 0 ? 0 : 1);
})().catch((error) => { console.error(error); process.exit(1); });
