#!/usr/bin/env node
/**
 * HOME's LIFE and ENTROPY keys (LIFE-LAYER.md §15.1), in a real browser at Luke's own setup: the window 2400 x 1290 at 80%, theme
 * SIGNAL, signed in (a mock account), CYCLICAL OMEGA with CYCLE 10 and DETAIL HIGH. Into HOME by the wheel, LIFE pressed (its
 * count, the green lights), START, its scale dragged to the ignition and the greening and let go, ENTROPY dragged from its
 * height to near its end, LINES still COMING, TIMELINE putting the sky back; then one look at 390 wide. A picture at each step.
 *
 *   node Temp/run-mock-drive.cjs scripts/drive-omega-home-keys.cjs
 *
 * Nothing reaches the live database: every source is a mock, and the home is kept in this browser.
 */
process.env.NEXT_PUBLIC_OMEGA_HOME = 'on'; // HOME is switched off on the site (home-switch.ts): held here as it is with the switch on
const fs = require('node:fs');
const path = require('node:path');
const sharp = require('sharp');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');
const { loadTs } = require('../Temp/cyclical/ts-load.cjs');

const ROOT = path.join(__dirname, '..');
const SHOTS = path.join(ROOT, 'Temp', 'browse', 'omega-home-keys');
const at = process.argv.indexOf('--base');
const BASE = at >= 0 ? process.argv[at + 1] : null;
if (BASE === null) {
  console.error('drive-omega-home-keys: run it as `node Temp/run-mock-drive.cjs scripts/drive-omega-home-keys.cjs`');
  process.exit(2);
}
setTimeout(() => {
  console.error('drive-omega-home-keys: stopped at its 10-minute limit');
  process.exit(3);
}, 10 * 60_000).unref();
fs.mkdirSync(SHOTS, { recursive: true });

const LIB = path.join(ROOT, 'app', 'lib', 'backdrops');
const mod = (name) => loadTs(path.join(LIB, 'cyclical', `${name}.ts`));
const [S, C, D, G] = ['sim', 'cycle', 'dive', 'galaxies'].map(mod);
const { CYCLICAL_DEF } = mod('def');
const K = loadTs(path.join(LIB, 'knobs.ts'));

const [WIDE, TALL, CELL, MINUTES] = [2400, 1290, 4, 10];
const VALUES = K.parseValues(CYCLICAL_DEF, { ...CYCLICAL_DEF.defaults, minutes: MINUTES, detail: 'high', cell: CELL });
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const shiftClock = (by) => {
  const real = Date.now.bind(Date);
  Date.now = () => real() + by;
};
let clockBy = 0;
S.CYCLICAL_CLOCK.now = () => Date.now() + clockBy;

let bad = 0;
const say = (right, text) => {
  if (!right) bad += 1;
  console.log(`  ${right ? 'ok  ' : 'BAD '} ${text}`);
};

const isHome = (cosmos, i) => cosmos.rails.matterIn[i] !== 1 && G.galaxySeed(cosmos.u, cosmos.n, cosmos.cycle.matter, i) === G.HOME_SEED;

/** Whether HOME's dot is there to roll into at `ms` (at some moments it is inside another). */
function homeFree(ms) {
  clockBy = ms - Date.now();
  const env = { w: 228, h: 128, pointer: null, solids: [], random: Math.random, ground: 0 };
  const state = D.omegaEngine.init(env, VALUES);
  D.omegaEngine.step(state, VALUES, env);
  for (let i = 0; i < state.cosmos.cycle.matter.n; i += 1) if (isHome(state.cosmos, i)) return true;
  return false;
}

/**
 * The middle of the screen, as shares of it (left, top, right, bottom). HOME arrives where the wheel pointed at its dot, so a
 * dot near an edge arrives near that edge and SANDBOX's strip can push it off; and DESK's and the dock's boxes, which stay
 * over the sky with the windows hidden and take the wheel, are both outside this.
 */
const MIDDLE = [0.25, 0.31, 0.75, 0.72];

/** Whether HOME's dot, at `ms`, is in the middle of the screen. */
function homeClear(ms) {
  clockBy = ms - Date.now();
  const env = { w: Math.ceil(WIDE / CELL), h: Math.ceil(TALL / CELL), pointer: null, solids: [], random: Math.random };
  const cosmos = S.cyclicalEngine.init(env, VALUES);
  S.cyclicalEngine.step(cosmos, VALUES, env);
  cosmos.root.cam = { ...cosmos.root.camTo };
  const dot = Array.from({ length: cosmos.cycle.matter.n }, (_, i) => i).find((i) => isHome(cosmos, i));
  if (dot === undefined) return false;
  const p = S.dotAt(cosmos, dot, env);
  const [x, y] = [p.x * CELL, p.y * CELL];
  return x >= MIDDLE[0] * WIDE && y >= MIDDLE[1] * TALL && x <= MIDDLE[2] * WIDE && y <= MIDDLE[3] * TALL;
}

/**
 * A moment HOME is free for the two minutes it takes to load the page and roll in, its dot in the middle, 35 to 55% into a cycle to
 * come. `skip`: how many such moments to pass over, so that another go is at another moment.
 */
function chooseMoment(skip = 0) {
  const length = MINUTES * 60_000;
  const n0 = C.cycleAt(Date.now(), MINUTES).n + 1;
  for (let n = n0; n < n0 + 300; n += 1) {
    for (const share of [0.35, 0.45, 0.55]) {
      const ms = C.CYCLE_EPOCH + (n + share) * length;
      if ([0, 60_000, 120_000].every((d) => homeFree(ms + d)) && [0, 20_000].every((d) => homeClear(ms + d)) && skip-- === 0) return ms;
    }
  }
  throw new Error('HOME is not free to roll into, in the middle of the screen, in the next 300 cycles');
}

function overhear() {
  window.__drawn = 0;
  const Real = window.Worker;
  window.Worker = class extends Real {
    constructor(...args) {
      super(...args);
      this.addEventListener('message', (event) => {
        if (event.data?.type === 'drawn') window.__drawn += 1;
      });
    }
  };
}

const errors = [];

/** One go. False when the wheel's roll did not reach HOME (its dot moves, and a machine drawing in software can miss it). */
async function drive(browser, go) {
  const context = await browser.newContext({ viewport: { width: WIDE, height: TALL }, deviceScaleFactor: 0.8 });
  await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
  // The dev server makes the page the first time it is asked: done before the moment is chosen, so the clock is not running meanwhile.
  const first = await context.newPage();
  await first.goto(`${BASE}/forum`, { waitUntil: 'load', timeout: 180000 });
  await first.waitForSelector('.backdrop-canvas', { timeout: 60000 }).catch(() => {});
  await first.close();

  const moment = chooseMoment(go);
  clockBy = moment - Date.now();
  console.log(`the moment: ${new Date(moment).toISOString()} (${(C.cycleAt(moment, MINUTES).f * 100).toFixed(0)}% into its cycle)`);
  await context.addInitScript((minutes) => {
    localStorage.setItem('debaser.site.theme.v3', 'signal');
    localStorage.setItem('debaser.site.backdrop.v3', 'cyclical');
    localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify({ minutes, detail: 'high', _d: 3 }));
    const user = { id: 'drive-me', email: 'drive-me@debaser.site', displayName: 'DRIVER', createdAt: '2026-12-01T00:00:00.000Z', salt: '', secretHash: '', hidden: true };
    localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ users: [user], sessionUserId: user.id, bannedIds: [] }));
    localStorage.setItem('debaser.profile.mock.v1', JSON.stringify({ version: 1, profiles: { [user.id]: { userId: user.id, displayName: user.displayName, bio: '', tags: [], comments: [], updatedAt: user.createdAt, privacySeen: true } } }));
  }, MINUTES);
  await context.addInitScript(shiftClock, clockBy);
  await context.addInitScript(overhear);
  const page = await context.newPage();
  page.on('pageerror', (error) => errors.push(String(error)));
  page.on('worker', (worker) => worker.evaluate(shiftClock, clockBy).catch(() => {}));

  const text = (selector) => page.evaluate((s) => document.querySelector(s)?.textContent ?? null, selector);
  const all = (selector) => page.evaluate((s) => [...document.querySelectorAll(s)].map((el) => el.textContent), selector);
  const scale = async () => ((await text('[data-cyclical-title]')) ?? '').split(' · ').pop();
  const click = (selector) => page.evaluate((s) => document.querySelector(s)?.click(), selector);
  const until = (test, arg, ms = 8000) => page.waitForFunction(test, arg, { polling: 100, timeout: ms }).then(() => true).catch(() => false);
  /** The sky drawn `n` more times, so what was just asked for is on the screen. */
  const drawn = async (n = 4) => {
    const was = await page.evaluate(() => window.__drawn);
    await until((k) => window.__drawn >= k, was + n, 20000);
  };
  /** A picture, and how many of its sky's pixels are clearly green, blue and yellow: the whole sky, the panel and keys left out (LIFE's words are green too). */
  const look = async (name) => {
    await drawn();
    const file = path.join(SHOTS, `${name}.png`);
    await page.screenshot({ path: file });
    const { data, info } = await sharp(file).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    const scale = info.width / WIDE;
    const boxes = await page.evaluate(() =>
      ['[data-home-arrival]', '[data-room-corner-keys]', '[data-sandbox-strip], .sandbox-strip', '[data-cyclical-label]', '[data-cyclical-title]'].flatMap((s) => [...document.querySelectorAll(s)].map((el) => el.getBoundingClientRect()).map((r) => [r.left - 8, r.top - 8, r.right + 8, r.bottom + 8])),
    );
    const masked = (x, y) => boxes.some(([l, t, r, b]) => x >= l * scale && x <= r * scale && y >= t * scale && y <= b * scale);
    const out = { green: 0, blue: 0, yellow: 0 };
    for (let y = 0; y < info.height; y += 1) {
      for (let x = 0; x < info.width; x += 1) {
        if (masked(x, y)) continue;
        const i = (y * info.width + x) * 3;
        const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
        if (g > 90 && g > r * 1.6 && g > b * 1.5) out.green += 1;
        else if (b > 110 && b > r * 1.45 && b > g * 1.2) out.blue += 1;
        else if (r > 70 && g > 70 && r > b * 1.5 && g > b * 1.5) out.yellow += 1;
      }
    }
    console.log(`       picture: ${path.relative(ROOT, file)} ${JSON.stringify(out)}`);
    return out;
  };

  await page.goto(`${BASE}/forum`, { waitUntil: 'load', timeout: 180000 });
  await page.waitForSelector('.backdrop-canvas', { timeout: 60000 });
  await until(() => document.documentElement.getAttribute('data-gate') !== 'up', null, 60000);
  await page.locator('[data-hide-window-key]').first().click({ timeout: 15000 });
  await until(() => document.documentElement.getAttribute('data-site-hidden') === 'on', null, 5000);
  const setup = await page.evaluate(() => ({ theme: document.documentElement.dataset.theme, cell: document.querySelector('.backdrop-canvas')?.dataset.cell, wide: innerWidth, tall: innerHeight, ratio: devicePixelRatio }));
  say(setup.cell === String(CELL) && setup.wide === WIDE && Math.abs(setup.ratio - 0.8) < 1e-3, `Luke's setup: ${JSON.stringify(setup)}`);

  // Into HOME, the wheel over its dot (the copy here, the engine's own code at the same clock, rolls with it).
  const env = { w: Math.ceil(WIDE / CELL), h: Math.ceil(TALL / CELL), pointer: null, solids: [], random: Math.random };
  const cosmos = S.cyclicalEngine.init(env, VALUES);
  const still = () => {
    S.cyclicalEngine.step(cosmos, VALUES, env);
    cosmos.root.cam = { ...cosmos.root.camTo };
  };
  still();
  const dot = Array.from({ length: cosmos.cycle.matter.n }, (_, i) => i).find((i) => isHome(cosmos, i));
  if (dot === undefined) throw new Error('HOME is not in the cosmos at the moment chosen');
  const rollIn = async () => {
    still();
    const p = S.dotAt(cosmos, dot, env);
    await page.mouse.move(p.x * CELL, p.y * CELL);
    await drawn(3);
    await page.mouse.wheel(0, -100);
    S.cyclicalEngine.action(cosmos, 'wheel-in', VALUES, { ...env, pointer: { ...p, down: false } });
    await sleep(60);
  };
  while (cosmos.root.camTo.z < S.ZOOM.most * 0.999) await rollIn();
  for (let k = 0; k < 4 && (await scale()) === 'COSMOS'; k += 1) {
    await rollIn();
    await until(() => !(document.querySelector('[data-cyclical-title]')?.textContent ?? '').endsWith('COSMOS'), null, 2500);
  }
  await page.mouse.move(WIDE / 2, 8);
  if (!(await until(() => document.querySelector('[data-home-arrival]') !== null, null, 15000))) {
    console.log(`       the roll ended at ${await scale()} scale, not in HOME`);
    await context.close();
    return false;
  }
  say(true, `in HOME, at ${await scale()} scale`);
  await sleep(3000);
  const plain = await look('1-home-before');

  // LIFE, at the moment it is now.
  await click('[data-home-key="life"]');
  say(await until(() => /WORLDS GREEN/.test(document.querySelector('[data-home-life]')?.textContent ?? '')), `LIFE: ${await text('[data-home-life]')}`);
  say((await text('[data-home-coming]')) === null, 'LIFE no longer says COMING');
  say(/^NOW · [\d.]+ BILLION YEARS IN · /.test((await text('[data-home-preview]')) ?? ''), `its moment: ${await text('[data-home-preview]')}`);
  const now = await look('2-life-now');
  say(now.green > plain.green + 400, `the living suns are lit green (${plain.green} green pixels before, ${now.green} with LIFE)`);

  // START, then LIFE's own scale: 10 to 320 million years.
  await click('[data-home-start]');
  say(await until(() => document.querySelector('[data-home-scale]') !== null), 'START opens the scale under LIFE');
  say((await page.evaluate(() => document.querySelector('[data-home-key="life"]')?.getAttribute('aria-pressed'))) === 'true', 'LIFE is still the key pressed');
  const marks = await page.evaluate(() => [...document.querySelectorAll('.home-mark')].map((el) => el.title));
  say(marks.join(',') === 'PROTO-LIFE,THE IGNITION,THE WINNOWING,THE GREENING', `its marks: ${marks.join(', ')}`);
  // (Read again at each move: ENTROPY has a line more under its scale, so the scale stands a line higher than under LIFE.)
  const to = async (u) => {
    const box = await (await page.$('[data-home-scale]')).boundingBox();
    await page.mouse.move(box.x + box.width * u, box.y + box.height / 2, { steps: 6 });
  };
  const myr = (n) => (n - 10) / 310;
  await to(0.999);
  await page.mouse.down();
  await to(myr(85));
  say(await until(() => /^PREVIEW · \d+\.\d MILLION YEARS IN · THE IGNITION$/.test(document.querySelector('[data-home-preview]')?.textContent ?? '')), `dragged to the ignition: ${await text('[data-home-preview]')}`);
  say(await until(() => /^\d+ WORLDS STIRRING OF \d+$/.test(document.querySelector('[data-home-life]')?.textContent ?? '')), `nothing green yet: ${await text('[data-home-life]')}`);
  const ignition = await look('3-life-ignition');
  say(ignition.blue > plain.blue + 300 && ignition.green < now.green / 3, `the stirring suns are lit blue (${plain.blue} blue pixels before, ${ignition.blue} now; green ${ignition.green})`);
  await to(myr(200));
  say(await until(() => /^\d+ WORLDS GREEN \d+ STIRRING OF \d+$/.test(document.querySelector('[data-home-life]')?.textContent ?? '')), `dragged to the greening: ${await text('[data-home-life]')}`);
  await look('4-life-greening');
  await to(0.02);
  say(await until(() => document.querySelector('[data-home-life]')?.textContent === 'NOTHING LIVES YET'), `dragged before the ignition: ${await text('[data-home-life]')}`);
  await page.mouse.up();
  say(await until(() => /^NOW · [\d.]+ BILLION/.test(document.querySelector('[data-home-preview]')?.textContent ?? ''), null, 15000), `let go, back to ${await text('[data-home-preview]')}`);

  // ENTROPY, on the whole cycle's scale.
  await click('[data-home-key="entropy"]');
  say(await until(() => document.querySelectorAll('[data-home-entropy]').length === 2), `ENTROPY: ${(await all('[data-home-entropy]')).join(' / ')}`);
  say((await text('[data-home-written]')) === 'WHAT IS WRITTEN: COMING, WITH THE FIRST MINDS', `what it cannot say yet: ${await text('[data-home-written]')}`);
  const left = async () => Number(/(\d+)% OF THE TIME/.exec((await all('[data-home-entropy]')).join(' '))?.[1] ?? NaN);
  await until(() => document.querySelectorAll('[data-home-entropy]').length === 2 && document.querySelector('[data-home-written]') !== null);
  await to(0.5);
  await page.mouse.down();
  await to(0.27);
  await until(() => /9\d% OF THE TIME/.test([...document.querySelectorAll('[data-home-entropy]')].map((el) => el.textContent).join(' ')));
  const high = await left();
  const full = await look('5-entropy-dawn');
  await to(0.8);
  await until((was) => Number(/(\d+)% OF THE TIME/.exec([...document.querySelectorAll('[data-home-entropy]')].map((el) => el.textContent).join(' '))?.[1] ?? 100) < was / 2, high);
  const low = await left();
  const faint = await look('6-entropy-late');
  say(high > 90 && low < 15, `its time runs out along the scale (${high}% at dawn, ${low}% late)`);
  say(full.yellow > plain.yellow + 600 && full.yellow > faint.yellow * 1.5, `its light with it (${plain.yellow} yellow pixels before, ${full.yellow} at dawn, ${faint.yellow} late)`);
  await page.mouse.up();

  // LINES waits; TIMELINE puts the sky back.
  await click('[data-home-key="lines"]');
  say(/^LINES: COMING/.test((await text('[data-home-coming="lines"]')) ?? ''), `LINES: ${await text('[data-home-coming="lines"]')}`);
  await click('[data-home-key="timeline"]');
  await until(() => document.querySelector('[data-home-preview]')?.textContent?.startsWith('NOW') === true, null, 15000);
  const after = await look('7-timeline-after');
  say(after.green < now.green / 2, `TIMELINE: the sky is as it was (${after.green} green pixels; ${now.green} with LIFE)`);
  say(errors.length === 0, `no errors on the page${errors.length > 0 ? `: ${errors.join(' | ')}` : ''}`);
  await context.close();
  return true;
}

/** One look at 390 wide: nothing scrolls sideways (the panel is not shown under 640). */
async function narrow(browser) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await context.addInitScript(() => localStorage.setItem('debaser.site.backdrop.v3', 'cyclical'));
  await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
  const page = await context.newPage();
  await page.goto(`${BASE}/forum`, { waitUntil: 'load', timeout: 180000 });
  await page.waitForSelector('.backdrop-canvas', { timeout: 60000 });
  const wide = await page.evaluate(() => document.documentElement.scrollWidth);
  say(wide <= 390, `390 wide: the page is ${wide} wide, nothing scrolls sideways`);
  await context.close();
}

(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--no-first-run', '--hide-scrollbars'] });
  try {
    try {
      let arrived = false;
      for (let go = 0; go < 3 && !arrived; go += 1) arrived = await drive(browser, go);
      if (!arrived) say(false, 'the wheel did not reach HOME in three goes');
    } catch (error) {
      say(false, `stopped: ${error && error.message ? error.message : error}`);
    }
    await narrow(browser);
  } finally {
    await browser.close();
  }
  console.log(bad === 0 ? '\ndrive-omega-home-keys: ok' : `\ndrive-omega-home-keys: ${bad} BAD`);
  process.exit(bad === 0 ? 0 : 1);
})().catch((error) => {
  console.error(`drive-omega-home-keys: FAILED: ${error && error.stack ? error.stack : error}`);
  process.exit(1);
});
