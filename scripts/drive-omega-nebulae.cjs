#!/usr/bin/env node
/**
 * NEBULAE on the real page, on mock data: into an ordinary spiral by the wheel, on to stars by NEXT, turned to the greatest cloud there: its picture comes
 * from the helper thread (a second worker beside the sky's), sharpens, and changes while the page is left alone. Pictures kept; no page errors;
 * how long till the first cloud is there, and the longest the sky went without a picture meanwhile (no verdict on speed: a machine with no graphics card).
 *
 *   node Temp/run-mock-drive.cjs scripts/drive-omega-nebulae.cjs [--stars 70] [--cycle 425: the same moment of the same cycle again] [--find 2: how many great clouds to look at] [--in: and right into one] [--address nebulae=1: what the page's address asks for]
 */
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');
const { loader } = require('../Temp/SPLIT-OMEGA/same-sky.cjs');

const ROOT = path.join(__dirname, '..');
const SHOTS = path.join(ROOT, 'Temp', 'shots', 'omega-nebulae');
const arg = (name, or) => { const at = process.argv.indexOf(name); return at >= 0 ? process.argv[at + 1] : or; };
const BASE = arg('--base', null);
if (BASE === null) { console.error('run it as `node Temp/run-mock-drive.cjs scripts/drive-omega-nebulae.cjs`'); process.exit(2); }
setTimeout(() => { console.error('drive-omega-nebulae: stopped at its 12-minute limit'); process.exit(3); }, 12 * 60_000).unref();
fs.mkdirSync(SHOTS, { recursive: true });
const L = loader(ROOT), S = L.of('cyclical/sim.ts'), C = L.of('cyclical/cycle.ts'), D = L.of('cyclical/dive.ts'), G = L.of('cyclical/galaxies.ts'), F = L.of('cyclical/fate.ts'), K = L.of('knobs.ts'), { CYCLICAL_DEF } = L.of('cyclical/def.ts');
const [WIDE, TALL, CELL] = [1536, 864, 4];
/** Between two rolls: the camera goes no faster than ROLL_PACE (`starfieldplus/zoomfx.ts`), and a roll before it is there is about another place. */
const ROLL_MS = 1200;
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const shiftClock = (by) => { const real = Date.now.bind(Date); Date.now = () => real() + by; };
let clockBy = 0;
S.CYCLICAL_CLOCK.now = () => Date.now() + clockBy;
/** What the address asks for: with `nebulae=1` the clouds are met from near, without it they are not. */
const ASKED = arg('--address', '');
let bad = 0;
const say = (right, text) => { if (!right) bad += 1; console.log(`  ${right ? 'ok  ' : 'BAD '} ${text}`); };
/** The ordinary spirals in the middle of their lives at `f` of the cycle, there to be rolled into. */
const spiralDots = (cosmos, f, later) => {
  const { matter } = cosmos.cycle, out = [];
  for (let i = 0; i < matter.n; i += 1) {
    if (cosmos.rails.matterIn[i] === 1) continue;
    const seed = G.galaxySeed(cosmos.u, cosmos.n, matter, i);
    if (seed === G.HOME_SEED || G.specOfDot(cosmos.cycle, matter, i, seed).kind !== 'spiral') continue;
    const life = F.stageOf(F.fateOf(F.fateAt(cosmos.cycle, i, F.newFate())), f);
    if ((life.stage === 'burning' && life.age < 0.5) || (later && (life.stage === 'burning' || life.stage === 'fading'))) out.push(i);
  }
  return out;
};
const VALUES = K.parseValues(CYCLICAL_DEF, { detail: 'high', cell: CELL });
function spiralAt(ms, later) { clockBy = ms - Date.now(); const env = { w: 228, h: 128, pointer: null, solids: [], random: Math.random, ground: 0 }, state = D.omegaEngine.init(env, VALUES); D.omegaEngine.step(state, VALUES, env); return spiralDots(state.cosmos, C.cycleAt(ms, 60).f, later); }
/** A moment half way through a cycle with such a spiral there for the next minutes. */
function chooseMoment() { const n0 = Number(arg('--cycle', C.cycleAt(Date.now(), 60).n + 1)); for (let n = n0; n < n0 + 3; n += 1) for (const share of [0.44, 0.42, 0.4, 0.46, 0.38, 0.48]) { const ms = C.CYCLE_EPOCH + (n + share) * 3_600_000, dots = [0, 60_000, 240_000].map((d) => spiralAt(ms + d, d > 0)), there = dots[0].filter((d) => dots.every((l) => l.includes(d))); if (there.length === 0) continue; clockBy = ms - Date.now(); const env = { w: 384, h: 216, pointer: null, solids: [], random: Math.random }, cosmos = S.cyclicalEngine.init(env, VALUES); S.cyclicalEngine.step(cosmos, VALUES, env); const off = (d) => { const p = S.dotAt(cosmos, d, env); return Math.hypot(p.x - 192, p.y - 108); }; const dot = there.sort((a, b) => off(a) - off(b))[0]; if (off(dot) < 100) return [ms, dot]; } throw new Error('no such spiral in the next cycles'); }

(async () => {
  const [moment, dot] = chooseMoment();
  clockBy = moment - Date.now();
  const env = { w: Math.ceil(WIDE / CELL), h: Math.ceil(TALL / CELL), pointer: null, solids: [], random: Math.random }, cosmos = S.cyclicalEngine.init(env, VALUES);
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--mute-audio'] });
  const context = await browser.newContext({ viewport: { width: WIDE, height: TALL } });
  await context.addInitScript((cell) => { localStorage.setItem('debaser.site.theme.v3', 'signal'); localStorage.setItem('debaser.site.backdrop.v3', 'cyclical'); localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify({ detail: 'high', cell })); }, CELL);
  await context.addInitScript(shiftClock, clockBy);
  await context.addInitScript(() => { window.__drawn = 0; window.__gap = 0; let last = performance.now(); const Real = window.Worker; window.Worker = class extends Real { constructor(...a) { super(...a); this.addEventListener('message', (e) => { if (e.data?.type !== 'drawn') return; window.__drawn += 1; const now = performance.now(); window.__gap = Math.max(window.__gap, now - last); last = now; }); } }; });
  await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
  const page = await context.newPage();
  const errors = [], workers = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('worker', (w) => { workers.push(w); w.evaluate(shiftClock, clockBy).then(() => w.evaluate(() => void (globalThis.__debaserDriveSeen = {}))).catch(() => {}); });
  const seen = async () => { for (const w of page.workers()) { const v = await w.evaluate(() => globalThis.__debaserDriveSeen?.nebulae ?? null).catch(() => null); if (v !== null) return v; } return null; };
  /** The page as it is, and (`alone`) the sky by itself. */
  const shot = async (name, alone = false) => { await page.screenshot({ path: path.join(SHOTS, `${name}.png`) }); if (alone) { const t = await page.addStyleTag({ content: 'body * { visibility: hidden !important; } .backdrop-canvas { visibility: visible !important; }' }); await page.screenshot({ path: path.join(SHOTS, `${name}-alone.png`) }); await t.evaluate((e) => e.remove()); } console.log(`       picture: ${name}.png`); };
  const words = () => page.evaluate(() => document.querySelector('[data-cyclical-title]')?.textContent ?? '');
  await page.goto(`${BASE}/forum${ASKED === '' ? '' : `?${ASKED}`}`, { waitUntil: 'load', timeout: 180000 });
  await page.waitForSelector('.backdrop-canvas', { timeout: 60000 });
  await page.waitForFunction(() => document.documentElement.getAttribute('data-gate') !== 'up', null, { timeout: 60000 }).catch(() => {});
  if ((await page.evaluate(() => document.documentElement.getAttribute('data-site-hidden'))) !== 'on') await page.locator('[data-hide-window-key]').first().click({ timeout: 15000 });
  await page.mouse.move(WIDE / 2, TALL / 2);
  await sleep(3000);
  // (Counted before the galaxy is rolled into: its clouds are begun as soon as it is drawn on the web.)
  const before = page.workers().length;
  const still = () => { S.cyclicalEngine.step(cosmos, VALUES, env); cosmos.root.cam = { ...cosmos.root.camTo }; };
  still();
  const rollIn = async () => { still(); const p = S.dotAt(cosmos, dot, env); await page.mouse.move(p.x * CELL, p.y * CELL); const was = await page.evaluate(() => window.__drawn); await page.waitForFunction((k) => window.__drawn >= k + 3, was, { polling: 30, timeout: 20000 }); await page.mouse.wheel(0, -100); S.cyclicalEngine.action(cosmos, 'wheel-in', VALUES, { ...env, pointer: { ...p, down: false } }); await sleep(ROLL_MS); };
  // (Rolled up to it, then as a visitor goes in: a click flies to the galaxy under the pointer, and one on it there goes in.)
  while (cosmos.root.camTo.z < 12) await rollIn();
  await sleep(1500);
  still();
  const place = S.dotAt(cosmos, dot, env);
  await page.mouse.click(place.x * CELL, place.y * CELL);
  await sleep(5000);
  for (let k = 0; k < 3 && (await words()).endsWith('COSMOS'); k += 1) { await page.mouse.click(WIDE / 2, TALL / 2); for (let n = 0; n < 120 && (await words()).endsWith('COSMOS'); n += 1) await sleep(50); }
  const t0 = Date.now();
  await sleep(1500);
  const corner = (await page.evaluate(() => document.body.innerText)).split('\n').find((l) => /LY ACROSS/.test(l)) ?? 'no galaxy';
  say(!(await words()).endsWith('COSMOS') && /SPIRAL/.test(corner), `into a spiral: ${await words()}: ${corner}`);
  await page.evaluate(() => { window.__gap = 0; });
  let v = null;
  for (let k = 0; k < 120 && !(v?.bytes > 0); k += 1) { v = await seen(); await sleep(30); }
  say(v?.met === /(^|&)nebulae=1(&|$)/.test(ASKED), `the clouds from near are ${v?.met ? 'on' : 'off'}, with ${ASKED === '' ? 'nothing in the address' : `?${ASKED}`}`);
  say(v?.bytes > 0, `the clouds come: ${v?.clouds} of them, the first there within ${((Date.now() - t0) / 1000).toFixed(1)} s of the galaxy`);
  for (let k = 0; k < 200 && v?.waited > 0; k += 1) { v = await seen(); await sleep(100); }
  say(v?.waited === 0, `every one on the screen has its picture ${((Date.now() - t0) / 1000).toFixed(1)} s after`);
  say(page.workers().length > before, `a thread of their own: ${before} before, ${page.workers().length} now`);
  await shot('1-galaxy');
  const press = async (name) => { const W = '[data-dock-window="aquarium"]'; if ((await page.locator(W).count()) === 0) await page.evaluate(() => document.querySelector('[data-backdrop-key]').click()); await page.locator(`${W} [data-backdrop-knob="${name}"]`).waitFor({ state: 'attached', timeout: 30000 }); await page.evaluate((s) => document.querySelector(s).click(), `${W} [data-backdrop-knob="${name}"]`); await page.keyboard.press('Escape'); };
  // On from star to star, till one has a great cloud by it, or stands in one.
  let best = 0, found = 0;
  for (let k = 0; k < Number(arg('--stars', 70)) && found < Number(arg('--find', 2)); k += 1) {
    await press('next');
    await sleep(4800);
    v = await seen();
    if (!(v?.most?.cells > 80)) continue;
    found += 1;
    await page.mouse.move(WIDE / 2, TALL / 2);
    for (let n = 0; n < 6; n += 1) { await page.mouse.wheel(0, -100); await sleep(150); }
    // Turned to it, a drag at a time (the first says which way a drag turns).
    const at = async () => { const m = (await seen())?.most; return [m?.right ?? 0, m?.up ?? 0]; };
    const way = [1, 1];
    for (let n = 0; n < 24; n += 1) {
      const was = await at(), k = Math.abs(was[1]) > 0.25 && (n % 2 === 0 || Math.abs(was[0]) < 0.2) ? 1 : 0;
      if (Math.abs(was[0]) < 0.2 && Math.abs(was[1]) < 0.25) break;
      const by = way[k] * Math.max(-220, Math.min(220, was[k] * 180)), [bx, by2] = k === 0 ? [by, 0] : [0, -by];
      await page.mouse.move(WIDE / 2 + bx / 2, TALL * 0.45 + by2 / 2); await page.mouse.down(); await page.mouse.move(WIDE / 2 - bx / 2, TALL * 0.45 - by2 / 2, { steps: 6 }); await page.mouse.up();
      await sleep(400);
      const now = await at();
      if (Math.abs(now[k]) > Math.abs(was[k]) + 0.02) way[k] = -way[k];
    }
    await page.mouse.move(WIDE / 2, TALL / 2);
    await sleep(5000);
    v = await seen();
    console.log(`       star ${k + 1}: ${JSON.stringify(v)}`);
    await shot(`2-cloud-${found}`, true);
    best = Math.max(best, v?.cells ?? 0);
  }
  // (`--in`: and right into one: on from star to star till one stands deep in a cloud; then left alone till the sky round it is there, and, where that is switched on (`nebula/live.ts` MET), open.)
  if (process.argv.includes('--in')) {
    let deep = null;
    for (let k = 0; k < 40 && deep === null; k += 1) {
      await press('next');
      await sleep(4500);
      await page.mouse.move(WIDE / 2, TALL / 2);
      for (let n = 0; n < 5; n += 1) { await page.mouse.wheel(0, -100); await sleep(150); }
      await sleep(1500);
      v = await seen();
      if (v?.within > 0 && v.most?.off < 0.7) deep = v;
    }
    const t1 = Date.now();
    for (let k = 0; k < 90 && deep !== null && !(v?.open === true); k += 1) { await sleep(500); v = await seen(); }
    say(deep !== null, `right in a cloud: ${v?.most?.off?.toFixed(2)} of its size from its middle, the sky round you ${v?.sky ? 'up' : 'not up'}, ${v?.open ? `open ${((Date.now() - t1) / 1000).toFixed(0)} s after, with ${v.grains} grains and wisps` : 'kept whole'}`);
    await sleep(8000);
    await shot('4-within', true);
    await page.mouse.move(WIDE / 2, TALL * 0.45); await page.mouse.down(); await page.mouse.move(WIDE / 2 - 260, TALL * 0.45, { steps: 12 }); await page.mouse.up();
    await sleep(3000);
    await shot('5-within-turned', true);
  }
  say(best > 2000, `a great cloud in view: ${best} cells looked up`);
  const age = v?.most?.age, looks = v?.looks;
  await sleep(20000);
  v = await seen();
  say(v !== null && v.most !== null && (v.most.age !== age || v.most.name === undefined), `left alone for 20 s: its age ${age?.toFixed(4)} to ${v?.most?.age?.toFixed(4)}, ${v?.looks - looks} more pictures made`);
  await shot('3-later', true);
  console.log(`       the longest the sky went between two pictures: ${Math.round(await page.evaluate(() => window.__gap))} ms (${process.env.CI ? 'GitHub' : 'here'}, no graphics card; no verdict)`);
  say(errors.length === 0, `no page errors${errors.length > 0 ? ': ' + errors.slice(0, 3).join(' | ') : ''}`);
  await browser.close();
  console.log(bad === 0 ? 'drive-omega-nebulae: all held' : `drive-omega-nebulae: ${bad} BAD`);
  process.exit(bad === 0 ? 0 : 1);
})().catch((e) => { console.error(`drive-omega-nebulae: FAILED: ${e?.stack ?? e}`); process.exit(1); });
