/* eslint-disable */
/* DOES THE HAND TURN IT EVERY TIME? The whole dragged three times with rests between: how much of the picture changed while the hand went, and what lay under the pointer as it was pressed. Through Temp/run-mock-drive.cjs (page.cjs). [--card on a real one] */
'use strict';
const { chromium } = require('playwright-core'), { findChrome } = require('../../scripts/browser.cjs'), sharp = require('sharp');
const opt = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : process.argv[i + 1]; }, card = process.argv.includes('--card');
(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), args: card ? ['--ignore-gpu-blocklist', '--enable-gpu', '--no-sandbox', '--mute-audio', '--hide-scrollbars'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars'] });
  const context = await browser.newContext({ viewport: { width: 2400, height: 1292 }, deviceScaleFactor: 1 });
  await context.addInitScript(() => { localStorage.setItem('debaser.site.backdrop.v3', 'cyclical'); localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify({ _d: 4, minutes: 60, detail: 'high', cell: 4, colours: 'true' })); localStorage.setItem('debaser.site.theme.v3', 'signal'); });
  await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
  const page = await context.newPage(), wait = (ms) => page.waitForTimeout(ms);
  await page.goto(`${opt('base')}/forum?truemap=674&whole=1`, { waitUntil: 'load', timeout: 120_000 });
  await page.waitForSelector('[data-cyclical-clock]', { timeout: 60_000 });
  await page.evaluate(() => document.documentElement.setAttribute('data-site-hidden', 'on'));
  await wait(3000); await page.mouse.move(1200, 607); await page.keyboard.press('w'); await wait(2500);
  const line = () => page.evaluate(() => document.querySelector('[data-cyclical-whole]')?.textContent ?? '');
  for (let i = 0; i < 9; i += 1) { await page.mouse.wheel(0, 100); await wait(260); }
  for (let i = 0; i < 400 && !/ENTIRE/.test(await line()); i += 1) await wait(300);
  await wait(3000); console.log('TWICE ', await line());
  const sky = async () => (await sharp(await page.screenshot()).extract({ left: 500, top: 100, width: 1400, height: 850 }).greyscale().raw().toBuffer());
  const change = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 16) if (Math.abs(a[i] - b[i]) > 24) n += 1; return ((1600 * n) / a.length).toFixed(1); };
  let red = 0;
  for (let n = 1; n <= 4; n += 1) {
    await page.mouse.move(1200, 607); await wait(300);
    const under = await page.evaluate(() => { const out = []; for (let e = document.elementFromPoint(1200, 607); e; e = e.parentElement) out.push(e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + [...e.attributes].filter((a) => a.name.startsWith('data-')).map((a) => `[${a.name}]`).join('') + (typeof e.className === 'string' && e.className ? '.' + e.className.split(' ').slice(0, 3).join('.') : '')); return out.slice(0, 4).join(' < '); });
    const before = await sky(), still = change(before, (await wait(1000), await sky()));
    await page.mouse.down(); for (let i = 1; i <= 120; i += 1) { await page.mouse.move(1200 + i * 3, 607 + i); await wait(12); } const after = await sky(); await page.mouse.up();
    const turned = change(before, after), ok = Number(turned) > Number(still) + 3; if (!ok) red += 1;
    console.log(`TWICE  ${ok ? 'ok  ' : 'RED '} press ${n}: ${turned} in 100 of the sky changed under the hand, ${still} by themselves in a second; under the pointer: ${under}`);
    await wait(n === 2 ? 500 : 5000);
  }
  await browser.close(); process.exit(red ? 1 : 0);
})().catch((e) => { console.log('FAIL', e.stack?.slice(0, 600)); process.exit(1); });
