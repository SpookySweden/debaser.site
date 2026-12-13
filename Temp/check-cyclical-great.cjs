/**
 * GL2b THE GREAT MEETINGS FINDER (app/lib/backdrops/cyclical/great.ts), held to count.cjs's numbers:
 *   1. great.ts reads no clock and draws no random; it is called with frozen inputs and changes none of them;
 *   2. at reach 1 over cycles 7, 54 and 101 (HIGH) the tallies A / B / C, the flybys, the unfit ones, the major ones and the
 *      places are EXACTLY count.cjs's (GOLDEN, taken from its sheet: A 414 415 145, and from a run of its own countCycle at
 *      reach 1 on these modules: `--reference` runs that and compares; it takes about a minute a cycle);
 *   3. the same meetings at LOW, MEDIUM and HIGH (cycle 77 and two more);
 *   4. the same on a second, separate making of the cycle (nothing kept between runs decides anything);
 *   5. no galaxy is in two meetings at once; every meeting fits before either galaxy is taken; one per pair; sorted by start;
 *   6. keptOf: 'all' is all; a number keeps that many, spread, from the meetings given; 'early' keeps every early one and
 *      fewer and fewer after f 0.45; the same every time; never touches the list it is given;
 *   7. a second reach (2) is a different, bigger count, so the reach is read; the cache is per reach;
 *   8. with --time (alone; run through heavy-step; prints the machine): one cycle under 1.5 s, rails and places warm.
 * Modules are transpiled in memory; relative imports resolve against the real source folder. GREAT_SRC names another
 * source to test (Temp/cyclical/mutate-great.cjs's plants).   Run: node Temp/check-cyclical-great.cjs [--reference]
 */
const assert = require('node:assert/strict');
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

// count.cjs's sheet and a run of its own countCycle (see --reference), reach 1, HIGH: [cycle, A, B, C, flyby, unfit, major, knot, thread, void].
const GOLDEN = {
  7: { A: 414, B: 1, C: 163, flyby: 81014, unfit: 5061, major: 542, knot: 139, thread: 291, void: 148 },
  54: { A: 415, B: 6, C: 130, flyby: 85262, unfit: 5068, major: 518, knot: 126, thread: 290, void: 135 },
  101: { A: 145, B: 0, C: 83, flyby: 78313, unfit: 4995, major: 218, knot: 21, thread: 122, void: 85 },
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
// The reference: count.cjs's countCycle (Temp/cyclical/gl2/count.cjs), at reach 1 only, on these modules.
function reference(cycle) {
  const [COLS, ROWS] = rails.LATTICES.high.matter;
  const N = COLS * ROWS;
  const { W, H } = rails;
  const SPACING = Math.sqrt((W * H) / N);
  const STEPS = 240;
  const FROM = 0.08;
  const UNTIL = 0.85;
  const WEIGHT = [sur.SURROUND.weights.dwarf, sur.SURROUND.weights.spiral, sur.SURROUND.weights.giant];
  const PLACE = ['void', 'thread', 'knot'];
  const fits = (start, takenAt) => start + (start >= 0.6 ? 4 / 60 : 8 / 60) <= takenAt;
  const near = (d, span) => (d > span / 2 ? d - span : d < -span / 2 ? d + span : d);
  const pr = rails.patchRailsOf(cycle);
  const pl = placesMod.placesOf(cycle);
  const open = new Map();
  const done = [];
  const busy = new Uint8Array(N);
  let before = null;
  for (let s = Math.ceil(FROM * STEPS); s <= Math.floor(UNTIL * STEPS); s += 1) {
    const f = s / STEPS;
    const P = rails.patchesAt(cycle, pr, f);
    const width = cosmo.widthAt(f);
    const cell = SPACING / width;
    const gc = Math.max(1, Math.floor(W / cell));
    const gr = Math.max(1, Math.floor(H / cell));
    const buckets = new Map();
    for (let i = 0; i < N; i += 1) {
      if (P.gone[i] === 1) continue;
      const k = (Math.floor((((P.x[i] % W) + W) % W) / (W / gc)) % gc) * gr + (Math.floor((((P.y[i] % H) + H) % H) / (H / gr)) % gr);
      if (!buckets.has(k)) buckets.set(k, []);
      buckets.get(k).push(i);
    }
    const within = new Map();
    for (const [k, list] of buckets) {
      const bx = Math.floor(k / gr);
      const by = k % gr;
      for (let ox = -1; ox <= 1; ox += 1) {
        for (let oy = -1; oy <= 1; oy += 1) {
          const other = buckets.get((((bx + ox) % gc) + gc) % gc * gr + ((((by + oy) % gr) + gr) % gr));
          if (other === undefined) continue;
          for (const i of list) {
            for (const j of other) {
              if (j <= i) continue;
              const d = Math.hypot(near(P.x[j] - P.x[i], W), near(P.y[j] - P.y[i], H)) * width;
              if (d <= SPACING) within.set(i * N + j, d);
            }
          }
        }
      }
    }
    for (const [key, m] of open) {
      if (within.has(key) && P.gone[m.i] === 0 && P.gone[m.j] === 0) continue;
      open.delete(key);
      m.taken = P.gone[m.i] === 1 || P.gone[m.j] === 1;
      busy[m.i] = 0;
      busy[m.j] = 0;
      done.push(m);
    }
    const fresh = before === null ? [] : [...within].filter(([key]) => !before.has(key)).sort((a, b) => a[1] - b[1]);
    before = within;
    for (const [key] of fresh) {
      const i = Math.floor(key / N);
      const j = key % N;
      if (busy[i] === 1 || busy[j] === 1) continue;
      busy[i] = 1;
      busy[j] = 1;
      const tally = pr.ignite[i] <= f && pr.ignite[j] <= f ? 'A' : pr.ignite[i] <= f + 0.02 && pr.ignite[j] <= f + 0.02 ? 'B' : 'C';
      const ki = pl.kind[i];
      const kj = pl.kind[j];
      open.set(key, { i, j, start: f, tally, place: PLACE[Math.max(pl.place[i], pl.place[j])], major: Math.min(WEIGHT[ki], WEIGHT[kj]) / Math.max(WEIGHT[ki], WEIGHT[kj]) >= 1 / 3, fit: fits(f, Math.min(pr.swallow[i], pr.swallow[j])) });
    }
  }
  for (const m of open.values()) {
    m.taken = true;
    done.push(m);
  }
  const t = { A: 0, B: 0, C: 0, flyby: done.filter((m) => !m.taken).length, unfit: done.filter((m) => m.taken && !m.fit).length, major: 0, knot: 0, thread: 0, void: 0 };
  for (const m of done.filter((x) => x.taken && x.fit)) {
    t[m.tally] += 1;
    if (m.major) t.major += 1;
    t[m.place] += 1;
  }
  return t;
}

if (process.argv.includes('--reference')) {
  for (const n of [7, 54, 101]) {
    const mine = tuple(G.findMeetings(cycleOf(n)));
    const ref = reference(cycleOf(n));
    console.log(n, JSON.stringify(ref));
    assert.deepEqual(mine, ref, `cycle ${n}: great.ts is count.cjs's count`);
  }
  console.log('reference: great.ts equals count.cjs on cycles 7, 54, 101');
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
  assert.ok(Math.max(...rows) < 1500, `one cycle under 1.5 s (slowest ${Math.max(...rows).toFixed(0)} ms)`);
}
if (process.argv.includes('--time')) {
  timing();
  process.exit(0);
}

// ---------------------------------------------------------------------------------------------------------------------
// 2. The count, exactly.
const t0 = performance.now();
for (const n of [7, 54, 101]) {
  const cycle = cycleOf(n);
  const got = tuple(G.findMeetings(cycle));
  assert.deepEqual(got, GOLDEN[n], `cycle ${n} at reach 1: the count is count.cjs's (got ${JSON.stringify(got)})`);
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
  assert.equal(G.GREAT.keep, 'all', 'the default is still all (not settled with Luke)');
  const sixty = G.keptOf(list, 60);
  assert.equal(sixty.length, 60, 'a number keeps that many');
  assert.ok(sixty.every((m) => list.includes(m)), 'only meetings it was given');
  for (let q = 1; q < sixty.length; q += 1) assert.ok(sixty[q - 1].start <= sixty[q].start, 'kept ones stay sorted by start');
  assert.deepEqual(G.keptOf(list, 60).map((m) => [m.i, m.j]), sixty.map((m) => [m.i, m.j]), 'the same pick every time');
  assert.equal(G.keptOf(list, 1e9).length, list.length, 'a number over the count keeps all');
  assert.equal(G.keptOf(list, 0).length, 0, 'zero keeps none');
  const meanStart = (k) => k.reduce((a, m) => a + m.start, 0) / k.length;
  assert.ok(Math.abs(meanStart(sixty) - meanStart(list)) < 0.06, `a number keeps ones spread over the hour like the whole (mean ${meanStart(sixty).toFixed(3)} against ${meanStart(list).toFixed(3)}), not the first sixty`);
  const early = G.keptOf(list, 'early');
  const before = (k) => k.filter((m) => m.start < G.GREAT.fallFrom);
  assert.equal(before(early).length, before(list).length, "'early' keeps every one before its fall");
  const lateAll = list.length - before(list).length;
  const lateKept = early.length - before(early).length;
  assert.ok(lateKept < 0.6 * lateAll && lateKept > 0, `'early' keeps fewer late ones (${lateKept} of ${lateAll})`);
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
console.log(`check-cyclical-great: green (${((performance.now() - t0) / 1000).toFixed(1)} s)`);

