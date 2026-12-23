/*
 * The site as it is BUILT (the packer throws away and folds code a dev server keeps), its switch on: one stay through a galaxy's end and the turn, by the wheel and
 * a moved clock alone, nothing patched. `npm run build` and `npx next start -p <port>` first, in a copy with `OPENING_INSIDE.on` true.
 *   node Temp/OPENING-INSIDE/built.cjs http://localhost:<port> <folder>
 */
'use strict';
const { chromium } = require('playwright');
const [, , base, out] = process.argv;
const LENGTH = 600_000;
const EPOCH = Date.UTC(2026, 11, 5);
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  let by = (Math.floor((Date.now() - EPOCH) / LENGTH) + 1 + 0.45) * LENGTH - (Date.now() - EPOCH);
  const shift = (ms) => { const real = (globalThis.__real ??= Date.now.bind(Date)); globalThis.__by = ms; Date.now = () => real() + globalThis.__by; };
  await context.addInitScript(shift, by);
  await context.addInitScript(() => { localStorage.setItem('debaser.site.backdrop.v3', 'cyclical'); localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify({ _d: 4, minutes: 10, detail: 'high', cell: 4, colours: 'true' })); localStorage.setItem('debaser.site.theme.v3', 'signal'); });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  page.on('worker', (worker) => worker.evaluate(shift, by).catch(() => {}));
  await page.goto(`${base}/forum`, { waitUntil: 'load' });
  await page.waitForSelector('.backdrop-canvas');
  await page.evaluate(() => document.documentElement.setAttribute('data-site-hidden', 'on'));
  const to = async (f, on = 0) => {
    const now = Date.now() + by - EPOCH;
    by += (Math.floor(now / LENGTH) + on + f) * LENGTH - now;
    for (const each of [page, ...page.workers()]) await each.evaluate(shift, by).catch(() => {});
  };
  const words = () => page.evaluate(() => document.querySelector('[data-cyclical-galaxy]')?.textContent ?? null);
  await sleep(4000);
  await to(0.45);
  await sleep(1500);
  // (Where there is no galaxy to go into: all the way out, and in again somewhere else.)
  for (const [x, y] of [[700, 380], [500, 300], [860, 420], [420, 460], [760, 240]]) {
    await page.mouse.move(x, y);
    for (let n = 0; n < 45 && (await words()) === null; n += 1) { await page.mouse.wheel(0, -100); await sleep(120); }
    if ((await words()) !== null) break;
    for (let n = 0; n < 45; n += 1) { await page.mouse.wheel(0, 100); await sleep(30); }
    await sleep(1500);
  }
  if ((await words()) === null) throw new Error('no galaxy found to go into');
  console.log('in:', await words());
  await to(0.853);
  await sleep(6500);
  console.log('put out:', await words());
  await to(0.99);
  await sleep(6000 + 0.0011 * LENGTH);
  for (const name of ['rush', 'colour']) {
    await page.screenshot({ path: `${out}/built-${name}.png` });
    console.log(`${name}:`, await words(), (((Date.now() + by - EPOCH) / LENGTH) % 1).toFixed(4));
    await sleep(9000);
  }
  console.log('errors:', JSON.stringify(errors));
  await browser.close();
})().catch((error) => { console.error(error); process.exit(1); });
