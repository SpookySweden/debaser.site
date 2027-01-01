/**
 * THE FIRST LANDING: ONE BLACK HOLE with TODAY's ending (`ONE_HOLE.on`, `MASS.on` off; docs/lanes/one-hole/FEEDBACK.md, "PART THEM"). Universe 456, a cycle of 10 minutes, by the site's own engine:
 *   GOES OUT: and the smaller a hole is at its end, the less light its ring has, down to none;
 *   STEPS: from 36:00 to 51:00 at 30 pictures a second no hole jumps, swells or is gone from one picture to the next, nor its ring's light, nor its bend: and as the dark reaches them; and at the live map's own meetings, before the turn (19:44, 23:13, 27:40);
 *   TOGETHER: a hole the dark reaches goes over more than a second, disc, ring and bend at once, and the heaviest goes last;
 *   NO FREEZE: round a hole of whatever size, down to a millionth of a cell, every dot of its ring is near it, by the plain ways and by the kernel, and few copies are drawn;
 *   MEALS: what today's ending takes by its edge is no meal of any hole;
 *   NO HELPER: the rings' thread, which draws the new ending, is never asked;
 *   PLACES: on the old map and on the one that gathers gently, the live one now, a hole stands where the map has it, and a galaxy falls from where the map has it;
 *   AFTER: from where no hole is left every picture is as without the new holes, cell for cell, into the opening of the next.
 * Plants (each must fail its own claim). Run: node Temp/check-omega-holes-first.cjs
 */
'use strict';
const assert = require('node:assert/strict');
const { execFile } = require('node:child_process');
const { engine, random } = require('./THE-VIEW/load.cjs');
const PLANTS = {
  'gone as the dark comes': ['rim-look.ts', 'JOINED = { fade: 0.01 }', 'JOINED = { fade: 0.00002 }', 'TOGETHER'],
  'the ring stays to the last': ['one-hole-map.ts', 'soft(hole.r / LEAST_RING)', '1', 'GOES OUT'],
  'two are one at once': ['one-hole-map.ts', 'if (!(f >= union.at && f < union.at + MEETS)) continue;', 'if (!(f >= union.at + MEETS / 2 && f < union.at + MEETS)) continue;', 'STEPS 5'],
  'a turn without bounds': ['one-hole.ts', 'Math.min(WIDEST, 1 / (rho * r * room))', '1 / (rho * r * room)', 'NO FREEZE'],
  'the edge feeds them': ['one-hole-map.ts', 'if (by[i] === BY_HOLE && swallow', 'if (swallow', 'MEALS'],
  'places by the old map': ['one-hole-map.ts', 'const g = movesAt(cycle.n, f);', "const g = require('./cycle').growthAt(f);", 'PLACES'],
  'falls by the old map': ['rails.ts', 'webAt(cycle.matter, i, carriedAt(cycle.n, Math.max(0, t - LAG)));', 'webAt(cycle.matter, i, growthAt(Math.max(0, t - LAG)));', 'PLACES'],
  'a cell of theirs after the end': ['sim.ts', 'if (ONE_HOLE.on && main && env.still !== true) bodiesAhead(', 'if (ONE_HOLE.on) pixels[0] = 0xff0000ff;\n  if (ONE_HOLE.on && main && env.still !== true) bodiesAhead(', 'AFTER'],
};
const JOBS = ['STEPS 0', 'STEPS 1', 'STEPS 2', 'STEPS 3', 'STEPS 4', 'STEPS 5', 'TOGETHER', 'GOES OUT', 'NO FREEZE', 'MEALS', 'NO HELPER', 'PLACES', 'AFTER'];
const plant = PLANTS[process.env.FIRST_PLANT ?? ''];
if (process.env.FIRST_CHILD === undefined) {
  const run = (name, only) => new Promise((done) => execFile(process.execPath, [__filename], { env: { ...process.env, FIRST_CHILD: only, FIRST_PLANT: name }, encoding: 'utf8', maxBuffer: 1 << 26 }, (error, out, err) => done({ name, only, code: error ? 1 : 0, out: `${out}${err}` })));
  (async () => {
    const jobs = [...JOBS.map((n) => ['', n]), ...Object.entries(PLANTS).map(([name, p]) => [name, p[3]])];
    const all = [];
    await Promise.all(Array.from({ length: 4 }, async () => { while (jobs.length > 0) all.push(await run(...jobs.shift())); }));
    let missed = 0;
    for (const one of all) {
      if (one.name === '') { process.stdout.write(one.out); missed += one.code; continue; }
      const red = one.out.includes('FAIL');
      if (!red) missed += 1;
      console.log(`  ${red ? 'red ' : 'MISS'} plant ${one.name}: ${one.out.trim().slice(0, 190)}`);
    }
    if (missed === 0) console.log(`check-omega-holes-first: green, and ${Object.keys(PLANTS).length} plants red`);
    process.exit(missed === 0 ? 0 : 1);
  })();
  return;
}
const N = 456;
const [w, h] = [480, 270];
const clock = (m) => `${Math.floor(m)}:${((m % 1) * 60).toFixed(1).padStart(4, '0')}`;
/** A sky at rest at minute `m`; `on`: with the new holes. */
function sky(m, on, n = N) {
  const e = engine((file, source) => {
    if (plant === undefined || !file.replace(/\\/g, '/').endsWith(`cyclical/${plant[0]}`)) return source;
    assert.ok(source.includes(plant[1]), 'the plant finds its place');
    return source.split(plant[1]).join(plant[2]);
  });
  e.lib('cyclical/drawing-in.ts').DRAWN.from = 0;
  e.lib('cyclical/drawing-in.ts').MASS.on = false;
  const [O, M] = ['one-hole', 'one-hole-map'].map((f) => e.lib(`cyclical/${f}.ts`));
  O.ONE_HOLE.on = on;
  const env = { w, h, pointer: null, solids: [], random: random(7), ground: e.lib('theme.ts').themeGround('signal', true) };
  const values = e.values({ minutes: 10 });
  const px = new Uint32Array(w * h);
  e.clock.now = e.moment(n, m / 60, 10);
  const state = e.V.surveyEngine.init(env, values);
  const go = (at) => { e.clock.now = e.moment(n, at / 60, 10); e.V.surveyEngine.step(state, values, env); px.fill(0); e.V.surveyEngine.render(state, values, px, e.palette, env); return px; };
  return { e, O, M, state, px, go };
}
/** What there is of each hole on that picture: its disc, how much light its ring has there, its bend. */
function holesOf({ O, M, state }) {
  const { ask, shown } = M.LAST;
  return shown.map((s) => {
    O.DOTS.n = 0;
    if (ask.ws === 0) Object.assign(O.CLIP, { w, h });
    // (A tiny ring: what is laid of it, part of one step and part of the next.)
    const laid = s.then === undefined ? undefined : M.tinyDots(state.cosmos.cycle, s.id);
    if (laid === undefined) for (const ring of s.rings) M.ringOf(state.cosmos.cycle, ask, ring);
    else { for (const list of ['x', 'y', 'z', 'light', 'ink', 'who']) O.DOTS[list].set(laid[list]); O.DOTS.n = laid.n; }
    O.CLIP.w = 0;
    let light = 0;
    // (What one sees of it: the light of its cells, in white ones' worth. Many dots in one cell are one; and only what is on the picture, whichever copy of it.)
    const on = (v, span, size) => { const u = span > 0 ? v - Math.floor(v / span) * span : v; return u >= 0 && u < size; };
    O.onlySeen(0xff000000);
    // (Its copies lie as far apart as the map was wide at its own moment: as they are laid.)
    const { ws, hs } = s.then ?? ask;
    for (let k = 0; k < O.DOTS.n; k += 1) { if (!on(O.DOTS.x[k], ws, w) || !on(O.DOTS.y[k], hs, h)) continue; const p = O.DOTS.ink[k]; light += (0.3 * (p & 255) + 0.59 * ((p >>> 8) & 255) + 0.11 * ((p >>> 16) & 255)) / 255; }
    const { x, y, r } = s.discs[0];
    return { id: s.id, x, y, r, light, bend: s.lenses[0].r, holes: s.rings.flatMap(({ body }) => body.holes), discs: s.discs, lenses: s.lenses };
  });
}
const claim = (name, fn) => {
  if (process.env.FIRST_CHILD !== name.split(':')[0]) return;
  try { console.log(`  ok   ${name}: ${fn()}`); } catch (error) { console.log(`  FAIL ${name}: ${String(error.message).split('\n')[0]}`); process.exitCode = 1; }
};
/** (The sixth: from just before each of the three meetings to just after.) */
const MEETINGS = [[19.7, 20.8], [23.18, 24.3], [27.63, 28.7]];
for (let part = 0; part < 6; part += 1) claim(`STEPS ${part}: nothing pops`, () => {
  const said = (part < 5 ? [[36 + part * 3, 39 + part * 3]] : MEETINGS).map(([from, to]) => stepsOf(from, to, part === 5));
  return said.join('; ');
});
function stepsOf(from, to, meets) {
  const it = sky(from, true);
  let last = null;
  const worst = { r: 0, place: 0, light: 0, bend: 0, when: {} };
  const note = (what, v, m) => { if (v > worst[what]) { worst[what] = v; worst.when[what] = clock(m); } };
  for (let m = from; m < to; m += 1 / 300) {
    it.go(m);
    const is = holesOf(it);
    // (How far apart two places are on a map that goes round.)
    const { ws, hs } = it.M.LAST.ask;
    const round = (d, span) => (span > 0 ? d - span * Math.round(d / span) : d);
    const off = (p, q) => Math.hypot(round(p.x - q.x, ws), round(p.y - q.y, hs));
    if (last !== null) for (const [these, those] of [[last, is], [is, last]]) {
      const [discs, lenses] = [those.flatMap((v) => v.discs), those.flatMap((v) => v.lenses)];
      for (const a of these) {
        // (Every disc and every bend against the nearest there is: two that are becoming one have two.)
        for (const d of a.discs) {
          let [least, near] = [Infinity, null];
          for (const b of discs) { const v = off(d, b) + 2 * Math.abs(d.r - b.r); if (v < least) [least, near] = [v, b]; }
          note('r', least > d.r + 2 ? d.r : Math.abs(d.r - near.r), m);
          if (least <= d.r + 2 && d.r > 0.2) note('place', off(d, near) / Math.sqrt(Math.max(1, d.r)), m);
        }
        for (const l of a.lenses) if (l.r > 0) note('bend', Math.min(l.r, ...lenses.map((b) => (off(l, b) < 3 ? Math.abs(l.r - b.r) : Infinity))), m);
        // (The light of all rings whose holes belong together, whether they go by one name or by two. Less than a few dots' is no ring.)
        const kin = (list) => list.filter((v) => v.holes.some((k) => all.has(k)));
        const all = new Set(a.holes);
        for (const list of [these, those, these, those]) for (const v of kin(list)) for (const k of v.holes) all.add(k);
        const [p, q] = [these, those].map((list) => kin(list).reduce((sum, v) => sum + v.light, 0));
        note('light', Math.abs(p - q) / Math.max(15, p, q), m);
      }
    }
    last = is;
  }
  if (meets) assert.ok(it.M.bodiesOf(it.state.cosmos.cycle).unions.some((u) => u.at * 60 > from && u.at * 60 < to), `none meet from ${clock(from)} to ${clock(to)}`);
  const said = `${clock(from)} to ${clock(to)}: at the most a disc ${worst.r.toFixed(2)} cells (${worst.when.r}), its place ${worst.place.toFixed(2)} (${worst.when.place}), its ring's light ${(worst.light * 100).toFixed(0)} in 100 (${worst.when.light}), its bend ${worst.bend.toFixed(2)} cells (${worst.when.bend})`;
  assert.ok(worst.r < 0.8 && worst.place < 1.5 && worst.light < 0.3 && worst.bend < 0.8, said);
  return said;
}
claim('TOGETHER: disc, ring and bend, and the heaviest last', () => {
  const it = sky(43, true);
  const goes = it.e.lib('cyclical/rim-look.ts').goesOf(it.state.cosmos.cycle);
  const { cycle } = it.state.cosmos;
  // (Three that go one by one, in the resting picture.)
  const when = [...goes].map((t, k) => [t * 60, k]).filter(([t]) => t > 44 && t < 50).sort((a, b) => a[0] - b[0]);
  const said = [];
  for (const [t, k] of when.slice(0, 3)) {
    it.go(t - 0.02);
    const of = () => holesOf(it).find((v) => v.holes.length === 1 && v.holes[0] === k);
    const first = of();
    if (first === undefined || !(first.r > 0.4)) continue;
    let seconds = 0;
    let half = null;
    for (let m = t; m < t + 1; m += 1 / 300) {
      it.go(m);
      const now = of();
      if (now === undefined || now.r <= 0) break;
      seconds += 1 / 30;
      if (half === null && now.r < first.r / 2) half = now;
    }
    assert.ok(seconds > 1, `hole ${k} at ${clock(t)} is gone in ${seconds.toFixed(2)} s`);
    assert.ok(half !== null && half.bend < first.bend * 0.75, `hole ${k}: its bend stays`);
    said.push(`${clock(t)} in ${seconds.toFixed(1)} s`);
  }
  assert.ok(said.length > 0, 'none was looked at');
  it.go(50.4);
  const left = holesOf(it).filter((v) => v.r > 0.5);
  const heaviest = it.e.lib('cyclical/rails.ts').patchRailsOf(cycle).drawn.heaviest;
  assert.ok(left.length > 0 && left.every((v) => v.holes.includes(heaviest) || v.holes.some((k) => !(goes[k] < 50.4 / 60))), 'at 50:24 only the heaviest is left');
  return `${said.join(', ')}; at 50:24 ${left.length} left, the heaviest`;
});
claim('GOES OUT: a ring has no light left when its hole has no size left', () => {
  const it = sky(33, true);
  it.go(33.002);
  const { ask, shown } = it.M.LAST;
  // (The brightest of its dots, for a hole of that half width in cells.)
  const brightest = (ring, r) => {
    it.O.DOTS.n = 0;
    it.M.ringOf(it.state.cosmos.cycle, ask, { ...ring, hole: { ...ring.hole, r } });
    return it.O.DOTS.light.subarray(0, it.O.DOTS.n).reduce((most, v) => Math.max(most, v), 0);
  };
  let [n, worst] = [0, 0];
  for (const s of shown) for (const ring of s.rings) {
    const full = brightest(ring, 0.6);
    if (!(full > 0)) continue;
    const share = brightest(ring, 0.03) / full;
    assert.ok(share < 0.1, `a hole of 0.03 cells has a ring with ${(share * 100).toFixed(0)} in 100 of its light`);
    worst = Math.max(worst, share);
    n += 1;
  }
  assert.ok(n >= 5, `only ${n} rings`);
  return `${n} rings; at 0.03 cells at the most ${(worst * 100).toFixed(1)} in 100 of their light`;
});
claim('NO FREEZE: every dot is near its hole, however small it is', () => {
  const it = sky(33, true);
  it.go(33.002);
  const { ask, shown } = it.M.LAST;
  const FAST = it.e.lib('cyclical/one-hole-fast.ts').FAST;
  let [n, worst] = [0, 0];
  for (const fast of [true, false]) for (const short of fast ? [true] : [true, false]) {
    [FAST.on, it.O.SHORT.on] = [fast, short];
    for (const s of shown) for (let r = 3; r > 1e-6; r *= 0.6) for (const ring of s.rings) {
      it.O.DOTS.n = 0;
      it.M.ringOf(it.state.cosmos.cycle, ask, { ...ring, hole: { ...ring.hole, r } });
      for (let k = 0; k < it.O.DOTS.n; k += 1) {
        const far = Math.hypot(it.O.DOTS.x[k] - ring.hole.x, it.O.DOTS.y[k] - ring.hole.y);
        assert.ok(far <= Math.hypot(ask.ws, ask.hs), `a dot ${far.toFixed(0)} cells off a hole of ${r.toExponential(1)}`);
        worst = Math.max(worst, far);
        n += 1;
      }
    }
  }
  assert.ok(n > 10000, `only ${n} dots`);
  return `${n} dots, none farther than ${worst.toFixed(0)} cells (a galaxy on its way)`;
});
claim('MEALS: only what falls into a hole', () => {
  const it = sky(37, true);
  const { cycle } = it.state.cosmos;
  const { BY_HOLE } = it.e.lib('cyclical/drawing-in.ts');
  const meals = it.M.mealsOf(cycle);
  let [n, edge] = [0, 0];
  meals.who.forEach((who) => who.forEach((i) => { n += 1; if (cycle.by[i] !== BY_HOLE) edge += 1; }));
  assert.equal(edge, 0, `${edge} of ${n} meals were taken by the edge of the dark`);
  const other = cycle.by.reduce((sum, v) => sum + (v !== BY_HOLE ? 1 : 0), 0);
  return `${n} meals; ${other} galaxies are taken by the edge, and feed none`;
});
claim('NO HELPER: the new ending\'s threads are not asked', () => {
  const it = sky(44, true);
  let asked = 0;
  for (const [file, name] of [['mass-rings-helper', 'ringsThread'], ['mass-dust-helper', 'dustThread']]) it.e.lib(`cyclical/${file}.ts`)[name].start = () => { asked += 1; throw new Error('no thread'); };
  for (let m = 44; m < 44.1; m += 1 / 300) it.go(m);
  assert.equal(asked, 0, `asked ${asked} times`);
  return '30 pictures at 44:00';
});
claim('PLACES: a hole and what falls to it stand where the map has them', () => {
  const near = (d, span) => d - span * Math.round(d / span);
  const said = [];
  // (The old map, and a universe as they are now: since 478 the map gathers gently.)
  for (const n of [456, 3900]) {
    const it = sky(33, true, n);
    it.go(33.002);
    const { cycle, rails } = it.state.cosmos;
    const { fallFrom, FALL } = it.e.lib('cyclical/rails.ts');
    let [holes, falls, worst, off] = [0, 0, 0, 0];
    for (const body of it.M.bodiesOf(cycle).bodies) {
      if (body.holes.length !== 1 || !(rails.f >= body.from && rails.f < body.to)) continue;
      const at = it.M.bodyAt(cycle, body, rails.f, false);
      worst = Math.max(worst, Math.hypot(near(at.x - rails.holeX[body.lead], 1), near(at.y - rails.holeY[body.lead], 0.5)));
      holes += 1;
    }
    // (Those that begin to fall within the next two seconds.)
    for (let i = 0; i < cycle.matter.n; i += 1) {
      const wait = cycle.swallow[i] - FALL - rails.f;
      if (!(wait > 0 && wait < 2 / 600)) continue;
      const [h, from] = [cycle.owner[i], fallFrom(cycle, i)];
      off = Math.max(off, Math.hypot(near(rails.matterX[i] - rails.holeX[h] - from.x, 1), near(rails.matterY[i] - rails.holeY[h] - from.y, 0.5)));
      falls += 1;
    }
    assert.ok(holes >= 5 && falls >= 3, `universe ${n}: only ${holes} holes, ${falls} falls`);
    assert.ok(worst < 1e-5 && off < 1e-3, `universe ${n}: a hole ${worst.toFixed(5)} of the map from where it is, a galaxy ${off.toFixed(5)}`);
    said.push(`universe ${n}: ${holes} holes, ${falls} falls (at the most ${off.toFixed(5)} of the map off)`);
  }
  return said.join('; ');
});
claim('AFTER: as without them, cell for cell', () => {
  const [a, b] = [sky(50.99, true), sky(50.99, false)];
  let n = 0;
  for (const m of [51.02, 51.5, 53, 55, 56.5, 58, 59.5, 60.05, 61, 63]) {
    const [p, q] = [a.go(m), b.go(m)];
    let off = 0;
    for (let i = 0; i < p.length; i += 1) if (p[i] !== q[i]) off += 1;
    assert.equal(off, 0, `${clock(m)}: ${off} cells differ`);
    n += 1;
  }
  return `${n} pictures from 51:01 to 3:00 of the next`;
});
