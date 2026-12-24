#!/usr/bin/env node
/**
 * CYCLICAL OMEGA's crash marks lie behind the windows, as everything of the sky does (Luke, 2026-12-24), in a real browser, nothing live:
 *
 *   node Temp/run-mock-drive.cjs scripts/drive-marks-behind.cjs
 *
 *   1. The page's own window over some: the window is what is there, and it gets the press.
 *   2. The same with a docked window, the page's own put away, and with the player's bar.
 *   3. A mark no window covers says its words under the pointer, and a press on it flies there.
 *   4. The corner's words lie over the marks.
 *
 * The marks are the web's own, with their own words and their own place to fly to. Every run opens on the same moment of the same universe, one
 * with many of them where the drive goes in (CYCLE 2822 of ten minutes: 16, near and far). Where on the screen they come is the sky's luck,
 * though: so what the sky's thread says of their PLACE is changed on its way to the page (`window.__markRow`), and they stand in a row where
 * each part needs them. The layer they lie in is the page's.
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
const clockBy = EPOCH + 2822.55 * CYCLE - Date.now();
const shiftClock = (by) => {
  const real = Date.now.bind(Date);
  Date.now = () => real() + by;
};

/** The marks the sky's thread tells of, put in a row on the screen: `{ x, y, dx, dy }` in screen pixels, or as they come while there is none. */
const placeMarks = () => {
  window.__markRow = null;
  const own = Object.getOwnPropertyDescriptor(Worker.prototype, 'onmessage');
  Object.defineProperty(Worker.prototype, 'onmessage', {
    configurable: true,
    get() {
      return own.get.call(this);
    },
    set(hear) {
      own.set.call(this, typeof hear !== 'function' ? hear : (event) => {
        const row = window.__markRow;
        const list = event.data?.type === 'drawn' ? event.data.marks?.marks : undefined;
        const cell = Number(document.querySelector('canvas[data-cell]')?.dataset.cell);
        if (row !== null && Array.isArray(list) && cell > 0) {
          list.forEach((mark, i) => {
            mark.x = (row.x + i * row.dx) / cell;
            mark.y = (row.y + i * row.dy) / cell;
          });
        }
        return hear.call(this, event);
      });
    },
  });
};
/** Has the marks stand in that row, and waits until one does: whether it came. */
async function standAt(page, row) {
  await page.evaluate((to) => {
    window.__markRow = to;
  }, row);
  return page.waitForFunction(([mark, to]) => [...document.querySelectorAll(mark)].some((el) => {
    const m = el.getBoundingClientRect();
    return Math.hypot(m.left + m.width / 2 - to.x, m.top + m.height / 2 - to.y) < 3;
  }), [MARK, row], { timeout: 40000 }).then(() => true, () => false);
}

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
/** Whose a press is, heard on its way down: at a mark as it stands now. `only`: heard and no more (a mark's would fly off to it, and the marks be gone). */
async function pressed(page, spot, inside, only = false) {
  await page.evaluate(([sel, mark, held]) => {
    window.__heard = 'nothing';
    if (held) window.addEventListener('click', (event) => event.stopImmediatePropagation(), { capture: true, once: true });
    window.addEventListener('pointerdown', (event) => {
      const { target } = event;
      window.__heard = !(target instanceof Element) ? 'nothing' : target.closest(sel) !== null ? 'window' : target.closest(mark) !== null ? 'mark' : target.tagName;
    }, { capture: true, once: true });
  }, [inside, MARK, only]);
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
  await context.addInitScript(placeMarks);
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
  await page.mouse.move(240, 620);
  for (let k = 0; k < 14 && (await page.locator(MARK).count()) === 0; k += 1) {
    await page.mouse.wheel(0, -120);
    await sleep(700);
  }
  await sleep(1500);
  const count = await page.locator(MARK).count();
  say(count > 0, `the web marks its crashes (${count})`);

  console.log("\n1. The page's own window over them");
  await standAt(page, { x: 800, y: 340, dx: 0, dy: 34 });
  const own = (await under(page, FRAME)) ?? [];
  say(own.length > 0, `some lie where the window is (${own.length})`);
  say(own.length > 0 && own.every((each) => each.hit === 'window'), `there the window is what is there (${own.map((each) => each.hit).join(' ')})`);
  await page.screenshot({ path: path.join(SHOTS, 'marks-1-window.png') });
  if (own.length > 0) {
    const heard = await pressed(page, own[0], FRAME, true);
    say(heard === 'window', `and a press there is the window's (${heard})`);
  }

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
  await standAt(page, { x: 960, y: 260, dx: 0, dy: 34 });
  const docked = (await under(page, '[data-dock-window="other"]')) ?? [];
  say(docked.length > 0 && docked.every((each) => each.hit === 'window'), `the docked window is what is there (${docked.map((each) => each.hit).join(' ') || 'no mark under it'})`);
  await page.evaluate(() => {
    document.querySelector('[data-dock-window="other"]')?.remove();
    document.documentElement.removeAttribute('data-site-hidden');
  });
  const barred = await standAt(page, { x: 700, y: 1034, dx: 34, dy: 0 });
  const bar = await page.evaluate((mark) => document.elementFromPoint(700, 1034)?.closest(mark) === null, MARK);
  say(barred && bar, `and the player's bar is what is there (${barred ? (bar ? 'the bar' : 'a mark') : 'no mark came'})`);
  await page.screenshot({ path: path.join(SHOTS, 'marks-2-player.png') });

  console.log('\n3. Where nothing covers them');
  let words = '';
  let spot = null;
  // Over the bare desk, beside the page's window. (They come and go with the web, so one is looked for afresh for each try.)
  await standAt(page, { x: 200, y: 200, dx: 0, dy: 34 });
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
