/**
 * CYCLICAL OMEGA's time rate across the dive hand-over (app/lib/backdrops/cyclical/rate-ladder.ts, PORTABLE: RATE):
 *   1. the shown rate is continuous through the hand-over: one step of fade of 1/60 (a one-second hand-over at 60 fps) moves it
 *      by at most (larger / smaller)^(1/60), and by at most 2.5x for every pair of rates the atlas could give (up to 1e18 apart);
 *      and the rungs meet: cosmos -> in(0), in(1) -> galaxy, galaxy -> out(0), out(1) -> cosmos with no jump at all;
 *   2. each engine's own rate is never 0 (nor NaN) at any rung, fade 0 and 1 included (D7: never frozen);
 *   3. the shown rate is monotone in fade (toward the galaxy on 'in', back on 'out'), and always between the two rates;
 *   4. wordsFor(x) is scaleWords(x), word for word, over a sweep of rates;
 *   5. 'in' at fade f and 'out' at fade 1 - f give the same rates;
 *   6. at 'cosmos' shown is cosmosRate, at 'galaxy' shown is galaxyRate, whatever the fade;
 *   7. junk (NaN, negative or over-1 fade, rates 0 / negative / NaN / infinite, unknown rung, missing fields) gives a stated sane
 *      answer: a bad rate is FALLBACK_RATE (1), fade is held to 0..1 and NaN is 0, an unknown rung is the cosmos; never NaN, never 0;
 *   8. pure: frozen inputs pass, the input is not touched, each call returns a fresh object.
 * The module is transpiled in memory. RATE_SRC names another source to test (the mutate script's plants).
 * Run: node Temp/check-cyclical-rate.cjs
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const ROOT = path.join(__dirname, '..', 'app', 'lib', 'backdrops');
const SRC = process.env.RATE_SRC || path.join(ROOT, 'cyclical', 'rate-ladder.ts');
const OPTS = { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } };

function load(file, req) {
  const js = ts.transpileModule(fs.readFileSync(file, 'utf8'), OPTS).outputText;
  const mod = { exports: {} };
  new Function('module', 'exports', 'require', js)(mod, mod.exports, req);
  return mod.exports;
}
const T = load(path.join(ROOT, 'shared', 'time-scale.ts'), () => ({}));
const importsSeen = [];
const R = load(SRC, (name) => {
  importsSeen.push(name);
  if (/^\.\.\/shared\/time-scale(\.ts)?$/.test(name)) return T;
  throw new Error(`rate-ladder.ts imports ${name}: only ../shared/time-scale is allowed`);
});

const FALLBACK = 1;
const PAIRS = [
  [1, 1],
  [1e6 * 31557600 * 0.028, 3600], // a cosmos rate about 1e12-ish against an hour a second
  [28e6 * 31557600, 86400],
  [1e-3, 1e15],
  [1e15, 1e-3],
  [86400, 86400 * 365.25],
  [3.1e14, 9.9e2],
  [1e-9, 1e9],
];
const STEP = 1 / 60;
const rel = (a, b) => Math.abs(a - b) / Math.max(Math.abs(a), Math.abs(b), 1e-300);
const at = (rung, fade, cosmosRate, galaxyRate) => Object.freeze({ rung, fade, cosmosRate, galaxyRate });
const ok = (r, tag) => {
  for (const k of ['cosmos', 'galaxy', 'shown']) assert.ok(Number.isFinite(r[k]) && r[k] > 0, `${tag}: ${k} is a finite number above 0 (${r[k]})`);
};

// Shape: the three numbers, nothing else.
{
  const r = R.rateAcross(at('in', 0.5, 100, 4));
  assert.deepEqual(Object.keys(r).sort(), ['cosmos', 'galaxy', 'shown'], 'returns cosmos, galaxy, shown');
}

for (const [c, g] of PAIRS) {
  const tag = `[${c} -> ${g}]`;
  const lo = Math.min(c, g);
  const hi = Math.max(c, g);

  // 1. Continuity.
  {
    const bound = Math.pow(hi / lo, STEP) * (1 + 1e-9);
    assert.ok(bound <= 2.5 || hi / lo > 1e18, `${tag} 1: test pair is inside the 1e18 range`);
    for (const rung of ['in', 'out']) {
      let prev = R.rateAcross(at(rung, 0, c, g)).shown;
      for (let i = 1; i <= 60; i += 1) {
        const now = R.rateAcross(at(rung, i * STEP > 1 ? 1 : i * STEP, c, g)).shown;
        const factor = Math.max(now / prev, prev / now);
        assert.ok(factor <= bound, `${tag} 1: ${rung} step ${i} moved ${factor}x, over ${bound}`);
        assert.ok(factor <= 2.5, `${tag} 1: ${rung} step ${i} moved ${factor}x, over 2.5`);
        prev = now;
      }
    }
    // Finer than a step too: 600 steps.
    let prev = R.rateAcross(at('in', 0, c, g)).shown;
    for (let i = 1; i <= 600; i += 1) {
      const now = R.rateAcross(at('in', Math.min(1, i / 600), c, g)).shown;
      assert.ok(Math.max(now / prev, prev / now) <= Math.pow(hi / lo, 1 / 600) * (1 + 1e-9), `${tag} 1: fine step ${i}`);
      prev = now;
    }
    // The rungs meet.
    const cosmos = R.rateAcross(at('cosmos', 0, c, g)).shown;
    const galaxy = R.rateAcross(at('galaxy', 0, c, g)).shown;
    assert.equal(R.rateAcross(at('in', 0, c, g)).shown, cosmos, `${tag} 1: cosmos meets in(0)`);
    assert.equal(R.rateAcross(at('in', 1, c, g)).shown, galaxy, `${tag} 1: in(1) meets galaxy`);
    assert.equal(R.rateAcross(at('out', 0, c, g)).shown, galaxy, `${tag} 1: galaxy meets out(0)`);
    assert.equal(R.rateAcross(at('out', 1, c, g)).shown, cosmos, `${tag} 1: out(1) meets cosmos`);
  }

  // 2. Never frozen, at every rung and fade (0 and 1 too).
  for (const rung of ['cosmos', 'in', 'galaxy', 'out']) {
    for (const fade of [0, 1e-12, 0.25, 0.5, 0.75, 1 - 1e-12, 1]) {
      const r = R.rateAcross(at(rung, fade, c, g));
      ok(r, `${tag} 2: ${rung} ${fade}`);
      assert.equal(r.cosmos, c, `${tag} 2: ${rung} ${fade}: the cosmos engine runs at its own rate`);
      assert.equal(r.galaxy, g, `${tag} 2: ${rung} ${fade}: the galaxy engine runs at its own rate`);
    }
  }

  // 3. Monotone in fade, and between the two rates.
  for (const rung of ['in', 'out']) {
    const dir = (g - c) * (rung === 'in' ? 1 : -1); // sign: which way it should move
    let prev = R.rateAcross(at(rung, 0, c, g)).shown;
    for (let i = 1; i <= 300; i += 1) {
      const r = R.rateAcross(at(rung, i / 300, c, g));
      assert.ok(r.shown >= lo && r.shown <= hi, `${tag} 3: ${rung} ${i}/300 shown ${r.shown} is between the two rates`);
      if (dir > 0) assert.ok(r.shown >= prev, `${tag} 3: ${rung} rises with fade (${i}/300)`);
      else if (dir < 0) assert.ok(r.shown <= prev, `${tag} 3: ${rung} falls with fade (${i}/300)`);
      else assert.equal(r.shown, prev, `${tag} 3: equal rates stay put`);
      prev = r.shown;
    }
    // And it does move: halfway is strictly between when the rates differ.
    if (c !== g) {
      const mid = R.rateAcross(at(rung, 0.5, c, g)).shown;
      assert.ok(mid > lo && mid < hi, `${tag} 3: ${rung} halfway is strictly between`);
      assert.ok(rel(mid, Math.sqrt(c * g)) < 1e-9, `${tag} 3: ${rung} halfway is the geometric mean`);
    }
  }

  // 5. Symmetric.
  for (let i = 0; i <= 40; i += 1) {
    const f = i / 40;
    const a = R.rateAcross(at('in', f, c, g));
    const b = R.rateAcross(at('out', 1 - f, c, g));
    for (const k of ['cosmos', 'galaxy', 'shown']) assert.ok(rel(a[k], b[k]) < 1e-12, `${tag} 5: in ${f} and out ${1 - f} agree on ${k} (${a[k]} vs ${b[k]})`);
  }

  // 6. The ends.
  for (const fade of [0, 0.3, 1, 7, NaN, -2]) {
    assert.equal(R.rateAcross(at('cosmos', fade, c, g)).shown, c, `${tag} 6: cosmos shows cosmosRate (fade ${fade})`);
    assert.equal(R.rateAcross(at('galaxy', fade, c, g)).shown, g, `${tag} 6: galaxy shows galaxyRate (fade ${fade})`);
  }
}

// 4. Words are scaleWords's.
{
  const sweep = [];
  for (let e = -6; e <= 22; e += 0.5) sweep.push(Math.pow(10, e), 3.7 * Math.pow(10, e));
  sweep.push(0, -1, -86400, NaN, Infinity, -Infinity, 1, 86400, 28e6 * 31557600);
  for (const x of sweep) assert.equal(R.wordsFor(x), T.scaleWords(x), `4: wordsFor(${x})`);
  assert.equal(R.wordsFor(28e6 * 31557600), '1 S = 28 MILLION YEARS', '4: the brief\'s example line');
  // And the shown rate of a blend reads through them.
  const r = R.rateAcross(at('in', 0.37, 31557600 * 28e6, 86400));
  assert.equal(R.wordsFor(r.shown), T.scaleWords(r.shown));
}

// 7. Junk.
{
  const BAD = [0, -5, NaN, Infinity, -Infinity, -0, undefined, null, '12', {}];
  for (const bad of BAD) {
    const a = R.rateAcross(at('in', 0.5, bad, 100));
    ok(a, `7: bad cosmosRate ${String(bad)}`);
    assert.equal(a.cosmos, FALLBACK, `7: bad cosmosRate ${String(bad)} is the fallback ${FALLBACK}`);
    assert.equal(a.galaxy, 100, '7: the good rate is kept');
    assert.ok(rel(a.shown, Math.sqrt(FALLBACK * 100)) < 1e-9, `7: and the blend uses the fallback (${a.shown})`);
    const b = R.rateAcross(at('out', 0.5, 100, bad));
    ok(b, `7: bad galaxyRate ${String(bad)}`);
    assert.equal(b.galaxy, FALLBACK, `7: bad galaxyRate ${String(bad)} is the fallback`);
    ok(R.rateAcross(at('galaxy', 1, bad, bad)), `7: both bad at galaxy`);
    ok(R.rateAcross(at('cosmos', 0, bad, bad)), `7: both bad at cosmos`);
    assert.equal(R.rateAcross(at('in', 0.5, bad, bad)).shown, FALLBACK, '7: both bad: the fallback shown');
  }
  // Fade held to 0..1, NaN is 0.
  const base = (f, rung = 'in') => R.rateAcross(at(rung, f, 10, 1000));
  assert.deepEqual(base(-3), base(0), '7: negative fade is 0');
  assert.deepEqual(base(-Infinity), base(0), '7: -Infinity fade is 0');
  assert.deepEqual(base(1.7), base(1), '7: fade over 1 is 1');
  assert.deepEqual(base(Infinity), base(1), '7: Infinity fade is 1');
  assert.deepEqual(base(NaN), base(0), '7: NaN fade is 0 on in');
  assert.deepEqual(base(undefined), base(0), '7: a missing fade is 0 on in');
  assert.equal(base(NaN, 'out').shown, 1000, '7: NaN fade on out is 0 through the way out: still the galaxy');
  assert.equal(base(-1, 'out').shown, 1000, '7: negative fade on out is 0: the galaxy end');
  assert.equal(base(5, 'out').shown, 10, '7: fade over 1 on out is 1: the cosmos end');
  // Unknown rung = cosmos; missing everything stays sane.
  assert.equal(R.rateAcross(at('sideways', 0.5, 10, 1000)).shown, 10, '7: an unknown rung is the cosmos');
  assert.equal(R.rateAcross(at(undefined, 0.5, 10, 1000)).shown, 10, '7: a missing rung is the cosmos');
  for (const empty of [{}, undefined, null]) {
    const e = R.rateAcross(empty);
    ok(e, '7: nothing given');
    assert.equal(e.shown, FALLBACK, '7: nothing given shows the fallback');
  }
  // Extreme but valid rates stay finite.
  for (const [c, g] of [[Number.MIN_VALUE, Number.MAX_VALUE], [Number.MAX_VALUE, Number.MIN_VALUE], [1e-300, 1e300]]) {
    for (const f of [0, 0.1, 0.5, 0.9, 1]) ok(R.rateAcross(at('in', f, c, g)), `7: extremes ${c} ${g} ${f}`);
  }
}

// 8. Pure.
{
  const input = { rung: 'in', fade: 0.4, cosmosRate: 1e12, galaxyRate: 1e4 };
  const copy = { ...input };
  const a = R.rateAcross(input);
  assert.deepEqual(input, copy, '8: the input is untouched');
  const b = R.rateAcross(input);
  assert.deepEqual(a, b, '8: same input, same answer');
  assert.notEqual(a, b, '8: a fresh object each call');
  a.shown = 5;
  assert.notEqual(R.rateAcross(input).shown, 5, '8: nothing is shared between calls');
  assert.doesNotThrow(() => structuredClone(a), '8: plain data');
  assert.deepEqual(importsSeen.filter((n) => !/time-scale/.test(n)), [], '8: imports only the shared time scale');
}

console.log('check-cyclical-rate: OK');
