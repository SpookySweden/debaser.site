#!/usr/bin/env node
/**
 * CYCLICAL OMEGA's whole map on the real page, at rest and in motion, with the web's helper thread (`cyclical/threads-helper.ts`) and without it. Nothing live.
 *
 *   node Temp/run-mock-drive.cjs scripts/drive-omega-map-at-rest.cjs --built --thread works|refused|silent|breaks|none [--at 3950:34]
 *
 * The sky runs in a worker of its own (`backdrop.worker.ts`), so the helper is a thread inside a thread: what watches it is put in front of every script the site sends, and wakes in the workers.
 *   works    the browser makes the thread as the bundler packed it, and every set asked for comes back.
 *   refused  the sky's worker gets no thread (`new Worker` fails there).   silent  the thread is asked and never answers.   breaks  it fails when it is asked.
 *   none     the browser gives no threads at all: the sky is drawn on the page, and the page lays every set itself.
 * In all five: pictures go on, the map is never empty, it turns and is rolled, and the page throws nothing. Of a thread that fails no more than a few sets are asked.
 * The times it prints say how this computer did; they are no verdict on speed.
 */
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');

const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const opt = (name, or) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : or);
const BASE = opt('--base', null);
const HOW = opt('--thread', 'works');
if (BASE === null || !['works', 'refused', 'silent', 'breaks', 'none'].includes(HOW)) {
  console.error('drive-omega-map-at-rest: run it as `node Temp/run-mock-drive.cjs scripts/drive-omega-map-at-rest.cjs --built --thread works`');
  process.exit(2);
}
setTimeout(() => {
  console.error('drive-omega-map-at-rest: stopped at its 5-minute limit');
  process.exit(3);
}, 5 * 60_000).unref();
const [CYCLE, MINUTE] = opt('--at', '3950:34').split(':').map(Number);
// (`CYCLE_EPOCH` in `cyclical/cycle.ts`; a universe of ten minutes, MINUTE of its sixty parts in.)
const MOMENT = Date.UTC(2026, 11, 5) + (CYCLE + MINUTE / 60) * 600_000;
/** 600 x 323 cells of 4. */
const [WIDE, TALL] = [2400, 1292];

/** Put into the page and, in front of its scripts, into each worker: it counts pictures and sets, and plants the fault. */
function watcher({ by, how }) {
  const inside = typeof document === 'undefined';
  if (self.__rest) return;
  const real = Date.now.bind(Date);
  Date.now = () => real() + by;
  const seen = (self.__rest = { pictures: 0, threads: 0, sets: [], frames: [] });
  let from = performance.now();
  const kind = inside ? self.OffscreenCanvasRenderingContext2D : self.CanvasRenderingContext2D;
  const put = kind.prototype.putImageData;
  kind.prototype.putImageData = function (...rest) {
    const out = put.apply(this, rest);
    if (this.canvas.width >= 400 && (inside || this.canvas.classList.contains('backdrop-canvas'))) {
      seen.pictures += 1;
      seen.frames.push(performance.now() - from);
    }
    return out;
  };
  // A picture is from the message that asks for it (in the worker), or from the page's own turn, till it is drawn.
  if (inside) self.addEventListener('message', () => void (from = performance.now()));
  else {
    const ask = self.requestAnimationFrame.bind(self);
    self.requestAnimationFrame = (then) => ask((time) => ((from = performance.now()), then(time)));
  }
  const Real = self.Worker;
  if (Real !== undefined)
    self.Worker = class extends Real {
      constructor(...given) {
        if (how === 'none' || (how === 'refused' && inside)) {
          seen.threads += 1;
          throw new DOMException('no threads here', 'SecurityError');
        }
        super(...given);
        this.addEventListener('message', ({ data }) => {
          const one = seen.sets.find((s) => s.worker === this && s.id === data?.id);
          if (one !== undefined) Object.assign(one, { ms: performance.now() - one.from, pictures: seen.pictures - one.at, due: data.spent, laid: data.laid !== null });
        });
      }
      postMessage(said, parcels) {
        // (Ours is the one that is asked for a set.)
        if (said === null || typeof said !== 'object' || !('field' in said && 'finer' in said)) return super.postMessage(said, parcels);
        if (!this.counted) seen.threads += 1;
        this.counted = true;
        seen.sets.push({ worker: this, id: said.id, from: performance.now(), at: seen.pictures, ms: null, first: said.was === null && said.after === 0 });
        if (how === 'silent') return undefined;
        if (how === 'breaks') return void setTimeout(() => this.dispatchEvent(new ErrorEvent('error', { message: 'planted', cancelable: true })), 5);
        return super.postMessage(said, parcels);
      }
    };
  // The page asks, whoever drew pictures answers.
  const line = new BroadcastChannel('map-at-rest');
  const told = () => ({ where: inside ? 'worker' : 'page', pictures: seen.pictures, threads: seen.threads, frames: seen.frames.splice(0), sets: seen.sets.map(({ worker, from: at, ...one }) => one) });
  if (inside) line.onmessage = ({ data }) => void (data.ask && seen.pictures > 0 && line.postMessage({ id: data.ask, told: told() }));
  else {
    let id = 0;
    const open = new Map();
    line.onmessage = ({ data }) => void open.get(data.id)?.(data.told);
    self.__tell = () =>
      seen.pictures > 0
        ? Promise.resolve(told())
        : new Promise((done) => {
            open.set((id += 1), done);
            line.postMessage({ ask: id });
            setTimeout(() => done(null), 8000);
          });
  }
}

async function main() {
  const browser = await chromium.launch({ executablePath: findChrome(), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars'] });
  const context = await browser.newContext({ viewport: { width: WIDE, height: TALL }, deviceScaleFactor: 1 });
  const given = { by: MOMENT - Date.now(), how: HOW };
  await context.addInitScript(watcher, given);
  await context.addInitScript(() => {
    localStorage.setItem('debaser.site.backdrop.v3', 'cyclical');
    localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify({ _d: 4, minutes: 10, detail: 'high', cell: 4, colours: 'true' }));
    localStorage.setItem('debaser.site.theme.v3', 'signal');
    addEventListener('DOMContentLoaded', () => document.head.append(Object.assign(document.createElement('style'), { textContent: '.bars-foot, .dock, nextjs-portal { visibility: hidden !important }' })));
  });
  // (Every script of the site's own: one of them is the sky's worker.)
  await context.route(/\/_next\/.*\.js(\?|$)/, async (route) => {
    const answer = await route.fetch();
    const text = await answer.text();
    await route.fulfill({ response: answer, body: `if(typeof document==='undefined'){(${watcher})(${JSON.stringify(given)})}\n${text}` });
  });
  await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
  const page = await context.newPage();
  const errors = [], wrong = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  await page.goto(`${BASE}/forum`, { waitUntil: 'load', timeout: 120_000 });
  await page.waitForSelector('.backdrop-canvas', { timeout: 60_000 });
  await page.waitForFunction(() => document.documentElement.getAttribute('data-gate') !== 'up', null, { timeout: 30_000 }).catch(() => {});
  await page.evaluate(() => document.documentElement.setAttribute('data-site-hidden', 'on'));
  await page.mouse.move(WIDE / 2, TALL / 2);
  await page.waitForSelector('[data-cyclical-clock]', { timeout: 60_000 });

  const look = async () => {
    const told = await page.evaluate(() => window.__tell());
    if (told === null) throw new Error('nobody says that it draws the sky: the watcher is not in the worker');
    const seen = await page.evaluate(() => {
      const c = document.querySelector('.backdrop-canvas');
      // (The worker holds the canvas itself; its picture can be copied.)
      const copy = Object.assign(document.createElement('canvas'), { width: c.width, height: c.height }).getContext('2d', { willReadFrequently: true });
      copy.drawImage(c, 0, 0);
      const px = new Uint32Array(copy.getImageData(0, 0, c.width, c.height).data.buffer);
      const was = window.__was;
      let changed = 0;
      const inks = new Map();
      for (let i = 0; i < px.length; i += 1) {
        if (was && was[i] !== px[i]) changed += 1;
        inks.set(px[i], (inks.get(px[i]) ?? 0) + 1);
      }
      window.__was = px;
      // (What stands out from the commonest ink: an empty map has next to none.)
      return { size: `${c.width} x ${c.height}`, changed: (100 * changed) / px.length, drawn: 100 * (1 - Math.max(...inks.values()) / px.length), title: document.querySelector('[data-cyclical-title]')?.textContent ?? '' };
    });
    frames.push(...told.frames);
    return { ...told, ...seen };
  };
  const frames = [];
  await page.waitForFunction(async () => (await window.__tell()) !== null, null, { timeout: 60_000 });
  let before = await look();
  /** One stretch of the page: `act` done all through it, a look every second; the map must be there each time and pictures go on. */
  const stretch = async (what, seconds, act, least) => {
    frames.length = 0;
    let most = 0, emptiest = 100;
    for (let s = 0; s < seconds; s += 1) {
      const from = Date.now();
      await act(s);
      await sleep(Math.max(0, 1000 - (Date.now() - from)));
      const now = await look();
      if (now.pictures === before.pictures) wrong.push(`${what}, second ${s + 1}: not one new picture`);
      most = Math.max(most, now.changed);
      emptiest = Math.min(emptiest, now.drawn);
      before = now;
    }
    const ms = frames.splice(0).sort((a, b) => a - b);
    const at = (u) => (ms[Math.min(ms.length - 1, Math.floor(u * ms.length))] ?? 0).toFixed(1);
    console.log(`${HOW} | ${what.padEnd(16)} ${before.size} | ${ms.length} pictures by the ${before.where}, ms each: middle ${at(0.5)}, 19 in 20 under ${at(0.95)}, longest ${at(1)} | most changed in a second ${most.toFixed(1)}% | least drawn ${emptiest.toFixed(1)}% | ${before.title}`);
    if (emptiest < 5) wrong.push(`${what}: only ${emptiest.toFixed(1)}% of the map is drawn`);
    if (most < least) wrong.push(`${what}: at the most ${most.toFixed(1)}% of the picture changed in a second`);
  };
  await stretch('at rest', 25, async () => {}, 0.1);
  await stretch('turned by keys', 10, async (s) => page.keyboard.press(s < 5 ? 'ArrowRight' : 'ArrowLeft'), 1);
  await stretch('rolled', 12, async (s) => page.mouse.wheel(0, s < 6 ? -100 : 100), 1);
  await stretch('at rest again', 15, async () => {}, 0.1);

  const { threads, sets, where } = await look();
  const back = sets.filter((s) => s.ms !== null), asked = back.filter((s) => !s.first), late = asked.filter((s) => s.pictures > s.due);
  if (where !== (HOW === 'none' ? 'page' : 'worker')) wrong.push(`the sky was drawn by the ${where}`);
  const mean = (v) => (v.reduce((a, b) => a + b, 0) / Math.max(1, v.length)).toFixed(0);
  console.log(`${HOW} | threads made or refused ${threads}; sets asked ${sets.length}, back ${back.length}, laid ${back.filter((s) => s.laid).length}; back after ${mean(asked.map((s) => s.ms))} ms (longest ${Math.max(0, ...asked.map((s) => s.ms)).toFixed(0)}); after more pictures than it had: ${late.length} of ${asked.length}`);
  if (HOW === 'works') {
    if (asked.length < 5) wrong.push(`the helper laid only ${asked.length} sets the page waited for`);
    if (back.length < sets.length - 1) wrong.push(`${sets.length - back.length} sets never came back`);
    if (threads !== 1) wrong.push(`${threads} helper threads, not one`);
  } else {
    if (back.length > 0) wrong.push('a set came back from a thread that should have failed');
    if (HOW === 'refused' || HOW === 'none' ? threads < 1 : sets.length < 1) wrong.push('the fault was never met: nothing was asked of a thread');
    if (sets.length > 4) wrong.push(`asked ${sets.length} times of a thread that fails`);
  }
  if (errors.length) wrong.push(`the page threw: ${[...new Set(errors)].slice(0, 5).join(' | ')}`);
  await browser.close();
  if (wrong.length) {
    console.error(`RED (${HOW}):\n  ${wrong.join('\n  ')}`);
    process.exit(1);
  }
  console.log(`GREEN (${HOW}): the map stands, turns and is rolled`);
  process.exit(0);
}
main().catch((error) => {
  console.error(error);
  process.exit(1);
});
