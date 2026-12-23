#!/usr/bin/env node
/**
 * ONE WORLD CLOCK (docs/lanes/one-world-clock), in a real browser on mock data: two pages, opened 30 seconds apart, go into the same
 * ordinary galaxy (not HOME) and to the same world by the same presses, and are looked at in the same moment: the two pictures side by
 * side, and how far apart they are against one page 20 seconds on. Then the first page alone: its world's day forwards for 78 seconds
 * and back again (TIME BACKWARDS pressed), a picture every third of a second, as a film ten times as fast; and the corner while it runs back.
 *
 *   node Temp/run-mock-drive.cjs scripts/drive-omega-world-clock.cjs [--no-film] [--corner: only the corner while time runs back]
 */
const fs = require('node:fs');
const { execFileSync } = require('node:child_process');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'Temp', 'omega-world-clock-drive-out');
const SHOTS = path.join(ROOT, 'Temp', 'browse', 'omega-world-clock');
const at = process.argv.indexOf('--base');
const BASE = at >= 0 ? process.argv[at + 1] : null;
if (BASE === null) {
  console.error('drive-omega-world-clock: run it as `node Temp/run-mock-drive.cjs scripts/drive-omega-world-clock.cjs`');
  process.exit(2);
}
setTimeout(() => {
  console.error('drive-omega-world-clock: stopped at its 9-minute limit');
  process.exit(3);
}, 9 * 60_000).unref();

fs.mkdirSync(SHOTS, { recursive: true });
execFileSync(process.execPath, [path.join(ROOT, 'node_modules', 'typescript', 'bin', 'tsc'), 'app/lib/backdrops/cyclical/dive.ts', 'app/lib/backdrops/cyclical/def.ts', 'app/lib/backdrops/engine.ts', '--outDir', OUT, '--rootDir', 'app/lib', '--module', 'commonjs', '--target', 'es2020', '--lib', 'es2023,dom,dom.iterable', '--skipLibCheck', '--strict', '--types', 'node'], { cwd: ROOT, stdio: 'inherit' });
const mod = (file) => require(path.join(OUT, 'backdrops', 'cyclical', `${file}.js`));
const S = mod('sim');
const C = mod('cycle');
const D = mod('dive');
const G = mod('galaxies');
const CL = require(path.join(OUT, 'backdrops', 'starfieldplus', 'climate.js'));
const { CYCLICAL_DEF } = mod('def');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');
const sharp = require('sharp');

const VALUES = { ...CYCLICAL_DEF.defaults, detail: 'high' };
const CELL = 3;
const [WIDE, TALL] = [1280, 720];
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
const envOf = () => ({ w: Math.ceil(WIDE / CELL), h: Math.ceil(TALL / CELL), pointer: null, solids: [], random: Math.random, ground: 0 });

/** A galaxy in the middle of the screen whose nearest system, gone to by the same keys, has a followed world with weather. */
function choose() {
  const from = clockBy;
  const env = envOf();
  const state = D.omegaEngine.init(env, VALUES);
  D.omegaEngine.step(state, VALUES, env);
  const { cosmos } = state;
  const { matter } = cosmos.cycle;
  for (let i = 0; i < matter.n; i += 1) {
    if (cosmos.rails.matterIn[i] === 1 || G.galaxySeed(cosmos.u, cosmos.n, matter, i) === G.HOME_SEED) continue;
    if (!['young', 'burning'].includes(D.dotPlace(cosmos, i, VALUES).stage)) continue;
    const p = S.dotAt(cosmos, i, env);
    if (p.x * CELL < 0.35 * WIDE || p.x * CELL > 0.65 * WIDE || p.y * CELL < 0.35 * TALL || p.y * CELL > 0.65 * TALL) continue;
    const one = D.omegaEngine.init(env, VALUES);
    D.omegaEngine.step(one, VALUES, env);
    D.dive(one, i, VALUES, env);
    for (let n = 0; n < 60; n += 1) D.omegaEngine.step(one, VALUES, env);
    if (one.rung !== 'galaxy') continue;
    for (const key of ['next', 'follow']) {
      D.omegaEngine.action(one, key, VALUES, env);
      for (let n = 0; n < 30; n += 1) D.omegaEngine.step(one, VALUES, env);
    }
    const { visit, systems } = one.galaxy;
    if (visit === null || visit.planet < 0) continue;
    const air = CL.conditionsOf(systems, visit.system, visit.planet);
    if (air === null || air.gas || air.thick < 0.4) continue;
    clockBy = from;
    return { dot: i, name: systems[visit.system].name, planet: visit.planet };
  }
  clockBy = from;
  return null;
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

/** A page of its own (its own browser store), opened now and flown to the world. */
async function visitor(browser, chosen, name) {
  const context = await browser.newContext({ viewport: { width: WIDE, height: TALL }, deviceScaleFactor: process.argv.includes('--corner') ? 2 : 1 });
  await context.addInitScript(() => {
    localStorage.setItem('debaser.site.backdrop.v3', 'cyclical');
    localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify({ detail: 'high' }));
  });
  await context.addInitScript(shiftClock, clockBy);
  await context.addInitScript(overhear);
  await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
  // The sky's thread leaves its state where it can be asked, and takes a heading (your heading is your own: two people come in facing two ways).
  await context.route(/_next\/static\/.*\.js/, async (route) => {
    const response = await route.fetch();
    const body = (await response.text()).replace(/function stepOmega\(state, values, env\) \{/, (m) => `${m}\n globalThis.__sky = state; if (globalThis.__heading !== undefined && state.galaxy?.visit) Object.assign(state.galaxy.visit, globalThis.__heading);`);
    await route.fulfill({ response, body });
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  page.on('worker', (worker) => worker.evaluate(shiftClock, clockBy).catch(() => {}));
  const words = () => page.evaluate(() => ['title', 'galaxy', 'where'].map((n) => document.querySelector(`[data-cyclical-${n}]`)?.textContent).filter(Boolean).join(' | '));
  const scale = async () => (await words()).split(' | ')[0].split(' · ').pop();
  const key = async (knob) => {
    const SETTINGS = '[data-dock-window="aquarium"]';
    if ((await page.locator(SETTINGS).count()) === 0) await page.evaluate(() => document.querySelector('[data-backdrop-key]').click());
    await page.locator(`${SETTINGS} [data-backdrop-knob="${knob}"]`).waitFor({ state: 'attached', timeout: 30000 });
    await page.evaluate((s) => document.querySelector(s).click(), `${SETTINGS} [data-backdrop-knob="${knob}"]`);
    await page.keyboard.press('Escape');
  };
  await page.goto(`${BASE}/forum`, { waitUntil: 'load', timeout: 180000 });
  await page.waitForSelector('.backdrop-canvas', { timeout: 60000 });
  await page.waitForFunction(() => document.documentElement.getAttribute('data-gate') !== 'up', null, { timeout: 60000 }).catch(() => {});
  if ((await page.evaluate(() => document.documentElement.getAttribute('data-site-hidden'))) !== 'on') await page.locator('[data-hide-window-key]').first().click({ timeout: 15000 });
  await page.mouse.move(WIDE / 2, TALL / 2);
  await sleep(1500);
  // The wheel over the galaxy's dot, a copy of the cosmos here rolling with it.
  const env = envOf();
  const state = S.cyclicalEngine.init(env, VALUES);
  const still = () => {
    S.cyclicalEngine.step(state, VALUES, env);
    state.root.cam = { ...state.root.camTo };
  };
  const rollIn = async () => {
    still();
    const p = S.dotAt(state, chosen.dot, env);
    await page.mouse.move(p.x * CELL, p.y * CELL);
    const was = await page.evaluate(() => window.__drawn);
    await page.waitForFunction((k) => window.__drawn >= k + 3, was, { polling: 30, timeout: 10000 });
    await page.mouse.wheel(0, -100);
    S.cyclicalEngine.action(state, 'wheel-in', VALUES, { ...env, pointer: { ...p, down: false } });
    await sleep(350);
  };
  while (state.root.camTo.z < S.ZOOM.most * 0.999) await rollIn();
  for (let k = 0; k < 10 && (await scale()) === 'COSMOS'; k += 1) {
    await rollIn();
    await sleep(1500);
  }
  await page.mouse.move(WIDE - 40, TALL / 2);
  await key('next');
  await sleep(9000);
  await key('follow');
  await page.waitForFunction(() => / · PLANET$/.test(document.querySelector('[data-cyclical-title]')?.textContent ?? ''), null, { polling: 200, timeout: 15000 }).catch(() => {});
  say((await scale()) === 'PLANET', `${name}: at a world: ${await words()}`);
  let thread = null;
  for (const worker of page.workers()) if (await worker.evaluate(() => globalThis.__sky !== undefined).catch(() => false)) thread = worker;
  if (thread === null) throw new Error('the sky never left its state: stepOmega has moved');
  /** Its world's hour and the clouds it has, asked now. */
  const world = () => thread.evaluate(() => {
    const g = globalThis.__sky.galaxy;
    const grid = g.weather.grids.get(g.visit.system * 16 + g.visit.planet);
    return { now: Date.now(), of: `${g.visit.system}/${g.visit.planet}`, orbit: g.simRate === undefined ? g.t : g.simT, day: g.clock - g.heldClock, air: g.t + g.heldT - g.heldAir, tick: grid?.tick ?? null, cloud: grid ? [...grid.cloud] : null, heading: { yaw: g.visit.yaw, pitch: g.visit.pitch, zoom: g.visit.zoom } };
  });
  const face = (heading) => thread.evaluate((to) => void (globalThis.__heading = to), heading);
  return { page, context, errors, key, words, world, face };
}

const MIDDLE = { left: WIDE / 2 - 150, top: TALL / 2 - 150, width: 300, height: 300 };
/** The share of the middle of two pictures whose colours differ. */
async function differ(a, b) {
  const [x, y] = await Promise.all([a, b].map((png) => sharp(png).extract(MIDDLE).removeAlpha().blur(3).raw().toBuffer()));
  let n = 0;
  for (let i = 0; i < x.length; i += 3) if (Math.abs(x[i] - y[i]) + Math.abs(x[i + 1] - y[i + 1]) + Math.abs(x[i + 2] - y[i + 2]) > 60) n += 1;
  return n / (x.length / 3);
}

(async () => {
  // About 40% into the next cycle: the first moment with such a galaxy in the middle of the screen.
  let [moment, chosen] = [0, null];
  for (let k = 0; chosen === null && k < 12; k += 1) {
    moment = C.CYCLE_EPOCH + (C.cycleAt(Date.now(), 60).n + 1.36 + k * 0.01) * 3_600_000;
    clockBy = moment - Date.now();
    chosen = choose();
  }
  if (chosen === null) throw new Error('no such galaxy in the middle of the screen');
  console.log(`the moment: ${new Date(moment).toISOString()}; the galaxy of dot ${chosen.dot}, ${chosen.name}, world ${chosen.planet + 1}`);
  const browser = await chromium.launch({ executablePath: process.env.CHROME ?? findChrome(), headless: true, args: ['--no-first-run', '--hide-scrollbars', '--no-sandbox'] });
  try {
    if (process.argv.includes('--corner')) {
      const one = await visitor(browser, chosen, 'one page');
      await one.key('backwards');
      await sleep(4000);
      const corner = await one.page.evaluate(() => [...document.querySelectorAll('[data-time-scale], [data-cyclical-clock]')].map((el) => el.textContent).join(' | '));
      say(/REPLAY/.test(corner) && / THEN( |$)/.test(corner), `the corner running back: ${corner}`);
      fs.writeFileSync(path.join(SHOTS, 'corner-page.png'), await one.page.screenshot());
      await one.page.locator('.cyclical-readout-label').screenshot({ path: path.join(SHOTS, 'corner.png') });
      return;
    }
    const opened = Date.now();
    const coming = visitor(browser, chosen, 'the first page');
    await sleep(30_000);
    const second = await visitor(browser, chosen, 'the second page, opened 30 s after');
    const first = await coming;
    console.log(`       (both there ${((Date.now() - opened) / 1000).toFixed(0)} s after the first was opened)`);
    await sleep(25_000);
    const heading = (await first.world()).heading;
    await Promise.all([first.face(heading), second.face(heading)]);
    await sleep(3000);
    // (Asked till both have the same step of the weather, a tenth of a second long.)
    let [w1, w2] = await Promise.all([first.world(), second.world()]);
    for (let n = 0; n < 60 && w1.tick !== w2.tick; n += 1) [w1, w2] = await Promise.all([first.world(), second.world()]);
    // (Each page draws when it can: an hour is held against the moment it was asked at.)
    const apart = Math.max(...['orbit', 'day', 'air'].map((hand) => Math.abs(w1[hand] - w2[hand] - (w1.now - w2.now) / 1000)));
    say(w1.of === w2.of && apart < 0.25, `the same world (${w1.of}, ${w2.of}) at the same hour: its orbit, day and air at most ${apart.toFixed(3)} s apart (${w1.day.toFixed(1)} s into the cycle)`);
    const clouds = w1.cloud === null || w1.tick !== w2.tick ? Infinity : Math.max(...w1.cloud.map((v, i) => Math.abs(v - w2.cloud[i])));
    say(clouds === 0, `and the same clouds, to the last bit (step ${w1.tick} and ${w2.tick}: ${clouds} apart)`);
    const [a, b] = await Promise.all([first, second].map(({ page }) => page.screenshot()));
    await sleep(20_000);
    const later = await first.page.screenshot();
    const [two, on] = [await differ(a, b), await differ(a, later)];
    fs.writeFileSync(path.join(SHOTS, 'first.png'), a);
    fs.writeFileSync(path.join(SHOTS, 'second.png'), b);
    fs.writeFileSync(path.join(SHOTS, 'later.png'), later);
    say(two < on / 2, `the two pages' world differs over ${(two * 100).toFixed(1)}% of its picture, one page 20 s on over ${(on * 100).toFixed(1)}%`);
    await sharp({ create: { width: WIDE + 12, height: TALL, channels: 3, background: '#808080' } })
      .composite([{ input: await sharp(a).extract({ left: WIDE / 4, top: 0, width: WIDE / 2, height: TALL }).toBuffer(), left: 0, top: 0 }, { input: await sharp(b).extract({ left: WIDE / 4, top: 0, width: WIDE / 2, height: TALL }).toBuffer(), left: WIDE / 2 + 12, top: 0 }])
      .png().toFile(path.join(SHOTS, 'two-pages.png'));
    await first.face(undefined);
    say(second.errors.length === 0, `no errors on the second page ${second.errors.join(' | ')}`);
    await second.context.close();
    if (!process.argv.includes('--no-film')) {
      const frames = path.join(SHOTS, 'frames');
      fs.rmSync(frames, { recursive: true, force: true });
      fs.mkdirSync(frames);
      let n = 0;
      const film = async (seconds) => {
        const start = Date.now();
        for (let k = 0; k < seconds * 3; k += 1) {
          await sleep(Math.max(0, start + (k * 1000) / 3 - Date.now()));
          await first.page.screenshot({ path: path.join(frames, `${String((n += 1)).padStart(4, '0')}.png`) });
        }
      };
      await film(75);
      const turned = await first.page.screenshot();
      await first.key('backwards');
      await sleep(300);
      await film(75);
      const corner = await first.page.evaluate(() => [...document.querySelectorAll('[data-time-scale], [data-cyclical-clock]')].map((el) => el.textContent).join(' | '));
      console.log(`       the corner running back: ${corner}`);
      say(/BACKWARDS|REPLAY/.test(corner), 'the corner says that time runs back');
      fs.writeFileSync(path.join(SHOTS, 'corner-page.png'), await first.page.screenshot());
      await first.page.locator('.cyclical-readout-label').screenshot({ path: path.join(SHOTS, 'corner.png') });
      const start = fs.readFileSync(path.join(frames, '0001.png'));
      const back = fs.readFileSync(path.join(frames, `${String(n).padStart(4, '0')}.png`));
      const [home, away] = [await differ(start, back), await differ(start, turned)];
      say(home < away / 2, `after 75 s on and 75 s back the world differs from the first picture over ${(home * 100).toFixed(1)}%, at the turn over ${(away * 100).toFixed(1)}%`);
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '30', '-i', path.join(frames, '%04d.png'), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-movflags', '+faststart', path.join(SHOTS, 'day-forwards-and-back.mp4')]);
      fs.rmSync(frames, { recursive: true, force: true });
    }
    say(first.errors.length === 0, `no errors on the first page ${first.errors.join(' | ')}`);
  } catch (error) {
    say(false, `stopped: ${error && error.stack ? error.stack : error}`);
  } finally {
    await browser.close();
  }
})().catch((error) => say(false, `stopped: ${error && error.stack ? error.stack : error}`)).finally(() => {
  console.log(bad === 0 ? '\ndrive-omega-world-clock: ok' : `\ndrive-omega-world-clock: ${bad} BAD`);
  process.exit(bad === 0 ? 0 : 1);
});
