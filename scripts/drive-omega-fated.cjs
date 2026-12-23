#!/usr/bin/env node
/**
 * FATED CRASHES F5, the film and the check (I:\DEBASER\sessions\thinkers\OMEGA-STRUCTURE\FATED-CRASHES.md): "a seeded galaxy
 * whose clock is set a minute before a comet, a ring and a fall in turn; film each from the far view (the mark), then close.
 * The picture's time with fate on and off differs by under 0.3 ms."
 *
 *   node Temp/run-mock-drive.cjs scripts/drive-omega-fated.cjs [--sheet <out.png>]
 *
 * The galaxy is HOME (the one Luke rolls into first; "HOME gets every kind"). Its fated list is worked out here by the engine's
 * own code on the same clock as the page; for each kind the cycle and moment are chosen where HOME has one (a fall is rare in
 * HOME: only in its dot's fading stretch, so the cycles ahead are searched for one). For each: the page is opened two minutes
 * before it, the wheel rolls into HOME, and at the far view the red mark is found (its words on hover); then the wheel rolls in
 * over the mark, the moment passes close up, the wheel rolls back out, and the mark is purple. Pictures at each step, one
 * sheet of them all. Before the browser, here: the cost of fate in a frame (every FATED call timed, in HOME with its list
 * playing), and the whole frame with fate on and off, side by side. Nothing reaches the live database.
 */
process.env.NEXT_PUBLIC_OMEGA_HOME = 'on'; // HOME is switched off on the site (home-switch.ts): held here as it is with the switch on
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'Temp', 'omega-fated-out');
const SHOTS = path.join(ROOT, 'Temp', 'browse', 'omega-fated');
const arg = (name, fallback) => {
  const at = process.argv.indexOf(name);
  return at >= 0 && process.argv[at + 1] !== undefined ? process.argv[at + 1] : fallback;
};
const BASE = arg('--base', null);
const SHEET = arg('--sheet', path.join(SHOTS, 'omega-fated-sheet.png'));
// --choose: only print what would be filmed (no browser, no timing).
const CHOOSE = process.argv.includes('--choose');
if (BASE === null && !CHOOSE) {
  console.error('drive-omega-fated: run it as `node Temp/run-mock-drive.cjs scripts/drive-omega-fated.cjs`');
  process.exit(2);
}
setTimeout(() => {
  console.error('drive-omega-fated: stopped at its 20-minute limit');
  process.exit(3);
}, 20 * 60_000).unref();

fs.mkdirSync(SHOTS, { recursive: true });
execFileSync(
  process.execPath,
  [
    path.join(ROOT, 'node_modules', 'typescript', 'bin', 'tsc'), 'app/lib/backdrops/cyclical/dive.ts', 'app/lib/backdrops/cyclical/def.ts', 'app/lib/backdrops/engine.ts',
    '--outDir', OUT, '--rootDir', 'app/lib', '--module', 'commonjs', '--target', 'es2020', '--lib', 'es2023,dom,dom.iterable', '--skipLibCheck', '--strict', '--types', 'node',
  ],
  { cwd: ROOT, stdio: 'inherit' },
);
const at = (file) => require(path.join(OUT, 'backdrops', 'cyclical', `${file}.js`));
const S = at('sim');
const C = at('cycle');
const D = at('dive');
const G = at('galaxies');
const F = at('fated');
const H = at('fated-hookup');
const { CYCLICAL_DEF } = at('def');
const K = require(path.join(OUT, 'backdrops', 'knobs.js'));
const E = require(path.join(OUT, 'backdrops', 'engine.js'));
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');

const VALUES = { ...CYCLICAL_DEF.defaults, detail: 'high' };
const CELL = 3;
const [WIDE, TALL] = [1920, 1080];
const CYCLE_MS = 60 * 60_000;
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

/** The cosmos as the page has it at the clock now set: the engine's own code, the same rolls (drive-omega-swallowed's way). */
function copyOfCosmos() {
  const env = { w: Math.ceil(WIDE / CELL), h: Math.ceil(TALL / CELL), pointer: null, solids: [], random: Math.random };
  const state = S.cyclicalEngine.init(env, VALUES);
  return {
    env,
    state,
    still() {
      S.cyclicalEngine.step(state, VALUES, env);
      state.root.cam = { ...state.root.camTo };
    },
    where: (i) => S.dotAt(state, i, env),
    z: () => state.root.camTo.z,
    roll: (p, action) => S.cyclicalEngine.action(state, action, VALUES, { ...env, pointer: { ...p, down: false } }),
  };
}

/** HOME entered by OMEGA's own code at cycle `n`, 30% in: its dot, the galaxy (its systems) and its whole fated list. */
function homeAt(n, share = 0.3) {
  clockBy = C.CYCLE_EPOCH + (n + share) * CYCLE_MS - Date.now();
  const env = { w: 228, h: 128, pointer: null, solids: [], random: Math.random, ground: 0 };
  const v = K.parseValues(CYCLICAL_DEF, { twinkle: 0, crowd: 0 });
  const state = D.omegaEngine.init(env, v);
  D.omegaEngine.step(state, v, env);
  const { matter } = state.cosmos.cycle;
  let dot = -1;
  for (let i = 0; i < matter.n && dot < 0; i += 1) if (state.cosmos.rails.matterIn[i] !== 1 && G.galaxySeed(state.cosmos.u, state.cosmos.n, matter, i) === G.HOME_SEED) dot = i;
  if (dot < 0) return null;
  D.dive(state, dot, v, env);
  for (let k = 0; k < 900 && state.rung !== 'galaxy'; k += 1) D.omegaEngine.step(state, v, env);
  D.omegaEngine.step(state, v, env);
  const live = H.FATED_OF.get(state.galaxy);
  return live === undefined ? null : { n, dot, systems: state.galaxy.systems, list: F.cappedOf(live.all, 60) };
}

/** Whether HOME's dot is free to roll into from two minutes before `at` (ms) to it: at some moments it is inside another. */
const homeFreeAt = (at) => [120_000, 90_000, 60_000, 30_000, 0].every((before) => homeFreeOnce(at - before));

function homeFreeOnce(at) {
  clockBy = at - Date.now();
  const env = { w: 228, h: 128, pointer: null, solids: [], random: Math.random, ground: 0 };
  const v = K.parseValues(CYCLICAL_DEF, { twinkle: 0, crowd: 0 });
  const state = D.omegaEngine.init(env, v);
  D.omegaEngine.step(state, v, env);
  const { matter } = state.cosmos.cycle;
  for (let i = 0; i < matter.n; i += 1) if (state.cosmos.rails.matterIn[i] !== 1 && G.galaxySeed(state.cosmos.u, state.cosmos.n, matter, i) === G.HOME_SEED) return true;
  return false;
}

/** The three to film: a comet into a planet, a ring, a fall; each at least 12 minutes into its cycle (so a page loads before). */
function choose() {
  const first = C.cycleAt(Date.now(), 60).n + 1;
  const want = { comet: (e) => e.kind === 'comet' && e.planet >= 0, ring: (e) => e.kind === 'ring', fall: (e) => e.kind === 'fall' };
  const found = {};
  for (let n = first; n < first + 40 && Object.keys(found).length < 3; n += 1) {
    const home = homeAt(n);
    if (home === null) continue;
    for (const [kind, test] of Object.entries(want)) {
      if (found[kind] !== undefined) continue;
      const e = home.list.find((x) => test(x) && x.at > 0.2 && x.at < 0.95 && homeFreeAt(C.CYCLE_EPOCH + (n + x.at) * CYCLE_MS) && (homeAt(n, x.at - 2 / 60)?.list ?? []).some((y) => y.id === x.id));
      if (e !== undefined) found[kind] = { kind, n, event: e, target: F.targetWords(e, home.systems), at: C.CYCLE_EPOCH + (n + e.at) * CYCLE_MS };
    }
  }
  return found;
}

/** Fate's own cost in a frame: every FATED call OMEGA makes, timed, in HOME with its list playing; and the frame with it off. */
function frameCost(pick) {
  const env = { w: Math.ceil(WIDE / CELL), h: Math.ceil(TALL / CELL), pointer: null, solids: [], random: Math.random, ground: 0 };
  const v = K.parseValues(CYCLICAL_DEF, { ...VALUES });
  const palette = Object.fromEntries(E.DYES.map((name, k) => [name, E.pixel((k * 97 + 20) % 256, (k * 57 + 140) % 256, (k * 151 + 60) % 256)]));
  let spent = 0;
  const names = ['fatedOmega', 'fatedBefore', 'fatedAfter', 'fatedPressAt', 'fatedHolding', 'fatedCandidates', 'drawFated'];
  for (const name of names) {
    const real = H[name];
    H[name] = (...a) => {
      const t = performance.now();
      try {
        return real(...a);
      } finally {
        spent += performance.now() - t;
      }
    };
  }
  // The clock 40 s before the comet, going on a frame at a time.
  let ms = pick.at - 40_000;
  clockBy = 0;
  S.CYCLICAL_CLOCK.now = () => ms;
  const make = (on) => {
    F.FATED.on = on;
    const state = D.omegaEngine.init(env, v);
    D.omegaEngine.step(state, v, env);
    const { matter } = state.cosmos.cycle;
    let dot = -1;
    for (let i = 0; i < matter.n && dot < 0; i += 1) if (state.cosmos.rails.matterIn[i] !== 1 && G.galaxySeed(state.cosmos.u, state.cosmos.n, matter, i) === G.HOME_SEED) dot = i;
    if (dot < 0) throw new Error(`HOME's dot not found at ${new Date(ms).toISOString()} (cycle ${state.cosmos.n})`);
    D.dive(state, dot, v, env);
    for (let k = 0; k < 900 && state.rung !== 'galaxy'; k += 1) D.omegaEngine.step(state, v, env);
    return state;
  };
  const on = make(true);
  const off = make(false);
  F.FATED.on = true;
  const px = new Uint32Array(env.w * env.h);
  const frame = (state) => {
    const t = performance.now();
    D.omegaEngine.step(state, v, env);
    D.omegaEngine.render(state, v, px, palette, env);
    D.omegaEngine.marks(state);
    return performance.now() - t;
  };
  const [fate, whole] = [[], { on: [], off: [] }];
  for (let k = 0; k < 360; k += 1) {
    ms += 1000 / 60;
    spent = 0;
    const t = frame(on);
    if (k >= 60) {
      fate.push(spent);
      whole.on.push(t);
      whole.off.push(frame(off));
    } else frame(off);
  }
  const median = (list) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];
  const p95 = (list) => [...list].sort((a, b) => a - b)[Math.floor(list.length * 0.95)];
  const live = H.FATED_OF.get(on.galaxy);
  console.log(`\nTHE COST OF FATE in a frame (${env.w} x ${env.h} cells, HOME, ${live === undefined ? 0 : live.events.length} events playing, 300 frames from 40 s before ${pick.target})`);
  console.log(`  every FATED call: median ${median(fate).toFixed(3)} ms, 95th ${p95(fate).toFixed(3)} ms`);
  console.log(`  the whole frame: fate on median ${median(whole.on).toFixed(2)} ms, off ${median(whole.off).toFixed(2)} ms (the two side by side; their gap is mostly the machine's noise)`);
  say(median(fate) < 0.3, `fate's own time in a frame is under 0.3 ms (median ${median(fate).toFixed(3)} ms)`);
  S.CYCLICAL_CLOCK.now = () => Date.now() + clockBy;
  return { fate: median(fate), on: median(whole.on), off: median(whole.off) };
}

function overhear() {
  window.__drawn = 0;
  const Real = window.Worker;
  window.Worker = class extends Real {
    constructor(...args) {
      super(...args);
      this.addEventListener('message', (event) => {
        if (event.data?.type === 'drawn') window.__drawn += 1;
      });
    }
  };
}

const cards = [];
async function film(browser, pick) {
  console.log(`\n${pick.kind.toUpperCase()}: cycle ${pick.n}, ${(pick.event.at * 60).toFixed(2)} minutes in: ${pick.target}`);
  // A ring is come into as its moon starts to sink (five minutes before), so the hand takes it while its orbit is still wide and slow.
  clockBy = pick.at - (pick.kind === 'ring' ? 285_000 : 120_000) - Date.now();
  const cosmos = copyOfCosmos();
  const context = await browser.newContext({ viewport: { width: WIDE, height: TALL } });
  await context.addInitScript(() => {
    localStorage.setItem('debaser.site.backdrop.v3', 'cyclical');
    localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify({ detail: 'high' }));
  });
  await context.addInitScript(shiftClock, clockBy);
  await context.addInitScript(overhear);
  await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  page.on('worker', (worker) =>
    worker
      .evaluate(shiftClock, clockBy)
      // F5's drive window in the sky's thread (fated-hookup.ts): where the comet and the sinking bodies are.
      .then(() => worker.evaluate(() => void (globalThis.__debaserFatedSeen = {})))
      .catch(() => {}),
  );
  const seen = async () => {
    for (const worker of page.workers()) {
      const value = await worker.evaluate(() => globalThis.__debaserFatedSeen ?? null).catch(() => null);
      if (value !== null && value.bodies !== undefined) return value;
    }
    return { comet: null, bodies: [], held: null, stopped: [] };
  };
  const stoppedHere = async () => (await seen()).stopped.some(([id]) => id === pick.event.id);
  const left = () => (pick.at - (Date.now() + clockBy)) / 1000;
  const until = async (s) => {
    while (left() > s) await sleep(100);
  };
  const shot = async (name, lines) => {
    const file = path.join(SHOTS, `${pick.kind}-${String(cards.filter((c) => c.kind === pick.kind).length + 1)}-${name}.png`);
    await page.screenshot({ path: file });
    cards.push({ kind: pick.kind, file, lines: [`${pick.kind.toUpperCase()} · ${name}`, ...lines] });
    console.log(`       picture: ${path.basename(file)} (${left().toFixed(1)} s before it)`);
  };
  const words = () => page.evaluate(() => ['title', 'galaxy', 'where'].map((n) => document.querySelector(`[data-cyclical-${n}]`)?.textContent).filter(Boolean).join(' | '));
  const scale = async () => (await words()).split(' | ')[0].split(' · ').pop();
  /** The FATED mark for this event: each mark hovered until its words name it. */
  const mark = async () => {
    const all = await page.$$('[data-crash-mark]');
    for (const handle of all) {
      const box = await handle.boundingBox();
      if (box === null) continue;
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await sleep(250);
      const said = await page.evaluate(() => document.querySelector('[data-crash-words]')?.textContent ?? '');
      const kind = await handle.getAttribute('data-crash-mark');
      if (said.startsWith('FATED') && said.includes(pick.target)) return { box, said: said.replace(/\n/g, ' / '), kind, count: all.length };
    }
    return { box: null, said: '', kind: null, count: all.length };
  };
  try {
    await page.goto(`${BASE}/forum`, { waitUntil: 'load', timeout: 180000 });
    await page.waitForSelector('.backdrop-canvas', { timeout: 60000 });
    await page.waitForFunction(() => document.documentElement.getAttribute('data-gate') !== 'up', null, { timeout: 60000 }).catch(() => {});
    await page.evaluate(() => document.documentElement.setAttribute('data-site-hidden', 'on'));
    await page.mouse.move(WIDE / 2, TALL / 2);
    await sleep(3000);
    // Into HOME, the wheel over its dot (the copy here rolls with it).
    cosmos.still();
    const { matter } = cosmos.state.cycle;
    let dot = -1;
    for (let i = 0; i < matter.n && dot < 0; i += 1) if (cosmos.state.rails.matterIn[i] !== 1 && G.galaxySeed(cosmos.state.u, cosmos.state.n, matter, i) === G.HOME_SEED) dot = i;
    const rollIn = async () => {
      cosmos.still();
      const p = cosmos.where(dot);
      await page.mouse.move(p.x * CELL, p.y * CELL);
      const was = await page.evaluate(() => window.__drawn);
      await page.waitForFunction((k) => window.__drawn >= k + 3, was, { polling: 30, timeout: 10000 });
      await page.mouse.wheel(0, -100);
      cosmos.roll(p, 'wheel-in');
      await sleep(60);
    };
    while (cosmos.z() < S.ZOOM.most * 0.999) await rollIn();
    for (let k = 0; k < 4 && (await scale()) === 'COSMOS'; k += 1) {
      await rollIn();
      await sleep(2200);
    }
    say((await scale()) !== 'COSMOS', `into HOME: ${await words()} (${left().toFixed(0)} s before it)`);
    await page.mouse.move(WIDE / 2, TALL / 2);
    // The page's own list, as it plays: at some moments it is not the one worked out here (HOME's galaxy as the page made it
    // differs; a note for F1). The comet filmed is then the page's next one into a planet at least 50 s off.
    if (pick.kind === 'comet') {
      const w = await seen();
      const now = Date.now() + clockBy;
      const next = (w.list ?? [])
        .filter((e) => e.kind === 'comet' && e.planet >= 0)
        .map((e) => ({ e, ms: now + (e.at - w.s) * w.minutes * 60_000 }))
        .filter((x) => x.ms - now > 50_000)
        .sort((a, b) => a.ms - b.ms)[0];
      if (next !== undefined && (next.e.target !== pick.target || Math.abs(next.ms - pick.at) > 2000)) {
        console.log(`       the page's own list differs from the one worked out here: filming its next comet, ${next.e.target}, ${((next.ms - now) / 1000).toFixed(0)} s off`);
        Object.assign(pick, { event: { ...pick.event, ...next.e }, at: next.ms, target: next.e.target });
      } else if (next === undefined) console.log(`       the page's own list has no comet into a planet 50 s or more off (${(w.list ?? []).length} events)`);
    }
    // (A ring's red mark is not read here: it is come into minutes early. The comet's and the fall's read theirs.)
    if (pick.kind !== 'ring') await until(45);
    const red = pick.kind === 'ring' ? { box: null, said: '', kind: '', count: 0 } : await mark();
    if (pick.kind !== 'ring') say(red.kind === 'soon' && /^FATED · IN 0:[34]\d/.test(red.said), `a red mark at the far view, its words: ${red.said || `none of the ${red.count} marks`}`);
    if (pick.kind !== 'ring') await shot('far-red', [red.said]);
    // Where a press reaches the sky: clear of the edges, the readout and the dock and player bar along the bottom. A comet's
    // place: where the sandbox last drew it (which its grab reads), failing that where the drive window projects it.
    const sky = (p) => p !== null && p.x > 140 / CELL && p.x < WIDE / CELL - 20 && p.y > 20 && p.y < 820 / CELL;
    const on = (c) => (c === null ? null : (c.drawn ?? c.at));
    // Luke, 2026-12-12 (b): the comet's red mark clicked (X3): the camera flies to it and follows the comet in once it flies.
    // Its run on the screen measured from then: two looks 80 ms apart, about four times a second, from 36 to 22 s before.
    if (pick.kind === 'comet') {
      say(red.box !== null, 'the red mark clicked');
      if (red.box !== null) await page.mouse.click(red.box.x + red.box.width / 2, red.box.y + red.box.height / 2);
      await page.mouse.move(60, TALL / 2);
      await until(36);
      const pace = [];
      let looks = 0;
      while (left() > 22) {
        looks += 1;
        const now = await seen();
        // (What the drive sees each few looks: its system near or not, the comet flown or not, where it is on the screen.)
        if (looks % 8 === 1) console.log(`       ${left().toFixed(1)} s: ${await scale()}, its system ${(now.near ?? []).includes(pick.event.system) ? 'near' : 'NOT near'}, ${(now.flown ?? []).includes(pick.event.id) ? 'flown' : 'not flown'}, the comet ${now.comet === null ? 'none' : JSON.stringify(on(now.comet))}`);
        const a = on(now.comet);
        const t0 = Date.now();
        await sleep(80);
        const b = on((await seen()).comet);
        const t1 = Date.now();
        if (sky(a) && sky(b)) pace.push((Math.hypot(b.x - a.x, b.y - a.y) * 1000) / (t1 - t0));
        await sleep(170);
      }
      pace.sort((x, y) => x - y);
      const at = (q) => (pace.length === 0 ? Infinity : pace[Math.min(pace.length - 1, Math.floor(q * pace.length))]);
      const paceWords = `${pace.length} of ${looks} looks in sight: median ${at(0.5).toFixed(1)}, 95th ${at(0.95).toFixed(1)}, most ${(pace[pace.length - 1] ?? Infinity).toFixed(1)} cells a second (a cell ${CELL} px)`;
      say(pace.length >= looks * 0.8, `after the click the camera holds the comet in sight as it comes: ${pace.length} of ${looks} looks`);
      say(at(0.5) <= 15 && at(0.95) <= 30, `and it crosses the screen slowly enough to take by hand: ${paceWords}`);
      await shot('mark-clicked', [`its red mark clicked: the camera follows the comet in; ${paceWords}`]);
    }
    // Close: the wheel rolled in over the mark's body until it is landed on (the road lands on what is under the pointer).
    // A mark takes the wheel and the press over it (CanvasBackdrop's `onBare`; reported to CRASH MARKS), so while the hand
    // works here the marks are hidden from the pointer (visibility only: their places are still read), shown again after.
    const px = (p) => ({ x: p.x * CELL, y: p.y * CELL });
    const marksOff = await page.addStyleTag({ content: '.crash-mark { visibility: hidden !important; }' });
    let aim = red.box === null ? { x: WIDE / 2, y: TALL / 2 } : { x: red.box.x + red.box.width / 2, y: red.box.y + red.box.height / 2 };
    const body = async () => (await seen()).bodies.find((b) => b.id === pick.event.id) ?? null;
    const near = async () => {
      let best = null;
      for (const handle of await page.$$('[data-crash-mark="soon"]')) {
        const box = await handle.boundingBox();
        if (box === null) continue;
        const p = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
        if (best === null || Math.hypot(p.x - aim.x, p.y - aim.y) < Math.hypot(best.x - aim.x, best.y - aim.y)) best = p;
      }
      return best;
    };
    const onScreen = (p) => p !== null && p.x > 4 && p.y > 4 && p.x < WIDE / CELL - 4 && p.y < TALL / CELL - 30;
    // Rolled in over the planet (a ring: its moon's planet; a fall, a comet: the planet itself) until the visit lands on it, then
    // on in while a moon is still too near its planet to take (under 40 px) or the comet is not yet in sight. Landed on another
    // planet: three rolls back out, and on.
    const e = pick.event;
    let rolls = 0;
    let past = 0;
    // (Not for the comet: it is come to by its mark's click, above.)
    for (; pick.kind !== 'comet' && rolls < 90; rolls += 1) {
      const now = await seen();
      const b = now.bodies.find((x) => x.id === e.id) ?? null;
      const visit = now.visit ?? null;
      const landed = visit !== null && visit.system === e.system && visit.planet === e.planet;
      if (landed) {
        past += 1;
        const apart = b !== null && b.at !== null && b.parent !== null ? Math.hypot(b.at.x - b.parent.x, b.at.y - b.parent.y) * CELL : 0;
        if (pick.kind === 'fall' || (pick.kind === 'ring' && apart > 40) || (pick.kind === 'comet' && (past > 2 || onScreen(now.comet?.at ?? null))) || past > 12) break;
      } else if (visit !== null && visit.planet >= 0) {
        for (let k = 0; k < 3; k += 1) {
          await page.mouse.wheel(0, 100);
          await sleep(320);
        }
      }
      const planetAt = b === null ? null : pick.kind === 'ring' ? b.parent : b.at;
      aim = planetAt !== null && onScreen(planetAt) ? px(planetAt) : ((await near()) ?? aim);
      await page.mouse.move(aim.x, aim.y);
      await sleep(80);
      await page.mouse.wheel(0, -100);
      await sleep(320);
    }
    if (pick.kind !== 'comet') {
      await sleep(1500);
      const b0 = await body();
      console.log(`       rolled in ${rolls} times: ${await scale()}${b0 === null ? '' : `, its system ${b0.whole ? 'whole' : 'NOT whole'}, ${b0.at === null || b0.parent === null ? '-' : Math.round(Math.hypot(b0.at.x - b0.parent.x, b0.at.y - b0.parent.y) * CELL)} px from what it circles`}`);
      await shot('close-before', [await words()]);
    }
    // The hand on a moving body: two looks 80 ms apart give its run on the screen, the hand is put where it will be after the
    // press's own delay (unknown, and slower on SERVER's software drawing: a few delays tried in turn), pressed, and `taken`
    // asked. A miss is let go and tried again (on to `end` seconds before). Too fast (over 150 cells a second): waited out.
    // Holds the press when it takes (the caller drags and lets go); returns where it pressed, or null.
    const grab = async ({ where, ok, shift, taken, end }) => {
      const LAGS = [0.08, 0.04, 0.12, 0.16, 0.02, 0.2];
      for (let tries = 0; tries < 30 && left() > end; ) {
        const a = await where();
        if (a === null || !ok(a)) {
          await sleep(60);
          continue;
        }
        const t0 = Date.now();
        await sleep(80);
        const b = await where();
        const t1 = Date.now();
        if (b === null || !ok(b)) continue;
        const [vx, vy] = [((b.x - a.x) * 1000) / (t1 - t0), ((b.y - a.y) * 1000) / (t1 - t0)];
        const lead = (Date.now() - t1) / 1000 + LAGS[tries % LAGS.length];
        const at = { x: b.x + vx * lead, y: b.y + vy * lead };
        if (Math.hypot(vx, vy) > 150 || !ok(at)) {
          await sleep(60);
          continue;
        }
        tries += 1;
        const p = px(at);
        if (shift) await page.keyboard.down('Shift');
        await page.mouse.move(p.x, p.y);
        await page.mouse.down();
        await sleep(120);
        const took = await taken();
        console.log(`       try ${tries} at ${left().toFixed(1)} s: going ${Math.round(Math.hypot(vx, vy))} cells a second, led ${(lead * 1000).toFixed(0)} ms, ${took ? 'taken' : 'missed'}`);
        if (took) return { p };
        await page.mouse.up();
        if (shift) await page.keyboard.up('Shift');
        await sleep(400);
      }
      return null;
    };
    if (pick.kind === 'comet') {
      // The comet caught by the hand as it comes (the sandbox's own grab), dragged aside, let go: a PLAIN press (Luke,
      // 2026-12-12, "Yes, plain press": a FATED comet is taken as a sinking moon is; every other body still needs SHIFT). The
      // camera is on it from its mark's click; the hand is put a little ahead of it on its way and pressed as it arrives there.
      const got = await grab({ where: async () => on((await seen()).comet), ok: sky, shift: false, taken: async () => (await seen()).comet === null, end: 3 });
      // "Stay on the comet" (Luke, 2026-12-12): what the drive sees about every 100 ms: the comet where it is drawn (cells), the
      // hand (cells), the camera, whether the camera is on it.
      const watch = async (ms, hand) => {
        const out = [];
        const t0 = Date.now();
        while (Date.now() - t0 < ms) {
          const now = await seen();
          out.push({ t: (Date.now() - t0) / 1000, c: now.kept ?? null, hand: hand(), cam: now.cam ?? null, follow: now.follow === true });
          await sleep(100);
        }
        return out;
      };
      // Screen speeds (cells a second) between looks both in sight, and the camera's most move from its first look.
      const speeds = (list, get) => list.slice(1).flatMap((s, i) => (get(s) !== null && get(list[i]) !== null && s.t > list[i].t ? [Math.hypot(get(s).x - get(list[i]).x, get(s).y - get(list[i]).y) / (s.t - list[i].t)] : []));
      const camMoved = (list) => {
        const cams = list.map((s) => s.cam).filter((c) => c !== null);
        return cams.length === 0 ? Infinity : Math.max(...cams.map((c) => Math.max(Math.hypot(c[0] - cams[0][0], c[1] - cams[0][1], c[2] - cams[0][2]), 1000 * Math.abs(c[3] - cams[0][3]), 1000 * Math.abs(c[4] - cams[0][4]))));
      };
      const median = (list) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];
      const words = (list) => (list.length === 0 ? 'none' : `median ${median(list).toFixed(1)}, most ${Math.max(...list).toFixed(1)}`);
      if (got !== null) {
        let hand = { x: got.p.x / CELL, y: got.p.y / CELL };
        const pulled = [];
        for (let k = 1; k <= 8; k += 1) {
          await page.mouse.move(got.p.x + k * 14, got.p.y - k * 10);
          hand = { x: (got.p.x + k * 14) / CELL, y: (got.p.y - k * 10) / CELL };
          await sleep(60);
          const now = await seen();
          pulled.push({ t: k * 0.06, c: now.kept ?? null, hand, cam: now.cam ?? null, follow: now.follow === true });
        }
        await shot('comet-grabbed', [`a plain press (no SHIFT) on the comet ${left().toFixed(0)} s before; pulled aside, its guidance ended`]);
        // Held 3 s with the hand still, then let go and watched 3 s.
        const held = await watch(3000, () => hand);
        await page.mouse.up();
        const freed = await watch(3000, () => hand);
        await shot('comet-followed', ['"Stay on the comet": held 3 s, let go, 3 s on: the camera on it']);
        const under = [...pulled.slice(2), ...held].filter((s) => s.c !== null).map((s) => Math.hypot(s.c.x - s.hand.x, s.c.y - s.hand.y));
        const handPace = speeds([...pulled, ...held], (s) => s.hand);
        const heldPace = speeds(held, (s) => s.c);
        const freePace = speeds(freed, (s) => s.c);
        const start = freed.find((s) => s.c !== null)?.c ?? null;
        const wander = freed.filter((s) => s.c !== null && start !== null).map((s) => Math.hypot(s.c.x - start.x, s.c.y - start.y));
        const inView = freed.filter((s) => s.c !== null && s.c.x > 0 && s.c.y > 0 && s.c.x < WIDE / CELL && s.c.y < TALL / CELL).length;
        console.log(`       held: the camera moved ${camMoved([...pulled, ...held]).toExponential(1)} (units; turns in thousandths); the comet from the hand ${words(under)} cells; the hand ${words(handPace)}, the comet ${words(heldPace)} cells a second`);
        console.log(`       let go: the camera ${freed.filter((s) => s.follow).length}/${freed.length} looks on it, the comet in view ${inView}/${freed.length}, ${words(freePace)} cells a second, at most ${wander.length === 0 ? 'n/a' : Math.max(...wander).toFixed(1)} cells from where it was let go`);
        say(held.every((s) => s.follow) && camMoved([...pulled, ...held]) < 1e-3, `held, the camera stays put on the comet (moved ${camMoved([...pulled, ...held]).toExponential(1)}), and the hand's moves don't move the view`);
        say(under.length >= 25 && median(under) <= 3 && Math.max(...under) <= 6, `held, the comet stays under the pointer: ${under.length} looks, ${words(under)} cells from it (the hand: ${words(handPace)} cells a second; the comet held still: ${words(heldPace)})`);
        say(freed.filter((s) => s.follow).length >= freed.length * 0.9 && inView >= freed.length * 0.9, `let go, the camera stays on it: on ${freed.filter((s) => s.follow).length}/${freed.length} looks, in view ${inView}/${freed.length}`);
        say(freePace.length >= 20 && median(freePace) <= 3 && wander.length > 0 && Math.max(...wander) <= 10, `let go, it keeps a steady place on the screen: ${words(freePace)} cells a second, at most ${wander.length === 0 ? 'n/a' : Math.max(...wander).toFixed(1)} cells from where it was let go`);
      }
      say(got !== null, `a plain press (no SHIFT) takes the comet, and it is turned aside: ${got !== null ? 'its guidance ended' : 'never taken'}`);
    } else if (pick.kind === 'ring') {
      // The sinking moon taken by the hand and pulled back out past its old orbit, then let go.
      // Pressed when the moon is clear of its planet's disc and before it (its orbit seen from the side passes behind).
      const clear = (x) => x !== null && x.at !== null && x.parent !== null && x.front && onScreen(x.at) && Math.hypot(x.at.x - x.parent.x, x.at.y - x.parent.y) > x.reach + 3;
      const got = await grab({
        where: async () => {
          const x = await body();
          return clear(x) ? x.at : null;
        },
        ok: (p) => onScreen(p) && p.x > 140 / CELL && p.y < 820 / CELL,
        shift: false,
        taken: async () => (await seen()).held === pick.event.id,
        end: 40,
      });
      const b = await body();
      console.log(`       the moon ${got === null ? 'NOT taken' : 'taken'} at ${left().toFixed(0)} s before, its orbit at ${b === null ? '-' : b.size.toFixed(2)} of its own`);
      const held = got !== null;
      if (held && b !== null && b.parent !== null) {
        const [m, c] = [got.p, px(b.parent)];
        for (let k = 1; k <= 12; k += 1) {
          const out = 1 + k * 0.25;
          await page.mouse.move(c.x + (m.x - c.x) * out, c.y + (m.y - c.y) * out);
          await sleep(120);
        }
        await sleep(600);
        await shot('moon-held', [`held and pulled back out (${held ? 'in the hand' : 'NOT held'}); its old orbit dotted`]);
        await page.mouse.up();
        await sleep(1500);
      } else if (held) await page.mouse.up();
      say(held, `the sinking moon taken by the hand${b === null ? ' (not on the screen)' : b.whole ? '' : ' (its system not whole)'}`);
    }
    await until(-4);
    // (A body let go is judged stopped when its moment is met, not before: fate's own store.)
    if (pick.kind === 'ring') say(await stoppedHere(), 'pulled back past its old orbit and let go: stopped when its moment came');
    await marksOff.evaluate((el) => el.remove());
    await sleep(300);
    const purple = await mark();
    say(purple.kind === 'past' && /^FATED · 0:\d\d AGO/.test(purple.said), `and after, purple: ${purple.said || `none of the ${purple.count} marks`}`);
    if (pick.kind !== 'fall') say(purple.said.includes('YOU STOPPED IT'), 'its words say YOU STOPPED IT');
    await shot('close-after', [purple.said || (await words())]);
    // Back out to the galaxy (never past it: only while the label says SYSTEM or PLANET), the purple mark on the hover.
    await page.mouse.move(WIDE / 2, TALL / 2);
    for (let k = 0; k < 60 && ['SYSTEM', 'PLANET'].includes(await scale()); k += 1) {
      await page.mouse.wheel(0, 100);
      await sleep(320);
    }
    await sleep(2500);
    const far = await mark();
    await shot('far-purple', [far.said || `none of the ${far.count} marks`]);
    const was = await page.evaluate(() => window.__drawn);
    await sleep(1000);
    const drawn = (await page.evaluate(() => window.__drawn)) - was;
    say(drawn > 15, `the sky draws on: ${drawn} pictures in a second`);
  } catch (error) {
    say(false, `stopped: ${error && error.message ? error.message : error}`);
  }
  say(errors.length === 0, `no errors on the page${errors.length > 0 ? `: ${errors.join(' | ')}` : ''}`);
  await context.close();
}

async function sheet(browser, file, title, list, cols, each) {
  const context = await browser.newContext({ viewport: { width: cols * (each + 16) + 32, height: 400 } });
  const page = await context.newPage();
  const safe = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
  const html = list
    .map((c) => `<div style="width:${each}px"><img style="width:${each}px;display:block" src="data:image/png;base64,${fs.readFileSync(c.file).toString('base64')}"><div>${c.lines.map(safe).join('<br>')}</div></div>`)
    .join('');
  await page.setContent(`<body style="margin:16px;background:#222;color:#eee;font:13px/1.35 monospace"><h2 style="margin:0 0 12px">${safe(title)}</h2><div style="display:flex;flex-wrap:wrap;gap:16px">${html}</div></body>`, { waitUntil: 'load' });
  await page.screenshot({ path: file, fullPage: true });
  await context.close();
}

(async () => {
  const picks = choose();
  for (const kind of ['comet', 'ring', 'fall']) if (picks[kind] === undefined) console.log(`no ${kind} in HOME's next 40 cycles at CYCLE 60`);
  for (const p of Object.values(picks)) console.log(`${p.kind}: cycle ${p.n}, ${(p.event.at * 60).toFixed(2)} minutes in, ${p.target}`);
  if (CHOOSE) process.exit(0);
  if (picks.comet === undefined) throw new Error('HOME has no comet into a planet to time and film');
  const cost = frameCost(picks.comet);
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--no-first-run', '--hide-scrollbars'] });
  try {
    for (const kind of arg('--only', 'comet,ring,fall').split(',')) if (picks[kind] !== undefined) await film(browser, picks[kind]);
    if (cards.length > 0) {
      const title = `FATED CRASHES in HOME: far (the red mark), close before, close after, far (the purple mark). Fate's time in a frame: median ${cost.fate.toFixed(3)} ms`;
      await sheet(browser, SHEET, title, cards, 6, 380);
      console.log(`\nsheet: ${SHEET}`);
    }
  } finally {
    await browser.close();
  }
  console.log(bad === 0 ? '\ndrive-omega-fated: ok' : `\ndrive-omega-fated: ${bad} BAD`);
  process.exit(bad === 0 ? 0 : 1);
})().catch((error) => {
  console.error(`drive-omega-fated: FAILED: ${error && error.stack ? error.stack : error}`);
  process.exit(1);
});
