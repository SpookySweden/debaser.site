#!/usr/bin/env node
/**
 * A CLOUD STAYS WHERE IT IS, on the real page (mock data, DETAIL HIGH): into a spiral, and to stars in a cloud and beside one. It keeps pictures of the sky
 * alone, close up, and the frames of one slow roll in to a star in a cloud and out again. It judges only that it got there with no page errors:
 * somebody looks. The same flight on two trees gives the same frames, to lay side by side.
 *
 *   node Temp/run-mock-drive.cjs scripts/drive-omega-cloud-stays.cjs --out <folder> [--frames 300] [--cycle 425] [--no-film] [--no-close]
 *
 * The sky's state is found in the page's own thread (the page has no way to name a star): the drive only sets which star is followed, how far off and
 * which way the view looks; everything drawn is the site's.
 */
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');
const { loader } = require('../Temp/SPLIT-OMEGA/same-sky.cjs');

const arg = (name, or) => { const at = process.argv.indexOf(name); return at >= 0 ? process.argv[at + 1] : or; };
const BASE = arg('--base', null);
if (BASE === null) { console.error('run it as `node Temp/run-mock-drive.cjs scripts/drive-omega-cloud-stays.cjs`'); process.exit(2); }
setTimeout(() => { console.error('drive-omega-cloud-stays: stopped at its 15-minute limit'); process.exit(3); }, 15 * 60_000).unref();
const OUT = path.resolve(arg('--out', path.join('Temp', 'shots', 'omega-cloud-stays')));
fs.mkdirSync(OUT, { recursive: true });
const L = loader(path.join(__dirname, '..')), S = L.of('cyclical/sim.ts'), C = L.of('cyclical/cycle.ts'), G = L.of('cyclical/galaxies.ts'), F = L.of('cyclical/fate.ts'), K = L.of('knobs.ts'), { CYCLICAL_DEF } = L.of('cyclical/def.ts');
const [WIDE, TALL, CELL] = [960, 540, 3];
const FRAMES = Number(arg('--frames', 300));
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const VALUES = K.parseValues(CYCLICAL_DEF, { detail: 'high', cell: CELL });
const moment = C.CYCLE_EPOCH + (Number(arg('--cycle', 425)) + 0.42) * 3_600_000;
const clockBy = moment - Date.now();
S.CYCLICAL_CLOCK.now = () => Date.now() + clockBy;
const shiftClock = (by) => { const real = Date.now.bind(Date); Date.now = () => real() + by; };
/** In the sky's thread: the state of the galaxy drawn, caught where the gas is told whose it is (`draw-gas.ts`). */
const catchState = () => {
  const real = Object.assign;
  Object.assign = (to, ...from) => { for (const f of from) if (f && f.sky && f.sky.systems && f.sky.portrait) globalThis.__sky = f.sky; return real(to, ...from); };
};
/** In the sky's thread: the stars to look at (in a cloud, and beside one), or the view set. */
const findStars = () => {
  const g = globalThis.__sky;
  if (!g || !g.portrait.clouds) return null;
  const lit = g.portrait.clouds.filter((c) => c.kind !== 'dark' && (c.rank ?? 0) < 0.5);
  const pick = (lo, hi) => { const out = []; for (const c of lit) { const k = g.systems.findIndex((s, n) => { const d = Math.hypot(s.x - c.x, s.y - c.y, s.z - c.z) / c.r; return n < 200 && d >= lo && d < hi && s.planets.length > 2 && !out.some((o) => o.k === n); }); if (k >= 0) { const s = g.systems[k]; out.push({ k, yaw: Math.atan2(c.x - s.x, c.z - s.z) }); } } return out.slice(0, 3); };
  return { inside: pick(0, 0.5), beside: pick(1.4, 2) };
};
const setView = ({ k, yaw, roll }) => { const v = globalThis.__sky.visit; const zoom = 1.25 ** roll; Object.assign(v, { system: k, planet: -1, arrive: 1, zoom, shown: zoom, swing: 0, yaw, pitch: 0.3 }); delete v.aside; };

(async () => {
  const env = { w: Math.ceil(WIDE / CELL), h: Math.ceil(TALL / CELL), pointer: null, solids: [], random: Math.random };
  const cosmos = S.cyclicalEngine.init(env, VALUES);
  const still = () => { S.cyclicalEngine.step(cosmos, VALUES, env); cosmos.root.cam = { ...cosmos.root.camTo }; };
  still();
  const { matter } = cosmos.cycle;
  let [dot, near] = [-1, Infinity];
  for (let i = 0; i < matter.n; i += 1) {
    const p = S.dotAt(cosmos, i, env), off = Math.hypot(p.x - env.w / 2, p.y - env.h / 2);
    if (off >= near || cosmos.rails.matterIn[i] === 1) continue;
    const seed = G.galaxySeed(cosmos.u, cosmos.n, matter, i);
    if (seed === G.HOME_SEED || G.specOfDot(cosmos.cycle, matter, i, seed).kind !== 'spiral') continue;
    const life = F.stageOf(F.fateOf(F.fateAt(cosmos.cycle, i, F.newFate())), C.cycleAt(moment, 60).f);
    if (life.stage === 'burning' && life.age < 0.5) [dot, near] = [i, off];
  }
  if (dot < 0) throw new Error('no such spiral at this moment');
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--mute-audio'] });
  const context = await browser.newContext({ viewport: { width: WIDE, height: TALL } });
  await context.addInitScript((cell) => { localStorage.setItem('debaser.site.theme.v3', 'signal'); localStorage.setItem('debaser.site.backdrop.v3', 'cyclical'); localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify({ detail: 'high', cell })); }, CELL);
  await context.addInitScript(shiftClock, clockBy);
  await context.addInitScript(() => { window.__drawn = 0; const Real = window.Worker; window.Worker = class extends Real { constructor(...a) { super(...a); this.addEventListener('message', (e) => { if (e.data?.type === 'drawn') window.__drawn += 1; }); } }; });
  await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('worker', (w) => { w.evaluate(shiftClock, clockBy).then(() => w.evaluate(catchState)).catch(() => {}); });
  const inSky = async (fn, given) => { for (const w of page.workers()) if (await w.evaluate(() => globalThis.__sky !== undefined).catch(() => false)) return w.evaluate(fn, given); return null; };
  const drawn = async (more) => { const was = await page.evaluate(() => window.__drawn); await page.waitForFunction((n) => window.__drawn >= n, was + more, { polling: 15, timeout: 30000 }); };
  await page.goto(`${BASE}/forum`, { waitUntil: 'load', timeout: 180000 });
  await page.waitForSelector('.backdrop-canvas', { timeout: 60000 });
  await page.waitForFunction(() => document.documentElement.getAttribute('data-gate') !== 'up', null, { timeout: 60000 }).catch(() => {});
  if ((await page.evaluate(() => document.documentElement.getAttribute('data-site-hidden'))) !== 'on') await page.locator('[data-hide-window-key]').first().click({ timeout: 15000 });
  await page.mouse.move(WIDE / 2, TALL / 2);
  await sleep(2500);
  const words = () => page.evaluate(() => document.querySelector('[data-cyclical-title]')?.textContent ?? '');
  while (cosmos.root.camTo.z < 12) {
    still();
    const p = S.dotAt(cosmos, dot, env);
    await page.mouse.move(p.x * CELL, p.y * CELL);
    await drawn(3);
    await page.mouse.wheel(0, -100);
    S.cyclicalEngine.action(cosmos, 'wheel-in', VALUES, { ...env, pointer: { ...p, down: false } });
    await sleep(1200);
  }
  await sleep(1500);
  still();
  const place = S.dotAt(cosmos, dot, env);
  await page.mouse.click(place.x * CELL, place.y * CELL);
  await sleep(5000);
  for (let k = 0; k < 3 && (await words()).endsWith('COSMOS'); k += 1) { await page.mouse.click(WIDE / 2, TALL / 2); for (let n = 0; n < 120 && (await words()).endsWith('COSMOS'); n += 1) await sleep(50); }
  await sleep(1500);
  console.log(`  into: ${await words()}`);
  const stars = await inSky(findStars);
  if (stars === null) throw new Error('the sky was not found in the page');
  console.log(`  stars: ${JSON.stringify(stars)}`);
  await page.addStyleTag({ content: 'body * { visibility: hidden !important; } .backdrop-canvas { visibility: visible !important; }' });
  await page.evaluate(() => { const W = '[data-backdrop-key]'; document.querySelector(W).click(); });
  await page.locator('[data-backdrop-knob="next"]').first().waitFor({ state: 'attached', timeout: 30000 });
  await page.evaluate(() => document.querySelector('[data-backdrop-knob="next"]').click());
  await page.keyboard.press('Escape');
  await sleep(3000);
  await page.mouse.move(WIDE - 4, TALL / 2);
  if (!process.argv.includes('--no-close')) for (const [where, list] of Object.entries(stars)) for (const [n, star] of list.entries()) for (const roll of [8, 3, -1]) {
    // (Held there while the law, at its own pace, catches up.)
    for (let k = 0; k < 12; k += 1) { await inSky(setView, { ...star, roll }); await drawn(5); }
    await page.screenshot({ path: path.join(OUT, `close-${where}-${n + 1}-roll-${roll}.png`) });
  }
  if (!process.argv.includes('--no-film')) {
    const star = stars.inside[0];
    const [IN, OUT_] = [40, 0];
    // 9 s in, 2 s there, 9 s out.
    const rollAt = (t) => (t < 0.45 ? IN + (OUT_ - IN) * (t / 0.45) : t < 0.55 ? OUT_ : OUT_ + (IN - OUT_) * ((t - 0.55) / 0.45));
    for (let k = 0; k < 10; k += 1) { await inSky(setView, { ...star, roll: IN }); await drawn(4); }
    for (let n = 0; n < FRAMES; n += 1) {
      await inSky(setView, { ...star, roll: rollAt(n / (FRAMES - 1)) });
      await drawn(3);
      await page.screenshot({ path: path.join(OUT, `f${String(n).padStart(4, '0')}.jpg`), type: 'jpeg', quality: 92 });
    }
  }
  await browser.close();
  console.log(`drive-omega-cloud-stays: ${errors.length === 0 ? 'no page errors' : 'PAGE ERRORS: ' + errors.slice(0, 3).join(' | ')}; pictures in ${OUT}`);
  process.exit(errors.length === 0 ? 0 : 1);
})().catch((e) => { console.error(`drive-omega-cloud-stays: FAILED: ${e?.stack ?? e}`); process.exit(1); });
