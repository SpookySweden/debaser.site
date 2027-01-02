#!/usr/bin/env node
/**
 * THE ENDING BY ITS ADDRESS (`?ending=1`, `app/lib/backdrops/cyclical/ending-switch.ts`), in a real browser, the whole ending at CYCLE 10. Nothing live.
 *
 *   node Temp/run-mock-drive.cjs scripts/drive-omega-ending-key.cjs --built [--shots Temp/shots] [--whole] [--with holes=1]
 *
 * One visit without the address, one with it. By the picture and by the corner's line:
 *   1 without it no line   2 with it one short line, and the tab opens just before the turn   3 the web is there at first and still at 47:00, and is gone by POINT B
 *   4 the dark comes in from ONE side: one third of the picture is empty while the other is not, and it grows   5 the page throws nothing, and the sky never stands still
 */
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');
const opt = (name, or) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : or);
const BASE = opt('--base', 'http://localhost:3000'), SHOTS = opt('--shots', null), WHOLE = process.argv.includes('--whole'), WITH = opt('--with', ''), sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const SAYS = 'THE ENDING';
(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars'] }), errors = [];
  let red = 0;
  const claim = async (name, body) => { try { console.log(`ok  ${name}: ${await body()}`); } catch (error) { red += 1; console.log(`RED ${name}: ${String(error.message).split('\n')[0]}`); } };
  const open = async (search) => {
    const context = await browser.newContext({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 });
    await context.addInitScript("localStorage.setItem('debaser.site.backdrop.v3', 'cyclical'); localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify({ _d: 4, minutes: 10, detail: 'high', cell: 4, colours: 'true' }));");
    await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
    const page = await context.newPage();
    page.on('pageerror', (error) => errors.push(`${search}: ${error}`));
    await page.goto(`${BASE}/forum${search}`, { waitUntil: 'load', timeout: 120_000 });
    const from = Date.now();
    await page.waitForSelector('.backdrop-canvas', { timeout: 60_000 });
    await page.waitForFunction(() => document.documentElement.getAttribute('data-gate') !== 'up', null, { timeout: 30_000 }).catch(() => {});
    await page.evaluate(() => document.documentElement.setAttribute('data-site-hidden', 'on'));
    return { context, page, from };
  };
  /** Of the picture: lit cells, and the largest round place without one (its half width in cells), away from the panels. */
  const look = async (page, name) => {
    const shot = await page.screenshot();
    if (SHOTS !== null) { fs.mkdirSync(SHOTS, { recursive: true }); fs.writeFileSync(path.join(SHOTS, `${name}.png`), shot); }
    return page.evaluate(async (url) => {
      const image = await createImageBitmap(await (await fetch(url)).blob()), pen = new OffscreenCanvas(image.width, image.height).getContext('2d'), [W, H] = [image.width >> 2, image.height >> 2], lit = new Uint8Array(W * H);
      pen.drawImage(image, 0, 0);
      const { data } = pen.getImageData(0, 0, image.width, image.height);
      let n = 0;
      const [x0, x1, y0, y1] = [2, W - 41, 28, H - 76];
      for (let y = y0; y < y1; y += 1) for (let x = x0; x < x1; x += 1) { const k = ((y * 4 + 2) * image.width + x * 4 + 2) * 4; if (data[k] + data[k + 1] + data[k + 2] > 90) { lit[y * W + x] = 1; n += 1; } }
      // (The dark has no light and no line, and on the page the empty sky is as black: so what is counted is squares of 10 by 10 cells with nothing lit in them. Among the web hardly any is.)
      let [black, squares] = [0, 0];
      const thirds = [0, 0, 0], of = [0, 0, 0];
      for (let y = y0; y + 10 <= y1; y += 10) for (let x = x0; x + 10 <= x1; x += 10) { let some = 0; for (let b = 0; b < 10; b += 1) for (let a = 0; a < 10; a += 1) some += lit[(y + b) * W + x + a]; squares += 1; const third = Math.min(2, Math.floor((3 * (x - x0)) / (x1 - x0))); of[third] += 1; if (some === 0) { black += 1; thirds[third] += 1; } }
      let hole = 0;
      for (let y = y0; y < y1; y += 4) for (let x = x0; x < x1; x += 4) {
        let r = hole + 1;
        for (;; r += 1) { if (x - r < x0 || x + r >= x1 || y - r < y0 || y + r >= y1) break; let clear = true; for (let a = 0; clear && a < 48; a += 1) { const px = Math.round(x + r * Math.cos((a * Math.PI) / 24)), py = Math.round(y + r * Math.sin((a * Math.PI) / 24)); if (lit[py * W + px]) clear = false; } if (!clear) break; }
        // (Empty to its middle, not only along its rim.)
        if (r - 1 > hole) { let inside = 0; for (let b = -r + 1; b < r; b += 1) for (let a = -r + 1; a < r; a += 1) if (a * a + b * b < (r - 1) ** 2) inside += lit[(y + b) * W + x + a]; if (inside === 0) hole = r - 1; }
      }
      return { lit: n, hole, black: (100 * black) / squares, thirds: thirds.map((n, k) => Math.round((100 * n) / of[k])) };
    }, `data:image/png;base64,${shot.toString('base64')}`);
  };
  const words = (page) => page.evaluate((says) => [...document.querySelectorAll('p.fixed')].map((p) => p.textContent).find((text) => text?.includes(says)) ?? null, SAYS);

  const none = await open('');
  await sleep(6000);
  const noLine = await words(none.page);
  await none.context.close();
  await claim('1 without the address', () => { assert.equal(noLine, null, `the corner says: ${noLine}`); return 'no line'; });

  const { context, page, from } = await open(`?ending=1${WITH ? `&${WITH}` : ''}`);
  if (WHOLE) { await page.mouse.move(900, 450); for (let k = 0; k < 8; k += 1) { await page.mouse.wheel(0, 240); await sleep(150); } }
  await sleep(4000);
  const line = await words(page);
  await claim('2 with ?ending=1', () => { assert.ok(line === 'THE ENDING: ALL FALLS INTO ONE DARK', `the corner says: ${line}`); return line; });
  // (At CYCLE 10 a minute of the hour is ten seconds; the tab opened at 35:30.)
  const at = {}, minute = () => 35.5 + (Date.now() - from) / 10_000;
  let [same, before] = [0, ''];
  for (const m of [36.5, 38, 40, 42, 44, 45, 46, 47, 48, 49, 50, 50.5, 51.5]) {
    await sleep(Math.max(0, (m - minute()) * 10_000));
    at[m] = await look(page, `ending-${String(Math.floor(m))}-${String(Math.round((m % 1) * 60)).padStart(2, '0')}${WHOLE ? '-whole' : ''}${WITH ? `-${WITH.replace(/\W+/g, '-')}` : ''}`);
    const now = `${at[m].lit}/${at[m].hole}`;
    if (now === before) same += 1;
    before = now;
    console.log(`    ${m.toFixed(1)}: ${at[m].lit} lit cells, ${at[m].black.toFixed(1)} in 100 of its squares empty, by thirds from the left ${at[m].thirds.join(', ')}`);
  }
  await claim('3 the web stays, then goes', () => { assert.ok(at[36.5].lit > 1500, `${at[36.5].lit} lit cells at first`); assert.ok(at[47].lit > 0.3 * at[36.5].lit && at[51.5].lit < 0.03 * at[36.5].lit, `${at[36.5].lit}, ${at[47].lit}, ${at[51.5].lit} lit cells`); return `${at[36.5].lit}, then ${at[47].lit}, then ${at[51.5].lit}`; });
  await claim('4 one dark from one side', () => {
    const [a, , c] = at[49].thirds, left = a > c, near = (m) => at[m].thirds[left ? 0 : 2], far = (m) => at[m].thirds[left ? 2 : 0], said = [46, 48, 49, 50].map((m) => `${near(m)}/${far(m)}`).join(', ');
    // (From the right it is looked at only as far as the road's words, and so less of what is dark is counted there.)
    assert.ok(near(49) > 60 && near(50) > 85 && far(49) < near(49) - 30 && near(49) > near(46) + 20, `empty squares on the ${left ? 'left' : 'right'} and across from it, in 100, at 46, 48, 49 and 50: ${said}`);
    return `from the ${left ? 'left' : 'right'}; empty there and across from it, in 100, at 46, 48, 49 and 50: ${said}`;
  });
  await claim('5 it goes on', () => { assert.ok(same <= 1, `${same} pictures like the one before`); return 'every look is another'; });
  await context.close();
  await browser.close();
  if (errors.length) { red += 1; console.log(`RED the page threw: ${errors[0]}`); }
  console.log(red ? 'RED' : 'GREEN');
  process.exit(red ? 1 : 0);
})().catch((error) => { console.error(error); process.exit(1); });
