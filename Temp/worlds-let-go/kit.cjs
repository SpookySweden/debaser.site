/*
 * WORLDS LET GO's own ride: the site's engine (OMEGA, a whole galaxy) without a browser, on a clock of its own that goes on by a sixtieth a picture, so a run
 * takes no longer than its work and two runs draw the same. `open`: a galaxy entered. `visit`: flown to a world, looked at from orbit, gone down to, and up again.
 */
'use strict';
const B = require('../soft-landing/lib.cjs');
const FRAME = 1000 / 60;

/** `which`: 'new' (the files as they are) or 'git:<commit>'. `plants`: [[file, from, to]]. */
async function open({ which = 'new', plants = [], W = 480, H = 270, at = null, from = 0.2, real: own = false } = {}) {
  let clock = 1000;
  // (Within a picture it goes on by a hair at each asking: whatever works till its share is up does the same work in every run.)
  const time = own ? performance : { now: () => (clock += 0.02), mark() {}, measure() {} };
  const L = B.loader(which, plants, time);
  const [E, K, C, S, O] = ['engine.ts', 'knobs.ts', 'cyclical/cycle.ts', 'cyclical/sim.ts', 'cyclical/dive.ts'].map(L);
  const SIM = L('starfieldplus/sim.ts');
  const G = L('starfieldplus/terrain/globe.ts');
  L('starfieldplus/terrain/tiles.ts').bakeHand.start = null;
  // (What the terrain draws: which world, how big its ball, how much of it is in the picture.)
  const drawn = { key: '', r: 0, near: false, wanted: 0 };
  const draws = G.terrainDraw;
  G.terrainDraw = (ts, w, px, wide, tall, view) => {
    const said = draws(ts, w, px, wide, tall, view);
    if (wide === W && tall === H && px === pixels) Object.assign(drawn, { view, key: w.key, r: view.r, near: view.camera !== undefined, wanted: said.wanted, in: view.cx + view.r > 0 && view.cx - view.r < W && view.cy + view.r > 0 && view.cy - view.r < H });
    return said;
  };
  S.AUTO.on = false;
  const pace = { now: 0 };
  // (`at`: a moment of the real clock, to know a page's worlds beforehand.)
  // (THE SHARED PACE: the universe's moment by its own sum of this clock; a tree without it goes by the clock itself.)
  S.CYCLICAL_CLOCK.real = () => Math.round((at ?? C.CYCLE_EPOCH + 24.3 * 3_600_000) + pace.now);
  S.CYCLICAL_CLOCK.now = () => (C.universeMs === undefined ? S.CYCLICAL_CLOCK.real() : C.universeMs(S.CYCLICAL_CLOCK.real()));
  let seed = 7;
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  Math.random = random;
  const v = K.parseValues(L('cyclical/def.ts').CYCLICAL_DEF, {});
  const env = { w: W, h: H, pointer: null, solids: [], random, ground: 0 };
  const palette = {};
  for (const [name, hex] of Object.entries(L('../ui/themes.ts').DYES)) { const n = name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`); if (E.DYES.includes(n)) palette[n] = E.pixelFromHex(hex); }
  const pixels = new Uint32Array(W * H);
  const engine = O.omegaEngine;
  const state = engine.init(env, v);
  const p = {
    dot: -1, L, G, O, SIM, state, pixels, drawn, W, H,
    act: (a) => engine.action(state, a, v, env),
    step: () => { pace.now += FRAME; clock += FRAME; engine.step(state, v, env); },
    draw: () => engine.render(state, v, pixels, palette, env),
    later: (ms) => { pace.now += ms; for (let n = 0; n < 60; n += 1) p.step(); p.draw(); },
    values: () => O.galaxyValues(state, v),
    get g() { return state.galaxy; },
  };
  p.play = (n, each) => { for (let i = 0; i < n; i += 1) { p.step(); p.draw(); each?.(i); } };
  p.step(); p.draw();
  /** Into the galaxy of the first dot from so far along the list. */
  p.enter = (share) => {
    const m = state.cosmos.cycle.matter;
    let dot = -1;
    for (let i = Math.floor(m.n * share); i < m.n && dot < 0; i += 1) if (state.cosmos.rails.matterIn[i] !== 1) dot = i;
    p.dot = dot;
    S.centreOnDot(state.cosmos, dot, S.ZOOM.most);
    p.act('wheel-in');
    for (let k = 0; k < 400 && state.rung !== 'galaxy'; k += 1) p.step();
    if (state.rung !== 'galaxy') throw new Error('never reached the galaxy');
    const { sunHere } = L('starfieldplus/sun-now.ts');
    for (let n = 0; n < 900 && !p.g.systems.some((_, k) => sunHere(p.g, k) !== null); n += 1) { p.step(); if (n % 30 === 0) p.draw(); }
    // (A world made a slice a picture, as in a browser.)
    p.g.terrain.sliced = true;
  };
  p.enter(from);
  const { sunHere } = L('starfieldplus/sun-now.ts');
  p.lit = (k) => sunHere(p.g, k)?.state === 'shining';
  return p;
}

/** The last picture's view of the ground, kept as it was. */
const viewNow = (p) => structuredClone(p.drawn.view);
/** A world's ground drawn alone, whole, as a picture that stands alone is: every tile and river it asks for made first. */
function still(p, [k, q], view) {
  const ts = p.g.terrain, w = ts.worlds.get(`${k}:${q}:-1`), cells = new Uint32Array(p.W * p.H), was = ts.whole, rest = ts.rest;
  ts.whole = true;
  p.G.terrainDraw(ts, w, cells, p.W, p.H, { ...view, clock: view.clock + 1e4 });
  Object.assign(ts, { whole: was, rest });
  return cells;
}
const apart = (a, b) => a.reduce((n, c, i) => n + (c === b[i] ? 0 : 1), 0);

/** Worlds the terrain draws, whose sun shines now, one a system (`all`: every one of a system). Asked with a state of its own. */
function worldsOf(p, many, all = false) {
  const { bodiesOf } = p.L('starfieldplus/layers.ts');
  const list = bodiesOf(p.g.systems);
  const out = [];
  for (let k = 0; k < p.g.systems.length && out.length < many; k += 1) {
    if (!p.lit(k) || (p.g.systems[k].companions?.length ?? 0) > 0) continue;
    for (let q = 0; q < p.g.systems[k].planets.length && out.length < many; q += 1) {
      const body = list[k]?.bodies.find((b) => b.planet === q && b.moon === -1);
      if (body === undefined || body.kind === 'gas' || body.kind === 'anomaly' || p.g.systems[k].planets[q].gone) continue;
      out.push([k, q]);
      if (!all) break;
    }
  }
  return out;
}

/** Flown to, looked at for `look` pictures from orbit, then down to `low` radii over the ground and up (`low` 0: not down). */
function visit(p, [k, q], { look = 90, low = 0.05, each } = {}) {
  p.SIM.goTo(p.g, k, p.values(), q);
  let n = 0;
  for (; n < 900 && (n < 30 || p.g.visit?.arrive < 1); n += 1) { p.step(); if (n % 3 === 0) p.draw(); each?.('flight'); }
  if (p.g.visit === null || p.g.visit.arrive < 1) throw new Error(`never arrived at ${k}:${q}`);
  p.play(look, () => each?.('orbit'));
  const seen = { r: p.drawn.r, key: p.drawn.key };
  if (low > 0) {
    const v = p.g.visit;
    for (let i = 0; i < 90; i += 1) {
      const t = p.g.visit?.terrain;
      if (t) t.c.lhAim = Math.log(Math.max(low, 0.5 * 0.94 ** i));
      else v.zoom = Math.max(0.05, v.zoom * 0.94);
      p.step(); p.draw(); each?.('down');
    }
  }
  return { ...seen, down: p.drawn.near };
}

const u8 = (a) => a?.byteLength ?? 0;
const sum = (o, seen = new Set()) => { let s = 0; const go = (x) => { if (x === null || typeof x !== 'object' || seen.has(x)) return; seen.add(x); if (ArrayBuffer.isView(x)) { if (!seen.has(x.buffer)) { seen.add(x.buffer); s += u8(x.buffer); } return; } if (x instanceof Map) { for (const [a, b] of x) { go(a); go(b); } return; } if (x instanceof Set) { for (const a of x) go(a); return; } for (const v of Object.values(x)) go(v); }; go(o); return s; };
/** What the ground's stores hold, by what lies in them: rows of numbers, bytes; and how many worlds. */
function held(p) {
  const t = p.g.terrain;
  const parts = { tiles: 0, rivers: 0, clouds: 0, inks: 0 };
  let count = 0;
  for (const s of t.seen.values()) {
    const { rivers, roots } = s.tiles;
    count += s.tiles.count;
    parts.rivers += sum({ ...rivers, world: null, noise: null });
    parts.tiles += sum(roots);
    parts.clouds += s.detail.byteLength;
    parts.inks += sum([s.pal, s.nightPal, s.starPal, s.bands, s.air]);
  }
  const waiting = [...(t.made?.values() ?? [])].reduce((a, wt) => a + sum({ ...wt.rivers, world: null, noise: null }) + sum(wt.roots), 0) + [...(t.madeDetail?.values() ?? [])].reduce((a, d) => a + d.byteLength, 0);
  return { seen: t.seen.size, worlds: [...t.worlds.values()].filter((w) => w !== null).length, made: t.made?.size ?? 0, count, waiting, ...parts };
}
function memory() { for (let n = 0; n < 3; n += 1) global.gc?.(); const m = process.memoryUsage(); return { heap: m.heapUsed, rows: m.arrayBuffers, rss: m.rss }; }
const mb = (n) => (n / 1048576).toFixed(1);
module.exports = { viewNow, still, apart, open, worldsOf, visit, held, memory, mb, sum, FRAME };
