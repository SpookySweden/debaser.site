/**
 * GL2b THE GREAT MEETINGS FINDER (app/lib/backdrops/cyclical/great.ts), held to count2.cjs's numbers (18.6's hold rule):
 *   1. great.ts reads no clock and draws no random; it is called with frozen inputs and changes none of them;
 *   2. at reach 1 over cycles 7, 54 and 101 (HIGH) the tallies A / B / C, the flybys, the unfit ones, the major ones and the
 *      places are EXACTLY count.cjs's (GOLDEN, taken from its sheet: A 414 415 145, and from a run of its own countCycle at
 *      reach 1 on these modules: `--reference` runs that and compares; it takes about a minute a cycle);
 *   3. the same meetings at LOW, MEDIUM and HIGH (cycle 77 and two more);
 *   4. the same on a second, separate making of the cycle (nothing kept between runs decides anything);
 *   5. no galaxy is in two meetings at once; every meeting fits before either galaxy is taken; one per pair; sorted by start;
 *   6. keptOf: 'all' is all; a share (under 1, default 0.1) keeps every B and about that share of the rest; a number keeps that many, spread, from the meetings given; 'early' keeps every early one and
 *      fewer and fewer after f 0.45; the same every time; never touches the list it is given;
 *   7. a second reach (2) is a different, bigger count, so the reach is read; the cache is per reach;
 *   8. with --time (alone; run through heavy-step; prints the machine): one cycle under 1.5 s, rails and places warm.
 * Modules are transpiled in memory; relative imports resolve against the real source folder. GREAT_SRC names another
 * source to test (Temp/cyclical/mutate-great.cjs's plants).   Run: node Temp/check-cyclical-great.cjs [--reference]
 */
process.env.NEXT_PUBLIC_OMEGA_HOME = 'on'; // HOME is switched off on the site (home-switch.ts): held here as it is with the switch on
const assert = require('node:assert/strict');
const { inTime } = require('./speed.cjs');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const ts = require('typescript');

const REAL_DIR = path.join(__dirname, '..', 'app', 'lib', 'backdrops', 'cyclical');
const GREAT = process.env.GREAT_SRC || path.join(REAL_DIR, 'great.ts');

const cache = new Map();
function load(file, dir) {
  if (cache.has(file)) return cache.get(file).exports;
  const js = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const mod = { exports: {} };
  cache.set(file, mod);
  const req = (id) => {
    if (!id.startsWith('.')) return require(id);
    const target = path.resolve(dir, id) + '.ts';
    return load(target, path.dirname(target));
  };
  new Function('module', 'exports', 'require', js)(mod, mod.exports, req);
  return mod.exports;
}
const bare = (file) => fs.readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
assert.ok(!/Math\.random|performance\.now|Date\.now|new Date\(/.test(bare(GREAT)), 'great.ts reads no clock and draws no random');

const G = load(GREAT, REAL_DIR);
const rails = load(path.join(REAL_DIR, 'rails.ts'), REAL_DIR);
const placesMod = load(path.join(REAL_DIR, 'places.ts'), REAL_DIR);
const cosmo = load(path.join(REAL_DIR, 'cosmology.ts'), REAL_DIR);
const sur = load(path.join(REAL_DIR, 'surroundings.ts'), REAL_DIR);
// Every claim is asked twice: of the map as it was till GENTLE.from (this run), and of the one that gathers gently (`rails.ts` GENTLE; a run of its own, at the end), which has counts of its own.
const GENTLY = process.env.GREAT_GENTLY === '1';
Object.assign(rails.GENTLE, { on: GENTLY, from: 0 });

// count2.cjs's countCycle (see --reference), reach 1, HIGH: [cycle, A, B, C, flyby, unfit, major, knot, thread, void].
// (ONE LIFE, 2026-12-22: a galaxy is taken at a moment of its own, as its dot always was, no longer all those as far from a hole at once; so
// fewer pairs fall in side by side, and some meetings no longer fit. `--reference` run on these: the second count says the same.)
// (Gathering gently: great.ts's own counts of 2026-12-24, no second count has been made of them.)
const GOLDEN = GENTLY ? {
  7: { A: 780, B: 163, C: 3204, flyby: 14327, unfit: 23677, major: 3984, knot: 814, thread: 2710, void: 623 },
  54: { A: 982, B: 153, C: 3285, flyby: 13572, unfit: 23351, major: 4198, knot: 1037, thread: 2725, void: 658 },
  101: { A: 775, B: 132, C: 3320, flyby: 12841, unfit: 26085, major: 4016, knot: 884, thread: 2723, void: 620 },
} : {
  7: { A: 597, B: 26, C: 1391, flyby: 53550, unfit: 36333, major: 1950, knot: 468, thread: 1146, void: 400 },
  54: { A: 766, B: 40, C: 1270, flyby: 57353, unfit: 39051, major: 1988, knot: 537, thread: 1147, void: 392 },
  101: { A: 424, B: 27, C: 1433, flyby: 52448, unfit: 30985, major: 1822, knot: 392, thread: 1148, void: 344 },
};

const tuple = (found) => {
  const t = { A: 0, B: 0, C: 0, flyby: found.flybys, unfit: found.unfit, major: 0, knot: 0, thread: 0, void: 0 };
  for (const m of found.meetings) {
    t[m.tally] += 1;
    if (m.major) t.major += 1;
    t[m.place] += 1;
  }
  return t;
};
const flat = (list) => JSON.stringify(list.map((m) => [m.i, m.j, m.start, m.end, m.tally, m.place, m.major]));
const cycleOf = (n, detail = 'high') => rails.makeCycle(0, n, { detail });

// ---------------------------------------------------------------------------------------------------------------------
// The reference: THE SECOND COUNT's countCycle (Temp/cyclical/gl2/count2.cjs, GALAXY-LIFE 18.6's hold rule), at reach 1, on
// its own build of the modules (Temp/cyclical/gl2/out2: run count2.cjs once first). The whole list, pair by pair.
if (process.argv.includes('--reference')) {
  const C2 = require(path.join(__dirname, 'cyclical', 'gl2', 'count2.cjs'));
  for (const n of [7, 54, 101]) {
    const mine = G.findMeetings(cycleOf(n));
    const ref = C2.countCycle(C2.rails.makeCycle(0, n, { detail: 'high' }), [1]).meetings[0];
    const pairs = (list) => JSON.stringify(list.map((m) => [m.i, m.j, Math.round(m.start * 240), m.tally]).sort((x, y) => x[2] - y[2] || x[0] - y[0] || x[1] - y[1]));
    assert.equal(pairs(mine.meetings), pairs(ref.done), `cycle ${n}: great.ts's meetings are count2.cjs's`);
    assert.equal(mine.flybys, ref.flyby, `cycle ${n}: the flybys are count2.cjs's`);
    assert.equal(mine.unfit, ref.unfit, `cycle ${n}: the unfit are count2.cjs's`);
    console.log(n, JSON.stringify(tuple(mine)));
  }
  console.log('reference: great.ts equals count2.cjs on cycles 7, 54, 101');
  process.exit(0);
}

// 8. The cost: one warm cycle (node Temp/check-cyclical-great.cjs --time: only this, and it asserts the 1.5 s).
function timing() {
  const rows = [];
  for (const n of [7, 54, 101]) {
    const cycle = cycleOf(n);
    rails.patchRailsOf(cycle);
    placesMod.placesOf(cycle);
    const start = performance.now();
    G.findMeetings(cycle, 1.0000001); // a reach of its own, so nothing is cached
    rows.push(performance.now() - start);
  }
  console.log(`machine ${os.hostname()} (${os.cpus()[0].model}, ${os.cpus().length} threads); one warm cycle at reach 1: ${rows.map((r) => `${(r / 1000).toFixed(2)} s`).join(', ')}`);
  assert.ok(inTime(Math.max(...rows) < 1500), `one cycle under 1.5 s (slowest ${Math.max(...rows).toFixed(0)} ms)`);
}
if (process.argv.includes('--time')) {
  timing();
  process.exit(0);
}

// ---------------------------------------------------------------------------------------------------------------------
// 1b. The shape of the hour (GALAXY-LIFE 19.6). Two facts, kept apart.
{
  // Proof 5: the busiest minute for ALL lit meetings begun (A and B; cycles 7, 54, 101 together) falls after the turn of the
  // gaps (f 0.6, minute 36), and before the half hour when the universe never widens (WIDEST 1).
  let begun = [];
  const busiestBegun = (widest) => {
    const keep = cosmo.WIDTH.widest;
    cosmo.WIDTH.widest = widest;
    const bins = new Array(61).fill(0);
    try {
      for (const n of [7, 54, 101]) for (const m of G.meetingsOf(cycleOf(n))) if (m.tally !== 'C') bins[Math.floor(m.start * 60)] += 1;
    } finally {
      cosmo.WIDTH.widest = keep;
    }
    let best = 0;
    if (widest === 3) begun = bins;
    for (let i = 0; i < 61; i += 1) if (bins[i] > bins[best]) best = i;
    return best;
  };
  const wide = busiestBegun(3);
  // (Gathering gently they stand close in their threads from the start, so most begin as they light, at 21; the drawing in after the turn still brings a second rise.)
  if (GENTLY) {
    const [lull, after] = [begun.slice(30, 36), begun.slice(36, 42)].map((part, k) => (k === 0 ? Math.min(...part) : Math.max(...part)));
    assert.ok(wide < 30 && after > 3 * lull, `proof 5, gently: busiest as they light (minute ${wide}), and again after the turn (${lull} a minute before it, ${after} after)`);
  } else assert.ok(wide >= 36, `proof 5: the busiest minute for lit meetings begun falls after the turn (minute ${wide}; the second count: 37)`);
  const flat = busiestBegun(1);
  assert.ok(flat < 30, `proof 5: at WIDEST 1 it falls before the half hour (minute ${flat}; 24 when written)`);
  // A fact of its own (not proof 5): the GREAT ones under way, thinned by GREAT.thin, run about 40 at most at once, busiest near
  // the half hour (minutes 23 to 28 on all 20 cycles; cycle 336 is the busiest, Temp/cyclical/gl2/thin-share2.cjs).
  const busy = G.keptOf(G.meetingsOf(cycleOf(336)), 'gassy', G.thinOf(336));
  let most = 0;
  let at = 0;
  for (let s = 0; s <= 240; s += 1) {
    const f = s / 240;
    let on = 0;
    for (const m of busy) if (m.start <= f && m.end > f) on += 1;
    if (on > most) {
      most = on;
      at = f;
    }
  }
  assert.ok(most <= 40 && most >= 20, `the busiest cycle has about 40 great at most under way at once (${most})`);
  assert.ok(at * 60 >= 20 && at * 60 <= 32, `the great ones under way are busiest near the half hour (minute ${Math.round(at * 60)})`);
}

// ---------------------------------------------------------------------------------------------------------------------
// 2. The count, exactly.
const t0 = performance.now();
for (const n of [7, 54, 101]) {
  const cycle = cycleOf(n);
  const got = tuple(G.findMeetings(cycle));
  assert.deepEqual(got, GOLDEN[n], `cycle ${n} at reach 1: the count is ${GENTLY ? 'the one pinned' : "count2.cjs's"} (got ${JSON.stringify(got)})`);
  assert.equal(G.meetingsOf(cycle).length, got.A + got.B + got.C, 'meetingsOf is the true meetings');
}

// 3. The same at every DETAIL.
for (const n of [77, 7, 301]) {
  const by = ['low', 'medium', 'high'].map((d) => flat(G.meetingsOf(cycleOf(n, d))));
  assert.equal(by[0], by[2], `cycle ${n}: LOW's meetings are HIGH's`);
  assert.equal(by[1], by[2], `cycle ${n}: MEDIUM's meetings are HIGH's`);
  assert.ok(by[2].length > 100, `cycle ${n}: there are meetings to compare`);
}

// 4. Deterministic over two separate makings.
{
  const a = flat(G.meetingsOf(cycleOf(54)));
  const b = flat(G.meetingsOf(rails.makeCycle(0, 54, { detail: 'high' })));
  assert.equal(a, b, 'a second making of the cycle gives the same meetings');
}

// 5. The rules of a meeting, over three cycles.
for (const n of [7, 54, 101]) {
  const cycle = cycleOf(n);
  const list = G.meetingsOf(cycle);
  const pr = rails.patchRailsOf(cycle);
  const seen = new Set();
  const at = new Map();
  for (let q = 0; q < list.length; q += 1) {
    const m = list[q];
    if (q > 0) assert.ok(list[q - 1].start <= m.start, 'sorted by start');
    assert.ok(m.i < m.j, 'i is the lower');
    assert.ok(!seen.has(m.i * 1e6 + m.j), 'a pair is one meeting');
    seen.add(m.i * 1e6 + m.j);
    assert.ok(m.end > m.start, 'a meeting runs a while');
    assert.ok(m.start + m.len <= Math.min(pr.swallow[m.i], pr.swallow[m.j]), `cycle ${n}: a kept meeting fits before either galaxy is taken`);
    assert.equal(m.len, m.start >= 0.6 ? 4 / 60 : 8 / 60, 'eight minutes, four from THE TURN');
    for (const g of [m.i, m.j]) {
      if (!at.has(g)) at.set(g, []);
      at.get(g).push(m);
    }
  }
  // The lighter of a meeting has merged: it is in no meeting that begins after.
  const W8 = [sur.SURROUND.weights.dwarf, sur.SURROUND.weights.spiral, sur.SURROUND.weights.giant];
  const kinds = placesMod.placesOf(cycle).kind;
  for (const m of list) {
    const lighter = W8[kinds[m.i]] < W8[kinds[m.j]] ? m.i : m.j;
    for (const later of at.get(lighter)) assert.ok(later.start <= m.start, `cycle ${n}: galaxy ${lighter} merged at ${m.start} and met again at ${later.start}`);
  }
  for (const [g, ms] of at) {
    ms.sort((a, b) => a.start - b.start);
    for (let q = 1; q < ms.length; q += 1) assert.ok(ms[q].start >= ms[q - 1].end, `cycle ${n}: galaxy ${g} is in two meetings at once (${ms[q - 1].start}-${ms[q - 1].end}, ${ms[q].start})`);
  }
}

// 1b. Frozen inputs, nothing changed.
{
  const cycle = cycleOf(101);
  const dig = () => {
    const pr = rails.patchRailsOf(cycle);
    return [cycle.ripples, pr.ignite, pr.swallow, pr.qx, pr.qy, pr.d1, pr.d2].map((a) => Array.from(a.subarray(0, 4000)).join(',')).join('|');
  };
  Object.freeze(cycle);
  const before = dig();
  const list = G.meetingsOf(cycle);
  assert.equal(dig(), before, 'the cycle and its rails are not changed');
  Object.freeze(list);
  list.forEach((m) => Object.freeze(m));
  const snapshot = flat(list);
  for (const p of ['all', 'early', 60, 0]) G.keptOf(list, p);
  assert.equal(flat(list), snapshot, 'keptOf changes nothing it is given');
}

// 6. keptOf.
{
  const list = G.meetingsOf(cycleOf(54));
  assert.equal(G.keptOf(list, 'all'), list, "'all' is the list");
  assert.equal(G.GREAT.keep, 'gassy', 'the default is big and gassy, thinned (Luke, T1)');
  // Big and gassy: every B, and only A meetings whose lighter is at least a spiral and whose younger was lit under GREAT.gas, thinned.
  const gassyKept = G.keptOf(list, 'gassy');
  for (const m of gassyKept) assert.ok(m.tally === 'B' || (m.tally === 'A' && m.lighter >= 1 && m.youngest < G.GREAT.gas), 'gassy keeps only B and big young A');
  const bs = list.filter((m) => m.tally === 'B').length;
  const bKept = gassyKept.filter((m) => m.tally === 'B').length;
  assert.ok(bs < 8 || (bKept > 0 && bKept < bs), `gassy thins the B's with the rest (GALAXY-LIFE 19: ${bKept} of ${bs})`);
  const able = list.filter((m) => m.tally === 'A' && m.lighter >= 1 && m.youngest < G.GREAT.gas).length;
  const thinned = gassyKept.filter((m) => m.tally === 'A').length;
  assert.ok(Math.abs(thinned - able * G.GREAT.thin) < 0.25 * able * G.GREAT.thin + 3, `gassy thins by GREAT.thin (${thinned} of ${able})`);
  // A share keeps every B and about that share of the rest, each by its own lot (the same every time).
  const shared = G.keptOf(list, 0.1);
  assert.ok(list.filter((m) => m.tally === 'B').every((m) => shared.includes(m)), 'a share keeps every B');
  const rest = list.filter((m) => m.tally !== 'B');
  const keptRest = shared.filter((m) => m.tally !== 'B').length;
  assert.ok(keptRest > rest.length * 0.07 && keptRest < rest.length * 0.13, `a share of 0.1 keeps about a tenth of the rest (${keptRest} of ${rest.length})`);
  assert.equal(JSON.stringify(G.keptOf(list, 0.1)), JSON.stringify(shared), 'a share is the same every time');
  const sixty = G.keptOf(list, 60);
  assert.equal(sixty.length, 60, 'a number keeps that many');
  assert.ok(sixty.every((m) => list.includes(m)), 'only meetings it was given');
  for (let q = 1; q < sixty.length; q += 1) assert.ok(sixty[q - 1].start <= sixty[q].start, 'kept ones stay sorted by start');
  assert.deepEqual(G.keptOf(list, 60).map((m) => [m.i, m.j]), sixty.map((m) => [m.i, m.j]), 'the same pick every time');
  assert.equal(G.keptOf(list, 1e9).length, list.length, 'a number over the count keeps all');
  assert.equal(G.keptOf(list, 0).length, list.filter((m) => m.tally === 'B').length, 'a share of zero keeps only the B (a meeting that lights its galaxies is always great)');
  const meanStart = (k) => k.reduce((a, m) => a + m.start, 0) / k.length;
  assert.ok(Math.abs(meanStart(sixty) - meanStart(list)) < 0.06, `a number keeps ones spread over the hour like the whole (mean ${meanStart(sixty).toFixed(3)} against ${meanStart(list).toFixed(3)}), not the first sixty`);
  const early = G.keptOf(list, 'early');
  const before = (k) => k.filter((m) => m.start < G.GREAT.fallFrom);
  assert.equal(before(early).length, before(list).length, "'early' keeps every one before its fall");
  const lateAll = list.length - before(list).length;
  const lateKept = early.length - before(early).length;
  // As many late ones as their weights say (1 at fallFrom falling to lateWeight at POINT B), within the lot's noise.
  const owed = list.filter((m) => m.start >= G.GREAT.fallFrom).reduce((sum, m) => sum + 1 + (G.GREAT.lateWeight - 1) * Math.min(1, (m.start - G.GREAT.fallFrom) / (G.GREAT.until - G.GREAT.fallFrom)), 0);
  assert.ok(lateKept < lateAll && Math.abs(lateKept - owed) < 0.1 * owed, `'early' keeps fewer late ones, as their weights say (${lateKept} of ${lateAll}, owed ${owed.toFixed(0)})`);
  const lastThird = (k) => k.filter((m) => m.start > 0.7).length / Math.max(1, k.length);
  assert.ok(lastThird(early) < lastThird(list), "'early' has a smaller share of the last third than all");
  assert.deepEqual(G.keptOf(list, 'early').map((m) => [m.i, m.j]), early.map((m) => [m.i, m.j]), "'early' is the same every time");
}

// 7. The reach is read, and cached by reach.
{
  const cycle = cycleOf(101);
  const one = G.meetingsOf(cycle, 1);
  const two = G.meetingsOf(cycle, 2);
  assert.ok(two.length > one.length * 1.3, `reach 2 finds more than reach 1 (${two.length} against ${one.length})`);
  assert.equal(G.meetingsOf(cycle, 1), one, 'cached per reach: the same list again');
  assert.equal(G.meetingsOf(cycle), one, 'the default reach is 1');
}
if (!GENTLY) {
  const run = require('node:child_process').spawnSync(process.execPath, [__filename], { env: { ...process.env, GREAT_GENTLY: '1' }, encoding: 'utf8' });
  assert.equal(run.status, 0, `the map that gathers gently: ${/AssertionError[^\n]*/.exec(run.stderr)?.[0] ?? run.stderr.slice(0, 400)}`);
}
console.log(`check-cyclical-great: green (${((performance.now() - t0) / 1000).toFixed(1)} s)`);

