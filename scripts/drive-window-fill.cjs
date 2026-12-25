/*
 * THE FILL KEY ALWAYS GIVES THE OLD SIZE AND SPOT BACK (Luke, 2026-12-25: "pressing the fullscreen button on it again once
 * fulslcreened should return it to the same size too"). A real Chrome on a mock site, his screen size (1906 x 1025), the MEDIA
 * window set to a size and place of its own, then filled and brought back after each of the things that can happen between:
 *   1 the key, then the key            2 a double press on the title line, twice   3 a press on each edge while filled
 *   4 closed and opened while filled   5 a reload while filled                     6 the browser window made smaller, then back
 *   7 the screen's shape changed       8 the title line dragged                    9 the card he was looking at stays in view
 *  10 FORUM the same (the key and the edges)
 *
 *   node Temp/run-mock-drive.cjs scripts/drive-window-fill.cjs [--only 3,9] [--shots <folder>]
 */
const { chromium } = require('playwright-core');
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const after = (flag, fallback) => (args.includes(flag) ? args[args.indexOf(flag) + 1] : fallback);
const BASE = after('--base', 'http://localhost:3362');
const SHOTS = after('--shots', 'Temp/shots/window-fill');
const ONLY = args.includes('--only') ? new Set(after('--only', '').split(',').map(Number)) : null;
const BIG = { width: 1906, height: 1025 };
const MEDIA = '[data-dock-window="media-medium"]';
const FORUM = '[data-dock-window="forum"]';
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

let passed = 0;
let failed = 0;
const check = (ok, what, detail = '') => {
  if (ok) passed += 1;
  else failed += 1;
  console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${what}${detail ? ` :: ${detail}` : ''}`);
};

function seed() {
  window.localStorage.setItem('debaser.lost-account.never.v1', '1');
  window.localStorage.setItem('debaser.tour.v2', 'skipped');
}

const box = (page, win) =>
  page.evaluate((selector) => {
    const node = document.querySelector(selector);
    if (node === null) return null;
    const rect = node.getBoundingClientRect();
    return { x: Math.round(rect.left), y: Math.round(rect.top), w: Math.round(rect.width), h: Math.round(rect.height) };
  }, win);
const same = (a, b) => a !== null && b !== null && ['x', 'y', 'w', 'h'].every((key) => Math.abs(a[key] - b[key]) <= 1);
const say = (b) => (b === null ? 'no window' : `${b.w}x${b.h} at ${b.x},${b.y}`);
const filled = (page, win) => page.$eval(`${win} [data-window-maximise]`, (node) => node.getAttribute('data-window-maximise') === 'on');
const grips = (page, win) => page.$$eval(`${win} > div[class*="touch-none"]`, (nodes) => nodes.length);
/** The screen is wholly holding the box. */
const onScreen = (b, size) => b !== null && b.x >= 0 && b.y >= 0 && b.x + b.w <= size.width + 1 && b.y + b.h <= size.height + 1;

async function open(page, label, win) {
  if ((await box(page, win)) === null) {
    await page.waitForSelector(`[data-dock-key][aria-label^="${label}"]`, { timeout: 90000 });
    for (let attempt = 0; attempt < 6 && (await box(page, win)) === null; attempt += 1) {
      await page.click(`[data-dock-key][aria-label^="${label}"]`);
      for (let i = 0; i < 12 && (await box(page, win)) === null; i += 1) await sleep(250);
    }
  }
  if (win === MEDIA) await page.waitForFunction((selector) => document.querySelectorAll(`${selector} [data-media-card]`).length >= 6, win, { timeout: 60000 }).catch(() => undefined);
  await sleep(600);
}

async function fresh(browser, { size = BIG, label = 'MEDIA', win = MEDIA } = {}) {
  const context = await browser.newContext({ viewport: size });
  await context.addInitScript(seed);
  const page = await context.newPage();
  await page.goto(`${BASE}/forum`, { waitUntil: 'load', timeout: 120000 });
  await open(page, label, win);
  return { context, page };
}

async function drag(page, from, to) {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move((from.x + to.x) / 2, (from.y + to.y) / 2, { steps: 4 });
  await page.mouse.move(to.x, to.y, { steps: 4 });
  await page.mouse.up();
  await sleep(300);
}

const titlePoint = async (page, win) => {
  const b = await box(page, win);
  return { x: b.x + 70, y: b.y + 14 };
};

/** A size and a spot of the reader's own, so that coming back to the opening corner would not pass for coming back. */
async function place(page, win, spot = { x: 940, y: 160 }) {
  const from = await titlePoint(page, win);
  const b = await box(page, win);
  await drag(page, from, { x: spot.x + 70, y: spot.y + 14 });
  const moved = await box(page, win);
  await drag(page, { x: moved.x + moved.w + 1, y: moved.y + moved.h / 2 }, { x: moved.x + moved.w + 81, y: moved.y + moved.h / 2 });
  const home = await box(page, win);
  check(home !== null && !same(home, b), 'put in a spot and size of its own', say(home));
  return home;
}

/** The fill key pressed as a hand does: the pointer goes to it, it rises, and the press lands where it stood. */
async function key(page, win) {
  const target = await page.$eval(`${win} [data-window-maximise]`, (node) => {
    const rect = node.getBoundingClientRect();
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  });
  await page.mouse.move(target.x, target.y, { steps: 3 });
  await sleep(350);
  await page.mouse.down();
  await page.mouse.up();
  await sleep(500);
  await page.mouse.move(4, 500);
}

const steps = [];
const step = (n, what, run) => steps.push({ n, what, run });

step(1, 'the key, then the key', async (browser) => {
  const { context, page } = await fresh(browser);
  const home = await place(page, MEDIA);
  await key(page, MEDIA);
  check(await filled(page, MEDIA), 'filled by the key', say(await box(page, MEDIA)));
  await page.screenshot({ path: join(SHOTS, 'fill-1-filled.png') });
  await key(page, MEDIA);
  check(same(await box(page, MEDIA), home), 'the key gives the old size and spot back', `${say(await box(page, MEDIA))} for ${say(home)}`);
  await page.screenshot({ path: join(SHOTS, 'fill-2-back.png') });
  await context.close();
});

step(2, 'a double press on the title line, twice', async (browser) => {
  const { context, page } = await fresh(browser);
  const home = await place(page, MEDIA);
  let at = await titlePoint(page, MEDIA);
  await page.mouse.dblclick(at.x, at.y);
  await sleep(500);
  check(await filled(page, MEDIA), 'filled by the title line', say(await box(page, MEDIA)));
  at = await titlePoint(page, MEDIA);
  await page.mouse.dblclick(at.x, at.y);
  await sleep(500);
  check(same(await box(page, MEDIA), home), 'the second double press gives it back', `${say(await box(page, MEDIA))} for ${say(home)}`);
  await context.close();
});

step(3, 'a press that slips on an edge of the filled window', async (browser) => {
  const edges = [
    ['the left edge', (b) => ({ x: 2, y: b.y + b.h / 2 }), { x: 4, y: 6 }],
    ['the right edge', (b) => ({ x: b.x + b.w - 2, y: b.y + b.h / 2 }), { x: -5, y: 8 }],
    ['the bottom edge', (b) => ({ x: b.x + b.w / 2, y: b.y + b.h - 2 }), { x: 9, y: -3 }],
    ['the top left corner', (b) => ({ x: b.x + 3, y: b.y + 3 }), { x: 6, y: 6 }],
  ];
  for (const [name, start, by] of edges) {
    const { context, page } = await fresh(browser);
    const home = await place(page, MEDIA);
    check((await grips(page, MEDIA)) === 8, `${name}: eight edges to size it by at its own size`, String(await grips(page, MEDIA)));
    await key(page, MEDIA);
    const b = await box(page, MEDIA);
    const from = start(b);
    check((await grips(page, MEDIA)) === 0, `${name}: none while it fills the page`, String(await grips(page, MEDIA)));
    await drag(page, from, { x: from.x + by.x, y: from.y + by.y });
    check(await filled(page, MEDIA), `${name}: still filled after the slip`, say(await box(page, MEDIA)));
    if (await filled(page, MEDIA)) await key(page, MEDIA);
    check(same(await box(page, MEDIA), home), `${name}: and the key gives it back`, `${say(await box(page, MEDIA))} for ${say(home)}`);
    await context.close();
  }
});

step(4, 'closed and opened while filled', async (browser) => {
  const { context, page } = await fresh(browser);
  const home = await place(page, MEDIA);
  await key(page, MEDIA);
  await page.click(`${MEDIA} [data-window-key="close"]`);
  await sleep(500);
  await open(page, 'MEDIA', MEDIA);
  check(await filled(page, MEDIA), 'it opens filled, as it was shut', say(await box(page, MEDIA)));
  await key(page, MEDIA);
  check(same(await box(page, MEDIA), home), 'and the key gives the old size back', `${say(await box(page, MEDIA))} for ${say(home)}`);
  await context.close();
});

step(5, 'a reload while filled', async (browser) => {
  const { context, page } = await fresh(browser);
  const home = await place(page, MEDIA);
  await key(page, MEDIA);
  await sleep(1600);
  await page.reload({ waitUntil: 'load', timeout: 120000 });
  await open(page, 'MEDIA', MEDIA);
  if (await filled(page, MEDIA)) await key(page, MEDIA);
  check(same(await box(page, MEDIA), home), 'after a reload the key still has the old size', `${say(await box(page, MEDIA))} for ${say(home)}`);
  await context.close();
});

step(6, 'the browser window made smaller while filled', async (browser) => {
  const small = { width: 1366, height: 768 };
  const first = await fresh(browser);
  const home = await place(first.page, MEDIA);
  await key(first.page, MEDIA);
  await first.page.setViewportSize(small);
  await sleep(900);
  check(await filled(first.page, MEDIA), 'still filled on the smaller screen', say(await box(first.page, MEDIA)));
  await key(first.page, MEDIA);
  const back = await box(first.page, MEDIA);
  check(onScreen(back, small), 'brought back on a smaller screen it is wholly on it', say(back));
  await first.page.screenshot({ path: join(SHOTS, 'fill-3-back-1366.png') });
  check(back !== null && Math.abs(back.w - home.w) <= 1, 'and as wide as it was, which still fits', `${say(back)} for ${say(home)}`);
  await first.context.close();

  const second = await fresh(browser);
  const again = await place(second.page, MEDIA);
  await key(second.page, MEDIA);
  await second.page.setViewportSize(small);
  await sleep(900);
  await second.page.setViewportSize(BIG);
  await sleep(900);
  if (await filled(second.page, MEDIA)) await key(second.page, MEDIA);
  check(same(await box(second.page, MEDIA), again), 'smaller and back again, the key gives exactly the old size and spot', `${say(await box(second.page, MEDIA))} for ${say(again)}`);
  await second.context.close();
});

step(7, "the screen's shape changed while filled", async (browser) => {
  const tall = { width: 1100, height: 900 };
  const first = await fresh(browser);
  const home = await place(first.page, MEDIA);
  await key(first.page, MEDIA);
  await first.page.setViewportSize(tall);
  await sleep(900);
  check(await filled(first.page, MEDIA), 'it is still filled on the other shape', say(await box(first.page, MEDIA)));
  await first.page.setViewportSize(BIG);
  await sleep(900);
  if (await filled(first.page, MEDIA)) await key(first.page, MEDIA);
  check(same(await box(first.page, MEDIA), home), 'and back on the first shape the key gives the old size', `${say(await box(first.page, MEDIA))} for ${say(home)}`);
  await first.context.close();

  const second = await fresh(browser);
  await place(second.page, MEDIA);
  await key(second.page, MEDIA);
  await second.page.setViewportSize(tall);
  await sleep(900);
  if (await filled(second.page, MEDIA)) await key(second.page, MEDIA);
  const back = await box(second.page, MEDIA);
  check(back !== null && !(await filled(second.page, MEDIA)) && onScreen(back, tall), 'brought back on the other shape it is wholly on screen', say(back));
  await second.context.close();
});

step(8, 'the title line of the filled window dragged', async (browser) => {
  const { context, page } = await fresh(browser);
  const home = await place(page, MEDIA);
  await key(page, MEDIA);
  const big = await box(page, MEDIA);
  const from = { x: big.x + big.w * 0.6, y: big.y + 14 };
  const to = { x: from.x - 200, y: from.y + 180 };
  await drag(page, from, to);
  const back = await box(page, MEDIA);
  check(!(await filled(page, MEDIA)), 'dragging it gives up the fill', say(back));
  check(back !== null && Math.abs(back.w - home.w) <= 1 && Math.abs(back.h - home.h) <= 1, 'at the size it had', `${say(back)} for ${say(home)}`);
  check(back !== null && back.x <= to.x && to.x <= back.x + back.w && Math.abs(back.y + 14 - to.y) <= 6, 'with its title line under the pointer', `${say(back)}, pointer ${Math.round(to.x)},${Math.round(to.y)}`);
  await context.close();

  const second = await fresh(browser);
  await place(second.page, MEDIA);
  await key(second.page, MEDIA);
  const full = await box(second.page, MEDIA);
  await drag(second.page, { x: full.x + 300, y: full.y + 14 }, { x: full.x + 305, y: full.y + 19 });
  check(await filled(second.page, MEDIA), 'a press that only trembles leaves it filled', say(await box(second.page, MEDIA)));
  await second.context.close();
});

/** The card at the head of the grid's view, and where any card stands within it. */
const headCard = (page) =>
  page.evaluate((win) => {
    const area = document.querySelector(`${win} [data-media-window-scroll]`);
    const top = area.getBoundingClientRect().top;
    const card = [...area.querySelectorAll('[data-media-card]')].find((each) => each.getBoundingClientRect().top >= top - 2);
    return card === undefined ? null : { id: card.getAttribute('data-media-card'), at: Math.round(card.getBoundingClientRect().top - top) };
  }, MEDIA);
const cardAt = (page, id) =>
  page.evaluate(
    ({ win, id }) => {
      const area = document.querySelector(`${win} [data-media-window-scroll]`);
      const card = area.querySelector(`[data-media-card="${CSS.escape(id)}"]`);
      return card === null ? null : { at: Math.round(card.getBoundingClientRect().top - area.getBoundingClientRect().top), room: area.clientHeight };
    },
    { win: MEDIA, id },
  );

step(9, 'the card he was looking at stays in view', async (browser) => {
  const { context, page } = await fresh(browser);
  // A narrow window (two across), scrolled well down: filled it is four across, so every card changes its row.
  const b = await box(page, MEDIA);
  await drag(page, { x: b.x + 1, y: b.y + b.h / 2 }, { x: b.x + b.w - 520, y: b.y + b.h / 2 });
  for (let i = 0; i < 6; i += 1) {
    await page.$eval(`${MEDIA} [data-media-window-scroll]`, (node) => node.scrollTo(0, node.scrollHeight));
    await sleep(700);
  }
  const cards = await page.$$eval(`${MEDIA} [data-media-card]`, (nodes) => nodes.length);
  check(cards >= 16, 'cards enough to scroll a long way', String(cards));
  await page.$eval(`${MEDIA} [data-media-window-scroll]`, (node) => node.scrollTo(0, Math.round(node.scrollHeight * 0.45)));
  await sleep(900);
  const head = await headCard(page);
  check(head !== null, 'a card at the head of the view', JSON.stringify(head));
  await key(page, MEDIA);
  await sleep(600);
  const full = await cardAt(page, head.id);
  check(full !== null && full.at >= -4 && full.at <= full.room - 60, 'filled, that card is still in view', `${JSON.stringify(full)} was ${head.at}`);
  const fullHead = await headCard(page);
  await key(page, MEDIA);
  await sleep(600);
  const back = await cardAt(page, fullHead.id);
  check(back !== null && back.at >= -4 && back.at <= back.room - 60, 'and back at its size, the card at the head is still in view', `${JSON.stringify(back)} was ${fullHead.at}`);
  await context.close();
});

step(10, 'FORUM the same', async (browser) => {
  const { context, page } = await fresh(browser, { label: 'FORUM', win: FORUM });
  const home = await place(page, FORUM, { x: 700, y: 140 });
  await key(page, FORUM);
  check((await grips(page, FORUM)) === 0, 'no edges to slip on while filled', String(await grips(page, FORUM)));
  await drag(page, { x: 2, y: 500 }, { x: 7, y: 508 });
  if (await filled(page, FORUM)) await key(page, FORUM);
  check(same(await box(page, FORUM), home), 'the key gives its old size back', `${say(await box(page, FORUM))} for ${say(home)}`);
  await context.close();
});

(async () => {
  mkdirSync(SHOTS, { recursive: true });
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true });
  for (const { n, what, run } of steps) {
    if (ONLY !== null && !ONLY.has(n)) continue;
    console.log(`${n}. ${what}`);
    try {
      await run(browser);
    } catch (error) {
      check(false, `step ${n} stopped`, error.message.split('\n')[0]);
    }
  }
  await browser.close();
  console.log(`\ndrive-window-fill: ${passed} ok, ${failed} failed`);
  process.exit(failed === 0 ? 0 : 1);
})();
