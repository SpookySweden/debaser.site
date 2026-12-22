/**
 * CYCLICAL OMEGA's INSPECT and EDIT (SPEC-starfield-3.md push 5, Luke's D6 "EDIT EVERYTHING"; the cloud lane, 2026-12-06):
 * `app/lib/backdrops/cyclical/edit-model.ts` and `app/components/backdrops/InspectCard.tsx`.
 *
 * Held here:
 *   1. REAL UNITS: Kepler in the card's own units (a planet 1 AU round a sun of 1 SUNS has a year of 1.00 YEARS at
 *      29.8 KM/S), and every factor the card uses is the one this check expects;
 *   2. THE CARD MATCHES bodies.ts AND THE RAILS for ten bodies across the five odd systems (mass, size, density, heat,
 *      spin, axis, air, rings, type, distance, stretch, year, speed, the place itself), worked out here independently;
 *   3. AN EDIT SETS THE BODY LOOSE and gravity takes it: a body loose with nothing changed keeps its orbit for a year; a
 *      heavier sun gives a shorter year (measured by stepping, and as the card says); a faster planet swings wider than its
 *      rail ever went; a body made a black hole swallows; an orbit edit holds (the rail does not snap it back);
 *   4. RESET restores the rails exactly (number for number the state as made at that moment) after edits, steps, an added
 *      body, a removed moon and a swallowing;
 *   5. EVERY ROW STAYS IN RANGE: every row of every body of all 320 systems on its rails, and every range row of the ten
 *      bodies pushed past both ends;
 *   6. THE CARD RENDERED (server render to a string): the name, the line, every row's label and value, a slider per range
 *      row, the choice keys with the one on pressed, the moon keys, `[ RESET ]`; type and keys only (no svg, img, canvas);
 *      every key AND every slider carries a non-empty `data-explain` (EXPLAIN, rule (d));
 *   7. FRAME COST: stepState for the busiest system with one body loose, 1/60 s a call, median and 95th percentile of 600
 *      calls (printed); only a generous bound is asserted (95th under 2 ms).
 *   8. BODY EDITOR F2 and F3 (OMEGA-STRUCTURE's BODY-EDITOR.md): MASS and SIZE are log rows (`edit-slider.ts`): the slider's
 *      place is the value's logarithm over 1000 places and back, the card draws it so, a key press is a tenth (1 SUNS -> 1.1);
 *      a mass edit holds density (MASS x8: SIZE x2, DENSITY unchanged), kept inside the SIZE row. (F1, F4: check-cyclical-dive
 *      section 13; F5: check-cyclical-live-step section 10.)
 *   9. BODY EDITOR B1: look edits (RINGS, AIR, SIZE, SPIN, AXIS, a world's TYPE; a sun's SURFACE, SIZE, CLASS) leave every body
 *      on its rails, exactly where the rails put it a second on, and read back; a dwarf and a world made a hole still set
 *      loose. (In the sky: check-cyclical-dive section 13c.)
 *  10. BODY EDITOR B2: a sun's MASS x1.3 re-fits its planets' rails (each where it was, moving as it was, on a rail made for
 *      the new mass; a round one at its new farthest point), nothing loose; x0.4 sets loose exactly the planets now leaving; a
 *      twin's still sets loose; a planet's MASS re-fits its moons; DISTANCE and SPEED re-fit; into the sun or past escape:
 *      loose; `refit` gives a rail back exactly. (Section 3 now sets a body loose with `letLoose` where it needs one loose.)
 *      (In the sky: check-cyclical-dive section 13d.)
 *   Also held (3f-3j, 4b, 4c): an edit with a word the row hasn't, or a number that isn't one, changes nothing; density
 *   follows mass and size; a sun made a dwarf keeps 0.6 of its mass and 0.3 of its size; many small steps are one big step;
 *   no input state is ever changed (frozen ones go in); RESET takes away an added body and brings back a removed moon;
 *   MOONS takes away the outermost; `edited` sees an added or removed body; added bodies get their own ids.
 *
 * Compiled fresh on every run:
 *   npx tsc app/lib/backdrops/cyclical/edit-model.ts app/components/backdrops/InspectCard.tsx --rootDir app --outDir Temp/omega-edit-out --module commonjs --target es2020 --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop
 *
 * CYCLICAL_EDIT_OUT: only for showing the check red on a planted bug (Temp/cyclical/mutate-edit.cjs); `npm run checks` never sets it.
 */
const assert = require('node:assert/strict');
const path = require('node:path');

const OUT = process.env.CYCLICAL_EDIT_OUT || path.join(__dirname, 'omega-edit-out');
const E = require(path.join(OUT, 'lib/backdrops/cyclical/edit-model.js'));
const U = require(path.join(OUT, 'lib/backdrops/starfieldplus/universe.js'));
const B = require(path.join(OUT, 'lib/backdrops/starfieldplus/bodies.js'));

const systems = U.makeUniverse();
const all = B.makeBodies(systems);
const G = U.KEPLER * U.KEPLER;

// The units this check expects, written out here (not read from the module): a wrong factor in the card is caught.
const AU_PER_UNIT = 0.25;
const EARTHS_PER_RADIUS = 12.5;
const EARTHS_PER_MASS = 100;
const YEARS_PER_SECOND = (0.25 ** 1.5 * 4.44) / (2 * Math.PI);
const KMS_PER_SPEED = (0.25 / YEARS_PER_SECOND) * 4.74047;
const kelvin = (heat) => 3200 * 4.4 ** heat;

const close = (got, want, tolerance, what) => {
  const scale = Math.max(1, Math.abs(want));
  assert.ok(Math.abs(got - want) <= tolerance * scale, `${what}: ${got} against ${want}`);
};
const row = (state, id, key) => E.rowsOf(state, id).find((r) => r.key === key);
const body = (state, id) => state.bodies.find((b) => b.id === id);
const sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
const len = (a) => Math.hypot(a.x, a.y, a.z);
// BODY EDITOR B6: a world made a hole or a star still reads in EARTHS (one Sun is 332,946), and what is held is said first
// (`hold` null: nobody's hand on it, a sun follows its MASS by the universe's rule again).
const EARTHS_PER_SUN = 332_946;
const hold = (state, id, key) => {
  for (const kept of [state.book.held, state.book.own, state.book.forced]) kept.delete(id);
  return key === null ? state : E.applyEdit(state, id, 'hold', key);
};

// ---------------------------------------------------------------------------------------------------------------------
// 1. Real units: Kepler in the card's own units.
{
  const s0 = E.makeEditState(systems, all, 7, 0);
  let s = E.applyEdit(s0, 's7', 'mass', 1);
  s = E.applyEdit(s, 's7p0', 'stretch', 0);
  s = E.applyEdit(s, 's7p0', 'distance', 1);
  close(row(s, 's7p0', 'distance').value, 1, 1e-9, '1. the planet is 1 AU out');
  close(row(s, 's7p0', 'year').value, 1, 1e-6, '1. a year at 1 AU round 1 SUNS is 1 YEARS (Kepler in real units)');
  close(row(s, 's7p0', 'speed').value, 29.78, 2e-3, '1. and it goes round at 29.8 KM/S (the Earth\'s speed)');
  assert.equal(row(s, 's7', 'mass').unit, 'SUNS', '1. a sun is weighed in SUNS');
  assert.equal(row(s, 's7p0', 'mass').unit, 'EARTHS', '1. a planet in EARTHS');
  for (const [key, want] of Object.entries({ auPerUnit: AU_PER_UNIT, earthsPerRadius: EARTHS_PER_RADIUS, earthsPerMass: EARTHS_PER_MASS, sunsPerMass: 1, sunRadiiPerRadius: 1 })) {
    assert.equal(E.UNITS[key], want, `1. the card's ${key}`);
  }
  close(E.UNITS.yearsPerSecond, YEARS_PER_SECOND, 1e-12, '1. years a simulation second');
  close(E.UNITS.kmsPerSpeed, KMS_PER_SPEED, 1e-9, '1. km/s per universe speed');
  console.log(`1. real units: a planet 1 AU round 1 SUNS has a year of ${row(s, 's7p0', 'year').text} YEARS at ${row(s, 's7p0', 'speed').text} KM/S`);
}

// ---------------------------------------------------------------------------------------------------------------------
// 2. The card matches bodies.ts and the rails, ten bodies across the five odd systems.
const TEN = [
  [0, 's0'],
  [0, 's0p3'], // the ringed giant
  [0, 's0p3m8'], // its data-only moon, on a rail of its own
  [7, 's7p1'], // the metal world
  [14, 's14p1'], // the anomaly
  [29, 's29'], // the twin star's first sun
  [29, 's29b'], // and its second
  [29, 's29p0'],
  [3, 's3p2'], // the double planet
  [3, 's3p2m0'], // and its partner
];
const T = 37.25;
const railOf = (k, b) => {
  const planet = systems[k].planets[b.planet];
  return b.moon < 0 ? planet : (b.orbit ?? planet.moons[b.moon]);
};
/** A rail's place round its parent, and its speed by a centred difference (independent of the card's own working). */
const railPlace = (orbit, t) => U.placeOnOrbit(orbit, t, { x: 0, y: 0, z: 0 });
const railSpeed = (orbit, t) => {
  const dt = 1e-5;
  const a = railPlace(orbit, t - dt);
  const b = railPlace(orbit, t + dt);
  return { x: (b.x - a.x) / (2 * dt), y: (b.y - a.y) / (2 * dt), z: (b.z - a.z) / (2 * dt) };
};
const states = new Map();
const stateOf = (k) => {
  if (!states.has(k)) states.set(k, E.makeEditState(systems, all, k, T));
  return states.get(k);
};
const checkedRows = [];
for (const [k, id] of TEN) {
  const state = stateOf(k);
  const data = all[k];
  const card = E.cardOf(state, id);
  assert.ok(card !== null, `2. ${id} has a card`);
  const got = (key) => card.rows.find((r) => r.key === key);
  const sun = data.suns.find((one) => one.id === id);
  if (sun !== undefined) {
    close(got('mass').value, sun.mass, 1e-12, `2. ${id} mass in SUNS`);
    close(got('radius').value, sun.radius, 1e-12, `2. ${id} size in the Sun's`);
    close(got('density').value, (1.41 * sun.mass) / sun.radius ** 3, 1e-9, `2. ${id} density`);
    close(got('kelvin').value, kelvin(sun.heat), 1e-9, `2. ${id} surface in K`);
    close(got('brightness').value, sun.radius ** 2 * (kelvin(sun.heat) / 5772) ** 4, 1e-9, `2. ${id} brightness`);
    assert.equal(card.line.split(' · ')[0].startsWith('STAR'), true, `2. ${id} is a star (${card.line})`);
    const at = body(state, id);
    assert.deepEqual([at.x, at.y, at.z], [id.endsWith('b') ? data.separation : 0, 0, 0], `2. ${id} sits where bodies.ts puts it`);
    checkedRows.push(card.rows.length);
    continue;
  }
  const b = data.bodies.find((one) => one.id === id);
  assert.ok(b !== undefined, `2. ${id} is in bodies.ts`);
  const orbit = railOf(k, b);
  close(got('radius').value, b.radius * EARTHS_PER_RADIUS, 1e-12, `2. ${id} size in EARTHS`);
  // 2026-12-12 (Luke, PHO-23 I's card: ICE read 9.93): a world as made is as dense as what it is made of, its mass in EARTHS
  // the Earth's density's share of that times its size cubed.
  const material = { ROCK: 5.51, ICE: 1.9, GAS: 1.33, METAL: 7.9, ANOMALY: 3 }[got('type').text];
  assert.ok(material !== undefined, `2. ${id} has a material (${got('type').text})`);
  close(got('density').value, material, 1e-9, `2. ${id} density ${got('type').text} as made, g/cm3`);
  close(got('mass').value, (material / 5.51) * (b.radius * EARTHS_PER_RADIUS) ** 3, 1e-9, `2. ${id} mass in EARTHS, its size and material's`);
  close(got('spin').value, (b.spin * 60) / (2 * Math.PI), 1e-12, `2. ${id} spin in turns a minute`);
  assert.equal(got('spin').unit, 'TURNS A MINUTE', `2. ${id} spin's unit in words`);
  if (b.spin !== 0) close(got('day').value, ((2 * Math.PI) / Math.abs(b.spin)) * YEARS_PER_SECOND * 365.25, 1e-9, `2. ${id} day in EARTH DAYS by its year's clock`);
  if (b.spin !== 0) assert.equal(got('day').unit, 'EARTH DAYS', `2. ${id} day's unit`);
  close(got('axis').value, (b.axis * 180) / Math.PI, 1e-12, `2. ${id} axis in degrees`);
  if (b.air > 0) close(got('air').value, b.air * 100, 1e-12, `2. ${id} air as a share of its size`);
  if (b.rings) assert.equal(got('rings').text, 'ON', `2. ${id} rings`);
  const kind = { gas: 'GAS', metal: 'METAL', anomaly: 'ANOMALY' }[b.kind];
  if (kind) assert.equal(got('type').text, kind, `2. ${id} type`);
  else assert.ok(['ROCK', 'ICE'].includes(got('type').text), `2. ${id} type is rock or ice (${got('type').text})`);
  close(got('distance').value, orbit.a * AU_PER_UNIT, 1e-12, `2. ${id} distance in AU`);
  close(got('stretch').value, orbit.e, 1e-12, `2. ${id} stretch`);
  close(got('year').value, ((2 * Math.PI) / orbit.n) * YEARS_PER_SECOND, 1e-12, `2. ${id} year in YEARS`);
  // Its place: the rail at T round its parent's place (a moon round its planet round its sun).
  const parent = b.moon < 0 ? { x: id.startsWith('s29') ? 0 : 0, y: 0, z: 0 } : (() => {
    const planet = data.bodies.find((one) => one.id === b.parent);
    return railPlace(railOf(k, planet), T);
  })();
  const place = railPlace(orbit, T);
  const at = body(state, id);
  close(at.x, parent.x + place.x, 1e-12, `2. ${id} x on its rail`);
  close(at.y, parent.y + place.y, 1e-12, `2. ${id} y on its rail`);
  close(at.z, parent.z + place.z, 1e-12, `2. ${id} z on its rail`);
  close(got('speed').value, len(railSpeed(orbit, T)) * KMS_PER_SPEED, 1e-6, `2. ${id} speed in KM/S`);
  assert.ok(card.line.endsWith('ON RAILS'), `2. ${id} is on its rails (${card.line})`);
  checkedRows.push(card.rows.length);
}
console.log(`2. ten bodies across the five odd systems match bodies.ts and the rails (${checkedRows.reduce((a, b) => a + b, 0)} rows): ${TEN.map(([, id]) => id).join(', ')}`);
console.log(`   e.g. ${E.cardOf(stateOf(0), 's0p3').name}: ${E.cardOf(stateOf(0), 's0p3').line}; ${E.rowsOf(stateOf(0), 's0p3').filter((r) => ['mass', 'radius', 'distance', 'year', 'speed'].includes(r.key)).map((r) => `${r.label} ${r.text} ${r.unit}`).join(', ')}`);

// ---------------------------------------------------------------------------------------------------------------------
// 3. An edit sets the body loose, and gravity takes it from there.
/** Steps in slices of `slice` seconds for `seconds`, calling `each` after every slice. */
const run = (state, seconds, slice, each) => {
  let s = state;
  for (let t = 0; t < seconds - 1e-9; t += slice) {
    s = E.stepState(s, slice);
    if (each) each(s);
  }
  return s;
};
/** How long a body takes to go once round its parent, measured by stepping (the angle swept, in its orbit's plane). */
const measureYear = (state, id, guess) => {
  // One sim step a slice (the finest the stepper moves), the angle read in the plane the orbit starts in.
  const slice = 1 / 60;
  void guess;
  const parentId = body(state, id).parent;
  const rel = (s) => sub(body(s, id), body(s, parentId));
  const relV = (s) => ({ x: body(s, id).vx - body(s, parentId).vx, y: body(s, id).vy - body(s, parentId).vy, z: body(s, id).vz - body(s, parentId).vz });
  const start = rel(state);
  const v0 = relV(state);
  const ex = { x: start.x / len(start), y: start.y / len(start), z: start.z / len(start) };
  const nrm = { x: start.y * v0.z - start.z * v0.y, y: start.z * v0.x - start.x * v0.z, z: start.x * v0.y - start.y * v0.x };
  const ey = { x: nrm.y * ex.z - nrm.z * ex.y, y: nrm.z * ex.x - nrm.x * ex.z, z: nrm.x * ex.y - nrm.y * ex.x };
  const angle = (p) => Math.atan2((p.x * ey.x + p.y * ey.y + p.z * ey.z) / len(ey), p.x * ex.x + p.y * ex.y + p.z * ex.z);
  let swept = 0;
  let last = 0;
  let s = state;
  for (let n = 1; n < 20000; n += 1) {
    s = E.stepState(s, slice);
    const now = angle(rel(s));
    let step = now - last;
    if (step < -Math.PI) step += 2 * Math.PI;
    if (step > Math.PI) step -= 2 * Math.PI;
    if (swept + step >= 2 * Math.PI) return (n - 1 + (2 * Math.PI - swept) / step) * slice;
    swept += step;
    last = now;
  }
  return Infinity;
};
{
  // a. Loose with nothing changed: the same orbit a year on (the rails' own pull, so setting loose costs nothing). (BODY EDITOR
  //    B2: a SPEED edit re-fits the rail; `letLoose`, B9's `[ LET LOOSE ]`, sets it loose, and the edit after keeps it so.)
  const s0 = stateOf(0);
  const speed = row(s0, 's0p0', 'speed').value;
  const loose = E.applyEdit(E.letLoose(s0, 's0p0'), 's0p0', 'speed', speed);
  assert.equal(body(loose, 's0p0').loose, true, '3a. a body let loose stays loose through an edit');
  assert.equal(body(loose, 's0p0').orbit, null, '3a. and takes it off its rail');
  assert.equal(body(s0, 's0p0').loose, false, '3a. the state handed in is not changed');
  const year = E.yearOf(s0, body(s0, 's0p0'));
  const later = run(loose, year, year / 200);
  const drift = Math.abs(row(later, 's0p0', 'distance').value - row(s0, 's0p0', 'distance').value) / row(s0, 's0p0', 'distance').value;
  assert.ok(drift < 0.01, `3a. loose with nothing changed, its orbit a year on is within 1% (${(drift * 100).toFixed(3)}%)`);
  console.log(`3a. set loose unchanged: its orbit's size a year on is off by ${(drift * 100).toFixed(3)}% (bound 1%)`);

  // b. A heavier sun: a shorter year, as the card says and as stepping measures (BODY EDITOR B2: on its re-fitted rail; loose,
  //    by gravity, in a twin's system below).
  const s7 = stateOf(7);
  const before = row(s7, 's7p1', 'year').value;
  const heavy = E.applyEdit(s7, 's7', 'mass', row(s7, 's7', 'mass').value * 1.5);
  assert.equal(body(heavy, 's7').loose, false, '3b. B2: the sun stays on its rails');
  assert.ok(!body(heavy, 's7p1').loose && body(heavy, 's7p1').orbit !== body(s7, 's7p1').orbit, '3b. B2: its planets keep rails, re-fitted to the new mass');
  const after = row(heavy, 's7p1', 'year').value;
  assert.ok(after < before * 0.75, `3b. a sun half as heavy again: the card's year is shorter (${before} -> ${after} YEARS)`);
  const measured = measureYear(heavy, 's7p1', after / YEARS_PER_SECOND) * YEARS_PER_SECOND;
  close(measured, after, 0.03, '3b. the year measured by stepping is the card\'s');
  const railMeasured = measureYear(s7, 's7p1', before / YEARS_PER_SECOND) * YEARS_PER_SECOND;
  close(railMeasured, before, 0.01, '3b. (on its rail the measure gives the rail\'s year)');
  console.log(`3b. sun half as heavy again (x1.5): ${body(s7, 's7p1').id}'s year ${before.toFixed(3)} -> ${after.toFixed(3)} YEARS on the card, ${measured.toFixed(3)} measured by stepping (rail measured ${railMeasured.toFixed(3)})`);
  // The same by gravity: the twin's system (no rails re-fit there), its first sun half as heavy again, a planet loose.
  const twinK = all.findIndex((d) => d.suns.length > 1);
  const sT = stateOf(twinK);
  const pT = sT.bodies.find((b) => b.role === 'planet' && b.parent === `s${twinK}`).id;
  const beforeT = row(sT, pT, 'year').value;
  const heavyT = E.applyEdit(sT, `s${twinK}`, 'mass', row(sT, `s${twinK}`, 'mass').value * 1.5);
  assert.ok(body(heavyT, `s${twinK}`).loose && body(heavyT, pT).loose, `3b. a twin's sun (s${twinK}) and its planets still go loose`);
  const afterT = row(heavyT, pT, 'year').value;
  assert.ok(afterT < beforeT * 0.75, `3b. loose, the card's year is shorter too (${beforeT} -> ${afterT} YEARS)`);
  console.log(`3b. the twin's s${twinK} x1.5, ${pT} loose: year ${beforeT.toFixed(3)} -> ${afterT.toFixed(3)} YEARS on the card`);

  // c. A faster planet: a wider orbit than its rail ever reached.
  const fast = E.applyEdit(s0, 's0p0', 'speed', speed * 1.15);
  const orbit = systems[0].planets[0];
  const railFar = orbit.a * (1 + orbit.e);
  let far = 0;
  run(fast, E.yearOf(fast, body(fast, 's0p0')), 0.25, (s) => {
    far = Math.max(far, len(sub(body(s, 's0p0'), body(s, 's0'))));
  });
  assert.ok(row(fast, 's0p0', 'distance').value > row(s0, 's0p0', 'distance').value * 1.2, `3c. 15% faster: the card's distance grows (${row(s0, 's0p0', 'distance').text} -> ${row(fast, 's0p0', 'distance').text} AU)`);
  assert.ok(far > railFar * 1.15, `3c. and stepping swings it further out than its rail ever went (${far.toFixed(2)} against ${railFar.toFixed(2)})`);
  console.log(`3c. 15% faster: distance ${row(s0, 's0p0', 'distance').text} -> ${row(fast, 's0p0', 'distance').text} AU; farthest out ${far.toFixed(2)} against the rail's ${railFar.toFixed(2)} (units)`);

  // d. Made a black hole: it swallows.
  const s3 = stateOf(3);
  let hole = E.applyEdit(s3, 's3p2', 'type', 'hole');
  assert.equal(body(hole, 's3p2').type, 'hole', '3d. the planet is a black hole');
  assert.equal(body(hole, 's3p2').loose, true, '3d. and loose');
  hole = E.applyEdit(hole, 's3p2', 'mass', 60 * EARTHS_PER_SUN);
  const moons = s3.bodies.filter((b) => b.parent === 's3p2');
  const massBefore = body(hole, 's3p2').m;
  const swallowed = run(hole, 2, 0.25);
  const left = swallowed.bodies.filter((b) => b.parent === 's3p2');
  assert.ok(moons.length > 0 && left.length < moons.length, `3d. its moons are swallowed (${moons.length} -> ${left.length})`);
  // A hole of 60 SUNS is heavier than its own sun: everything near enough goes in, the sun too. Mass is kept over all of it.
  const gone = hole.bodies.filter((b) => !swallowed.bodies.some((k) => k.id === b.id));
  const eaten = gone.reduce((sum, b) => sum + b.m, 0);
  close(body(swallowed, 's3p2').m, massBefore + eaten, 1e-9, '3d. and the hole grows by exactly what it ate (mass kept)');
  const total = (s) => s.bodies.reduce((sum, b) => sum + b.m, 0);
  close(total(swallowed), total(hole), 1e-9, '3d. the system weighs the same before and after');
  assert.equal(E.cardOf(swallowed, 's3p2').line.split(' · ')[0], 'BLACK HOLE', '3d. its card says so');
  console.log(`3d. made a black hole of 60 SUNS: ${moons.length - left.length} of ${moons.length} moons swallowed in 2 s, and with them ${gone.filter((b) => b.parent !== 's3p2').map((b) => b.id).join(', ')}; its mass ${massBefore} -> ${body(swallowed, 's3p2').m.toFixed(4)}, the system's total kept`);

  // e. An orbit edit holds: the rail does not snap it back, and the planet's moons go with it.
  const moved = E.applyEdit(s0, 's0p3', 'distance', 5);
  const step = E.stepState(moved, 0.5);
  close(row(step, 's0p3', 'distance').value, 5, 2e-3, '3e. set to 5 AU, half a second on it is still 5 AU out');
  const moon = body(step, 's0p3m0');
  assert.equal(moon.loose, false, '3e. its moons stay on their own rails');
  const near = len(sub(moon, body(step, 's0p3')));
  close(near, len(railPlace(systems[0].planets[3].moons[0], T + 0.5)), 1e-9, '3e. round where the planet is now');
  console.log(`3e. orbit edit holds: ${row(step, 's0p3', 'distance').text} AU half a second on; its moons ride along on their rails`);
}

// ---------------------------------------------------------------------------------------------------------------------
// 4. RESET restores the rails exactly.
{
  const s0 = stateOf(3);
  let s = E.applyEdit(s0, 's3', 'mass', 2.5);
  s = E.applyEdit(s, 's3p0', 'speed', 3);
  s = E.applyEdit(s, 's3p2', 'type', 'hole');
  s = E.applyEdit(s, 's3p2', 'mass', 60 * EARTHS_PER_SUN);
  s = E.addToState(s, { type: 'hole', x: 30, y: 0, z: 0, vx: 0, vy: 0, vz: -1 }).state;
  const giant = s.bodies.find((b) => b.role === 'planet' && s.bodies.some((m) => m.parent === b.id) && b.id !== 's3p2');
  if (giant) s = E.applyEdit(s, giant.id, 'moons', 0);
  s = run(s, 3, 0.5);
  assert.ok(E.edited(s), '4. the state was changed');
  const back = E.reset(s);
  const fresh = E.makeEditState(systems, all, 3, s.time);
  assert.deepEqual(back, fresh, '4. RESET is, number for number, the state as made at that moment');
  assert.equal(E.edited(back), false, '4. nothing edited after RESET');
  for (const b of back.bodies) assert.equal(b.loose, false, `4. ${b.id} back on its rails`);
  // And the rails go on exactly: a step after RESET is the rails at the new time.
  assert.deepEqual(E.stepState(back, 1.5), E.makeEditState(systems, all, 3, s.time + 1.5), '4. stepping on from RESET follows the rails exactly');
  console.log(`4. RESET after edits, ${s.time - T} s of steps, an added hole and a swallowing: ${back.bodies.length} bodies back exactly (deepEqual), and on from there`);
}

// ---------------------------------------------------------------------------------------------------------------------
// 3f-3j and 4b-4c: what the sections above don't reach.
const sameNumbers = (a, b, what) => {
  assert.equal(a.length, b.length, `${what}: the same number of bodies`);
  for (const [i, p] of a.entries()) {
    for (const key of ['x', 'y', 'z', 'vx', 'vy', 'vz', 'm', 'r']) close(p[key], b[i][key], 1e-6, `${what}: ${p.id} ${key}`);
    assert.equal(p.id, b[i].id, `${what}: the same bodies in the same order`);
  }
};
{
  // 3f. A word the row hasn't, or a number that isn't one, changes nothing (the state comes back as it was).
  const s = stateOf(0);
  const same = (after, what) => assert.equal(after, s, `3f. ${what}: nothing changed`);
  same(E.applyEdit(s, 's0p3', 'type', 'banana'), 'a planet made a "banana"');
  same(E.applyEdit(s, 's0p3', 'type', 'dwarf'), 'a planet made a white dwarf (not one of its words)');
  same(E.applyEdit(s, 's0p3', 'type', 3), 'a planet made type 3');
  same(E.applyEdit(s, 's0', 'type', 'rock'), 'a sun made rock (not one of its words)');
  same(E.applyEdit(s, 's0', 'class', 'Z'), 'a sun made class Z');
  same(E.applyEdit(s, 's0p3', 'rings', 'banana'), 'rings set to "banana"');
  same(E.applyEdit(s, 's0p3', 'mass', Number.NaN), 'mass NaN');
  same(E.applyEdit(s, 's0p3', 'mass', 'heavy'), 'mass "heavy"');
  same(E.applyEdit(s, 's0p3', 'moons', Number.NaN), 'moons NaN');
  same(E.applyEdit(s, 's0p3', 'year', 5), 'a worked-out row');
  same(E.applyEdit(s, 'nobody', 'mass', 5), 'a body that is not there');
  assert.equal(body(E.applyEdit(s, 's0p3', 'type', 'ice'), 's0p3').type, 'ice', '3f. but a word the row has works');
  assert.equal(body(E.applyEdit(s, 's0p3', 'rings', 'off'), 's0p3').rings, false, '3f. and so does "off"');
  assert.equal(row(E.applyEdit(s, 's0', 'class', 'B'), 's0', 'class').text, 'B', '3f. and a real class');
  console.log('3f. an edit with a word the row hasn\'t, or a number that isn\'t one, changes nothing; the real ones still work');
}
{
  // 3g. Density follows size (planet: x2 size divides it by 8; a sun likewise); a mass edit holds it (BODY EDITOR F3: the size
  //     goes with the cube root of the mass; section 8), so twice the mass then the size set back is twice the density.
  const s = stateOf(7);
  for (const id of ['s7p1', 's7']) {
    hold(s, id, 'density');
    const d0 = row(s, id, 'density').value;
    const m0 = row(s, id, 'mass').value;
    const r0 = row(s, id, 'radius').value;
    const heavier = E.applyEdit(s, id, 'mass', m0 * 2);
    close(row(heavier, id, 'density').value, d0, 1e-9, `3g. ${id}: twice the mass, the same density (its size grows with it)`);
    hold(s, id, 'mass');
    close(row(E.applyEdit(heavier, id, 'radius', r0), id, 'density').value, d0 * 2, 1e-9, `3g. ${id}: twice the mass at the same size, twice the density`);
    close(row(E.applyEdit(s, id, 'radius', r0 * 2), id, 'density').value, d0 / 8, 1e-9, `3g. ${id}: twice the size, an eighth of the density`);
    hold(s, id, null);
  }
  console.log('3g. density follows mass and size (x2 mass at its size: x2; x2 size: /8) for a planet and a sun; a mass edit alone holds it');
}
{
  // 3h. A sun made a dwarf keeps 0.6 of its mass and 0.3 of its size, white; its planets are let go; and back again.
  const s = stateOf(0);
  const m0 = body(s, 's0').m;
  const r0 = body(s, 's0').r;
  const dwarf = E.applyEdit(s, 's0', 'type', 'dwarf');
  close(body(dwarf, 's0').m, m0 * 0.6, 1e-12, '3h. a dwarf keeps 0.6 of the mass');
  close(body(dwarf, 's0').r, r0 * 0.3, 1e-12, '3h. and 0.3 of the size');
  close(body(dwarf, 's0').heat, 0.85, 1e-12, '3h. and is white');
  assert.ok(dwarf.bodies.filter((b) => b.parent === 's0').every((b) => b.loose), '3h. its planets leave their rails');
  assert.equal(E.cardOf(dwarf, 's0').line.split(' · ')[0], 'WHITE DWARF B', '3h. its card says so');
  const star = E.applyEdit(dwarf, 's0', 'type', 'star');
  close(body(star, 's0').m, m0, 1e-9, '3h. made a star again it has its mass back');
  close(body(star, 's0').r, r0, 1e-9, '3h. and its size');
  console.log('3h. star -> dwarf keeps 0.6 of the mass and 0.3 of the size and lets its planets go; and back');
}
{
  // 3i. stepState is additive: a hundred calls of 0.01 s end where one call of 1 s does.
  const s0 = stateOf(0);
  const loose = E.applyEdit(E.letLoose(s0, 's0p0'), 's0p0', 'speed', row(s0, 's0p0', 'speed').value * 1.1);
  assert.equal(body(loose, 's0p0').loose, true, '3i. (the body is loose: gravity moves it)');
  const one = E.stepState(loose, 1);
  let many = loose;
  for (let i = 0; i < 100; i += 1) many = E.stepState(many, 0.01);
  sameNumbers(one.bodies, many.bodies, '3i. a hundred small steps against one');
  close(many.time, one.time, 1e-9, '3i. and the same time');
  assert.ok(len(sub(body(one, 's0p0'), body(loose, 's0p0'))) > 0.1, '3i. (and the body did move in that second)');
  let tiny = loose;
  for (let i = 0; i < 600; i += 1) tiny = E.stepState(tiny, 1 / 600);
  sameNumbers(one.bodies, tiny.bodies, '3i. six hundred steps of 1/600 s against one');
  console.log('3i. stepState is additive: 100 calls of 0.01 s and 600 of 1/600 s end where one call of 1 s does');
}
{
  // 3j. Nothing handed in is ever changed: frozen states go through every function, and a snapshot is compared after each.
  const deepFreeze = (o) => {
    if (o !== null && typeof o === 'object' && !Object.isFrozen(o)) {
      Object.freeze(o);
      for (const key of Object.keys(o)) deepFreeze(o[key]);
    }
    return o;
  };
  const sys2 = U.makeUniverse();
  const all2 = B.makeBodies(sys2);
  const frozen = deepFreeze(E.makeEditState(sys2, all2, 3, T));
  const snap = JSON.stringify(frozen);
  const unchanged = (what) => assert.equal(JSON.stringify(frozen), snap, `3j. ${what} left the state handed in alone`);
  let calls = 0;
  for (const b of frozen.bodies) {
    for (const r of E.rowsOf(frozen, b.id)) {
      if (r.kind === 'worked') continue;
      const value = r.kind === 'choice' ? r.options[(r.value + 1) % r.options.length].value : r.kind === 'switch' ? r.value === 0 : r.kind === 'count' ? Math.min(r.max, r.value + 1) : Math.min(r.max, r.value + r.step * 3);
      const after = deepFreeze(E.applyEdit(frozen, b.id, r.key, value));
      const asBefore = JSON.stringify(after);
      E.stepState(after, 0.25);
      E.reset(after);
      calls += 3;
      assert.equal(JSON.stringify(after), asBefore, `3j. stepping and RESET left the edited state (${b.id} ${r.key}) alone`);
      unchanged(`an edit of ${b.id} ${r.key}`);
    }
  }
  E.stepState(frozen, 1);
  unchanged('stepState');
  E.addToState(frozen, { type: 'hole', x: 10, y: 0, z: 0 });
  unchanged('addToState');
  E.reset(frozen);
  unchanged('reset');
  E.cardOf(frozen, 's3p2');
  E.edited(frozen);
  unchanged('cardOf');
  E.letLoose(frozen, 's3p0');
  unchanged('letLoose');
  const looseFrozen = deepFreeze(E.applyEdit(E.letLoose(frozen, 's3p0'), 's3p0', 'speed', 40));
  const looseSnap = JSON.stringify(looseFrozen);
  deepFreeze(E.stepState(E.addToState(looseFrozen, { type: 'star', x: 20, y: 0, z: 0 }).state, 2));
  E.reset(looseFrozen);
  assert.equal(JSON.stringify(looseFrozen), looseSnap, '3j. a loose state stepped, added to and reset is left alone');
  console.log(`3j. frozen states: ${calls} edit, step and RESET calls (and add, card, edited) never changed what was handed in`);
}
{
  // 3k. A hole swallows by its reach (2.2 times its size), not only by touching: a body inside the reach but not touching is
  // eaten in 3 steps, one just outside it is not, and the hole weighs what it ate.
  const s0 = stateOf(0);
  const hole = E.addToState(s0, { type: 'hole', x: 500, y: 0, z: 0 });
  const inside = E.addToState(hole.state, { type: 'rock', x: 502, y: 0, z: 0 });
  const outside = E.addToState(inside.state, { type: 'rock', x: 496, y: 0, z: 0 });
  const reachOf = row(outside.state, hole.id, 'reach').value / AU_PER_UNIT;
  assert.ok(reachOf > 2 && reachOf < 4, `3k. the hole's reach is between the two bodies (${reachOf})`);
  const eaten = E.stepState(outside.state, 3 / 60);
  assert.ok(!eaten.bodies.some((b) => b.id === inside.id), '3k. the body inside the reach (not touching) is swallowed');
  assert.ok(eaten.bodies.some((b) => b.id === outside.id), '3k. the body outside the reach is not');
  close(body(eaten, hole.id).m, body(outside.state, hole.id).m + body(outside.state, inside.id).m, 1e-9, '3k. and the hole weighs what it ate');
  console.log(`3k. a hole of 25 SUNS (reach ${reachOf.toFixed(2)}) swallows a body 2 away in 3 steps and leaves one 4 away`);
}
{
  // 4b. MOONS and RESET: the outermost goes, `edited` sees it though nothing is loose, RESET brings it back; added moons.
  const s0 = stateOf(0);
  const planet = 's0p3';
  const moons = s0.bodies.filter((b) => b.parent === planet);
  assert.ok(moons.length >= 3 && moons.length <= 10, `4b. the ringed giant has moons to take and add (${moons.length})`);
  const reach = (s, b) => len(sub(b, body(s, planet)));
  const outer = moons.reduce((a, b) => (reach(s0, b) > reach(s0, a) ? b : a));
  const taken = E.applyEdit(s0, planet, 'moons', moons.length - 1);
  assert.equal(taken.bodies.filter((b) => b.parent === planet).length, moons.length - 1, '4b. one moon fewer');
  assert.ok(!taken.bodies.some((b) => b.id === outer.id), `4b. the OUTERMOST (${outer.id}) is the one taken`);
  assert.ok(moons.filter((m) => m.id !== outer.id).every((m) => taken.bodies.some((b) => b.id === m.id)), '4b. and no other');
  assert.equal(E.edited(taken), true, '4b. a moon taken counts as edited though nothing is loose');
  assert.equal(E.edited(s0), false, '4b. the rails as made are not edited');
  assert.equal(E.cardOf(taken, planet).line.split(' · ')[1], `${moons.length - 1} MOONS`, '4b. the card counts them');
  const back = E.reset(taken);
  assert.deepEqual(back, E.makeEditState(systems, all, 0, T), '4b. RESET brings the moon back: the state as made');
  assert.ok(back.bodies.some((b) => b.id === outer.id), '4b. the removed moon is back');
  assert.equal(E.edited(back), false, '4b. and nothing is edited');
  const one = E.applyEdit(s0, planet, 'moons', moons.length + 1);
  const two = E.applyEdit(one, planet, 'moons', moons.length + 2);
  const newer = two.bodies.filter((b) => b.parent === planet && !moons.some((m) => m.id === b.id));
  assert.equal(newer.length, 2, '4b. two moons added');
  assert.equal(new Set(newer.map((b) => b.id)).size, 2, `4b. with their own ids (${newer.map((b) => b.id).join(', ')})`);
  assert.ok(newer.every((b) => b.loose && reach(two, b) > reach(s0, outer)), '4b. loose, and further out than the rest');
  assert.deepEqual(E.reset(two), E.makeEditState(systems, all, 0, T), '4b. RESET takes the added moons away');
  console.log(`4b. MOONS: the outermost (${outer.id}) goes, edited() sees it, RESET brings it back; two added get ids ${newer.map((b) => b.id).join(' and ')} and go on RESET`);

  // 4c. Added bodies: their own ids, counted, the defaults; RESET takes them.
  const first = E.addToState(s0, { type: 'hole', x: 30, y: 0, z: 0 });
  const second = E.addToState(first.state, { type: 'star', x: -30, y: 0, z: 0 });
  assert.notEqual(first.id, second.id, '4c. every added body has its own id');
  assert.equal(second.state.added, 2, '4c. two added');
  assert.equal(second.state.bodies.length, s0.bodies.length + 2, '4c. two more bodies');
  assert.equal(s0.bodies.length, E.makeEditState(systems, all, 0, T).bodies.length, '4c. the state handed in is as it was');
  close(body(second.state, first.id).m, 25, 1e-12, '4c. an added hole weighs 25 SUNS');
  close(body(second.state, first.id).r, 1.2, 1e-12, '4c. and is 1.2 across');
  assert.equal(E.edited(second.state), true, '4c. an added body counts as edited');
  assert.deepEqual(E.reset(second.state), E.makeEditState(systems, all, 0, T), '4c. RESET takes them away and the counter back to 0');
  console.log(`4c. added bodies: ${first.id} and ${second.id}, a hole of 25 SUNS and 1.2; RESET takes them away`);
}

// ---------------------------------------------------------------------------------------------------------------------
// 5. Every row stays in range.
{
  let rows = 0;
  const DENSE = { ROCK: [4, 6], ICE: [1, 2.5], GAS: [0.5, 2], METAL: [7, 9], ANOMALY: [1, 9] };
  const seenType = {};
  for (let k = 0; k < systems.length; k += 1) {
    const s = E.makeEditState(systems, all, k, k * 3.7);
    for (const b of s.bodies) {
      // 2026-12-12 (Luke, PHO-23 I's card: ICE read 9.93): every world as made is as dense as what it is made of.
      const rs = E.rowsOf(s, b.id);
      const type = rs.find((r) => r.key === 'type')?.text;
      const density = rs.find((r) => r.key === 'density')?.value;
      if (DENSE[type] !== undefined && density !== undefined) {
        assert.ok(density >= DENSE[type][0] && density <= DENSE[type][1], `5. system ${k} ${b.id}: ${type} at ${density.toFixed(2)} g/cm3, real ${type} is ${DENSE[type].join(' to ')}`);
        seenType[type] = (seenType[type] ?? 0) + 1;
      }
      for (const r of rs) {
        rows += 1;
        if (r.kind === 'worked') {
          assert.ok(Number.isFinite(r.value), `5. system ${k} ${b.id} ${r.key} is a number (${r.value})`);
          continue;
        }
        assert.ok(r.value >= r.min && r.value <= r.max, `5. system ${k} ${b.id} ${r.key} ${r.value} within ${r.min}..${r.max}`);
        if (r.options) assert.ok(Number.isInteger(r.value) && r.value < r.options.length, `5. ${b.id} ${r.key} picks an option`);
      }
    }
  }
  let pushed = 0;
  for (const [k, id] of TEN) {
    const s = stateOf(k);
    for (const r of E.rowsOf(s, id)) {
      if (r.kind !== 'range' && r.kind !== 'count') continue;
      for (const value of [-1e9, 1e9]) {
        const after = E.applyEdit(s, id, r.key, value);
        const got = E.rowsOf(after, id).find((one) => one.key === r.key);
        if (got === undefined) continue;
        pushed += 1;
        assert.ok(got.value >= r.min - 1e-9 && got.value <= r.max + 1e-9, `5. ${id} ${r.key} pushed to ${value}: held at ${got.value}, within ${r.min}..${r.max}`);
      }
    }
  }
  for (const type of ['ROCK', 'ICE', 'GAS']) assert.ok((seenType[type] ?? 0) > 10, `5. ${type} worlds among those read (${seenType[type] ?? 0})`);
  console.log(`5. every row in range: ${rows} rows of every body in all ${systems.length} systems on their rails; ${pushed} edits pushed past both ends held inside; every world as dense as its material (${Object.entries(seenType).map(([t, n]) => `${n} ${t}`).join(', ')})`);
}

// ---------------------------------------------------------------------------------------------------------------------
// 6. The card, rendered.
{
  const React = require('react');
  const { renderToStaticMarkup } = require('react-dom/server');
  const InspectCard = require(path.join(OUT, 'components/backdrops/InspectCard.js')).default;
  const noop = () => {};
  assert.equal(renderToStaticMarkup(React.createElement(InspectCard, { card: null, onEdit: noop, onReset: noop })), '', '6. no body chosen: nothing drawn');
  const esc = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/'/g, '&#x27;').replace(/"/g, '&quot;');
  let shown = 0;
  let explained = 0;
  for (const [k, id] of [[0, 's0p3'], [29, 's29'], [3, 's3p2m0']]) {
    const whole = E.cardOf(stateOf(k), id);
    for (const tab of [...new Set(whole.rows.map((r) => r.group))]) {
    const card = { ...whole, rows: whole.rows.filter((r) => r.group === tab) };
    const html = renderToStaticMarkup(React.createElement(InspectCard, { card: whole, initialTab: tab, onEdit: noop, onReset: noop, onFollow: noop }));
    assert.ok(html.includes(`data-inspect-card="${id}"`), `6. ${id}: the card`);
    assert.ok(html.includes(esc(card.name)), `6. ${id}: its name`);
    assert.ok(html.includes(esc(card.line)), `6. ${id}: its line`);
    for (const r of card.rows) {
      assert.ok(html.includes(`data-inspect-row="${r.key}"`), `6. ${id}: row ${r.key}`);
      assert.ok(html.includes(`<span>${esc(r.label)}</span>`), `6. ${id}: label ${r.label}`);
      assert.ok(html.includes(esc(r.text)), `6. ${id}: ${r.label} reads ${r.text}`);
      assert.ok(html.includes(`title="${esc(r.tip)}"`), `6. ${id}: ${r.label} carries its tip`);
    }
    const ranges = card.rows.filter((r) => r.kind === 'range').length;
    assert.equal((html.match(/type="range"/g) || []).length, ranges, `6. ${id}: a slider per range row (${ranges})`);
    assert.equal((html.match(/>\[ - \]</g) || []).length, ranges, `6. ${id}: a [ - ] per range row`);
    assert.equal((html.match(/>\[ \+ \]</g) || []).length, ranges, `6. ${id}: a [ + ] per range row`);
    for (const r of card.rows.filter((one) => one.kind === 'choice' || one.kind === 'switch')) {
      for (const [i, option] of r.options.entries()) assert.ok(html.includes(`aria-pressed="${i === r.value}"`) && html.includes(`[ ${option.label} ]`), `6. ${id}: ${r.label} key ${option.label}`);
    }
    for (const r of card.rows.filter((one) => one.kind === 'key')) assert.ok(html.includes(`>[ ${r.options[0].label} ]<`), `6. ${id}: ${r.label}'s key [ ${r.options[0].label} ]`);
    if (card.rows.some((r) => r.key === 'moons')) assert.ok(html.includes('[ - MOON ]') && html.includes('[ + MOON ]'), `6. ${id}: the moon keys`);
    assert.ok(html.includes('>[ RESET ]<'), `6. ${id}: the RESET key`);
    assert.ok(html.includes('>[ FOLLOW ]<'), `6. ${id}: the FOLLOW key when asked for`);
    assert.ok(!/<(svg|img|canvas|picture)\b/.test(html), `6. ${id}: type and keys only, nothing drawn`);
    assert.ok(html.includes('class="inspect-card frame'), `6. ${id}: a framed window in the site's look`);
    const buttons = (html.match(/<button\b[^>]*>/g) || []);
    assert.ok(buttons.every((b) => b.includes('data-explain=')), `6. ${id}: every key carries its EXPLAIN words`);
    // Every key and every slider: a non-empty one-line `data-explain` and its why (the row's tip), no newlines.
    const inputs = html.match(/<input\b[^>]*>/g) || [];
    assert.equal(inputs.length, ranges, `6. ${id}: the sliders are the inputs (${ranges})`);
    for (const el of [...buttons, ...inputs]) {
      assert.ok(/data-explain="[^"\n]{3,}"/.test(el), `6. ${id}: a non-empty data-explain on ${el.slice(0, 90)}`);
      assert.ok(/data-explain-why="[^"\n]{3,}"/.test(el), `6. ${id}: and its why on ${el.slice(0, 90)}`);
    }
    for (const r of card.rows) assert.ok(r.tip.trim().length > 0 && !r.tip.includes('\n'), `6. ${id}: ${r.key} has a one-line tip`);
    explained += buttons.length + inputs.length;
    shown += card.rows.length;
    for (const r of whole.rows) assert.equal(html.includes(`data-inspect-row="${r.key}"`), r.group === tab, `6. ${id}: ${r.key} is on the ${r.group.toUpperCase()} tab only`);
    }
  }
  console.log(`6. the card rendered for a ringed giant, a twin sun and a partner moon: ${shown} rows, every label, value, tip, slider and key, [ RESET ] and [ FOLLOW ]; no svg, img or canvas; ${explained} keys and sliders, each with its data-explain and why`);
}

// ---------------------------------------------------------------------------------------------------------------------
// 8. BODY EDITOR F2 and F3 (OMEGA-STRUCTURE's BODY-EDITOR.md, "THE SMALLEST FIX"; Luke: "when editing the mass of an object
//    you loose track of it and its mass doesnt seem to even really change").
{
  const SL = require(path.join(OUT, 'lib/backdrops/cyclical/edit-slider.js'));
  const React = require('react');
  const { renderToStaticMarkup } = require('react-dom/server');
  const InspectCard = require(path.join(OUT, 'components/backdrops/InspectCard.js')).default;
  const noop = () => {};
  const s = stateOf(7);
  // F2: MASS and SIZE slide by their logarithm, for a sun and a planet, worked out here (not read from the module).
  for (const id of ['s7', 's7p1']) {
    for (const key of ['mass', 'radius']) {
      const r = row(s, id, key);
      assert.equal(r.log, true, `8. F2 ${id}: ${key} is a log row`);
      const want = Math.round((1000 * Math.log(r.value / r.min)) / Math.log(r.max / r.min));
      assert.equal(SL.sliderAt(r), want, `8. F2 ${id}: ${key}'s slider stands at its logarithm's place (${want} of 1000)`);
      for (const at of [0, 1, 137, 500, 999, 1000]) assert.equal(SL.sliderAt(r, SL.sliderValue(r, at)), at, `8. F2 ${id}: ${key}'s place ${at} to a value and back`);
      close(SL.sliderValue(r, 0), r.min, 1e-12, `8. F2 ${id}: ${key}'s slider starts at the least`);
      close(SL.sliderValue(r, 1000), r.max, 1e-12, `8. F2 ${id}: and ends at the most`);
      const back = SL.sliderValue(r, SL.sliderAt(r));
      assert.ok(Math.abs(back / r.value - 1) < 0.009, `8. F2 ${id}: ${key} ${r.value} to its place and back is within a hair (${back})`);
      const next = SL.sliderValue(r, SL.sliderAt(r) + 1) / SL.sliderValue(r, SL.sliderAt(r));
      assert.ok(next > 1 && next < 1.017, `8. F2 ${id}: one place along ${key}'s slider is a nudge (x${next.toFixed(4)}), not a leap`);
      // The rendered slider: places 0 to 1000, standing where sliderAt says.
      const html = renderToStaticMarkup(React.createElement(InspectCard, { card: E.cardOf(s, id), initialTab: 'body', onEdit: noop, onReset: noop }));
      const label = key === 'mass' ? 'MASS' : 'SIZE';
      const input = (html.match(/<input\b[^>]*>/g) || []).find((el) => el.includes(`aria-label="${label}"`));
      assert.ok(input !== undefined && input.includes('min="0"') && input.includes('max="1000"') && input.includes(`value="${want}"`), `8. F2 ${id}: ${label}'s slider drawn over 1000 places at ${want}: ${input}`);
      assert.ok(html.includes(`LOWERS ${label} BY A TENTH`) && html.includes(`RAISES ${label} BY A TENTH`), `8. F2 ${id}: its keys say a tenth`);
    }
  }
  // F2: one [ + ] from a sun of 1 gives 1.1; one [ - ] gives 1 / 1.1; a straight row still moves by its step.
  const one = E.applyEdit(s, 's7', 'mass', 1);
  const massRow = row(one, 's7', 'mass');
  close(SL.nudged(massRow, 1), 1.1, 1e-12, '8. F2: one [ + ] from 1 SUNS is 1.1');
  close(SL.nudged(massRow, -1), 1 / 1.1, 1e-12, '8. F2: one [ - ] is 1 / 1.1');
  close(row(E.applyEdit(one, 's7', 'mass', SL.nudged(massRow, 1)), 's7', 'mass').value, 1.1, 1e-12, '8. F2: and the card then reads 1.1');
  const kelvinRow = row(one, 's7', 'kelvin');
  assert.ok(kelvinRow.log !== true && Math.abs(SL.nudged(kelvinRow, 1) - kelvinRow.value - kelvinRow.step) < kelvinRow.step, '8. F2: a straight row (KELVIN) still moves by its step');
  // F3: a mass edit holds density: MASS x8 gives SIZE x2, DENSITY unchanged (a sun and a planet); a hole keeps its own size rule.
  // (A sun: its DENSITY held by hand; left alone it follows the universe's rule: section 13.)
  for (const id of ['s7', 's7p1']) {
    hold(s, id, 'density');
    const m0 = row(s, id, 'mass').value;
    const r0 = row(s, id, 'radius').value;
    const d0 = row(s, id, 'density').value;
    const heavy = E.applyEdit(s, id, 'mass', m0 * 8);
    close(row(heavy, id, 'radius').value, r0 * 2, 1e-9, `8. F3 ${id}: MASS x8 makes SIZE x2`);
    close(row(heavy, id, 'density').value, d0, 1e-9, `8. F3 ${id}: and DENSITY unchanged`);
    const light = E.applyEdit(s, id, 'mass', m0 / 8);
    close(row(light, id, 'radius').value, r0 / 2, 1e-9, `8. F3 ${id}: MASS /8 makes SIZE /2`);
  }
  hold(s, 's7', null);
  // Held inside the SIZE row's range: a sun pushed to the most mass is no bigger than the most size.
  const huge = E.applyEdit(s, 's7', 'mass', 1000);
  assert.ok(row(huge, 's7', 'radius').value <= row(huge, 's7', 'radius').max + 1e-9, `8. F3: the size kept inside its row (${row(huge, 's7', 'radius').value})`);
  console.log('8. BODY EDITOR: MASS and SIZE slide by their logarithm (1000 places, there and back), a key is a tenth (1 -> 1.1 SUNS), a mass edit holds density (x8 mass: x2 size)');
}

// ---------------------------------------------------------------------------------------------------------------------
// 9. BODY EDITOR B1 (OMEGA-STRUCTURE's BODY-EDITOR.md, "LOOK EDITS STAY ON THE RAILS"): RINGS on, AIR 5 and SIZE times 2 on a
// gas world, SPIN, AXIS and a world's TYPE, a sun's SURFACE, CLASS and SIZE: every body stays on its rails, exactly where the
// rails put it a second on, and the rows read the new values back; a sun's MASS, a sun made a dwarf and a world made a black
// hole still set loose. (In the sky, the system kept WHOLE and the sky's own numbers: check-cyclical-dive section 13c.)
{
  let k = -1;
  let id = null;
  for (let j = 0; j < systems.length && id === null; j += 1) {
    const s = E.makeEditState(systems, all, j, T);
    const gas = s.bodies.find((b) => b.role === 'planet' && b.type === 'gas' && row(s, b.id, 'air') !== undefined && row(s, b.id, 'rings') !== undefined);
    if (gas !== undefined) [k, id] = [j, gas.id];
  }
  assert.ok(id !== null, '9. a gas world with AIR and RINGS rows');
  const s0 = E.makeEditState(systems, all, k, T);
  // (BODY EDITOR B6: a SIZE alone is a look only with MASS held; else the mass moves with it.)
  for (const one of [id, `s${k}`]) hold(s0, one, 'mass');
  const r0 = row(s0, id, 'radius').value;
  // TYPE first: a world made of something else changes its size (9b), so SIZE is set after it and reads back.
  // RINGS before it: a rock world without rings has no RINGS row to read back.
  let s = E.applyEdit(s0, id, 'rings', !body(s0, id).rings);
  if (!body(s, id).rings) s = E.applyEdit(s, id, 'rings', true);
  s = E.applyEdit(s, id, 'type', 'rock');
  s = E.applyEdit(s, id, 'air', 5);
  s = E.applyEdit(s, id, 'radius', r0 * 2);
  s = E.applyEdit(s, id, 'spin', 7);
  s = E.applyEdit(s, id, 'axis', 40);
  s = E.applyEdit(s, `s${k}`, 'kelvin', 9000);
  s = E.applyEdit(s, `s${k}`, 'radius', row(s0, `s${k}`, 'radius').value * 1.5);
  s = E.applyEdit(s, `s${k}`, 'class', 'B');
  const loose = s.bodies.filter((b) => b.loose).map((b) => b.id);
  assert.deepEqual(loose, [], `9. look edits leave every body on its rails (loose: ${loose.join(', ')})`);
  assert.equal(E.cardOf(s, id).line.split(' · ').pop(), 'ON RAILS', '9. the card says ON RAILS');
  assert.equal(row(s, id, 'rings').text, 'ON', '9. RINGS reads back');
  close(row(s, id, 'air').value, 5, 1e-9, '9. AIR reads back');
  close(row(s, id, 'radius').value, r0 * 2, 1e-9, '9. SIZE reads back');
  close(row(s, id, 'spin').value, 7, 1e-9, '9. SPIN reads back');
  close(row(s, id, 'axis').value, 40, 1e-9, '9. AXIS reads back');
  assert.equal(body(s, id).type, 'rock', '9. TYPE reads back');
  assert.equal(row(s, `s${k}`, 'class').text, 'B', '9. a sun\'s CLASS reads back');
  // A second on, every body where its rail puts it (the edited ones too): stepping follows the rails exactly.
  for (const one of [id, `s${k}`]) hold(s0, one, null);
  const on = E.stepState(s, 1);
  const rails = E.makeEditState(systems, all, k, T + 1);
  for (const b of rails.bodies) for (const key of ['x', 'y', 'z', 'vx', 'vy', 'vz']) close(body(on, b.id)[key], b[key], 1e-9, `9. ${b.id} ${key} a second on, on its rail`);
  // What still sets loose: a sun made a dwarf, a world made a black hole. (A sun's MASS re-fits its planets' rails: B2, section 10.)
  assert.ok(body(E.applyEdit(s0, `s${k}`, 'type', 'dwarf'), `s${k}`).loose, '9. a sun made a dwarf is loose');
  assert.ok(body(E.applyEdit(s0, id, 'type', 'hole'), id).loose, '9. a world made a black hole is loose');
  assert.ok(E.isLookEdit(body(s0, id), 'rings', 'on') && !E.isLookEdit(body(s0, id), 'mass', 3) && !E.isLookEdit(body(s0, id), 'speed', 3), '9. isLookEdit: RINGS yes, MASS and SPEED no');
  console.log(`9. BODY EDITOR B1: ${id} rings, air 5, size x2, spin, axis, type; s${k} surface, size, class: every body on its rails a second on; a dwarf, a hole still loose`);

  // 9b. A TYPE edit (2026-12-12: ICE to METAL read the same density): the world keeps its MASS (its pull on its moons, so the
  // moons stay on their rails), takes the new material's DENSITY, and its SIZE goes with the cube root of the two densities.
  const MATERIAL = { rock: 5.51, ice: 1.9, gas: 1.33, metal: 7.9, anomaly: 3 };
  let tried = 0;
  for (let j = 0; j < systems.length && tried < 6; j += 1) {
    const sj = E.makeEditState(systems, all, j, T);
    const world = sj.bodies.find((b) => (b.role === 'planet' || b.role === 'moon') && b.type === (tried % 2 === 0 ? 'ice' : 'gas'));
    if (world === undefined) continue;
    const to = tried % 2 === 0 ? 'metal' : 'rock';
    const m0 = row(sj, world.id, 'mass').value;
    const size0 = row(sj, world.id, 'radius').value;
    const made = E.applyEdit(sj, world.id, 'type', to);
    close(row(made, world.id, 'mass').value, m0, 1e-9, `9b. ${world.id} ${world.type} to ${to}: MASS kept`);
    close(row(made, world.id, 'density').value, MATERIAL[to], 1e-9, `9b. ${world.id} ${world.type} to ${to}: DENSITY the new material's`);
    close(row(made, world.id, 'radius').value, size0 * Math.cbrt(MATERIAL[world.type] / MATERIAL[to]), 1e-9, `9b. ${world.id}: SIZE by the cube root`);
    const loose = made.bodies.filter((b) => b.loose).map((b) => b.id);
    assert.deepEqual(loose, [], `9b. ${world.id}: everything stays on its rails (loose: ${loose.join(', ')})`);
    // And back: the world as made, number for number.
    const back = E.applyEdit(made, world.id, 'type', world.type);
    close(row(back, world.id, 'radius').value, size0, 1e-9, `9b. ${world.id}: made ${world.type} again, its size as made`);
    close(row(back, world.id, 'density').value, MATERIAL[world.type], 1e-9, `9b. ${world.id}: and its density`);
    tried += 1;
  }
  assert.equal(tried, 6, '9b. six worlds tried');
  console.log('9b. a TYPE edit: MASS kept, DENSITY the new material\'s, SIZE by the cube root, on its rails, and back exactly (ice to metal, gas to rock, six worlds)');
}

// ---------------------------------------------------------------------------------------------------------------------
// 10. BODY EDITOR B2 (OMEGA-STRUCTURE's BODY-EDITOR.md, "RAIL RE-FIT"; Luke's answer 1, "Real, shown first"): a sun's MASS
// times 1.3 keeps every planet where it is and moving as it was the moment after, on a new rail made for the new mass (one
// nearly round before stands at its new rail's farthest point), the sun and all on rails; times 0.4, the planets whose paths
// open go loose and nothing else does; a planet's MASS re-fits its moons; DISTANCE, STRETCH and SPEED re-fit its own rail; a
// path into its sun is let loose. The rails as the sky then draws them (in the sky: check-cyclical-dive section 13d).
{
  /** Every body's place and speed in `a` and `b` alike to a hair. */
  const samePlaces = (a, b, what) => {
    for (const p of a.bodies) for (const key of ['x', 'y', 'z', 'vx', 'vy', 'vz']) close(body(b, p.id)[key], p[key], 1e-9, `${what}: ${p.id} ${key}`);
  };
  /** Its rail's own pull (the rate it goes round at for its size), and where the rail puts it at `t` against its parent. */
  const muOf = (o) => o.n * o.n * o.a ** 3;
  const onRail = (s, id, t) => {
    const b = body(s, id);
    const at = railPlace(b.orbit, t);
    const p = body(s, b.parent);
    return len(sub({ x: p.x + at.x, y: p.y + at.y, z: p.z + at.z }, b));
  };
  let refits = 0;
  for (const k of [0, 1, 4, 7]) {
    const s0 = stateOf(k);
    const sun = `s${k}`;
    const m0 = body(s0, sun).m;
    const heavy = E.applyEdit(s0, sun, 'mass', row(s0, sun, 'mass').value * 1.3);
    samePlaces(s0, heavy, `10. ${sun} MASS x1.3, the moment after`);
    const loose = heavy.bodies.filter((b) => b.loose).map((b) => b.id);
    assert.deepEqual(loose, [], `10. ${sun} MASS x1.3: everything stays on rails (loose: ${loose.join(', ')})`);
    for (const p of heavy.bodies.filter((b) => b.parent === sun)) {
      const made = body(s0, p.id).orbit;
      close(muOf(p.orbit), G * m0 * 1.3, 1e-9, `10. ${p.id}'s new rail is made for the new mass`);
      close(onRail(heavy, p.id, T), 0, 1e-9, `10. ${p.id}'s new rail has it where it is now`);
      const out = len(sub(body(heavy, p.id), body(heavy, sun)));
      if (made.e < 0.01) close(p.orbit.a * (1 + p.orbit.e), out, 2 * made.e + 1e-9, `10. ${p.id} (nearly round before): its new rail's farthest point is where it stands`);
      assert.ok(E.yearOf(heavy, p) < E.yearOf(s0, body(s0, p.id)), `10. ${p.id}: a heavier sun, a shorter year`);
      refits += 1;
    }
    // The moons ride on, their own rails untouched.
    for (const m of heavy.bodies.filter((b) => b.role === 'moon')) assert.equal(m.orbit, body(s0, m.id).orbit, `10. ${m.id} keeps its rail`);
    // A second on, everything where its (new) rails put it.
    const on = E.stepState(heavy, 1);
    for (const p of heavy.bodies.filter((b) => b.parent === sun)) close(onRail(on, p.id, T + 1), 0, 1e-9, `10. ${p.id} a second on, on its new rail`);

    // Times 0.4: the planets whose paths open (worked out here: faster than escape from the lighter sun) go loose; nothing else.
    const light = E.applyEdit(s0, sun, 'mass', row(s0, sun, 'mass').value * 0.4);
    samePlaces(s0, light, `10. ${sun} MASS x0.4, the moment after`);
    for (const b of light.bodies) {
      const was = body(s0, b.id);
      const open = b.parent === sun && (was.vx ** 2 + was.vy ** 2 + was.vz ** 2) * len(sub(was, body(s0, sun))) >= 2 * G * m0 * 0.4;
      assert.equal(b.loose, open, `10. ${sun} MASS x0.4: ${b.id} ${open ? 'leaving, loose' : 'on rails'}`);
    }
  }
  // A twin's sun has no rail to re-fit by: its MASS still sets the planets loose.
  const twinK = all.findIndex((d) => d.suns.length > 1);
  const twin = E.applyEdit(stateOf(twinK), `s${twinK}`, 'mass', row(stateOf(twinK), `s${twinK}`, 'mass').value * 1.3);
  assert.ok(twin.bodies.some((b) => b.loose), `10. a twin's (s${twinK}) MASS still sets loose`);

  // A planet's MASS x1.3: it keeps its rail; its moons keep their places on rails made for its new mass. (x3: a moon at the
  // same place and speed falls to a fifth of how far out it is, into the planet: let loose, the planet still on its rail.)
  const s0 = stateOf(0);
  const giant = s0.bodies.find((b) => b.role === 'planet' && s0.bodies.some((m) => m.parent === b.id)).id;
  const crushed = E.applyEdit(s0, giant, 'mass', row(s0, giant, 'mass').value * 3);
  assert.ok(!body(crushed, giant).loose && crushed.bodies.some((b) => b.parent === giant && b.loose), `10. ${giant} MASS x3: its moons fall into it (loose), it keeps its rail`);
  const heavier = E.applyEdit(s0, giant, 'mass', row(s0, giant, 'mass').value * 1.3);
  samePlaces(s0, heavier, `10. ${giant} MASS x1.3`);
  assert.equal(body(heavier, giant).orbit, body(s0, giant).orbit, `10. ${giant} keeps its own rail`);
  for (const m of heavier.bodies.filter((b) => b.parent === giant)) {
    assert.equal(m.loose, false, `10. ${m.id} stays on rails`);
    close(muOf(m.orbit), G * body(heavier, giant).m, 1e-9, `10. ${m.id}'s rail made for ${giant}'s new mass`);
    close(onRail(heavier, m.id, T), 0, 1e-9, `10. ${m.id} where it was`);
  }

  // DISTANCE, STRETCH, SPEED: its own rail re-made, on rails; a stretch that runs it into its sun: loose.
  const far = E.applyEdit(s0, 's0p3', 'distance', 5);
  assert.ok(!body(far, 's0p3').loose, '10. DISTANCE 5 AU: on rails');
  close(body(far, 's0p3').orbit.a * AU_PER_UNIT, 5, 1e-9, '10. its rail is 5 AU');
  close(onRail(far, 's0p3', T), 0, 1e-9, '10. and has it where the card put it');
  const fast = E.applyEdit(s0, 's0p1', 'speed', row(s0, 's0p1', 'speed').value * 1.1);
  assert.ok(!body(fast, 's0p1').loose && body(fast, 's0p1').orbit !== body(s0, 's0p1').orbit, '10. SPEED x1.1: a new rail');
  close(len(sub(body(fast, 's0p1'), body(s0, 's0p1'))), 0, 1e-12, '10. SPEED x1.1: where it was');
  close(onRail(fast, 's0p1', T), 0, 1e-9, '10. SPEED x1.1: and its new rail has it there');
  const railV = railSpeed(body(fast, 's0p1').orbit, T);
  close(len(sub(railV, { x: body(fast, 's0p1').vx, y: body(fast, 's0p1').vy, z: body(fast, 's0p1').vz })), 0, 1e-6, '10. SPEED x1.1: moving on it at the new speed');
  const thin = E.applyEdit(s0, 's0p0', 'stretch', row(s0, 's0p0', 'stretch').max);
  const into = body(thin, 's0p0').loose;
  const el = E.elementsOf(thin, body(thin, 's0p0'));
  assert.equal(into, el.a * (1 - el.e) <= body(thin, 's0').r + body(thin, 's0p0').r, `10. STRETCH ${row(s0, 's0p0', 'stretch').max}: loose exactly when its nearest pass touches the sun`);
  const s1 = stateOf(1);
  const leave = E.applyEdit(s1, 's1p0', 'speed', row(s1, 's1p0', 'speed').value * 1.6);
  assert.ok(body(leave, 's1p0').loose, '10. SPEED x1.6 on a round orbit (past escape): loose, leaving');

  // refit is exact: a body on its rails re-fitted to the mass its rail was made for gets the same rail back.
  for (const b of s0.bodies.filter((one) => one.orbit !== null)) {
    const back = E.refit(b, body(s0, b.parent), b.held, T);
    for (const key of ['a', 'e', 'n']) close(back[key], b.orbit[key], 1e-7, `10. refit(${b.id}) gives its rail back: ${key}`);
    close(len(sub(railPlace(back, T), railPlace(b.orbit, T))), 0, 1e-9, `10. refit(${b.id}): the same place on it`);
  }
  console.log(`10. BODY EDITOR B2: ${refits} planets re-fitted to a sun x1.3 (places and speeds to 1e-9, rails for the new mass, years shorter); x0.4 lets loose only the leaving; a planet x1.3 re-fits its moons, x3 drops them into it; DISTANCE, SPEED re-fit; STRETCH into the sun and past escape go loose; refit exact`);
}

// ---------------------------------------------------------------------------------------------------------------------
// 11. BODY EDITOR B9, `[ ROUND ORBIT ]` (OMEGA-STRUCTURE's BODY-EDITOR.md, MOTION; Universe Sandbox's Auto Orbit): a body
// stays where it stands and goes round its parent at the speed of a circle there, the way it was going; on its rails, its rail
// is that circle (STRETCH 0, DISTANCE where it stands, YEAR Kepler's), everything else untouched; a loose body is set going
// round at that speed and stays loose; a body going round nothing has no ORBIT row.
{
  let rounded = 0;
  for (const k of [0, 1, 4, 7, 12]) {
    const s0 = stateOf(k);
    for (const b of s0.bodies.filter((one) => (one.role === 'planet' || one.role === 'moon') && !one.loose && one.orbit !== null && row(s0, one.id, 'stretch').value > 0.02)) {
      const id = b.id;
      assert.equal(row(s0, id, 'round').text, 'STRETCHED', `11. ${id} reads STRETCHED (stretch ${row(s0, id, 'stretch').value})`);
      const s = E.applyEdit(s0, id, 'round', 'round');
      const now = body(s, id);
      const parent = body(s, now.parent);
      const r = sub(now, parent);
      const v = sub({ x: now.vx, y: now.vy, z: now.vz }, { x: parent.vx, y: parent.vy, z: parent.vz });
      const was = sub({ x: b.vx, y: b.vy, z: b.vz }, { x: body(s0, b.parent).vx, y: body(s0, b.parent).vy, z: body(s0, b.parent).vz });
      for (const key of ['x', 'y', 'z']) close(now[key], b[key], 1e-9, `11. ${id}: where it stood (${key})`);
      close(len(v), Math.sqrt((G * parent.m) / len(r)), 1e-9, `11. ${id}: the speed of a circle there`);
      close((r.x * v.x + r.y * v.y + r.z * v.z) / (len(r) * len(v)), 0, 1e-9, `11. ${id}: moving square to its parent`);
      assert.ok(v.x * was.x + v.y * was.y + v.z * was.z > 0, `11. ${id}: the way it was going round`);
      assert.ok(!now.loose && now.orbit !== null, `11. ${id}: still on its rails`);
      close(row(s, id, 'stretch').value, 0, 1e-6, `11. ${id}: STRETCH 0`);
      close(row(s, id, 'distance').value, len(r) * AU_PER_UNIT, 1e-6, `11. ${id}: DISTANCE where it stands`);
      assert.equal(row(s, id, 'round').text, 'ROUND', `11. ${id} reads ROUND`);
      const loose = s.bodies.filter((one) => one.loose).map((one) => one.id);
      assert.deepEqual(loose, [], `11. ${id}: nothing set loose (${loose.join(', ')})`);
      // A second on: on its new rail, and every other body where its rail puts it.
      const on = E.stepState(s, 1);
      const rails = E.stepState(s0, 1);
      close(len(sub(body(on, id), body(on, now.parent))), len(r), 1e-6, `11. ${id}: a second on, as far out`);
      for (const other of rails.bodies) if (other.id !== id && other.parent !== id) for (const key of ['x', 'y', 'z']) close(body(on, other.id)[key], other[key], 1e-9, `11. ${id} rounded: ${other.id} ${key} on its rail`);
      rounded += 1;
    }
  }
  assert.ok(rounded >= 5, `11. at least five stretched bodies rounded (${rounded})`);
  // A loose body: set going round at a circle's speed, still loose; gravity keeps it about as far out for a while.
  const s0 = stateOf(0);
  const free = E.letLoose(s0, 's0p2');
  const set = E.applyEdit(free, 's0p2', 'round', true);
  const f = body(set, 's0p2');
  const sun = body(set, f.parent);
  const r0 = len(sub(f, sun));
  close(len(sub({ x: f.vx, y: f.vy, z: f.vz }, { x: sun.vx, y: sun.vy, z: sun.vz })), Math.sqrt((G * sun.m) / r0), 1e-9, '11. a loose body: the speed of a circle there');
  assert.ok(f.loose, '11. and it stays loose');
  const later = E.stepState(set, 3);
  const r3 = len(sub(body(later, 's0p2'), body(later, f.parent)));
  assert.ok(Math.abs(r3 / r0 - 1) < 0.05, `11. a loose body rounded: as far out 3 s on, within 5% (${(r3 / r0).toFixed(4)})`);
  // Nothing to go round: no ORBIT row, and the word is refused.
  assert.equal(row(s0, 's0', 'round'), undefined, '11. a sun going round nothing has no ORBIT row');
  assert.equal(E.applyEdit(s0, 's0', 'round', 'round'), s0, '11. ROUND ORBIT on it changes nothing');
  assert.equal(E.applyEdit(s0, 's0p2', 'round', 'square'), s0, '11. a word the key has not got changes nothing');
  console.log(`11. BODY EDITOR B9: ${rounded} stretched bodies made round where they stood (a circle's speed, square to the parent, the way they went), on rails, STRETCH 0, the rest on theirs; a loose one set round stays loose and as far out; nothing to go round, no key`);
}

// ---------------------------------------------------------------------------------------------------------------------
// 12. BODY EDITOR B5 (the card after Universe Sandbox): typed numbers with sums and units, a unit that changes the number and
// not the body, HOLD on SIZE or DENSITY, the changed mark and AS MADE, tabs, GONE. Each with the sky's own road in between: an
// edit on the rails is set on the system (setLook) and the system read again, as edit-live does.
{
  const T5 = require(path.join(OUT, 'lib/backdrops/cyclical/edit-type.js'));
  const L = require(path.join(OUT, 'lib/backdrops/starfieldplus/edits.js'));
  const LY = require(path.join(OUT, 'lib/backdrops/starfieldplus/layers.js'));
  const React = require('react');
  const { renderToStaticMarkup } = require('react-dom/server');
  const InspectCard = require(path.join(OUT, 'components/backdrops/InspectCard.js')).default;
  const noop = () => {};
  const fresh = U.makeUniverse();
  const read = (k) => E.makeEditState(fresh, LY.bodiesOf(fresh), k, T);
  const s = read(7);
  const PL = 's7p1';

  // Typed: sums, changes to what is there, units, a silly number, an empty box.
  const mass = row(s, PL, 'mass');
  const typed = (text, r = mass, at = 0) => T5.readTyped(text, r, at);
  close(typed('*2').value, mass.value * 2, 1e-12, '12. *2 doubles the mass');
  close(typed('/3').value, mass.value / 3, 1e-12, '12. /3');
  close(typed('+1').value, mass.value + 1, 1e-12, '12. +1');
  close(typed('-1').value, mass.value - 1, 1e-12, '12. -1 takes one off a row that cannot be under 0');
  close(typed('3*4+1').value, 13, 1e-12, '12. a sum');
  close(typed('(2+3)/5').value, 1, 1e-12, '12. brackets');
  close(typed('5,000').value, 5000, 1e-12, '12. a thousands comma');
  close(typed('300 earths').value, 300, 1e-12, '12. 300 earths');
  close(typed('1 jupiter').value, 317.83, 1e-12, '12. 1 jupiter is 317.83 earths');
  close(typed('2jupiters').value, 635.66, 1e-12, '12. no space');
  close(typed('+1 jupiters').value, mass.value + 317.83, 1e-12, '12. add a jupiter');
  assert.deepEqual(typed(''), {}, '12. an empty box: nothing');
  assert.deepEqual(typed('   '), {}, '12. blanks: nothing');
  for (const bad of ['lots', '12 bananas', '1/0', '2+', '*', '()']) assert.deepEqual(typed(bad), { why: 'NOT A NUMBER' }, `12. "${bad}" is not a number`);
  assert.deepEqual(typed('1e12'), { value: mass.max, why: `MOST IS ${T5.shownFigure(mass.max)} EARTHS` }, '12. a silly number is held, with a word why');
  assert.deepEqual(typed('0'), { value: mass.min, why: 'LEAST IS 0.050 EARTHS' }, '12. and at the bottom');
  const tiltRow = row(s, PL, 'axis');
  close(typed('-30', tiltRow).value, -30, 1e-12, '12. on a row that can be under 0, -30 is -30');
  const heatRow = row(s, 's7', 'kelvin');
  const celsius = heatRow.units.findIndex((u) => u.word === '°C');
  close(typed('5000 c', heatRow).value, 5273.15, 1e-9, '12. 5000 c in kelvin');
  close(typed('5000', heatRow, celsius).value, 5273.15, 1e-9, '12. read in °C, 5000 is 5000 °C');
  close(typed('+100', heatRow, celsius).value, heatRow.value + 100, 1e-9, '12. +100 in °C adds 100 K');
  // The sum typed through the card's own edit: the mass doubles.
  close(row(E.applyEdit(s, PL, 'mass', typed('*2').value), PL, 'mass').value, mass.value * 2, 1e-9, '12. *2 on MASS doubles it');

  // Units: another number, the same body.
  const earths = T5.readRow(mass, 0);
  const jupiters = T5.readRow(mass, mass.units.findIndex((u) => u.word === 'JUPITERS'));
  assert.equal(earths.unit.word, 'EARTHS', '12. a world is read in EARTHS first');
  assert.equal(earths.text, mass.text, '12. its own unit reads as the sky has it');
  close(Number(jupiters.text.replace(/,/g, '')), mass.value / 317.83, 5e-3, '12. in JUPITERS the number changes');
  assert.equal(mass.units.length, 4, '12. SUNS, JUPITERS, EARTHS, MOONS');
  assert.deepEqual(row(s, 's7', 'mass').units.map((u) => u.word), ['SUNS', 'JUPITERS', 'EARTHS', 'MOONS'], '12. a sun starts at SUNS');

  // HOLD: DENSITY to begin with; SIZE held, a mass edit leaves the size.
  assert.equal(row(s, PL, 'density').held, true, '12. DENSITY is held to begin with');
  assert.equal(row(s, PL, 'radius').held, false, '12. SIZE is not');
  assert.equal(row(s, PL, 'mass').held, false, '12. nor MASS (B6: it has its HOLD key)');
  const holding = E.applyEdit(s, PL, 'hold', 'radius');
  assert.notEqual(holding, s, '12. HOLD is a change to show');
  assert.equal(row(holding, PL, 'radius').held, true, '12. SIZE held');
  assert.equal(row(holding, PL, 'density').held, false, '12. DENSITY not');
  const denser = E.applyEdit(holding, PL, 'mass', mass.value * 2);
  close(row(denser, PL, 'radius').value, row(s, PL, 'radius').value, 1e-12, '12. MASS x2 with SIZE held: the same size');
  close(row(denser, PL, 'density').value, row(s, PL, 'density').value * 2, 1e-9, '12. and twice as dense');
  assert.equal(row(read(7), PL, 'radius').held, true, '12. the hold outlives the next reading of the sky');
  assert.equal(E.applyEdit(s, PL, 'hold', 'axis'), s, '12. nothing but the three can be held');
  E.applyEdit(s, PL, 'hold', 'density');

  // Marks and AS MADE, on the sky's own road: set on the system, read again.
  assert.ok(E.rowsOf(s, PL).every((r) => !r.changed && !r.asMade), '12. as made, nothing is marked');
  assert.ok(E.rowsOf(s, 's7').every((r) => !r.changed), '12. nor on the sun');
  const marked = (state, id = PL) => E.rowsOf(state, id).filter((r) => r.changed).map((r) => r.key);
  hold(s, PL, 'mass');
  // SIZE up: the planet's MASS does not jump on the next reading (its density's scale is the made body's).
  const sizeUp = row(s, PL, 'radius').value * 2;
  const bigger = E.applyEdit(s, PL, 'radius', sizeUp);
  assert.equal(L.setLook(fresh, 7, PL, { radius: E.UNITS.earthsPerRadius ? sizeUp / E.UNITS.earthsPerRadius : 0 }), true, '12. set on the rails');
  const again = read(7);
  close(row(again, PL, 'mass').value, mass.value, 1e-9, '12. SIZE x2, read again: MASS as it was');
  close(row(again, PL, 'radius').value, sizeUp, 1e-9, '12. and SIZE x2');
  assert.deepEqual(marked(again), ['radius', 'density', 'gravity', 'escape'], '12. SIZE and DENSITY are marked, nothing else');
  assert.deepEqual(marked(bigger), ['radius', 'density', 'gravity', 'escape'], '12. the same before the reading');
  assert.equal(row(again, PL, 'radius').asMade, true, '12. SIZE can be put back');
  assert.equal(row(again, PL, 'gravity').asMade, undefined, '12. a worked-out row has no key');
  const back = E.applyEdit(again, PL, 'radius', E.AS_MADE);
  close(row(back, PL, 'radius').value, row(s, PL, 'radius').value, 1e-12, '12. AS MADE: the made size');
  assert.deepEqual(marked(back), [], '12. and no mark left');
  assert.equal(E.applyEdit(s, PL, 'radius', E.AS_MADE), s, '12. nothing to put back: nothing');
  L.resetLook(fresh, 7);
  hold(s, PL, null);

  // Every row that offers AS MADE puts that row back (rows that keep the rails, on a gas world).
  const tries = { mass: mass.value * 3, spin: row(s, PL, 'spin').value + 20, axis: 40, distance: row(s, PL, 'distance').value * 1.3, stretch: 0.3, tilt: 20 };
  for (const [key, value] of Object.entries(tries)) {
    const edited = E.applyEdit(read(7), PL, key, value);
    assert.equal(row(edited, PL, key).changed, true, `12. ${key} marked`);
    assert.equal(row(edited, PL, key).asMade, true, `12. ${key} can be put back`);
    const put = E.applyEdit(edited, PL, key, E.AS_MADE);
    close(row(put, PL, key).value, row(s, PL, key).value, 1e-6, `12. ${key} AS MADE`);
    assert.ok(!row(put, PL, key).changed, `12. ${key}: the mark gone`);
  }
  // SPEED AS MADE puts the whole made orbit back.
  const fast = E.applyEdit(read(7), PL, 'speed', row(s, PL, 'speed').value * 1.15);
  assert.equal(row(fast, PL, 'speed').changed, true, '12. speed marked');
  const orbit = E.applyEdit(fast, PL, 'speed', E.AS_MADE);
  assert.deepEqual(orbit.bodies.find((b) => b.id === PL).orbit, read(7).rails.find((b) => b.id === PL).orbit, '12. SPEED AS MADE: the made rail, number for number');
  assert.deepEqual(marked(orbit), [], '12. no mark on any row');
  // A sun's mass: marked on the sun, and on the planets whose orbits it re-fitted.
  const heavy = E.applyEdit(read(7), 's7', 'mass', row(s, 's7', 'mass').value * 1.3);
  assert.deepEqual(marked(heavy, 's7').filter((k) => k === 'mass' || k === 'radius'), ['mass', 'radius'], '12. the sun: MASS and SIZE marked');
  assert.ok(marked(heavy).includes('distance'), '12. and its planet\'s DISTANCE');
  const light = E.applyEdit(heavy, 's7', 'mass', E.AS_MADE);
  close(row(light, 's7', 'mass').value, row(s, 's7', 'mass').value, 1e-12, '12. the sun AS MADE');
  close(row(light, 's7', 'radius').value, row(s, 's7', 'radius').value, 1e-9, '12. its size with it (density held)');
  // TYPE AS MADE: its size too.
  const made = row(s, PL, 'type').text;
  const other = made === 'ICE' ? 'metal' : 'ice';
  const swapped = E.applyEdit(read(7), PL, 'type', other);
  const unswapped = E.applyEdit(swapped, PL, 'type', E.AS_MADE);
  assert.equal(row(unswapped, PL, 'type').text, made, '12. TYPE AS MADE');
  close(row(unswapped, PL, 'radius').value, row(s, PL, 'radius').value, 1e-12, '12. and its size');

  // TYPE back keeps the mass an edit set, and the moons on rails made for it (on a planet with moons).
  const withMoons = E.makeEditState(systems, all, 0, T);
  const m1 = row(withMoons, 's0p3', 'mass').value * 2;
  const both = E.applyEdit(E.applyEdit(withMoons, 's0p3', 'mass', m1), 's0p3', 'type', 'ice');
  const typeBack = E.applyEdit(both, 's0p3', 'type', E.AS_MADE);
  close(row(typeBack, 's0p3', 'mass').value, m1, 1e-9, '12. TYPE AS MADE leaves the MASS edit');
  const planetMass = typeBack.bodies.find((b) => b.id === 's0p3').m;
  assert.ok(typeBack.bodies.filter((b) => b.parent === 's0p3' && !b.loose).every((b) => Math.abs(b.held - planetMass) < 1e-9 * planetMass), '12. its moons stay on rails made for its mass');
  // TILT put back from flat: the made plane, and no mark left.
  const flat = E.applyEdit(read(7), PL, 'tilt', 0);
  const upright = E.applyEdit(flat, PL, 'tilt', E.AS_MADE);
  assert.ok(!row(upright, PL, 'tilt').changed, '12. TILT back from 0: the made plane');
  // A moon an edit added shuts its card at RESET; a swallowed body of no system offers no RESET.
  const more = E.applyEdit(read(7), PL, 'moons', row(read(7), PL, 'moons').value + 1);
  const added = more.bodies.find((b) => b.id.startsWith(`${PL}+`)).id;
  E.cardOf(more, added);
  assert.equal(E.cardOf(E.reset(more), added), null, '12. RESET: the added moon\'s card shuts');
  const lone = E.addToState({ system: -1, name: 'ADDED', time: 0, bodies: [], rails: [], added: 0 }, { type: 'rock', x: 0, y: 0, z: 0 });
  E.cardOf(lone.state, lone.id);
  const eaten = E.cardOf({ ...lone.state, bodies: [] }, lone.id);
  assert.equal(eaten.gone, true, '12. a swallowed added body reads GONE');
  assert.ok(!renderToStaticMarkup(React.createElement(InspectCard, { card: eaten, onEdit: noop, onReset: noop, onClose: noop })).includes('[ RESET ]'), '12. with no RESET to offer');

  // A sun the sky has shrunk by itself (a white dwarf of age: 0.6 the mass, 0.3 the size) is not marked, and AS MADE after
  // an edit puts it back to what the sky had.
  const aged = () => E.makeEditState(fresh, LY.bodiesOf(fresh), 9, T, { m: 0.6, r: 0.3 });
  assert.ok(E.rowsOf(aged(), 's9').every((r) => !r.changed), '12. an aged sun, untouched: nothing marked');
  const agedHeavy = E.applyEdit(aged(), 's9', 'mass', row(aged(), 's9', 'mass').value * 1.3);
  assert.equal(row(agedHeavy, 's9', 'mass').changed, true, '12. its mass edited: marked');
  const agedBack = E.applyEdit(agedHeavy, 's9', 'mass', E.AS_MADE);
  close(row(agedBack, 's9', 'mass').value, row(aged(), 's9', 'mass').value, 1e-12, '12. AS MADE: as the sky had it');
  assert.ok(E.rowsOf(agedBack, 's9').every((r) => !r.changed), '12. and no mark left');

  // A silly mass drives SIZE to its limit: AS MADE on MASS brings both back.
  for (const silly of [1e12, 0]) {
    const pushed = E.applyEdit(read(7), 's7', 'mass', silly);
    const home = E.applyEdit(pushed, 's7', 'mass', E.AS_MADE);
    close(row(home, 's7', 'radius').value, row(s, 's7', 'radius').value, 1e-9, `12. after MASS ${silly}, AS MADE brings SIZE back`);
  }

  // Round an aged sun: DISTANCE put back leaves no row marked (the made rail itself, its year too).
  const round = () => E.makeEditState(fresh, LY.bodiesOf(fresh), 7, T, { m: 0.6, r: 0.3 });
  for (const key of ['distance', 'stretch', 'tilt']) {
    const moved = E.applyEdit(round(), PL, key, key === 'distance' ? row(round(), PL, key).value * 1.1 : key === 'stretch' ? 0.2 : 15);
    assert.deepEqual(marked(E.applyEdit(moved, PL, key, E.AS_MADE)), [], `12. aged sun: ${key} put back, nothing marked`);
  }

  // Orbit rows put back under a sun made twice as heavy go round at that sun's speed, not the old one.
  const doubled = E.applyEdit(read(7), 's7', 'mass', row(s, 's7', 'mass').value * 2);
  const sunM = doubled.bodies.find((b) => b.id === 's7').m;
  let put = doubled;
  for (const key of ['distance', 'stretch', 'tilt', 'speed']) if (row(put, PL, key).asMade) put = E.applyEdit(put, PL, key, E.AS_MADE);
  const planetNow = put.bodies.find((b) => b.id === PL);
  if (!planetNow.loose) close(planetNow.orbit.n, Math.sqrt((G * sunM) / planetNow.orbit.a ** 3), 1e-9, '12. its rail\'s year is the heavier sun\'s');
  const twice = E.applyEdit(E.applyEdit(doubled, PL, 'distance', E.AS_MADE), PL, 'stretch', E.AS_MADE).bodies.find((b) => b.id === PL);
  if (!twice.loose) close(twice.orbit.n, Math.sqrt((G * sunM) / twice.orbit.a ** 3), 1e-9, '12. DISTANCE then STRETCH put back: the heavier sun\'s year');

  // RINGS off and AIR 0 keep their rows (they can be put back).
  const ringed = E.makeEditState(systems, all, 0, T);
  const bare = E.applyEdit(E.applyEdit(ringed, 's0p3', 'rings', false), 's0p3', 'air', 0);
  assert.ok(row(bare, 's0p3', 'rings') !== undefined && row(bare, 's0p3', 'air') !== undefined, '12. a row edited to nothing stays');

  // MOONS: marked, no AS MADE (RESET brings the universe's own back).
  const fewer = E.applyEdit(ringed, 's0p3', 'moons', row(ringed, 's0p3', 'moons').value - 1);
  assert.equal(row(fewer, 's0p3', 'moons').changed, true, '12. MOONS marked');
  assert.equal(row(fewer, 's0p3', 'moons').asMade, undefined, '12. with no AS MADE');

  // Tabs: a sun and a hole have one page, a world three; a body with no rings or air still has its pages.
  const groups = (state, id) => [...new Set(E.rowsOf(state, id).map((r) => r.group))];
  assert.deepEqual(groups(s, 's7'), ['body'], '12. a sun: BODY only');
  assert.deepEqual(groups(s, PL).sort(), ['body', 'motion', 'surface'], '12. a world: three pages');
  const hole = E.applyEdit(read(7), 's7', 'type', 'hole');
  assert.deepEqual(groups(hole, 's7'), ['body'], '12. a black hole: BODY only');
  assert.ok(E.rowsOf(hole, 's7').every((r) => r.held === undefined), '12. a black hole holds nothing');
  const moon = E.makeEditState(systems, all, 3, T);
  assert.deepEqual(groups(moon, 's3p2m0').sort(), ['body', 'motion', 'surface'], '12. a moon');

  // GONE: a body that had a card and was swallowed says so; one never carded is just not there.
  const whole = read(7);
  E.cardOf(whole, PL);
  const without = { ...whole, bodies: whole.bodies.filter((b) => b.id !== PL && b.id !== 's7p0') };
  assert.deepEqual(E.cardOf(without, PL), { id: PL, name: E.cardOf(whole, PL).name, line: 'GONE · SWALLOWED OR MERGED', loose: true, rows: [], gone: true }, '12. GONE');
  assert.equal(E.cardOf(without, 'nothing'), null, '12. never there: no card');
  const goneHtml = renderToStaticMarkup(React.createElement(InspectCard, { card: E.cardOf(without, PL), onEdit: noop, onReset: noop, onFollow: noop, onClose: noop }));
  assert.ok(goneHtml.includes('GONE') && goneHtml.includes('>[ RESET ]<') && goneHtml.includes('>[ CLOSE ]<') && !goneHtml.includes('>[ FOLLOW ]<'), '12. a gone card: RESET and CLOSE, no FOLLOW');

  // The card drawn: one control a row, the mark, the keys; no key with nothing behind it.
  const html = renderToStaticMarkup(React.createElement(InspectCard, { card: E.cardOf(E.applyEdit(read(7), PL, 'mass', mass.value * 2), PL), initialTab: 'body', onEdit: noop, onReset: noop, onClose: noop }));
  assert.equal((html.match(/data-inspect-hold=""/g) || []).length, 3, '12. HOLD on MASS, SIZE and DENSITY');
  assert.equal((html.match(/data-inspect-as-made=""/g) || []).length, 2, '12. AS MADE on MASS and SIZE');
  assert.equal((html.match(/data-inspect-mark=""/g) || []).length, 4, '12. MASS and SIZE marked, with GRAVITY and ESCAPE (DENSITY held: not)');
  assert.ok(!/\[ (UNDO|PAUSE|PLAY|COPY|PASTE|NOVA|REMOVE) \]/.test(html), '12. no key with nothing behind it');
  console.log('12. BODY EDITOR B5: *2 doubles MASS, sums, units and silly numbers; a unit changes the number only; SIZE held: MASS x2 is DENSITY x2; marks and AS MADE on every kind of row; a sun one page, a world three; GONE');
}

// ---------------------------------------------------------------------------------------------------------------------
// 7. Frame cost: stepState for the busiest system with one body loose, 1/60 s a call.
{
  let busiest = 0;
  let most = 0;
  for (let k = 0; k < systems.length; k += 1) {
    const n = E.makeEditState(systems, all, k, 0).bodies.length;
    if (n > most) {
      most = n;
      busiest = k;
    }
  }
  let s = E.makeEditState(systems, all, busiest, 0);
  const planet = s.bodies.find((b) => b.role === 'planet');
  s = E.letLoose(s, planet.id);
  assert.equal(body(s, planet.id).loose, true, '7. one body is loose');
  for (let i = 0; i < 120; i += 1) s = E.stepState(s, 1 / 60); // warm up
  const times = [];
  for (let i = 0; i < 600; i += 1) {
    const t0 = process.hrtime.bigint();
    s = E.stepState(s, 1 / 60);
    times.push(Number(process.hrtime.bigint() - t0) / 1e6);
  }
  times.sort((a, b) => a - b);
  const median = (times[299] + times[300]) / 2;
  const p95 = times[569];
  console.log(`7. frame cost, system ${busiest} (${most} bodies, ${planet.id} loose): stepState 1/60 s over 600 calls: median ${median.toFixed(3)} ms, 95th percentile ${p95.toFixed(3)} ms, worst ${times[599].toFixed(3)} ms (bound: 95th under 2 ms)`);
  assert.ok(p95 < 2, `7. the 95th percentile of stepState is ${p95.toFixed(3)} ms, over the 2 ms bound`);
}

console.log('check-cyclical-edit: all held');
