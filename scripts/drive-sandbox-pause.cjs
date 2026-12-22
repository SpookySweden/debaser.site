#!/usr/bin/env node
/**
 * SANDBOX's PAUSE inside a galaxy, in a real browser on mock data (docs/lanes/sandbox-faults/BRIEF.md, fault 1): into an ordinary
 * galaxy with the = key, to the nearest system, SANDBOX, and at 1 HOUR/S and 1 DAY/S the same piece of sky four seconds apart,
 * running and then PAUSED. Your own flight goes on when paused, so DRIFT and TWINKLE are at 0 and LOOK AROUND undoes nine tenths of
 * the slow turn round what is followed (0.05 a second: `step-visit.ts`). The last tenth carries the far sky some pixels, so only
 * the planets and the trails they draw are judged, by their colour: a spot is gone when nothing like it is within NEAR pixels.
 * Running they move, paused each is where it was; PAUSE again, and they move again.
 *
 *   node Temp/run-mock-drive.cjs scripts/drive-sandbox-pause.cjs [--at 0.4]
 *
 * Pictures: Temp/browse/sandbox-pause. It stops itself after 8 minutes.
 */
const fs = require('node:fs');
const path = require('node:path');
const sharp = require('sharp');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');

const arg = (name, fallback) => {
  const at = process.argv.indexOf(name);
  return at >= 0 && process.argv[at + 1] !== undefined ? process.argv[at + 1] : fallback;
};
const BASE = arg('--base', null);
if (BASE === null) {
  console.error('drive-sandbox-pause: run it as `node Temp/run-mock-drive.cjs scripts/drive-sandbox-pause.cjs`');
  process.exit(2);
}
setTimeout(() => {
  console.error('drive-sandbox-pause: stopped at its 8-minute limit');
  process.exit(3);
}, 8 * 60_000).unref();

const SHOTS = path.join(__dirname, '..', 'Temp', 'browse', 'sandbox-pause');
const [W, H] = [1366, 768];
const SETTINGS = '[data-dock-window="aquarium"]';
/** How far (pixels) the last of the view's own turn may carry a spot in four seconds. */
const NEAR = 9;
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
let bad = 0;
const say = (right, text) => {
  if (!right) bad += 1;
  console.log(`  ${right ? 'ok  ' : 'BAD '} ${text}`);
};

(async () => {
  fs.mkdirSync(SHOTS, { recursive: true });
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--no-first-run', '--hide-scrollbars'] });
  try {
    const context = await browser.newContext({ viewport: { width: W, height: H } });
    await context.addInitScript(() => {
      localStorage.setItem('debaser.site.backdrop.v3', 'cyclical');
      localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify({ twinkle: 0, drift: 0, spin: -15, dust: 0, moments: 0, music: 0, crowd: 0 }));
    });
    // The clock, for the page and the sky's thread, 40% into the next cycle: the web formed, whatever the hour.
    const HOUR = 60 * 60_000;
    const EPOCH = Date.UTC(2026, 11, 5, 0, 0, 0);
    const moment = EPOCH + (Math.floor((Date.now() - EPOCH) / HOUR) + 1 + Number(arg('--at', '0.4'))) * HOUR;
    const shift = (to) => {
      const real = Date.now.bind(Date);
      const by = to - real();
      Date.now = () => real() + by;
    };
    await context.addInitScript(shift, moment);
    await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
    const page = await context.newPage();
    page.on('worker', (worker) => worker.evaluate(shift, moment).catch(() => {}));
    const errors = [];
    page.on('pageerror', (error) => errors.push(String(error)));
    const title = () => page.evaluate(() => document.querySelector('[data-cyclical-title]')?.textContent ?? '');
    const knob = async (key) => {
      if ((await page.locator(SETTINGS).count()) === 0) await page.evaluate(() => document.querySelector('[data-backdrop-key]').click());
      await page.locator(`${SETTINGS} [data-backdrop-knob="${key}"]`).waitFor({ state: 'attached', timeout: 30000 });
      await page.evaluate((s) => document.querySelector(s).click(), `${SETTINGS} [data-backdrop-knob="${key}"]`);
    };

    await page.goto(`${BASE}/forum`, { waitUntil: 'load', timeout: 180000 });
    await page.waitForSelector('.backdrop-canvas', { timeout: 60000 });
    await sleep(3000);
    for (let n = 0; n < 40 && !/(GALAXY|SYSTEM|PLANET)$/.test(await title()); n += 1) {
      await page.evaluate(() => document.activeElement instanceof HTMLElement && document.activeElement.blur());
      await page.keyboard.press('=');
      await sleep(n < 20 ? 250 : 1200);
    }
    await sleep(1500);
    await knob('nearest');
    await sleep(8000);
    const there = await title();
    say(/(GALAXY|SYSTEM|PLANET)$/.test(there) && (await page.$('[data-home-arrival]')) === null, `in an ordinary galaxy: ${there}`);
    await knob('sandbox');
    await page.waitForSelector('[data-sandbox-strip]', { timeout: 15000 });
    await sleep(2500);

    const clip = { x: W / 2 - 330, y: H / 2 - 230, width: 660, height: 420 };
    const sky = async (name) => {
      const png = await page.screenshot({ clip, path: path.join(SHOTS, `${name}.png`) });
      return sharp(png).raw().toBuffer({ resolveWithObject: true });
    };
    /** How many spots of the planets and their trails (every third pixel) are gone from where they were after four seconds, of how many. */
    const changes = async (name) => {
      const a = await sky(`${name}-1`);
      await sleep(4000);
      const b = await sky(`${name}-2`);
      const { width, height, channels } = a.info;
      let [gone, lit] = [0, 0];
      for (let y = NEAR; y < height - NEAR; y += 3) {
        for (let x = NEAR; x < width - NEAR; x += 3) {
          const i = (y * width + x) * channels;
          const [r, g, l] = [a.data[i], a.data[i + 1], a.data[i + 2]];
          // A planet or the trail it draws on its orbit: pink to violet (the far suns, dust and galaxies are orange, white or blue).
          if (r < g + 40 || l < g + 20) continue;
          lit += 1;
          let there = false;
          for (let dy = -NEAR; dy <= NEAR && !there; dy += 1) {
            for (let dx = -NEAR; dx <= NEAR && !there; dx += 1) {
              const j = i + (dy * width + dx) * channels;
              there = Math.abs(b.data[j] - r) + Math.abs(b.data[j + 1] - g) + Math.abs(b.data[j + 2] - l) < 90;
            }
          }
          if (!there) gone += 1;
        }
      }
      return { gone, lit };
    };
    const pause = async () => {
      await page.locator('[data-sandbox-key="pause"]').click();
      await page.mouse.move(W / 2, 20);
      await sleep(1500);
    };
    for (const [pace, word, name] of [[3600, '1 HOUR/S', 'hour'], [86400, '1 DAY/S', 'day']]) {
      await page.locator('[data-sandbox-pace]').fill(String(Number(Math.log10(pace).toFixed(4))));
      await sleep(2000);
      const asked = await page.evaluate(() => document.querySelector('[data-sandbox-speed]')?.textContent);
      say(asked === word, `asked: ${asked}`);
      const running = await changes(`${name}-running`);
      await pause();
      const held = await changes(`${name}-paused`);
      await pause();
      const again = await changes(`${name}-again`);
      console.log(`       spots of the planets gone in 4 s: running ${running.gone} of ${running.lit}, paused ${held.gone} of ${held.lit}, running again ${again.gone} of ${again.lit}`);
      say(running.gone >= 12 && again.gone >= 12, `${word}: running, the bodies move`);
      say(held.gone <= Math.min(running.gone, again.gone) * 0.2, `${word}: paused, they are where they were`);
    }
    say(errors.length === 0, `no errors on the page${errors.length > 0 ? `: ${errors.join(' | ').slice(0, 400)}` : ''}`);
  } finally {
    await browser.close();
  }
  console.log(bad === 0 ? 'drive-sandbox-pause: ok' : `drive-sandbox-pause: ${bad} BAD`);
  process.exit(bad === 0 ? 0 : 1);
})().catch((error) => {
  console.error(`drive-sandbox-pause: FAILED: ${error?.stack ?? error}`);
  process.exit(1);
});
