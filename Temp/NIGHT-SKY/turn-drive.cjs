/* NEAR SKY in a real page, as Luke stood (2026-12-22): following a world far out in a spiral, and staying there while the universe turns over, theme SIGNAL, 2400 x 1290 at 0.8.
 *   node Temp/run-mock-drive.cjs Temp/NIGHT-SKY/turn-drive.cjs --built      pictures: Temp/shots */
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..', '..');
const OUT = path.join(ROOT, 'Temp', 'omega-turn-out');
const SHOTS = path.join(ROOT, 'Temp', 'shots');
const at = process.argv.indexOf('--base');
const BASE = at >= 0 ? process.argv[at + 1] : null;
if (BASE === null) {
  console.error('turn-drive: run it as `node Temp/run-mock-drive.cjs scripts/turn-drive.cjs`');
  process.exit(2);
}
setTimeout(() => {
  console.error('turn-drive: stopped at its 12-minute limit');
  process.exit(3);
}, 12 * 60_000).unref();
execFileSync(process.execPath, [path.join(ROOT, 'node_modules', 'typescript', 'bin', 'tsc'), 'app/lib/backdrops/cyclical/dive.ts', 'app/lib/backdrops/cyclical/def.ts', 'app/lib/backdrops/engine.ts', '--outDir', OUT, '--rootDir', 'app/lib', '--module', 'commonjs', '--target', 'es2020', '--lib', 'es2023,dom,dom.iterable', '--skipLibCheck', '--strict', '--types', 'node'], { cwd: ROOT, stdio: 'inherit' });
fs.mkdirSync(SHOTS, { recursive: true });
const mod = (file) => require(path.join(OUT, 'backdrops', 'cyclical', `${file}.js`));
const [S, C, P, G] = ['sim', 'cycle', 'places', 'great'].map(mod);
const { CYCLICAL_DEF } = mod('def');
const { chromium } = require('playwright-core');
const { findChrome } = require('../../scripts/browser.cjs');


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
  const context = await browser.newContext({ viewport: { width: WIDE, height: TALL }, deviceScaleFactor: 0.8 });
  await context.addInitScript((set) => {
    localStorage.setItem('debaser.site.backdrop.v3', 'cyclical'); localStorage.setItem('debaser.site.theme.v3', 'signal');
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
  // A spiral well on the screen at minute 33 that its hole takes only late.
  let n = C.cycleAt(Date.now(), 10).n + 1;
  let dot = -1;
  for (; dot < 0; n += 1) {
    clockBy = C.CYCLE_EPOCH + (n + 0.5) * CYCLE_MS - Date.now();
    const probe = S.cyclicalEngine.init(env, VALUES);
    const c = probe.cycle, places = P.placesOf(c);
    clockBy = C.CYCLE_EPOCH + (n + 33 / 60) * CYCLE_MS - Date.now();
    S.cyclicalEngine.step(probe, VALUES, env);
    let room = 0;
    for (let i = 0; i < c.matter.n; i += 1) {
      if (places.kind[i] !== 1 || places.home[i] !== 0 || !(c.ignite[i] < 0.33) || !(c.swallow[i] > 0.72)) continue;
      const p = S.dotAt(probe, i, env);
      if (p.x < env.w * 0.25 || p.x > env.w * 0.75 || p.y < env.h * 0.25 || p.y > env.h * 0.7) continue;
      let near = Infinity;
      for (let j = 0; j < c.matter.n; j += 1) if (j !== i && probe.rails.matterIn[j] !== 1) near = Math.min(near, Math.hypot(probe.rails.matterX[j] - probe.rails.matterX[i], probe.rails.matterY[j] - probe.rails.matterY[i]));
      if (near > room) [dot, room] = [i, near];
    }
    if (dot >= 0) break;
  }
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--no-first-run', '--hide-scrollbars'] });
  const at = await open(browser, n, 31);
  const { page } = at;
  const theme = await page.evaluate(() => document.documentElement.getAttribute('data-theme'));
  await at.rollInto(dot);
  say((await at.words()).includes('THIS GALAXY'), `in a galaxy, theme ${theme}: ${await at.words()}`);
  const key = async (name) => {
    const SETTINGS = '[data-dock-window="aquarium"]';
    if ((await page.locator(SETTINGS).count()) === 0) await page.evaluate(() => document.querySelector('[data-backdrop-key]').click());
    await page.locator(`${SETTINGS} [data-backdrop-knob="${name}"]`).waitFor({ state: 'attached', timeout: 30000 });
    await page.evaluate((s) => document.querySelector(s).click(), `${SETTINGS} [data-backdrop-knob="${name}"]`);
    await page.keyboard.press('Escape');
    await page.locator(SETTINGS).waitFor({ state: 'detached', timeout: 10000 });
  };
  // NEXT until a sun well out from the heart that has a world.
  const out = async () => Number((/([\d,]+) LY FROM THE HEART/.exec(await at.words())?.[1] ?? '0').replace(/,/g, ''));
  let far = 0;
  for (let k = 0; k < 14; k += 1) {
    await key('next');
    await sleep(9000);
    far = await out();
    console.log(`       sun ${k + 1}: ${far} ly from the heart`);
    if (far < 34000) continue;
    await key('follow');
    await sleep(5000);
    if ((await at.words()).split(' | ')[0].endsWith('PLANET')) break;
  }
  say((await at.words()).split(' | ')[0].endsWith('PLANET'), `at a world, ${far} ly from the heart: ${await at.words()}`);
  await page.mouse.move(20, TALL - 20);
  await sleep(2500);
  await at.shot('1-before-the-turn');
  // Through the turn, a minute of the hour at a time where the acts change, on to minute 16 of the next.
  for (const m of [45, 52, 55, 58, 59.5, 60.5, 62, 65, 70, 76.2]) { await at.clockTo(m); await sleep(1500); }
  await sleep(4000);
  await at.shot('2-after-the-turn');
  console.log(`       ${await at.words()}`);
  say((await at.words()).split(' | ')[0].endsWith('PLANET'), 'still at the world, in the next universe');
  say((await at.drawing()) > 5, 'the sky draws on');
  say(at.errors.length === 0, `no errors on the page${at.errors.length > 0 ? ': ' + at.errors.slice(0, 2).join(' | ') : ''}`);
  await browser.close();
  console.log(`turn-drive: ${bad} BAD`);
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('  BAD  ' + String(e).slice(0, 400)); process.exit(1); });
