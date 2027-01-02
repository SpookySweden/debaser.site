#!/usr/bin/env node
/**
 * SECOND SUNS (docs/lanes/second-suns/BRIEF.md) in a real browser on mock data, in ordinary galaxies (never HOME): the galaxies of the
 * page's own cycle are looked through here with the engine's own code, one with a PASS and one with a CAUGHT sun chosen, and for each a
 * page opened just before its moment: into the galaxy as a visitor goes (a click flies to it, a second goes in), its red mark hovered and clicked, then
 *   PASS: the camera goes to its system and keeps both suns in the picture through the whole of its three minutes, brightening
 *   from nothing and gone at the end;
 *   CAUGHT: once it is on its orbit, its words; taken hold of and pulled out, and let go: it leaves, and is stopped; the page loaded
 *   again, it is still stopped.
 * A picture at each. Nothing reaches the live database.
 *
 *   node Temp/run-mock-drive.cjs scripts/drive-omega-second-suns.cjs [--built] [--only pass|caught] [--cycle <n>]
 *
 * They are off as the site comes (`fated.ts`'s BRIEF): the page is opened at `?passing=1`, which deals them, so this proves the address too.
 */
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'Temp', 'omega-second-suns-drive-out');
const SHOTS = path.join(ROOT, 'Temp', 'browse', 'omega-second-suns');
const at = process.argv.indexOf('--base');
if (at < 0) {
  console.error('drive-omega-second-suns: run it as `node Temp/run-mock-drive.cjs scripts/drive-omega-second-suns.cjs`');
  process.exit(2);
}
const BASE = process.argv[at + 1];
setTimeout(() => {
  console.error('drive-omega-second-suns: stopped at its 20-minute limit');
  process.exit(3);
}, 20 * 60_000).unref();
fs.mkdirSync(SHOTS, { recursive: true });
execFileSync(process.execPath, [path.join(ROOT, 'node_modules', 'typescript', 'bin', 'tsc'), 'app/lib/backdrops/cyclical/dive.ts', 'app/lib/backdrops/cyclical/def.ts', 'app/lib/backdrops/engine.ts',
  '--outDir', OUT, '--rootDir', 'app/lib', '--module', 'commonjs', '--target', 'es2020', '--lib', 'es2023,dom,dom.iterable', '--skipLibCheck', '--strict', '--types', 'node'], { cwd: ROOT, stdio: 'inherit' });
const mod = (file) => require(path.join(OUT, 'backdrops', 'cyclical', `${file}.js`));
const [S, C, D, G, F, H, W] = ['sim', 'cycle', 'dive', 'galaxies', 'fated', 'fated-hookup', 'wander-play'].map(mod);
const { CYCLICAL_DEF } = mod('def');
const K = require(path.join(OUT, 'backdrops', 'knobs.js'));
// They are off as the site comes. The page is opened at `?passing=1` (`passing-key.ts`), and this copy, which picks the event to look at, is set the same way.
F.BRIEF.pass = F.BRIEF.caught = true;
const VALUES = { ...CYCLICAL_DEF.defaults, detail: 'high' };
const [WIDE, TALL, CYCLE_MS] = [1920, 1080, 60 * 60_000];
const CELL = D.omegaEngine.cell(VALUES);
const ENV = { w: Math.ceil(WIDE / CELL), h: Math.ceil(TALL / CELL), pointer: null, solids: [], random: () => 0.5, ground: 0 };
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const shiftClock = (by) => {
  const real = Date.now.bind(Date);
  Date.now = () => real() + by;
};
let clockBy = 0;
S.CYCLICAL_CLOCK.now = () => Date.now() + clockBy;
let bad = 0;
const say = (right, text) => {
  if (!right) bad += 1;
  console.log(`  ${right ? 'ok  ' : 'BAD '} ${text}`);
};

/** The galaxy of dot `dot` gone into at `ms`, as the page makes it; null when it cannot be. */
function into(ms, dot) {
  clockBy = ms - Date.now();
  const env = { ...ENV };
  const v = K.parseValues(CYCLICAL_DEF, { ...VALUES, twinkle: 0, crowd: 0 });
  const state = D.omegaEngine.init(env, v);
  D.omegaEngine.step(state, v, env);
  const { matter } = state.cosmos.cycle;
  if (dot < 0) return { matter, state };
  if (state.cosmos.rails.matterIn[dot] === 1) return null;
  const seed = G.galaxySeed(state.cosmos.u, state.cosmos.n, matter, dot);
  if (seed === G.HOME_SEED) return null;
  D.dive(state, dot, v, env);
  for (let k = 0; k < 900 && state.rung !== 'galaxy'; k += 1) D.omegaEngine.step(state, v, env);
  for (let k = 0; k < 2000 && (k === 0 || (state.galaxy !== null && H.fatedWaits(state.galaxy))); k += 1) D.omegaEngine.step(state, v, env);
  const live = state.rung === 'galaxy' ? H.FATED_OF.get(state.galaxy) : undefined;
  return live === undefined ? null : { live, galaxy: state.galaxy, seed };
}
// (`--cycle 689`: that universe, whatever the hour, so that what one ride saw can be looked at again.)
const n = process.argv.includes('--cycle') ? Number(process.argv[process.argv.indexOf('--cycle') + 1]) : C.cycleAt(Date.now(), 60).n + 1;
const momentOf = (e) => C.CYCLE_EPOCH + (n + e.at) * CYCLE_MS;

/** An event of `kind` in an ordinary galaxy that can be gone into just before it, at a living sun. */
function choose(kind) {
  const ms = C.CYCLE_EPOCH + (n + 0.45) * CYCLE_MS;
  const { matter, state } = into(ms, -1);
  // (Only what a reader can point at: on the page's first view of the web, clear of its edges, of the bars and of every other galaxy.)
  const page = { ...ENV };
  const places = Array.from({ length: matter.n }, (_, dot) => (state.cosmos.rails.matterIn[dot] === 1 ? null : S.dotAt(state.cosmos, dot, page)));
  const alone = (p, dot) => places.every((q, k) => k === dot || q === null || Math.hypot(p.x - q.x, p.y - q.y) > 6);
  const shown = Array.from({ length: matter.n }, (_, dot) => dot).filter((dot) => {
    const p = places[dot];
    return p !== null && p.x > page.w * 0.2 && p.x < page.w * 0.8 && p.y > page.h * 0.25 && p.y < page.h * 0.7 && alone(p, dot);
  });
  for (const dot of shown.slice(0, 200)) {
    const g = into(ms, dot);
    const e = g?.live.events.find((x) => x.kind === kind && x.at > g.live.lives[0] + 0.04 && g.galaxy.sb.how[x.system] === 0 && (x.at + (x.minutes ?? 0) / 60) < Math.min(0.97, g.live.lives[1]) && (kind === 'pass' || x.minutes > 9));
    if (e === undefined || into(momentOf(e) - 70_000, dot) === null) continue;
    const system = g.galaxy.systems[e.system];
    return { dot, e, target: F.targetWords(e, g.galaxy.systems), w: W.wanderOf(e, system, system.companions) };
  }
  return null;
}

/**
 * `--where`: no browser; only WHERE AND WHEN a second sun can be seen soonest, printed, for a visitor whose CYCLE is `--minutes` (10) and whose window is 600 x 323 cells: the clock time (UTC), the universe's number,
 * where its galaxy stands on the web as it opens (from the left and the top), the sun's name, how long it is there and how it ends. For each of the next `--hours` (8), the first; one that STAYS if the hour has one.
 */
function where() {
  const opt = (name, or) => (process.argv.includes(name) ? Number(process.argv[process.argv.indexOf(name) + 1]) : or);
  const minutes = opt('--minutes', 10);
  const len = minutes * 60_000;
  const view = { ...ENV, w: 600, h: 323 };
  VALUES.minutes = minutes;
  ENV.w = view.w;
  ENV.h = view.h;
  const now = Date.now();
  // (`--caught`: every galaxy a visitor can point at, in `--universes` universes from the `--skip`th after now on, and every CAUGHT sun in them: one stays far longer than a pass, and there are far fewer.)
  if (process.argv.includes('--caught')) {
    const first = C.cycleAt(now, minutes).n + 1 + opt('--skip', 0);
    for (let m = first; m < first + opt('--universes', 6); m += 1) {
      const ms = C.CYCLE_EPOCH + (m + 0.45) * len;
      const { matter, state } = into(ms, -1);
      let looked = 0;
      for (let dot = 0; dot < matter.n; dot += 1) {
        const p = state.cosmos.rails.matterIn[dot] === 1 ? null : S.dotAt(state.cosmos, dot, view);
        if (p === null || p.x < view.w * 0.1 || p.x > view.w * 0.9 || p.y < view.h * 0.15 || p.y > view.h * 0.8) continue;
        const g = into(ms, dot);
        if (g === null) continue;
        looked += 1;
        for (const e of g.live.events) {
          if (e.kind !== 'caught' || g.galaxy.sb.how[e.system] !== 0 || e.at < g.live.lives[0] + 0.02) continue;
          const system = g.galaxy.systems[e.system];
          const near = Array.from({ length: matter.n }, (_, k) => (k === dot || state.cosmos.rails.matterIn[k] === 1 ? null : S.dotAt(state.cosmos, k, view))).reduce((least, q) => (q === null ? least : Math.min(least, Math.hypot(p.x - q.x, p.y - q.y))), 999);
          const ends = Math.min(e.at + (e.minutes ?? 0) / minutes, g.live.lives[1], 1);
          console.log(`CAUGHT ${new Date(C.CYCLE_EPOCH + (m + e.at) * len).toISOString().slice(11, 19)}Z to ${new Date(C.CYCLE_EPOCH + (m + ends) * len).toISOString().slice(11, 19)}Z · universe ${m} · dot ${dot} · ${Math.round((100 * p.x) / view.w)}% across, ${Math.round((100 * p.y) / view.h)}% down · nearest other galaxy ${near.toFixed(0)} dots · ${F.targetWords(e, g.galaxy.systems)} · ${W.wanderOf(e, system, system.companions).end} · ${((ends - e.at) * minutes).toFixed(1)} min`);
        }
      }
      console.log(`UNIVERSE ${m} (${new Date(C.CYCLE_EPOCH + m * len).toISOString().slice(11, 16)}Z): ${looked} galaxies looked through`);
    }
    return;
  }
  for (let hour = 0; hour < opt('--hours', 8); hour += 1) {
    const from = now + 5 * 60_000 + hour * 3_600_000;
    let found = null;
    for (let m = C.cycleAt(from, minutes).n + 1; found === null && m < C.cycleAt(from, minutes).n + 4; m += 1) {
      const ms = C.CYCLE_EPOCH + (m + 0.45) * len;
      const { matter, state } = into(ms, -1);
      const places = Array.from({ length: matter.n }, (_, dot) => (state.cosmos.rails.matterIn[dot] === 1 ? null : S.dotAt(state.cosmos, dot, view)));
      const alone = (p, dot) => places.every((q, k) => k === dot || q === null || Math.hypot(p.x - q.x, p.y - q.y) > 6);
      const shown = places.map((p, dot) => dot).filter((dot) => { const p = places[dot]; return p !== null && p.x > view.w * 0.2 && p.x < view.w * 0.8 && p.y > view.h * 0.25 && p.y < view.h * 0.7 && alone(p, dot); });
      const all = [];
      for (const dot of shown.slice(0, 14)) {
        const g = into(ms, dot);
        if (g === null) continue;
        for (const e of g.live.events) {
          if ((e.kind !== 'pass' && e.kind !== 'caught') || g.galaxy.sb.how[e.system] !== 0 || e.at < g.live.lives[0] + 0.04 || e.at + (e.minutes ?? 0) / minutes > Math.min(0.97, g.live.lives[1])) continue;
          const system = g.galaxy.systems[e.system];
          all.push({ m, dot, p: places[dot], e, end: W.wanderOf(e, system, system.companions).end, target: F.targetWords(e, g.galaxy.systems), at: C.CYCLE_EPOCH + (m + e.at) * len });
        }
      }
      all.sort((a, b) => (a.end === 'stays' ? 0 : 1) - (b.end === 'stays' ? 0 : 1) || a.at - b.at);
      found = all[0] ?? null;
    }
    if (found === null) continue;
    const { e, p } = found;
    console.log(`WHERE ${new Date(found.at).toISOString().slice(11, 19)}Z · universe ${found.m} · galaxy ${Math.round((100 * p.x) / view.w)}% across, ${Math.round((100 * p.y) / view.h)}% down the web · ${found.target} · ${e.kind} · ${found.end} · ${e.kind === 'pass' ? '3' : e.minutes.toFixed(1)} min`);
  }
}
if (process.argv.includes('--where')) {
  where();
  process.exit(0);
}

async function drive(browser, kind) {
  const pick = choose(kind);
  if (pick === null) return say(false, `${kind}: none in the galaxies looked through`);
  const { e, dot } = pick;
  const moment = momentOf(e);
  console.log(`\n${kind.toUpperCase()}: dot ${dot}, cycle ${n}, ${(e.at * 60).toFixed(1)} minutes in, ${pick.target}, ${e.minutes.toFixed(1)} minutes, ${pick.w.end}`);
  const context = await browser.newContext({ viewport: { width: WIDE, height: TALL } });
  await context.addInitScript(() => {
    localStorage.setItem('debaser.site.backdrop.v3', 'cyclical');
    localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify({ detail: 'high' }));
  });
  // (The sky's thread opens OMEGA at its first message, so that waits until its clock is moved too: `drive-omega-home-off.cjs`.)
  await context.addInitScript(() => {
    const post = Worker.prototype.postMessage;
    const made = new WeakMap();
    Worker.prototype.postMessage = function (...args) {
      if (!made.has(this)) made.set(this, performance.now());
      const left = made.get(this) + 1500 - performance.now();
      if (left > 0) setTimeout(() => post.apply(this, args), left);
      else post.apply(this, args);
    };
  });
  await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
  const errors = [];
  /** A page with its clock `lead` ms before the moment, gone into the galaxy by the wheel. */
  const enter = async (lead) => {
    clockBy = moment - lead - Date.now();
    const page = await context.newPage();
    await page.addInitScript(shiftClock, clockBy);
    await page.addInitScript(() => void (globalThis.__debaserFatedSeen = {}));
    page.on('pageerror', (error) => errors.push(String(error)));
    page.on('worker', (worker) => worker.evaluate(shiftClock, clockBy).then(() => worker.evaluate(() => void (globalThis.__debaserFatedSeen = {}))).catch(() => {}));
    await page.goto(`${BASE}/forum?passing=1`, { waitUntil: 'load', timeout: 180000 });
    await page.waitForSelector('.backdrop-canvas', { timeout: 60000 });
    await page.waitForFunction(() => document.documentElement.getAttribute('data-gate') !== 'up', null, { timeout: 60000 }).catch(() => {});
    await page.evaluate(() => document.documentElement.setAttribute('data-site-hidden', 'on'));
    // (Asked each time it is needed: AUTO makes the dots larger on a slow machine, and a page opened again starts with those. Reckoned with the first answer, every press went beside what it was meant for.)
    const cellNow = async () => Number(await page.evaluate(() => document.querySelector('.backdrop-canvas')?.dataset.cell)) || CELL;
    await page.waitForFunction(() => /CLICK A GALAXY/.test(document.querySelector('[data-cyclical-way]')?.textContent ?? ''), null, { polling: 100, timeout: 40000 }).catch(() => {});
    await page.mouse.move(WIDE / 2, 30);
    await sleep(3000);
    const words = () => page.evaluate(() => ['title', 'galaxy', 'where'].map((x) => document.querySelector(`[data-cyclical-${x}]`)?.textContent).filter(Boolean).join(' | '));
    const scale = async () => (await words()).split(' | ')[0].split(' · ').pop();
    const inside = async () => /^(GALAXY|SYSTEM)$/.test(await scale());
    for (let k = 0; k < 100 && (await scale()) !== 'COSMOS'; k += 1) await sleep(200);
    // As a visitor goes in: a click on it flies there, and it stands in the middle; a second goes in. Its place is worked out on the page's own web as it is on opening.
    const cell = await cellNow();
    const size = { ...ENV, w: Math.ceil(WIDE / cell), h: Math.ceil(TALL / cell) };
    const web = D.omegaEngine.init(size, VALUES);
    D.omegaEngine.step(web, VALUES, size);
    const p = S.dotAt(web.cosmos, dot, size);
    await page.mouse.move(p.x * cell, p.y * cell);
    await sleep(1200);
    await page.screenshot({ path: path.join(SHOTS, `${kind}-0-the-web.png`) });
    // (As anybody does: looked whether it flies, and clicked again if not. A click sent while the page was busy went by, and the one after it went into nothing.)
    const width = () => page.evaluate(() => /IN VIEW ([\d.,]+)/.exec(document.body.innerText)?.[1] ?? '');
    const whole = await width();
    let clicks = 0;
    for (; clicks < 5 && !(await inside()) && (clicks === 0 || (await width()) === whole); clicks += 1) {
      await page.mouse.move(p.x * cell + 2, p.y * cell + 2);
      await sleep(400);
      await page.mouse.click(p.x * cell, p.y * cell);
      await sleep(3500);
    }
    console.log(`       flown to its galaxy after ${clicks} click${clicks === 1 ? '' : 's'} (${whole} billion light-years in view, then ${await width()})`);
    await page.screenshot({ path: path.join(SHOTS, `${kind}-0-flown-to.png`) });
    for (let n = 0; n < 3 && !(await inside()); n += 1) {
      await page.mouse.click(WIDE / 2, TALL / 2);
      for (let k = 0; k < 40 && !(await inside()); k += 1) await sleep(200);
    }
    // (The first click may have brought it all the way in: the second then marks a star, and the view is still flying there as the FATED mark is clicked.)
    await sleep(2500);
    const seen = async () => {
      // (The sky is drawn in a thread of its own, or on the page itself where that can't be had.)
      for (const place of [...page.workers(), page]) {
        const value = await place.evaluate(() => globalThis.__debaserFatedSeen ?? null).catch(() => null);
        if (value?.list !== undefined) return value;
      }
      return null;
    };
    say((await inside()) && (await seen())?.list.some((x) => x.id === e.id), `into its galaxy, and the page's own list has it (${await words()})`);
    return { page, cell, cellNow, seen, since: () => (Date.now() + clockBy - moment) / 1000 };
  };
  let shots = 0;
  const shot = async (view, name) => {
    const file = path.join(SHOTS, `${kind}-${(shots += 1)}-${name}.png`);
    await view.page.screenshot({ path: file });
    console.log(`       picture: ${path.basename(file)} (${view.since().toFixed(0)} s after its moment)`);
  };
  /** Its mark among those shown, found by its words, and clicked. */
  const mark = async (view) => {
    for (const handle of await view.page.$$('[data-crash-mark]')) {
      const box = await handle.boundingBox();
      if (box === null) continue;
      await view.page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await sleep(250);
      const said = await view.page.evaluate(() => document.querySelector('[data-crash-words]')?.textContent ?? '');
      if (said.includes('SECOND SUN') || said.includes('CAUGHT ') || said.includes('PASSING NOW')) if (said.includes(pick.target)) return { box, handle, said: said.replace(/\n/g, ' / ') };
    }
    return null;
  };
  const sunOf = async (view) => {
    view.cell = await view.cellNow();
    return (await view.seen())?.suns?.find((x) => x.id === e.id) ?? null;
  };
  /** How much light there is on the screen itself round cell `p` (green and blue, of 510: the red x stands there too): what an eye would find, not the sky's word for it. */
  const lightAt = async (view, p) => {
    if (p === null || p === undefined) return 0;
    const clip = { x: Math.max(0, p.x * view.cell - 12), y: Math.max(0, p.y * view.cell - 12), width: 24, height: 24 };
    const { data, info } = await require('sharp')(await view.page.screenshot({ clip })).raw().toBuffer({ resolveWithObject: true });
    let most = 0;
    for (let i = 0; i < data.length; i += info.channels) most = Math.max(most, data[i + 1] + data[i + 2]);
    return most;
  };
  /** The view from its mark has the two suns in the middle of the picture. */
  const atIt = async (view) => {
    const sun = await sunOf(view);
    return sun?.at != null && Math.abs(sun.at.x * view.cell - WIDE / 2) < WIDE * 0.25 && Math.abs(sun.at.y * view.cell - TALL / 2) < TALL * 0.3;
  };
  const inView = (sun, view) => sun !== null && sun.at !== null && sun.at.x > 0 && sun.at.x < WIDE / view.cell && sun.at.y > 0 && sun.at.y < TALL / view.cell;
  const until = async (view, sec) => {
    while (view.since() < sec) await sleep(100);
  };
  const view = await enter(kind === 'pass' ? 75_000 : -150_000);
  // (Its mark may take a moment to come up after the way in: looked for as long as a visitor would.)
  let found = await mark(view);
  for (let k = 0; k < 8 && found === null; k += 1) {
    await sleep(1000);
    found = await mark(view);
  }
  say(found !== null, `its mark: ${found?.said ?? 'none found'}`);
  // (The view drifts out there and the mark with it: clicked where it is now. One coming is not there to be looked for yet: one click.)
  for (let n = 0; n < (kind === 'pass' ? 1 : 4) && found !== null; n += 1) {
    const box = (await found.handle.boundingBox().catch(() => null)) ?? (await mark(view))?.box ?? null;
    if (box !== null) await view.page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await sleep(3500);
    if (kind === 'pass') break;
    const there = await atIt(view);
    if (there) {
      console.log(`       at its system after ${n + 1} click${n === 0 ? '' : 's'} on the mark (a dot is ${view.cell} pixels)`);
      break;
    }
    if (n === 3) say(false, 'a click on its mark goes there');
  }
  await view.page.mouse.move(40, TALL - 40);
  if (kind === 'pass') {
    say(view.since() < 0, `the mark was there before it came (${(-view.since()).toFixed(0)} s)`);
    let [last, step, kept, looks] = [0, 0, 0, 0];
    const missed = [];
    const at2 = [15, 40, 90, 140, 170];
    while (view.since() < 176) {
      const sun = await sunOf(view);
      if (sun !== null) {
        step = Math.max(step, Math.abs(sun.light - last));
        last = sun.light;
        if (view.since() > 12) {
          [looks, kept] = [looks + 1, kept + (inView(sun, view) ? 1 : 0)];
          if (!inView(sun, view)) missed.push(`${view.since().toFixed(0)}s ${sun.at === null ? 'behind' : `${sun.at.x.toFixed(0)},${sun.at.y.toFixed(0)}`} light ${sun.light.toFixed(2)}`);
        }
      }
      if (at2.length > 0 && view.since() > at2[0]) {
        if (at2[0] === 90) {
          const here = await sunOf(view);
          const [its, hosts] = [await lightAt(view, here?.at), await lightAt(view, here?.host)];
          say(its > 150 && hosts > 150, `both suns can be seen there (light ${its} and ${hosts} of 510)`);
        }
        await shot(view, `at-${at2.shift()}`);
      }
      await sleep(250);
    }
    say(step > 0 && step < 0.12, `it brightens and fades, never switched on (${step.toFixed(3)} at most between two looks)`);
    say(looks > 50 && kept >= looks * 0.98, `the view from its mark keeps it in the picture through the whole of it (${kept} of ${looks} looks${missed.length > 0 ? `; missed at ${missed[0]} to ${missed[missed.length - 1]}` : ''})`);
    await until(view, 186);
    say((await sunOf(view)) === null, 'and it is gone after its three minutes');
    await shot(view, 'after');
  } else {
    await sleep(4000);
    const again = await mark(view);
    await view.page.mouse.move(40, TALL - 40);
    await sleep(600);
    say(/CAUGHT \d+ MIN AGO · (LEAVES|SINKS) IN \d+|IT STAYS/.test(again?.said ?? ''), `its words: ${again?.said}`);
    await shot(view, 'held-by-its-sun');
    const sun = await sunOf(view);
    say(inView(sun, view), `the view from its mark has it (${JSON.stringify(sun?.at)})`);
    const [its, hosts] = [await lightAt(view, sun?.at), await lightAt(view, sun?.host)];
    say(its > 150 && hosts > 150, `both suns can be seen there (light ${its} and ${hosts} of 510)`);
    if (inView(sun, view)) {
      const [x, y] = [sun.at.x * view.cell, sun.at.y * view.cell];
      // (Out is away from the sun it goes round, where that is drawn: toward it, it is held on its own orbit, as it must be.)
      const from = sun.host ?? { x: WIDE / view.cell / 2, y: TALL / view.cell / 2 };
      const [mx, my] = [(sun.at.x - from.x) * view.cell, (sun.at.y - from.y) * view.cell];
      console.log(`       it is drawn at ${sun.at.x.toFixed(0)}, ${sun.at.y.toFixed(0)}, its host at ${from.x.toFixed(0)}, ${from.y.toFixed(0)}, in a picture of ${(WIDE / view.cell).toFixed(0)} by ${(TALL / view.cell).toFixed(0)}`);
      const far = Math.hypot(mx, my) || 1;
      await view.page.mouse.move(x, y);
      await view.page.mouse.down();
      await sleep(300);
      say((await sunOf(view))?.held === true, 'a press takes hold of it');
      for (let k = 1; k <= 20; k += 1) {
        await view.page.mouse.move(x + (mx / far) * 12 * k, y + (my / far) * 12 * k);
        await sleep(60);
        if (k % 4 === 0) {
          const now = await sunOf(view);
          const under = await view.page.evaluate(([px, py]) => { const el = document.elementFromPoint(px, py); return el === null ? 'nothing' : `${el.tagName} ${el.className || el.id || Object.keys(el.dataset)[0] || ''}`.trim().slice(0, 60); }, [x + (mx / far) * 12 * k, y + (my / far) * 12 * k]);
          console.log(`       pulled ${12 * k} px (a dot is ${view.cell}): ${now === null ? 'not there' : `held ${now.held}, ${now.far.toFixed(2)} of its orbit, ${now.doing}, at ${now.at === null ? 'behind' : `${now.at.x.toFixed(0)}, ${now.at.y.toFixed(0)}`}`}; under the hand: ${under}`);
        }
      }
      await sleep(1500);
      const pulled = await sunOf(view);
      say(pulled !== null && pulled.far > 1.1, `it follows the hand out (${pulled?.far.toFixed(2)} of its orbit)`);
      await shot(view, 'pulled-out');
      await view.page.mouse.up();
      await sleep(1500);
      const gone = await view.seen();
      say(gone.stopped.some(([id]) => id === e.id), 'let go outside its orbit, it is stopped');
      await shot(view, 'leaving');
      await sleep(92_000);
      say((await sunOf(view)) === null, 'and it has left');
      await view.page.close();
      const later = await enter(-(view.since() * 1000 + 15_000));
      await sleep(2500);
      const kept = await later.seen();
      say(kept.stopped.some(([id]) => id === e.id) && !kept.suns.some((s) => s.id === e.id), 'the page loaded again, it is still stopped and not there');
      await shot(later, 'after-a-reload');
    }
  }
  say(errors.length === 0, `no errors on the page${errors.length > 0 ? `: ${errors.join(' | ')}` : ''}`);
  await context.close();
}

(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--no-first-run', '--hide-scrollbars', '--use-angle=swiftshader'] });
  try {
    const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1] : null;
    for (const kind of ['pass', 'caught']) if (only === null || only === kind) await drive(browser, kind).catch((error) => say(false, `${kind}: stopped: ${error?.message ?? error}`));
  } finally {
    await browser.close();
  }
  console.log(bad === 0 ? '\ndrive-omega-second-suns: ok' : `\ndrive-omega-second-suns: ${bad} BAD`);
  process.exit(bad === 0 ? 0 : 1);
})();
