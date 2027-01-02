#!/usr/bin/env node
/**
 * ONE FLIGHT INTO A CLOUD on a real page, as a visitor makes it: signed out, by the wheel alone, the pointer on the cloud. Two stills (before it, inside it), one line, under two minutes. Nothing is asked of the database (its address is refused).
 *   node Temp/run-mock-drive.cjs Temp/nebulae-live/flight.cjs --built        or with --base <address> by itself
 */
const fs = require('node:fs'), path = require('node:path'), { chromium } = require('playwright-core'), { findChrome } = require('../../scripts/browser.cjs'), { loader } = require('../SPLIT-OMEGA/same-sky.cjs');
const ROOT = path.join(__dirname, '../..'), SHOTS = path.join(ROOT, 'Temp/shots/flight'), at_ = process.argv.indexOf('--base'), BASE = at_ >= 0 ? process.argv[at_ + 1] : null, LIMIT = 170;
if (BASE === null) { console.error('say --base <address>'); process.exit(2); }
fs.mkdirSync(SHOTS, { recursive: true });
const L = loader(ROOT), S = L.of('cyclical/sim.ts'), C = L.of('cyclical/cycle.ts'), D = L.of('cyclical/dive.ts'), G = L.of('cyclical/galaxies.ts'), F = L.of('cyclical/fate.ts'), K = L.of('knobs.ts'), VALUES = K.parseValues(L.of('cyclical/def.ts').CYCLICAL_DEF, { detail: 'high', cell: 4 });
const [WIDE, TALL, CELL] = [1536, 864, 4], sleep = (ms) => new Promise((done) => setTimeout(done, ms)), shift = (by) => { const real = Date.now.bind(Date); Date.now = () => real() + by; };
let by = 0;
S.CYCLICAL_CLOCK.now = () => Date.now() + by;
const ENV = { w: WIDE / CELL, h: TALL / CELL, pointer: null, solids: [], random: Math.random, ground: 0 };
/** The spiral in the middle of its life that lies nearest to the middle of the picture at that moment (what kind a galaxy is costs the most to ask: last, and the nearest first). */
const spirals = (ms) => {
  by = ms - Date.now();
  const s = D.omegaEngine.init(ENV, VALUES), { cosmos } = s, { matter } = cosmos.cycle, f = C.cycleAt(ms, 60).f, near = [];
  D.omegaEngine.step(s, VALUES, ENV);
  for (let i = 0; i < matter.n; i += 1) {
    if (cosmos.rails.matterIn[i] === 1) continue;
    const p = S.dotAt(cosmos, i, ENV), d = Math.hypot(p.x / ENV.w - 0.5, p.y / ENV.h - 0.5);
    if (d < 0.35) near.push([d, i]);
  }
  for (const [, i] of near.sort((a, b) => a[0] - b[0])) {
    const life = F.stageOf(F.fateOf(F.fateAt(cosmos.cycle, i, F.newFate())), f);
    if (life.stage !== 'burning' || life.age > 0.5) continue;
    const seed = G.galaxySeed(cosmos.u, cosmos.n, matter, i);
    if (seed !== G.HOME_SEED && G.specOfDot(cosmos.cycle, matter, i, seed).kind === 'spiral') return [i];
  }
  return [];
};
/** (The moment the clouds are judged at, `nebula-near/ride.cjs`: the page's clock is set to it, here and there alike. Looked for from now on it took minutes.) */
function moment() {
  const [n, share] = [253, 0.38], ms = C.CYCLE_EPOCH + (n + share) * 3_600_000, [dot] = spirals(ms);
  if (dot === undefined) throw new Error('no spiral near the middle then');
  return [ms, dot, n, share * 60];
}
(async () => {
  const began = Date.now(), [ms, dot, cycle, minute] = moment(), cosmos = S.cyclicalEngine.init(ENV, VALUES);
  console.log(`the moment found in ${((Date.now() - began) / 1000).toFixed(0)} s (nobody asked yet)`);
  if (process.argv.includes('--only-moment')) process.exit(0);
  by = ms - Date.now();
  const from = Date.now(), gone = () => ((Date.now() - from) / 1000).toFixed(0);
  setTimeout(() => { console.error(`FLIGHT: stopped at its limit of ${LIMIT} s`); process.exit(3); }, LIMIT * 1000).unref();
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--mute-audio'] }), context = await browser.newContext({ viewport: { width: WIDE, height: TALL } });
  await context.addInitScript((cell) => { localStorage.setItem('debaser.site.theme.v3', 'signal'); localStorage.setItem('debaser.site.backdrop.v3', 'cyclical'); localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify({ detail: 'high', cell })); }, CELL);
  await context.addInitScript(shift, by);
  await context.addInitScript(() => { window.__drawn = 0; const Real = window.Worker; window.Worker = class extends Real { constructor(...a) { super(...a); this.addEventListener('message', (e) => { if (e.data?.type === 'drawn') window.__drawn += 1; }); } }; });
  await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
  const page = await context.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('worker', (w) => w.evaluate(shift, by).then(() => w.evaluate(() => void (globalThis.__debaserDriveSeen = {}))).catch(() => {}));
  const seen = async () => { for (const w of page.workers()) { const v = await w.evaluate(() => globalThis.__debaserDriveSeen?.nebulae ?? null).catch(() => null); if (v !== null) return v; } return null; };
  const drawn = async (n) => { const was = await page.evaluate(() => window.__drawn); await page.waitForFunction((k) => window.__drawn >= k, was + n, { polling: 30, timeout: 15000 }); };
  /** (THE BRIGHT HALF is what one points at: where the cloud shines most, of a picture of it, in pixels from its middle. By its middle this one is gone into through a wall of brown dust.) */
  const brightest = async (m) => {
    const size = m.cells * CELL, cx = WIDE / 2 + Math.tan(m.right) * 0.55 * WIDE, cy = TALL / 2 - Math.tan(m.up) * 0.55 * WIDE, sharp = require('sharp'), { data, info } = await sharp(await page.locator('.backdrop-canvas').first().screenshot()).resize(WIDE / 32, TALL / 32, { fit: 'fill' }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    let best = [-1, 0, 0];
    for (let j = 1; j + 1 < info.height; j += 1) for (let i = 1; i + 1 < info.width; i += 1) { const [dx, dy] = [(i + 0.5) * 32 - cx, (j + 0.5) * 32 - cy]; if (Math.hypot(dx, dy) > 0.7 * size) continue; let sum = 0; for (let q = -1; q <= 1; q += 1) for (let p = -1; p <= 1; p += 1) { const at = ((j + q) * info.width + i + p) * 3; sum += data[at] + 2 * data[at + 2]; } if (sum > best[0]) best = [sum, dx, dy]; }
    return [cx + best[1], cy + best[2]];
  };
  /** The sky by itself. */
  const shot = async (name) => { const t = await page.addStyleTag({ content: 'body * { visibility: hidden !important; } .backdrop-canvas { visibility: visible !important; }' }); await page.screenshot({ path: path.join(SHOTS, `${name}.png`) }); await t.evaluate((e) => e.remove()); };
  await page.goto(`${BASE}/forum?nebulae=1`, { waitUntil: 'load', timeout: 60000 });
  await page.waitForSelector('.backdrop-canvas', { timeout: 30000 });
  await page.waitForFunction(() => document.documentElement.getAttribute('data-gate') !== 'up', null, { timeout: 8000 }).catch(() => console.log('the gate stays up'));
  if ((await page.evaluate(() => document.documentElement.getAttribute('data-site-hidden'))) !== 'on') await page.locator('[data-hide-window-key]').first().click({ timeout: 8000 }).catch((e) => console.log(`no HIDE key: ${String(e).slice(0, 120)}`));
  await sleep(1500);
  const words = () => page.evaluate(() => document.querySelector('[data-cyclical-title]')?.textContent ?? ''), now = () => { S.cyclicalEngine.step(cosmos, VALUES, ENV); cosmos.root.cam = { ...cosmos.root.camTo }; return S.dotAt(cosmos, dot, ENV); };
  console.log(`${gone()} s: the web; cycle ${cycle}, minute ${minute.toFixed(0)}; ${await words()}`);
  while (cosmos.root.camTo.z < 12) { const p = now(); await page.mouse.move(p.x * CELL, p.y * CELL); await drawn(3); await page.mouse.wheel(0, -100); S.cyclicalEngine.action(cosmos, 'wheel-in', VALUES, { ...ENV, pointer: { ...p, down: false } }); await sleep(1200); }
  await sleep(1500);
  const p = now();
  await page.mouse.click(p.x * CELL, p.y * CELL);
  await sleep(5000);
  for (let k = 0; k < 3 && (await words()).endsWith('COSMOS'); k += 1) { await page.mouse.click(WIDE / 2, TALL / 2); for (let n = 0; n < 60 && (await words()).endsWith('COSMOS'); n += 1) await sleep(50); }
  const corner = (await page.evaluate(() => document.body.innerText)).split('\n').find((l) => /LY ACROSS/.test(l)) ?? 'no galaxy';
  console.log(`${gone()} s: ${corner}`);
  if (!/SPIRAL/.test(corner)) { await shot('0-galaxy'); throw new Error('not into the spiral'); }
  let v = null;
  for (let k = 0; k < 100 && !(v?.most && v.bytes > 0); k += 1) { await sleep(100); v = await seen(); }
  console.log(`${gone()} s: ${await words()}; near clouds ${v?.met ? 'ON' : 'OFF'}; ${JSON.stringify(v?.most ?? null)}`);
  await shot('0-galaxy');
  // (The lens: as many cells as 0.55 of the picture is wide.)
  const aim = async (aside = 0) => { v = await seen(); const m = v?.most; if (!m) return false; const by = 0.35 * m.cells * CELL * (aside > 0 ? 1 : 0), x = WIDE / 2 + Math.tan(m.right) * 0.55 * WIDE + by * Math.cos(aside * 2.4), y = TALL / 2 - Math.tan(m.up) * 0.55 * WIDE + by * Math.sin(aside * 2.4); if (Math.abs(m.right) > 0.7 || x < 20 || x > WIDE - 20 || y < 60 || y > TALL - 20) return false; await page.mouse.move(x, y); return true; };
  let aimed = await aim(), name = v?.most?.name, near = false, least = Infinity;
  const said = [];
  let [was, stuck] = [Infinity, 0];
  for (let k = 0; k < 60 && !(v?.most?.off < 0.62); k += 1) {
    await drawn(1);
    await page.mouse.wheel(0, -100);
    await sleep(450);
    v = await seen();
    const m = v?.most;
    // (A small cloud is pointed at anew before each roll, as a hand does; a large one once, and again a little aside where the road took a sun before it and comes no nearer.)
    stuck = m && m.off > was * 0.97 ? stuck + 1 : 0;
    was = m?.off ?? was;
    if (m && (m.name !== name || !aimed || m.cells < 40 || stuck > 2)) { name = m.name; aimed = await aim(stuck > 2 ? stuck : 0); }
    if (m) { least = Math.min(least, m.off); said.push(m.off.toFixed(2)); }
    if (!near && m?.off < 1.7) { near = true; const [x, y] = await brightest(m); await page.mouse.move(Math.max(40, Math.min(WIDE - 40, x)), Math.max(60, Math.min(TALL - 40, y))); console.log(`its bright half at ${Math.round(x)}, ${Math.round(y)}`); await sleep(3500); v = await seen(); console.log(`${gone()} s: before it, ${v.most?.off.toFixed(2)} of its sizes off`); await shot('1-before'); }
  }
  console.log(`rolled: ${said.join(' ')}`);
  await sleep(6000);
  v = await seen();
  await shot('2-inside');
  const right = v?.met === true && v.most?.off < 0.8 && errors.length === 0;
  console.log(`FLIGHT ${right ? 'ok' : 'NOT SO'}: cycle ${cycle}, minute ${minute.toFixed(0)}, into ${v?.most?.name}, ${v?.most?.off.toFixed(2)} of its sizes from its middle, near clouds ${v?.met ? 'on' : 'off'}, ${v?.looks} pictures made, page errors ${errors.length}${errors.length ? `: ${errors.slice(0, 2).join(' | ').slice(0, 300)}` : ''}; ${gone()} s`);
  await browser.close();
  process.exit(right ? 0 : 1);
})().catch((e) => { console.error(`FLIGHT FAILED: ${e?.stack ?? e}`); process.exit(1); });
