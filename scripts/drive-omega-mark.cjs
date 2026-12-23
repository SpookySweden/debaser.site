#!/usr/bin/env node
/**
 * MARK AND GO on the real page, by a real pointer, wheel and keys, nothing live: from the web into a galaxy, to a star, then a far star clicked.
 *
 *   node Temp/run-mock-drive.cjs scripts/drive-omega-mark.cjs
 *
 *   1. The click marks it and flies nowhere. 2. Rolled in, its system opens. 3. Rolled out, he is back at the star he was at, the other still marked.
 *   4. ESC lets it go, and only that (the star's EDIT card, which a press on any star opens as it always has, takes the first ESC). All of it with the wheel at 1920 wide, by the + and - keys, and with the wheel at 1280 wide.
 */
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');

const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const base = process.argv.indexOf('--base');
if (base < 0) {
  console.error('drive-omega-mark: run it as `node Temp/run-mock-drive.cjs scripts/drive-omega-mark.cjs`');
  process.exit(2);
}
const BASE = process.argv[base + 1];
setTimeout(() => {
  console.error('drive-omega-mark: stopped at its 9-minute limit');
  process.exit(3);
}, 9 * 60_000).unref();
/** The same moment of the same universe each run: cycle 2552, four tenths in. */
const MOMENT = Date.UTC(2026, 11, 5) + (2552 + 1 + 0.4) * 600_000;


/** Stars clicked one after another, spread over the sky, by a plain hand (moved there, pressed, let go): each marked, none flown to; let go again by ESC. */
const PICKS = { asked: 0, right: 0, missed: 0, crossed: 0 };
/** Whether a crash mark (its x, which takes a click for itself and flies to its crash) is under a spot. */
const crossAt = (page, x, y) => page.evaluate(([a, b]) => document.elementsFromPoint(a, b).some((one) => one.closest('[data-crash-marks]') !== null && !one.matches('[data-crash-marks]')), [x, y]);
/** One plain click on star `k` as a hand makes it: gone to, looked at again (it may have slid on), pressed where it is. What is seen after it; null: the star is under a crash mark, or gone from the sky. */
async function clickStar(page, seen, k, long) {
  let at = null;
  for (let n = 0; n < 2; n += 1) {
    const now = await seen();
    const one = (now.suns ?? []).find(([o]) => o === k);
    if (one === undefined) return null;
    at = [(one[1] + 0.5) * now.cell, (one[2] + 0.5) * now.cell];
    await page.mouse.move(...at);
  }
  if (await crossAt(page, ...at)) { PICKS.crossed += 1; return null; }
  await page.mouse.down();
  await sleep(long);
  await page.mouse.up();
  await sleep(600);
  return seen();
}
async function picks(page, seen, [WIDE, TALL], name, wrong) {
  const tried = new Set();
  for (let n = 0; n < 14; n += 1) {
    // (Every third pick from farther out, so they are made from a system, between the suns and out in the galaxy.)
    if (n > 0 && n % 3 === 0) { for (let r = 0; r < 4; r += 1) { await page.mouse.wheel(0, 100); await sleep(450); } await sleep(900); }
    const now = await seen();
    const able = (now.suns ?? []).filter(([k, x, y]) => k !== now.visit && !tried.has(k) && x * now.cell > 60 && x * now.cell < WIDE * 0.62 && y * now.cell > 100 && y * now.cell < TALL - 190);
    if (able.length === 0) continue;
    const [k, x, y] = able[(n * 7) % able.length];
    tried.add(k);
    const then = await clickStar(page, seen, k, 60 + (n % 3) * 90);
    if (then === null) continue;
    // (Followed on a world the sky streams by, and on a slow machine it has gone on before the press: a miss of the hand's, on empty sky, which marks nothing and must fly nowhere.)
    if (then.clicked?.star === -1 && then.visit === now.visit) { PICKS.missed += 1; continue; }
    PICKS.asked += 1;
    const where = `${name}: star ${k} from ${now.visit}, ${now.title.split(' · ').pop()}, pressed at ${((x + 0.5)).toFixed(1)},${(y + 0.5).toFixed(1)}`;
    // (Suns of one spot stand over one another: the click marks the one it was told of at the press.)
    if (then.visit !== now.visit) wrong.push(`${where}: the click flew off, to ${then.visit} (${JSON.stringify(then.clicked)})`);
    else if (then.mark.star < 0 || then.mark.star !== then.clicked?.star) wrong.push(`${where}: marked ${then.mark.star} (${JSON.stringify(then.clicked)})`);
    else PICKS.right += 1;
    for (let r = 0; r < 3 && (await seen()).mark.star >= 0; r += 1) { await page.keyboard.press('Escape'); await sleep(350); }
    if ((await seen()).visit !== now.visit) return;
  }
}

async function journey(browser, [WIDE, TALL], how, wrong) {
  const context = await browser.newContext({ viewport: { width: WIDE, height: TALL }, deviceScaleFactor: 1 });
  await context.addInitScript((ms) => {
    const real = Date.now.bind(Date);
    Date.now = () => real() + ms;
    localStorage.setItem('debaser.site.backdrop.v3', 'cyclical');
    window.__debaserMarkSeen = {};
    localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify({ _d: 4, minutes: 10, detail: 'high', cell: 4 }));
    localStorage.setItem('debaser.site.theme.v3', 'signal');
    addEventListener('DOMContentLoaded', () => document.head.append(Object.assign(document.createElement('style'), { textContent: '.bars-foot, .dock, nextjs-portal { visibility: hidden !important }' })));
  }, MOMENT - Date.now());
  await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
  const page = await context.newPage();
  // (The sky runs in a thread of its own: its clock, and its window, are opened there.)
  page.on('worker', (worker) => worker.evaluate((ms) => { const real = Date.now.bind(Date); Date.now = () => real() + ms; globalThis.__debaserMarkSeen = {}; }, MOMENT - Date.now()).catch(() => {}));
  const name = `${how} at ${WIDE}`;
  page.on('pageerror', (error) => wrong.push(`${name}: page error: ${error}`));
  await page.goto(`${BASE}/forum`, { waitUntil: 'load', timeout: 180_000 });
  await page.waitForSelector('.backdrop-canvas', { timeout: 60_000 });
  await page.waitForFunction(() => document.documentElement.getAttribute('data-gate') !== 'up', null, { timeout: 60_000 }).catch(() => {});
  await page.evaluate(() => document.documentElement.setAttribute('data-site-hidden', 'on'));
  await page.mouse.move(WIDE / 2, TALL / 2);
  await page.waitForSelector('[data-cyclical-clock]', { timeout: 60_000 });
  await sleep(1500);
  const seen = async () => {
    const page1 = await page.evaluate(() => ({ told: window.__debaserMarkSeen, cell: Number(document.querySelector('.backdrop-canvas').dataset.cell), title: document.querySelector('[data-cyclical-title]').textContent }));
    let told = page1.told;
    for (const worker of page.workers()) told = (await worker.evaluate(() => (globalThis.__debaserMarkSeen?.mark === undefined ? null : globalThis.__debaserMarkSeen)).catch(() => null)) ?? told;
    return { mark: told.mark, visit: told.visit, suns: told.suns, clicked: told.clicked, cell: page1.cell, title: page1.title };
  };
  const roll = async (way) => { if (how === 'the keys') await page.keyboard.press(way < 0 ? '+' : '-'); else await page.mouse.wheel(0, way * 100); };
  /** Rolled until `done` says so. */
  const until = async (way, most, done, gap = 160) => {
    for (let n = 1; n <= most; n += 1) {
      await roll(way);
      await sleep(gap);
      if (done(await seen())) return n;
    }
    return -1;
  };
  // Into a galaxy with stars (the wheel; + goes in at the middle).
  const inside = (s) => / (GALAXY|SYSTEM|STAR|PLANET)$/.test(s.title);
  const near = (s) => / (SYSTEM|STAR|PLANET)$/.test(s.title);
  let found = null;
  for (const [px, py] of [[0.4, 0.4], [0.62, 0.42], [0.33, 0.62], [0.55, 0.65], [0.7, 0.3], [0.25, 0.3], [0.5, 0.5]]) {
    await page.mouse.move(WIDE * px, TALL * py);
    let at = null;
    // (A few rolls at the spot, then the + key, which goes in to the galaxy nearest the middle.)
    for (let n = 0; n < 40 && !inside(at ?? (await seen())); n += 1) { if (n < 6) await page.mouse.wheel(0, -100); else await page.keyboard.press('+'); await sleep(150); at = await seen(); }
    if (inside(at ?? (await seen()))) {
      await page.mouse.move(WIDE / 2, TALL / 2);
      for (let n = 0; n < 80 && !near(at); n += 1) { await page.mouse.wheel(0, -100); await sleep(120); at = await seen(); }
      await sleep(1500);
      // A star well aside. Where none stands in this one's sky, a few rolls out, where there are more.
      const aside = (now) => (now.suns ?? []).filter(([k, x, y]) => k !== now.visit && x * now.cell > 120 && x * now.cell < WIDE * 0.6 && y * now.cell > 120 && y * now.cell < TALL - 200 && Math.hypot(x * now.cell - WIDE / 2, y * now.cell - TALL / 2) > 200);
      at = await seen();
      for (let n = 0; n < 40 && inside(at) && aside(at).length === 0; n += 1) { await page.mouse.wheel(0, 100); await sleep(n < 8 ? 450 : 200); at = await seen(); }
      await sleep(1500);
      at = await seen();
      const far = aside(at);
      if (inside(at) && far.length > 0) { found = far[far.length - 1]; break; }
    }
    for (let n = 0; n < 8 && !/COSMOS$/.test((await seen()).title); n += 1) { await page.keyboard.press('Escape'); await sleep(900); }
    await page.keyboard.press('Escape');
    await sleep(900);
  }
  if (found === null) { wrong.push(`${name}: no star to mark was found`); await context.close(); return; }
  const from = await seen();
  // (The view turns slowly by itself, so the star is followed as a hand follows it: read twice, and pressed where it will be. The steadiest of those aside.)
  const at0 = Date.now();
  await sleep(500);
  const later = await seen();
  const gone = Date.now() - at0;
  const steady = later.suns.flatMap(([one, sx, sy]) => {
    const was = from.suns.find(([other]) => other === one);
    if (was === undefined || one === from.visit || sx * from.cell < 100 || sx * from.cell > WIDE * 0.62 || sy * from.cell < 100 || sy * from.cell > TALL - 190 || Math.hypot(sx * from.cell - WIDE / 2, sy * from.cell - TALL / 2) < 180) return [];
    return [{ k: one, x: sx, y: sy, vx: (sx - was[1]) / gone, vy: (sy - was[2]) / gone, others: Math.min(...later.suns.filter(([o]) => o !== one).map(([, ox, oy]) => Math.hypot(ox - sx, oy - sy)), 1e9) }];
  }).filter((one) => one.others > 14).sort((a, b) => Math.hypot(a.vx, a.vy) - Math.hypot(b.vx, b.vy));
  if (steady.length === 0) { wrong.push(`${name}: no star stood still enough to click`); await context.close(); return; }
  let k = -1;
  for (const one of steady) if (k < 0 && !(await crossAt(page, (one.x + 0.5) * from.cell, (one.y + 0.5) * from.cell))) k = one.k;
  if (k < 0) { wrong.push(`${name}: every star is under a crash mark`); await context.close(); return; }
  let marked = null;
  for (let n = 0; n < 3 && (marked === null || (marked.clicked?.star === -1 && marked.visit === from.visit)); n += 1) marked = await clickStar(page, seen, k, 60);
  if (marked === null) { wrong.push(`${name}: the star to click is under a crash mark`); await context.close(); return; }
  if (marked.mark.star !== k) wrong.push(`${name}: the click marked ${marked.mark.star}, not ${k} (${JSON.stringify(marked.clicked)})`);
  if (marked.visit !== from.visit) wrong.push(`${name}: the click flew off`);
  await page.mouse.move(WIDE / 2 - 300, TALL / 2 + 200);
  const shots = require('node:path').join(__dirname, '..', 'Temp', 'shots');
  require('node:fs').mkdirSync(shots, { recursive: true });
  const shot = (what) => page.screenshot({ path: `${shots}/omega-mark-${WIDE}-${how === 'the keys' ? 'keys' : 'wheel'}-${what}.png` });
  await shot('marked');
  const rolls = await until(-1, 40, (s) => s.mark.arrived);
  await sleep(1500);
  const there = await seen();
  await shot('there');
  if (rolls < 0) wrong.push(`${name}: forty rolls never got to the star`);
  else if (there.visit !== k || !near(there)) wrong.push(`${name}: got to ${there.visit}, not ${k}: ${there.title}`);
  const back = await until(1, 40, (s) => s.mark.t === 0 && s.visit === from.visit, 260);
  await sleep(1200);
  const home = await seen();
  if (back < 0) wrong.push(`${name}: forty rolls out never got back`);
  if (home.mark.star !== k) wrong.push(`${name}: back, and the star is no longer marked`);
  await page.keyboard.press('Escape');
  await sleep(500);
  const card = (await seen()).mark.star === k;
  if (card) {
    await page.keyboard.press('Escape');
    await sleep(500);
  }
  const let_go = await seen();
  if (let_go.mark.star !== -1) wrong.push(`${name}: ESC did not let it go`);
  if (let_go.visit !== from.visit || let_go.title !== home.title) wrong.push(`${name}: ESC did more than let it go: ${home.title} to ${let_go.title}`);
  console.log(`${name}: star ${k} from ${from.visit}, there in ${rolls} rolls (${there.title.split(' · ').pop()}), back in ${back}, ${card ? 'one ESC put the card away, the next' : 'ESC'} ${let_go.mark.star === -1 ? 'let it go' : 'did not'}`);
  await picks(page, seen, [WIDE, TALL], name, wrong);
  await context.close();
}

async function main() {
  const browser = await chromium.launch({ executablePath: findChrome(), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars'] });
  const wrong = [];
  // (`--only 0`: the first of the three alone.)
  const only = process.argv.indexOf('--only');
  for (const [size, how] of [[[1920, 1080], 'the wheel'], [[1920, 1080], 'the keys'], [[1280, 720], 'the wheel']].filter((_, n) => only < 0 || n === Number(process.argv[only + 1]))) await journey(browser, size, how, wrong);
  for (const each of wrong) console.log(`WRONG ${each}`);
  console.log(`${PICKS.right} of ${PICKS.asked} picks marked (${PICKS.missed} pressed beside a star that had slid on, ${PICKS.crossed} left for a crash mark)`);
  if (only < 0 && PICKS.asked < 20) wrong.push(`only ${PICKS.asked} picks were made`);
  console.log(wrong.length === 0 ? 'every claim holds' : `${wrong.length} claims broken`);
  await browser.close();
  process.exit(wrong.length === 0 ? 0 : 1);
}
main().catch((error) => {
  console.error(error);
  process.exit(1);
});
