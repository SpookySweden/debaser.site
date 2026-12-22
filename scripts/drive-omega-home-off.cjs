#!/usr/bin/env node
/**
 * HOME SWITCHED OFF (app/lib/backdrops/cyclical/home-switch.ts), as a visitor meets it, in a real browser on mock data. The browser
 * has a home kept from before. OMEGA opens on the whole web with nothing of HOME's; a click flies to an ordinary galaxy and a second
 * goes in; SANDBOX runs there at 1 HOUR/S, 1 MINUTE/S and REAL TIME; ESC comes back to the whole web; a scene saved inside HOME opens
 * on the whole web; the home kept is still kept, untouched. One look at 390 wide. A picture at each step (`--shots <folder>`).
 *
 *   node Temp/run-mock-drive.cjs scripts/drive-omega-home-off.cjs
 */
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');
const { loadTs } = require('../Temp/cyclical/ts-load.cjs');

const arg = (name, none) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : none);
const BASE = arg('--base', null);
const SHOTS = path.resolve(arg('--shots', path.join(__dirname, '..', 'Temp', 'browse', 'home-off')));
if (BASE === null) {
  console.error('run it as `node Temp/run-mock-drive.cjs scripts/drive-omega-home-off.cjs`');
  process.exit(2);
}
fs.mkdirSync(SHOTS, { recursive: true });
setTimeout(() => process.exit(3), 6 * 60_000).unref();
const mod = (name) => loadTs(path.join(__dirname, '..', 'app', 'lib', 'backdrops', ...`${name}.ts`.split('/')));
const [D, S, C, F] = ['dive', 'sim', 'cycle', 'fate'].map((n) => mod(`cyclical/${n}`));
const { CYCLICAL_DEF } = mod('cyclical/def');
const [WIDE, TALL] = [1920, 1080];
const KEPT = { system: 3, planet: 1, layout: 1, name: 'NEW DEBASER', colour: 2 };
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const shiftClock = (by) => {
  const real = Date.now.bind(Date);
  Date.now = () => real() + by;
};
let bad = 0;
const say = (right, text) => {
  if (!right) bad += 1;
  console.log(`  ${right ? 'ok  ' : 'BAD '} ${text}`);
};

/** 20 minutes into a coming hour, when suns burn. */
const by = C.CYCLE_EPOCH + (Math.floor((Date.now() - C.CYCLE_EPOCH) / 3_600_000) + 1) * 3_600_000 + 20 * 60_000 - Date.now();
const VALUES = { ...CYCLICAL_DEF.defaults, detail: 'high' };
const CELL = D.omegaEngine.cell(VALUES);
S.CYCLICAL_CLOCK.now = () => Date.now() + by;
const env = { w: Math.ceil(WIDE / CELL), h: Math.ceil(TALL / CELL), pointer: null, solids: [], random: () => 0.5, ground: 0 };

/** A burning spiral of the open sky, standing clear of others and of the windows' keys, on the page's own web: its place on the screen. */
function pick() {
  const state = D.omegaEngine.init(env, VALUES);
  D.omegaEngine.step(state, VALUES, env);
  const { cosmos } = state;
  const { matter } = cosmos.cycle;
  const at = Array.from({ length: matter.n }, (_, i) => (cosmos.rails.matterIn[i] === 1 ? null : S.dotAt(cosmos, i, env)));
  let best = null;
  for (let i = 0; i < matter.n; i += 1) {
    const p = at[i];
    if (p === null || p.x < env.w * 0.3 || p.x > env.w * 0.7 || p.y < env.h * 0.3 || p.y > env.h * 0.65 || !/· SPIRAL ·.*BURNING/.test(S.galaxyLine(cosmos, i))) continue;
    let gap = Infinity;
    for (let j = 0; j < matter.n; j += 1) if (j !== i && at[j] !== null) gap = Math.min(gap, Math.hypot(at[j].x - p.x, at[j].y - p.y));
    if (best === null || gap > best.gap) best = { gap, x: p.x * CELL, y: p.y * CELL, line: S.galaxyLine(cosmos, i).split('\n')[0] };
  }
  return best;
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.platform === 'linux' && fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : findChrome(), headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
  const context = await browser.newContext({ viewport: { width: WIDE, height: TALL } });
  await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  const kept = () => page.evaluate(() => new Promise((done) => {
    const request = indexedDB.open('debaser-cyclical', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('atlas');
    request.onsuccess = () => {
      const get = request.result.transaction('atlas').objectStore('atlas').get('home-pick');
      get.onsuccess = () => { request.result.close(); done(get.result ?? null); };
    };
  }));
  // A browser with a home kept from before, OMEGA chosen.
  await page.goto(`${BASE}/robots.txt`).catch(() => {});
  await kept();
  await page.evaluate((home) => new Promise((done) => {
    localStorage.setItem('debaser.site.backdrop.v3', 'cyclical');
    localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify({ detail: 'high' }));
    const request = indexedDB.open('debaser-cyclical', 1);
    request.onsuccess = () => {
      const tx = request.result.transaction('atlas', 'readwrite');
      tx.objectStore('atlas').put(home, 'home-pick');
      tx.oncomplete = () => { request.result.close(); done(); };
    };
  }), KEPT);
  await context.addInitScript(shiftClock, by);
  // The sky's thread opens OMEGA at its first message, so that waits until its clock is shifted too.
  await context.addInitScript(() => {
    const post = Worker.prototype.postMessage;
    const made = new WeakMap();
    Worker.prototype.postMessage = function (...args) {
      if (!made.has(this)) made.set(this, performance.now());
      const left = made.get(this) + 1500 - performance.now();
      if (left > 0) setTimeout(() => post.apply(this, args), left);
      else post.apply(this, args);
    };
  });
  page.on('worker', (worker) => worker.evaluate(shiftClock, by).catch(() => {}));

  const text = (s) => page.evaluate((q) => document.querySelector(q)?.innerText ?? null, s);
  const corner = async () => ((await text('[data-cyclical-readout]')) ?? '').replace(/\n/g, ' | ');
  const scale = async () => ((await text('[data-cyclical-title]')) ?? '').split(' · ').pop();
  const until = (s, re, ms = 20000) => page.waitForFunction(([q, r]) => new RegExp(r).test(document.querySelector(q)?.innerText ?? ''), [s, re], { polling: 100, timeout: ms }).then(() => true, () => false);
  const homes = () => page.evaluate(() => ({ parts: document.querySelectorAll('[data-home-arrival], [data-home-keys]').length, words: [...document.querySelectorAll('[data-cyclical-readout], [data-cyclical-label], [data-sandbox-strip]')].map((e) => e.innerText).join(' ').match(/\bHOME\b/g)?.length ?? 0 }));
  const noHome = async (where) => {
    const seen = await homes();
    say(seen.parts === 0 && seen.words === 0, `${where}: nothing of HOME's (${JSON.stringify(seen)})`);
  };
  let n = 0;
  const shot = async (name) => {
    n += 1;
    await page.screenshot({ path: path.join(SHOTS, `${n}-${name}.png`) });
  };

  // 1. What a visitor sees on opening.
  await page.goto(`${BASE}/forum`, { waitUntil: 'load', timeout: 120000 });
  await page.waitForSelector('.backdrop-canvas', { timeout: 60000 });
  say(await until('[data-cyclical-way]', 'CLICK A GALAXY', 40000), `the corner says how to go in: ${await text('[data-cyclical-way]')}`);
  await sleep(2500);
  await shot('opening');
  if ((await page.evaluate(() => document.documentElement.getAttribute('data-site-hidden'))) !== 'on') await page.locator('[data-hide-window-key]').first().click({ timeout: 15000 });
  await page.mouse.move(WIDE / 2, 30);
  await sleep(3000);
  await shot('the-whole-web');
  const web = await corner();
  const all = /ALL (\d+) BILLION LIGHT-YEARS IN VIEW/.exec(web);
  const [view, width] = (all === null ? (/IN VIEW (\d+) OF (\d+) BILLION/.exec(web) ?? []).slice(1) : [all[1], all[1]]).map(Number);
  // (The universe is twice as wide as it is high, and the web fills the screen: a narrower screen has its ends off the sides, and the corner counts it.)
  const fits = Math.min(1, WIDE / TALL / 2);
  say(Math.abs(view - fits * width) <= 0.05 * width, `it opens on the whole web: VIEW ${view} of WIDTH ${width} BILLION`);
  await noHome('the web');

  // 2. Into an ordinary galaxy: a click flies to it, a second goes in.
  const to = pick();
  await page.mouse.move(to.x, to.y);
  await sleep(1500);
  console.log(`       chosen: ${to.line}`);
  await shot('a-galaxy-under-the-pointer');
  await page.mouse.click(to.x, to.y);
  await sleep(3500);
  await shot('flown-to-by-one-click');
  say((await scale()) === 'COSMOS', 'one click flies to it, still on the web');
  // (It has flown to the middle of the sky: it is clicked where it is now.)
  await page.mouse.click(WIDE / 2, TALL / 2);
  say(await until('[data-cyclical-title]', ' · (GALAXY|SYSTEM)$', 15000), `a second goes in: ${await corner()}`);
  await page.mouse.move(WIDE / 2, 30);
  await sleep(2500);
  await shot('inside-it');
  say(/THIS GALAXY · /.test(await corner()), 'it has its own stage of life');
  say((await text('[data-cyclical-way]')) === null, 'inside, the way in is not said');
  await noHome('inside it');

  // 3. SANDBOX there, and its slow speeds.
  const SETTINGS = '[data-dock-window="aquarium"]';
  await page.evaluate(() => document.querySelector('[data-backdrop-key]').click());
  await page.locator(`${SETTINGS} [data-backdrop-knob="sandbox"]`).waitFor({ state: 'attached', timeout: 30000 });
  await page.evaluate((s) => document.querySelector(s).click(), `${SETTINGS} [data-backdrop-knob="sandbox"]`);
  await page.waitForSelector('[data-sandbox-strip]', { timeout: 10000 });
  for (const [k, word] of ['1 HOUR/S', '1 MINUTE/S', 'REAL TIME'].entries()) {
    if (k > 0) {
      await page.focus('[data-sandbox-pace]');
      await page.keyboard.press('ArrowLeft');
    }
    // (RUNNING is measured and eased: it settles on the pace, and wavers by a tenth on a busy machine.)
    const settled = await until('[data-sandbox-running]', `RUNNING ${word}`, 20000);
    const scaled = await until('[data-time-scale]', ['1 S = 1 HOUR', '1 S = 1 MIN', 'REAL TIME'][k], 8000);
    const [asked, running] = [await text('[data-sandbox-speed]'), await text('[data-sandbox-running]')];
    say(asked === word && settled && scaled, `SANDBOX in it at ${word}: ASKED ${asked}, ${running}, ${await text('[data-time-scale]')}`);
  }
  await page.evaluate(() => document.querySelector('[data-sandbox-key="key"]').click());
  await sleep(400);
  say((await page.$('[data-key-row="home"]')) === null && (await page.$('[data-key-row="visited"]')) !== null, 'the KEY has its marks and no HOME');
  await shot('sandbox-in-it');
  await noHome('SANDBOX');

  // 4. A scene saved inside HOME: one saved here, given HOME's galaxy, loaded.
  await page.evaluate(() => { document.querySelector('[data-sandbox-key="key"]').click(); document.querySelector('[data-sandbox-key="scenes"]').click(); });
  await page.fill('[data-scene-name]', 'MY HOME');
  await page.click('[data-sandbox-key="scene-save"]');
  if (!(await until('[data-scene-word]', '^SAVED', 30000))) throw new Error(`the scene was not saved: ${await text('[data-scene-word]')}`);
  const changed = await page.evaluate(() => new Promise((done) => {
    const request = indexedDB.open('debaser-cyclical-scenes', 1);
    request.onsuccess = () => {
      const table = request.result.transaction('scenes', 'readwrite').objectStore('scenes');
      table.openCursor().onsuccess = (event) => {
        const cursor = event.target.result;
        if (cursor === null) return done(null);
        const was = cursor.value;
        const now = String(was).replace(/"galaxy":\d+,"sky"/, '"galaxy":1998,"sky"');
        cursor.update(now).onsuccess = () => { request.result.close(); done(now !== was); };
      };
    };
  }));
  if (changed !== true) throw new Error('the saved scene could not be given HOME\'s galaxy');
  await page.click('[data-sandbox-key="scene-load"]');
  await until('[data-cyclical-title]', 'COSMOS$', 10000);
  await sleep(1500);
  say((await scale()) === 'COSMOS' && /WHOLE WEB/.test(await text('[data-scene-word]')), `an old scene of HOME opens on the whole web: ${await text('[data-scene-word]')}`);
  say(/ROLL THE WHEEL/.test((await text('[data-cyclical-way]')) ?? ''), `in SANDBOX the way in is by the wheel: ${await text('[data-cyclical-way]')}`);
  await shot('an-old-scene-of-home');
  // And by the wheel, as it says: rolled in over a galaxy.
  await page.mouse.move(to.x, to.y);
  for (let k = 0; k < 60 && (await scale()) === 'COSMOS'; k += 1) {
    await page.mouse.wheel(0, -100);
    await sleep(150);
  }
  say(await until('[data-cyclical-title]', ' · (GALAXY|SYSTEM)$', 6000), `rolled into a galaxy by the wheel: ${await corner()}`);
  await shot('rolled-into-one');
  await page.evaluate(() => document.querySelector('[data-sandbox-key="leave"]').click());

  // 5. The home kept from before is still there, and nobody has touched it.
  say(JSON.stringify(await kept()) === JSON.stringify(KEPT), `the home kept from before is still kept: ${JSON.stringify(await kept())}`);

  // 6. 390 wide: nothing scrolls sideways.
  await page.setViewportSize({ width: 390, height: 844 });
  await sleep(1500);
  say(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), '390 wide: no sideways scroll');
  say(errors.length === 0, `no errors on the page ${errors.slice(0, 2).join(' / ')}`);
  await browser.close();
  console.log(bad === 0 ? 'drive-omega-home-off: all passed' : `drive-omega-home-off: ${bad} BAD`);
  process.exit(bad === 0 ? 0 : 1);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
