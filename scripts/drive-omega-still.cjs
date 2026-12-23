#!/usr/bin/env node
/**
 * CYCLICAL OMEGA with the computer's reduce-motion on, on the real page (`CanvasBackdrop.tsx`): a real wheel, keys and clicks, nothing live.
 *
 *   node Temp/run-mock-drive.cjs scripts/drive-omega-still.cjs [--clicks]
 *
 *   1. One flick (many rolls between two frames of the page) is ONE picture, drawn once, and then nothing is drawn.
 *   2. A roll, a click, a key, W and ESC each change the picture; left alone nothing moves, and the words stand with it.
 *   3. All the way in to a star and out to the web again.
 *   4. Down on a world's ground: each roll is one picture there, a turn too, and one ESC is back in orbit.
 */
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');

const [WIDE, TALL] = [1920, 1080];
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const base = process.argv.indexOf('--base');
if (base < 0) {
  console.error('drive-omega-still: run it as `node Temp/run-mock-drive.cjs scripts/drive-omega-still.cjs`');
  process.exit(2);
}
const BASE = process.argv[base + 1];
setTimeout(() => {
  console.error('drive-omega-still: stopped at its 6-minute limit');
  process.exit(3);
}, 6 * 60_000).unref();
/** The same moment of the same universe each run: cycle 2552, three tenths in. */
// (0.32 and not 0.3 since ONE WORLD CLOCK: at 0.3 that world's sun now stands under the pointer, and the wheel goes to what is under it.)
const MOMENT = Date.UTC(2026, 11, 5) + (2552 + 1 + 0.32) * 600_000;

async function main() {
  const browser = await chromium.launch({ executablePath: findChrome(), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars'] });
  const context = await browser.newContext({ viewport: { width: WIDE, height: TALL }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
  const by = MOMENT - Date.now();
  await context.addInitScript((ms) => {
    const real = Date.now.bind(Date);
    Date.now = () => real() + ms;
    localStorage.setItem('debaser.site.backdrop.v3', 'cyclical');
    // Every picture the page draws on the sky's canvas is counted; and the sky says where its camera is (`driveSeen`).
    window.__pictures = 0;
    window.__debaserDriveSeen = {};
    const put = CanvasRenderingContext2D.prototype.putImageData;
    CanvasRenderingContext2D.prototype.putImageData = function (...rest) {
      if (this.canvas.classList.contains('backdrop-canvas')) window.__pictures += 1;
      return put.apply(this, rest);
    };
    localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify({ _d: 4, minutes: 10, detail: 'high', cell: 4, colours: 'true' }));
    localStorage.setItem('debaser.site.theme.v3', 'signal');
    addEventListener('DOMContentLoaded', () => document.head.append(Object.assign(document.createElement('style'), { textContent: '.bars-foot, .dock, nextjs-portal { visibility: hidden !important }' })));
  }, by);
  await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  await page.goto(`${BASE}/forum`, { waitUntil: 'load', timeout: 180_000 });
  await page.waitForSelector('.backdrop-canvas', { timeout: 60_000 });
  await page.waitForFunction(() => document.documentElement.getAttribute('data-gate') !== 'up', null, { timeout: 60_000 }).catch(() => {});
  await page.evaluate(() => document.documentElement.setAttribute('data-site-hidden', 'on'));
  await page.mouse.move(WIDE / 2, TALL / 2);
  await page.waitForSelector('[data-cyclical-clock]', { timeout: 60_000 });
  await sleep(1500);
  const wrong = [];
  const look = () =>
    page.evaluate(() => {
      const c = document.querySelector('.backdrop-canvas');
      const pixels = new Uint32Array(c.getContext('2d').getImageData(0, 0, c.width, c.height).data.buffer);
      const was = window.__was;
      let changed = 0;
      for (let i = 0; was && i < pixels.length; i += 1) if (was[i] !== pixels[i]) changed += 1;
      window.__was = pixels.slice();
      const box = document.querySelector('[data-cyclical-readout]');
      return { changed: +((100 * changed) / pixels.length).toFixed(1), title: document.querySelector('[data-cyclical-title]').textContent, clock: document.querySelector('[data-cyclical-clock]').textContent, words: box.innerText };
    });
  const say = (what, l) => console.log(`${what.padEnd(34)} ${String(l.changed).padStart(5)}% changed | ${l.title.split(' · ').slice(-1)} | ${l.clock.slice(0, 44)}`);
  /** The sky left alone: the picture and the words both stand, or both go on. */
  const alone = async (where) => {
    const a = await look();
    await sleep(4000);
    const b = await look();
    say(`left alone 4 s ${where}`, b);
    if (b.changed === 0 && b.words !== a.words) wrong.push(`${where}: the words ran on over a picture that didn't change (${a.clock.slice(0, 40)} to ${b.clock.slice(0, 40)})`);
    if (b.changed > 0) wrong.push(`${where}: ${b.changed}% of the picture moved by itself`);
  };
  const ask = async (what, act, least) => {
    await act();
    await sleep(350);
    const l = await look();
    say(what, l);
    if (l.changed < least) wrong.push(`${what}: only ${l.changed}% of the picture changed`);
    return l;
  };
  const roll = (by) => async () => void (await page.mouse.wheel(0, by * 100));
  /** The brightest spots of the picture near a place, as the eye finds a galaxy: screen places, the brightest first. */
  const bright = (x, y, reach) =>
    page.evaluate(
      ([px, py, r]) => {
        const c = document.querySelector('.backdrop-canvas');
        const cell = Number(c.dataset.cell);
        const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
        const [cx, cy] = [Math.floor(px / cell), Math.floor(py / cell)];
        const out = [];
        for (let j = Math.max(12, cy - r); j <= Math.min(c.height - 12, cy + r); j += 1)
          for (let i = Math.max(4, cx - r); i <= Math.min(c.width - 4, cx + r); i += 1) {
            let light = 0;
            for (let b = -1; b <= 1; b += 1) for (let a = -1; a <= 1; a += 1) {
              const n = ((j + b) * c.width + i + a) * 4;
              light += d[n] + d[n + 1] + d[n + 2];
            }
            out.push([light - Math.hypot(i - cx, j - cy) * 8, (i + 0.5) * cell, (j + 0.5) * cell]);
          }
        const kept = [];
        for (const o of out.sort((a, b) => b[0] - a[0])) if (kept.every((k) => Math.hypot(k[1] - o[1], k[2] - o[2]) > 40) && kept.push(o) >= 12) break;
        return kept.map((k) => [k[1], k[2]]);
      },
      [x, y, reach],
    );
  const drawn = () => page.evaluate(() => window.__pictures);
  /** Many rolls between two frames of the page: one picture of where they lead, then none. */
  const flick = async (where, rolls, by) => {
    const was = await drawn();
    await page.evaluate(([n, d]) => {
      const [x, y] = window.__hand;
      for (let k = 0; k < n; k += 1) document.elementFromPoint(x, y).dispatchEvent(new WheelEvent('wheel', { deltaY: d, clientX: x, clientY: y, bubbles: true }));
    }, [rolls, by * 100]);
    await sleep(1200);
    const one = (await drawn()) - was;
    const l = await look();
    say(`a flick of ${rolls} ${where}`, l);
    if (one !== 1) wrong.push(`a flick of ${rolls} ${where}: ${one} pictures, not one`);
    if (l.changed < 1) wrong.push(`a flick of ${rolls} ${where}: only ${l.changed}% of the picture changed`);
    await sleep(2500);
    const more = (await drawn()) - was - one;
    if (more !== 0) wrong.push(`after a flick ${where}: ${more} more pictures drawn by nobody's asking`);
  };
  const all = async () => {
    await page.evaluate(() => {
      window.__hand = [600, 380];
      addEventListener('pointermove', (event) => (window.__hand = [event.clientX, event.clientY]), true);
    });
    await alone('on the web');
    await page.mouse.move(600, 380);
    await flick('on the web', 5, -1);
    await ask('ESC, after the flick', () => page.keyboard.press('Escape'), 1);
    for (let n = 1; n <= 4; n += 1) await ask(`a roll in (${n})`, roll(-1), 1);
    await ask('a key, left', () => page.keyboard.press('ArrowLeft'), 1);
    await ask('ESC, out to the whole', () => page.keyboard.press('Escape'), 1);
    // A click on a galaxy, then rolled on in: a click counts only if the rolls after it go into one (a bright spot may be the web's glow).
    let last = null;
    const spots = [[760, 420], [600, 640], [1240, 380]];
    for (let n = 0; n < spots.length && !/GALAXY$/.test(last?.title ?? ''); n += 1) {
      const [x0, y0] = spots[n];
      await page.keyboard.press('Escape');
      await sleep(300);
      await page.mouse.move(x0, y0);
      for (let k = 0; k < 4; k += 1) await roll(-1)();
      await sleep(350);
      await look();
      for (const [x, y] of (await bright(x0, y0, 90)).slice(0, 3)) {
        await page.mouse.click(x, y);
        await sleep(350);
        const clicked = await look();
        for (let k = 0; k < 24 && !/GALAXY$/.test(last?.title ?? ''); k += 1) {
          await roll(-1)();
          await sleep(120);
          last = await look();
        }
        if (process.argv.includes('--clicks') || /GALAXY$/.test(last.title)) say(`a click at ${Math.round(x)}, ${Math.round(y)}`, clicked);
        if (/GALAXY$/.test(last.title)) break;
        // (Not a galaxy: back out, and the next.)
        await page.keyboard.press('Escape');
        await sleep(300);
        await page.mouse.move(x0, y0);
        for (let k = 0; k < 4; k += 1) await roll(-1)();
        await sleep(350);
      }
    }
    if (!/GALAXY$/.test(last?.title ?? '')) wrong.push('no click and the rolls after it went into a galaxy');
    // (Inside, the pointer rests in the middle.)
    await page.mouse.move(960, 540);
    for (let n = 1; n <= 80 && !/ (SYSTEM|STAR|PLANET)$/.test(last.title); n += 1) {
      await roll(-1)();
      await sleep(120);
      last = await look();
      if (n % 8 === 0) say(`in, roll ${n}`, last);
    }
    say('rolled in', last);
    if (!/ (SYSTEM|STAR|PLANET)$/.test(last.title)) wrong.push(`never rolled in to a star: ${last.title}`);
    await alone('at a star');
    // WHOLE (W): its chart, its own words, and back.
    const whole = await ask('W, the whole universe', () => page.keyboard.press('w'), 5);
    if (!/THE WHOLE UNIVERSE/.test(whole.words)) wrong.push('W: the words do not say so');
    await sleep(400);
    const back = await ask('W again, back', () => page.keyboard.press('w'), 5);
    if (/THE WHOLE UNIVERSE/.test(back.words)) wrong.push('W again: the words still say the whole universe');
    await alone('back from W');
    // Down on a world's ground: FOLLOW (a key of the settings window) to a world with ground, NEXT when a sun has none.
    const seen = () => page.evaluate(() => ({ ...window.__debaserDriveSeen }));
    const key = async (name) => {
      const box = '[data-dock-window="aquarium"]';
      if ((await page.locator(box).count()) === 0) await page.evaluate(() => document.querySelector('[data-backdrop-key]').click());
      await page.locator(`${box} [data-backdrop-knob="${name}"]`).waitFor({ state: 'attached', timeout: 30_000 });
      await page.evaluate((at) => document.querySelector(at).click(), `${box} [data-backdrop-knob="${name}"]`);
      await sleep(400);
      await page.keyboard.press('Escape');
      await page.locator(box).waitFor({ state: 'detached', timeout: 10_000 });
      await sleep(700);
    };
    let around = 0;
    for (let n = 0; n < 24 && (await seen()).can !== true; n += 1) {
      if ((await seen()).planet < 0 && (around += 1) > 1) {
        around = 0;
        await key('next');
      }
      await key('follow');
    }
    await look();
    await page.mouse.move(960, 540);
    if ((await seen()).can !== true) wrong.push('no world with ground was found');
    let away = null;
    for (let n = 1; n <= 12 && typeof away !== 'number'; n += 1) {
      await ask(`down to a world (${n})`, roll(-1), 0.1);
      ({ away } = await seen());
    }
    if (typeof away !== 'number') wrong.push('twelve rolls never got down to the ground');
    else {
      for (let n = 1; n <= 9; n += 1) {
        await ask(`on the ground, roll ${n}`, roll(-1), 1);
        const now = (await seen()).away;
        if (!((away - 1) / (now - 1) > 1.15)) wrong.push(`on the ground, roll ${n} went nowhere: ${away} to ${now} radii`);
        away = now;
      }
      const shots = require('node:path').join(__dirname, '..', 'Temp', 'shots');
      require('node:fs').mkdirSync(shots, { recursive: true });
      await page.screenshot({ path: `${shots}/omega-still-ground.png` });
      await ask('on the ground, an arrow', () => page.keyboard.press('ArrowLeft'), 1);
      await flick('on the ground', 3, 1);
      await alone('on the ground');
      await ask('one ESC off the ground', () => page.keyboard.press('Escape'), 1);
      if ((await seen()).away !== null) wrong.push('one ESC did not get off the ground');
    }
    for (let n = 1; n <= 140 && !/COSMOS$/.test(last.title); n += 1) {
      await roll(1)();
      await sleep(110);
      last = await look();
    }
    say('rolled out', last);
    if (!/COSMOS$/.test(last.title)) wrong.push(`never rolled out to the web: ${last.title}`);
  };
  await all();
  for (const error of errors) wrong.push(`page error: ${error}`);
  for (const each of wrong) console.log(`WRONG ${each}`);
  console.log(wrong.length === 0 ? 'every claim holds' : `${wrong.length} claims broken`);
  await browser.close();
  process.exit(wrong.length === 0 ? 0 : 1);
}
main().catch((error) => {
  console.error(error);
  process.exit(1);
});
