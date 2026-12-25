/*
 * The block ridden on a page, as a visitor does: the whole universe, a turn, a rest, more let in, home. Pictures: Temp/shots/<name>-*.png.
 *   node Temp/run-mock-drive.cjs Temp/BLOCK/ride.cjs    a page of our own, built here
 *   node Temp/BLOCK/ride.cjs [--look plain|his|both] [--url https://debaser.site/forum?block=1] [--name ride]
 * `his`: 2400 by 1290, CYCLE 10, DETAIL HIGH. The live site only through heavy-step's --live, once, and seldom.
 */
'use strict';
const fs = require('node:fs');
const { chromium } = require('playwright-core');

const opt = (name, fallback) => (process.argv.includes(`--${name}`) ? process.argv[process.argv.indexOf(`--${name}`) + 1] : fallback);
const base = opt('base', null);
const url = base === null ? opt('url', 'https://debaser.site/forum?block=1') : `${base}/forum?block=1`;
// (On a page of our own the clock is set to 45 in 100 of a cycle: a moment it can turn at.)
const EPOCH = Date.UTC(2026, 11, 5);
const clockBy = (minutes) => (base === null ? 0 : EPOCH + (Math.floor((Date.now() - EPOCH) / (minutes * 60_000)) + 1.42) * minutes * 60_000 - Date.now());
const shift = (by) => {
  const real = Date.now.bind(Date);
  Date.now = () => real() + by;
};
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome'].find((file) => fs.existsSync(file)) ?? require('../../scripts/browser.cjs').findChrome();

async function ride(look) {
  const his = look === 'his';
  const name = `${opt('name', 'ride')}-${look}`;
  const browser = await chromium.launch({ executablePath: EDGE, args: ['--hide-scrollbars'] });
  try {
    const context = await browser.newContext({ viewport: his ? { width: 2400, height: 1290 } : { width: 1920, height: 1080 } });
    await context.addInitScript((mine) => {
      localStorage.setItem('debaser.site.backdrop.v3', 'cyclical'); // (A visitor's own first look is STARFIELDPLUS, and the block then says one line only: seen 24 December.)
      if (mine) {
        localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify({ _d: 4, minutes: 10, detail: 'high' }));
      }
    }, his);
    const by = clockBy(his ? 10 : 60);
    if (by !== 0) {
      await context.addInitScript(shift, by);
      await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
    }
    const page = await context.newPage();
    page.on('worker', (worker) => by !== 0 && worker.evaluate(shift, by).catch(() => {}));
    const errors = [];
    page.on('pageerror', (error) => errors.push(String(error).slice(0, 200)));
    await page.goto(url, { waitUntil: 'load', timeout: 40_000 });
    fs.mkdirSync('Temp/shots', { recursive: true });
    const words = () => page.evaluate(() => document.querySelector('[data-block-words]')?.innerText.replace(/\n/g, ' / ') ?? document.querySelector('[data-omega-block]')?.innerText ?? 'NO STRIP');
    let n = 0;
    const shot = async (what) => {
      const file = `Temp/shots/${name}-${String((n += 1)).padStart(2, '0')}-${what}.png`;
      await page.screenshot({ path: file });
      console.log(`${file}  ${await words()}`);
    };
    const wait = (ms) => page.waitForTimeout(ms);
    await wait(3000);
    await shot('arrive');
    console.log(await page.evaluate(() => JSON.stringify({ backdrop: localStorage.getItem('debaser.site.backdrop.v3'), kept: localStorage.getItem('debaser.site.backdrop.cyclical.v1') })));
    await page.waitForFunction(() => /YOUR MAP|TURN/.test(document.querySelector('[data-block-words]')?.innerText ?? '') && !/AGAIN|JUST NOW/.test(document.querySelector('[data-block-words]')?.innerText ?? ''), null, { timeout: 30_000 }).catch(() => console.log('it did not say it could turn'));
    await shot('map');
    await page.mouse.move(1000, 500);
    await page.keyboard.down('t');
    for (let k = 0; k < 4; k += 1) {
      await wait(base === null ? 350 : 700);
      await shot('turning');
    }
    await page.keyboard.up('t');
    await wait(base === null ? 1500 : 5000);
    await shot('rest');
    // Into a galaxy one sees: a click, and a roll.
    await page.mouse.click(1000, 500);
    await wait(1200);
    await page.mouse.wheel(0, -600);
    await wait(1500);
    await shot('after-click-and-roll');
    if (base !== null) {
      for (let k = 0; k < 34; k += 1) {
        await page.mouse.wheel(0, -120);
        await wait(160);
        if (k === 12) await shot('nearer');
      }
      await wait(3000);
      await shot('in');
      await page.keyboard.press('w');
      await wait(3500);
      await shot('whole-again');
    }
    await page.keyboard.down('m');
    await wait(1500);
    await page.keyboard.up('m');
    await wait(500);
    await shot('more');
    await page.keyboard.down('m');
    await wait(5000);
    await page.keyboard.up('m');
    await wait(500);
    await shot('all');
    await page.keyboard.press('b');
    await wait(1200);
    await shot('going-home');
    await wait(4500);
    await shot('home');
    console.log(`${errors.length} errors ${errors.slice(0, 3).join(' | ')}`);
  } finally {
    await browser.close();
  }
}

(async () => {
  for (const look of opt('look', 'both') === 'both' ? ['plain', 'his'] : [opt('look')]) await ride(look);
})().catch((error) => {
  console.log(`RED ${error.stack}`);
  process.exit(1);
});
