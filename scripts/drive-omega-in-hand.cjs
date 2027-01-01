#!/usr/bin/env node
/**
 * ONE PICTURE IN HAND (`app/lib/backdrops/in-hand.ts`) in a real browser, beside the page as it is, by turns. Nothing live.
 *
 *   node Temp/run-mock-drive.cjs scripts/drive-omega-in-hand.cjs --built [--at 3950:34] [--window 2400x1292] [--seconds 20] [--rounds 2] [--gpu]
 *
 * Counted in the page, for both ways alike: at each beat of the screen, whether a new picture had reached it since the last one (the thread that puts it on the canvas says so right after).
 *   late      beats with nothing new, the whole map at rest       skipped   of today's, those where the thread was free and a picture was simply not asked for (the page's own clock: a beat a hair short)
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
const [CYCLE, MINUTE] = opt('--at', '3950:34').split(':').map(Number), [WIDE, TALL] = opt('--window', '2400x1292').split('x').map(Number), SECONDS = Number(opt('--seconds', 20)), ROUNDS = Number(opt('--rounds', 2));
const MOMENT = Date.UTC(2026, 11, 5) + (CYCLE + MINUTE / 60) * 600_000;
setTimeout(() => {
  console.error('drive-omega-in-hand: stopped at its 12-minute limit');
  process.exit(3);
}, 12 * 60_000).unref();
const at = (v, u) => [...v].sort((a, b) => a - b)[Math.min(v.length - 1, Math.floor(u * v.length))] ?? NaN;

/** In the page, before its own scripts: every message to and from the sky's threads, and every beat. */
function watcher({ by }) {
  const real = Date.now.bind(Date);
  Date.now = () => real() + by;
  const seen = (window.__hand = { beats: [], shown: [], steps: [], rolls: [], shower: false });
  const beat = () => { seen.beats.push(performance.now()); requestAnimationFrame(beat); };
  requestAnimationFrame(beat);
  const Real = window.Worker;
  window.Worker = class extends Real {
    constructor(...given) {
      super(...given);
      this.addEventListener('message', ({ data }) => {
        if (data?.type === 'drawn') seen.shown.push({ at: performance.now(), due: data.due });
        if (data?.type === 'made') seen.shower = true;
        if (data?.type === 'made' || data?.type === 'drawn') seen.free = performance.now();
      });
    }
    postMessage(said, parcels) {
      if (said?.type === 'step') seen.steps.push({ at: performance.now(), due: said.due, direct: said.direct, steps: said.steps });
      if (said?.type === 'action') seen.rolls.push({ at: performance.now(), name: said.name });
      return super.postMessage(said, parcels);
    }
  };
  localStorage.setItem('debaser.site.backdrop.v3', 'cyclical');
  localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify({ _d: 4, minutes: 10, detail: 'high', cell: 4, colours: 'true' }));
  localStorage.setItem('debaser.site.theme.v3', 'signal');
  addEventListener('DOMContentLoaded', () => document.head.append(Object.assign(document.createElement('style'), { textContent: '.bars-foot, .dock, nextjs-portal { visibility: hidden !important }' })));
}

async function main() {
  const args = process.argv.includes('--gpu') ? ['--hide-scrollbars'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars'];
  const browser = await chromium.launch({ executablePath: findChrome(), args }), wrong = [], all = { off: [], on: [] };
  const open = async (hand) => {
    const context = await browser.newContext({ viewport: { width: WIDE, height: TALL }, deviceScaleFactor: 1 });
    await context.addInitScript(watcher, { by: MOMENT - Date.now() });
    await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
    const page = await context.newPage(), errors = [];
    page.on('pageerror', (error) => errors.push(String(error)));
    await page.goto(`${BASE}/forum${hand ? '?hand=1' : ''}`, { waitUntil: 'load', timeout: 120_000 });
    await page.waitForSelector('.backdrop-canvas', { timeout: 60_000 });
    await page.waitForFunction(() => document.documentElement.getAttribute('data-gate') !== 'up', null, { timeout: 30_000 }).catch(() => {});
    await page.evaluate(() => document.documentElement.setAttribute('data-site-hidden', 'on'));
    await page.mouse.move(WIDE / 2, TALL / 2);
    await page.waitForFunction(() => window.__hand.shown.length > 30, null, { timeout: 60_000 });
    return { context, page, errors, hand };
  };
  const ride = async ({ page, hand }) => {
    const take = () => page.evaluate(() => { const s = window.__hand, out = { beats: s.beats.splice(0), shown: s.shown.splice(0), steps: s.steps.splice(0), rolls: s.rolls.splice(0), shower: s.shower }; return out; });
    await sleep(1000);
    await take();
    await sleep(SECONDS * 1000);
    const r = await take();
    const long = at(r.beats.slice(1).map((b, k) => b - r.beats[k]), 0.5);
    let late = 0, skipped = 0, i = 0, j = 0;
    const many = r.beats.length - 1;
    for (let k = 1; k < r.beats.length; k += 1) {
      let any = false;
      while (i < r.shown.length && r.shown[i].at <= r.beats[k]) { any ||= r.shown[i].at > r.beats[k - 1]; i += 1; }
      if (!any) late += 1;
      // (Nothing asked for at a beat though all that was asked for had been shown.)
      while (j < r.steps.length && r.steps[j].at <= r.beats[k - 1] + 3) j += 1;
      const asked = r.steps[j - 1]?.at ?? 0;
      if (!hand && !any && asked < r.beats[k - 1] - 1 && r.shown.some((s) => s.at > asked && s.at <= r.beats[k - 1])) skipped += 1;
    }
    // The hand: rolls at odd moments, each after a rest.
    const answers = [];
    for (let n = 0; n < 14; n += 1) {
      await sleep(620 + ((n * 7) % 17));
      await take();
      await page.mouse.wheel(0, n % 2 ? 100 : -100);
      await sleep(220);
      const q = await take(), roll = q.rolls[0];
      if (roll === undefined) continue;
      const step = q.steps.find((s) => s.at >= roll.at);
      if (step === undefined) continue;
      // (Without one in hand pictures are shown in the order they are asked for; with it each says its moment.)
      const shown = hand ? q.shown.find((s) => s.due !== undefined && s.due >= step.due) : q.shown.find((s) => s.at > step.at);
      if (shown !== undefined) answers.push(shown.at - roll.at);
    }
    return { late, many, skipped, long, pictures: r.shown.length, answers, shower: r.shower };
  };
  const pages = { off: await open(false), on: await open(true) };
  // (Each has the processor to itself: the other's page is behind, and a hidden page draws nothing.)
  for (let n = 0; n < ROUNDS; n += 1)
    for (const way of n % 2 ? ['on', 'off'] : ['off', 'on']) {
      await pages[way].page.bringToFront();
      const r = await ride(pages[way]);
      all[way].push(r);
      console.log(`HAND ${way.padEnd(3)} round ${n + 1}: a beat is ${r.long.toFixed(2)} ms; ${r.late} of ${r.many} beats with nothing new (${((100 * r.late) / r.many).toFixed(1)} in 100)${way === 'off' ? `, ${r.skipped} of them with the thread free` : ''}; ${r.pictures} pictures; the first answer to ${r.answers.length} rolls: middle ${at(r.answers, 0.5).toFixed(0)} ms, longest ${Math.max(...r.answers).toFixed(0)}`);
      if (r.pictures < 20) wrong.push(`${way}: only ${r.pictures} pictures in ${SECONDS} s`);
    }
  const sum = (way, key) => all[way].reduce((t, r) => t + r[key], 0), [off, on] = ['off', 'on'].map((way) => (100 * sum(way, 'late')) / sum(way, 'many')), [a, b] = ['off', 'on'].map((way) => at(all[way].flatMap((r) => r.answers), 0.5));
  console.log(`HAND ${CYCLE}:${MINUTE}, a window of ${WIDE} x ${TALL}: beats with nothing new ${off.toFixed(1)} in 100 without, ${on.toFixed(1)} with one in hand; of today's ${sum('off', 'late')}, ${sum('off', 'skipped')} with the thread free; the first answer ${a.toFixed(0)} ms, with one in hand ${b.toFixed(0)}`);
  if (!all.on[0].shower) wrong.push('with ?hand=1 there is no thread that shows');
  if (all.off[0].shower) wrong.push('without ?hand=1 there is one too');
  if (sum('off', 'late') >= 30 && on > off / 2) wrong.push(`late beats are not halved: ${off.toFixed(1)} to ${on.toFixed(1)} in 100`);
  if (b > a + 4) wrong.push(`the hand is answered later: ${a.toFixed(0)} to ${b.toFixed(0)} ms`);
  for (const way of ['off', 'on']) if (pages[way].errors.length) wrong.push(`${way}: the page threw: ${[...new Set(pages[way].errors)].slice(0, 3).join(' | ')}`);
  await browser.close();
  console.log(wrong.length ? `RED:\n  ${wrong.join('\n  ')}` : 'GREEN');
  process.exit(wrong.length ? 1 : 0);
}
main().catch((error) => {
  console.error(error);
  process.exit(1);
});
