/**
 * CYCLICAL OMEGA's PLACES (app/lib/backdrops/cyclical/places.ts and rails.ts's `foldsAt`; DESIGN OMEGA-STRUCTURE part 4). Held:
 *   1. HIGH's, MEDIUM's and LOW's dots of one patch report one place and one kind (every dot of three cycles at every DETAIL), and
 *      the patches are HIGH's 190 x 95 = 18,050;
 *   2. over 20 cycles the shares of VOID / THREAD / KNOT are within 5 points of 48 / 40 / 12;
 *   3. every cosmos hole has one seat in its own patch, a GIANT, never home's, never another's (also when two holes are born in
 *      one patch or one in home: they go to the nearest free patch);
 *   4. a dot's place agrees with where its own rails take it: nine in ten of a KNOT patch's dots have a finite `d2`, of a THREAD
 *      patch's a finite `d1`;
 *   5. kinds follow the places (void dwarf, thread spiral, knot giant), HOME is a spiral, hearts: none for dwarfs, spirals 0.4 to
 *      17 million suns, giants 30 million to a billion, home 4.0 million at radius 10, a seat 36 to 60 (rising with its hole's
 *      mass) with that hole's own figure, the words of a mass;
 *   6. pure: asking again gives the same places, nothing of the cycle is changed, a cycle's places cost under 100 ms.
 * PLACES_OUT: only for the plants (Temp/OMEGA-PLACES/plant.cjs), never set by `npm run checks`.
 *
 * Compiled fresh on every run:
 *   npx tsc app/lib/backdrops/cyclical/places.ts --outDir Temp/cyclical-places-out --rootDir app/lib --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --strict
 */
process.env.NEXT_PUBLIC_OMEGA_HOME = 'on'; // HOME is switched off on the site (home-switch.ts): held here as it is with the switch on
const assert = require('node:assert/strict');
const { inTime } = require('./speed.cjs');
const path = require('node:path');

const OUT = path.join(process.env.PLACES_OUT || path.join(__dirname, 'cyclical-places-out'), 'backdrops', 'cyclical');
const R = require(path.join(OUT, 'rails.js'));
const P = require(path.join(OUT, 'places.js'));

let passed = 0;
function ok(cond, message) {
  assert.ok(cond, message);
  passed += 1;
  console.log(`ok - ${message}`);
}

/* ------------------------------------------------------------------ 1. one patch, one place and kind at every DETAIL */
{
  ok(P.PATCHES_HIGH[0] * P.PATCHES_HIGH[1] === 18050, 'HIGH names 18,050 patches');
  let compared = 0;
  for (const n of [210, 211, 212]) {
    const cycles = { high: R.makeCycle(0, n, { detail: 'high' }), medium: R.makeCycle(0, n, { detail: 'medium' }), low: R.makeCycle(0, n, { detail: 'low' }) };
    const high = P.placesOf(cycles.high);
    const seen = new Map();
    for (const detail of ['high', 'medium', 'low']) {
      const places = P.placesOf(cycles[detail]);
      const m = cycles[detail].matter;
      for (let i = 0; i < m.n; i += 1) {
        const got = P.placeAt(places, m.qx[i], m.qy[i]);
        assert.equal(got.place, P.PLACE_IDS[high.place[got.index]], `cycle ${n} ${detail} dot ${i}: its patch's place is HIGH's`);
        assert.equal(got.kind, P.KIND_IDS[high.kind[got.index]], `cycle ${n} ${detail} dot ${i}: its patch's kind is HIGH's`);
        const mark = `${got.place}/${got.kind}/${got.seat}/${got.home}`;
        if (seen.has(got.index)) assert.equal(seen.get(got.index), mark, `cycle ${n}: two dots of patch ${got.index} agree`);
        seen.set(got.index, mark);
        compared += 1;
      }
    }
  }
  ok(compared > 90_000, `every dot of three cycles at HIGH, MEDIUM and LOW names its patch's one place and kind (${compared} dots)`);
}

/* ------------------------------------------------------------------ 2. shares, 3. seats, 4. rails, over 20 cycles */
{
  const total = [0, 0, 0];
  let dots = 0;
  let knotDots = 0;
  let knotFinite = 0;
  let threadDots = 0;
  let threadFinite = 0;
  let seats = 0;
  for (let n = 300; n < 320; n += 1) {
    const cycle = R.makeCycle(0, n, { detail: 'low' });
    const places = P.placesOf(cycle);
    for (let i = 0; i < places.place.length; i += 1) total[places.place[i]] += 1;
    // 3. seats
    const taken = new Set();
    for (let h = 0; h < cycle.holes.length; h += 1) {
      const patch = places.seatPatch[h];
      assert.ok(patch >= 0, `cycle ${n} hole ${h} has a seat`);
      assert.ok(!taken.has(patch), `cycle ${n}: patch ${patch} is the seat of one hole only`);
      taken.add(patch);
      assert.equal(places.seat[patch], h, `cycle ${n}: the seat of hole ${h} says so`);
      assert.equal(P.KIND_IDS[places.kind[patch]], 'giant', `cycle ${n}: the seat of hole ${h} is a GIANT`);
      assert.equal(places.home[patch], 0, `cycle ${n}: hole ${h}'s seat is not home`);
      seats += 1;
    }
    let seatsCounted = 0;
    for (let i = 0; i < places.seat.length; i += 1) if (places.seat[i] >= 0) seatsCounted += 1;
    assert.equal(seatsCounted, cycle.holes.length, `cycle ${n}: as many seats as holes`);
    // a hole's seat is the patch it sits in unless that was taken
    let own = 0;
    for (let h = 0; h < cycle.holes.length; h += 1) if (places.seatPatch[h] === P.patchIndexOf(cycle.holes[h].qx, cycle.holes[h].qy)) own += 1;
    assert.ok(own >= cycle.holes.length - 1, `cycle ${n}: seats are the holes' own patches (${own} of ${cycle.holes.length})`);
    // 4. the dots' own rails (read from the ripples where each starts, as `makeSpecies` does: on the map that gathers gently its `d1` and `d2` say where its way ends)
    const m = cycle.matter;
    for (let i = 0; i < m.n; i += 1) {
      const got = P.placeAt(places, m.qx[i], m.qy[i]);
      dots += 1;
      if (got.place === 'knot') {
        knotDots += 1;
        if (Number.isFinite(R.foldsAt(cycle, m.qx[i], m.qy[i]).d2)) knotFinite += 1;
      } else if (got.place === 'thread') {
        threadDots += 1;
        if (Number.isFinite(R.foldsAt(cycle, m.qx[i], m.qy[i]).d1)) threadFinite += 1;
      }
    }
  }
  const all = total[0] + total[1] + total[2];
  const pc = total.map((x) => (100 * x) / all);
  console.log(`shares void / thread / knot: ${pc.map((x) => x.toFixed(1)).join(' / ')} %`);
  ok(Math.abs(pc[0] - 48) < 5 && Math.abs(pc[1] - 40) < 5 && Math.abs(pc[2] - 12) < 5, `shares within 5 points of 48 / 40 / 12 over 20 cycles (${pc.map((x) => x.toFixed(1)).join(' / ')})`);
  ok(seats > 300, `every cosmos hole has one seat of its own, a GIANT, never home's (${seats} holes in 20 cycles)`);
  ok(knotDots > 1000 && knotFinite / knotDots >= 0.9, `a KNOT patch's dots fold twice on their own rails (${((100 * knotFinite) / knotDots).toFixed(1)}% have a finite d2)`);
  ok(threadDots > 1000 && threadFinite / threadDots >= 0.9, `a THREAD patch's dots fold once on their own rails (${((100 * threadFinite) / threadDots).toFixed(1)}% have a finite d1)`);
  console.log(`(${dots} dots read)`);
}

/* ------------------------------------------------------------------ 3b. crowded seats: two holes in one patch, one in home */
{
  const cycle = R.makeCycle(0, 330, { detail: 'low' });
  const real = P.placesOf(cycle);
  let homeAt = -1;
  for (let i = 0; i < real.home.length; i += 1) if (real.home[i]) homeAt = i;
  ok(homeAt >= 0, 'home is some patches (the ones whose middle lies in LOW\'s middle patch)');
  const mid = P.patchMiddle(homeAt % P.PATCHES_HIGH[0], Math.floor(homeAt / P.PATCHES_HIGH[0]));
  const free = P.patchMiddle(3, 3);
  const crowded = {
    ...cycle,
    ripples: new Float64Array(cycle.ripples),
    holes: [
      { ...cycle.holes[0], qx: free.x, qy: free.y },
      { ...cycle.holes[0], qx: free.x + 1e-5, qy: free.y },
      { ...cycle.holes[0], qx: mid.x, qy: mid.y },
    ],
    takes: [cycle.takes[0], cycle.takes[0], cycle.takes[0]],
  };
  const places = P.placesOf(crowded);
  const seats = Array.from(places.seatPatch);
  ok(new Set(seats).size === 3, 'two holes born in one patch, and one in home, get three different seats');
  ok(seats.every((i) => places.home[i] === 0), 'none of them is home');
  ok(seats.every((i) => places.kind[i] === 2), 'all are GIANTS');
  ok(seats[0] === 3 * 190 + 3, 'the first keeps the patch it was born in');
}

/* ------------------------------------------------------------------ 5. kinds and hearts */
{
  const cycle = R.makeCycle(0, 340, { detail: 'low' });
  const places = P.placesOf(cycle);
  ok(P.KIND_OF_PLACE.void === 'dwarf' && P.KIND_OF_PLACE.thread === 'spiral' && P.KIND_OF_PLACE.knot === 'giant', 'void dwarf, thread spiral, knot giant');
  ok(P.KINDS.dwarf.systems === 96 && P.KINDS.spiral.systems === 224 && P.KINDS.giant.systems === 320, 'a galaxy holds 96, 224 or 320 systems by kind');
  for (let i = 0; i < places.place.length; i += 1) {
    if (places.home[i]) assert.equal(places.kind[i], 1, `home patch ${i} is a spiral`);
    else if (places.seat[i] < 0) assert.equal(P.KIND_IDS[places.kind[i]], P.KIND_OF_PLACE[P.PLACE_IDS[places.place[i]]], `patch ${i}: its kind follows its place`);
  }
  ok(true, 'home is a spiral; every other kind follows its place');
  ok(P.heartOf('dwarf', 5) === null, 'a dwarf has no heart');
  let sLo = Infinity;
  let sHi = 0;
  let gLo = Infinity;
  let gHi = 0;
  for (let seed = 1; seed < 4000; seed += 1) {
    const s = P.heartOf('spiral', seed * 7919);
    const g = P.heartOf('giant', seed * 7919);
    assert.ok(s.r >= 6 && s.r <= 14 && g.r >= 16 && g.r <= 36, 'radius in range');
    sLo = Math.min(sLo, s.suns);
    sHi = Math.max(sHi, s.suns);
    gLo = Math.min(gLo, g.suns);
    gHi = Math.max(gHi, g.suns);
    assert.deepEqual(P.heartOf('giant', seed * 7919), g, 'the same seed gives the same heart');
  }
  ok(sLo > 0.38e6 && sLo < 0.8e6 && sHi > 12e6 && sHi < 17.5e6, `a spiral's heart runs 0.4 to 17 million suns (${(sLo / 1e6).toFixed(2)} to ${(sHi / 1e6).toFixed(1)})`);
  ok(gLo > 29e6 && gLo < 60e6 && gHi > 600e6 && gHi < 1.01e9, `a giant's heart runs 30 million to a billion suns (${(gLo / 1e6).toFixed(0)} million to ${(gHi / 1e9).toFixed(2)} billion)`);
  ok(P.HOME_HEART.r === 10 && Math.abs(P.sunsOfRadius(10) - 4_000_000) < 1 && P.HOME_HEART.suns === 4_000_000, "home's heart: radius 10, 4.0 million suns");
  ok(Math.abs(P.sunsOfRadius(20) / P.sunsOfRadius(10) - Math.pow(2, 4.3)) < 1e-6, 'suns follow (r / 10) to the 4.3');
  const small = P.seatHeart(0.2);
  const mid = P.seatHeart(10);
  const big = P.seatHeart(400);
  ok(small.r >= 36 && big.r <= 60 && small.r < mid.r && mid.r < big.r, `a seat's radius rises with its hole's mass (${small.r.toFixed(1)}, ${mid.r.toFixed(1)}, ${big.r.toFixed(1)})`);
  ok(mid.suns === 10 * P.SUNS_PER_MASS && P.SUNS_PER_MASS === 1e9, "a seat reads its cosmos hole's own figure, in billions");
  ok(P.heartWords(4e6) === '4.0 MILLION SUNS' && P.heartWords(1.25e9) === '1.3 BILLION SUNS' && P.heartWords(440_000) === '440,000 SUNS', 'the words of a mass');
  ok(Number.isFinite(P.seatMass(cycle, 0)) && P.seatMass(cycle, 0) > cycle.holes[0].mass0, "a seat's mass is its hole's at the end of the cycle");
}

/* ------------------------------------------------------------------ 6. pure, cheap */
{
  const a = R.makeCycle(0, 350, { detail: 'low' });
  const b = R.makeCycle(0, 350, { detail: 'low' });
  const before = Buffer.from(a.ripples.buffer.slice(0)).toString('base64');
  const t0 = process.hrtime.bigint();
  const pa = P.placesOf(a);
  const ms = Number(process.hrtime.bigint() - t0) / 1e6;
  const pb = P.placesOf(b);
  ok(Buffer.compare(Buffer.from(pa.place), Buffer.from(pb.place)) === 0 && Buffer.compare(Buffer.from(pa.kind), Buffer.from(pb.kind)) === 0, 'the same cycle made twice gives the same places');
  ok(Buffer.from(a.ripples.buffer).toString('base64') === before, 'the cycle is not changed');
  ok(P.placesOf(a) === pa, 'asked again, the same places (kept with the cycle)');
  ok(inTime(ms < 100), `a cycle's places cost ${ms.toFixed(0)} ms (under 100)`);
  const c = R.foldsAt(a, 0.31, 0.2);
  ok(c.d1 === R.foldsAt(a, 0.31, 0.2).d1 && c.d2 >= c.d1 || !Number.isFinite(c.d2), 'foldsAt: d1 comes first');
}

console.log(`\n${passed} checks passed`);
