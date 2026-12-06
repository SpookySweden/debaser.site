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
 *      row, the choice keys with the one on pressed, the moon keys, `[ RESET ]`; type and keys only (no svg, img, canvas).
 *
 * Compiled fresh on every run:
 *   npx tsc app/lib/backdrops/cyclical/edit-model.ts app/components/backdrops/InspectCard.tsx --rootDir app --outDir Temp/omega-edit-out --module commonjs --target es2020 --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop
 *
 * OMEGA_EDIT_OUT: only for showing the check red on a planted bug (Temp/cloud/prove-omega-edit.cjs); `npm run checks` never sets it.
 */
const assert = require('node:assert/strict');
const path = require('node:path');

const OUT = process.env.OMEGA_EDIT_OUT || path.join(__dirname, 'omega-edit-out');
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
  close(got('mass').value, b.radius * 4 * EARTHS_PER_MASS, 1e-12, `2. ${id} mass in EARTHS (the mass its moons' rails are made with)`);
  close(got('density').value, (5.51 * b.radius * 4 * EARTHS_PER_MASS) / (b.radius * EARTHS_PER_RADIUS) ** 3, 1e-9, `2. ${id} density`);
  close(got('spin').value, (b.spin * 60) / (2 * Math.PI), 1e-12, `2. ${id} spin in turns a minute`);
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
  // a. Loose with nothing changed: the same orbit a year on (the rails' own pull, so setting loose costs nothing).
  const s0 = stateOf(0);
  const speed = row(s0, 's0p0', 'speed').value;
  const loose = E.applyEdit(s0, 's0p0', 'speed', speed);
  assert.equal(body(loose, 's0p0').loose, true, '3a. an edit sets the body loose');
  assert.equal(body(loose, 's0p0').orbit, null, '3a. and takes it off its rail');
  assert.equal(body(s0, 's0p0').loose, false, '3a. the state handed in is not changed');
  const year = E.yearOf(s0, body(s0, 's0p0'));
  const later = run(loose, year, year / 200);
  const drift = Math.abs(row(later, 's0p0', 'distance').value - row(s0, 's0p0', 'distance').value) / row(s0, 's0p0', 'distance').value;
  assert.ok(drift < 0.01, `3a. loose with nothing changed, its orbit a year on is within 1% (${(drift * 100).toFixed(3)}%)`);
  console.log(`3a. set loose unchanged: its orbit's size a year on is off by ${(drift * 100).toFixed(3)}% (bound 1%)`);

  // b. A heavier sun: a shorter year, as the card says and as stepping measures.
  const s7 = stateOf(7);
  const before = row(s7, 's7p1', 'year').value;
  const heavy = E.applyEdit(s7, 's7', 'mass', row(s7, 's7', 'mass').value * 1.5);
  assert.equal(body(heavy, 's7').loose, true, '3b. the sun is loose');
  assert.equal(body(heavy, 's7p1').loose, true, '3b. its planets leave their rails (made for the old mass)');
  const after = row(heavy, 's7p1', 'year').value;
  assert.ok(after < before * 0.75, `3b. a sun half as heavy again: the card's year is shorter (${before} -> ${after} YEARS)`);
  const measured = measureYear(heavy, 's7p1', after / YEARS_PER_SECOND) * YEARS_PER_SECOND;
  close(measured, after, 0.03, '3b. the year measured by stepping is the card\'s');
  const railMeasured = measureYear(s7, 's7p1', before / YEARS_PER_SECOND) * YEARS_PER_SECOND;
  close(railMeasured, before, 0.01, '3b. (on its rail the measure gives the rail\'s year)');
  console.log(`3b. sun half as heavy again (x1.5): ${body(s7, 's7p1').id}'s year ${before.toFixed(3)} -> ${after.toFixed(3)} YEARS on the card, ${measured.toFixed(3)} measured by stepping (rail measured ${railMeasured.toFixed(3)})`);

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
  hole = E.applyEdit(hole, 's3p2', 'mass', 60);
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
  s = E.applyEdit(s, 's3p2', 'mass', 60);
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
// 5. Every row stays in range.
{
  let rows = 0;
  for (let k = 0; k < systems.length; k += 1) {
    const s = E.makeEditState(systems, all, k, k * 3.7);
    for (const b of s.bodies) {
      for (const r of E.rowsOf(s, b.id)) {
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
  console.log(`5. every row in range: ${rows} rows of every body in all ${systems.length} systems on their rails; ${pushed} edits pushed past both ends held inside`);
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
  for (const [k, id] of [[0, 's0p3'], [29, 's29'], [3, 's3p2m0']]) {
    const card = E.cardOf(stateOf(k), id);
    const html = renderToStaticMarkup(React.createElement(InspectCard, { card, onEdit: noop, onReset: noop, onFollow: noop }));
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
    if (card.rows.some((r) => r.key === 'moons')) assert.ok(html.includes('[ - MOON ]') && html.includes('[ + MOON ]'), `6. ${id}: the moon keys`);
    assert.ok(html.includes('>[ RESET ]<'), `6. ${id}: the RESET key`);
    assert.ok(html.includes('>[ FOLLOW ]<'), `6. ${id}: the FOLLOW key when asked for`);
    assert.ok(!/<(svg|img|canvas|picture)\b/.test(html), `6. ${id}: type and keys only, nothing drawn`);
    assert.ok(html.includes('class="inspect-card frame'), `6. ${id}: a framed window in the site's look`);
    const buttons = (html.match(/<button\b[^>]*>/g) || []);
    assert.ok(buttons.every((b) => b.includes('data-explain=')), `6. ${id}: every key carries its EXPLAIN words`);
    shown += card.rows.length;
  }
  console.log(`6. the card rendered for a ringed giant, a twin sun and a partner moon: ${shown} rows, every label, value, tip, slider and key, [ RESET ] and [ FOLLOW ]; no svg, img or canvas`);
}

console.log('check-omega-edit: all held');
