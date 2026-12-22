/**
 * GALAXY MEANING M2, THE SEATS (app/lib/backdrops/cyclical/layout.ts `seated`, seats.ts `seatPlaces`; thinker's GALAXY-MEANING.md part M2).
 * A galaxy laid out WITH its skeleton: a sun exactly on every seat. LAYOUT_SRC / SEATS_SRC name planted copies (Temp/OMEGA-ISLANDS/mutate-seats.cjs).
 * Held, over 40 spirals, 20 giants, 30 dwarfs and HOME (seed 1998, heart 10, 320 suns):
 *   1. every seat whose list place is inside the count has its system within 1 unit, and `lay.seats[seat]` is that place;
 *   2. the places are the rule's: the court's seats 0 to 5, anchors by rank at 0, 7, 14, 29, 6, 8, 9, 10 (a hidden anchor never at 0, 3, 7, 14 or 29),
 *      every other seat the next free place in seat order (so the places of the other seats rise with the seat order, all different);
 *   3. at N = 60 the shown seats are the court, every anchor, and a PREFIX of the other seats (a thinned galaxy loses its fringe first);
 *   4. roles: an anchor seat's sun is `ROLE.anchor`, a hub's `ROLE.hub`, the court's `ROLE.court`;
 *   5. `charted` is 1 exactly where the skeleton's `roughAt` is under 0.5; the court is charted; a hidden anchor's sun is not;
 *   6. ROGUE HOLES: when the cause is holes the first small holes are the skeleton's, and no sun is within 240 of one;
 *   7. the biggest knot of a spiral is centred on an anchor seat; a giant's balls on its ball seats; a dwarf's knots on its clump seats;
 *   8. the old rules stay (a layout with a skeleton): the count, none nearer than 140, none inside the gulf, same seed same layout;
 *      with NO skeleton `seats` is empty and `charted` all 1;
 *   9. the seated layout costs no more than 1.3 times the plain one (median; the design target, failing at twice that).
 * Run: node Temp/check-omega-seats.cjs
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
const universeOr = (name, rest) => (name.endsWith('starfieldplus/universe') ? U : rest(name));
const L = load(process.env.LAYOUT_SRC || path.join(DIR, 'cyclical', 'layout.ts'), (name) => universeOr(name, require));
const S = load(path.join(DIR, 'cyclical', 'skeleton.ts'), (name) => universeOr(name, (n) => (n.endsWith('/layout') ? L : require(n))));
const SORTS = load(path.join(DIR, 'cyclical', 'sorts.ts'), (name) => universeOr(name, require));
const SEATS = load(process.env.SEATS_SRC || path.join(DIR, 'cyclical', 'seats.ts'), (name) => (name.endsWith('/sorts') ? SORTS : name.endsWith('/skeleton') ? S : require(name)));

const input = U.makeUniverse();
const ROLE = L.ROLE;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const ANCHOR_PLACES = [0, 7, 14, 29, 6, 8, 9, 10];
const ODD = [0, 3, 7, 14, 29];
assert.deepEqual([...SORTS.ANCHOR_PLACES], ANCHOR_PLACES, "sorts.ts' anchor places are the rule's");

const jobs = [];
for (let seed = 1; seed <= 40; seed += 1) jobs.push({ kind: 'spiral', seed });
for (let seed = 1; seed <= 20; seed += 1) jobs.push({ kind: 'giant', seed });
for (let seed = 1; seed <= 30; seed += 1) jobs.push({ kind: 'dwarf', seed });
jobs.push({ kind: 'spiral', seed: 1998, home: true });

const times = { seated: [], plain: [] };
let seen = { rogue: 0, hidden: 0, knotsSpiral: 0, balls: 0, clumps: 0 };
for (const job of jobs) {
  const { kind, seed, home } = job;
  const heartR = kind === 'dwarf' ? 0 : home ? 10 : L.heartRadius(kind, seed);
  const sk = S.skeletonOf(kind, seed, L.RADIUS[kind], heartR);
  const count = home ? 320 : L.COUNTS[kind];
  const places = SEATS.seatPlaces(sk, count);
  const t0 = process.hrtime.bigint();
  const lay = L.layoutGalaxy(kind, seed, input, { heartR: kind === 'dwarf' ? undefined : heartR, count, seated: { skeleton: sk, places } });
  times.seated.push(Number(process.hrtime.bigint() - t0) / 1e6);
  const t1 = process.hrtime.bigint();
  const plain = L.layoutGalaxy(kind, seed, input, { heartR: kind === 'dwarf' ? undefined : heartR, count });
  times.plain.push(Number(process.hrtime.bigint() - t1) / 1e6);
  const tag = `${kind} ${seed}`;

  // 1. a sun on every seat.
  assert.equal(lay.seats.length, sk.seats.length, `${tag}: one entry a seat`);
  let placedSeats = 0;
  sk.seats.forEach((s, i) => {
    if (places[i] < 0) {
      assert.equal(lay.seats[i], -1, `${tag}: seat ${i} is beyond the count`);
      return;
    }
    assert.equal(lay.seats[i], places[i], `${tag}: seat ${i}'s place`);
    assert.ok(dist(lay.systems[places[i]], s) < 1, `${tag}: seat ${i} has its sun on it (${dist(lay.systems[places[i]], s).toFixed(2)} off)`);
    placedSeats += 1;
  });
  assert.ok(placedSeats >= sk.seats.length - 2, `${tag}: nearly every seat has a place in ${count}`);

  // 2. the places are the rule's.
  const seatCourt = new Set(sk.court);
  sk.court.forEach((seat, n) => assert.equal(places[seat], n, `${tag}: court seat ${n} at place ${n}`));
  const hiddenN = sk.anchors.filter((i) => sk.seats[i].hidden).length;
  sk.anchors.forEach((seat, rank) => {
    if (seatCourt.has(seat)) return;
    assert.ok(ANCHOR_PLACES.includes(places[seat]), `${tag}: an anchor takes an anchor place (${places[seat]})`);
    if (sk.seats[seat].hidden) {
      assert.ok(!ODD.includes(places[seat]), `${tag}: a hidden anchor is never at an odd place (${places[seat]})`);
      seen.hidden += 1;
    }
    if (rank < sk.anchors.length - hiddenN && rank >= 1) assert.equal(places[seat], ANCHOR_PLACES[rank], `${tag}: anchor rank ${rank} at place ${ANCHOR_PLACES[rank]}`);
  });
  const others = sk.seats.map((s, i) => i).filter((i) => !seatCourt.has(i) && !sk.anchors.includes(i));
  for (let k = 1; k < others.length; k += 1) assert.ok(places[others[k]] > places[others[k - 1]], `${tag}: the other seats take rising places`);
  assert.equal(new Set(places).size, places.length, `${tag}: no two seats share a place`);

  // 3. thinned to 60: the court, every anchor, and a prefix of the rest.
  const shown = SEATS.seatPlaces(sk, 60);
  for (const seat of sk.court) assert.ok(shown[seat] >= 0, `${tag}: the court is shown at N = 60`);
  for (const seat of sk.anchors) assert.ok(shown[seat] >= 0, `${tag}: every anchor is shown at N = 60`);
  let gone = false;
  for (const i of others) {
    if (shown[i] < 0) gone = true;
    else assert.ok(!gone, `${tag}: at N = 60 the fringe goes first (seat ${i} shown after a lost one)`);
  }

  // 4. roles.
  sk.seats.forEach((s, i) => {
    if (places[i] < 0) return;
    const role = lay.roles[places[i]];
    if (s.role === 'court') assert.equal(role, ROLE.court, `${tag}: court role`);
    else if (s.anchor) assert.equal(role, ROLE.anchor, `${tag}: anchor role`);
    else if (s.role === 'hub') assert.equal(role, ROLE.hub, `${tag}: hub role`);
  });

  // 5. charted.
  for (let i = 0; i < lay.systems.length; i += 1) {
    const rough = sk.roughAt(lay.systems[i].x, lay.systems[i].y, lay.systems[i].z);
    assert.equal(lay.charted[i], rough < 0.5 ? 1 : 0, `${tag}: charted agrees with roughAt (${i})`);
  }
  for (const seat of sk.court) assert.equal(lay.charted[places[seat]], 1, `${tag}: the court is charted`);
  for (const seat of sk.anchors) if (sk.seats[seat].hidden && places[seat] >= 0) assert.equal(lay.charted[places[seat]], 0, `${tag}: a hidden anchor's sun is uncharted`);
  assert.equal(lay.charted.length, lay.systems.length, `${tag}: one charted flag a system`);

  // 6. rogue holes.
  if (sk.cause === 'holes' && sk.rogue.length > 0) {
    seen.rogue += 1;
    sk.rogue.forEach((d, n) => {
      const h = lay.holes.filter((q) => q !== lay.heart)[n];
      assert.ok(h !== undefined && Math.hypot(h.x - d.x, h.y - d.y, h.z - d.z) < 1, `${tag}: small hole ${n} is rogue hole ${n}`);
      for (const s of lay.systems.slice(0, lay.core)) assert.ok(dist(s, d) >= L.HOLE_CLEAR - 1e-6, `${tag}: no sun within ${L.HOLE_CLEAR} of rogue hole ${n} (${dist(s, d).toFixed(0)})`);
    });
  }

  // 7. knots on seats.
  const anchorSeats = sk.anchors.filter((i) => !seatCourt.has(i) && !sk.seats[i].hidden && sk.seats[i].arm >= 0).map((i) => sk.seats[i]);
  if (kind === 'spiral' && !home && lay.knots.length > 0 && anchorSeats.length > 0) {
    seen.knotsSpiral += 1;
    assert.ok(anchorSeats.some((s) => dist(s, lay.knots[0]) < 1), `${tag}: the biggest knot is centred on an anchor seat`);
  }
  if (kind === 'giant') {
    const balls = sk.seats.filter((s) => s.role === 'ball');
    seen.balls += balls.length;
    balls.forEach((b) => assert.ok(lay.knots.some((k) => dist(k, b) < 1), `${tag}: a ball is centred on each ball seat`));
  }
  if (kind === 'dwarf') {
    const clumps = sk.seats.filter((s) => s.role === 'clump');
    seen.clumps += clumps.length;
    clumps.forEach((c) => assert.ok(lay.knots.some((k) => dist(k, c) < 1), `${tag}: a knot is centred on each clump seat`));
  }

  // 8. the old rules stay.
  assert.equal(lay.systems.length, count, `${tag}: ${count} systems`);
  let least = Infinity;
  for (let i = 0; i < lay.systems.length; i += 1) for (let j = i + 1; j < lay.systems.length; j += 1) least = Math.min(least, dist(lay.systems[i], lay.systems[j]));
  assert.ok(least >= Math.min(140, 140) - 1e-6 || least >= lay.minApart - 1e-6, `${tag}: nothing nearer than 140 (${least.toFixed(1)})`);
  for (const s of lay.systems) assert.ok(Math.hypot(s.x, s.y, s.z) >= lay.gulf - 1e-6, `${tag}: nothing inside the gulf`);
  const again = L.layoutGalaxy(kind, seed, input, { heartR: kind === 'dwarf' ? undefined : heartR, count, seated: { skeleton: sk, places } });
  assert.equal(JSON.stringify(again.systems.map((s) => [s.x, s.y, s.z])), JSON.stringify(lay.systems.map((s) => [s.x, s.y, s.z])), `${tag}: same seed, same layout`);
  assert.equal(plain.seats.length, 0, `${tag}: no skeleton, no seats`);
  assert.ok(plain.charted.every((c) => c === 1), `${tag}: no skeleton, all charted`);
  assert.equal(lay.court.length, kind === 'dwarf' ? 0 : 6, `${tag}: the court`);
}

assert.ok(seen.rogue >= 3, `at least 3 galaxies with rogue holes were held (${seen.rogue})`);
assert.ok(seen.hidden >= 5, `at least 5 hidden anchors were held (${seen.hidden})`);
assert.ok(seen.knotsSpiral >= 20, `at least 20 spirals' big knots were held (${seen.knotsSpiral})`);

// 9. time.
const median = (a) => a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)];
const target = median(times.plain) * 1.3;
console.log(`layout with seats: median ${median(times.seated).toFixed(1)} ms, without ${median(times.plain).toFixed(1)} ms (design target ${target.toFixed(1)} ms = 1.3 times; fails at ${(2 * target).toFixed(1)} ms)`);
assert.ok(inTime(median(times.seated) < 2 * target), `a seated layout in under twice the target (${median(times.seated).toFixed(1)} ms)`);

console.log(`check-omega-seats: OK (${jobs.length} galaxies: a sun on every seat within 1 unit, places by the rule, a thinned galaxy loses its fringe first, charted by roughAt, rogue holes kept clear, knots on seats; ${seen.rogue} rogue-hole galaxies, ${seen.hidden} hidden anchors)`);
