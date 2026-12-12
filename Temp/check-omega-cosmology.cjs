/**
 * CYCLICAL OMEGA's cosmology, C1: the map and the clock (`app/lib/backdrops/cyclical/cosmology.ts`; thinkers/OMEGA-STRUCTURE/
 * COSMOLOGY.md; Luke, 2026-12-12: "Slow opening", "Your diagram's"). Pure: nothing drawn.
 *
 * Held here:
 *   1. the age never falls, meets every anchor (1,000 years at f 0.02, 380,000 at 0.08, 10 million at 0.20, 50 million at
 *      0.25), is continuous at every join, and stands still from POINT B;
 *   2. `fOfYears` undoes `yearsAt` to 1e-9 over 10,000 points;
 *   3. from dawn on it is OMEGA's own clock: for 2,000 ignitions (all at or after `IGNITE.from`) the years between two moments
 *      are `fate.ts`'s, to the year; the slow clock ends exactly where the first sun can light;
 *   4. `rateAt` is the slope (14 years a second at the bounce of an hour's cycle);
 *   5. the acts cover the cycle in order, his diagram's names, no line over 64 characters.
 *
 * Compiled fresh on every run:
 *   npx tsc app/lib/backdrops/cyclical/cosmology.ts app/lib/backdrops/cyclical/rails.ts --outDir Temp/omega-cosmology-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop
 */
const assert = require('node:assert/strict');
const path = require('node:path');

const OUT = process.env.COSMOLOGY_OUT || path.join(__dirname, 'omega-cosmology-out');
const K = require(path.join(OUT, 'cyclical/cosmology.js'));
const { YEARS_PER_CYCLE } = require(path.join(OUT, 'cyclical/fate.js'));
const { IGNITE } = require(path.join(OUT, 'cyclical/rails.js'));
const { STILL_FROM } = require(path.join(OUT, 'cyclical/cycle.js'));

// 1. The age.
{
  let was = -1;
  for (let k = 0; k <= 100_000; k += 1) {
    const f = k / 100_000;
    const y = K.yearsAt(f);
    assert.ok(y >= was, `the age never falls (at ${f}: ${y} after ${was})`);
    was = y;
  }
  for (const [f, years] of [[0, 0], [0.02, 1_000], [0.08, 380_000], [0.2, 10e6], [0.25, 50e6]]) {
    assert.ok(Math.abs(K.yearsAt(f) - years) <= years * 1e-9 + 1e-9, `at f ${f} the universe is ${years} years old (${K.yearsAt(f)})`);
    if (f > 0) assert.ok(Math.abs(K.yearsAt(f - 1e-9) - K.yearsAt(f + 1e-9)) < years * 1e-5, `and it is continuous there (${K.yearsAt(f - 1e-9)} against ${K.yearsAt(f + 1e-9)})`);
  }
  assert.equal(K.yearsAt(0.9), K.yearsAt(STILL_FROM), 'from POINT B the clock stands still');
  assert.ok(Math.abs(K.yearsAt(STILL_FROM) - 60.05e9) < 1e6, `POINT B is 60 billion years in (${K.yearsAt(STILL_FROM)})`);
}

// 2. Its inverse.
{
  let worst = 0;
  for (let k = 0; k < 10_000; k += 1) {
    const f = (k / 10_000) * STILL_FROM;
    worst = Math.max(worst, Math.abs(K.fOfYears(K.yearsAt(f)) - f));
  }
  assert.ok(worst < 1e-9, `fOfYears(yearsAt(f)) is f (worst ${worst})`);
}

// 3. From dawn on, OMEGA's own clock: the years a sun has burned are fate.ts's.
{
  assert.equal(K.AGES[K.AGES.length - 1][0], IGNITE.from, 'the slow clock ends where the first sun can light');
  let seed = 7;
  const rand = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
  for (let k = 0; k < 2000; k += 1) {
    const lit = IGNITE.from + rand() * (STILL_FROM - IGNITE.from);
    const f = lit + rand() * (STILL_FROM - lit);
    const fate = (f - lit) * YEARS_PER_CYCLE;
    assert.ok(Math.abs(K.yearsAt(f) - K.yearsAt(lit) - fate) < 1, `a sun lit at ${lit}, seen at ${f}: ${fate} years, as fate.ts says`);
  }
}

// 4. The rate.
{
  for (let k = 1; k < 2000; k += 1) {
    const f = (k / 2000) * STILL_FROM;
    const d = 1e-7;
    const slope = (K.yearsAt(f + d) - K.yearsAt(f - d)) / (2 * d);
    if ([0.02, 0.08, 0.2, 0.25].some((j) => Math.abs(j - f) < 2 * d)) continue;
    assert.ok(Math.abs(K.rateAt(f) - slope) <= slope * 1e-4 + 1e-6, `the rate at ${f} is the slope (${K.rateAt(f)} against ${slope})`);
  }
  const atBounce = K.rateAt(0) / 3600;
  assert.ok(atBounce > 13 && atBounce < 15, `at the bounce of an hour's cycle, ${atBounce.toFixed(1)} years a second`);
  assert.equal(K.rateAt(0.3), YEARS_PER_CYCLE, 'after dawn, a cycle a cycle');
  assert.equal(K.rateAt(0.9), 0, 'from POINT B, none');
}

// 5. The acts.
{
  const want = ['THE BIG BOUNCE', 'INFANT UNIVERSE', 'DISPERSAL', 'THE DARK AGES'];
  assert.deepEqual(K.ACTS.slice(0, 4).map((a) => a.name), want, "his diagram's names, in order");
  assert.equal(K.ACTS[0].from, 0, 'the acts start at the bounce');
  for (let k = 1; k < K.ACTS.length; k += 1) assert.ok(K.ACTS[k].from > K.ACTS[k - 1].from && K.ACTS[k].from < 1, `in order (${K.ACTS[k].id})`);
  for (const act of K.ACTS) assert.ok(act.line.length <= 64 && act.line.startsWith(act.name), `${act.id}'s line is its own and short (${act.line.length})`);
  assert.equal(K.actAt(0.01).id, 'infant');
  assert.equal(K.actAt(0.05).id, 'dispersal');
  assert.equal(K.actAt(0.999).id, 'pinch');
  assert.equal(new Set(K.ACTS.map((a) => a.id)).size, K.ACTS.length, 'no act twice');
  for (const id of ['bounce', 'infant', 'dispersal', 'dark-ages', 'phase-lock', 'dawn', 'event-horizon', 'point-b', 'shrink', 'pinch']) assert.ok(K.ACTS.some((a) => a.id === id), `${id} is there`);
}

console.log('check-omega-cosmology: OK (the age never falls, meets every anchor, continuous, still from POINT B; its inverse; from dawn fate.ts\'s years to the year; the rate its slope, 14 years a second at the bounce; the acts in order, his names, every line short)');
