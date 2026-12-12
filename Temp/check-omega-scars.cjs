/**
 * CYCLICAL OMEGA's cosmology, C7: THE SCARS, each web grows along the last (`rails.ts` makeRipples, `SCARS`;
 * thinkers/OMEGA-STRUCTURE/COSMOLOGY.md). Pure: nothing drawn.
 *
 * Held here:
 *   1. from `SCARS.from` on, a cycle's ripples match the last cycle's by 0.55 to 0.72 on average over 12 cycles (their
 *      correlation over the grid; measured 0.63, each 0.53 to 0.69);
 *   2. before it, under 0.5 on average (each web new, as it was: only the old holes' bumps in common, measured 0.41), and
 *      the scars add at least 0.15;
 *   3. the share of the web's patches that are knots, threads and voids over 20 scarred cycles stays within 3 points of 20
 *      cycles before it.
 * (A cycle before `SCARS.from` the same to the bit as before C7: Temp/cyclical/c7-same.cjs, against main's own rails.)
 *
 * Compiled fresh on every run:
 *   npx tsc app/lib/backdrops/cyclical/rails.ts app/lib/backdrops/cyclical/places.ts --outDir Temp/omega-scars-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop
 */
const assert = require('node:assert/strict');
const path = require('node:path');

const OUT = process.env.SCARS_OUT || path.join(__dirname, 'omega-scars-out');
const R = require(path.join(OUT, 'cyclical/rails.js'));
const P = require(path.join(OUT, 'cyclical/places.js'));

const FROM = R.SCARS.from;
const made = new Map();
const cycle = (n) => {
  if (!made.has(n)) made.set(n, R.makeCycle(0, n));
  return made.get(n);
};
const match = (a, b) => {
  let ab = 0;
  let aa = 0;
  let bb = 0;
  let ma = 0;
  let mb = 0;
  for (let i = 0; i < a.length; i += 1) {
    ma += a[i];
    mb += b[i];
  }
  ma /= a.length;
  mb /= b.length;
  for (let i = 0; i < a.length; i += 1) {
    ab += (a[i] - ma) * (b[i] - mb);
    aa += (a[i] - ma) ** 2;
    bb += (b[i] - mb) ** 2;
  }
  return ab / Math.sqrt(aa * bb);
};

// 1 and 2.
const after = [];
const before = [];
for (let n = FROM + 1; n <= FROM + 12; n += 1) after.push(match(cycle(n).ripples, cycle(n - 1).ripples));
for (let n = FROM - 12; n < FROM; n += 1) before.push(match(cycle(n).ripples, cycle(n - 1).ripples));
const mean = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;
assert.ok(mean(after) >= 0.55 && mean(after) <= 0.72, `1. from cycle ${FROM} a web matches the last by ${mean(after).toFixed(3)} on average (0.55 to 0.72)`);
assert.ok(mean(before) < 0.5, `2. before the scars a web matches the last by ${mean(before).toFixed(3)} on average (under 0.5)`);
assert.ok(mean(after) - mean(before) >= 0.15, `2. the scars add ${(mean(after) - mean(before)).toFixed(3)} to the match (at least 0.15)`);

// 3.
const shares = (from) => {
  const count = { knot: 0, thread: 0, void: 0 };
  let all = 0;
  for (let n = from; n < from + 20; n += 1) {
    const places = P.placesOf(cycle(n));
    for (let p = 0; p < places.place.length; p += 1) {
      count[P.PLACE_IDS[places.place[p]]] += 1;
      all += 1;
    }
  }
  return Object.fromEntries(Object.entries(count).map(([k, v]) => [k, (100 * v) / all]));
};
const was = shares(FROM - 40);
const now = shares(FROM);
for (const key of ['knot', 'thread', 'void']) assert.ok(Math.abs(now[key] - was[key]) <= 3, `3. ${key}s ${now[key].toFixed(1)}% of the web with the scars, ${was[key].toFixed(1)}% before (within 3 points)`);

console.log(`check-omega-scars: ok (match with the last ${mean(after).toFixed(2)} on average from cycle ${FROM}, ${mean(before).toFixed(2)} before; knots ${now.knot.toFixed(1)} / threads ${now.thread.toFixed(1)} / voids ${now.void.toFixed(1)}%, before ${was.knot.toFixed(1)} / ${was.thread.toFixed(1)} / ${was.void.toFixed(1)})`);
