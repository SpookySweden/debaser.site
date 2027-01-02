#!/usr/bin/env node
/**
 * LIFE SEEN FROM AFAR by its address (`?life=1`, `app/lib/backdrops/cyclical/life-switch.ts`), in a real browser on mock data. Nothing live. (Into a galaxy by THE DEVICE's FIND ONE.)
 *
 *   node Temp/run-mock-drive.cjs scripts/drive-omega-life-key.cjs --built [--shots Temp/shots]
 *
 *   1 without it no key and no word of life   2 with it the corner counts the worlds and has LIFE's key   3 the sun under the pointer says how many of its worlds live   4 the key takes the marks off and brings them back   5 loaded again it is there still   6 no page error
 */
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');
const opt = (name, or) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : or);
const BASE = opt('--base', 'http://localhost:3000'), SHOTS = opt('--shots', null), sleep = (ms) => new Promise((done) => setTimeout(done, ms));
setTimeout(() => { console.error('stopped at its 8-minute limit'); process.exit(3); }, 8 * 60_000).unref();
/** Universe 3950, two fifths through a cycle of ten minutes: galaxies alight everywhere. */
const MOMENT = Date.UTC(2026, 11, 5) + 3950.4 * 600_000;
(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars'] }), errors = [];
  let red = 0;
  const claim = async (name, body) => { try { console.log(`ok  ${name}: ${await body()}`); } catch (error) { red += 1; console.log(`RED ${name}: ${String(error.message).split('\n')[0]}`); } };
  const context = await browser.newContext({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 }), by = MOMENT - Date.now(), late = `;{ const real = Date.now.bind(Date); Date.now = () => real() + ${by}; }\n`;
  await context.addInitScript(`${late}localStorage.setItem('debaser.site.backdrop.v3', 'cyclical'); localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify({ _d: 4, minutes: 10, detail: 'medium', cell: 4, colours: 'true' })); localStorage.setItem('debaser.site.theme.v3', 'signal');`);
  await context.route(/\/_next\/.*\.js(\?|$)/, async (route) => { const answer = await route.fetch(); await route.fulfill({ response: answer, body: `;if (typeof document === 'undefined' && !self.__late) { self.__late = true; ${late} }\n${await answer.text()}` }); });
  await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
  const inGalaxy = async (search) => {
    const page = await context.newPage();
    page.on('pageerror', (error) => errors.push(`${search}: ${error}`));
    page.on('console', (message) => { if (/sky's thread/.test(message.text())) errors.push(message.text()); });
    await page.goto(`${BASE}/forum${search}`, { waitUntil: 'load', timeout: 120_000 });
    await page.waitForSelector('[data-device-shelf]', { timeout: 60_000 });
    await sleep(5000);
    await page.evaluate(() => document.querySelector('[data-sandbox-key="device-find"]').click());
    await page.waitForFunction(() => /LY TO THE HEART/.test(document.body.innerText), null, { timeout: 40_000 });
    await sleep(4000);
    return page;
  };
  const shot = async (page, name) => { if (SHOTS !== null) { fs.mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: path.join(SHOTS, `life-${name}.png`) }); } };
  const line = (page) => page.evaluate(() => document.querySelector('[data-cyclical-life]')?.textContent ?? null);
  const plain = await inGalaxy('?device=1');
  await claim('1 without the address', async () => { assert.equal(await line(plain), null); assert.equal(await plain.locator('[data-omega-life-key]').count(), 0); await shot(plain, '1-without'); return 'no key and no word of life'; });
  await plain.close();
  let page = await inGalaxy('?device=1&life=1');
  await claim('2 with ?life=1', async () => { const said = await line(page); await shot(page, '2-marked'); assert.match(said ?? '', /^LIFE: .*\d+ GREEN.* · OF \d+ WORLDS HERE$/); assert.equal(await page.locator('[data-omega-life-key]').count(), 1); return said; });
  await claim('3 under the pointer', async () => {
    await page.mouse.move(798, 402); await sleep(600); await page.mouse.move(800, 400); await sleep(1500);
    const said = await page.evaluate(() => document.body.innerText.match(/[^\n]*· SUN ·[^\n]*/)?.[0] ?? null);
    await shot(page, '3-hover');
    assert.match(said ?? '', /\d (GREEN|STIRRING|WHERE LIFE IS OVER)/);
    return said;
  });
  await claim('3b a world under the pointer', async () => {
    // (Where its worlds stand just now nobody has told the drive: looked for, ring by ring round the sun.)
    const seen = new Map();
    for (let r = 16; r <= 330 && seen.size < 3; r += 9) for (let n = 0, many = Math.max(8, Math.round(r / 5)); n < many && seen.size < 3; n += 1) {
      const a = (2 * Math.PI * n) / many, x = 800 + r * Math.cos(a), y = 400 + r * Math.sin(a);
      if (y < 200 || y > 690) continue;
      await page.mouse.move(x, y); await sleep(45);
      const said = await page.evaluate(() => document.querySelector('[data-cyclical-label]')?.innerText ?? '');
      if (/ PLANET /.test(said) && !seen.has(said)) { seen.set(said, 1); if (seen.size === 1) { await sleep(300); await shot(page, '3b-world'); } }
    }
    assert.ok(seen.size > 0, 'no world found under the pointer');
    for (const said of seen.keys()) assert.match(said, /(GREEN FOR|BARE: |LIFE STIRS: |LIFE IS OVER: )/);
    return [...seen.keys()].join(' || ');
  });
  await claim('4 the key', async () => {
    const key = page.locator('[data-omega-life-key]');
    assert.equal(await key.getAttribute('aria-pressed'), 'true');
    await key.click(); await sleep(1500);
    assert.equal(await key.getAttribute('aria-pressed'), 'false');
    await shot(page, '4-plain');
    assert.ok((await line(page)) !== null);
    await key.click(); await sleep(1200);
    assert.equal(await key.getAttribute('aria-pressed'), 'true');
    return 'off, and on again; the words stay';
  });
  await page.close();
  page = await inGalaxy('?device=1&life=1');
  await claim('5 loaded again', async () => { const said = await line(page); assert.match(said ?? '', /^LIFE: /); return said; });
  await claim('6 nothing broke', () => { assert.deepEqual(errors, []); return 'no page error'; });
  await browser.close();
  console.log(red ? 'RED' : 'GREEN');
  process.exit(red ? 1 : 0);
})().catch((error) => { console.error(error); process.exit(1); });
