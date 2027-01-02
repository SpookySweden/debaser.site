#!/usr/bin/env node
/**
 * THE NEW BLACK HOLES BY THEIR ADDRESS (`?holes=1`, `app/lib/backdrops/cyclical/one-hole-switch.ts`), in a real browser. Nothing live.
 *
 *   node Temp/run-mock-drive.cjs scripts/drive-omega-holes-key.cjs --built [--shots Temp/shots]
 *
 * Four visits to the whole map: without an address, with `?holes=1`, with `?truemap=674`, and with both. By the glow of the rings' heat on the picture (orange to gold, which nothing else on the map has so much of) and by the corner's line:
 *   1 without the address no ring and no line   2 with it rings, and a line that says so   3 the true map alone: its line, and no ring   4 both: rings, and one line, the true map first
 *   5 the address let go within the page, the tab keeps them; a new tab without it has none
 */
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');
const opt = (name, or) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : or);
const BASE = opt('--base', 'http://localhost:3000'), SHOTS = opt('--shots', null), sleep = (ms) => new Promise((done) => setTimeout(done, ms));
// (Universe 3950, minute 34 of its hour: many holes, well fed. The true map's tab keeps a clock of its own.)
const MOMENT = Date.UTC(2026, 11, 5) + (3950 + 34 / 60) * 600_000;
(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars'] }), errors = [];
  let red = 0;
  const claim = async (name, body) => { try { console.log(`ok  ${name}: ${await body()}`); } catch (error) { red += 1; console.log(`RED ${name}: ${String(error.message).split('\n')[0]}`); } };
  const visit = async (search, { let_go = false } = {}) => {
    const context = await browser.newContext({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 }), by = MOMENT - Date.now(), late = `;{ const real = Date.now.bind(Date); Date.now = () => real() + ${by}; }\n`;
    await context.addInitScript(`${late}localStorage.setItem('debaser.site.backdrop.v3', 'cyclical'); localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify({ _d: 4, minutes: 10, detail: 'high', cell: 4, colours: 'true' })); localStorage.setItem('debaser.site.theme.v3', 'signal');`);
    // (The sky's thread has a clock of its own: moved on the same way. In the page itself this must not be done twice.)
    await context.route(/\/_next\/.*\.js(\?|$)/, async (route) => { const answer = await route.fetch(); await route.fulfill({ response: answer, body: `;if (typeof document === 'undefined' && !self.__late) { self.__late = true; ${late} }\n${await answer.text()}` }); });
    await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
    const page = await context.newPage();
    page.on('pageerror', (error) => errors.push(`${search}: ${error}`));
    await page.goto(`${BASE}/forum${search}`, { waitUntil: 'load', timeout: 120_000 });
    await page.waitForSelector('.backdrop-canvas', { timeout: 60_000 });
    await page.waitForFunction(() => document.documentElement.getAttribute('data-gate') !== 'up', null, { timeout: 30_000 }).catch(() => {});
    if (let_go) { await page.evaluate(() => history.replaceState(null, '', '/forum')); await page.setViewportSize({ width: 1500, height: 840 }); }
    await page.evaluate(() => document.documentElement.setAttribute('data-site-hidden', 'on'));
    await sleep(9000);
    const line = await page.evaluate(() => [...document.querySelectorAll('p.fixed')].map((p) => p.textContent).find((text) => /TRUE MAP|BLACK HOLES/.test(text ?? '')) ?? null), shot = await page.screenshot();
    if (SHOTS !== null) { fs.mkdirSync(SHOTS, { recursive: true }); fs.writeFileSync(path.join(SHOTS, `holes${(search || '-none').replace(/\W+/g, '-')}${let_go ? '-let-go' : ''}.png`), shot); }
    const hot = await page.evaluate(async (url) => { const image = await createImageBitmap(await (await fetch(url)).blob()), canvas = new OffscreenCanvas(image.width, image.height), pen = canvas.getContext('2d'); pen.drawImage(image, 0, 0); const { data } = pen.getImageData(0, 0, image.width, image.height); let n = 0; for (let y = 120; y < image.height - 60; y += 1) for (let x = 0; x < image.width; x += 1) { const k = (y * image.width + x) * 4, [r, g, b] = [data[k], data[k + 1], data[k + 2]]; if (r > 170 && g > 60 && g < 215 && b < 100 && r - b > 110) n += 1; } return n; }, `data:image/png;base64,${shot.toString('base64')}`);
    await context.close();
    return { hot, line };
  };
  const none = await visit(''), holes = await visit('?holes=1'), map = await visit('?truemap=674'), both = await visit('?truemap=674&holes=1'), kept = await visit('?holes=1', { let_go: true });
  console.log(`    hot pixels: without ${none.hot}, holes ${holes.hot}, true map ${map.hot}, both ${both.hot}, let go ${kept.hot}`);
  await claim('1 without the address', () => { assert.equal(none.line, null, `the corner says: ${none.line}`); return `${none.hot} hot pixels, no line`; });
  await claim('2 with ?holes=1', () => { assert.ok(holes.hot > 400 && holes.hot > 4 * none.hot, `${holes.hot} hot pixels against ${none.hot} without: no rings`); assert.ok(holes.line?.startsWith('NEW BLACK HOLES'), `the corner says: ${holes.line}`); return `${holes.hot} hot pixels; ${holes.line}`; });
  await claim('3 the true map alone', () => { assert.ok(map.line?.startsWith('TRUE MAP') && !map.line.includes('BLACK HOLES, TO LOOK AT'), `the corner says: ${map.line}`); return `${map.hot} hot pixels, its own line`; });
  await claim('4 both', () => { assert.ok(both.hot > 400 && both.hot > 4 * map.hot, `${both.hot} hot pixels against ${map.hot} with the true map alone: no rings`); assert.ok(both.line?.startsWith('TRUE MAP') && both.line.includes('NEW BLACK HOLES'), `the corner says: ${both.line}`); return `${both.hot} hot pixels, one line, the true map first`; });
  await claim('5 the address let go', () => { assert.ok(kept.hot > 300 && kept.line !== null, `${kept.hot} hot pixels, line ${kept.line}`); return 'the tab keeps them'; });
  await browser.close();
  if (errors.length) { red += 1; console.log(`RED the page threw: ${errors[0]}`); }
  console.log(red ? 'RED' : 'GREEN');
  process.exit(red ? 1 : 0);
})().catch((error) => { console.error(error); process.exit(1); });
