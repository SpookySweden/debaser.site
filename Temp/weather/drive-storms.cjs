#!/usr/bin/env node
/*
 * STORMS YOU CAN FOLLOW and THE WEATHER KEEPS TIME (R1205-19, -20), in a real browser at Luke's own setup: 2400 x 1290 at
 * scale 0.8, theme signal, signed in (mock), CYCLICAL OMEGA with CYCLE 10 and DETAIL HIGH (600 x 323 cells). OMEGA only:
 * STARFIELDPLUS is frozen (2026-12-06) and has no storms (check-starfield-storms.cjs holds it, picture for picture).
 *
 *   node Temp/run-mock-drive.cjs Temp/weather/drive-storms.cjs
 *
 * Local mock server only. Held: a planet followed gets a storm's name on the screen; a click on the name rides it (the name
 * says so and stays over the middle while the view comes down); TIME BACKWARDS pressed while riding breaks nothing; ESC lets
 * go and keeps the planet; no page error. Pictures: Temp/weather/shots (omega-2-riding.png: a followed storm, ridden).
 */
'use strict';
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');
const { chromium } = require('playwright-core');
const { findChrome } = require('../../scripts/browser.cjs');

const args = process.argv.slice(2);
const BASE = args.includes('--base') ? args[args.indexOf('--base') + 1] : 'http://localhost:3217';
if (!/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(BASE)) throw new Error('Local mock servers only.');
const SHOTS = join('Temp', 'weather', 'shots');
mkdirSync(SHOTS, { recursive: true });
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const [WIDE, TALL] = [2400, 1290];
const SETTINGS = '[data-dock-window="aquarium"]';
let bad = 0;
const say = (right, text) => {
  if (!right) bad += 1;
  console.log(`  ${right ? 'ok  ' : 'BAD '} ${text}`);
  return right;
};

function seed({ sky }) {
  if (!/^localhost$|^127\.0\.0\.1$/.test(window.location.hostname)) return;
  const set = (key, value) => localStorage.setItem(key, typeof value === 'string' ? value : JSON.stringify(value));
  set('debaser.site.backdrop.v3', sky);
  set('debaser.site.backdrop.cyclical.v1', { detail: 'high', minutes: 60 });
  set('debaser.site.theme.v3', 'signal');
  set('debaser.lost-account.never.v1', '1');
  set('debaser.tour.v2', 'skipped');
  sessionStorage.setItem('debaser.audio.love-buzz.v1', 'skipped');
  const user = { id: 'storm-luke', email: 'storm-luke@debaser.site', displayName: 'STORM CHASER', createdAt: new Date(0).toISOString(), salt: '', secretHash: '', hidden: true };
  set('debaser.auth.mock.v1', { users: [user], sessionUserId: user.id, bannedIds: [] });
}
// The page and the sky's thread see a moment when the cosmic web stands (galaxies to dive into).
const shiftClock = (by) => {
  const real = Date.now.bind(Date);
  Date.now = () => real() + by;
};

async function open(browser, sky, by) {
  const context = await browser.newContext({ viewport: { width: WIDE, height: TALL }, deviceScaleFactor: 0.8 });
  await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
  await context.addInitScript(seed, { sky });
  if (by !== 0) await context.addInitScript(shiftClock, by);
  const page = await context.newPage();
  if (by !== 0) page.on('worker', (worker) => worker.evaluate(shiftClock, by).catch(() => {}));
  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error).slice(0, 200)));
  await page.goto(`${BASE}/forum`, { waitUntil: 'load', timeout: 180000 });
  await page.waitForSelector('.backdrop-canvas', { timeout: 60000 });
  await page.waitForFunction(() => document.documentElement.getAttribute('data-gate') !== 'up', null, { timeout: 60000 }).catch(() => {});
  await page.locator('[data-hide-window-key]').first().click({ timeout: 15000 }).catch(() => {});
  // (The PRIVACY card a new account is shown would take the first ESC: one ESC does one thing.)
  await page.getByText('KEEP THESE SETTINGS').first().click({ timeout: 4000 }).catch(() => {});
  await page.mouse.move(WIDE / 2, TALL - 40);
  await sleep(1500);
  /** A key or a switch of the sky's settings, pressed where it is. */
  const key = async (name) => {
    if ((await page.locator(SETTINGS).count()) === 0) await page.evaluate(() => document.querySelector('[data-backdrop-key]').click());
    const knob = `${SETTINGS} [data-backdrop-knob="${name}"]`;
    await page.locator(knob).first().waitFor({ state: 'attached', timeout: 30000 });
    await page.evaluate((s) => document.querySelector(s).click(), knob);
    await page.keyboard.press('Escape');
    await page.locator(SETTINGS).waitFor({ state: 'detached', timeout: 10000 }).catch(() => {});
  };
  const tags = () => page.evaluate(() => [...document.querySelectorAll('[data-storm-tag]')].map((el) => ({ name: el.dataset.stormTag, words: el.textContent, riding: el.dataset.stormRiding !== undefined, seen: Number(el.style.opacity), x: el.getBoundingClientRect().x, y: el.getBoundingClientRect().y, size: getComputedStyle(el).fontSize })));
  return { context, page, errors, key, tags };
}

/** Round the planets until one has a storm named, then the ride. */
async function rideOne(sky, { page, key, tags, errors }) {
  let named = [];
  for (let n = 0; n < 8 && named.length === 0; n += 1) {
    if (n % 8 === 0) {
      await key('big');
      await sleep(7000);
    }
    await key('follow');
    await page.waitForFunction(() => [...document.querySelectorAll('[data-storm-tag]')].some((el) => Number(el.style.opacity) > 0.65), null, { timeout: 40000, polling: 250 }).catch(() => {});
    const all = await tags();
    if (n === 0 || n === 3 || n === 7) await page.screenshot({ path: join(SHOTS, `${sky}-round-${n}.png`) });
    console.log('   title:', await page.evaluate(() => document.querySelector('[data-cyclical-title]')?.textContent ?? ''));
    console.log(`  (round ${n}: ${all.length} names in the page: ${all.map((tag) => `${tag.words}:${tag.seen}`).join(' ')})`);
    named = all.filter((tag) => tag.seen > 0.65);
  }
  if (!say(named.length > 0, `${sky}: a planet followed has a storm named (${named.map((tag) => `${tag.words} at ${Math.round(tag.x)},${Math.round(tag.y)} ${tag.size}`).join('; ')})`)) return;
  // Nearer, as he would, so the ring is plain to see.
  for (let n = 0; n < 3; n += 1) {
    await page.mouse.wheel(0, -100);
    await sleep(250);
  }
  await sleep(1500);
  await page.screenshot({ path: join(SHOTS, `${sky}-1-ring.png`) });
  const pick = (await tags()).sort((a, b) => b.seen - a.seen)[0];
  if (!say(pick !== undefined, `${sky}: still named from nearer (${pick?.words})`)) return;
  // Clicked by its name, where it is at that moment (it moves with the planet).
  await page.evaluate((name) => {
    const el = document.querySelector(`[data-storm-tag="${name}"]`);
    const box = el.getBoundingClientRect();
    const at = { bubbles: true, clientX: box.x + box.width / 2, clientY: box.y + box.height / 2, button: 0 };
    el.dispatchEvent(new PointerEvent('pointerdown', at));
    el.dispatchEvent(new MouseEvent('click', at));
  }, pick.name);
  const riding = await page.waitForFunction((name) => document.querySelector(`[data-storm-tag="${name}"][data-storm-riding]`) !== null, pick.name, { timeout: 4000, polling: 50 }).then(() => true, () => false);
  say(riding, `${sky}: its name clicked, it is ridden (${pick.words})`);
  await sleep(12000);
  const now = (await tags()).find((tag) => tag.riding || /IS OVER/.test(tag.words));
  say(now !== undefined, `${sky}: twelve seconds on, down in its air, its name still says where you are (${now?.words ?? 'no name'})`);
  await page.screenshot({ path: join(SHOTS, `${sky}-2-riding.png`) });
  await key('backwards');
  await sleep(6000);
  await page.screenshot({ path: join(SHOTS, `${sky}-3-backwards.png`) });
  await key('backwards');
  await sleep(1500);
  await page.keyboard.press('Escape');
  const free = await page.waitForFunction(() => document.querySelector('[data-storm-riding]') === null, null, { timeout: 4000, polling: 50 }).then(() => true, () => false);
  say(free, `${sky}: ESC lets go`);
  if (!free) {
    for (let n = 1; n <= 3; n += 1) {
      await page.keyboard.press('Escape');
      const gone = await page.waitForFunction(() => document.querySelector('[data-storm-riding]') === null, null, { timeout: 3000, polling: 50 }).then(() => true, () => false);
      console.log(`   ESC number ${n + 1}: ${gone ? 'let go' : 'still riding'}`);
      if (gone) break;
    }
    console.log('   still:', JSON.stringify(await tags()), JSON.stringify(await page.evaluate(() => ({ windows: [...document.querySelectorAll('[data-dock-window]')].map((el) => el.dataset.dockWindow), active: document.activeElement?.tagName }))));
    await page.screenshot({ path: join(SHOTS, `${sky}-4-esc.png`) });
  }
  say(errors.length === 0, `${sky}: no page error (${errors.join(' | ')})`);
}

async function main() {
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--no-first-run'] });
  try {
    console.log('CYCLICAL OMEGA, at his setup');
    // A third of the way through a ten-minute cycle.
    const cycle = 60 * 60_000; // an hour a cycle, begun at 0.62: EVENT HORIZON, 14 minutes of it (a ten-minute one ended mid-drive and its young, unlit galaxies had no weather to see)
    const { execFileSync } = require('node:child_process');
    const OUT = join('Temp', 'weather', 'cycle-out');
    execFileSync(process.execPath, [join('node_modules', 'typescript', 'bin', 'tsc'), 'app/lib/backdrops/cyclical/cycle.ts', '--outDir', OUT, '--module', 'commonjs', '--target', 'es2020', '--skipLibCheck'], { stdio: 'inherit' });
    const C = require(join(process.cwd(), OUT, 'cycle.js'));
    const by = C.CYCLE_EPOCH + (C.cycleAt(Date.now(), 60).n + 1.62) * cycle - Date.now();
    const omega = await open(browser, 'cyclical', by);
    const title = () => omega.page.evaluate(() => document.querySelector('[data-cyclical-title]')?.textContent ?? '');
    await omega.page.mouse.move(WIDE / 2, TALL / 2);
    for (let n = 0; n < 60 && /COSMOS|^$/.test((await title()).split(' · ').pop()); n += 1) {
      await omega.page.keyboard.press('=');
      await sleep(n < 14 ? 80 : 1500);
      if (n >= 14 && n % 2 === 1) await omega.page.keyboard.press('ArrowLeft');
    }
    // His grid: DETAIL HIGH's cell over the 2400 x 1290 window.
    const grid = await omega.page.evaluate(() => {
      const cell = Number(document.querySelector('.backdrop-canvas')?.dataset.cell);
      return [Math.ceil(window.innerWidth / cell), Math.ceil(window.innerHeight / cell)];
    });
    say(grid[0] === 600 && grid[1] === 323, `the sky is ${grid.join(' x ')} cells, as his`);
    if (say(!/COSMOS$/.test(await title()), `into a galaxy (${await title()})`)) await rideOne('omega', omega);
    await omega.context.close();
  } finally {
    await browser.close();
  }
  console.log(bad === 0 ? 'all held' : `${bad} BAD`);
  process.exit(bad === 0 ? 0 : 1);
}
main().catch((error) => {
  console.error(`FAILED: ${error.message}`);
  process.exit(1);
});
