#!/usr/bin/env node
/*
 * STORMS YOU CAN FOLLOW and THE WEATHER KEEPS TIME (R1205-19, -20), in a real browser at Luke's own setup: 2400 x 1290 at
 * scale 0.8, theme signal, signed in (mock), CYCLICAL OMEGA with DETAIL HIGH (600 x 323 cells). OMEGA only: STARFIELDPLUS is
 * frozen (2026-12-06) and has no storms (check-starfield-storms.cjs holds it, picture for picture).
 *
 *   node Temp/weather/run.cjs Temp/weather/drive-storms.cjs            (--rocky: a world with ground, not one of gas)
 *
 * Local mock server only. Where it goes is chosen before the browser opens, with the sky's own code (`place.cjs`: a galaxy, a
 * planet and a storm there that lasts), and handed to the page's sky as a saved scene: the same storm every run. Held: the
 * storm chosen is named on the screen; a real click on its name rides it; twelve seconds on its name still says so; TIME
 * BACKWARDS and back breaks nothing; then ESC, one press, three times over (the keyboard on the page, on the background's own
 * key, and the key held down): it lets go, and no window closes, the planet stays followed and the view where it was; the next
 * ESC is the window's, as ever. No page error. Pictures: Temp/weather/shots (omega-2-riding.png: a followed storm, ridden).
 */
'use strict';
const { execFileSync } = require('node:child_process');
const { existsSync, mkdirSync } = require('node:fs');
const { join } = require('node:path');
const { chromium } = require('playwright-core');
const { findChrome } = require('../../scripts/browser.cjs');
const { facing, loadOf, stormyPlace } = require('./place.cjs');

const args = process.argv.slice(2);
const BASE = args.includes('--base') ? args[args.indexOf('--base') + 1] : 'http://localhost:3217';
if (!/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(BASE)) throw new Error('Local mock servers only.');
const ROCKY = args.includes('--rocky');
const SHOTS = join('Temp', 'weather', 'shots');
mkdirSync(SHOTS, { recursive: true });
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const [WIDE, TALL] = [2400, 1290];
const SETTINGS = '[data-dock-window="aquarium"]';
// (A cloud machine has Playwright's own Chromium and no Chrome where `findChrome` looks.)
const CLOUDS = '/opt/pw-browsers/chromium';
const chrome = () => (existsSync(CLOUDS) ? CLOUDS : findChrome());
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
/** Keeps the sky's thread (`__sky`), to hand it a scene, and what the page last sent it (`__sent`: its actions). */
const holdSky = () => {
  const Real = window.Worker;
  window.__sent = [];
  window.Worker = class extends Real {
    postMessage(message, ...rest) {
      if (message?.type === 'init' && message.engine === 'cyclical') window.__sky = this;
      if (message?.type === 'action' && !message.name.startsWith('home-pick')) window.__sent.push(message.name);
      return super.postMessage(message, ...rest);
    }
  };
};

async function open(browser, sky) {
  const context = await browser.newContext({ viewport: { width: WIDE, height: TALL }, deviceScaleFactor: 0.8 });
  await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
  await context.addInitScript(seed, { sky });
  await context.addInitScript(holdSky);
  const page = await context.newPage();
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
    // (Shut by its own key: an ESC would be the ride's.)
    await page.evaluate(() => document.querySelector('[data-backdrop-key]').click());
    await page.locator(SETTINGS).waitFor({ state: 'detached', timeout: 10000 }).catch(() => {});
  };
  const tags = () => page.evaluate(() => [...document.querySelectorAll('[data-storm-tag]')].map((el) => ({ name: el.dataset.stormTag, words: el.textContent, riding: el.dataset.stormRiding !== undefined, wide: el.offsetWidth, high: el.offsetHeight, seen: Number(el.style.opacity), x: el.getBoundingClientRect().x, y: el.getBoundingClientRect().y, size: getComputedStyle(el).fontSize })));
  return { context, page, errors, key, tags };
}

const PRESSES = [
  ['with the keyboard on the page', (page) => page.evaluate(() => document.activeElement?.blur?.())],
  ["with the keyboard on the background's key", (page) => page.evaluate(() => document.querySelector('[data-backdrop-key]').focus())],
  ['held down', (page) => page.evaluate(() => document.activeElement?.blur?.())],
];

/** The storm chosen, named; ridden; TIME turned round; and let go of. */
async function rideOne(sky, place, { page, key, tags, errors }) {
  const tag = page.locator(`[data-storm-tag="${place.name}"]`);
  const until = (test, wait, given) => page.waitForFunction(test, given, { timeout: wait, polling: 50 }).then(() => true, () => false);
  const ridden = () => until((name) => document.querySelector(`[data-storm-tag="${name}"][data-storm-riding]`) !== null, 8000, place.name);
  /** A press of the mouse where the name is at that moment (it moves with its planet). */
  const click = async () => {
    for (let n = 0; n < 5; n += 1) {
      const box = await tag.boundingBox().catch(() => null);
      if (box === null) return false;
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
      if (await until((name) => document.querySelector(`[data-storm-tag="${name}"][data-storm-riding]`) !== null, 1500, place.name)) return true;
    }
    return false;
  };
  const land = async () => {
    await page.evaluate((load) => window.__sky.postMessage({ type: 'action', name: load }), loadOf(place.scene));
    return until((name) => Number(document.querySelector(`[data-storm-tag="${name}"]`)?.style.opacity ?? 0) > 0.65, 40000, place.name);
  };
  if (!say(await land(), `${sky}: the storm chosen is named (${(await tags()).map((one) => `${one.words} at ${Math.round(one.x)},${Math.round(one.y)} ${one.size}`).join('; ')})`)) return;
  // (Named at its planet's edge, a little fainter and with no ring, while it is round the far side: the picture waits for it to come round.)
  const inSight = () => until((name) => Number(document.querySelector(`[data-storm-tag="${name}"]`)?.style.opacity ?? 0) > 0.95, 40000, place.name);
  const near = await inSight();
  console.log(`   ${near ? 'round on the near side, ringed' : 'still round the far side'}`);
  // Two short pushes on a trackpad with the pointer on the name: a notch or two of zoom, not one for each of its thirty events.
  // (Any name in sight: the storm chosen may be going round the edge just then.)
  const some = page.locator('[data-storm-tag]').first();
  const box = await some.boundingBox({ timeout: 20000 });
  await page.evaluate(() => (window.__sent.length = 0));
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.evaluate(() => {
    const el = document.querySelector('[data-storm-tag]');
    for (let n = 0; n < 30; n += 1) el.dispatchEvent(new WheelEvent('wheel', { deltaY: -4, bubbles: true }));
  });
  const rolled = (await page.evaluate(() => window.__sent.join(' '))).split(' ').filter((one) => one === 'wheel-in').length;
  say(rolled >= 1 && rolled <= 3, `${sky}: a trackpad's push over a name zooms ${rolled} notch(es)`);
  await page.mouse.move(WIDE / 2, TALL - 40);
  for (let n = 0; n < 2; n += 1) await page.keyboard.press('+').then(() => sleep(400));
  await sleep(1200);
  // The room the sky keeps for a name (storms.ts, in screen pixels) is at least what it takes on the page.
  const fits = (one, hint) => one.wide <= Math.max(one.words.replace(/ESC OR.*/, '').length * 13.2, hint ? 20 * 10.6 : 0) + 8 + 1 && one.high <= 38 + (hint ? 24 : 0) + 1;
  const named = await tags();
  say(named.length > 0 && named.every((one) => parseFloat(one.size) >= 20 && fits(one, false)), `${sky}: names are large and take no more room than is kept for them (${named.map((one) => `${one.words} ${one.size} ${one.wide}x${one.high}`).join('; ')})`);
  await page.screenshot({ path: join(SHOTS, `${sky}-1-ring.png`) });
  await inSight();
  if (!say(await click(), `${sky}: its name clicked, it is ridden (STORM ${place.name})`)) return;
  await page.mouse.move(WIDE / 2, TALL - 40);
  await sleep(12000);
  const now = (await tags()).find((one) => one.riding);
  say(now?.name === place.name, `${sky}: twelve seconds on, down in its air, its name still says where you are (${now?.words ?? 'no name'})`);
  say(now !== undefined && now.words.endsWith('ESC OR DRAG TO LEAVE') && fits(now, true), `${sky}: and how to leave is written under it (${now?.words} ${now?.wide}x${now?.high})`);
  await page.screenshot({ path: join(SHOTS, `${sky}-2-riding.png`) });
  await key('backwards');
  await sleep(4000);
  await page.screenshot({ path: join(SHOTS, `${sky}-3-backwards.png`) });
  await key('backwards');
  await sleep(500);
  say((await tags()).some((one) => one.riding), `${sky}: BACKWARDS, and forward again: still ridden`);

  const windows = () => page.evaluate(() => [...document.querySelectorAll('[data-dock-window]')].map((el) => el.dataset.dockWindow).join(' '));
  const where = () => page.evaluate(() => (document.querySelector('[data-cyclical-title]')?.textContent ?? '').split(' · ').pop());
  for (const [how, ready] of PRESSES) {
    if (!(await until(() => document.querySelector('[data-storm-riding]') !== null, 200))) {
      if (!say((await land()) && (await click()) && (await ridden()), `${sky}: ridden again, for ESC ${how}`)) return;
      await page.mouse.move(WIDE / 2, TALL - 40);
    }
    await ready(page);
    const [open, place0] = [await windows(), await where()];
    await page.evaluate(() => (window.__sent.length = 0));
    await page.keyboard.down('Escape');
    // (Held: Playwright sends each further `down` as the key's own repeat.)
    if (how === 'held down') for (let n = 0; n < 12; n += 1) await sleep(60).then(() => page.keyboard.down('Escape'));
    await page.keyboard.up('Escape');
    say(await until(() => document.querySelector('[data-storm-riding]') === null, 4000), `${sky}: ESC, one press ${how}, lets go`);
    await sleep(700);
    const sent = await page.evaluate(() => window.__sent.join(' '));
    say((await windows()) === open && (await where()) === place0 && sent === 'storm:', `${sky}: and does nothing else (windows "${open}" then "${await windows()}"; ${place0} then ${await where()}; the sky told "${sent}")`);
  }
  // With nothing ridden an ESC is what it was: the window in front takes it, and with none the sky.
  const open = await windows();
  await page.evaluate(() => (window.__sent.length = 0));
  await page.keyboard.press('Escape');
  await sleep(700);
  const sent = await page.evaluate(() => window.__sent.join(' '));
  say(open === '' ? sent === 'wide' : sent === '' && (await windows()) !== open, `${sky}: the next ESC is ${open === '' ? "the sky's" : "the front window's"}, as ever (windows "${open}" then "${await windows()}"; the sky told "${sent}")`);

  // A drag begun on the ridden name's own words leaves too. (Last: a press on the planet opens its EDIT card, as ever.)
  // (Twice, if its world turns it out of sight first: each landing is the same place at the same moment.)
  const again = async () => (await land()) && (await inSight()) && (await click());
  if (say((await again()) || (await again()), `${sky}: ridden again, for a drag`)) {
    await sleep(1500);
    const at = await page.locator('[data-storm-riding]').boundingBox();
    if (at !== null) {
      await page.mouse.move(at.x + at.width / 2, at.y + at.height / 2);
      await page.mouse.down();
      await page.mouse.move(at.x + at.width / 2 + 160, at.y + at.height / 2 + 20, { steps: 8 });
      await sleep(300);
      await page.mouse.up();
    }
    say(await until(() => document.querySelector('[data-storm-riding]') === null, 3000), `${sky}: a drag begun on its name lets go`);
    await page.mouse.move(WIDE / 2, TALL - 40);
  }
  say(errors.length === 0, `${sky}: no page error (${errors.join(' | ')})`);
}

async function main() {
  const OUT = join('Temp', 'weather', 'omega-out');
  // (Its type errors are the build's to judge: this only needs the code.)
  try {
    execFileSync(process.execPath, [join('node_modules', 'typescript', 'bin', 'tsc'), 'app/lib/backdrops/cyclical/dive.ts', 'app/lib/backdrops/cyclical/def.ts', 'app/lib/backdrops/engine.ts', 'app/lib/backdrops/knobs.ts', '--outDir', OUT, '--rootDir', 'app/lib', '--module', 'commonjs', '--target', 'es2020', '--moduleResolution', 'node', '--skipLibCheck', '--esModuleInterop'], { stdio: 'ignore' });
  } catch {
    /* as above */
  }
  const place = stormyPlace(join(process.cwd(), OUT, 'backdrops'), ROCKY);
  place.scene.sky.galaxy.visit.yaw = facing(join(process.cwd(), OUT, 'backdrops'), place);
  console.log(`galaxy ${place.seed}, sun ${place.system}, planet ${place.planet}: STORM ${place.name}`);
  const browser = await chromium.launch({ executablePath: chrome(), headless: true, args: ['--no-first-run'] });
  try {
    console.log('CYCLICAL OMEGA, at his setup');
    const omega = await open(browser, 'cyclical');
    await omega.page.waitForFunction(() => window.__sky !== undefined, null, { timeout: 30000 });
    // His grid: DETAIL HIGH's cell over the 2400 x 1290 window.
    const grid = await omega.page.evaluate(() => {
      const cell = Number(document.querySelector('.backdrop-canvas')?.dataset.cell);
      return [Math.ceil(window.innerWidth / cell), Math.ceil(window.innerHeight / cell)];
    });
    say(grid[0] === 600 && grid[1] === 323, `the sky is ${grid.join(' x ')} cells, as his`);
    await rideOne(ROCKY ? 'omega-rocky' : 'omega', place, omega);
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
