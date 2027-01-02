#!/usr/bin/env node
/**
 * GALAXIES THAT LIVE in the real page (`?galaxies=1`), by CYCLE 10, DETAIL HIGH, DOT SIZE 4, 2400 x 1290: one spiral, rolled in on with the wheel as a visitor does, without the address, with it, and without it again.
 *
 *   node Temp/run-mock-drive.cjs scripts/drive-omega-galaxies-live.cjs [--share 0.31] [--nth 0] [--shots Temp/browse/galaxies-live]
 *
 * 1. The page's first word to the thread that draws carries the switch with the address, and not without it.
 * 2. The same galaxy at the same moment (the page's clock is stopped at it) is another picture with it; without it twice it is not.
 * 3. Nothing throws, and it goes on drawing. How many pictures a second, while the clock still goes, on the map (a computer of GitHub's has no graphics card: the two against each other, not a verdict on speed).
 * Where the galaxy stands on the screen is worked out here by the page's own code. Nothing reaches the live database.
 */
const fs = require('node:fs'), path = require('node:path');
const ROOT = path.join(__dirname, '..'), opt = (n, or) => { const i = process.argv.indexOf(n); return i < 0 ? or : process.argv[i + 1]; };
const BASE = opt('--base', null), SHARE = Number(opt('--share', 0.31)), SHOTS = path.resolve(ROOT, opt('--shots', 'Temp/browse/galaxies-live'));
if (BASE === null) { console.error('drive-omega-galaxies-live: run it as `node Temp/run-mock-drive.cjs scripts/drive-omega-galaxies-live.cjs`'); process.exit(2); }
setTimeout(() => { console.error('drive-omega-galaxies-live: stopped at its 14-minute limit'); process.exit(3); }, 14 * 60_000).unref();
const { chromium } = require('playwright-core'), { findChrome } = require('./browser.cjs'), sharp = require('sharp'), { side } = require('../Temp/hearth/kit.cjs');
fs.mkdirSync(SHOTS, { recursive: true });
const [WIDE, TALL, CELL, MINUTES, CYCLE, RUNS] = [2400, 1290, 4, 10, 900, 45_000], LOOKS = [10, 16, 20, 24], sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const SET = { detail: 'high', minutes: MINUTES, cell: CELL };
/** The galaxy, and where it stands on the map as the page opens: the nth spiral lit early and long lived, clear of the page's own furniture. */
const me = side(ROOT, { f: SHARE, hour: CYCLE, w: WIDE / CELL, h: Math.ceil(TALL / CELL) }), UNTIL = me.now, { cycle } = me.state.cosmos;
me.step(); me.now = UNTIL; me.draw();
const SPOT = (() => {
  const traits = me.S.traitsOf(cycle); let left = Number(opt('--nth', 0));
  for (let i = 0; i < cycle.matter.n; i += 1) {
    if ((traits[i] & 3) !== 1 || cycle.ignite[i] > 0.285 || cycle.swallow[i] < 0.72) continue;
    const at = me.S.dotAt(me.state.cosmos, i, me.env), [x, y] = [at.x * CELL, at.y * CELL];
    if (x > WIDE * 0.35 && x < WIDE * 0.75 && y > TALL * 0.2 && y < TALL * 0.65 && (left -= 1) < 0) return { i, x, y };
  }
  throw new Error('no such galaxy on the screen');
})();
console.log(`  galaxy ${SPOT.i} at ${SPOT.x.toFixed(0)}, ${SPOT.y.toFixed(0)}: ${JSON.stringify(me.S.formNow(me.state.cosmos, SPOT.i))}`);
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
  page.on('worker', (w) => w.evaluate(shift, by).catch(() => {}));
  await page.goto(`${BASE}/forum${asked ? '?galaxies=1' : ''}`, { waitUntil: 'load', timeout: 180000 });
  await page.waitForSelector('.backdrop-canvas', { timeout: 60000 });
  await page.waitForFunction(() => document.documentElement.getAttribute('data-gate') !== 'up', null, { timeout: 60000 }).catch(() => {});
  await page.evaluate(() => document.documentElement.setAttribute('data-site-hidden', 'on'));
  await sleep(5000);
  const drawn = async (ms) => { const k = await page.evaluate(() => window.__drawn), t = Date.now(); await sleep(ms); return ((await page.evaluate(() => window.__drawn)) - k) / ((Date.now() - t) / 1000); };
  const rate = await drawn(8000), told = await page.evaluate(() => window.__told);
  await sleep(Math.max(0, began + RUNS - Date.now()) + 2000);
  await page.mouse.move(SPOT.x, SPOT.y);
  for (let roll = 1; roll <= Math.max(...LOOKS); roll += 1) {
    await page.mouse.wheel(0, -120);
    await sleep(450);
    if (!LOOKS.includes(roll)) continue;
    await sleep(6000);
    await page.screenshot({ path: path.join(SHOTS, `${name}-${roll}.png`) });
    console.log(`  ${name} roll ${roll}: ${await page.evaluate(() => ['title', 'galaxy', 'where'].map((k) => document.querySelector(`[data-cyclical-${k}]`)?.textContent).filter(Boolean).join(' | '))}`);
  }
  const late = await drawn(3000);
  await context.close();
  return { rate, told, late, errors };
}
/** How many of the page's dots of two pictures differ, the part of it where the universe is alone. */
async function apart(a, b) {
  const box = { left: 620, top: 40, width: 1560, height: 1040 }, [p, q] = await Promise.all([a, b].map((f) => sharp(path.join(SHOTS, `${f}.png`)).extract(box).resize(box.width / CELL, box.height / CELL, { kernel: 'nearest' }).removeAlpha().raw().toBuffer()));
  let n = 0; for (let i = 0; i < p.length; i += 3) if (Math.abs(p[i] - q[i]) + Math.abs(p[i + 1] - q[i + 1]) + Math.abs(p[i + 2] - q[i + 2]) > 30) n += 1;
  return n;
}
(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), all = {};
  for (const [name, asked] of [['off-1', false], ['on', true], ['off-2', false]]) {
    const r = (all[name] = await ride(browser, asked, name));
    say(r.errors.length === 0, `${name}: nothing thrown ${r.errors.slice(0, 2).join(' / ')}`);
    say(r.told === asked, `${name}: the thread that draws is ${r.told ? '' : 'not '}told`);
    say(r.late > 1, `${name}: goes on drawing at the end, ${r.late.toFixed(1)} a second`);
  }
  for (const roll of LOOKS) { const [twice, other] = [await apart(`off-1-${roll}`, `off-2-${roll}`), await apart(`off-1-${roll}`, `on-${roll}`)]; console.log(`  roll ${roll}: with the address ${other} dots are other, without it twice ${twice}`); all[roll] = other > 150 && other > 2 * twice; }
  say(LOOKS.some((roll) => all[roll]), 'with the address the same galaxy at the same moment is another picture');
  console.log(`  pictures a second on the map: without ${all['off-1'].rate.toFixed(1)}, ${all['off-2'].rate.toFixed(1)}; with ${all.on.rate.toFixed(1)}`);
  await browser.close();
  console.log(bad === 0 ? 'drive-omega-galaxies-live: PASS' : `drive-omega-galaxies-live: ${bad} BAD`);
  process.exit(bad === 0 ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
