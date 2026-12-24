#!/usr/bin/env node
/**
 * CYCLICAL OMEGA's corner words lie behind the windows (Luke, 2026-12-24), in a real browser, nothing live:
 *
 *   node Temp/run-mock-drive.cjs scripts/drive-corner-behind.cjs
 *
 *   1. /media at 1920 by 1080: wherever the page's own window and the corner's box overlap, the window is what is there, and it gets the press.
 *   2. The same with a docked window over the box, the page's own window put away.
 *   3. Where nothing covers them the corner's three keys take the pointer, a press and the keyboard (Tab, Enter), the empty desk
 *      round them notwithstanding: beside the page's window, and with it put away.
 *   4. The dock row stays over the box; SHOW and the card WHAT IS REAL opens stay over the windows, as they were.
 */
const path = require('node:path');
const { mkdirSync } = require('node:fs');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');

const at = process.argv.indexOf('--base');
const BASE = at >= 0 ? process.argv[at + 1] : null;
if (BASE === null) {
  console.error('drive-corner-behind: run it as `node Temp/run-mock-drive.cjs scripts/drive-corner-behind.cjs`');
  process.exit(2);
}
setTimeout(() => {
  console.error('drive-corner-behind: stopped at its 7-minute limit');
  process.exit(3);
}, 7 * 60_000).unref();
const SHOTS = path.join(__dirname, '..', 'Temp', 'shots');
mkdirSync(SHOTS, { recursive: true });
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
let bad = 0;
const say = (right, text) => {
  if (!right) bad += 1;
  console.log(`  ${right ? 'ok  ' : 'BAD '} ${text}`);
};
const FRAME = '[data-site-window="frame"]';
const BOX = '[data-cyclical-readout]';
const KEYS = { seen: '[data-seen-in]', show: '[data-omega-show-key]', real: '[data-omega-real-key]' };

(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), args: ['--use-angle=swiftshader', '--hide-scrollbars'] });
  const errors = [];
  const open = async (where) => {
    const context = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
    await context.addInitScript(() => localStorage.setItem('debaser.site.backdrop.v3', 'cyclical'));
    await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
    const page = await context.newPage();
    page.on('pageerror', (error) => errors.push(String(error)));
    await page.goto(`${BASE}${where}`, { waitUntil: 'load', timeout: 180000 });
    await page.waitForSelector(KEYS.seen, { timeout: 90000 });
    await page.waitForFunction(() => document.documentElement.getAttribute('data-gate') !== 'up', null, { timeout: 60000 }).catch(() => {});
    await page.addStyleTag({ content: 'nextjs-portal { display: none !important; }' });
    await sleep(3500);
    await page.evaluate(() => document.activeElement?.blur?.());
    return { context, page };
  };
  /**
   * What is on top over the part of the corner's box that `over` reaches, at nine points of it. The box's words let every press
   * through, so for the reading alone the whole box takes the pointer: then what is found is what is seen.
   */
  const onTop = (page, over) => page.evaluate(([box, other]) => {
    const el = document.querySelector(box);
    const top = document.querySelector(other);
    if (el === null || top === null) return { overlap: false, why: `no ${el === null ? 'box' : 'window'}` };
    const [a, b] = [el.getBoundingClientRect(), top.getBoundingClientRect()];
    const [l, t, r, f] = [Math.max(a.left, b.left), Math.max(a.top, b.top), Math.min(a.right, b.right), Math.min(a.bottom, b.bottom)];
    if (r - l < 12 || f - t < 12) return { overlap: false, why: `box ${Math.round(a.left)} to ${Math.round(a.right)}, window ${Math.round(b.left)} to ${Math.round(b.right)}` };
    const style = document.createElement('style');
    style.textContent = `${box}, ${box} * { pointer-events: auto !important; }`;
    document.head.append(style);
    const found = [];
    for (const u of [0.1, 0.5, 0.9]) for (const v of [0.1, 0.5, 0.9]) {
      const hit = document.elementFromPoint(l + (r - l) * u, t + (f - t) * v);
      found.push(top.contains(hit) ? 'window' : el.contains(hit) ? 'corner' : `${hit?.tagName}`);
    }
    style.remove();
    return { overlap: true, wide: Math.round(r - l), tall: Math.round(f - t), found, x: l + (r - l) / 2, y: t + (f - t) / 2 };
  }, [BOX, over]);
  /** Whether a press at a point is heard inside `inside`. */
  const pressed = async (page, spot, inside) => {
    await page.evaluate((sel) => {
      window.__heard = 'nothing';
      window.addEventListener('pointerdown', (event) => {
        window.__heard = event.target instanceof Element ? (event.target.closest(sel) !== null ? 'window' : event.target.closest('[data-cyclical-readout]') !== null ? 'corner' : event.target.tagName) : 'nothing';
      }, { capture: true, once: true });
    }, inside);
    await page.mouse.click(spot.x, spot.y);
    return page.evaluate(() => window.__heard);
  };
  const way = (page) => page.evaluate((sel) => document.querySelector(sel)?.getAttribute('data-seen-in') ?? null, KEYS.seen);
  const away = (page, on) => page.evaluate((yes) => {
    if (yes) document.documentElement.setAttribute('data-site-hidden', 'on');
    else document.documentElement.removeAttribute('data-site-hidden');
  }, on);
  /** The leftmost point of a key that is really it (its left end is the part a window in the middle of the screen leaves free), or null. */
  const freeSpot = (page, key) => page.evaluate((sel) => {
    const el = document.querySelector(sel);
    const b = el.getBoundingClientRect();
    for (let x = b.left + 6; x < b.right - 2; x += 6) if (document.elementFromPoint(x, b.top + b.height / 2) === el) return { x, y: b.top + b.height / 2 };
    return null;
  }, key);

  console.log("\n1. The page's own window over the corner, /media at 1920 by 1080");
  {
    const { context, page } = await open('/media');
    const seen = await onTop(page, FRAME);
    say(seen.overlap, `they overlap (${seen.overlap ? `${seen.wide} by ${seen.tall}` : seen.why})`);
    say(seen.overlap && seen.found.every((each) => each === 'window'), `the window is what is there, at nine points of it (${(seen.found ?? []).join(' ')})`);
    if (seen.overlap) {
      const heard = await pressed(page, seen, FRAME);
      say(heard === 'window', `and a press there is the window's (${heard})`);
    }
    await page.screenshot({ path: path.join(SHOTS, 'corner-1-media.png') });
    await context.close();
  }

  console.log('\n2. A docked window over the corner');
  {
    const { context, page } = await open('/forum');
    await page.evaluate(() => document.querySelector('[data-backdrop-key]')?.click());
    const WINDOW = '[data-dock-window="aquarium"]';
    await page.waitForSelector(WINDOW, { timeout: 30000 });
    await away(page, true);
    // (Carried to the corner by a style, not by hand: where it stands is all that matters.)
    await page.addStyleTag({ content: `${WINDOW} { position: fixed !important; left: 60px !important; right: auto !important; top: auto !important; bottom: 110px !important; transform: none !important; }` });
    await sleep(800);
    const seen = await onTop(page, WINDOW);
    say(seen.overlap, `they overlap (${seen.overlap ? `${seen.wide} by ${seen.tall}` : seen.why})`);
    say(seen.overlap && seen.found.every((each) => each === 'window'), `the docked window is what is there (${(seen.found ?? []).join(' ')})`);
    // (OMEGA's settings window put the corner under itself before, too: any other docked window did not. So with nothing of it open:)
    const other = await page.evaluate((sel) => {
      const win = document.querySelector(sel);
      const copy = win.cloneNode(false);
      copy.setAttribute('data-dock-window', 'other');
      copy.style.width = '400px';
      copy.style.height = '300px';
      const box = document.querySelector('[data-cyclical-readout]').getBoundingClientRect();
      Object.assign(copy.style, { position: 'fixed', left: `${box.left + 40}px`, top: `${box.top - 40}px`, right: 'auto', bottom: 'auto', background: 'var(--color-paper)' });
      win.parentElement.append(copy);
      return getComputedStyle(copy).zIndex;
    }, WINDOW);
    await page.evaluate(() => document.querySelector('[data-backdrop-key]')?.click());
    await sleep(800);
    const still = await page.locator(WINDOW).count();
    const plain = await onTop(page, '[data-dock-window="other"]');
    say(plain.overlap && plain.found.every((each) => each === 'window'), `a plain docked window (layer ${other}; the settings window ${still === 0 ? 'shut' : 'still open'}) is what is there (${(plain.found ?? [plain.why]).join(' ')})`);
    await context.close();
  }

  console.log("\n3. The corner's keys where nothing covers them");
  for (const hidden of [false, true]) {
    const { context, page } = await open('/forum');
    await away(page, hidden);
    await sleep(500);
    const place = hidden ? 'the window put away' : "beside the page's window";
    const spot = await freeSpot(page, KEYS.seen);
    say(spot !== null, `${place}: SEEN IN is there to be pressed (${spot === null ? 'nowhere' : `${Math.round(spot.x)}, ${Math.round(spot.y)}`})`);
    if (spot !== null) {
      await page.mouse.move(spot.x, spot.y);
      await sleep(200);
      say(await page.evaluate((sel) => getComputedStyle(document.querySelector(sel)).textDecorationLine.includes('underline'), KEYS.seen), `${place}: it answers the pointer (underlined)`);
      const before = await way(page);
      await page.mouse.click(spot.x, spot.y);
      await sleep(700);
      say((await way(page)) !== before, `${place}: a press goes on to the next way of seeing (${before} to ${await way(page)})`);
    }
    // The keyboard: from the words' own key to the two after it.
    const reached = [];
    await page.evaluate(() => document.activeElement?.blur?.());
    for (let k = 0; k < 160 && reached.length < 3; k += 1) {
      await page.keyboard.press('Tab');
      const name = await page.evaluate((keys) => Object.entries(keys).find(([, sel]) => document.activeElement?.matches(sel))?.[0] ?? null, KEYS);
      if (name !== null && !reached.includes(name)) reached.push(name);
    }
    say(reached.length === 3, `${place}: Tab reaches the three (${reached.join(', ') || 'none'})`);
    if (reached.length === 3) {
      // (Round again to the one that opens the card: where Tab began decides which of the three came last.)
      for (let k = 0; k < 160 && !(await page.evaluate((sel) => document.activeElement?.matches(sel) === true, KEYS.real)); k += 1) await page.keyboard.press('Tab');
      await page.keyboard.press('Enter');
      await sleep(600);
      say((await page.locator(KEYS.real).getAttribute('aria-expanded')) === 'true', `${place}: Enter opens WHAT IS REAL`);
      const over = await page.evaluate(() => {
        const card = document.querySelector('.what-real');
        const b = card?.getBoundingClientRect();
        return b === undefined ? 'no card' : card.contains(document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2)) ? 'on top' : 'covered';
      });
      say(over === 'on top', `${place}: its card is over everything, as it was (${over})`);
      await page.screenshot({ path: path.join(SHOTS, `corner-3-${hidden ? 'away' : 'beside'}.png`) });
      await page.keyboard.press('Escape');
      await sleep(400);
    }
    if (hidden) {
      const show = await freeSpot(page, KEYS.show);
      const real = await freeSpot(page, KEYS.real);
      say(show !== null && real !== null, 'the window put away: SHOW and WHAT IS REAL are there to be pressed');
      if (real !== null) {
        await page.mouse.click(real.x, real.y);
        await sleep(500);
        say((await page.locator(KEYS.real).getAttribute('aria-expanded')) === 'true', 'a press opens WHAT IS REAL');
        await page.keyboard.press('Escape');
        await sleep(400);
      }
      if (show !== null) {
        await page.mouse.click(show.x, show.y);
        await sleep(1200);
        const up = await page.evaluate(() => ({ on: document.documentElement.hasAttribute('data-omega-show'), layer: getComputedStyle(document.querySelector('[data-cyclical-readout]')).zIndex }));
        say(up.on && up.layer === '99', `a press sets SHOW up, its words over everything as they were (layer ${up.layer})`);
        await page.keyboard.press('Escape');
        await sleep(1200);
        say(!(await page.evaluate(() => document.documentElement.hasAttribute('data-omega-show'))), 'and ESC takes it down');
      }
      // The dock row over the box, wherever the two meet.
      const dock = await page.evaluate(() => {
        const row = document.querySelector('.dock');
        const key = row?.querySelector('button, a');
        if (key === null || key === undefined) return 'no dock row';
        const b = key.getBoundingClientRect();
        const box = document.querySelector('[data-cyclical-readout]');
        const was = box.getAttribute('style');
        Object.assign(box.style, { left: `${b.left - 8}px`, bottom: `${window.innerHeight - b.bottom - 8}px`, pointerEvents: 'auto' });
        const hit = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
        if (was === null) box.removeAttribute('style');
        else box.setAttribute('style', was);
        return row.contains(hit) ? 'dock' : box.contains(hit) ? 'corner' : String(hit?.tagName);
      });
      say(dock === 'dock', `the dock row stays over the corner (${dock})`);
    }
    await context.close();
  }

  say(errors.length === 0, `no page errors${errors.length > 0 ? `: ${errors[0]}` : ''}`);
  await browser.close();
  console.log(bad === 0 ? '\ndrive-corner-behind: ok' : `\ndrive-corner-behind: ${bad} BAD`);
  process.exit(bad === 0 ? 0 : 1);
})().catch((error) => {
  console.error(`drive-corner-behind: FAILED: ${error && error.stack ? error.stack : error}`);
  process.exit(1);
});
