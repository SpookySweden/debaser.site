#!/usr/bin/env node
/* LOOK AT IT with the computer's reduce-motion on (SMOOTH ROLLS, 2026-12-22): the real page, a real wheel, keys and clicks. Says how
 * much of the picture each changes, whether anything moves once it is there, and whether the words run on over a picture that doesn't.
 *   LOOK_BASE=http://localhost:3000 node Temp/look-at-it/still.cjs --cycle 2552 --at 0.3 [--film x.mp4]   (exit 1: a claim is broken) */
const { film, serve, sleep, WIDE, TALL } = require('./omega.cjs');
const arg = (name, fallback) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : fallback);

async function main() {
  const server = await serve(process.env.LOOK_BASE);
  const { chromium } = require('playwright');
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars'] });
  const context = await browser.newContext({ viewport: { width: WIDE, height: TALL }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
  const by = (Number(arg('--cycle', '2552')) + 1 + Number(arg('--at', '0.3'))) * 600_000 - (Date.now() - Date.UTC(2026, 11, 5));
  await context.addInitScript((ms) => {
    const real = Date.now.bind(Date);
    Date.now = () => real() + ms;
    localStorage.setItem('debaser.site.backdrop.v3', 'cyclical');
    localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify({ _d: 4, minutes: 10, detail: 'high', cell: 4, colours: 'true' }));
    localStorage.setItem('debaser.site.theme.v3', 'signal');
    addEventListener('DOMContentLoaded', () => document.head.append(Object.assign(document.createElement('style'), { textContent: '.bars-foot, .dock, nextjs-portal { visibility: hidden !important }' })));
  }, by);
  await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  await page.goto(`${server.base}/forum`, { waitUntil: 'load', timeout: 180_000 });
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
  const all = async () => {
    await alone('on the web');
    await page.mouse.move(600, 380);
    for (let n = 1; n <= 4; n += 1) await ask(`a roll in (${n})`, roll(-1), 1);
    await ask('a key, left', () => page.keyboard.press('ArrowLeft'), 1);
    await ask('ESC, out to the whole', () => page.keyboard.press('Escape'), 1);
    // A click on a galaxy: any that is there, tried round about.
    let went = 0;
    await page.mouse.move(760, 420);
    for (let n = 0; n < 4; n += 1) await roll(-1)();
    await sleep(350);
    await look();
    let at = [760, 420];
    for (const [x, y] of await bright(760, 420, 90)) {
      await page.mouse.click(x, y);
      await sleep(350);
      const l = await look();
      if (process.argv.includes('--clicks')) say(`click ${x}, ${y}`, l);
      if (l.changed > 1) went = l.changed;
      if (went > 0) {
        at = [x, y];
        say(`a click at ${x}, ${y}`, l);
        break;
      }
    }
    if (went === 0) wrong.push('no click went anywhere');
    let last = null;
    for (let n = 1; n <= 70 && !/ (SYSTEM|STAR)$/.test(last?.title ?? ''); n += 1) {
      // (On the web a hand keeps the pointer on the galaxy it goes to; inside, it rests.)
      if (n === 1 && went > 0) await page.mouse.move(...at);
      else if (went === 0 && /COSMOS$/.test(last?.title ?? 'COSMOS')) await page.mouse.move(...((await bright(...at, 14))[0] ?? at));
      await roll(-1)();
      await sleep(150);
      last = await look();
      if (n % 6 === 0) say(`in, roll ${n}`, last);
    }
    say('rolled in', last);
    if (!/SYSTEM$/.test(last.title)) wrong.push(`never rolled in to a star: ${last.title}`);
    await alone('at a star');
    // WHOLE (W): its chart, its own words, and back.
    const whole = await ask('W, the whole universe', () => page.keyboard.press('w'), 5);
    if (!/THE WHOLE UNIVERSE/.test(whole.words)) wrong.push('W: the words do not say so');
    await sleep(400);
    const back = await ask('W again, back', () => page.keyboard.press('w'), 5);
    if (/THE WHOLE UNIVERSE/.test(back.words)) wrong.push('W again: the words still say the whole universe');
    await alone('back from W');
    for (let n = 1; n <= 140 && !/COSMOS$/.test(last.title); n += 1) {
      await roll(1)();
      await sleep(110);
      last = await look();
    }
    say('rolled out', last);
    if (!/COSMOS$/.test(last.title)) wrong.push(`never rolled out to the web: ${last.title}`);
  };
  if (process.argv.includes('--film')) {
    const told = await film({ page, context }, arg('--film'), all, { width: 1280, crf: 27 });
    console.log(`film: ${told.seconds.toFixed(1)} s, ${told.pictures} pictures`);
  } else await all();
  for (const error of errors) wrong.push(`page error: ${error}`);
  for (const each of wrong) console.log(`WRONG ${each}`);
  console.log(wrong.length === 0 ? 'every claim holds' : `${wrong.length} claims broken`);
  await browser.close();
  server.stop();
  process.exit(wrong.length === 0 ? 0 : 1);
}
main().catch((error) => {
  console.error(error);
  process.exit(1);
});
