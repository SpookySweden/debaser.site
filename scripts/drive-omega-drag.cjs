#!/usr/bin/env node
/**
 * CYCLICAL OMEGA's drag, in a real browser (Luke, 2026-12-11: "in the most zoomed out version of the universe U need to be
 * able to click and drag around"): the web moves under the hand cell for cell, every way, with no edge; it glides on a
 * little when let go; a drag that goes over words paints no selection; a plain click moves nothing; ESC brings it home.
 *
 *   node Temp/run-mock-drive.cjs scripts/drive-omega-drag.cjs
 *
 * The pictures are read off the screen, everything but the sky see-through. Nothing reaches the live database.
 */
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');
const { readPng } = require('./png-read.cjs');

const at = process.argv.indexOf('--base');
const BASE = at >= 0 ? process.argv[at + 1] : null;
if (BASE === null) {
  console.error('drive-omega-drag: run it as `node Temp/run-mock-drive.cjs scripts/drive-omega-drag.cjs`');
  process.exit(2);
}
setTimeout(() => {
  console.error('drive-omega-drag: stopped at its 6-minute limit');
  process.exit(3);
}, 6 * 60_000).unref();

const OUT = path.join(__dirname, '..', 'Temp', 'browse');
fs.mkdirSync(OUT, { recursive: true });
const CELL = 3;
// The next cycle (an hour each, from cycle.ts's CYCLE_EPOCH), 42% of the way through: the web formed.
const EPOCH = Date.UTC(2026, 11, 5);
const HOUR = 3_600_000;
const clockBy = EPOCH + (Math.floor((Date.now() - EPOCH) / HOUR) + 1.42) * HOUR - Date.now();
const shiftClock = (by) => {
  const real = Date.now.bind(Date);
  Date.now = () => real() + by;
};
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
let bad = 0;
const say = (right, text) => {
  if (!right) bad += 1;
  console.log(`  ${right ? 'ok  ' : 'BAD '} ${text}`);
};

/** The sky's cells off the screen, as one number each (0: empty). */
async function cells(page, name) {
  const file = path.join(OUT, `omega-drag-${name}.png`);
  await page.screenshot({ path: file });
  const shot = readPng(file);
  if (shot.error) throw new Error(shot.error);
  const w = Math.floor(shot.width / CELL);
  const h = Math.floor(shot.height / CELL);
  const out = new Uint32Array(w * h);
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const k = ((y * CELL + 1) * shot.width + x * CELL + 1) * shot.channels;
      out[y * w + x] = (shot.pixels[k] << 16) | (shot.pixels[k + 1] << 8) | shot.pixels[k + 2];
    }
  }
  return { w, h, out };
}

/** How much of the sky in `b` is `a`'s moved over by (dx, dy) cells, 0 to 1, of the lit cells both show. */
function match(a, b, dx, dy) {
  let same = 0;
  let seen = 0;
  for (let y = Math.max(0, dy); y < Math.min(a.h, a.h + dy); y += 1) {
    for (let x = Math.max(0, dx); x < Math.min(a.w, a.w + dx); x += 1) {
      const p = a.out[(y - dy) * a.w + x - dx];
      const q = b.out[y * a.w + x];
      if (p === 0 && q === 0) continue;
      seen += 1;
      if (p === q) same += 1;
    }
  }
  return seen === 0 ? 0 : same / seen;
}

/** Where `b` is `a` moved to, near (x, y): the best shift and how well it fits. */
function found(a, b, x, y, reach = 6) {
  let best = { dx: 0, dy: 0, fit: -1 };
  for (let dy = y - reach; dy <= y + reach; dy += 1) {
    for (let dx = x - reach; dx <= x + reach; dx += 1) {
      const fit = match(a, b, dx, dy);
      if (fit > best.fit) best = { dx, dy, fit };
    }
  }
  return best;
}

const blankRows = (a) => {
  let n = 0;
  for (let y = 0; y < a.h; y += 1) if (a.out.subarray(y * a.w, y * a.w + a.w).every((p) => p === 0)) n += 1;
  return n;
};

async function go(browser, wide, tall) {
  console.log(`\n${wide} x ${tall}`);
  const context = await browser.newContext({ viewport: { width: wide, height: tall } });
  await context.addInitScript(() => {
    localStorage.setItem('debaser.site.backdrop.v3', 'cyclical');
    localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify({ detail: 'high', pointer: 'ignore' }));
  });
  await context.addInitScript(shiftClock, clockBy);
  await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
  const page = await context.newPage();
  const errors = [];
  page.on('worker', (worker) => worker.evaluate(shiftClock, clockBy).catch(() => {}));
  page.on('pageerror', (error) => errors.push(String(error)));
  await page.goto(`${BASE}/forum`, { waitUntil: 'load', timeout: 180000 });
  await page.waitForSelector('.backdrop-canvas', { timeout: 60000 });
  await page.waitForFunction(() => document.documentElement.getAttribute('data-gate') !== 'up', null, { timeout: 60000 }).catch(() => {});
  await page.evaluate(() => document.documentElement.setAttribute('data-site-hidden', 'on'));
  // Everything but the sky see-through, for every picture.
  await page.evaluate(() => {
    for (let el = document.querySelector('.backdrop-canvas'); el !== null; el = el.parentElement) el.setAttribute('data-peek-keep', '');
    const style = document.createElement('style');
    style.textContent = 'body *:not([data-peek-keep]) { opacity: 0 !important; transition: none !important; animation: none !important; }';
    document.head.appendChild(style);
  });
  const mid = { x: 3 * Math.round(wide / 6) + 1, y: 3 * Math.round(tall / 6) + 1 };
  await page.mouse.move(mid.x, mid.y);
  await sleep(5000);
  say(await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.closest('button, a, input, [role="dialog"]') === null, [mid.x, mid.y]), 'the middle of the screen is bare');

  // Frames of the page, while dragged.
  await page.evaluate(() => {
    window.__gaps = [];
    let last = performance.now();
    const tick = (t) => {
      window.__gaps.push(t - last);
      last = t;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });

  // Every way: held, the picture is the one before it moved over by as much as the hand.
  for (const [dx, dy] of [[120, 0], [0, -90], [-210, 150], [300, 210]]) {
    await page.mouse.move(mid.x, mid.y);
    await sleep(300);
    const before = await cells(page, 'before');
    await page.mouse.down();
    await page.mouse.move(mid.x + dx, mid.y + dy, { steps: 12 });
    await sleep(250);
    const held = await cells(page, `${wide}-held`);
    const by = found(before, held, dx / CELL, dy / CELL);
    say(by.dx === dx / CELL && by.dy === dy / CELL && by.fit > 0.6, `dragged ${dx}, ${dy}: the web moved ${by.dx * CELL}, ${by.dy * CELL} with it (${(by.fit * 100).toFixed(0)}% of it cell for cell)`);
    say(blankRows(held) === 0, `no bare row (${blankRows(held)})`);
    await page.mouse.up();
    await sleep(700);
  }
  const gaps = await page.evaluate(() => window.__gaps.sort((a, b) => a - b));
  console.log(`  the page's frames: median ${gaps[gaps.length >> 1].toFixed(1)} ms, 95th ${gaps[Math.floor(gaps.length * 0.95)].toFixed(1)} ms`);

  // Round and round: five screens up, and it never runs out.
  for (let k = 0; k < 8; k += 1) {
    await page.mouse.move(mid.x, tall * 0.85);
    await page.mouse.down();
    await page.mouse.move(mid.x, tall * 0.15, { steps: 6 });
    await page.mouse.up();
    await sleep(60);
  }
  await sleep(700);
  const far = await cells(page, `${wide}-far`);
  say(blankRows(far) === 0, 'five screens up, the sky is whole');
  say((await page.evaluate(() => String(window.getSelection()))) === '', 'and no words were selected on the way');

  // Let go in mid-swing it glides on, a little; let go at rest it doesn't; a click moves nothing.
  const swing = async (pause) => {
    await page.mouse.move(mid.x, mid.y);
    await sleep(300);
    const before = await cells(page, 'before');
    await page.mouse.down();
    for (let k = 1; k <= 15; k += 1) {
      await page.mouse.move(mid.x + 12 * k, mid.y);
      await sleep(16);
    }
    await sleep(pause);
    await page.mouse.up();
    await sleep(900);
    return found(before, await cells(page, `${wide}-glide`), 85, 0, 30);
  };
  const flung = await swing(0);
  say(flung.dx > 60 && flung.dx < 60 + 60 && Math.abs(flung.dy) <= 1, `flung 180 px it ends ${flung.dx * CELL} px on (glided ${(flung.dx - 60) * CELL})`);
  const set = await swing(500);
  say(Math.abs(set.dx - 60) <= 1, `set down, it stays where the hand left it (${set.dx * CELL} px)`);
  const still = await cells(page, 'before');
  await page.mouse.click(mid.x + 60, mid.y + 60);
  await sleep(600);
  const clicked = found(still, await cells(page, 'click'), 0, 0);
  say(clicked.dx === 0 && clicked.dy === 0, 'a plain click moves nothing');

  // Reduced motion aside, ESC is home: dragged off, then back where it was at the start of this bit.
  await page.keyboard.press('Escape');
  await sleep(1500);
  const home = await cells(page, `${wide}-home`);
  await page.mouse.move(mid.x, mid.y);
  await page.mouse.down();
  await page.mouse.move(mid.x - 240, mid.y - 120, { steps: 8 });
  await page.mouse.up();
  await sleep(800);
  await page.keyboard.press('Escape');
  await sleep(1500);
  const back = found(home, await cells(page, 'back'), 0, 0);
  say(back.dx === 0 && back.dy === 0, `ESC brings it home (${back.dx}, ${back.dy})`);
  say(errors.length === 0, `no page errors${errors.length > 0 ? `: ${errors[0]}` : ''}`);
  await context.close();
}

(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--no-first-run', '--hide-scrollbars'] });
  try {
    await go(browser, 1920, 1080);
    await go(browser, 1366, 768);
  } finally {
    await browser.close();
  }
  console.log(bad === 0 ? '\ndrive-omega-drag: ok' : `\ndrive-omega-drag: ${bad} BAD`);
  process.exit(bad === 0 ? 0 : 1);
})().catch((error) => {
  console.error(`drive-omega-drag: FAILED: ${error && error.stack ? error.stack : error}`);
  process.exit(1);
});
