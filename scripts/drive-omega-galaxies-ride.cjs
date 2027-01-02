#!/usr/bin/env node
/**
 * GALAXIES THAT LIVE, what they cost in a real browser: one spiral at one moment of its life, seen whole, with `?galaxies=1` and without, by turns. Nothing live.
 *
 *   node Temp/run-mock-drive.cjs scripts/drive-omega-galaxies-ride.cjs --built [--at 900:3.15,900:4.3] --web <x,y;x,y: one for each moment> [--rolls 11] [--seconds 10] [--rounds 2] [--window 1920x1080] [--detail auto] [--gpu] [--shots <folder>]
 *
 * The map is put over that galaxy by the page's own word for a saved scene (--web x,y: where it stands at that moment, `Temp/galaxies-alive/where.cjs`), so both sides have the very same one; then one goes in as a visitor does, by a click
 * and the wheel (opened as a scene itself, one stands too flat to the disc to see it whole), and it stands for a while, so that its gas is there.
 *   at rest    beats of the screen with no new picture, of a hundred; and how long the thread that draws works at a picture
 *   rolling    the same while the wheel goes on and back, twelve rolls
 * (Counted where a picture is put on the canvas, in its own thread, against the screen's even beats: `scripts/drive-omega-in-hand.cjs`, whose counting this is. One page open at a time.)
 * RED: the page threw, or pictures stop. The speed is told, not judged.
 */
const fs = require('node:fs'), path = require('node:path');
const { chromium } = require('playwright-core'), { findChrome } = require('./browser.cjs');
const sleep = (ms) => new Promise((done) => setTimeout(done, ms)), opt = (name, or) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : or);
const BASE = opt('--base', null);
if (BASE === null) { console.error('drive-omega-galaxies-ride: run it as `node Temp/run-mock-drive.cjs scripts/drive-omega-galaxies-ride.cjs --built`'); process.exit(2); }
const MOMENTS = opt('--at', '900:3.15').split(',').map((one) => one.split(':').map(Number)), [WIDE, TALL] = opt('--window', '1920x1080').split('x').map(Number), [SECONDS, ROUNDS, ROLLS] = [Number(opt('--seconds', 10)), Number(opt('--rounds', 2)), Number(opt('--rolls', 11))];
const [DETAIL, SHOTS] = [opt('--detail', 'auto'), opt('--shots', null)], WEBS = opt('--web', '').split(';').map((one) => one.split(',').map(Number));
// (The same zero as `cyclical/cycle.ts` CYCLE_EPOCH.)
let [CYCLE, MINUTE] = MOMENTS[0];
const momentNow = () => Date.UTC(2026, 11, 5) + (CYCLE + MINUTE / 10) * 600_000;
setTimeout(() => { console.error('drive-omega-galaxies-ride: stopped at its 9-minute limit'); process.exit(3); }, 9 * 60_000).unref();
const at = (v, u) => [...v].sort((a, b) => a - b)[Math.min(v.length - 1, Math.floor(u * v.length))] ?? NaN;
/** In each thread, before the site's own scripts: when a picture was put on the sky's canvas, and how long the thread worked at it. */
function putter(by) {
  if (typeof document !== 'undefined' || self.__puts) return;
  const real = Date.now.bind(Date);
  Date.now = () => real() + by;
  self.__puts = new BroadcastChannel('ride-puts');
  let mine = null;
  Object.defineProperty(self, 'onmessage', { configurable: true, get: () => mine, set(fn) {
    if (mine === null) self.addEventListener('message', (event) => {
      const t0 = performance.now();
      mine.call(self, event);
      if (event.data?.type === 'step') self.__puts.postMessage({ took: performance.now() - t0, at: performance.timeOrigin + t0 });
    });
    mine = fn;
  } });
  const kind = self.OffscreenCanvasRenderingContext2D, put = kind.prototype.putImageData;
  kind.prototype.putImageData = function (...rest) { const out = put.apply(this, rest); self.__puts.postMessage({ put: performance.timeOrigin + performance.now(), w: this.canvas.width }); return out; };
}
function watcher({ by, detail }) {
  const real = Date.now.bind(Date);
  Date.now = () => real() + by;
  const seen = (window.__ride = { beats: [], puts: [], took: [], levels: [], sky: null });
  const beat = (time) => { seen.beats.push(performance.timeOrigin + time); requestAnimationFrame(beat); };
  new BroadcastChannel('ride-puts').onmessage = ({ data }) => { if (data.took !== undefined) { seen.took.push([data.at, data.took]); return; } const c = document.querySelector('.backdrop-canvas'); if (c && data.w * 2 > c.width) seen.puts.push(data.put); };
  requestAnimationFrame(beat);
  const Real = window.Worker;
  window.Worker = class extends Real {
    constructor(...given) { super(...given); this.addEventListener('message', ({ data }) => { if (data?.type !== 'drawn') return; seen.sky = this; const level = data.meters?.find((one) => one.id === 'detail')?.value, cell = Number(document.querySelector('.backdrop-canvas')?.dataset.cell); if (level !== undefined && (seen.levels.at(-1)?.[0] !== level || seen.levels.at(-1)?.[1] !== cell)) seen.levels.push([level, cell]); }); }
  };
  localStorage.setItem('debaser.site.screen-beat', '16.67');
  localStorage.setItem('debaser.site.backdrop.v3', 'cyclical');
  localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify({ _d: 4, minutes: 10, detail, cell: 4 }));
  addEventListener('DOMContentLoaded', () => document.head.append(Object.assign(document.createElement('style'), { textContent: '.bars-foot, .dock, nextjs-portal { visibility: hidden !important }' })));
}
function grid(beats) {
  const from = beats[0], to = beats[beats.length - 1], long = at(beats.slice(1).map((b, k) => b - beats[k]).filter((v) => v > 5), 0.5), period = (to - from) / Math.round((to - from) / long);
  const phase = at(beats.map((b) => (((b - from) % period) + period * 1.5) % period), 0.5) - period * 0.5, out = [];
  for (let k = 2; from + phase + k * period < to; k += 1) out.push(from + phase + k * period - 1);
  return { beats: out, period };
}
function empties(beats, puts, period) {
  const has = new Array(Math.max(0, beats.length - 1)).fill(false);
  for (const put of puts) { const [a, b] = [-2, 2].map((by) => Math.floor((put + by - beats[0]) / period)), home = Math.floor((put - beats[0]) / period), k = [a, b].find((one) => one >= 0 && one < has.length && !has[one]) ?? home; if (k >= 0 && k < has.length) has[k] = true; }
  return { many: has.length, empty: has.filter((one) => !one).length };
}
async function main() {
  const browser = await chromium.launch({ executablePath: findChrome(), args: process.argv.includes('--gpu') ? ['--hide-scrollbars'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars'] }), wrong = [];
  let all = { without: [], with: [] };
  const ride = async (way, round) => {
    const by = momentNow() - Date.now() - 32_000, context = await browser.newContext({ viewport: { width: WIDE, height: TALL }, deviceScaleFactor: 1 });
    await context.addInitScript(watcher, { by, detail: DETAIL });
    await context.route(/\/_next\/.*\.js(\?|$)/, async (route) => { const answer = await route.fetch(); await route.fulfill({ response: answer, body: `;(${putter})(${by});\n${await answer.text()}` }); });
    await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
    const page = await context.newPage(), errors = [];
    page.on('pageerror', (error) => errors.push(String(error)));
    await page.goto(`${BASE}/forum${way === 'with' ? '?galaxies=1' : ''}`, { waitUntil: 'load', timeout: 120_000 });
    await page.waitForSelector('.backdrop-canvas', { timeout: 60_000 });
    await page.waitForFunction(() => document.documentElement.getAttribute('data-gate') !== 'up', null, { timeout: 30_000 }).catch(() => {});
    await page.evaluate(() => document.documentElement.setAttribute('data-site-hidden', 'on'));
    await page.waitForFunction(() => window.__ride.sky !== null && window.__ride.puts.length > 30, null, { timeout: 60_000 });
    await sleep(5000);
    const act = (name) => page.evaluate((n) => window.__ride.sky.postMessage({ type: 'action', name: n }), name);
    const [x, y] = WEBS[MOMENTS.findIndex(([c, m]) => c === CYCLE && m === MINUTE)];
    await act(`scene-load|${JSON.stringify({ galaxy: null, bodies: [], sky: { web: { x, y, z: 48 }, galaxy: null } })}`);
    const here = () => page.evaluate(() => ['title', 'galaxy', 'where'].map((k) => document.querySelector(`[data-cyclical-${k}]`)?.textContent).filter(Boolean).join(' | '));
    await page.mouse.move(WIDE / 2, TALL / 2);
    await sleep(2500);
    await page.mouse.click(WIDE / 2, TALL / 2);
    await sleep(3000);
    for (let k = 0; k < 20 && !/· GALAXY/.test(await here()); k += 1) { await page.mouse.wheel(0, -120); await sleep(450); }
    if (!/· GALAXY/.test(await here())) wrong.push(`${way} at ${MINUTE}: never in a galaxy`);
    await sleep(1500);
    // (--look: a picture at every roll and nothing timed, to choose --rolls by.)
    if (process.argv.includes('--look')) {
      fs.mkdirSync(SHOTS ?? '.', { recursive: true });
      for (let k = 0; k <= ROLLS; k += 1) { await sleep(1300); await page.screenshot({ path: path.join(SHOTS ?? '.', `look-${MINUTE}-${way}-${String(k).padStart(2, '0')}.png`) }); await act(process.argv.includes('--out') ? 'wheel-out' : 'wheel-in'); }
      await context.close();
      return;
    }
    for (let k = 0; k < ROLLS; k += 1) { await act(process.argv.includes('--out') ? 'wheel-out' : 'wheel-in'); await sleep(350); }
    // (Its gas runs, and comes over what stood there.)
    await sleep(14_000);
    const clear = () => page.evaluate(() => { const s = window.__ride; for (const key of ['beats', 'puts', 'took']) s[key].length = 0; }), take = () => page.evaluate(() => { const s = window.__ride; return { beats: s.beats.slice(), puts: s.puts.slice(), took: s.took.map(([, t]) => t), levels: s.levels.slice(-1) }; });
    const told = (r) => { const even = grid(r.beats), got = empties(even.beats, r.puts, even.period); return { ...got, took: r.took, beat: even.period }; };
    await clear(); await sleep(SECONDS * 1000);
    const rest = told(await take());
    await clear();
    for (const name of ['wheel-out', 'wheel-in']) for (let k = 0; k < 6; k += 1) { await act(name); await sleep(350); }
    const last = await take(), rolling = told(last), words = await page.evaluate(() => ['title', 'galaxy', 'where'].map((k) => document.querySelector(`[data-cyclical-${k}]`)?.textContent).filter(Boolean).join(' | ').slice(0, 170));
    if (SHOTS !== null && round === 1) { fs.mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: path.join(SHOTS, `ride-${MINUTE}-${way}.png`) }); }
    await context.close();
    const say = (r) => `${r.empty} of ${r.many} beats with nothing new (${((100 * r.empty) / Math.max(1, r.many)).toFixed(1)} in 100), the thread at a picture ${at(r.took, 0.5).toFixed(1)} ms, one in twenty ${at(r.took, 0.95).toFixed(1)}, longest ${at(r.took, 1).toFixed(1)}`;
    console.log(`GALAXIES ${CYCLE}:${MINUTE} ${way.padEnd(7)} round ${round}: at rest ${say(rest)}; rolling ${say(rolling)}; drawn at ${last.levels.map(([l, c]) => `DETAIL ${l}, dots of ${c} px`).join('')}; ${words}`);
    if (rest.took.length < 20) wrong.push(`${way}: only ${rest.took.length} pictures at rest`);
    if (errors.length) wrong.push(`${way}: the page threw: ${[...new Set(errors)].slice(0, 2).join(' | ')}`);
    all[way].push({ rest, rolling });
  };
  for (const moment of MOMENTS) {
  [CYCLE, MINUTE] = moment;
  all = { without: [], with: [] };
  for (let n = 1; n <= ROUNDS; n += 1) for (const way of (n % 2 ? ['without', 'with'] : ['with', 'without']).filter((one) => opt('--only', one) === one)) await ride(way, n);
  if (!process.argv.includes('--look')) for (const way of ['without', 'with']) for (const what of ['rest', 'rolling']) { const list = all[way].map((r) => r[what]), took = list.flatMap((r) => r.took), sum = (k) => list.reduce((t, r) => t + r[k], 0); console.log(`RIDE ${CYCLE}:${MINUTE}, ${WIDE} x ${TALL}, ${DETAIL}, ${way}, ${what === 'rest' ? 'at rest' : 'rolling'}: ${((100 * sum('empty')) / Math.max(1, sum('many'))).toFixed(1)} beats in 100 with nothing new; the thread at a picture ${at(took, 0.5).toFixed(1)} ms in the middle, one in twenty over ${at(took, 0.95).toFixed(1)}, longest ${at(took, 1).toFixed(1)} (${took.length} pictures)`); }
  }
  await browser.close();
  console.log(wrong.length ? `RED:\n  ${wrong.join('\n  ')}` : 'GREEN');
  process.exit(wrong.length ? 1 : 0);
}
main().catch((error) => { console.error(error); process.exit(1); });
