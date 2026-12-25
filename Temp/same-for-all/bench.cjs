/*
 * SAME FOR ALL (docs/lanes/same-for-all/BRIEF.md): OMEGA's engine run as the page's worker runs it, every clock in our hands.
 *   come({ t, before, fps, ... })   one visitor: opens the page `before` seconds before the moment `t` (ms on the shared clock), draws `fps` pictures a second
 *                                   by the page's own rule (steps of a sixtieth, at most three a picture; `CanvasBackdrop.tsx` tick), and draws its last picture AT `t`.
 * What the page has and node has not is put in its place: a worker's scope (so the lists are made in bites, on timers), timers on the clock in our hands,
 * `performance.now` a clock that runs on with the picture's time and by `tick` ms at each look (so work done in slices is the same work each run; another `tick`
 * is another machine's speed). There are no helper threads here (`Worker` is undefined): what they make is left out, on every side alike.
 */
'use strict';
const path = require('node:path');
const fs = require('node:fs');
const { loader } = require('../no-hitch/kit.cjs');
const { png } = require('../THE-VIEW/load.cjs');

const ROOT = path.join(__dirname, '..', '..');
const HOUR = 414; // (the hour the other benches know; in minutes since the epoch it is 24840)
const STEP = 1000 / 60;
const VT = { now: 0, tick: 0.02, extra: 0, queue: [] };
const realNow = performance.now.bind(performance);
const realDate = Date.now;
const realRandom = Math.random;

/** The scope a worker has, on our clocks. Put on for as long as a visitor runs. */
function worker(listed) {
  if (listed) delete globalThis.WorkerGlobalScope;
  else globalThis.WorkerGlobalScope = function WorkerGlobalScope() {};
  Object.defineProperty(performance, 'now', { configurable: true, value: () => VT.now - VT.born + (VT.extra += VT.tick) });
  Date.now = () => VT.now;
}
const seeded = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const palette = (E) => {
  const css = fs.readFileSync(path.join(ROOT, 'app', 'theme', 'tokens.css'), 'utf8');
  return Object.fromEntries(E.DYES.map((name) => [name, E.pixelFromHex(new RegExp(`--dye-${name}:\\s*(#[0-9a-fA-F]{6})`).exec(css)[1])]));
};

/** The page's own rule for when it draws and how many steps a picture has; the pictures' times end exactly at `t`. */
function pictures(t, before, fps) {
  const dt = 1000 / fps;
  for (let shift = 0; shift < 12; shift += 1) {
    const n = Math.round((before * 1000) / dt) + shift;
    const out = [];
    let owed = 0;
    for (let k = 1; k <= n; k += 1) {
      owed += dt / 1000;
      const step = 1 / 60;
      if (owed < step - 1e-9) continue;
      const steps = Math.min(3, Math.floor(owed / step + 1e-9));
      owed = Math.min(step, owed - steps * step);
      out.push({ at: t - (n - k) * dt, steps });
    }
    if (out.length > 0 && out[out.length - 1].at === t) return { from: t - n * dt, out };
  }
  throw new Error('no picture falls on the moment');
}

/**
 * `hidden`: [from, to] seconds before `t` in which the page is hidden (nothing drawn, no step). `far`: before this many seconds before `t` only `farFps` pictures a
 * second are drawn (a long wait made short; proved to end the same as the whole one). `plants`: kit.cjs's. `set(L)`: switches, before it opens. `go(me)`: called at
 * each picture (acts). `list`: the hour's list of meetings is there from the first picture (a page makes it in bites, some nine seconds). `keep`: pictures (ms before `t`) to keep besides the last.
 */
function come({ t, before = 60, fps = 60, minutes = 10, w = 600, h = 323, detail = 'high', values = {}, hidden = null, far = Infinity, farFps = 6, seed = 1, tick = 0.02, plants = [], root = ROOT, set = () => {}, go = () => {}, keep = [], list: listed = false }) {
  const L = loader(root, plants);
  VT.queue = []; VT.extra = 0; VT.tick = tick;
  globalThis.setTimeout = (fn, ms = 0) => { VT.queue.push({ at: VT.now + ms, fn }); return VT.queue.length; };
  globalThis.clearTimeout = () => {};
  const random = seeded(seed);
  Math.random = random;
  const near = Math.min(before, far);
  const list = [];
  if (before > near) for (const p of pictures(t - near * 1000, before - near, farFps).out) list.push(p);
  const last = pictures(t, near, fps);
  list.push(...last.out);
  VT.now = VT.born = list.length > 0 ? list[0].at - STEP : t;
  worker(listed);
  try {
    const E = L('engine.ts');
    const S = L('cyclical/sim.ts');
    set(L);
    const v = L('knobs.ts').parseValues(L('cyclical/def.ts').CYCLICAL_DEF, { ...L('cyclical/def.ts').CYCLICAL_DEF.defaults, detail, readout: 'off', minutes, ...values });
    const env = { w, h, pointer: null, solids: [], random, ground: 0 };
    const px = new Uint32Array(w * h);
    const inks = palette(E);
    const { surveyEngine: engine } = L('cyclical/survey.ts');
    const state = engine.init(env, v);
    const me = { L, S, E, state, env, v, engine, px, act: (name) => engine.action(state, name, v, env), back: 0 };
    const kept = new Map();
    let metersAt = -Infinity;
    let drawn = 0;
    const began = realNow();
    for (const { at, steps } of list) {
      const back = (t - at) / 1000;
      // (Timers go off between pictures, each at its own time.)
      for (let guard = 0; guard < 1000; guard += 1) {
        const due = VT.queue.filter((q) => q.at <= at).sort((a, b) => a.at - b.at)[0];
        if (due === undefined) break;
        VT.queue.splice(VT.queue.indexOf(due), 1);
        VT.now = Math.max(VT.now, due.at);
        due.fn();
      }
      // (Hidden, a page draws nothing and makes no step; its worker's timers go on.)
      if (hidden !== null && back <= hidden[0] && back > hidden[1]) continue;
      VT.now = at;
      me.back = back;
      go(me);
      for (let n = 0; n < steps; n += 1) engine.step(state, v, env);
      engine.render(state, v, px, inks, env);
      const meters = at - metersAt >= 500;
      if (meters) { metersAt = at; engine.meters?.(state, v, env); }
      engine.card?.(state, v, env); engine.scene?.(state); engine.marks?.(state, v, env);
      drawn += 1;
      for (const ms of keep) if (!kept.has(ms) && at >= t - ms - 1e-6) kept.set(ms, { at, px: px.slice() });
    }
    // (The clock the picture itself was made by, read out of the engine: must be `t`.)
    return { px, kept, drawn, ms: realNow() - began, at: S.momentOf(state.cosmos), f: state.cosmos.rails.f, n: state.cosmos.n, state, me, w, h };
  } finally {
    Object.defineProperty(performance, 'now', { configurable: true, value: realNow });
    Date.now = realDate; Math.random = realRandom;
  }
}

/** The moment `m` (minutes of a universe's sixty) of universe `n` when one lasts `minutes`. */
const moment = (n, m, minutes = 10) => Date.UTC(2026, 11, 5) + (n + m / 60) * minutes * 60_000;

const lum = (p) => 0.3 * (p & 255) + 0.59 * ((p >>> 8) & 255) + 0.11 * ((p >>> 16) & 255);
/** How many cells differ, how many of the lit ones, by how much, and in which rows and columns (eight by six fields). */
function differ(a, b, w, h) {
  let cells = 0; let lit = 0; let sum = 0; let most = 0; let onlyA = 0; let onlyB = 0; let faint = 0;
  const fields = new Array(48).fill(0);
  for (let i = 0; i < a.length; i += 1) {
    if (lum(a[i]) > 0 || lum(b[i]) > 0) lit += 1;
    if ((a[i] & 0xffffff) === (b[i] & 0xffffff)) continue;
    cells += 1;
    const d = Math.abs(lum(a[i]) - lum(b[i]));
    sum += d; most = Math.max(most, d);
    if (d < 8) faint += 1;
    if ((a[i] & 0xffffff) === 0) onlyB += 1; else if ((b[i] & 0xffffff) === 0) onlyA += 1;
    fields[Math.floor(((Math.floor(i / w) * 6) / h)) * 8 + Math.floor(((i % w) * 8) / w)] += 1;
  }
  return { cells, lit, mean: cells === 0 ? 0 : sum / cells, most, onlyA, onlyB, faint, fields };
}
/** Only the difference: black where alike; red where only the first has light, blue where only the second, yellow where both, brighter by how much. */
function difference(a, b) {
  return Uint32Array.from(a, (p, i) => {
    const q = b[i];
    if ((p & 0xffffff) === (q & 0xffffff)) return 0xff000000;
    const s = Math.round(110 + Math.min(1, Math.abs(lum(p) - lum(q)) / 90) * 145);
    if ((q & 0xffffff) === 0) return (0xff000000 | s) >>> 0;
    if ((p & 0xffffff) === 0) return (0xff000000 | (s << 16) | (Math.round(s * 0.45) << 8)) >>> 0;
    return (0xff000000 | (s << 8) | s) >>> 0;
  });
}
module.exports = { come, moment, differ, difference, png, pictures, HOUR, ROOT, lum };
