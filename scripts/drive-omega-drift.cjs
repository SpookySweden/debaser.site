#!/usr/bin/env node
/**
 * HOME's DRIFT (LIFE-LAYER.md §15.1: "Left alone for a while, the view drifts slowly toward the brightest-breathing system and
 * stops there. It never pulls, and any touch ends it."), in a real browser on mock data: into HOME by the wheel, then left
 * alone, the pointer still. The first 30 s the view turns by itself; then it drifts and stops; a touch sets it turning again.
 * A picture every 2 s from 20 s on, made into a GIF for the coordinator.
 *
 *   node Temp/run-mock-drive.cjs scripts/drive-omega-drift.cjs
 *
 * Nothing reaches the live database.
 */
process.env.NEXT_PUBLIC_OMEGA_HOME = 'on'; // HOME is switched off on the site (home-switch.ts): held here as it is with the switch on
const fs = require('node:fs');
const { execFileSync } = require('node:child_process');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'Temp', 'omega-drift-out');
const SHOTS = path.join(ROOT, 'Temp', 'browse', 'omega-drift');
const at = process.argv.indexOf('--base');
const BASE = at >= 0 ? process.argv[at + 1] : null;
if (BASE === null) {
  console.error('drive-omega-drift: run it as `node Temp/run-mock-drive.cjs scripts/drive-omega-drift.cjs`');
  process.exit(2);
}
setTimeout(() => {
  console.error('drive-omega-drift: stopped at its 12-minute limit');
  process.exit(3);
}, 12 * 60_000).unref();

fs.mkdirSync(SHOTS, { recursive: true });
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
const G = mod('galaxies');
const { CYCLICAL_DEF } = mod('def');
const K = require(path.join(OUT, 'backdrops', 'knobs.js'));
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');

const VALUES = { ...CYCLICAL_DEF.defaults, detail: 'high' };
const CELL = 3;
const [WIDE, TALL] = [1920, 1080];
const CYCLE_MS = 60 * 60_000;
const DEG = Math.PI / 180;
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

/** Whether HOME's dot is there to roll into at `ms` (at some moments it is inside another). */
function homeFreeOnce(ms) {
  clockBy = ms - Date.now();
  const env = { w: 228, h: 128, pointer: null, solids: [], random: Math.random, ground: 0 };
  const v = K.parseValues(CYCLICAL_DEF, { twinkle: 0, crowd: 0 });
  const state = D.omegaEngine.init(env, v);
  D.omegaEngine.step(state, v, env);
  const { matter } = state.cosmos.cycle;
  for (let i = 0; i < matter.n; i += 1) if (state.cosmos.rails.matterIn[i] !== 1 && G.galaxySeed(state.cosmos.u, state.cosmos.n, matter, i) === G.HOME_SEED) return true;
  return false;
}

/** A moment HOME is free from a minute before it to three after, from the next cycle on, 30 to 60% in. */
function chooseMoment() {
  const n0 = C.cycleAt(Date.now(), 60).n + 1;
  for (let n = n0; n < n0 + 40; n += 1) {
    for (const share of [0.3, 0.4, 0.5, 0.6]) {
      const ms = C.CYCLE_EPOCH + (n + share) * CYCLE_MS;
      if ([-60_000, 0, 60_000, 180_000].every((d) => homeFreeOnce(ms + d))) return ms;
    }
  }
  throw new Error('HOME is not free to roll into in the next 40 cycles');
}

/** The cosmos as the page has it at the clock now set: the engine's own code, the same rolls. */
function copyOfCosmos() {
  const env = { w: Math.ceil(WIDE / CELL), h: Math.ceil(TALL / CELL), pointer: null, solids: [], random: Math.random };
  const state = S.cyclicalEngine.init(env, VALUES);
  return {
    state,
    still() {
      S.cyclicalEngine.step(state, VALUES, env);
      state.root.cam = { ...state.root.camTo };
    },
    where: (i) => S.dotAt(state, i, env),
    z: () => state.root.camTo.z,
    roll: (p, action) => S.cyclicalEngine.action(state, action, VALUES, { ...env, pointer: { ...p, down: false } }),
  };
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

async function drive(browser, moment) {
  clockBy = moment - Date.now();
  const cosmos = copyOfCosmos();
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
  page.on('worker', (worker) => worker.evaluate(shiftClock, clockBy).then(() => worker.evaluate(() => void (globalThis.__debaserFatedSeen = {}))).catch(() => {}));

  const words = () => page.evaluate(() => ['title', 'galaxy', 'where'].map((n) => document.querySelector(`[data-cyclical-${n}]`)?.textContent).filter(Boolean).join(' | '));
  const scale = async () => (await words()).split(' | ')[0].split(' · ').pop();
  /** HIDE WINDOW, pressed as he would (it is kept in this browser, so after a reload they stay away). */
  const hideWindows = async () => {
    if ((await page.evaluate(() => document.documentElement.getAttribute('data-site-hidden'))) === 'on') return;
    await page.locator('[data-hide-window-key]').first().click({ timeout: 15000 });
    await page.waitForFunction(() => document.documentElement.getAttribute('data-site-hidden') === 'on', null, { timeout: 5000 });
  };

  await page.goto(`${BASE}/forum`, { waitUntil: 'load', timeout: 180000 });
  await page.waitForSelector('.backdrop-canvas', { timeout: 60000 });
  await page.waitForFunction(() => document.documentElement.getAttribute('data-gate') !== 'up', null, { timeout: 60000 }).catch(() => {});
  await hideWindows();
  await page.mouse.move(WIDE / 2, TALL / 2);
  await sleep(3000);
  say((await page.$('[data-home-arrival]')) === null, 'out in the cosmos: no HOME panel');

  // Into HOME, the wheel over its dot (the copy here rolls with it).
  cosmos.still();
  const { matter } = cosmos.state.cycle;
  let dot = -1;
  for (let i = 0; i < matter.n && dot < 0; i += 1) if (cosmos.state.rails.matterIn[i] !== 1 && G.galaxySeed(cosmos.state.u, cosmos.state.n, matter, i) === G.HOME_SEED) dot = i;
  if (dot < 0) throw new Error('HOME is not in the cosmos at the moment chosen');
  const rollIn = async () => {
    cosmos.still();
    const p = cosmos.where(dot);
    await page.mouse.move(p.x * CELL, p.y * CELL);
    const was = await page.evaluate(() => window.__drawn);
    await page.waitForFunction((k) => window.__drawn >= k + 3, was, { polling: 30, timeout: 10000 });
    await page.mouse.wheel(0, -100);
    cosmos.roll(p, 'wheel-in');
    await sleep(60);
  };
  while (cosmos.z() < S.ZOOM.most * 0.999) await rollIn();
  for (let k = 0; k < 4 && (await scale()) === 'COSMOS'; k += 1) {
    await rollIn();
    await sleep(2200);
  }
  await page.mouse.move(WIDE / 2, TALL / 2);
  await page.waitForSelector('[data-home-arrival]', { timeout: 15000 }).catch(() => {});
  // (HOME's own panel is there in HOME only.)
  say((await scale()) !== 'COSMOS' && (await page.$('[data-home-arrival]')) !== null, `into HOME: ${await words()}`);

  // Left alone: the pointer still in the middle, nothing pressed (the page's own timed words go on). The camera's yaw read and
  // a picture taken every 2 s; the frames from 20 s on make the GIF.
  const seen = async () => {
    for (const worker of page.workers()) {
      const value = await worker.evaluate(() => globalThis.__debaserFatedSeen ?? null).catch(() => null);
      if (value !== null && Array.isArray(value.cam)) return value;
    }
    return null;
  };
  const turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a)) / DEG;
  const start = Date.now();
  const read = [];
  const frames = [];
  const at = async (n) => {
    await sleep(Math.max(0, start + n * 2000 - Date.now()));
    const now = await seen();
    read.push({ s: n * 2, yaw: now?.cam?.[3] ?? NaN, system: now?.visit?.system ?? -1 });
    if (n >= 10) {
      const file = path.join(SHOTS, `drift-${String(n).padStart(2, '0')}.png`);
      await page.screenshot({ path: file });
      frames.push({ file, s: n * 2 });
    }
  };
  for (let n = 0; n <= 45; n += 1) await at(n);
  const step = (i) => turn(read[i - 1].yaw, read[i].yaw);
  const own = [5, 6, 7, 8, 9, 10, 11, 12, 13].map(step);
  console.log(`       the yaw's turn each 2 s: ${read.slice(1).map((r, i) => `${r.s}s ${step(i + 1).toFixed(2)}`).join(', ')}`);
  say(own.every((d) => Math.abs(d) > 1 && Math.abs(d - own[0]) < 0.5), `the first 26 s alone the view turns by itself, steadily (${own.map((d) => d.toFixed(1)).join(', ')} degrees each 2 s)`);
  const last = read.slice(-6).map((r) => r.yaw);
  const spread = Math.max(...last.map((y) => Math.abs(turn(last[0], y))));
  say(spread < 0.2, `then it drifts and stops: the last 10 s the view holds (${spread.toFixed(3)} degrees)`);
  const moved = read.slice(16, 40).some((r, i) => Math.abs(step(i + 16)) > 0.05 && Math.abs(step(i + 16) - own[0]) > 0.5);
  say(moved, 'between, the turn changes from the view\'s own (the drift steering)');
  say(read.every((r) => r.system === read[0].system), `the same sun visited throughout (system ${read[0].system}): it never pulls`);
  // A touch ends it: the pointer moved, the view turns by itself again.
  await page.mouse.move(WIDE / 2 + 40, TALL / 2 + 10);
  await sleep(500);
  const a = await seen();
  await sleep(2000);
  const b = await seen();
  const after = turn(a.cam[3], b.cam[3]);
  say(Math.abs(after) > 1, `a touch (the pointer moved) ends it: the view turns by itself again (${after.toFixed(2)} degrees in 2 s)`);

  // The GIF: 640 wide, a quarter second a frame (8x the real pace).
  const sharp = require('sharp');
  const small = await Promise.all(frames.map((f) => sharp(f.file).resize(640, 360, { kernel: 'nearest' }).png().toBuffer()));
  const gif = path.join(SHOTS, 'omega-drift.gif');
  await sharp(small, { join: { animated: true } }).gif({ delay: small.map(() => 250), loop: 0 }).toFile(gif);
  console.log(`\nGIF: ${gif} (${frames.length} frames, ${frames[0].s} s to ${frames[frames.length - 1].s} s alone)`);
  say(errors.length === 0, `no page errors (${errors.slice(0, 2).join(' | ')})`);
  await context.close();
}

(async () => {
  const moment = chooseMoment();
  console.log(`the moment: ${new Date(moment).toISOString()} (cycle ${C.cycleAt(moment, 60).n}, ${(C.cycleAt(moment, 60).f * 100).toFixed(0)}% in)`);
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--no-first-run', '--hide-scrollbars'] });
  try {
    try {
      await drive(browser, moment);
    } catch (error) {
      say(false, `stopped: ${error && error.message ? error.message : error}`);
    }
  } finally {
    await browser.close();
  }
  console.log(bad === 0 ? '\ndrive-omega-drift: ok' : `\ndrive-omega-drift: ${bad} BAD`);
  process.exit(bad === 0 ? 0 : 1);
})().catch((error) => {
  console.error(`drive-omega-drift: FAILED: ${error && error.stack ? error.stack : error}`);
  process.exit(1);
});
