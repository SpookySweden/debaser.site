#!/usr/bin/env node
/**
 * GALAXIES THAT LIVE in the real page (`?galaxies=1`), by CYCLE 10, DETAIL HIGH, DOT SIZE 4, 2400 x 1290, gone in to as a visitor goes: the pointer over the map till the page says A YOUNG SPIRAL, a click, and the wheel.
 *
 *   node Temp/run-mock-drive.cjs scripts/drive-omega-galaxies-live.cjs [--share 0.3] [--shots Temp/browse/galaxies-live] [--only on] [--deep]
 *   `--only`: one of the two rides. `--deep`: rolled on into it, and how many pictures a second every third roll.
 *
 * 1. The page's first word to the thread that draws carries the switch with the address, and not without it.
 * 2. A young spiral is found by its label, and stands whole in the picture a few rolls on, with the address and without: pictures to look at. (Not held dot for dot: the map drifts by itself and a wheel's rolls
 *    fall together on a busy computer, so two rides never end at the same galaxy. Cell for cell it is held in node: Temp/galaxies-alive/same.cjs.)
 * 3. Nothing throws, and it goes on drawing. How many pictures a second on the map (a computer of GitHub's has no graphics card: the two against each other, not a verdict on speed).
 * 4. Its young gas really comes, from the helper's thread: the small run within some seconds of arriving, and the whole one while one looks. (Without this the drive once passed on the stand-in lumps.)
 * Nothing reaches the live database.
 */
const fs = require('node:fs'), path = require('node:path');
const ROOT = path.join(__dirname, '..'), opt = (n, or) => { const i = process.argv.indexOf(n); return i < 0 ? or : process.argv[i + 1]; };
const BASE = opt('--base', null), SHARE = Number(opt('--share', 0.31)), SHOTS = path.resolve(ROOT, opt('--shots', 'Temp/browse/galaxies-live'));
const ONLY = opt('--only', null), DEEP = process.argv.includes('--deep');
if (BASE === null) { console.error('drive-omega-galaxies-live: run it as `node Temp/run-mock-drive.cjs scripts/drive-omega-galaxies-live.cjs`'); process.exit(2); }
setTimeout(() => { console.error('drive-omega-galaxies-live: stopped at its 14-minute limit'); process.exit(3); }, 14 * 60_000).unref();
const { chromium } = require('playwright-core'), { findChrome } = require('./browser.cjs'), sharp = require('sharp');
fs.mkdirSync(SHOTS, { recursive: true });
const [WIDE, TALL, CELL, MINUTES, CYCLE, RUNS] = [2400, 1290, 4, 10, 900, 45_000], sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const SET = { detail: 'high', minutes: MINUTES, cell: CELL };
const UNTIL = Number(new Function(`return ${/export const CYCLE_EPOCH = ([^;]+);/.exec(fs.readFileSync(path.join(ROOT, 'app/lib/backdrops/cyclical/cycle.ts'), 'utf8'))[1]}`)()) + (CYCLE + SHARE) * MINUTES * 60_000;
const shift = ([by, until]) => { const real = Date.now.bind(Date); Date.now = () => Math.min(until, real() + by); };
let bad = 0;
const say = (right, text) => { if (!right) bad += 1; console.log(`  ${right ? 'ok  ' : 'BAD '} ${text}`); };
async function ride(browser, asked, name) {
  const began = Date.now(), by = [UNTIL - RUNS - began, UNTIL];
  const context = await browser.newContext({ viewport: { width: WIDE, height: TALL } });
  await context.addInitScript((set) => { localStorage.setItem('debaser.site.backdrop.v3', 'cyclical'); localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify(set)); }, SET);
  await context.addInitScript(shift, by);
  await context.addInitScript(() => {
    window.__drawn = 0; window.__told = null;
    const Real = window.Worker;
    window.Worker = class extends Real {
      constructor(...a) { super(...a); this.addEventListener('message', (e) => { if (e.data?.type === 'drawn') window.__drawn += 1; }); }
      postMessage(m, ...rest) { if (m?.type === 'init') window.__told = m.galaxies === true; return super.postMessage(m, ...rest); }
    };
  });
  await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
  const page = await context.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  const threads = [];
  page.on('worker', (w) => {
    threads.push(w);
    w.evaluate(shift, by).catch(() => {});
    // (What the gas's helper says back: which run of which age, and when.)
    // (And how long each picture took the thread that draws, from its being asked for till it is handed over.)
    w.evaluate(() => { self.__took = []; const wrap = () => { const own = self.onmessage; if (own === null) return void setTimeout(wrap, 20); self.onmessage = (e) => { const t = performance.now(); self.__drew = false; own.call(self, e); if (self.__drew) self.__took.push([performance.timeOrigin + t, performance.now() - t]); }; }; wrap(); }).catch(() => {});
    w.evaluate(() => { self.__gas = []; const say = self.postMessage.bind(self); self.postMessage = (m, ...rest) => { if (m?.type === 'drawn') self.__drew = true; if (m !== null && typeof m === 'object' && 'map' in m && 'seed' in m) self.__gas.push({ at: performance.timeOrigin + performance.now(), age: m.young ?? 'grown', quick: m.quick === true, none: m.map === null }); return say(m, ...rest); }; }).catch(() => {});
  });
  const tookBy = async (from, to) => { const all = (await Promise.all(threads.map((w) => w.evaluate(() => self.__took ?? []).catch(() => [])))).flat().filter(([at]) => at >= from && at < to).map(([, ms]) => ms).sort((a, b) => a - b); return { n: all.length, mid: all[all.length >> 1] ?? 0, late: all[Math.floor(all.length * 0.95)] ?? 0, most: all[all.length - 1] ?? 0, over: all.filter((ms) => ms > 35).length }; };
  const gasSaid = async () => (await Promise.all(threads.map((w) => w.evaluate(() => self.__gas ?? []).catch(() => [])))).flat().sort((a, b) => a.at - b.at);
  await page.goto(`${BASE}/forum${asked ? '?galaxies=1' : ''}`, { waitUntil: 'load', timeout: 180000 });
  await page.waitForSelector('.backdrop-canvas', { timeout: 60000 });
  await page.waitForFunction(() => document.documentElement.getAttribute('data-gate') !== 'up', null, { timeout: 60000 }).catch(() => {});
  await page.evaluate(() => document.documentElement.setAttribute('data-site-hidden', 'on'));
  await sleep(5000);
  const drawn = async (ms) => { const k = await page.evaluate(() => window.__drawn), t = Date.now(); await sleep(ms); return ((await page.evaluate(() => window.__drawn)) - k) / ((Date.now() - t) / 1000); };
  const rate = await drawn(8000), told = await page.evaluate(() => window.__told);
  await sleep(Math.max(0, began + RUNS - Date.now()) + 2000);
  const words = () => page.evaluate(() => ['title', 'galaxy', 'where'].map((k) => document.querySelector(`[data-cyclical-${k}]`)?.textContent).filter(Boolean).join(' | '));
  const label = () => page.evaluate(() => document.querySelector('[data-cyclical-label]')?.textContent ?? '');
  const roll = async (n, by = -120) => { for (let k = 0; k < n; k += 1) { await page.mouse.wheel(0, by); await sleep(450); } };
  const shot = (what) => page.screenshot({ path: path.join(SHOTS, `${name}-${what}.png`) });
  /** The brightest small places of the picture, `size` across, the brightest first (where the page's own furniture isn't). */
  const bright = async (size) => {
    const { data, info } = await sharp(await page.screenshot()).removeAlpha().raw().toBuffer({ resolveWithObject: true }), spots = [];
    for (let y = 60; y + size < 1000; y += size) for (let x = 660; x + size < 2160; x += size) { let much = 0; for (let j = 2; j < size; j += 4) for (let i = 2; i < size; i += 4) { const q = ((y + j) * info.width + x + i) * 3; much += Math.max(0, data[q] + data[q + 1] + data[q + 2] - 240); } spots.push({ x: x + size / 2, y: y + size / 2, much }); }
    return spots.sort((p, q) => q.much - p.much);
  };
  let found = null;
  const heard = [];
  // In toward where most shines, and again from there: into a knot, not a void.
  for (const rolls of [4, 3, 3]) { const [at] = await bright(150); await page.mouse.move(at.x, at.y); await roll(rolls); await sleep(2500); }
  await page.mouse.move(WIDE * 0.6, 20);
  await sleep(1000);
  await shot('map');
  for (const s of (await bright(25)).slice(0, 90)) {
    if (s.much < 500) break;
    await page.mouse.move(s.x, s.y);
    // (Its label comes when the pointer has rested half a second.)
    await sleep(900);
    const said = await label();
    if (/GALAXY · SPIRAL/.test(said) && /YOUNG/.test(said)) { found = { ...s, said: said.replace(/\s+/g, ' ').slice(0, 130) }; break; }
    if (said !== '') heard.push(said.replace(/\s+/g, ' ').slice(0, 60));
  }
  if (found === null) console.log(`  ${name}: labels heard: ${heard.length}: ${heard.slice(0, 6).join(' / ')}`);
  console.log(`  ${name}: ${found === null ? 'no young spiral found' : found.said}`);
  let whole = false, arrived = 0;
  if (found !== null) {
    // (The map turns by itself: where the galaxy is by now is looked for about where it was, and clicked at once.)
    let hit = false;
    for (const [dx, dy] of [[0, 0], [0, -12], [12, 0], [0, 12], [-12, 0], [12, -12], [-12, 12], [12, 12], [-12, -12]]) {
      await page.mouse.move(found.x + dx, found.y + dy);
      await sleep(700);
      if (!/GALAXY · SPIRAL/.test(await label())) continue;
      await page.mouse.click(found.x + dx, found.y + dy);
      hit = true;
      break;
    }
    console.log(`  ${name}: ${hit ? 'clicked with its label up' : 'it had gone from under the pointer'}`);
    await sleep(5000);
    await shot('flown');
    // In by the wheel till the page says one is in a galaxy, then to where it fills a good part of the window.
    for (let k = 0; k < 40 && !/· GALAXY/.test(await words()); k += 1) await roll(1);
    arrived = Date.now();
    await sleep(2500);
    for (const more of [7, 2, 2]) { await roll(more); await sleep(6000); await shot(`in-${more === 7 ? 7 : whole ? 11 : 9}`); whole = whole || more === 2; }
    console.log(`  ${name}: ${await words()}`);
    whole = /· GALAXY/.test(await words());
    for (let n = 14; DEEP && n <= 38; n += 3) {
      await roll(3);
      await sleep(4000);
      console.log(`  ${name}: in ${n}: ${(await drawn(6000)).toFixed(1)} pictures a second | ${await words()}`);
      await shot(`in-${n}`);
    }
  }
  const late = await drawn(3000);
  if (arrived > 0) { await sleep(9000); await shot('in-11-later'); }
  if (arrived > 0) for (const [what, from, to] of [['on the map', began, arrived], ['in the galaxy', arrived, Date.now()]]) { const t = await tookBy(from, to); console.log(`  ${name}: ${what}: ${t.n} pictures, middle ${t.mid.toFixed(1)} ms, one in twenty over ${t.late.toFixed(1)}, longest ${t.most.toFixed(1)}, over 35 ms: ${t.over} (pictures of the thread that draws)`); }
  // (The page's own clock is moved; the threads' is the computer's.)
  const gas = (await gasSaid()).filter((g) => g.age !== 'grown').map((g) => ({ ...g, after: (g.at - arrived) / 1000 }));
  if (asked) console.log(`  ${name}: threads heard ${threads.length}; young gas: ${gas.map((g) => `${g.quick ? 'small' : 'whole'} ${g.age} ${g.none ? 'FAILED ' : ''}${g.after.toFixed(1)} s`).join(', ') || 'none'}`);
  await context.close();
  return { rate, told, late, errors, whole, gas };
}
(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), all = {};
  for (const [name, asked] of [['off', false], ['on', true]].filter(([name]) => ONLY === null || name === ONLY)) {
    const r = (all[name] = await ride(browser, asked, name));
    say(r.errors.length === 0, `${name}: nothing thrown ${r.errors.slice(0, 2).join(' / ')}`);
    say(r.told === asked, `${name}: the thread that draws is ${r.told ? '' : 'not '}told`);
    say(r.whole, `${name}: in a young spiral, by its label`);
    if (asked) say(r.gas.some((g) => g.quick && !g.none && g.after < 12) && r.gas.some((g) => !g.quick && !g.none), `${name}: its own young gas comes`);
    say(r.late > 1, `${name}: goes on drawing at the end, ${r.late.toFixed(1)} a second`);
  }
  console.log(`  pictures a second on the map: ${Object.entries(all).map(([name, r]) => `${name} ${r.rate.toFixed(1)}`).join('; ')}`);
  await browser.close();
  console.log(bad === 0 ? 'drive-omega-galaxies-live: PASS' : `drive-omega-galaxies-live: ${bad} BAD`);
  process.exit(bad === 0 ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
