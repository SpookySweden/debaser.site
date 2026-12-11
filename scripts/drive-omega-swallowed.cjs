#!/usr/bin/env node
/**
 * Rolling the wheel into a galaxy that is being swallowed by its black hole, in a real browser (coordinator-1211, 2026-12-11:
 * "can Luke roll into a galaxy being swallowed and end up nowhere? it may land, or the roll may refuse, but it must never hang").
 *
 *   node Temp/run-mock-drive.cjs scripts/drive-omega-swallowed.cjs
 *
 * The same galaxy five times, in five pages, the clock set so that its hole takes it: long before the roll (the pointer is on
 * the hole), while rolling in, just before the last roll, in the middle of the dive, and once inside. Every time: the sky keeps
 * drawing, the wheel either lands inside or stays in the cosmos, the wheel alone rolls back out to the whole cosmos, and then
 * another galaxy can still be rolled into. Nothing reaches the live database.
 */
const { execFileSync } = require('node:child_process');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'Temp', 'omega-swallowed-out');
const at = process.argv.indexOf('--base');
const BASE = at >= 0 ? process.argv[at + 1] : null;
if (BASE === null) {
  console.error('drive-omega-swallowed: run it as `node Temp/run-mock-drive.cjs scripts/drive-omega-swallowed.cjs`');
  process.exit(2);
}
setTimeout(() => {
  console.error('drive-omega-swallowed: stopped at its 15-minute limit');
  process.exit(3);
}, 15 * 60_000).unref();

execFileSync(
  process.execPath,
  [
    path.join(ROOT, 'node_modules', 'typescript', 'bin', 'tsc'), 'app/lib/backdrops/cyclical/dive.ts', 'app/lib/backdrops/cyclical/def.ts', 'app/lib/backdrops/engine.ts',
    '--outDir', OUT, '--rootDir', 'app/lib', '--module', 'commonjs', '--target', 'es2020', '--lib', 'es2023,dom,dom.iterable', '--skipLibCheck', '--strict', '--types', 'node',
  ],
  { cwd: ROOT, stdio: 'inherit' },
);
const mod = (file) => require(path.join(OUT, 'backdrops', 'cyclical', `${file}.js`));
const S = mod('sim');
const C = mod('cycle');
const D = mod('dive');
const { CYCLICAL_DEF } = mod('def');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');

const VALUES = { ...CYCLICAL_DEF.defaults, detail: 'high' };
const CELL = 3;
const [WIDE, TALL] = [1920, 1080];
const CYCLE_MS = 60 * 60_000;
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const wrap = (d, size) => d - Math.round(d / size) * size;
const shiftClock = (by) => {
  const real = Date.now.bind(Date);
  Date.now = () => real() + by;
};

// The next cycle, 42% of the way through: the web formed, galaxies being swallowed.
const N = C.cycleAt(Date.now(), 60).n + 1;
const START = C.CYCLE_EPOCH + (N + 0.42) * CYCLE_MS;
let clockBy = START - Date.now();
S.CYCLICAL_CLOCK.now = () => Date.now() + clockBy;

/** The cosmos as the page has it: the engine's own code, the same moment, the same rolls. */
function copyOfCosmos() {
  const env = { w: Math.ceil(WIDE / CELL), h: Math.ceil(TALL / CELL), pointer: null, solids: [], random: Math.random };
  const state = S.cyclicalEngine.init(env, VALUES);
  return {
    env,
    state,
    still() {
      S.cyclicalEngine.step(state, VALUES, env);
      state.root.cam = { ...state.root.camTo };
    },
    where(i) {
      const v = S.viewAt(env.w, env.h, state.root.camTo);
      return { x: env.w / 2 + wrap(state.rails.matterX[i] - state.root.camTo.x, 1) * v.s, y: env.h / 2 + wrap(state.rails.matterY[i] - state.root.camTo.y, 0.5) * v.s };
    },
    z: () => state.root.camTo.z,
    roll: (p, action) => S.cyclicalEngine.action(state, action, VALUES, { ...env, pointer: { ...p, down: false } }),
  };
}

/** The galaxy that goes: on the screen, taken in the 12 minutes after START; and another, alight and long from taken, to go into after. */
function choose() {
  const copy = copyOfCosmos();
  copy.still();
  const { state, env } = copy;
  const { cycle, rails } = state;
  const { n } = cycle.matter;
  const [taken, kept] = [[], []];
  for (let i = 0; i < n; i += 1) {
    if (rails.matterIn[i] === 1) continue;
    const p = copy.where(i);
    if (p.x < env.w * 0.15 || p.x > env.w * 0.85 || p.y < env.h * 0.15 || p.y > env.h * 0.75) continue;
    let near = Infinity;
    for (let j = 0; j < n; j += 1) if (j !== i && rails.matterIn[j] !== 1) near = Math.min(near, Math.hypot(wrap(rails.matterX[j] - rails.matterX[i], 1), wrap(rails.matterY[j] - rails.matterY[i], 0.5)));
    if (cycle.swallow[i] > 0.44 && cycle.swallow[i] < 0.62) taken.push({ i, near });
    if (cycle.swallow[i] > 0.75) kept.push({ i, near });
  }
  const most = (list) => list.sort((a, b) => b.near - a.near)[0].i;
  return { taken: most(taken), kept: most(kept), swallow: cycle.swallow };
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

let bad = 0;
const say = (right, text) => {
  if (!right) bad += 1;
  console.log(`  ${right ? 'ok  ' : 'BAD '} ${text}`);
};

async function go(browser, name, dot, kept, takenAt, when) {
  console.log(`\n${name}`);
  clockBy = takenAt - 150_000 - Date.now();
  const context = await browser.newContext({ viewport: { width: WIDE, height: TALL } });
  await context.addInitScript(() => {
    localStorage.setItem('debaser.site.backdrop.v3', 'cyclical');
    localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify({ detail: 'high' }));
  });
  await context.addInitScript(shiftClock, clockBy);
  await context.addInitScript(overhear);
  await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  page.on('worker', (worker) => worker.evaluate(shiftClock, clockBy).catch(() => {}));
  await page.goto(`${BASE}/forum`, { waitUntil: 'load', timeout: 180000 });
  await page.waitForSelector('.backdrop-canvas', { timeout: 60000 });
  await page.waitForFunction(() => document.documentElement.getAttribute('data-gate') !== 'up', null, { timeout: 60000 }).catch(() => {});
  await page.evaluate(() => document.documentElement.setAttribute('data-site-hidden', 'on'));
  await page.mouse.move(WIDE / 2, TALL / 2);
  await sleep(4000);

  const cosmos = copyOfCosmos();
  /** The clock moved on, in the page, its threads and here, to `before` ms before the hole takes the galaxy (minus: after). */
  const clockTo = async (before) => {
    const by = takenAt - before - (Date.now() + clockBy);
    clockBy += by;
    await page.evaluate(shiftClock, by);
    for (const worker of page.workers()) await worker.evaluate(shiftClock, by).catch(() => {});
    await sleep(120);
  };
  const left = () => (takenAt - (Date.now() + clockBy)) / 1000;
  const words = () => page.evaluate(() => ['title', 'galaxy', 'where'].map((n) => document.querySelector(`[data-cyclical-${n}]`)?.textContent).filter(Boolean).join(' | '));
  const scale = async () => (await words()).split(' | ')[0].split(' · ').pop();
  const point = async (p) => {
    await page.mouse.move(p.x * CELL, p.y * CELL);
    const n = await page.evaluate(() => window.__drawn);
    await page.waitForFunction((was) => window.__drawn >= was + 3, n, { polling: 30, timeout: 10000 });
  };
  const rollIn = async (i) => {
    cosmos.still();
    const p = cosmos.where(i);
    if (!(p.x > 4 && p.x < cosmos.env.w - 4 && p.y > 4 && p.y < cosmos.env.h - 4)) throw new Error(`the galaxy aimed at is off the screen, at ${p.x.toFixed(0)}, ${p.y.toFixed(0)} cells`);
    await point(p);
    await page.mouse.wheel(0, -100);
    cosmos.roll(p, 'wheel-in');
    await sleep(60);
  };
  const drawing = async () => {
    const n = await page.evaluate(() => window.__drawn);
    await sleep(1000);
    return (await page.evaluate(() => window.__drawn)) - n;
  };
  const backOut = async () => {
    let rolls = 0;
    for (; rolls < 130; rolls += 1) {
      await page.mouse.wheel(0, 100);
      await sleep(rolls % 12 === 11 ? 650 : 100);
      if (rolls > 60 && (await scale()) === 'COSMOS') break;
    }
    await sleep(1500);
    return scale();
  };
  try {
    const deep = async () => {
      while (cosmos.z() < S.ZOOM.most * 0.999) await rollIn(dot);
    };
    if (when === 'long before') {
      await clockTo(-5000);
      await deep();
    } else if (when === 'rolling in') {
      await clockTo(900);
      await deep();
    } else if (when === 'just before' || when === 'mid dive') {
      // Its last seconds, as they come: it is all but at its hole, so it stays under the pointer.
      await clockTo(9000);
      await deep();
      while (left() > (when === 'mid dive' ? 0.75 : -0.1)) await sleep(20);
    } else await deep();
    for (let n = 0; n < 4 && (await scale()) === 'COSMOS'; n += 1) {
      await rollIn(dot);
      if (n === 0) console.log(`       the last roll came ${Math.abs(left()).toFixed(1)} s ${left() > 0 ? 'before' : 'after'} the hole took it`);
      await sleep(2200);
    }
    if (when === 'inside') {
      await clockTo(1500);
      await sleep(4000);
    }
    await page.mouse.move(WIDE / 2, TALL / 2);
    const landed = await scale();
    const n1 = await drawing();
    say(n1 > 15, `the sky draws on: ${n1} pictures in a second; it says "${await words()}"`);
    console.log(`       ${landed === 'COSMOS' ? 'the roll refused: still in the cosmos' : 'it landed inside'}`);
    if (when === 'mid dive' || when === 'inside') say(landed !== 'COSMOS', 'a dive begun before it was taken lands');
    const out = await backOut();
    say(out === 'COSMOS', `the wheel alone rolls back out: ${out}`);
    const n2 = await drawing();
    say(n2 > 15, `and the sky draws on: ${n2} pictures in a second`);
    // The window's own way home (ESC), so that the copy's camera and the page's agree again; then another galaxy.
    for (let n = 0; n < 25; n += 1) {
      await page.mouse.wheel(0, 100);
      await sleep(40);
    }
    await sleep(1500);
    Object.assign(cosmos.state.root, { cam: { x: 0.5, y: 0.25, z: 1 }, camTo: { x: 0.5, y: 0.25, z: 1 }, aim: null });
    while (cosmos.z() < S.ZOOM.most * 0.999) await rollIn(kept);
    for (let n = 0; n < 4 && (await scale()) === 'COSMOS'; n += 1) {
      await rollIn(kept);
      await sleep(2200);
    }
    const again = await scale();
    say(again !== 'COSMOS', `another galaxy can still be rolled into: ${await words()}`);
  } catch (error) {
    say(false, `stopped: ${error && error.message ? error.message : error}`);
  }
  say(errors.length === 0, `no errors on the page${errors.length > 0 ? `: ${errors.join(' | ')}` : ''}`);
  await context.close();
}

(async () => {
  const { taken, kept, swallow } = choose();
  const takenAt = C.CYCLE_EPOCH + (N + swallow[taken]) * CYCLE_MS;
  console.log(`dot ${taken}, taken at ${(swallow[taken] * 100).toFixed(1)}% of the cycle; then dot ${kept}, taken at ${(swallow[kept] * 100).toFixed(1)}%`);
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--no-first-run', '--hide-scrollbars'] });
  try {
    await go(browser, 'LONG TAKEN (the pointer on its black hole)', taken, kept, takenAt, 'long before');
    await go(browser, 'TAKEN WHILE ROLLING IN', taken, kept, takenAt, 'rolling in');
    await go(browser, 'TAKEN JUST BEFORE THE LAST ROLL', taken, kept, takenAt, 'just before');
    await go(browser, 'TAKEN IN THE MIDDLE OF THE DIVE', taken, kept, takenAt, 'mid dive');
    await go(browser, 'TAKEN ONCE INSIDE', taken, kept, takenAt, 'inside');
  } finally {
    await browser.close();
  }
  console.log(bad === 0 ? '\ndrive-omega-swallowed: ok, it never hangs' : `\ndrive-omega-swallowed: ${bad} BAD`);
  process.exit(bad === 0 ? 0 : 1);
})().catch((error) => {
  console.error(`drive-omega-swallowed: FAILED: ${error && error.stack ? error.stack : error}`);
  process.exit(1);
});
