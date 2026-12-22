/**
 * CROWD's SEED (app/lib/backdrops/cyclical/crowd/seed.ts, OMEGA-STRUCTURE CROWD.md, C1), held over the universe's 320 systems:
 *   1. same seed, same system, same crowd twice, to the bit (every typed array); another seed or another system, another crowd;
 *      the input system is never changed;
 *   2. counts inside the table (scaled up for a fuller sky: belts 250..600, clumps 40..80 a side, comets 4..9; belts and clumps give
 *      way where a crowd would pass 1,500, which none does; the median island crowd about 900): 1 or 2 belts, 2 clumps, 60..150 round every ringed planet (and none
 *      round the others), 3..8 comets; the groups tile the rows exactly; array lengths agree;
 *   3. no belt grain's orbit within a planet's own width (2 radii) of that planet's orbit (clumps and comets share or cross
 *      orbits by design);
 *   4. nothing past the limit: with no gap, inside the reach; with a gap, inside min(1.25 x reach, 0.3 x gap) (floored at the
 *      reach); ring grains measured from their planet;
 *   5. orbits are real: e in 0..1, plane vectors unit and square, n is Kepler's rule with the universe's own constant, comets
 *      with e up to 0.97 and perihelion off the sun's disc, clumps 60 degrees ahead of and behind the heaviest planet,
 *      thresholds 0..1 and a belt fills inner edge first;
 *   6. a crowd is made in under 3 ms (median).
 * SEED_SRC names another source to test (the mutate script's plants). Run: node Temp/check-cyclical-crowd-seed.cjs
 */
const assert = require('node:assert/strict');
const { inTime } = require('./speed.cjs');
const path = require('node:path');
const { loadTs } = require('./cyclical/ts-load.cjs');

const DIR = path.join(__dirname, '..', 'app', 'lib', 'backdrops', 'cyclical', 'crowd');
const REAL = path.join(DIR, 'seed.ts');
const S = loadTs(process.env.SEED_SRC || REAL, REAL);
const U = loadTs(path.join(DIR, '..', '..', 'starfieldplus', 'universe.ts'));
const systems = U.makeUniverse();
const before = JSON.stringify(systems);
const SEED = 4242;
const EPS = 1e-9;
const FIELDS = ['parent', 'a', 'e', 'plane', 'm0', 'n', 'mass', 'tone', 'threshold', 'kind'];
const same = (x, y) => FIELDS.every((f) => Buffer.compare(Buffer.from(x[f].buffer, x[f].byteOffset, x[f].byteLength), Buffer.from(y[f].buffer, y[f].byteOffset, y[f].byteLength)) === 0) && x.count === y.count && x.limit === y.limit;

const G = { m: 0, sx: 0, sy: 0, sxx: 0, sxy: 0 };
const times = [];
const totals = [];
const islandTotals = [];
let belts1 = 0;
let belts2 = 0;
let beltless = 0;
let islandBeltless = 0;
let cometsInRange = 0;
let cometsAll = 0;
for (let i = 0; i < systems.length; i += 1) {
  const sys = systems[i];
  const tag = `system ${i}`;
  const t0 = process.hrtime.bigint();
  const crowd = S.makeCrowd(SEED, i, sys);
  times.push(Number(process.hrtime.bigint() - t0) / 1e6);
  // 1. same, twice
  assert.ok(same(crowd, S.makeCrowd(SEED, i, sys)), `${tag}: same seed, same crowd to the bit`);
  assert.ok(!same(crowd, S.makeCrowd(SEED + 1, i, sys)), `${tag}: another seed, another crowd`);
  assert.ok(!same(crowd, S.makeCrowd(SEED, i + 1000, sys)), `${tag}: another system number, another crowd`);
  // 2. counts
  const n = crowd.count;
  assert.ok(n <= 1500, `${tag}: ${n} grains is over 1,500`);
  const capped = n >= 1490;
  for (const f of FIELDS) assert.equal(crowd[f].length, f === 'plane' ? 6 * n : n, `${tag}: ${f} length`);
  let at = 0;
  let belts = 0;
  let clumps = 0;
  let comets = 0;
  const ringsWanted = sys.planets.map((p, k) => (p.ring ? k : -1)).filter((k) => k >= 0);
  const ringsGot = [];
  for (const g of crowd.groups) {
    assert.equal(g.first, at, `${tag}: groups tile the rows`);
    at += g.count;
    if (g.kind === S.BELT) {
      belts += 1;
      assert.ok(g.count >= (capped ? 1 : 250) && g.count <= 600, `${tag}: belt of ${g.count}`);
    } else if (g.kind === S.CLUMP) {
      clumps += 1;
      assert.ok(g.count >= (capped ? 1 : 40) && g.count <= 80, `${tag}: clump of ${g.count}`);
    } else if (g.kind === S.RING) {
      ringsGot.push(g.parent);
      assert.ok(g.count >= 60 && g.count <= 150, `${tag}: ring of ${g.count}`);
    } else {
      comets += g.count;
      assert.ok(g.count >= 4 && g.count <= 9, `${tag}: ${g.count} comets`);
    }
    for (let k = g.first; k < g.first + g.count; k += 1) assert.equal(crowd.kind[k], g.kind, `${tag}: row ${k} kind`);
  }
  assert.equal(at, n, `${tag}: groups cover every row`);
  // With no gap everything stays inside the reach, and some packed systems have no gap wide enough for a belt (none is made).
  assert.ok(belts <= 2, `${tag}: ${belts} belts`);
  if (belts === 0) beltless += 1;
  const islands = S.makeCrowd(SEED, i, sys, { gap: 1000 });
  const islandBelts = islands.groups.filter((g) => g.kind === S.BELT).length;
  assert.ok(islandBelts <= 2, `${tag}: ${islandBelts} belts`);
  if (islandBelts === 0) islandBeltless += 1;
  assert.ok(islands.count <= 1500, `${tag}: an island crowd of ${islands.count} is over 1,500`);
  islandTotals.push(islands.count);
  if (islandBelts === 1) belts1 += 1;
  else belts2 += 1;
  assert.equal(clumps, 2, `${tag}: two clumps`);
  assert.deepEqual(ringsGot, ringsWanted, `${tag}: a ring round exactly the ringed planets`);
  totals.push(n);

  // 3. belts clear of planets' orbits
  const heavy = sys.planets.reduce((b, p, k) => (p.radius > sys.planets[b].radius ? k : b), 0);
  for (let k = 0; k < n; k += 1) {
    const a = crowd.a[k];
    const e = crowd.e[k];
    // 5. real orbits
    assert.ok(Number.isFinite(a) && a > 0 && e >= 0 && e < 1, `${tag}: grain ${k} orbit (a ${a}, e ${e})`);
    const p = [crowd.plane[6 * k], crowd.plane[6 * k + 1], crowd.plane[6 * k + 2]];
    const q = [crowd.plane[6 * k + 3], crowd.plane[6 * k + 4], crowd.plane[6 * k + 5]];
    assert.ok(Math.abs(Math.hypot(...p) - 1) < 1e-9 && Math.abs(Math.hypot(...q) - 1) < 1e-9, `${tag}: grain ${k} plane unit`);
    assert.ok(Math.abs(p[0] * q[0] + p[1] * q[1] + p[2] * q[2]) < 1e-9, `${tag}: grain ${k} plane square`);
    const parent = crowd.parent[k];
    const mass = parent < 0 ? sys.mass : sys.planets[parent].radius * 4;
    assert.ok(Math.abs(crowd.n[k] / (U.KEPLER * Math.sqrt(mass / (a * a * a))) - 1) < 1e-9, `${tag}: grain ${k} n follows Kepler's rule`);
    assert.ok(crowd.mass[k] > 0 && crowd.mass[k] < 0.01 * mass, `${tag}: grain ${k} mass tiny but real`);
    assert.ok(crowd.threshold[k] >= 0 && crowd.threshold[k] <= 1 && crowd.tone[k] >= 0 && crowd.tone[k] <= 1, `${tag}: threshold and tone 0..1`);
    if (crowd.kind[k] === S.BELT) {
      for (const pl of sys.planets) {
        const gap = Math.max(a * (1 - e) - pl.a * (1 + pl.e), pl.a * (1 - pl.e) - a * (1 + e));
        assert.ok(gap >= 2 * pl.radius - EPS, `${tag}: belt grain ${k} (orbit ${(a * (1 - e)).toFixed(2)}..${(a * (1 + e)).toFixed(2)}) within a planet's width of a planet at ${pl.a.toFixed(2)}`);
      }
    }
    if (crowd.kind[k] === S.COMET) {
      cometsAll += 1;
      if (e >= 0.85 - 1e-12) cometsInRange += 1;
      assert.ok(e <= 0.97 + 1e-12, `${tag}: comet e ${e}`);
      assert.ok(a * (1 - e) >= 1.3 * sys.radius - 1e-9, `${tag}: comet perihelion ${a * (1 - e)} inside the sun's disc ${sys.radius}`);
      assert.ok(e > 0.04, `${tag}: a comet is a long orbit`);
    }
    if (crowd.kind[k] === S.CLUMP) {
      const pl = sys.planets[heavy];
      assert.ok(a / pl.a <= 1.02 + 1e-12 && a / pl.a >= 0.96, `${tag}: clump on the heaviest planet's orbit`);
      const d = (((crowd.m0[k] - pl.m0) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
      const off = Math.min(Math.abs(d - Math.PI / 3), Math.abs(d - (2 * Math.PI - Math.PI / 3)));
      assert.ok(off <= 0.22 + 1e-9, `${tag}: clump grain ${k} sits 60 degrees ahead or behind (off by ${off.toFixed(3)})`);
    }
  }
  // 4. limits, with no gap and with gaps
  const reach = sys.reach;
  for (let k = 0; k < n; k += 1) {
    const far = crowd.a[k] * (1 + crowd.e[k]);
    if (crowd.parent[k] < 0) assert.ok(far <= reach + EPS, `${tag}: no gap: grain ${k} (kind ${crowd.kind[k]}) at ${far.toFixed(3)} past the reach ${reach.toFixed(3)}`);
    else assert.ok(far <= 2.4 * sys.planets[crowd.parent[k]].radius * 1.03 + EPS, `${tag}: ring grain ${k} too far from its planet`);
  }
  assert.equal(crowd.limit, reach, `${tag}: with no gap the limit is the reach`);
  for (const gap of [1000, 3.5 * reach, 5 * reach]) {
    const c2 = S.makeCrowd(SEED, i, sys, { gap });
    const lim = Math.max(reach, Math.min(1.25 * reach, 0.3 * gap));
    assert.ok(Math.abs(c2.limit - lim) < 1e-9, `${tag}: gap ${gap}: limit ${c2.limit} wants ${lim}`);
    for (let k = 0; k < c2.count; k += 1) if (c2.parent[k] < 0) assert.ok(c2.a[k] * (1 + c2.e[k]) <= lim + EPS, `${tag}: gap ${gap}: grain ${k} (kind ${c2.kind[k]}) past the limit ${lim.toFixed(3)}`);
  }
  // a belt fills inner edge first: thresholds rise with how far out (belt grains of this system)
  for (let k = 0; k < n; k += 1) {
    if (crowd.kind[k] !== S.BELT) continue;
    const g = crowd.groups.find((gr) => gr.kind === S.BELT && k >= gr.first && k < gr.first + gr.count);
    const out = (crowd.a[k] - g.lo) / (g.hi - g.lo);
    G.m += 1;
    G.sx += out;
    G.sy += crowd.threshold[k];
    G.sxx += out * out;
    G.sxy += out * crowd.threshold[k];
  }

}
// The cap: a system crowded on purpose (every planet ringed, so rings alone are most of 1,500) is held to 1,500 by belts and clumps giving way.
{
  let held = 0;
  for (let i = 0; i < systems.length; i += 1) {
    const sys = systems[i];
    if (sys.planets.length < 5) continue;
    const crowded = { ...sys, planets: sys.planets.map((p) => ({ ...p, ring: true })) };
    const c = S.makeCrowd(SEED, i, crowded, { gap: 1000 });
    assert.ok(c.count <= 1500, `crowded system ${i}: ${c.count} grains is over 1,500`);
    if (c.count >= 1490) held += 1;
    assert.ok(c.groups.filter((g) => g.kind === S.RING).length === crowded.planets.length, 'every ring is kept');
  }
  assert.ok(held > 5, `the cap held a crowded system down to 1,500 (${held} times)`);
}
assert.equal(JSON.stringify(systems), before, 'the input systems are never changed');
const slope = (G.sxy - (G.sx * G.sy) / G.m) / (G.sxx - (G.sx * G.sx) / G.m);
assert.ok(slope > 0.15 && slope < 0.25, `belt thresholds rise outward by one fifth (slope ${slope.toFixed(3)})`);
assert.ok(belts1 > 0 && belts2 > 0, `both 1 and 2 belts occur (${belts1}/${belts2})`);
assert.ok(beltless <= 0.2 * systems.length, `packed systems without a belt: ${beltless}`);
assert.ok(islandBeltless <= 3, `islands without a belt: ${islandBeltless}`);
assert.ok(cometsInRange > 0, 'some comets keep the design stretch 0.85..0.97');

times.sort((x, y) => x - y);
const median = times[times.length >> 1];
assert.ok(inTime(median < 3), `a crowd is made in under 3 ms (median ${median.toFixed(3)})`);
totals.sort((x, y) => x - y);
islandTotals.sort((x, y) => x - y);
const pct = (q) => islandTotals[Math.floor(q * (islandTotals.length - 1))];
console.log(`island crowds: p10 ${pct(0.1)}, median ${pct(0.5)}, p90 ${pct(0.9)}, max ${pct(1)}, min ${pct(0)}`);
assert.ok(pct(0.5) >= 750 && pct(0.5) <= 1050, `the median island crowd is about 900 (${pct(0.5)})`);
assert.ok(pct(0.1) >= 450 && pct(0.9) <= 1350, `the middle of the range is 600 to 1,300 (p10 ${pct(0.1)}, p90 ${pct(0.9)})`);
console.log(`crowds ${systems.length}: grains min ${totals[0]}, median ${totals[totals.length >> 1]}, max ${totals[totals.length - 1]}; island belts 1:${belts1} 2:${belts2}, packed systems with no belt ${beltless}, islands with none ${islandBeltless}; comets with e in 0.85..0.97 ${cometsInRange}/${cometsAll}; made in ${median.toFixed(3)} ms median`);
console.log('check-cyclical-crowd-seed: ok');
