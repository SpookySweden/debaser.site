#!/usr/bin/env node
/**
 * PAST THE SHAPE on the real page (`?whole=1`; `app/lib/backdrops/cyclical/through-journey.ts`), by the wheel: from the map out to the whole, on, back in time to a point, the black, out by the black hole into line 1, and home. Nothing live.
 * Three visits side by side: `road`, the whole way out, a picture at every second roll; `back`, half of it, in again to the whole, out into the black, and up again by the same way; `late`, begun near the universe's end (`&ending=1`, CYCLE 20).
 * By the corner's words: it says that a roll more goes on; past it that farther is earlier; the hour only falls, and rises on the way in; no error. The pictures are for eyes: each has under `road.txt` its name, universe, hour, line, and what the corner says.
 * Its files come from a shelf: OMEGA_WHOLE_DIR (`node Temp/WHOLE-UNIVERSE/page.cjs scripts/drive-omega-farther-out.cjs --shots <dir>` makes one and runs this).
 * --card: with a real graphics card. --size 1600x900. --only road,back,late. --late 15: the minute of 20 at which `late` leaves. --every 2: a picture at every so many rolls.
 * --time: what each picture costs the sky's thread, for each part of the way (never on SERVER).
 */
'use strict';
const os = require('node:os');
const fs = require('node:fs'), path = require('node:path');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');
const opt = (name, or) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : or);
const [BASE, OUT, SIZE, ONLY] = [opt('--base', null), opt('--shots', 'Temp/shots'), opt('--size', '1600x900').split('x').map(Number), opt('--only', 'road,back,late').split(',')];
const [LATE, EVERY, TIME] = [Number(opt('--late', 15)), Number(opt('--every', 2)), process.argv.includes('--time')];
if (TIME && os.hostname().toUpperCase() === 'SERVER') throw new Error('speed is never measured on SERVER');
if (BASE === null) throw new Error('run it through Temp/run-mock-drive.cjs');
setTimeout(() => { console.log('RED: too slow'); process.exit(3); }, 14 * 60_000).unref();
fs.mkdirSync(OUT, { recursive: true });

/** In the sky's thread, before the site's own scripts: how long each picture took, and when it was done. */
function timer() {
  if (typeof document !== 'undefined' || self.__ride) return;
  self.__ride = new BroadcastChannel('farther-ride');
  let mine = null;
  Object.defineProperty(self, 'onmessage', { configurable: true, get: () => mine, set(fn) { if (mine === null) self.addEventListener('message', (event) => { const t0 = performance.now(); mine.call(self, event); if (event.data?.type === 'step') self.__ride.postMessage({ ms: performance.now() - t0, at: performance.timeOrigin + performance.now() }); }); mine = fn; } });
}
const share = (list, u) => [...list].sort((a, b) => a - b)[Math.min(list.length - 1, Math.floor(list.length * u))];
/** What the pictures between two moments cost, in one line. */
function costOf(name, all, from, to) {
  const some = all.filter((one) => one.at >= from && one.at < to), gaps = some.slice(1).map((one, k) => one.at - some[k].at);
  if (some.length < 5) return `${name}: ${some.length} pictures`;
  const ms = some.map((one) => one.ms);
  return `${name}: ${some.length} pictures; each ${share(ms, 0.5).toFixed(1)} ms in the middle, ${share(ms, 0.95).toFixed(1)} one in twenty, ${Math.max(...ms).toFixed(0)} the longest; from one to the next ${share(gaps, 0.5).toFixed(1)}, ${share(gaps, 0.95).toFixed(1)}, ${Math.max(...gaps).toFixed(0)}`;
}

async function visit(browser, name, search, minutes) {
  const context = await browser.newContext({ viewport: { width: SIZE[0], height: SIZE[1] }, deviceScaleFactor: 1 });
  await context.addInitScript((each) => {
    localStorage.setItem('debaser.site.backdrop.v3', 'cyclical');
    localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify({ _d: 4, minutes: each, detail: 'high', cell: 4, colours: 'true' }));
  }, minutes);
  if (TIME) {
    await context.addInitScript(() => { window.__done = []; new BroadcastChannel('farther-ride').onmessage = ({ data }) => window.__done.push(data); });
    await context.route(/\/_next\/.*\.js(\?|$)/, async (route) => { const answer = await route.fetch(); await route.fulfill({ response: answer, body: `(${timer})();\n${await answer.text()}` }); });
  }
  await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
  const wrong = [], told = [], page = await context.newPage();
  page.on('pageerror', (error) => wrong.push(`an error on the page: ${error}`));
  await page.goto(`${BASE}/forum${search}`, { waitUntil: 'load', timeout: 120_000 });
  await page.waitForSelector('[data-cyclical-clock]', { timeout: 60_000 });
  await page.waitForFunction(() => document.documentElement.getAttribute('data-gate') !== 'up', null, { timeout: 30_000 }).catch(() => {});
  await page.evaluate(() => document.documentElement.setAttribute('data-site-hidden', 'on'));
  await page.waitForTimeout(6000);
  await page.mouse.move(SIZE[0] * 0.6, SIZE[1] * 0.45);
  const now = () => page.evaluate(() => {
    const of = (one) => document.querySelector(one)?.textContent ?? '';
    const title = of('[data-cyclical-title]'), time = /TIME (\d+):(\d+)/.exec(of('[data-cyclical-clock]'));
    return { title, whole: of('[data-cyclical-whole]'), clock: of('[data-cyclical-clock]'), top: [...document.querySelectorAll('p.fixed')].map((p) => p.textContent).join(' / '), line: /LINE (-?\d+)/.exec(title)?.[1] ?? '0', hour: time === null ? null : Number(time[1]) + Number(time[2]) / 60, black: title.includes('NO SCALE') };
  });
  const run = {
    page, now, wrong, told,
    roll: async (way, times = 1, gap = 250) => { for (let k = 0; k < times; k += 1) { await page.mouse.wheel(0, way * 100); await page.waitForTimeout(gap); } },
    shot: async (what) => { const at = await now(); await page.screenshot({ path: path.join(OUT, `${name}-${what}.png`) }); told.push(`${name}-${what}: ${at.title} | ${at.clock} | ${at.whole} | ${at.top}`); return at; },
    /** Out to all of it, and at rest there. */
    whole: async (atMap = false) => {
      if (!atMap) await page.keyboard.press('w');
      await page.waitForTimeout(3000);
      await run.roll(1, 1);
      for (let k = 0; k < 120 && /GATHERING/.test((await now()).whole); k += 1) await page.waitForTimeout(500);
      for (let k = 0; k < 20 && !/ROLL OUT STILL/.test((await now()).whole); k += 1) { if (!/ENTIRE UNIVERSE/.test((await now()).whole)) await run.roll(1, 2); await page.waitForTimeout(1500); }
      const at = await now();
      if (!/WHAT IS FARTHER IS EARLIER/.test(at.whole)) wrong.push(`at the whole the corner does not say that there is a way on: "${at.whole}"`);
      await page.waitForTimeout(1500);
      return at;
    },
    end: async () => { await context.close(); return { name, wrong, told }; },
  };
  return run;
}
/** Out from the whole till it is black; the hour must only fall. `every`: a picture at every so many rolls. */
async function outToBlack(run, tag, every) {
  let was = (await run.now()).hour, rolls = 0;
  for (; rolls < 60; rolls += 1) {
    await run.roll(1, 1);
    const at = await run.now();
    if (at.black || at.line !== '0') break;
    if (at.hour !== null && was !== null && at.hour > was + 0.03) run.wrong.push(`${tag}: at roll ${rolls} it is ${at.hour.toFixed(2)}, and was ${was.toFixed(2)}`);
    if (rolls > 1 && !/WHAT IS FARTHER IS EARLIER\. W/.test(at.whole)) run.wrong.push(`${tag}: at roll ${rolls} the corner says "${at.whole}"`);
    was = at.hour ?? was;
    if (every > 0 && rolls % every === every - 1) { await run.page.waitForTimeout(900); await run.shot(`${tag}-${String(rolls + 1).padStart(2, '0')}`); }
  }
  await run.page.waitForTimeout(2500);
  const at = await run.shot(`${tag}-black`);
  if (!at.black || at.line !== '1') run.wrong.push(`${tag}: after ${rolls} rolls it is not the black of line 1: "${at.title}"`);
  return rolls;
}
const WAYS = {
  road: async (browser) => {
    const run = await visit(browser, 'road', '?truemap=674&whole=1', 60);
    await run.whole();
    await run.shot('00-whole');
    await outToBlack(run, '1-out', 2);
    await run.roll(1, 20);
    await run.page.waitForTimeout(1500);
    const ball = await run.shot('2-ball');
    if (!/OUT OF THE CENTRAL BLACK HOLE/.test(ball.top)) run.wrong.push(`out of the black the top line says "${ball.top}"`);
    await run.roll(1, 8);
    await run.page.waitForTimeout(4000);
    await run.shot('3-past');
    for (let k = 0; k < 40 && !/ENTIRE UNIVERSE/.test((await run.now()).whole); k += 1) { await run.roll(1, 2); await run.page.waitForTimeout(400); }
    await run.page.waitForTimeout(2000);
    await run.shot('4-whole-of-line-1');
    await run.page.keyboard.press('w');
    await run.page.waitForTimeout(5000);
    const home = await run.shot('5-home');
    if (home.whole !== '') run.wrong.push(`home by W it is not the map: "${home.whole}"`);
    if (home.line !== '0' || home.top.includes('THIS UNIVERSE FROM') || !(home.hour > 19 && home.hour < 34)) run.wrong.push(`home by W it is "${home.title}", ${home.clock}, "${home.top}"`);
    return run.end();
  },
  back: async (browser) => {
    const run = await visit(browser, 'back', '?truemap=674&whole=1', 60), began = (await run.whole()).hour;
    await run.shot('0-whole');
    await run.roll(1, 10);
    await run.page.waitForTimeout(1500);
    const far = await run.shot('1-half');
    if (!(far.hour < began - 5)) run.wrong.push(`ten rolls out it is ${far.hour}, from ${began}`);
    const inAgain = async (tag) => {
      let was = (await run.now()).hour ?? 0, rolls = 0;
      for (; rolls < 60 && !/ROLL OUT STILL/.test((await run.now()).whole); rolls += 1) { await run.roll(-1, 1); const at = await run.now(); if (at.hour !== null && at.hour < was - 0.5) run.wrong.push(`${tag}: on the way in it is ${at.hour.toFixed(2)}, and was ${was.toFixed(2)}`); was = at.hour ?? was; }
      await run.page.waitForTimeout(2500);
      // (The corner is a little behind the wheel: a roll too many goes in to the web, as it should.)
      for (let k = 0; k < 12 && !/ROLL OUT STILL/.test((await run.now()).whole); k += 1) { await run.roll(1, 1); await run.page.waitForTimeout(1500); }
      const at = await run.shot(`${tag}-whole-again`);
      if (!(at.hour >= began && at.hour < began + 14) || at.line !== '0') run.wrong.push(`${tag}: in again it is ${at.clock}, line ${at.line}; it was ${began}`);
    };
    await inAgain('2');
    await outToBlack(run, '3-out', 0);
    await run.roll(-1, 4);
    await run.page.waitForTimeout(1200);
    await run.shot('4-up');
    await inAgain('5');
    return run.end();
  },
  late: async (browser) => {
    const run = await visit(browser, 'late', '?truemap=674&whole=1&ending=1', 20);
    await run.whole();
    // (Till the web is going out: 45:00 of the hour.)
    for (let k = 0; k < 130 && !((await run.now()).hour >= LATE); k += 1) await run.page.waitForTimeout(2000);
    await run.shot('0-whole');
    await outToBlack(run, '1-out', EVERY);
    return run.end();
  },
  /** The stopwatch: the same way with the wheel going, no pictures taken. */
  ride: async (browser) => {
    const run = await visit(browser, 'ride', '?truemap=674&whole=1', 60), marks = [], mark = async () => { const at = await run.now(); marks.push({ t: Date.now(), part: at.black ? 'the black' : at.line === '1' ? (at.top.includes('OUT OF THE CENTRAL') ? 'past the ball' : 'line 1, after it') : at.hour > 5 ? 'the web' : at.hour > 0.05 ? 'the fog' : 'the dot' }); };
    await run.whole();
    const rest = Date.now();
    await run.page.waitForTimeout(4000);
    for (const way of [1, -1]) {
      marks.length = 0;
      for (let k = 0; k < (way > 0 ? 70 : 90); k += 1) { await mark(); await run.roll(way, 1, 110); if (way < 0 && /ROLL OUT STILL/.test((await run.now()).whole)) break; if (way > 0 && marks.at(-1).part === 'line 1, after it') break; }
      await mark();
      const all = await run.page.evaluate(() => window.__done);
      if (way > 0) run.told.push(costOf('at rest at the whole', all, rest, rest + 4000));
      const parts = {};
      for (let k = 1; k < marks.length; k += 1) { const one = marks[k - 1].part; (parts[one] ??= []).push(...all.filter((d) => d.at >= marks[k - 1].t && d.at < marks[k].t)); }
      for (const [name, list] of Object.entries(parts)) run.told.push(costOf(`${way > 0 ? 'out' : 'in again'}, ${name}`, list, 0, Infinity));
      // (In again from before the ball has closed: after it there is no way back but W.)
      if (way > 0) { await run.page.keyboard.press('w'); await run.page.waitForTimeout(3000); await run.whole(true); await run.roll(1, 20, 60); for (let k = 0; k < 60 && !(await run.now()).black && (await run.now()).line === '0'; k += 1) await run.roll(1, 1); await run.page.waitForTimeout(1500); }
    }
    return run.end();
  },
};
(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), args: process.argv.includes('--card') ? ['--ignore-gpu-blocklist', '--enable-gpu', '--no-sandbox', '--mute-audio', '--hide-scrollbars'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars'] });
  const go = (name) => WAYS[name](browser).catch((error) => ({ name, wrong: [`${name}: ${String(error).split('\n')[0]}`], told: [] }));
  // (Timed, one after the other.)
  const all = TIME ? [] : await Promise.all(ONLY.map(go));
  if (TIME) for (const name of ONLY) all.push(await go(name));
  await browser.close();
  fs.writeFileSync(path.join(OUT, `${ONLY.join('-')}.txt`), all.flatMap(({ told }) => told).join('\n'));
  for (const { name, wrong, told } of all) {
    console.log(told.join('\n'));
    console.log(wrong.length > 0 ? `RED ${name}\n  ${wrong.join('\n  ')}` : `ok  ${name}`);
  }
  process.exit(all.some(({ wrong }) => wrong.length > 0) ? 1 : 0);
})().catch((error) => { console.error(error); process.exit(1); });
