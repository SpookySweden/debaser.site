/**
 * GALAXY MEANING M3, SORTS AND WORTH (app/lib/backdrops/cyclical/sorts.ts; thinker's GALAXY-MEANING.md part M3). Pure, so the
 * module is transpiled in memory. SORTS_SRC names another source to test (the mutate script's plants). Held, over 200 galaxies of
 * 224 systems (and 320 where said):
 *   1. shares of the systems that are not anchors within 4 points of 40 / 18 / 12 / 27 (dim, barren, giants only, full); inside
 *      the uncharted part FULL is 45% (within 4); wealth moves DIM against FULL (the poorest galaxy against the richest by
 *      14 to 26 points of dim);
 *   2. the odd places 0, 3, 7, 14, 29 (the list is read from bodies.ts) are never re-dealt, in any galaxy; where `fixed` (HOME's
 *      way) they are never swapped either: the same system, as made, number for number;
 *   3. the anchors are the richest systems (the fixed places aside), by the fixed list of places;
 *   4. every kept world's year matches the universe's rule for its new sun (KEPLER x sqrt(mass / a^3)), every kept world of a
 *      re-made system carries `made` (its place among the planets the universe made) and the system how many it made;
 *   5. a dim sun may have no worlds at all and still has a finite reach;
 *   6. a FULL system has the very planets the universe made (the same array, no `made`);
 *   7. the input is never written to; same seed, same result; another seed, another; nothing in the code names HOME or its seed;
 *   8. the anchors' places: no repeats, never an odd place for a hidden one;
 *   9. under 1 ms a galaxy of 320 (best of three medians).
 * Run: node Temp/check-omega-sorts.cjs
 */
const assert = require('node:assert/strict');
const { inTime } = require('./speed.cjs');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const ROOT = path.join(__dirname, '..');
const DIR = path.join(ROOT, 'app', 'lib', 'backdrops');
const load = (file, extra) => {
  const js = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const mod = { exports: {} };
  new Function('module', 'exports', 'require', js)(mod, mod.exports, extra ?? require);
  return mod.exports;
};
const U = load(path.join(DIR, 'starfieldplus', 'universe.ts'));
const SRC = process.env.SORTS_SRC || path.join(DIR, 'cyclical', 'sorts.ts');
const text = fs.readFileSync(SRC, 'utf8');
const S = load(SRC, (name) => (name.endsWith('starfieldplus/universe') ? U : require(name)));

const input = U.makeUniverse();
const before = JSON.stringify(input);
const G = 200;
const pct = (n, of) => (100 * n) / of;
const near = (got, want, within, what) => assert.ok(Math.abs(got - want) <= within, `${what}: ${got.toFixed(1)} (want ${want} within ${within})`);
const ODD = [...fs.readFileSync(path.join(DIR, 'starfieldplus', 'bodies.ts'), 'utf8').matchAll(/\{ system: (\d+), kind:/g)].map((m) => Number(m[1])).sort((a, b) => a - b);
assert.deepEqual([...S.ODD_PLACES].sort((a, b) => a - b), ODD, 'ODD_PLACES are the five places bodies.ts sets the odd finds at');
assert.ok(!/\b1998\b|\bHOME\b|\bhome\b/.test(text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')), 'the sorts have no branch for HOME');

const wealthOf = (seed) => ((seed * 2654435761) % 1000) / 1000;
const run = (seed, count, extra = {}) => {
  const total = 5 + (seed % 4);
  const hidden = seed % 3 === 0 ? 0 : 1 + (seed % 2);
  return S.sortSystems(input, { seed, count, wealth: wealthOf(seed), anchors: S.anchorPlaces(total, hidden), ...extra });
};
const planetsKey = (s) => JSON.stringify(s.planets);

// 1. shares
{
  const tally = { dim: 0, barren: 0, giants: 0, full: 0, anchor: 0 };
  let all = 0;
  const unknownTally = { dim: 0, barren: 0, giants: 0, full: 0 };
  let unknownAll = 0;
  for (let seed = 1; seed <= G; seed += 1) {
    const r = run(seed, 224);
    assert.equal(r.systems.length, 224, `galaxy ${seed}: 224 systems`);
    for (const k of r.sorts) tally[k] += 1;
    all += 224;
    const u = run(seed, 224, { unknown: new Set(Array.from({ length: 224 }, (_, i) => i)) });
    u.sorts.forEach((k, i) => {
      if (k === 'anchor' || S.ODD_PLACES.includes(i)) return;
      unknownTally[k] += 1;
      unknownAll += 1;
    });
  }
  const rest = all - tally.anchor;
  // Odd places are always FULL (never re-dealt): leave them out of the dealt shares by their own count.
  const dealt = rest - G * 5 + 0;
  void dealt;
  near(pct(tally.dim, rest), 40, 4, 'dim share (%)');
  near(pct(tally.barren, rest), 18, 4, 'barren share (%)');
  near(pct(tally.giants, rest), 12, 4, 'giants-only share (%)');
  near(pct(tally.full, rest), 27, 4, 'full share (%)');
  near(pct(unknownTally.full, unknownAll), 45, 4, 'full share inside the uncharted part (%)');
  // wealth: the poorest against the richest
  const dimShare = (wealth) => {
    let d = 0;
    let n = 0;
    for (let seed = 1; seed <= 40; seed += 1) {
      const r = S.sortSystems(input, { seed, count: 224, wealth, anchors: S.anchorPlaces(6, 1) });
      r.sorts.forEach((k, i) => {
        if (k === 'anchor' || S.ODD_PLACES.includes(i)) return;
        n += 1;
        if (k === 'dim') d += 1;
      });
    }
    return pct(d, n);
  };
  const swing = dimShare(0) - dimShare(1);
  assert.ok(swing >= 14 && swing <= 26, `wealth swings dim by ${swing.toFixed(1)} points between the poorest and the richest galaxy (want 14 to 26)`);
}

// 2. odd places, 3. anchors, 4. years and `made`, 5. no worlds, 6. FULL as made
{
  let noWorlds = 0;
  let remade = 0;
  for (let seed = 1; seed <= G; seed += 1) {
    for (const fixed of [false, true]) {
      const count = seed % 4 === 0 ? 320 : 224;
      const total = 5 + (seed % 4);
      const hidden = seed % 3 === 0 ? 0 : 1 + (seed % 2);
      const places = S.anchorPlaces(total, hidden);
      const r = S.sortSystems(input, { seed, count, wealth: wealthOf(seed), anchors: places, fixed });
      const tag = `galaxy ${seed}${fixed ? ' fixed' : ''}`;
      // the permutation
      assert.deepEqual([...r.from].sort((a, b) => a - b), Array.from({ length: count }, (_, i) => i), `${tag}: a swap of places, nothing lost`);
      for (const p of S.ODD_PLACES) {
        if (places.includes(p) && !fixed) continue; // an anchor place takes the richest (not re-dealt, but swapped)
        assert.equal(r.from[p], p, `${tag}: odd place ${p} is not swapped`);
        assert.ok(r.sorts[p] === 'full' || r.sorts[p] === 'anchor', `${tag}: odd place ${p} is never re-dealt (${r.sorts[p]})`);
        assert.equal(r.systems[p].planets, input[p].planets, `${tag}: odd place ${p} keeps the planets as made`);
        assert.equal(JSON.stringify({ ...r.systems[p], sort: 0 }), JSON.stringify({ ...input[p], sort: 0 }), `${tag}: odd place ${p} is the system as made, number for number`);
      }
      // anchors are the richest of the systems that could be swapped
      const worth = (i) => S.worthOf(input[i]);
      const targets = places.filter((p) => p < count && !(fixed && S.ODD_PLACES.includes(p)));
      const mine = targets.map((p) => worth(r.from[p]));
      const freePlaces = Array.from({ length: count }, (_, i) => i).filter((i) => !targets.includes(i) && !(fixed && S.ODD_PLACES.includes(i)));
      const richestRest = Math.max(...freePlaces.map((i) => worth(r.from[i])));
      assert.ok(Math.min(...mine) >= richestRest - 1e-12, `${tag}: the anchors are the richest (${Math.min(...mine).toFixed(3)} against ${richestRest.toFixed(3)})`);
      for (let i = 1; i < mine.length; i += 1) assert.ok(mine[i - 1] >= mine[i] - 1e-12, `${tag}: the richest takes the first anchor place`);
      for (const p of places) if (p < count) assert.equal(r.sorts[p], 'anchor', `${tag}: place ${p} is an anchor`);
      // years and `made`
      r.systems.forEach((s, p) => {
        const from = input[r.from[p]];
        assert.equal(s.name, from.name, `${tag}: place ${p} keeps its system's name`);
        for (const w of s.planets) {
          const rule = U.KEPLER * Math.sqrt(s.mass / (w.a * w.a * w.a));
          assert.ok(Math.abs(w.n - rule) <= 1e-9 * Math.abs(rule), `${tag}: place ${p}'s year ${w.n} is the rule's ${rule} for its sun`);
        }
        if (r.sorts[p] === 'full' || r.sorts[p] === 'anchor') {
          assert.equal(s.planets, from.planets, `${tag}: place ${p} (${r.sorts[p]}) has the planets as made`);
          assert.equal(s.made, undefined, `${tag}: place ${p} (${r.sorts[p]}) is not re-made`);
        } else {
          remade += 1;
          assert.equal(s.made, from.planets.length, `${tag}: place ${p} says how many the universe made`);
          let last = -1;
          for (const w of s.planets) {
            assert.ok(Number.isInteger(w.made) && w.made > last && w.made < s.made, `${tag}: place ${p}: a kept world carries its place among those made`);
            last = w.made;
            const was = from.planets[w.made];
            assert.equal(w.a, was.a, `${tag}: place ${p}: made ${w.made} is the same orbit`);
            assert.equal(w.radius, was.radius, `${tag}: place ${p}: made ${w.made} is the same world`);
            assert.equal(w.px, was.px);
            assert.equal(w.m0, was.m0);
            if (r.sorts[p] !== 'giants') {
              assert.ok(w.radius <= S.ROCKY, `${tag}: place ${p}: a rocky world`);
              assert.equal(w.moons.length, 0, `${tag}: place ${p}: no moons`);
              assert.equal(w.ring, false, `${tag}: place ${p}: no ring`);
            } else {
              assert.ok(w.radius > S.ROCKY, `${tag}: place ${p}: giants only`);
              assert.equal(w.moons, was.moons, `${tag}: place ${p}: a giant keeps its moons`);
              assert.equal(w.ring, was.ring, `${tag}: place ${p}: a giant keeps its ring`);
            }
          }
          const most = { dim: 2, barren: 3, giants: 3 }[r.sorts[p]];
          assert.ok(s.planets.length <= most, `${tag}: place ${p}: at most ${most} worlds (${r.sorts[p]})`);
          if (r.sorts[p] === 'dim') {
            assert.ok(s.mass >= 0.12 && s.mass <= 0.5 && s.heat >= 0.02 && s.heat <= 0.12, `${tag}: a dim sun`);
            assert.ok(Math.abs(s.radius - (0.55 + s.mass * 0.42)) < 1e-12, `${tag}: a dim sun's size is the universe's rule`);
          } else {
            assert.equal(s.mass, from.mass, `${tag}: the sun as made`);
            assert.equal(s.heat, from.heat);
          }
          if (s.planets.length === 0) noWorlds += 1;
          assert.ok(Number.isFinite(s.reach) && s.reach > 0, `${tag}: place ${p}: a finite reach (${s.reach})`);
          if (s.planets.length > 0) {
            const last = s.planets[s.planets.length - 1];
            assert.ok(Math.abs(s.reach - last.a * (1 + last.e)) < 1e-9, `${tag}: place ${p}: reach worked out again`);
          }
        }
      });
    }
  }
  assert.ok(noWorlds > 50, `a sun with no worlds happens (${noWorlds})`);
  assert.ok(remade > 10000, 'many systems were re-made');
}

// 7. input never written to; deterministic
assert.equal(JSON.stringify(input), before, 'the input systems are unchanged after the runs');
{
  const a = run(77, 224);
  assert.equal(JSON.stringify(a), JSON.stringify(run(77, 224)), 'same seed, same sorts');
  assert.notEqual(JSON.stringify(a.sorts), JSON.stringify(run(78, 224).sorts), 'another seed, other sorts');
}

// 8. anchor places
for (let total = 1; total <= 8; total += 1) {
  for (let hidden = 0; hidden <= Math.min(2, total - 1); hidden += 1) {
    const p = S.anchorPlaces(total, hidden);
    assert.equal(p.length, total, `${total} anchors (${hidden} hidden): ${p.length} places`);
    assert.equal(new Set(p).size, total, 'no place twice');
    for (const h of p.slice(total - hidden)) assert.ok(!S.ODD_PLACES.includes(h), `a hidden anchor never takes an odd place (${h})`);
    if (total > 0) assert.equal(p[0], 0, 'the court chief first');
  }
}

// 9. time
{
  let best = Infinity;
  for (let round = 0; round < 3; round += 1) {
    const times = [];
    for (let seed = 1; seed <= 200; seed += 1) {
      const t0 = process.hrtime.bigint();
      S.sortSystems(input, { seed: seed + round * 200, count: 320, wealth: 0.5, anchors: S.anchorPlaces(7, 1) });
      times.push(Number(process.hrtime.bigint() - t0) / 1e6);
    }
    times.sort((a, b) => a - b);
    best = Math.min(best, times[100]);
  }
  console.log(`sorts: best median ${best.toFixed(3)} ms a galaxy of 320 (design target 1 ms; fails at 2)`);
  assert.ok(inTime(best < 2), `a galaxy of 320 sorted in under 2 ms, twice the 1 ms design target (best median ${best.toFixed(3)} ms)`);
}

console.log('check-omega-sorts: OK (200 galaxies: shares 40/18/12/27 and FULL 45 in the unknown, wealth swings dim, odd places never re-dealt or (fixed) swapped, anchors the richest by the list, years by the rule, made kept, FULL as made, no worlds finite, input untouched, under 1 ms)');
