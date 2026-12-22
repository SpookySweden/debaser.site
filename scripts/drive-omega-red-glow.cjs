#!/usr/bin/env node
/**
 * THE LONG RED GLOW in the real page (RED-GLOW-2, 2026-12-22), at Luke's setup: 2400 x 1290, DOT SIZE 4, CYCLE 10, DETAIL HIGH.
 *
 *   node Temp/run-mock-drive.cjs scripts/drive-omega-red-glow.cjs
 *
 * 1. The web near minute 38 with the pointer never on it: the galaxies that have just met shine blue (they are worked out with no hover).
 * 2. A spiral gone in to at minute 33: its years in the corner go on while somebody stays (they stood still), the sky keeps drawing.
 * 3. A spiral whose hole takes it with somebody inside: the corner says so, the sky keeps drawing, the wheel rolls out to the web.
 * Pictures: Temp/browse/red-glow/. The moments themselves: Temp/check-omega-red-glow.cjs. Nothing reaches the live database.
 */
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'Temp', 'omega-red-glow-out');
const SHOTS = path.join(ROOT, 'Temp', 'browse', 'red-glow');
const at = process.argv.indexOf('--base');
const BASE = at >= 0 ? process.argv[at + 1] : null;
if (BASE === null) {
  console.error('drive-omega-red-glow: run it as `node Temp/run-mock-drive.cjs scripts/drive-omega-red-glow.cjs`');
  process.exit(2);
}
setTimeout(() => {
  console.error('drive-omega-red-glow: stopped at its 12-minute limit');
  process.exit(3);
}, 12 * 60_000).unref();
execFileSync(process.execPath, [path.join(ROOT, 'node_modules', 'typescript', 'bin', 'tsc'), 'app/lib/backdrops/cyclical/dive.ts', 'app/lib/backdrops/cyclical/def.ts', 'app/lib/backdrops/engine.ts', '--outDir', OUT, '--rootDir', 'app/lib', '--module', 'commonjs', '--target', 'es2020', '--lib', 'es2023,dom,dom.iterable', '--skipLibCheck', '--strict', '--types', 'node'], { cwd: ROOT, stdio: 'inherit' });
fs.mkdirSync(SHOTS, { recursive: true });
const mod = (file) => require(path.join(OUT, 'backdrops', 'cyclical', `${file}.js`));
const [S, C, P, G, B] = ['sim', 'cycle', 'places', 'great', 'last-blue'].map(mod);
const { CYCLICAL_DEF } = mod('def');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');
const sharp = require('sharp');

const SET = { detail: 'high', minutes: 10, cell: 4 };
const VALUES = { ...CYCLICAL_DEF.defaults, ...SET };
const CELL = 4;
const [WIDE, TALL] = [2400, 1290];
const CYCLE_MS = 10 * 60_000;
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const shiftClock = (by) => {
  const real = Date.now.bind(Date);
  Date.now = () => real() + by;
};
let clockBy = 0;
S.CYCLICAL_CLOCK.now = () => Date.now() + clockBy;
const env = { w: Math.ceil(WIDE / CELL), h: Math.ceil(TALL / CELL), pointer: null, solids: [], random: Math.random };

let bad = 0;
const say = (right, text) => {
  if (!right) bad += 1;
  console.log(`  ${right ? 'ok  ' : 'BAD '} ${text}`);
};

/** A page at minute `minute` of cycle `n`, with a copy of its cosmos here (the engine's own code, the same moment, the same rolls). */
async function open(browser, n, minute) {
  clockBy = C.CYCLE_EPOCH + (n + minute / 60) * CYCLE_MS - Date.now();
  const context = await browser.newContext({ viewport: { width: WIDE, height: TALL } });
  await context.addInitScript((set) => {
    localStorage.setItem('debaser.site.backdrop.v3', 'cyclical');
    localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify(set));
  }, SET);
  await context.addInitScript(shiftClock, clockBy);
  await context.addInitScript(() => {
    window.__drawn = 0;
    const Real = window.Worker;
    window.Worker = class extends Real {
      constructor(...args) {
        super(...args);
        this.addEventListener('message', (event) => { if (event.data?.type === 'drawn') window.__drawn += 1; });
      }
    };
  });
  await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  page.on('worker', (worker) => worker.evaluate(shiftClock, clockBy).catch(() => {}));
  await page.goto(`${BASE}/forum`, { waitUntil: 'load', timeout: 180000 });
  await page.waitForSelector('.backdrop-canvas', { timeout: 60000 });
  await page.waitForFunction(() => document.documentElement.getAttribute('data-gate') !== 'up', null, { timeout: 60000 }).catch(() => {});
  await page.evaluate(() => document.documentElement.setAttribute('data-site-hidden', 'on'));
  await sleep(4000);
  const state = S.cyclicalEngine.init(env, VALUES);
  const words = () => page.evaluate(() => ['title', 'galaxy', 'where'].map((k) => document.querySelector(`[data-cyclical-${k}]`)?.textContent).filter(Boolean).join(' | '));
  const drawing = async () => { const k = await page.evaluate(() => window.__drawn); await sleep(2000); return ((await page.evaluate(() => window.__drawn)) - k) / 2; };
  /** The clock moved on, in the page, its threads and here, to minute `m`. */
  const clockTo = async (m) => {
    const by = C.CYCLE_EPOCH + (n + m / 60) * CYCLE_MS - (Date.now() + clockBy);
    clockBy += by;
    await page.evaluate(shiftClock, by);
    for (const worker of page.workers()) await worker.evaluate(shiftClock, by).catch(() => {});
    await sleep(300);
  };
  const still = () => { S.cyclicalEngine.step(state, VALUES, env); state.root.cam = { ...state.root.camTo }; };
  const rollInto = async (dot) => {
    const roll = async () => {
      still();
      const p = S.dotAt(state, dot, env);
      if (!(p.x > 4 && p.x < env.w - 4 && p.y > 4 && p.y < env.h - 4)) throw new Error(`the galaxy aimed at is off the screen, at ${p.x.toFixed(0)}, ${p.y.toFixed(0)} cells`);
      await page.mouse.move(p.x * CELL, p.y * CELL);
      const k = await page.evaluate(() => window.__drawn);
      await page.waitForFunction((was) => window.__drawn >= was + 3, k, { polling: 30, timeout: 10000 });
      await page.mouse.wheel(0, -100);
      S.cyclicalEngine.action(state, 'wheel-in', VALUES, { ...env, pointer: { ...p, down: false } });
      await sleep(60);
    };
    while (state.root.camTo.z < S.ZOOM.most * 0.999) await roll();
    for (let k = 0; k < 4 && (await words()).split(' | ')[0].endsWith('COSMOS'); k += 1) { await roll(); await sleep(2500); }
  };
  return { page, context, state, still, words, drawing, clockTo, rollInto, errors, shot: (name) => page.screenshot({ path: path.join(SHOTS, `${name}.png`) }) };
}

(async () => {
  // The next hour with two spirals well on the screen that lit early: one its hole takes between minutes 36 and 43, one that outlasts them.
  let n = C.cycleAt(Date.now(), 10).n + 1;
  let probe;
  let going = -1;
  let staying = -1;
  /** The spiral with the most room round it at minute `minute` that is taken between `least` and `most` of the hour (-1: none). */
  const roomiest = (minute, least, most) => {
    const { cycle: c } = probe;
    const places = P.placesOf(c);
    clockBy = C.CYCLE_EPOCH + (n + minute / 60) * CYCLE_MS - Date.now();
    S.cyclicalEngine.step(probe, VALUES, env);
    let [best, room] = [-1, 0];
    for (let i = 0; i < c.matter.n; i += 1) {
      if (places.kind[i] !== 1 || places.home[i] !== 0 || !(c.ignite[i] < 0.33) || !(c.swallow[i] > least && c.swallow[i] < most)) continue;
      const p = S.dotAt(probe, i, env);
      if (p.x < env.w * 0.25 || p.x > env.w * 0.75 || p.y < env.h * 0.25 || p.y > env.h * 0.7) continue;
      let near = Infinity;
      for (let j = 0; j < c.matter.n; j += 1) if (j !== i && probe.rails.matterIn[j] !== 1) near = Math.min(near, Math.hypot(probe.rails.matterX[j] - probe.rails.matterX[i], probe.rails.matterY[j] - probe.rails.matterY[i]));
      if (near > room) [best, room] = [i, near];
    }
    return best;
  };
  for (; ; n += 1) {
    clockBy = C.CYCLE_EPOCH + (n + 0.5) * CYCLE_MS - Date.now();
    probe = S.cyclicalEngine.init(env, VALUES);
    staying = roomiest(33, 0.72, 0.85);
    going = roomiest(33, 0.6, 0.72);
    if (staying >= 0 && going >= 0) break;
  }
  const { cycle } = probe;
  console.log(`cycle ${n}: dot ${going} lit at minute ${(cycle.ignite[going] * 60).toFixed(1)}, taken at ${(cycle.swallow[going] * 60).toFixed(1)}`);
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--no-first-run', '--hide-scrollbars'] });
  try {
    console.log('\n1. THE WEB, nobody pointing');
    {
      const at = await open(browser, n, 32);
      // (A minute of the hour is 10 seconds: time for the meetings to be worked out in the page's idle time.)
      await sleep(45_000);
      const own = B.makeLastBlue(at.state.cycle, G.meetingsOf(at.state.cycle));
      let [blue, shown] = [0, 0];
      // (The three moments of the hour with the most of them on the screen, at their height: half blue over orange is only pale.)
      const onScreen = (state) => { const list = []; for (let i = 0; i < cycle.matter.n; i += 1) { if (state.rails.matterIn[i] === 1 || !(B.blueAt(own, i, state.rails.f) > 0.8)) continue; const p = S.dotAt(state, i, env); if (p.x > 3 && p.x < env.w - 3 && p.y > 3 && p.y < env.h - 3) list.push(i); } return list; };
      const was = clockBy;
      const counts = [];
      for (let minute = 24; minute < 42; minute += 0.2) { clockBy = C.CYCLE_EPOCH + (n + minute / 60) * CYCLE_MS - Date.now(); S.cyclicalEngine.step(probe, VALUES, env); counts.push({ minute, many: onScreen(probe).length }); }
      clockBy = was;
      const moments = [];
      for (const c of counts.sort((a, b) => b.many - a.many)) if (moments.length < 3 && moments.every((m) => Math.abs(m - c.minute) > 0.7)) moments.push(c.minute);
      for (const minute of moments.sort((a, b) => a - b)) {
        // (There 0.15 of a minute early: the wait takes that long at CYCLE 10, and the blue fades by a seventh in it, to just under what is asked for.)
        await at.clockTo(minute - 0.15);
        await sleep(1500);
        await at.shot(`web-${minute.toFixed(1)}`);
        at.still();
        const { data, info } = await sharp(path.join(SHOTS, `web-${minute.toFixed(1)}.png`)).removeAlpha().raw().toBuffer({ resolveWithObject: true });
        for (const i of onScreen(at.state)) {
          const p = S.dotAt(at.state, i, env);
          if (!(p.x > 3 && p.x < env.w - 3 && p.y > 3 && p.y < env.h - 3)) continue;
          shown += 1;
          let got = false;
          for (let dy = -2; dy <= 2 && !got; dy += 1) for (let dx = -2; dx <= 2 && !got; dx += 1) {
            const k = ((Math.floor(p.y + dy) * CELL + 2) * info.width + Math.floor(p.x + dx) * CELL + 2) * 3;
            const [r, g, b] = [data[k], data[k + 1], data[k + 2]];
            if (b > 150 && b > r + 15 && g > 100) got = true;
          }
          if (got) blue += 1;
        }
      }
      say(shown > 0 && blue / shown > 0.7, `the galaxies that have just met shine blue with no hover: ${blue} of the ${shown} alight on the screen at minutes ${moments.map((m) => m.toFixed(1)).join(', ')}`);
      say((await at.drawing()) > 5, `the sky draws on (${await at.drawing()} pictures a second)`);
      say(at.errors.length === 0, `no errors on the page${at.errors.length > 0 ? `: ${at.errors.join(' | ')}` : ''}`);
      await at.context.close();
    }
    const billions = (said) => Number(/([\d.]+) BILLION YEARS IN/.exec(said)?.[1] ?? NaN);
    console.log('\n2. INSIDE A SPIRAL, staying');
    {
      const at = await open(browser, n, 32);
      await at.rollInto(staying);
      const came = await at.words();
      say(came.includes('THIS GALAXY'), `rolled into dot ${staying}: ${came}`);
      for (let k = 0; k < 10; k += 1) { await at.page.mouse.wheel(0, -100); await sleep(200); }
      await at.page.mouse.move(20, TALL - 20);
      await sleep(4000);
      await at.shot('spiral-came');
      const first = await at.words();
      await sleep(20_000);
      const later = await at.words();
      say(billions(later) >= billions(first) + 2, `20 seconds on it is older: ${first} -> ${later}`);
      await at.clockTo(42);
      await sleep(4000);
      await at.shot('spiral-old');
      const old = await at.words();
      say(/RED GLOW|FADING/.test(old) && billions(old) > billions(later) + 5, `and sent on to minute 42: ${old}`);
      const drawn = await at.drawing();
      say(drawn > 5, `the sky draws on (${drawn} pictures a second)`);
      say(at.errors.length === 0, `no errors on the page${at.errors.length > 0 ? `: ${at.errors.join(' | ')}` : ''}`);
      await at.context.close();
    }
    console.log('\n3. A SPIRAL, taken with somebody inside');
    {
      const taken = cycle.swallow[going] * 60;
      const at = await open(browser, n, taken - 4);
      await at.rollInto(going);
      const came = await at.words();
      say(/THIS GALAXY · (BURNING|FADING|RED GLOW)/.test(came), `rolled into it: ${came}`);
      for (let k = 0; k < 6; k += 1) { await at.page.mouse.wheel(0, -100); await sleep(200); }
      await sleep(3000);
      await at.shot('taken-before');
      await at.clockTo(taken - 0.15);
      await sleep(5000);
      await at.shot('taken-after');
      const gone = await at.words();
      say(gone.includes('THIS GALAXY · SWALLOWED'), `its hole has it: ${gone}`);
      const drawn = await at.drawing();
      say(drawn > 5, `the sky draws on (${drawn} pictures a second)`);
      let out = '';
      // (Back over the sky: the corner's words and the bar take the wheel for themselves.)
      await at.page.mouse.move(WIDE / 2, TALL / 2);
      for (let k = 0; k < 130; k += 1) {
        await at.page.mouse.wheel(0, 100);
        await sleep(k % 12 === 11 ? 650 : 100);
        if (k > 30 && (out = (await at.words()).split(' | ')[0]).endsWith('COSMOS')) break;
      }
      say(out.endsWith('COSMOS'), `the wheel rolls out to the web: ${out}`);
      await sleep(1500);
      await at.shot('taken-left');
      say(at.errors.length === 0, `no errors on the page${at.errors.length > 0 ? `: ${at.errors.join(' | ')}` : ''}`);
      await at.context.close();
    }
  } finally {
    await browser.close();
  }
  console.log(bad === 0 ? '\ndrive-omega-red-glow: ok' : `\ndrive-omega-red-glow: ${bad} BAD`);
  process.exit(bad === 0 ? 0 : 1);
})().catch((error) => {
  console.error(`drive-omega-red-glow: FAILED: ${error && error.stack ? error.stack : error}`);
  process.exit(1);
});
