#!/usr/bin/env node
/**
 * GALAXIES THAT LIVE in the real page (`?galaxies=1`), by CYCLE 10, DETAIL HIGH, DOT SIZE 4, 2400 x 1290.
 *
 *   node Temp/run-mock-drive.cjs scripts/drive-omega-galaxies-live.cjs [--share 0.31] [--shots Temp/browse/galaxies-live]
 *
 * 1. The address reaches the thread that draws: the same moment of the same map, with it and without it, is another picture; and without it twice is not.
 * 2. Nothing throws, and it goes on drawing: on the map, rolled in, and rolled out again.
 * 3. What it costs: pictures a second, without and with, two rides of each, turn about (a computer of GitHub's has no graphics card: the two against each other, not a verdict on speed).
 * Nothing reaches the live database.
 */
const fs = require('node:fs'), path = require('node:path');
const ROOT = path.join(__dirname, '..'), opt = (n, or) => { const i = process.argv.indexOf(n); return i < 0 ? or : process.argv[i + 1]; };
const BASE = opt('--base', null), SHARE = Number(opt('--share', 0.31)), ROLLS = Number(opt('--rolls', 13)), SHOTS = path.resolve(ROOT, opt('--shots', 'Temp/browse/galaxies-live'));
if (BASE === null) { console.error('drive-omega-galaxies-live: run it as `node Temp/run-mock-drive.cjs scripts/drive-omega-galaxies-live.cjs`'); process.exit(2); }
setTimeout(() => { console.error('drive-omega-galaxies-live: stopped at its 12-minute limit'); process.exit(3); }, 12 * 60_000).unref();
const { chromium } = require('playwright-core'), { findChrome } = require('./browser.cjs'), sharp = require('sharp');
fs.mkdirSync(SHOTS, { recursive: true });
const [WIDE, TALL, MINUTES] = [2400, 1290, 10], sleep = (ms) => new Promise((done) => setTimeout(done, ms));
/** `cyclical/cycle.ts` CYCLE_EPOCH, read out of the file: the one number, in one place. */
const EPOCH = (() => { const said = /export const CYCLE_EPOCH = ([^;]+);/.exec(fs.readFileSync(path.join(ROOT, 'app/lib/backdrops/cyclical/cycle.ts'), 'utf8')); return Number(new Function(`return ${said[1]}`)()); })();
const SET = { detail: 'high', minutes: MINUTES, cell: 4 };
/** The page's clock moved, and stopped at `until`: every picture is of that one moment, so that what differs is the address's doing. */
const shift = ([by, until]) => { const real = Date.now.bind(Date); Date.now = () => Math.min(until, real() + by); };
const RUNS = 70_000;
let bad = 0;
const say = (right, text) => { if (!right) bad += 1; console.log(`  ${right ? 'ok  ' : 'BAD '} ${text}`); };
async function open(browser, asked) {
  const until = EPOCH + (900 + SHARE) * MINUTES * 60_000, began = Date.now(), by = [until - RUNS - began, until];
  const context = await browser.newContext({ viewport: { width: WIDE, height: TALL } });
  await context.addInitScript((set) => { localStorage.setItem('debaser.site.backdrop.v3', 'cyclical'); localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify(set)); }, SET);
  await context.addInitScript(shift, by);
  await context.addInitScript(() => { window.__drawn = 0; const Real = window.Worker; window.Worker = class extends Real { constructor(...a) { super(...a); this.addEventListener('message', (e) => { if (e.data?.type === 'drawn') window.__drawn += 1; }); } }; });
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
  /** Till the page's clock has stopped, and what was still moving has come to rest. */
  const stopped = () => sleep(Math.max(0, began + RUNS - Date.now()) + 4000);
  return { page, errors, drawn, stopped, shot: (name) => page.screenshot({ path: path.join(SHOTS, `${name}.png`) }), close: () => context.close() };
}
/** How many of the dots (4 by 4) of two pictures differ. */
async function apart(a, b) {
  const [p, q] = await Promise.all([a, b].map((f) => sharp(path.join(SHOTS, `${f}.png`)).resize(WIDE / 4, Math.floor(TALL / 4), { kernel: 'nearest' }).removeAlpha().raw().toBuffer()));
  let n = 0; for (let i = 0; i < p.length; i += 3) if (Math.abs(p[i] - q[i]) + Math.abs(p[i + 1] - q[i + 1]) + Math.abs(p[i + 2] - q[i + 2]) > 30) n += 1;
  return n;
}
(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const rates = { false: [], true: [] };
  for (const [ride, asked] of [[1, false], [1, true], [2, true], [2, false]]) {
    const me = await open(browser, asked), name = `${asked ? 'on' : 'off'}-${ride}`;
    await me.page.mouse.move(WIDE / 2, TALL / 2);
    for (let k = 0; k < ROLLS; k += 1) { await me.page.mouse.wheel(0, -120); await sleep(140); }
    await sleep(2500);
    rates[asked].push(await me.drawn(6000));
    await me.stopped();
    await me.shot(`map-${name}`);
    for (let k = 0; k < 10; k += 1) { await me.page.mouse.wheel(0, -120); await sleep(160); }
    await sleep(2500); const inside = await me.drawn(3000); await me.shot(`in-${name}`);
    for (let k = 0; k < 16; k += 1) { await me.page.mouse.wheel(0, 120); await sleep(160); }
    await sleep(2000); const out = await me.drawn(3000);
    say(me.errors.length === 0, `${name}: nothing thrown ${me.errors.slice(0, 2).join(' / ')}`);
    say(inside > 1 && out > 1, `${name}: goes on drawing, ${inside.toFixed(1)} a second rolled in, ${out.toFixed(1)} rolled out`);
    await me.close();
  }
  const [twice, other] = [await apart('map-off-1', 'map-off-2'), await apart('map-off-1', 'map-on-1')];
  say(other > 400 && other > twice * 1.5, `with the address ${other} dots are other, without it twice ${twice} (the clock stands at one moment)`);
  console.log(`  pictures a second on the map: without ${rates.false.map((v) => v.toFixed(1)).join(', ')}; with ${rates.true.map((v) => v.toFixed(1)).join(', ')}`);
  await browser.close();
  console.log(bad === 0 ? 'drive-omega-galaxies-live: PASS' : `drive-omega-galaxies-live: ${bad} BAD`);
  process.exit(bad === 0 ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
