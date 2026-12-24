#!/usr/bin/env node
/**
 * CYCLICAL OMEGA's crash marks lie behind the windows, as everything of the sky does (Luke, 2026-12-24), in a real browser, nothing live:
 *
 *   node Temp/run-mock-drive.cjs scripts/drive-marks-behind.cjs
 *
 *   1. The page's own window over some: the window is what is there, and it gets the press.
 *   2. The same with a docked window, the page's own put away.
 *   3. A mark no window covers says its words under the pointer, and a press on it flies there.
 *   4. The corner's words lie over the marks.
 *
 * The marks are the web's own: half way through a ten-minute cycle the holes are taking galaxies all the time, and the ones marked are the nearest
 * the middle of the view, which is where the page's window is.
 */
const path = require('node:path');
const { mkdirSync, readFileSync } = require('node:fs');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');

const at = process.argv.indexOf('--base');
const BASE = at >= 0 ? process.argv[at + 1] : null;
if (BASE === null) {
  console.error('drive-marks-behind: run it as `node Temp/run-mock-drive.cjs scripts/drive-marks-behind.cjs`');
  process.exit(2);
}
setTimeout(() => {
  console.error('drive-marks-behind: stopped at its 6-minute limit');
  process.exit(3);
}, 6 * 60_000).unref();
const SHOTS = path.join(__dirname, '..', 'Temp', 'shots');
mkdirSync(SHOTS, { recursive: true });
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
let bad = 0;
const say = (right, text) => {
  if (!right) bad += 1;
  console.log(`  ${right ? 'ok  ' : 'BAD '} ${text}`);
};
const FRAME = '[data-site-window="frame"]';
const MARK = '[data-crash-mark]';
const EPOCH = Number(eval(/export const CYCLE_EPOCH = ([^;]+);/.exec(readFileSync(path.join(__dirname, '..', 'app/lib/backdrops/cyclical/cycle.ts'), 'utf8'))[1]));
const CYCLE = 10 * 60_000;
const clockBy = EPOCH + (Math.floor((Date.now() - EPOCH) / CYCLE) + 1.5) * CYCLE - Date.now();
const shiftClock = (by) => {
  const real = Date.now.bind(Date);
  Date.now = () => real() + by;
};

/** The marks whose middle lies well inside `over`, and what is on top there, all read at one moment (they move with the web). */
const under = (page, over) => page.evaluate(([mark, other]) => {
  const top = document.querySelector(other);
  if (top === null) return null;
  const b = top.getBoundingClientRect();
  return [...document.querySelectorAll(mark)].flatMap((el) => {
    const m = el.getBoundingClientRect();
    const [x, y] = [m.left + m.width / 2, m.top + m.height / 2];
    if (x < b.left + 10 || x > b.right - 10 || y < b.top + 10 || y > b.bottom - 10) return [];
    const hit = document.elementFromPoint(x, y);
    return [{ x, y, hit: top.contains(hit) ? 'window' : hit?.closest(mark) !== null ? 'mark' : `${hit?.tagName}` }];
  });
}, [MARK, over]);
/** Whose a press is, heard on its way down: at a mark as it stands now. */
async function pressed(page, spot, inside) {
  await page.evaluate(([sel, mark]) => {
    window.__heard = 'nothing';
    window.addEventListener('pointerdown', (event) => {
      const { target } = event;
      window.__heard = !(target instanceof Element) ? 'nothing' : target.closest(sel) !== null ? 'window' : target.closest(mark) !== null ? 'mark' : target.tagName;
    }, { capture: true, once: true });
  }, [inside, MARK]);
  await page.mouse.click(spot.x, spot.y);
  return page.evaluate(() => window.__heard);
}
/** A mark nothing covers, clear of the others, or null. */
const free = (page) => page.evaluate((mark) => {
  const all = [...document.querySelectorAll(mark)].map((el) => {
    const m = el.getBoundingClientRect();
    return { el, x: m.left + m.width / 2, y: m.top + m.height / 2 };
  });
  const one = all.find((a) => document.elementFromPoint(a.x, a.y)?.closest(mark) === a.el && all.every((b) => b === a || Math.hypot(a.x - b.x, a.y - b.y) > 30));
  return one === undefined ? null : { x: one.x, y: one.y };
}, MARK);
const ruler = (page) => page.evaluate(() => Number(document.querySelector('[data-ruler-at]')?.getAttribute('data-ruler-at') ?? NaN));

(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), args: ['--use-angle=swiftshader', '--hide-scrollbars'] });
  const errors = [];
  const context = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
  await context.addInitScript(() => {
    localStorage.setItem('debaser.site.backdrop.v3', 'cyclical');
    localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify({ _d: 3, minutes: 10, detail: 'low', pointer: 'ignore' }));
  });
  await context.addInitScript(shiftClock, clockBy);
  await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
  const page = await context.newPage();
  page.on('worker', (worker) => worker.evaluate(shiftClock, clockBy).catch(() => {}));
  page.on('pageerror', (error) => errors.push(String(error)));
  await page.goto(`${BASE}/forum`, { waitUntil: 'load', timeout: 180000 });
  await page.waitForSelector('[data-cyclical-readout]', { timeout: 90000 });
  await page.waitForFunction(() => document.documentElement.getAttribute('data-gate') !== 'up', null, { timeout: 60000 }).catch(() => {});
  await page.addStyleTag({ content: 'nextjs-portal { display: none !important; }' });
  await sleep(3500);
  // In over the bare desk, beside the window, until the web marks its crashes.
  await page.mouse.move(160, 480);
  for (let k = 0; k < 14 && (await page.locator(MARK).count()) === 0; k += 1) {
    await page.mouse.wheel(0, -120);
    await sleep(700);
  }
  await sleep(1500);
  const count = await page.locator(MARK).count();
  say(count > 0, `the web marks its crashes (${count})`);

  console.log("\n1. The page's own window over them");
  const own = (await under(page, FRAME)) ?? [];
  say(own.length > 0, `some lie where the window is (${own.length} of ${count})`);
  say(own.length > 0 && own.every((each) => each.hit === 'window'), `there the window is what is there (${own.map((each) => each.hit).join(' ')})`);
  await page.screenshot({ path: path.join(SHOTS, 'marks-1-window.png') });
  if (own.length > 0) {
    const heard = await pressed(page, own[0], FRAME);
    say(heard === 'window', `and a press there is the window's (${heard})`);
  }
  // (That press may have opened something of the page's: none of it is wanted.)
  await page.keyboard.press('Escape');

  console.log('\n2. A docked window over them');
  await page.evaluate(() => document.querySelector('[data-backdrop-key]')?.click());
  await page.waitForSelector('[data-dock-window="aquarium"]', { timeout: 30000 });
  // (A plain one of the same make, put where the marks are; the settings window itself shut again.)
  await page.evaluate(() => {
    const win = document.querySelector('[data-dock-window="aquarium"]');
    const copy = win.cloneNode(false);
    copy.setAttribute('data-dock-window', 'other');
    Object.assign(copy.style, { position: 'fixed', left: '560px', top: '200px', right: 'auto', bottom: 'auto', width: '800px', height: '600px', background: 'var(--color-paper)' });
    win.parentElement.append(copy);
    document.querySelector('[data-backdrop-key]')?.click();
    document.documentElement.setAttribute('data-site-hidden', 'on');
  });
  await sleep(900);
  const docked = (await under(page, '[data-dock-window="other"]')) ?? [];
  say(docked.length > 0 && docked.every((each) => each.hit === 'window'), `the docked window is what is there (${docked.map((each) => each.hit).join(' ') || 'no mark under it'})`);
  await page.evaluate(() => document.querySelector('[data-dock-window="other"]')?.remove());

  console.log('\n3. Where nothing covers them');
  let words = '';
  let spot = null;
  // (A mark moves with the web, so one is looked for afresh for each try.)
  for (let k = 0; k < 6 && words === ''; k += 1) {
    spot = await free(page);
    if (spot === null) {
      await sleep(500);
      continue;
    }
    await page.mouse.move(spot.x - 40, spot.y - 40);
    await page.mouse.move(spot.x, spot.y);
    await sleep(350);
    words = await page.evaluate(() => document.querySelector('[data-crash-words]')?.textContent ?? '');
  }
  say(spot !== null, 'one is there to be reached');
  say(/TAKE|TOOK|IN \d|AGO/.test(words), `it says its words under the pointer (${words.replace(/\n/g, ' / ').slice(0, 90)})`);
  await page.screenshot({ path: path.join(SHOTS, 'marks-3-free.png') });
  const before = await ruler(page);
  const target = (await free(page)) ?? spot;
  if (target !== null) {
    const heard = await pressed(page, target, FRAME);
    say(heard === 'mark', `a press on it is the mark's (${heard})`);
    await sleep(5000);
    const after = await ruler(page);
    say(Number.isFinite(after) && Math.abs(after - before) > 0.02, `and flies there (the ruler from ${before.toFixed(3)} to ${after.toFixed(3)})`);
  }

  console.log("\n4. The corner's words");
  const order = await page.evaluate(() => {
    const box = document.querySelector('[data-cyclical-readout]');
    const layer = document.createElement('div');
    // (Where the marks' own layer stands, whether there are any just now or not.)
    const marks = document.querySelector('[data-crash-marks]:not([data-storm-tags])') ?? layer;
    return { box: getComputedStyle(box).zIndex, marks: marks === layer ? 'none now' : getComputedStyle(marks).zIndex, after: marks === layer || (marks.compareDocumentPosition(box) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0 };
  });
  say(order.after && (order.marks === 'none now' || order.marks === order.box), `lie over the marks: the same layer, later in the page (${order.marks}, ${order.box})`);
  say(errors.length === 0, `no page errors${errors.length > 0 ? `: ${errors[0]}` : ''}`);
  await browser.close();
  console.log(bad === 0 ? '\ndrive-marks-behind: ok' : `\ndrive-marks-behind: ${bad} BAD`);
  process.exit(bad === 0 ? 0 : 1);
})().catch((error) => {
  console.error(`drive-marks-behind: FAILED: ${error && error.stack ? error.stack : error}`);
  process.exit(1);
});
