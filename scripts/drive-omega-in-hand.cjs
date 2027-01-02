#!/usr/bin/env node
/**
 * ONE PICTURE IN HAND (`app/lib/backdrops/in-hand.ts`) in a real browser, beside the page as it is, by turns. Nothing live.
 *
 *   node Temp/run-mock-drive.cjs scripts/drive-omega-in-hand.cjs --built [--at 3950:34] [--window 2400x1292] [--seconds 20] [--rounds 3] [--warm 16] [--ways off,beat,on] [--gpu]
 *
 * Counted for both ways alike: the moment each picture is put on the canvas, taken in the thread that puts it there (a few lines of ours before the site's own scripts), beside the screen's even grid of beats (found from `requestAnimationFrame`'s times;
 * the page itself misses some, and those count too: the screen doesn't wait for it). A beat has something new if a picture was put since the last one. (The page's own word of it comes a moment later, and with one in hand that falls right on a beat: counted by it, one beat was empty and the next had two.)
 *   late      beats with nothing new, the whole map at rest       skipped   of today's, those where the thread was free and a picture was simply not asked for (the page's own clock: a beat a hair short)
 *   over      what handing a finished picture to the one who shows costs: from the worker's word that it is made to the word that it is on the canvas, for pictures shown at once (the putting on the canvas is in it)
 *   beat      the third way, `?hand=beat`: as today, but a beat a hair short is still a beat
 *   starts    a hand that moves for a while and rests for a while: beats with nothing new, and jumps (the moment that is seen goes on by less than half a beat or more than one and a half from one beat to the next)
 *   answer    from a roll of the wheel to the first picture that knows of it
 * RED: the page threw; no thread that shows; pictures stop; with one in hand more than half as many late beats as without (only where there are at least 30 to halve); the middle answer later than without by over 4 ms.
 */
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const opt = (name, or) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : or);
const BASE = opt('--base', null);
if (BASE === null) {
  console.error('drive-omega-in-hand: run it as `node Temp/run-mock-drive.cjs scripts/drive-omega-in-hand.cjs --built`');
  process.exit(2);
}
const [CYCLE, MINUTE] = opt('--at', '3950:34').split(':').map(Number), [WIDE, TALL] = opt('--window', '2400x1292').split('x').map(Number), SECONDS = Number(opt('--seconds', 12)), ROUNDS = Number(opt('--rounds', 3)), WARM = Number(opt('--warm', 16));
const MOMENT = Date.UTC(2026, 11, 5) + (CYCLE + MINUTE / 60) * 600_000;
setTimeout(() => {
  console.error('drive-omega-in-hand: stopped at its 15-minute limit');
  process.exit(3);
}, 15 * 60_000).unref();
const at = (v, u) => [...v].sort((a, b) => a - b)[Math.min(v.length - 1, Math.floor(u * v.length))] ?? NaN;

/** In each thread, before the site's own scripts: when a picture was put on the sky's canvas. */
function putter(by) {
  if (typeof document !== 'undefined' || self.__puts) return;
  // (The same moment of the universe as the page's: with one in hand the three go by one clock.)
  const real = Date.now.bind(Date);
  Date.now = () => real() + by;
  self.__puts = new BroadcastChannel('in-hand-puts');
  // (By stages: the thread's own handler of messages, and in it the putting and the telling.)
  let putting = 0, telling = 0, mine = null;
  const say = self.postMessage.bind(self);
  self.postMessage = (...a) => { const t0 = performance.now(); say(...a); telling += performance.now() - t0; };
  Object.defineProperty(self, 'onmessage', { configurable: true, get: () => mine, set(fn) {
    if (mine === null) self.addEventListener('message', (event) => {
      const t0 = performance.now(); [putting, telling] = [0, 0];
      mine.call(self, event);
      if (event.data?.type === 'step') self.__puts.postMessage({ stage: { heard: performance.timeOrigin + t0, all: performance.now() - t0, putting, telling, steps: event.data.steps } });
    });
    mine = fn;
  } });
  const kind = self.OffscreenCanvasRenderingContext2D, put = kind.prototype.putImageData;
  kind.prototype.putImageData = function (...rest) {
    const t0 = performance.now();
    const out = put.apply(this, rest);
    putting += performance.now() - t0;
    self.__puts.postMessage({ at: performance.timeOrigin + performance.now(), w: this.canvas.width, h: this.canvas.height });
    return out;
  };
}
/** In the page, before its own scripts: every message to and from the sky's threads, and every beat. */
function watcher({ by, detail, remembered }) {
  const real = Date.now.bind(Date);
  Date.now = () => real() + by;
  const seen = (window.__hand = { beats: [], stages: [], made: [], puts: [], shown: [], steps: [], rolls: [], shower: false });
  // (All times of the wall's clock in every thread: each has a start of its own.)
  const wall = (ms) => performance.timeOrigin + ms, now = () => wall(performance.now());
  const beat = (time) => { seen.beats.push(wall(time)); requestAnimationFrame(beat); };
  new BroadcastChannel('in-hand-puts').onmessage = ({ data }) => { if (data.stage) { seen.stages.push(data.stage); return; } const c = document.querySelector('.backdrop-canvas'); if (c && data.w * 2 > c.width) seen.puts.push(data.at); };
  requestAnimationFrame(beat);
  const Real = window.Worker;
  window.Worker = class extends Real {
    constructor(...given) {
      super(...given);
      this.addEventListener('message', ({ data }) => {
        if (data?.type === 'drawn') seen.shown.push({ at: now(), due: data.due });
        const level = data?.type === 'drawn' ? data.meters?.find((one) => one.id === 'detail')?.value : undefined;
        if (level !== undefined) { const list = (window.__levels ??= []); const cell = Number(document.querySelector('.backdrop-canvas')?.dataset.cell); if (list.at(-1)?.[1] !== level || list.at(-1)?.[2] !== cell) list.push([Math.round(performance.now() / 100) / 10, level, cell]); }
        if (data?.type === 'made') { seen.shower = true; seen.made.push(now()); }
        if (data?.type === 'made' || data?.type === 'drawn') seen.free = now();
      });
    }
    postMessage(said, parcels) {
      if (said?.type === 'step') seen.steps.push({ at: now(), due: said.due, steps: said.steps });
      if (said?.type === 'action') seen.rolls.push({ at: now(), name: said.name });
      return super.postMessage(said, parcels);
    }
  };
  // (A screen of sixty, as if measured at the visit before.)
  localStorage.setItem('debaser.site.screen-beat', '16.67');
  localStorage.setItem('debaser.site.backdrop.v3', 'cyclical');
  // (--remembered: as on the next visit of a computer whose dots had to grow: they begin so, and the moment is the one asked for.)
  if (remembered) localStorage.setItem('debaser.site.omega.dots.v1', JSON.stringify([{ size: `${Math.round(innerWidth / 160)}x${Math.round(innerHeight / 160)}`, at: Date.now() - 1000 }]));
  localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify({ _d: 4, minutes: 10, detail, cell: 4, colours: 'true' }));
  localStorage.setItem('debaser.site.theme.v3', 'signal');
  addEventListener('DOMContentLoaded', () => document.head.append(Object.assign(document.createElement('style'), { textContent: '.bars-foot, .dock, nextjs-portal { visibility: hidden !important }' })));
}

/** The screen's beats from `from` to `to`, without the gaps a busy page leaves: their length from the many, their phase from the middle one. A hair before the beat is still the beat before: what is put there is not seen sooner. */
function grid(beats, from, to) {
  const long = at(beats.slice(1).map((b, k) => b - beats[k]).filter((v) => v > 5), 0.5), count = Math.round((beats[beats.length - 1] - beats[0]) / long), period = (beats[beats.length - 1] - beats[0]) / count;
  const phase = at(beats.map((b) => (((b - beats[0]) % period) + period * 1.5) % period), 0.5) - period * 0.5, out = [];
  for (let k = Math.ceil((from - beats[0]) / period) + 1; beats[0] + phase + k * period < to; k += 1) out.push(beats[0] + phase + k * period - 1);
  return { beats: out, period };
}
/** Which picture each beat of the grid has (`null`: nothing new). One put within 2 ms of a border belongs to the free one of the two beats it lies between, or pictures that come steadily right at a beat would be counted none and two by turns. */
function perBeat(beats, puts, period) {
  const has = new Array(Math.max(0, beats.length - 1)).fill(null);
  for (const put of puts) {
    const [a, b] = [-2, 2].map((by) => Math.floor((put.at + by - beats[0]) / period)), home = Math.floor((put.at - beats[0]) / period);
    const k = [a, b].find((one) => one >= 0 && one < has.length && has[one] === null) ?? home;
    if (k >= 0 && k < has.length) has[k] = put;
  }
  return has;
}
const at_ = (v, u) => (v.length ? [...v].sort((a, b) => a - b)[Math.min(v.length - 1, Math.floor(u * v.length))].toFixed(1) : '-');
async function main() {
  const args = process.argv.includes('--gpu') ? ['--hide-scrollbars'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars'];
  const browser = await chromium.launch({ executablePath: findChrome(), args }), wrong = [], all = { off: [], beat: [], on: [] };
  const open = async (way) => {
    const hand = way === 'on';
    // (--again: each round is the next visit by the same browser, which remembers.)
    const again = process.argv.includes('--again'), first = !again || globalThis.__kept === undefined;
    const context = first ? await browser.newContext({ viewport: { width: WIDE, height: TALL }, deviceScaleFactor: 1 }) : globalThis.__kept;
    if (again) globalThis.__kept = context;
    const by = MOMENT - Date.now();
    if (first) await context.addInitScript(watcher, { by, detail: opt('--detail', 'high'), remembered: process.argv.includes('--remembered') });
    if (first) await context.route(/\/_next\/.*\.js(\?|$)/, async (route) => { const answer = await route.fetch(); await route.fulfill({ response: answer, body: `;(${putter})(${by});\n${await answer.text()}` }); });
    if (first) await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
    const page = await context.newPage(), errors = [];
    page.on('pageerror', (error) => errors.push(String(error)));
    await page.goto(`${BASE}/forum${{ off: opt('--search', ''), beat: '?hand=beat', on: '?hand=1' }[way]}`, { waitUntil: 'load', timeout: 120_000 });
    await page.waitForSelector('.backdrop-canvas', { timeout: 60_000 });
    await page.waitForFunction(() => document.documentElement.getAttribute('data-gate') !== 'up', null, { timeout: 30_000 }).catch(() => {});
    await page.evaluate(() => document.documentElement.setAttribute('data-site-hidden', 'on'));
    // (--no-mouse: nobody's pointer on the map while it rests: with one there what lies near it is made ahead.)
    if (!process.argv.includes('--no-mouse')) await page.mouse.move(WIDE / 2, TALL / 2);
    await page.waitForFunction(() => window.__hand.shown.length > 30, null, { timeout: 60_000 });
    return { context, page, errors, hand };
  };
  const ride = async ({ page, hand }) => {
    const take = () => page.evaluate(() => { const s = window.__hand, out = { beats: s.beats.splice(0), shown: s.shown.splice(0), steps: s.steps.splice(0), made: s.made.splice(0), puts: s.puts.splice(0), stages: s.stages.splice(0), rolls: s.rolls.splice(0), shower: s.shower }; return out; });
    await sleep(1000);
    await take();
    await sleep(SECONDS * 1000);
    const r = await take();
    const heard = r.beats.length - 1, even = grid(r.beats, r.beats[0], r.beats[r.beats.length - 1]), long = even.period;
    r.beats = even.beats;
    const has = perBeat(r.beats, r.puts.map((put) => ({ at: put })), long), many = has.length, late = has.filter((one) => one === null).length;
    // (Nothing asked for at a beat though all that was asked for had been shown.)
    let skipped = 0;
    if (!hand) has.forEach((one, k) => { if (one !== null) return; const from = r.beats[k], asked = r.steps.filter((s) => s.at <= from + 3).pop()?.at ?? 0; if (asked < from - 3 && r.puts.some((p) => p > asked && p <= from + 3)) skipped += 1; });
    // (How long the thread is at a picture: from the page's asking to its word that it is done.)
    const takes = r.steps.map((s) => { const done = (hand ? r.made : r.shown.map((p) => p.at)).find((m) => m > s.at); return done === undefined ? null : done - s.at; }).filter((v) => v !== null);
    // By stages (the page as it is): asked, heard, worked out, put, told, and the page's hearing of it.
    const stages = hand ? [] : r.stages.map((g) => { const ask = r.steps.filter((s) => s.at <= g.heard + 0.5).pop(), word = r.shown.find((p) => p.at >= g.heard + g.all - 0.5); return ask && word ? { in: g.heard - ask.at, work: g.all - g.putting - g.telling, put: g.putting, tell: g.telling, out: word.at - g.heard - g.all, steps: g.steps } : null; }).filter((v) => v !== null);
    // Turning: an arrow key again and again, as it is held.
    await take();
    for (let n = 0; n < 50; n += 1) {
      await page.keyboard.press(n < 25 ? 'ArrowRight' : 'ArrowLeft');
      await sleep(110);
    }
    const v = await take(), round = grid(v.beats, v.beats[0], v.beats[v.beats.length - 1]), turned = perBeat(round.beats, v.puts.map((put) => ({ at: put })), round.period);
    const turning = { beats: turned.length, empty: turned.filter((one) => one === null).length };
    // A hand that stops and starts.
    await sleep(1500);
    await take();
    const over = [];
    for (let n = 0; n < 8; n += 1) {
      for (let m = 0; m < 14; m += 1) {
        await page.mouse.move(WIDE / 2 + 30 * Math.sin(n + m / 3), TALL / 2 + 20 * Math.cos(n + m / 4));
        await sleep(18);
      }
      await sleep(430 + 40 * n);
    }
    const s = await take();
    // (Each picture's moment: with one in hand it says so; without, it is that of the step it was asked with, in order.)
    if (!hand) s.shown.forEach((p, k) => { const first = s.steps.findIndex((one) => one.at <= p.at) >= 0 ? s.steps.filter((one) => one.at < p.at).pop() : undefined; p.due = first?.at ?? p.at; void k; });
    // (The word of a picture follows its putting, one for one.)
    const puts = s.puts.map((put) => ({ at: put, due: s.shown.find((p) => p.at >= put - 0.5)?.due })).filter((p) => p.due !== undefined);
    const own = grid(s.beats, s.beats[0], s.beats[s.beats.length - 1]), seen = perBeat(own.beats, puts, own.period);
    let empty = 0, jumps = 0, was = null;
    seen.forEach((now, k) => {
      if (now === null) return void (empty += 1);
      if (was !== null && Math.abs((now.due - was.due) / long - (k - was.k)) > 0.75) jumps += 1;
      was = { due: now.due, k };
    });
    const starts = { beats: seen.length, empty, jumps };
    if (hand) for (const made of s.made) { const p = s.puts.find((one) => one >= made - 1), step = s.steps.filter((one) => one.at < made).pop(); if (p !== undefined && p >= step?.due && p - made < 8 && made >= step.due) over.push(p - made); }
    // The hand: rolls at odd moments, each after a rest.
    const answers = [];
    for (let n = 0; n < 10; n += 1) {
      await sleep(620 + ((n * 7) % 17));
      await take();
      await page.mouse.wheel(0, n % 2 ? 100 : -100);
      await sleep(260);
      const q = await take(), roll = q.rolls[0];
      if (roll === undefined) continue;
      const step = q.steps.find((s) => s.at >= roll.at);
      if (step === undefined) continue;
      // (Without one in hand pictures are shown in the order they are asked for; with it each says its moment.)
      const told = hand ? q.shown.find((s) => s.at > step.at && s.due !== undefined && s.due >= step.due) : q.shown.find((s) => s.at > step.at), put = told === undefined ? undefined : q.puts.filter((p) => p <= told.at + 0.5).pop();
      // (Seen from the next beat on.)
      const seen = put === undefined ? undefined : q.beats.find((b) => b >= put);
      if (seen !== undefined) answers.push(seen - roll.at);
    }
    return { late, many, heard, skipped, stages, takes, turning, long, pictures: r.shown.length, starts, over, answers, shower: r.shower };
  };
  const WAYS = opt('--ways', 'off,beat,on').split(','), threw = { off: [], beat: [], on: [] };
  // (One page at a time, and nothing else open: in a browser without a window no page is ever hidden, and every sky that is open is worked out.)
  for (let n = 0; n < ROUNDS; n += 1)
    for (const way of n % 2 ? [...WAYS].reverse() : WAYS) {
      const one = await open(way);
      // (The page's practising of near views is over some fifteen seconds after the first picture.)
      await sleep(WARM * 1000);
      // (AUTO: until its dots have grown and the new grid is ready, or three minutes and a half: what is measured is what one then sees.)
      if (opt('--detail', 'high') === 'auto' && !process.argv.includes('--as-opened') && !process.argv.includes('--remembered') && !process.argv.includes('--core')) { const from = Date.now(); while (Date.now() - from < 210000 && (await one.page.evaluate(() => window.__levels?.at(-1)?.[2])) !== 5) await sleep(1000); const grown = (await one.page.evaluate(() => window.__levels?.at(-1)?.[2])) === 5; console.log(grown ? 'DOTS grown: measured 25 s after' : 'DOTS never grew'); if (grown) await sleep(25000); console.log('DOTS the longest the picture stood still as they grew (ms, and when against the change, s): ' + (await one.page.evaluate(() => { const at = performance.timeOrigin + 1000 * (window.__levels?.find((l) => l[2] === 5)?.[0] ?? 1e9), puts = window.__hand.puts.filter((p) => p > at - 3000 && p < at + 8000); let most = 0, when = 0; puts.forEach((p, k) => { if (k > 0 && p - puts[k - 1] > most) { most = p - puts[k - 1]; when = (puts[k - 1] - at) / 1000; } }); return most.toFixed(0) + ' at ' + when.toFixed(1) + ', of ' + puts.length + ' pictures'; }))); await one.page.evaluate(() => { for (const key of Object.keys(window.__hand)) if (Array.isArray(window.__hand[key])) window.__hand[key].length = 0; }); await sleep(1000); }
      // (--core: a page simply left open: how much of a processor's core the whole browser takes, over a minute, by the browser's own count of its processes.)
      // (--pulse: the shared pulse, at a moment the clock knows (--pulse-at, ms after --at): the pictures before it, its first half second, the seconds of its light, and after.)
      if (process.argv.includes('--pulse')) {
        const at = MOMENT + Number(opt('--pulse-at', 0)), wait = await one.page.evaluate((m) => m - Date.now(), at);
        await sleep(Math.max(0, wait - 7000)); await one.page.evaluate(() => { for (const key of Object.keys(window.__hand)) if (Array.isArray(window.__hand[key])) window.__hand[key].length = 0; });
        await sleep(7000 + 13500);
        const s = await one.page.evaluate((m) => { const real = performance.timeOrigin + performance.now(), pulse = real + (m - Date.now()); return { pulse, stages: window.__hand.stages, puts: window.__hand.puts, beats: window.__hand.beats }; }, at);
        const even = grid(s.beats, s.beats[0], s.beats[s.beats.length - 1]), per = perBeat(even.beats, s.puts.map((put) => ({ at: put })), even.period), work = s.stages.map((g) => ({ ms: g.heard - s.pulse, took: g.all - g.putting - g.telling }));
        for (const [what, from, to] of [['before it', -6000, 0], ['its first half second', 0, 500], ['its light going out', 500, 4500], ['cooling', 4500, 6200], ['after it', 6200, 12500]]) {
          const some = work.filter((g) => g.ms >= from && g.ms < to).map((g) => g.took), beats = even.beats.map((b, k) => [b - s.pulse, per[k]]).filter(([b]) => b >= from && b < to);
          console.log(`PULSE ${CYCLE}, ${WIDE} x ${TALL}, ${opt('--detail', 'high')}, ${what}: ${some.length} pictures, middle ${at_(some, 0.5)} ms, one in twenty over ${at_(some, 0.95)}, longest ${at_(some, 1)}; ${beats.filter(([, p]) => p === null).length} of ${beats.length} beats with nothing new`);
        }
        console.log(`PULSE the six pictures round its beginning, ms: ${work.filter((g) => g.ms > -50 && g.ms < 120).map((g) => `${g.ms.toFixed(0)}: ${g.took.toFixed(1)}`).join(', ')}`);
        await one.context.close(); continue;
      }
      if (process.argv.includes('--core')) {
        const cdp = await browser.newBrowserCDPSession(), now = async () => new Map((await cdp.send('SystemInfo.getProcessInfo')).processInfo.map((p) => [p.id, p]));
        await one.page.evaluate(() => { for (const key of Object.keys(window.__hand)) if (Array.isArray(window.__hand[key])) window.__hand[key].length = 0; });
        const minute = () => one.page.evaluate((m) => ((Date.now() - m.at) / 10000 + m.minute).toFixed(1), { at: MOMENT, minute: MINUTE }), from = await minute(), a = await now(), t0 = Date.now();
        await sleep(60000);
        const b = await now(), s = (Date.now() - t0) / 1000, by = {};
        for (const [id, p] of b) by[p.type] = (by[p.type] ?? 0) + (p.cpuTime - (a.get(id)?.cpuTime ?? 0)) / s;
        const shown = await one.page.evaluate(() => window.__hand.shown.length);
        console.log(`CORE ${CYCLE}:${MINUTE}, ${WIDE} x ${TALL}, asked ${opt('--detail', 'high')}: ${Object.values(by).reduce((x, y) => x + y, 0).toFixed(2)} of a core (${Object.entries(by).map(([k, v]) => `${k} ${v.toFixed(2)}`).join(', ')}), ${(shown / s).toFixed(1)} pictures a second, minute ${from} to ${await minute()} of the hour; drawn at ${(await one.page.evaluate(() => window.__levels ?? [])).map(([at, l, c]) => `${at} s: ${l} (${c} px)`).join(', ')}`);
        await one.context.close();
        continue;
      }
      const r = await ride(one);
      threw[way].push(...one.errors);
      console.log(`MINUTE of the hour as it ended: ${await one.page.evaluate((m) => ((Date.now() - m.at) / 10000 + m.minute).toFixed(1), { at: MOMENT, minute: MINUTE })}`);
      console.log(`DETAIL asked ${opt('--detail', 'high')}, drawn at (s: 3 HIGH, 2 MEDIUM, 1 LOW; its dots in px): ${(await one.page.evaluate(() => window.__levels ?? [])).map(([s, l, c]) => `${s}: ${l} (${c} px)`).join(', ')}`);
      if (process.argv.includes('--again')) await one.page.close(); else await one.context.close();
      all[way].push(r);
      console.log(`HAND ${way.padEnd(4)} round ${n + 1}: a beat is ${r.long.toFixed(2)} ms, the page heard ${r.heard} of ${r.many}; ${r.late} beats with nothing new (${((100 * r.late) / r.many).toFixed(1)} in 100)${way === 'on' ? '' : `, ${r.skipped} of them with the thread free`}; ${r.pictures} pictures, the thread at each ${at(r.takes, 0.5).toFixed(1)} ms, one in twenty ${at(r.takes, 0.95).toFixed(1)}; turning ${r.turning.empty} of ${r.turning.beats} with nothing new; a hand that stops and starts: ${r.starts.empty} of ${r.starts.beats} beats with nothing new, ${r.starts.jumps} jumps${r.over.length ? `; handing over ${at(r.over, 0.5).toFixed(2)} ms, one in twenty ${at(r.over, 0.95).toFixed(2)} (${r.over.length})` : ''}; the first answer to ${r.answers.length} rolls: middle ${at(r.answers, 0.5).toFixed(0)} ms, longest ${Math.max(...r.answers).toFixed(0)}`);
      if (r.pictures < 20) wrong.push(`${way}: only ${r.pictures} pictures in ${SECONDS} s`);
    }
  if (process.argv.includes('--core') || process.argv.includes('--pulse')) { await browser.close(); process.exit(0); }
  const sum = (way, key) => all[way].reduce((t, r) => t + r[key], 0), share = (way) => (100 * sum(way, 'late')) / sum(way, 'many'), answer = (way) => at(all[way].flatMap((r) => r.answers), 0.5), named = { off: 'today', beat: 'the beat mended', on: 'one in hand' };
  for (const way of WAYS) { const takes = all[way].flatMap((r) => r.takes); console.log(`HAND ${CYCLE}:${MINUTE}, a window of ${WIDE} x ${TALL}, ${named[way]}: at rest ${share(way).toFixed(1)} beats in 100 with nothing new, turning ${((100 * all[way].reduce((t, r) => t + r.turning.empty, 0)) / all[way].reduce((t, r) => t + r.turning.beats, 0)).toFixed(1)}, a hand that stops and starts ${((100 * all[way].reduce((t, r) => t + r.starts.empty, 0)) / all[way].reduce((t, r) => t + r.starts.beats, 0)).toFixed(1)} and ${all[way].reduce((t, r) => t + r.starts.jumps, 0)} jumps; the thread at a picture ${at(takes, 0.5).toFixed(1)} ms, one in twenty ${at(takes, 0.95).toFixed(1)}; the first answer ${answer(way).toFixed(0)} ms`); }
  for (const way of WAYS) { const list = all[way].flatMap((r) => r.stages); if (list.length) console.log(`STAGES ${CYCLE}:${MINUTE}, ${WIDE} x ${TALL}, ${named[way]}, ${list.length} pictures, ms in the middle (one in twenty): ${[['in', 'heard by the thread'], ['work', 'worked out'], ['put', 'put on the canvas'], ['tell', 'told'], ['out', 'heard by the page']].map(([k, name]) => `${name} ${at(list.map((g) => g[k]), 0.5).toFixed(2)} (${at(list.map((g) => g[k]), 0.95).toFixed(2)})`).join(', ')}`); }
  for (const way of WAYS) { const list = all[way].flatMap((r) => r.stages); for (const n of [1, 2, 3]) { const some = list.filter((g) => g.steps === n); if (some.length) console.log(`STAGES ${named[way]}, ${n} step${n > 1 ? 's' : ''}: ${some.length} of ${list.length} pictures, worked out ${at(some.map((g) => g.work), 0.5).toFixed(2)} (${at(some.map((g) => g.work), 0.95).toFixed(2)})`); } }
  const both = WAYS.includes('on') && WAYS.includes('off'), off = both ? share('off') : 0, on = both ? share('on') : 0, a = both ? answer('off') : 0, b = both ? answer('on') : 0;
  const bad = (way) => all[way].reduce((t, r) => t + r.starts.empty + r.starts.jumps, 0);
  if (both && bad('on') > bad('off') + 4) wrong.push(`a hand that stops and starts: ${bad('on')} beats empty or jumped, without one in hand ${bad('off')}`);
  if (both && !all.on[0].shower) wrong.push('with ?hand=1 there is no thread that shows');
  if (both && all.off[0].shower) wrong.push('without ?hand=1 there is one too');
  if (both && sum('off', 'late') >= 30 && on > off / 2) wrong.push(`late beats are not halved: ${off.toFixed(1)} to ${on.toFixed(1)} in 100`);
  if (b > a + 4) wrong.push(`the hand is answered later: ${a.toFixed(0)} to ${b.toFixed(0)} ms`);
  for (const way of WAYS) if (threw[way].length) wrong.push(`${way}: the page threw: ${[...new Set(threw[way])].slice(0, 3).join(' | ')}`);
  await browser.close();
  console.log(wrong.length ? `RED:\n  ${wrong.join('\n  ')}` : 'GREEN');
  process.exit(wrong.length ? 1 : 0);
}
main().catch((error) => {
  console.error(error);
  process.exit(1);
});
