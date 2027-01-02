#!/usr/bin/env node
/* eslint-disable */
/**
 * BEATS MISSED INSIDE A GALAXY, in a real browser: the page with the suns beside the page without, by turns. Nothing live; a page built by pack.sh.
 *   node beats.cjs --base http://localhost:3393 [--at 3950:21] [--window 2400x1292] [--rounds 2] [--settle 20] [--rest 20] [--turn 15] [--detail auto] [--remembered] [--soft: no graphics card]
 * CYCLE 10. `--at`: which universe and which minute of its sixty (21: young galaxies, 28: middle-aged, 43: old). The same galaxy and the same sun each time, 500 light-years off. A beat of the screen has something new if a picture was put on the canvas since the last one.
 */
'use strict';
const { chromium } = require('playwright-core'), { findChrome } = require('./browser.cjs'), nap = (ms) => new Promise((r) => setTimeout(r, ms)), opt = (n, or) => (process.argv.includes(n) ? process.argv[process.argv.indexOf(n) + 1] : or), has = (n) => process.argv.includes(n);
const BASE = opt('--base'), [CYCLE, MINUTE] = opt('--at', '3950:21').split(':').map(Number), [WIDE, TALL] = opt('--window', '2400x1292').split('x').map(Number), ROUNDS = Number(opt('--rounds', 2)), [SETTLE, REST, TURN] = [['--settle', 20], ['--rest', 20], ['--turn', 15]].map(([n, v]) => Number(opt(n, v)) * 1000), detail = opt('--detail', 'auto');
const MOMENT = Date.UTC(2026, 11, 5) + (CYCLE + MINUTE / 60) * 600_000; setTimeout(() => { console.log('(stopped at 13 minutes)'); process.exit(3); }, 13 * 60_000).unref();
async function ride(browser, name, address) {
  const context = await browser.newContext({ viewport: { width: WIDE, height: TALL }, deviceScaleFactor: 1 }), wrong = []; await context.route(/supabase\.co|debaser\.site/, (r) => r.abort());
  const shift = (by) => { const real = Date.now.bind(Date); Date.now = () => real() + by; }, by = MOMENT - Date.now();
  await context.addInitScript(shift, by);
  await context.addInitScript(({ detail, kept, size }) => {
    localStorage.setItem('debaser.site.screen-beat', '16.67'); localStorage.setItem('debaser.site.backdrop.v3', 'cyclical'); localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify({ _d: 4, minutes: 10, detail, cell: 4, colours: 'true' })); if (kept) localStorage.setItem('debaser.site.omega.dots.v1', JSON.stringify([{ size, at: Date.now() - 1000 }]));
    const s = (window.__seen = { beats: [], puts: [], wide: 0 }), beat = (t) => { s.beats.push(performance.timeOrigin + t); requestAnimationFrame(beat); }; requestAnimationFrame(beat); new BroadcastChannel('suns-puts').onmessage = ({ data }) => { s.puts.push(data.at); s.wide = data.w; };
    const Real = window.Worker; window.Worker = class extends Real { constructor(...a) { super(...a); if (window.__clockSet) return; const kept2 = []; this.postMessage = (...all) => (window.__clockSet ? Real.prototype.postMessage.apply(this, all) : void kept2.push(all)); const go = setInterval(() => { if (!window.__clockSet) return; clearInterval(go); for (const all of kept2.splice(0)) Real.prototype.postMessage.apply(this, all); }, 5); } };
  }, { detail, kept: has('--remembered'), size: `${Math.round(WIDE / 160)}x${Math.round(TALL / 160)}` });
  const page = await context.newPage(); page.on('worker', (w) => w.evaluate(shift, by).catch(() => {}).then(() => page.evaluate(() => void (window.__clockSet = true)).catch(() => {}))); page.on('pageerror', (e) => wrong.push(String(e).slice(0, 200)));
  await page.goto(BASE + address, { waitUntil: 'load', timeout: 90_000 }); await page.waitForSelector('.backdrop-canvas', { timeout: 60_000 });
  let own = null; for (let n = 0; n < 200 && own === null; n += 1) { for (const w of page.workers()) if (await w.evaluate(() => globalThis.__gas !== undefined).catch(() => false)) own = w; if (own === null) await nap(300); } if (own === null) throw new Error('the sky never showed itself');
  const now = () => own.evaluate(() => { const s = globalThis.__gas.state, v = s.galaxy?.visit; return { rung: s.rung, kind: s.galaxy?.portrait?.field?.kind ?? null, lit: s.galaxy?.systems?.length ?? 0, age: s.galaxy?.age ?? null, arrive: v?.arrive ?? 0, ...globalThis.__suns() }; });
  await page.evaluate(() => document.documentElement.setAttribute('data-site-hidden', 'on')); await page.mouse.move(WIDE / 2, TALL * 0.42); await nap(2000);
  let s = null, dot = -1; for (const d of await own.evaluate(() => globalThis.__spirals(globalThis.__gas.state, 60))) { await own.evaluate((q) => globalThis.__gas.dive(q), d); for (let n = 0; n < 60 && (s = await now()).rung !== 'galaxy'; n += 1) await nap(250); await nap(700); s = await now(); if (s.rung === 'galaxy' && s.kind === 'spiral' && s.lit > 50 && s.age > 0.05) { dot = d; break; } } if (dot < 0) throw new Error('no lit spiral at this minute');
  await own.evaluate(() => globalThis.__gas.go(Math.min(40, globalThis.__gas.state.galaxy.systems.length - 1), -1)); for (let n = 0; n < 120 && (await now()).arrive < 1; n += 1) await nap(250);
  for (let n = 0; n < 70 && ((await now()).ly ?? 0) < 500; n += 1) { await page.mouse.wheel(0, 100); await nap(140); } await nap(SETTLE);
  const count = async (ms, what) => { await page.evaluate(() => { const q = window.__seen; q.beats.length = q.puts.length = 0; }); await what(ms); const q = await page.evaluate(() => ({ ...window.__seen })), gaps = q.beats.slice(1).map((t, i) => t - q.beats[i]).sort((a, b) => a - b), long = gaps[gaps.length >> 1], [from, to] = [q.beats[0], q.beats[q.beats.length - 1]], n = Math.round((to - from) / long); let empty = 0, k = 0; for (let i = 0; i < n; i += 1) { const end = from + (i + 1) * long; let any = false; while (k < q.puts.length && q.puts[k] <= end) { if (q.puts[k] > end - long) any = true; k += 1; } if (!any) empty += 1; } return { missed: (100 * empty) / n, beats: n, long, wide: q.wide }; };
  const rest = await count(REST, nap), mid = await now(), turn = await count(TURN, async (ms) => { const end = Date.now() + ms, [x, y] = [WIDE / 2, TALL / 2]; await page.mouse.move(x, y); await page.mouse.down(); for (let n = 0; Date.now() < end; n += 1) { await page.mouse.move(x + 300 * Math.sin(n / 45), y + 30 * Math.sin(n / 70)); await nap(14); } await page.mouse.up(); });
  const meters = await own.evaluate(() => JSON.stringify(globalThis.__near?.() ?? null)).catch(() => null);
  console.log(`BEATS ${CYCLE}:${MINUTE} ${detail} ${name}: missed in 100 at rest ${rest.missed.toFixed(1)} (${rest.beats} beats of ${rest.long.toFixed(1)} ms), turning ${turn.missed.toFixed(1)}; ${rest.wide} dots across; galaxy ${dot}, age ${s.age.toFixed(2)}, ${mid.many} suns; steps ${meters}; minute ${((((Date.now() + by - Date.UTC(2026, 11, 5)) / 600_000) % 1) * 60).toFixed(1)}${wrong.length ? `; WRONG ${wrong.join(' | ')}` : ''}`);
  await context.close(); return { name, rest: rest.missed, turn: turn.missed };
}
(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), args: has('--soft') ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox', '--hide-scrollbars'] : ['--hide-scrollbars'] }), all = [];
  for (let r = 0; r < ROUNDS; r += 1) for (const [name, address] of r % 2 ? [['plain', '/forum?suns=0'], ['suns', '/forum?suns=1']] : [['suns', '/forum?suns=1'], ['plain', '/forum?suns=0']]) all.push(await ride(browser, name, address));
  await browser.close(); process.exit(0);
})().catch((e) => { console.log(`NOT MEASURED: ${String(e).slice(0, 400)}`); process.exit(2); });
