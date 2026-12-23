/**
 * THE WEATHER KEEPS TIME AND BACKWARDS (R1205-19, Luke, 2026-12-05: "Yes, small push (Recommended)"): a planet's clouds,
 * storms, lightning and its own turning go at TIME's pace, as the planets round their suns do, and with BACKWARDS they unwind.
 * The same clock gives the same weather whichever way it was come to: gone back, every step is the one seen on the way out;
 * gone back past the moment you arrived, it is what a visitor arriving then would see. At TIME 1 nothing changed.
 * Inside CYCLICAL OMEGA's galaxies only (`features.omega`). STARFIELDPLUS is frozen (Luke, 2026-12-06, tag starfieldplus-1):
 * its weather, its planets' turning and its air's lightning keep the sky's steady clock whatever TIME and BACKWARDS say.
 *
 *   npx tsc app/lib/backdrops/starfieldplus/bodies.ts app/lib/backdrops/starfieldplus/layers.ts app/lib/backdrops/starfieldplus/air.ts app/lib/backdrops/starfieldplus/sim.ts app/lib/backdrops/starfieldplus/def.ts app/lib/backdrops/engine.ts app/lib/backdrops/knobs.ts --outDir Temp/starfield-weather-time-out --rootDir app/lib --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop
 *
 * Alone (the red-first proof): `node Temp/check-starfield-weather-time.cjs [out]`, `out` a compiled copy's folder.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const given = path.resolve(process.argv[2] ?? path.join(__dirname, 'starfield-weather-time-out'));
const OUT = fs.existsSync(path.join(given, 'backdrops', 'starfieldplus', 'sim.js')) ? path.join(given, 'backdrops') : given;
const ST = require(path.join(OUT, 'starfieldplus/sim.js'));
const CL = require(path.join(OUT, 'starfieldplus/climate.js'));
const SK = require(path.join(OUT, 'starfieldplus/sky.js'));
const K = require(path.join(OUT, 'knobs.js'));
const E = require(path.join(OUT, 'engine.js'));
const DEF = require(path.join(OUT, 'starfieldplus/def.js')).STARFIELD_PLUS_DEF;

let passed = 0;
const faults = [];
const ok = (condition, message) => {
  if (condition) passed += 1;
  else faults.push(message);
};

const [W, H] = [320, 180];
const env = { w: W, h: H, pointer: null, solids: [], random: () => 0.5 };
const palette = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel((n * 97 + 20) % 256, (n * 57 + 140) % 256, (n * 151 + 60) % 256)]));
const valuesOf = (changes = {}) => K.parseValues(DEF, { ...DEF.defaults, twinkle: 0, moments: 0, afterglow: 0, stars: 0, ...changes });
const engine = ST.starfieldplusEngine;
const FIELDS = ['heat', 'east', 'north', 'wet', 'cloud', 'storm'];
const apart = (a, b) => {
  let most = 0;
  for (const f of FIELDS) for (let n = 0; n < a[f].length; n += 1) most = Math.max(most, Math.abs(a[f][n] - b[f][n]));
  return most;
};
const copy = (g) => ({ tick: g.tick, ...Object.fromEntries(FIELDS.map((f) => [f, Float32Array.from(g[f])])) });

/** A sky of its own with the first planet with air of system `k` followed, its weather caught up. */
function follow(features, values, k = 3) {
  const s = ST.newStars(W, H, { features });
  engine.step(s, values, env);
  const p = s.systems[k].planets.findIndex((_, i) => CL.conditionsOf(s.systems, k, i) !== null);
  ST.goTo(s, k, values, p);
  return { s, k, p, grid: () => s.weather.grids.get(k * 16 + p) };
}
const run = (s, values, frames, each = () => {}) => {
  for (let n = 0; n < frames; n += 1) {
    engine.step(s, values, env);
    each(n);
  }
};

/**
 * The clock the air's lightning is drawn by, moved on by a second of each of `paces` (`skyLights`' clock, as `sky.ts` reads it),
 * down in the air of system 3's first planet with air (with no terrain, so the air's own sky is drawn).
 */
function lightning(features, paces) {
  const kept = SK.skyLights;
  const heard = [];
  SK.skyLights = (...args) => {
    heard.push(args[9]);
    return kept(...args);
  };
  try {
    const one = valuesOf();
    const air = follow({ ...features, terrain: false }, one, 3);
    for (let n = 0; n < 90; n += 1) {
      engine.action(air.s, 'zoom-in', one, env);
      run(air.s, one, 4);
    }
    run(air.s, one, 120);
    const px = new Uint32Array(W * H);
    const clockAfter = (values) => {
      ST.renderStars(air.s, values, px, palette, env);
      const was = heard[heard.length - 1];
      run(air.s, values, 60);
      ST.renderStars(air.s, values, px, palette, env);
      return heard[heard.length - 1] - was;
    };
    return { moved: paces.map(clockAfter), drawn: heard.length };
  } finally {
    SK.skyLights = kept;
  }
}

// ---------------------------------------------------------------- STARFIELDPLUS, frozen
{
  // As at the tag: TIME and BACKWARDS move the orbits, never the clouds or the planets' turning (the world's clock is held back by
  // nothing), and the air's lightning goes a second a second whichever way.
  const one = valuesOf();
  const v = follow({}, one);
  run(v.s, one, 600);
  const [from, orbits] = [v.grid().tick, ST.simTime(v.s)];
  let held = 0;
  for (const values of [valuesOf({ time: 3 }), valuesOf({ backwards: true }), valuesOf({ time: 2, backwards: true })]) run(v.s, values, 300, () => (held = Math.max(held, Math.abs(v.s.heldClock))));
  const went = v.grid().tick - from;
  ok(held === 0 && went >= 149 && went <= 151, `STARFIELDPLUS, frozen: at TIME 3, BACKWARDS and both its world's clock is the sky's own (held back by at most ${held}), so 15 seconds move its weather on by 15 seconds of it (${went} steps)`);
  // (Five seconds at TIME 3 take the orbits 15 on, five BACKWARDS 5 back, five at TIME 2 BACKWARDS 10 back: where they were.)
  ok(Math.abs(ST.simTime(v.s) - orbits) < 0.05, `STARFIELDPLUS, frozen: while the orbits went with TIME and back as ever (15 on and 15 back: ${(ST.simTime(v.s) - orbits).toFixed(3)} from where they were)`);
  const { moved, drawn } = lightning({}, [one, valuesOf({ time: 3 }), valuesOf({ backwards: true })]);
  ok(drawn >= 6 && moved.every((m) => Math.abs(m - 1) < 0.01), `STARFIELDPLUS, frozen: a second moves the air's lightning on a second at TIME 1, at TIME 3 and BACKWARDS (${moved.map((m) => m?.toFixed(2))})`);
}

for (const [word, features] of [['OMEGA', { terrain: true, skySound: true, omega: true }]]) {
  const one = valuesOf();
  const three = valuesOf({ time: 3 });
  const back = valuesOf({ backwards: true });
  const back3 = valuesOf({ backwards: true, time: 3 });
  // ---------------------------------------------------------------- TIME
  {
    const v = follow(features, one);
    run(v.s, one, 1200);
    ok(v.s.heldClock === 0, `${word}: at TIME 1 the world's clock is the very clock it was (held back by ${v.s.heldClock})`);
    const t1 = v.grid().tick;
    run(v.s, one, 600);
    const slow = v.grid().tick - t1;
    const t2 = v.grid().tick;
    run(v.s, three, 600);
    const fast = v.grid().tick - t2;
    ok(slow >= 99 && slow <= 101 && fast >= 298 && fast <= 302, `${word}: ten seconds move the weather on by ten seconds of it at TIME 1 (${slow} steps) and by thirty at TIME 3 (${fast})`);
    // The season and the day go with the orbit: the world's clock and where the planets are on their rails are one time.
    ok(Math.abs(v.s.clock - v.s.heldClock - ST.simTime(v.s)) < 1e-6, `${word}: the weather's clock is the orbits' (${(v.s.clock - v.s.heldClock).toFixed(2)} against ${ST.simTime(v.s).toFixed(2)})`);
    // The same clock come to at TIME 1 and at TIME 3: the same weather, dot for dot.
    const w = follow(features, one);
    run(w.s, one, 1200);
    const slowly = new Map();
    run(w.s, one, 900, () => slowly.set(w.grid().tick, copy(w.grid())));
    const q = follow(features, one);
    run(q.s, one, 1200);
    let same = 0;
    let off = 0;
    run(q.s, three, 290, () => {
      const was = slowly.get(q.grid().tick);
      if (was === undefined) return;
      same += 1;
      off = Math.max(off, apart(was, q.grid()));
    });
    ok(same > 100 && off === 0, `${word}: the same clock come to at TIME 3 is the same weather as at TIME 1, dot for dot (${same} moments, ${off} apart)`);
  }
  // ---------------------------------------------------------------- BACKWARDS, over weather you have seen
  for (const [pace, values] of [['TIME 1', back], ['TIME 3', back3]]) {
    const v = follow(features, one);
    run(v.s, one, 1500);
    const seen = new Map();
    const note = () => seen.set(v.grid().tick, copy(v.grid()));
    run(v.s, one, 1500, note);
    const from = v.grid().tick;
    const clock = () => v.s.clock - v.s.heldClock;
    let [behind, off, met, shown] = [0, 0, 0, 0];
    const frames = pace === 'TIME 1' ? 1440 : 480;
    run(v.s, values, frames, () => {
      const g = v.grid();
      const due = CL.tickAt(clock(), CL.offsetOf(v.p));
      behind = Math.max(behind, Math.abs(g.tick - due));
      if (CL.ready(g, clock(), v.p)) shown += 1;
      const was = seen.get(g.tick);
      if (was === undefined) return;
      met += 1;
      off = Math.max(off, apart(was, g));
    });
    const went = from - v.grid().tick;
    ok(went >= 235 && went <= 245, `${word}, ${pace} BACKWARDS: 24 seconds of weather unwound (${went} steps back)`);
    ok(met > frames * 0.9 && off === 0, `${word}, ${pace} BACKWARDS: every step back is the weather that was there, dot for dot (${met} frames, ${off} apart)`);
    ok(shown === frames, `${word}, ${pace} BACKWARDS: the full weather all the way, never the plain rule (${shown} of ${frames} frames)`);
    ok(behind <= 6, `${word}, ${pace} BACKWARDS: it keeps up with the clock (${behind} steps behind at most)`);
    // And on again: forward over the same moments, the same weather.
    let [again, offAgain] = [0, 0];
    run(v.s, one, 600, () => {
      const was = seen.get(v.grid().tick);
      if (was === undefined) return;
      again += 1;
      offAgain = Math.max(offAgain, apart(was, v.grid()));
    });
    ok(again > 500 && offAgain === 0, `${word}, ${pace}: let go on again, the same weather a third time (${again} frames, ${offAgain} apart)`);
    const most = (v.s.weather.runs?.get(v.k * 16 + v.p) ?? []).reduce((sum, run) => sum + run.marks.size, 0); // (ONE WORLD CLOCK: OMEGA's weather is kept as marks of its shared runs.)
    ok(most > 0 && most <= 3 * 76, `${word}: no more of it is kept than three runs' marks (${most} states)`);
  }
  // ---------------------------------------------------------------- BACKWARDS, from before you came
  {
    // Half a minute after arriving 400 s into the cycle, five minutes back at TIME 3: past the arrival. (ONE WORLD CLOCK: never past the cycle's start.)
    const v = follow(features, one);
    v.s.t += 400;
    v.s.heldT -= 400;
    v.s.heldClock -= 400;
    run(v.s, one, 1800);
    const c = CL.conditionsOf(v.s.systems, v.k, v.p);
    const offset = CL.offsetOf(v.p);
    const clock = () => v.s.clock - v.s.heldClock;
    let [held, longest, off, tries] = [0, 0, 0, 0];
    const marks = new Set([1500, 3000, 4500, 5900]);
    run(v.s, back3, 6000, (n) => {
      const g = v.grid();
      if (g.tick - CL.tickAt(clock(), offset) > 3) held += 1;
      else held = 0;
      longest = Math.max(longest, held);
      if (!marks.has(n)) return;
      const come = CL.makeWeather();
      CL.stepSharedWeather(come, v.s.systems, v.k, v.p, (g.tick + 0.5) * CL.CLIMATE_DT - offset, Infinity, false);
      const arrived = come.grids.get(v.k * 16 + v.p);
      tries += 1;
      off = Math.max(off, apart(arrived, g));
    });
    ok(clock() < 140 && tries === 4 && off === 0, `${word}: gone back past your arrival, the weather a visitor arriving then would see (${tries} moments down to ${clock().toFixed(0)} s, at most ${off.toExponential(1)} apart)`);
    ok(longest <= 12, `${word}: never held still for longer than a blink while it works that out (${longest} frames)`);
    const gaps = [...v.s.weather.grids].map(([key, grid]) => Math.abs(grid.tick - CL.tickAt(clock(), CL.offsetOf(key % 16))));
    ok(gaps.length > 1 && gaps.every((gap) => gap <= 6), `${word}: every planet of the system went back with it (${gaps} steps behind the clock)`);
  }
  // ---------------------------------------------------------------- the lightning's clock
  {
    const { moved: [f, q, b], drawn } = lightning(features, [one, three, back]);
    ok(drawn >= 6 && Math.abs(f - 1) < 0.01 && Math.abs(q - 3) < 0.01 && Math.abs(b + 1) < 0.01, `${word}: a second moves the sky's lightning on a second at TIME 1 (${f?.toFixed(2)}), three at TIME 3 (${q?.toFixed(2)}), back one BACKWARDS (${b?.toFixed(2)}): near the ground too, where the days go slowly`);
  }
}

if (faults.length > 0) {
  console.error(`${faults.length} of ${passed + faults.length} failed:\n- ${faults.join('\n- ')}`);
  process.exit(1);
}
assert.equal(faults.length, 0);
console.log(`ok: ${passed} assertions (THE WEATHER KEEPS TIME AND BACKWARDS in OMEGA; STARFIELDPLUS, frozen, on its steady clock)`);
