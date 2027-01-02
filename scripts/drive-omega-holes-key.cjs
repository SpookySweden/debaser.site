#!/usr/bin/env node
/**
 * THE NEW BLACK HOLES BY THEIR ADDRESS (`?holes=1`, `app/lib/backdrops/cyclical/one-hole-switch.ts`), in a real browser. Nothing live.
 *
 *   node Temp/run-mock-drive.cjs scripts/drive-omega-holes-key.cjs --built [--shots Temp/shots]
 *
 * Four visits to the whole map: without an address, with `?holes=1`, with `?truemap=674`, and with both. By the solid rings on the picture (cells close by one another, where the web's specks stand loose) and by the corner's line:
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
    // (Cells of 4 px, without the panels and the corner's line: lit, and six or more of their eight neighbours lit too. The web's specks stand loose, a ring is solid: measured 438 without and 1538 with, on the true map 128 and 534.)
    const solid = await page.evaluate(async (url) => {
      const image = await createImageBitmap(await (await fetch(url)).blob()), pen = new OffscreenCanvas(image.width, image.height).getContext('2d'), [W, H] = [image.width >> 2, image.height >> 2], lit = new Uint8Array(W * H);
      pen.drawImage(image, 0, 0);
      const { data } = pen.getImageData(0, 0, image.width, image.height);
      for (let y = 27; y < H - 75; y += 1) for (let x = 1; x < W - 40; x += 1) { const k = ((y * 4 + 2) * image.width + x * 4 + 2) * 4; if (!(x < 153 && y > H - 73) && data[k] + data[k + 1] + data[k + 2] > 150) lit[y * W + x] = 1; }
      let n = 0;
      for (let y = 28; y < H - 76; y += 1) for (let x = 2; x < W - 41; x += 1) { if (!lit[y * W + x]) continue; let round = -1; for (let j = -1; j < 2; j += 1) for (let i = -1; i < 2; i += 1) round += lit[(y + j) * W + x + i]; if (round >= 6) n += 1; }
      return n;
    }, `data:image/png;base64,${shot.toString('base64')}`);
    await context.close();
    return { solid, line };
  };
  const none = await visit(''), holes = await visit('?holes=1'), map = await visit('?truemap=674'), both = await visit('?truemap=674&holes=1'), kept = await visit('?holes=1', { let_go: true });
  console.log(`    solid cells: without ${none.solid}, holes ${holes.solid}, true map ${map.solid}, both ${both.solid}, let go ${kept.solid}`);
  await claim('1 without the address', () => { assert.equal(none.line, null, `the corner says: ${none.line}`); return `${none.solid} solid cells, no line`; });
  await claim('2 with ?holes=1', () => { assert.ok(holes.solid > 2 * none.solid, `${holes.solid} solid cells against ${none.solid} without: no rings`); assert.ok(holes.line?.startsWith('NEW BLACK HOLES'), `the corner says: ${holes.line}`); return `${holes.solid} solid cells; ${holes.line}`; });
  await claim('3 the true map alone', () => { assert.ok(map.line?.startsWith('TRUE MAP') && !map.line.includes('NEW BLACK HOLES'), `the corner says: ${map.line}`); return `${map.solid} solid cells, its own line`; });
  await claim('4 both', () => { assert.ok(both.solid > 2 * map.solid, `${both.solid} solid cells against ${map.solid} with the true map alone: no rings`); assert.ok(both.line?.startsWith('TRUE MAP') && both.line.includes('NEW BLACK HOLES'), `the corner says: ${both.line}`); return `${both.solid} solid cells, one line, the true map first`; });
  await claim('5 the address let go', () => { assert.ok(kept.solid > 2 * none.solid && kept.line !== null, `${kept.solid} solid cells, line ${kept.line}`); return 'the tab keeps them'; });
  await browser.close();
  if (errors.length) { red += 1; console.log(`RED the page threw: ${errors[0]}`); }
  console.log(red ? 'RED' : 'GREEN');
  process.exit(red ? 1 : 0);
})().catch((error) => { console.error(error); process.exit(1); });
