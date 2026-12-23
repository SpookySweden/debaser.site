/*
 * The site as it is BUILT (the packer throws away and folds code a dev server keeps), its switch on: one stay through a galaxy's end and the turn, by the wheel and
 * a moved clock alone, nothing patched. `npm run build` and `npx next start -p <port>` first, in a copy with `OPENING_INSIDE.on` true.
 *   node Temp/OPENING-INSIDE/built.cjs http://localhost:<port> <folder>
 */
'use strict';
const { chromium } = require('playwright-core');
const [, , base, out] = process.argv;
const LENGTH = 600_000;
const EPOCH = Date.UTC(2026, 11, 5);
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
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
  await page.screenshot({ path: `${out}/built-00-out.png` });
  console.log('corner:', await page.evaluate(() => (document.querySelector('.cyclical-readout-label')?.innerText ?? '').replace(/\n/g, ' | ').slice(0, 160)));
  await to(0.99);
  await page.mouse.move(5, 5);
  await sleep(6000 + 0.0011 * LENGTH);
  await page.screenshot({ path: `${out}/five-0-rush.png` });
  await sleep(14000);
  for (const [name, f] of [['1-0m32', 0.0533], ['2-0m44', 0.0733], ['3-0m51', 0.0851], ['4-1m00', 0.1], ['5-1m40', 0.1667], ['6-2m25', 0.2417]]) {
    await to(f - 4000 / LENGTH);
    await sleep(4000);
    await page.screenshot({ path: `${out}/five-${name}.png` });
    console.log(`${name}:`, await words(), (((Date.now() + by - EPOCH) / LENGTH) % 1).toFixed(4), 'crash marks', await page.evaluate(() => document.querySelectorAll('[data-crash-mark]').length));
  }
  console.log('last corner:', await page.evaluate(() => (document.querySelector('.cyclical-readout-label')?.innerText ?? '').replace(/\n/g, ' | ').slice(0, 260)));
  console.log(errors.length ? 'RED errors:' : 'ok errors:', JSON.stringify(errors));
  if (errors.length) process.exitCode = 1;
  await browser.close();
})().catch((error) => { console.error(error); process.exit(1); });
