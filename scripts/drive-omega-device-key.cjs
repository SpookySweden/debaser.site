#!/usr/bin/env node
/**
 * THE DEVICE by its address (`?device=1`, `app/lib/backdrops/cyclical/device-switch.ts`), in a real browser on mock data. Nothing live.
 *
 *   node Temp/run-mock-drive.cjs scripts/drive-omega-device-key.cjs --built [--shots Temp/shots]
 *
 *   1 without the address SANDBOX has no such key   2 with it SANDBOX opens with its row   3 FIND ONE, PROTECT: a name, an energy, its clock   4 SEE IT OUTLAST THE END: 45 seconds later another universe, and one is within still
 *   5 the page loaded again: it is kept   6 OUTSIDE and INSIDE   7 LOOK AHEAD   8 LET IT IN, asked twice; and forgotten   9 FIND ONE at a moment without suns   10 no page error, and the sky never fell back to the page
 */
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');
const opt = (name, or) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : or);
const BASE = opt('--base', 'http://localhost:3000'), SHOTS = opt('--shots', null), sleep = (ms) => new Promise((done) => setTimeout(done, ms));
setTimeout(() => { console.error('stopped at its 11-minute limit'); process.exit(3); }, 11 * 60_000).unref();
// (Universe 3950 at a cycle of ten minutes, two fifths through: galaxies alight everywhere.)
const MOMENT = Date.UTC(2026, 11, 5) + 3950.4 * 600_000;
(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars'] }), errors = [];
  let red = 0;
  const claim = async (name, body) => { try { console.log(`ok  ${name}: ${await body()}`); } catch (error) { red += 1; console.log(`RED ${name}: ${String(error.message).split('\n')[0]}`); } };
  const contextAt = async (moment) => {
  const context = await browser.newContext({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 }), by = moment - Date.now(), late = `;{ const real = Date.now.bind(Date); Date.now = () => real() + ${by}; }\n`;
  await context.addInitScript(`${late}localStorage.setItem('debaser.site.backdrop.v3', 'cyclical'); localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify({ _d: 4, minutes: 10, detail: 'medium', cell: 4, colours: 'true' })); localStorage.setItem('debaser.site.theme.v3', 'signal');`);
  // (The sky's thread has a clock of its own: moved on the same way. In the page itself this must not be done twice.)
  await context.route(/\/_next\/.*\.js(\?|$)/, async (route) => { const answer = await route.fetch(); await route.fulfill({ response: answer, body: `;if (typeof document === 'undefined' && !self.__late) { self.__late = true; ${late} }\n${await answer.text()}` }); });
  await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
  return context;
  };
  const context = await contextAt(MOMENT);
  const open = async (search, context_ = context) => {
    const context = context_;
    const page = await context.newPage();
    page.on('pageerror', (error) => errors.push(`${search}: ${error}`));
    page.on('console', (message) => { if (/sky's thread/.test(message.text())) errors.push(message.text()); });
    await page.goto(`${BASE}/forum${search}`, { waitUntil: 'load', timeout: 120_000 });
    await page.waitForSelector('.backdrop-canvas', { timeout: 60_000 });
    await page.waitForFunction(() => document.documentElement.getAttribute('data-gate') !== 'up', null, { timeout: 30_000 }).catch(() => {});
    await sleep(5000);
    return page;
  };
  const shot = async (page, name) => { if (SHOTS !== null) { fs.mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: path.join(SHOTS, `device-${name}.png`) }); } };
  const press = (page, key) => page.evaluate((name) => { const el = document.querySelector(`[data-sandbox-key="${name}"]`); if (el === null) throw new Error(`no key ${name}`); el.click(); }, key);
  const read = (page) => page.evaluate(() => { const shelf = document.querySelector('[data-device-shelf]'); return shelf === null ? null : { state: shelf.dataset.deviceState, where: Number(shelf.dataset.deviceWhere), word: document.querySelector('[data-device-word]')?.textContent, says: document.querySelector('[data-device-says]')?.innerText.replace(/\s+/g, ' '), energy: Number(document.querySelector('[data-device-energy]')?.dataset.deviceEnergy), ends: Number(document.querySelector('[data-device-ends]')?.dataset.deviceEnds), ahead: document.querySelector('[data-device-ahead]')?.innerText ?? null }; });
  const until = async (page, what, ms = 20_000) => { const from = Date.now(); for (;;) { const now = await read(page); if (now !== null && what(now)) return now; if (Date.now() - from > ms) return now; await sleep(400); } };

  const plain = await open('');
  await claim('1 without the address', async () => {
    await plain.evaluate(() => document.querySelector('[data-backdrop-key]')?.click());
    await plain.locator('[data-backdrop-knob="sandbox"]').first().waitFor({ state: 'attached', timeout: 30_000 });
    await plain.evaluate(() => document.querySelector('[data-backdrop-knob="sandbox"]').click());
    await plain.waitForSelector('[data-sandbox-strip]', { timeout: 15_000 });
    assert.equal(await plain.locator('[data-sandbox-key="device"]').count(), 0);
    return 'SANDBOX is as it was';
  });
  await plain.close();

  let page = await open('?device=1');
  await claim('2 with ?device=1', async () => { await page.waitForSelector('[data-device-shelf]', { timeout: 20_000 }); await shot(page, '1-open'); return (await read(page)).word; });
  await claim('3 found and protected', async () => {
    await press(page, 'device-find');
    await sleep(6000);
    await shot(page, '2-found');
    const found = await read(page), heart = () => page.evaluate(() => document.body.innerText.match(/([\d,.]+) LY TO THE HEART/)?.[1] ?? null), before = await heart();
    await press(page, 'device-seal');
    const now = await until(page, (r) => r.state === 'sealed' && r.where === 1);
    await shot(page, '3-sealed');
    assert.equal(now.state, 'sealed', `${found.word} ${now.word}`);
    assert.ok(before !== null && (await heart()) === before, `another sun stands in the middle: ${before} light-years from the heart, then ${await heart()}`);
    assert.ok(now.where === 1 && now.energy > 0 && now.energy <= 1, JSON.stringify(now));
    return now.says;
  });
  await claim('4 it outlasts the end', async () => {
    await press(page, 'device-outlast');
    for (let k = 0; k < 11; k += 1) { await sleep(4500); await shot(page, `4-outlast-${String(k).padStart(2, '0')}`); }
    const now = await until(page, (r) => r.ends >= 1 && r.where === 2, 20_000);
    assert.ok(now.ends === 1 && now.where === 2 && now.energy > 0, JSON.stringify(now));
    return now.says;
  });
  await claim('5 kept in this browser', async () => {
    const was = await read(page);
    await page.close();
    page = await open('?device=1');
    const now = await until(page, (r) => r.state === 'sealed');
    assert.ok(now.state === 'sealed' && Math.abs(now.energy - was.energy) < 0.02, `${JSON.stringify(was)} then ${JSON.stringify(now)}`);
    return now.says;
  });
  await claim('6 inside and outside', async () => {
    await press(page, 'device-in');
    const within = await until(page, (r) => r.where === 1 || r.where === 2);
    await sleep(2000);
    await shot(page, '5-inside');
    await press(page, 'device-out');
    const out = await until(page, (r) => r.where === 0);
    await sleep(4000);
    await shot(page, '6-outside');
    assert.ok(within.where > 0 && out.where === 0, JSON.stringify([within, out]));
    return 'both ways';
  });
  await claim('7 a look ahead', async () => {
    await press(page, 'device-ahead');
    const now = await until(page, (r) => r.where === 3);
    await sleep(3000);
    await shot(page, '7-ahead');
    assert.equal(now.where, 3, JSON.stringify(now));
    assert.match(now.ahead ?? '', /IF NOBODY TOUCHED IT/);
    return now.ahead.replace(/\s+/g, ' ');
  });
  await claim('8 let in, and forgotten', async () => {
    await press(page, 'device-let-go');
    await sleep(500);
    assert.equal((await read(page)).state, 'sealed', 'gone at the first press');
    await press(page, 'device-let-go');
    const now = await until(page, (r) => r.state === 'open');
    await sleep(4000);
    await shot(page, '8-let-in');
    assert.equal(now.state, 'open', JSON.stringify(now));
    const says = (await read(page)).says;
    await press(page, 'device-let-go');
    await sleep(300);
    await press(page, 'device-let-go');
    assert.equal((await until(page, (r) => r.state === 'none')).state, 'none');
    return `${now.word}; ${says}`;
  });
  await claim('9 found at a moment without suns', async () => {
    const late = await open('?device=1', await contextAt(MOMENT + 0.52 * 600_000));
    await press(late, 'device-find');
    const { word } = await until(late, (r) => /MINUTE|ANSWER|DRAG/.test(r.word ?? ''), 30_000);
    await sleep(2000);
    await shot(late, '9-found-late');
    assert.match(word, /THE STRIP WENT TO MINUTE 4/);
    await press(late, 'device-seal');
    assert.equal((await until(late, (r) => r.state === 'sealed')).state, 'sealed');
    await late.close();
    // (And one where suns might still have shone by its minute, and none did: universe 4135 at 5:59, as it was met on the live page.)
    const dim = await open('?device=1', await contextAt(Date.UTC(2026, 11, 5) + 4135.599 * 600_000));
    await press(dim, 'device-find');
    const second = (await until(dim, (r) => /MINUTE|ANSWER|DRAG/.test(r.word ?? ''), 45_000)).word;
    assert.match(second, /THE STRIP WENT TO MINUTE 4/, 'universe 4135 at 5:59');
    await sleep(2000);
    await press(dim, 'device-seal');
    assert.equal((await until(dim, (r) => r.state === 'sealed')).state, 'sealed', 'universe 4135 at 5:59');
    return word;
  });
  await claim('10 nothing broke', () => { assert.deepEqual(errors, []); return 'no page error'; });
  await browser.close();
  console.log(red ? 'RED' : 'GREEN');
  process.exit(red ? 1 : 0);
})().catch((error) => { console.error(error); process.exit(1); });
