/**
 * SCALE-STRETCH G0 (card 3): starfieldplus/stretch.ts, the pure law of three rulers, held with no browser and no sim.
 *   1. With every ratio 1, `seen` is the identity EXACTLY (=== on every coordinate) over every planet and moon of several seeded
 *      universes (makeUniverse from universe.ts, bodies placed by placeOnOrbit at many times), every sun's own point, and the
 *      sun's size and any length unchanged;
 *   2. the ramps are smooth: continuous (no jump between neighbouring samples), monotone, flat ends (1 at and inside the
 *      surface / ring edge; the ratio from the far end on), the right value at the middle, for several ratios;
 *   3. at a ratio > 1 touching bodies still touch (a body at the sun's surface is drawn at the sun's drawn surface; a moon at the
 *      ring edge at the ring's drawn edge), the sun's place is never moved, the three ratios each do their own work (S, M and
 *      the divisor are not swapped), an orbit offset drawn from far out is its offset x SUN / (STARS x SUN);
 *   4. no allocation per call once warm (no growth of the young generation over 4,000,000 calls, no typed array built), inputs untouched (frozen),
 *      no NaN at r = 0 or at huge r; no clock, no random in the file.
 * STRETCH_SRC names another source to test (Temp/starfield/mutate-stretch-law.cjs's plants). Run: node Temp/check-omega-stretch-law.cjs
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const REAL_DIR = path.join(__dirname, '..', 'app', 'lib', 'backdrops', 'starfieldplus');
const STRETCH = process.env.STRETCH_SRC || path.join(REAL_DIR, 'stretch.ts');

const cache = new Map();
function load(file, dir) {
  if (cache.has(file)) return cache.get(file).exports;
  const js = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const mod = { exports: {} };
  cache.set(file, mod);
  const req = (id) => {
    if (!id.startsWith('.')) return require(id);
    const target = path.resolve(dir, id) + '.ts';
    return load(target, path.dirname(target));
  };
  new Function('module', 'exports', 'require', js)(mod, mod.exports, req);
  return mod.exports;
}
const bare = (file) => fs.readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
{
  const src = bare(STRETCH);
  assert.ok(!/Math\.random|performance\.now|Date\.now|new Date\(/.test(src), 'stretch.ts reads no clock and draws no random');
  assert.ok(!/(from|import)\s+'\.\/(sim|galaxy|closeup|road|dive)'/.test(src), 'stretch.ts imports none of sim, galaxy, closeup, road, dive');
}

const ST = load(STRETCH, REAL_DIR);
const U = load(path.join(REAL_DIR, 'universe.ts'), REAL_DIR);
const { RATIOS, sunRamp, moonRamp, seen, sizeSeen } = ST;
let passed = 0;
const claim = (name, fn) => {
  fn();
  passed += 1;
  console.log(`  ok  ${name}`);
};

const deepFreeze = (o) => {
  if (o && typeof o === 'object' && !Object.isFrozen(o)) {
    Object.freeze(o);
    for (const v of Object.values(o)) deepFreeze(v);
  }
  return o;
};
const ONE = Object.freeze({ STARS: 1, SUN: 1, MOONS: 1 });

// The ring's edge and the first moon's distance, as the owning lane will take them: a ring (when `ring`) to 2.2 radii, the first
// moon's orbit (a x (1 - e)) or 3 radii when there are no moons. The law only needs the two numbers; these are made-up but legal.
const hangOf = (planet) => {
  const ringEdge = planet.radius * (planet.ring ? 2.2 : 1);
  let first = Infinity;
  for (const m of planet.moons) first = Math.min(first, m.a * (1 - m.e));
  if (!(first > ringEdge)) first = ringEdge * 1.5;
  return { ringEdge, firstMoon: Number.isFinite(first) ? first : planet.radius * 3 };
};

// ---------------------------------------------------------------------------------------------------------------------
// 1. Identity at 1.
// ---------------------------------------------------------------------------------------------------------------------
const seeds = [1998, 7, 424242, 13];
const universes = seeds.map((s) => U.makeUniverse(s).slice(0, 80));
const times = [0, 0.37, 12.5, 311.9, 5000, 123456.789];

// (SCALE-STRETCH 17.1: a system drawn STARS 211 times smaller, 24 rolls more; SUN and MOONS its orbits' and moons' own widths, on since 2026-12-19 at SUN_WIDTH.)
// (Moved, section 24: the width on is the true one, 52 and 18, and what grows as you zoom is each system's gear, which the ramps read: below.)
claim('RATIOS as shipped: STARS at its true 211 (G1 on, 2026-12-18), SUN and MOONS at their true width on (52 and 18, section 24, 2026-12-19)', () => {
  assert.deepEqual({ ...RATIOS }, { STARS: ST.STARS_TRUE, SUN: ST.SUN_WIDTH, MOONS: ST.MOONS_WIDTH });
  assert.deepEqual([ST.SUN_WIDTH, ST.MOONS_WIDTH], [ST.SUN_TRUE, ST.MOONS_TRUE]);
  assert.deepEqual([ST.SUN_TRUE, ST.MOONS_TRUE, ST.SUN_ROLLS, ST.MOONS_ROLLS, ST.GIANT_MOONS_ROLLS], [52, 18, 18, 9, 6]);
  assert.equal(ST.STARS_TRUE, 211);
});
// (The law below is G0's, at ratio 1: the gear off for the rest of this check.)
ST.gearStars(false);
ST.trueSun(false);
ST.trueMoons(false);

claim('at ratio 1, seen is the identity === on every planet and moon of four seeded universes', () => {
  const out = { x: 0, y: 0, z: 0 };
  const off = { x: 0, y: 0, z: 0 };
  const mo = { x: 0, y: 0, z: 0 };
  const zero = deepFreeze({ x: 0, y: 0, z: 0 });
  let bodies = 0;
  for (const systems of universes) {
    for (const sys of systems) {
      const sun = deepFreeze({ x: sys.x, y: sys.y, z: sys.z, radius: sys.radius });
      for (const time of times) {
        for (const planet of sys.planets) {
          const hang = deepFreeze(hangOf(planet));
          U.placeOnOrbit(planet, time, off);
          const o = deepFreeze({ ...off });
          // The planet: today's place is sun + orbit.
          seen(sun, o, zero, hang, out, ONE);
          assert.ok(out.x === sys.x + o.x && out.y === sys.y + o.y && out.z === sys.z + o.z, `planet of ${sys.name} moved at 1`);
          seen(sun, o, zero, hang, out); // default ratios (all 1 in G0)
          assert.ok(out.x === sys.x + o.x && out.y === sys.y + o.y && out.z === sys.z + o.z, 'default ratios are the identity');
          bodies += 1;
          for (const moon of planet.moons) {
            U.placeOnOrbit(moon, time * 1.7 + 3, mo);
            const m = deepFreeze({ ...mo });
            seen(sun, o, m, hang, out, ONE);
            // Today's moon: (sun + orbit) + moon offset, summed in this order.
            assert.ok(out.x === sys.x + o.x + m.x && out.y === sys.y + o.y + m.y && out.z === sys.z + o.z + m.z, `moon of ${sys.name} moved at 1`);
            bodies += 1;
          }
        }
      }
      // The sun's own point (no orbit, no moon).
      seen(sun, zero, zero, deepFreeze({ ringEdge: 1, firstMoon: 2 }), out, ONE);
      assert.ok(out.x === sys.x && out.y === sys.y && out.z === sys.z, 'sun point moved at 1');
      assert.equal(sizeSeen(sys.radius, ONE), sys.radius, 'a length is unchanged at 1');
    }
  }
  assert.ok(bodies > 5000, `enough bodies (${bodies})`);
});

claim('the ramps are 1 everywhere at ratio 1', () => {
  for (let r = 0; r < 40; r += 0.013) {
    assert.ok(sunRamp(r, 1.3, 1) === 1 && moonRamp(r, 2, 9, 1) === 1, `ramp not 1 at r ${r}`);
  }
});

// ---------------------------------------------------------------------------------------------------------------------
// 2. The ramps are smooth.
// ---------------------------------------------------------------------------------------------------------------------
// (Moved, section 24: the ramps are handed each system's gear as their ratio, so they are held at the gears along the way too: the orbits' over 18 rolls, a
// world's moons' over 9, a giant's over 6.)
const GEARS = [[52, ST.SUN_ROLLS], [18, ST.MOONS_ROLLS], [6, ST.GIANT_MOONS_ROLLS]];
const RATIO_SET = [1.5, 2, 18, 52, 211, ...GEARS.flatMap(([full, rolls]) => [0.4, 1, 2.5, rolls / 2, rolls - 1.2, rolls - 0.3].map((n) => ST.gearOf(n, full, rolls)))];

// ---------------------------------------------------------------------------------------------------------------------
// 2b. The gear (section 24): the width grows as you zoom.
// ---------------------------------------------------------------------------------------------------------------------
claim('the gear: the true width at the framing and nearer, 1 from its rolls out, falling all the way with no step and no corner, the same share a roll in the middle, the same answer every time', () => {
  for (const [full, rolls] of GEARS) {
    for (const n of [-40, -1, -1e-9, 0]) assert.equal(ST.gearOf(n, full, rolls), full, `the full width at ${n} rolls (${full} over ${rolls})`);
    for (const n of [rolls, rolls + 1e-9, rolls + 3, 1e6]) assert.equal(ST.gearOf(n, full, rolls), 1, `1 at ${n} rolls (${full} over ${rolls})`);
    assert.ok(Number.isNaN(ST.gearOf(NaN, full, rolls)) === false, 'no NaN from NaN');
    const N = 20000;
    const step = (rolls + 2) / N;
    let [prev, prevRate] = [ST.gearOf(-1, full, rolls), 0];
    let [worstJump, worstBend] = [0, 0];
    for (let i = 1; i <= N; i += 1) {
      const n = -1 + i * step;
      const g = ST.gearOf(n, full, rolls);
      assert.ok(g <= prev && g >= 1 && g <= full, `the gear rises or leaves 1..${full} at ${n} rolls`);
      const rate = Math.log(prev / g) / step; // (how fast it winds back, in shares a roll)
      worstJump = Math.max(worstJump, prev - g);
      worstBend = Math.max(worstBend, Math.abs(rate - prevRate));
      [prev, prevRate] = [g, rate];
    }
    // (No step: a hop of a ten-thousandth of a roll moves it by at most its steepest speed; no corner: the speed itself changes smoothly, even at the ends.)
    const top = Math.log(full) / (rolls - Math.min(ST.GEAR_EASE, rolls / 2));
    assert.ok(worstJump <= full * (Math.exp(top * step) - 1) * 1.01, `the gear jumps ${worstJump} (${full} over ${rolls})`);
    assert.ok(worstBend <= (top / Math.min(ST.GEAR_EASE, rolls / 2)) * step * 1.5 + 1e-9, `the gear's speed has a corner: ${worstBend} (${full} over ${rolls})`);
    // (The middle: the same share every roll.)
    const e = Math.min(ST.GEAR_EASE, rolls / 2);
    const shares = [];
    for (let n = e; n + 1 <= rolls - e; n += 0.5) shares.push(ST.gearOf(n, full, rolls) / ST.gearOf(n + 1, full, rolls));
    assert.ok(shares.length >= 2 && shares.every((s) => Math.abs(s - shares[0]) < 1e-9 && s > 1), `not the same share a roll in the middle: ${shares.map((s) => s.toFixed(4)).join(', ')}`);
    // (Pure: rolling out and back winds it back exactly.)
    const ways = [3.3, 0.2, rolls - 0.1, 3.3];
    const seenNow = ways.map((n) => ST.gearOf(n, full, rolls));
    assert.equal(seenNow[0], seenNow[3], 'the same roll, the same gear');
  }
  assert.equal(ST.gearOf(5, 1, 18), 1, 'no width, no gear');
  assert.equal(ST.gearOf(5, 0.5, 18), 1);
});
claim('S: flat 1 at and inside the surface, the ratio from 2 radii out, monotone, continuous (dense samples)', () => {
  for (const R of [0.25, 1, 3.7]) {
    for (const K of RATIO_SET) {
      assert.equal(sunRamp(0, R, K), 1);
      assert.equal(sunRamp(R * 0.5, R, K), 1);
      assert.equal(sunRamp(R, R, K), 1, 'exactly 1 at the surface');
      assert.equal(sunRamp(R * 2, R, K), K, 'exactly the ratio at 2 radii');
      assert.equal(sunRamp(R * 2.0001, R, K), K);
      assert.equal(sunRamp(R * 1e6, R, K), K);
      assert.ok(Math.abs(sunRamp(R * 1.5, R, K) - (1 + K) / 2) < 1e-9, 'the middle is the middle');
      const N = 4000;
      let prev = 1;
      for (let i = 0; i <= N; i += 1) {
        const r = R * (0.9 + (1.2 * i) / N); // 0.9 R to 2.1 R
        const v = sunRamp(r, R, K);
        assert.ok(v >= prev, `S falls at r ${r} (ratio ${K})`);
        assert.ok(v >= 1 && v <= K, 'S stays between 1 and the ratio');
        // No step: a hop of 0.0003 R may rise by at most the steepest slope of a smoothstep (1.5 (K-1)/R) x hop, with room.
        assert.ok(v - prev <= (1.5 * (K - 1) * (1.2 / N)) * 1.05 + 1e-12, `S jumps at r ${r} (ratio ${K})`);
        prev = v;
      }
      // Flat ends: the slope at the foot and at the top is nothing.
      const h = R * 1e-4;
      assert.ok(sunRamp(R + h, R, K) - 1 < (K - 1) * 3e-8 * 1.1, 'flat at the surface end');
      assert.ok(K - sunRamp(R * 2 - h, R, K) < (K - 1) * 3e-8 * 1.1, 'flat at the far end');
    }
  }
});

claim('M: flat 1 out to the ring edge, the ratio from the first moon out, monotone, continuous (dense samples)', () => {
  for (const [E, F] of [[1, 3], [2.2, 2.9], [0.7, 40]]) {
    for (const K of RATIO_SET) {
      assert.equal(moonRamp(0, E, F, K), 1);
      assert.equal(moonRamp(E * 0.99, E, F, K), 1);
      assert.equal(moonRamp(E, E, F, K), 1, 'exactly 1 at the ring edge');
      assert.equal(moonRamp(F, E, F, K), K, 'exactly the ratio at the first moon');
      assert.equal(moonRamp(F * 50, E, F, K), K);
      assert.ok(Math.abs(moonRamp((E + F) / 2, E, F, K) - (1 + K) / 2) < 1e-9);
      const N = 4000;
      const lo = E * 0.9;
      const span = (F - E) * 1.2 + E * 0.1;
      let prev = 1;
      for (let i = 0; i <= N; i += 1) {
        const v = moonRamp(lo + (span * i) / N, E, F, K);
        assert.ok(v >= prev && v >= 1 && v <= K, `M not monotone or out of range at ${lo + (span * i) / N}`);
        assert.ok(v - prev <= ((1.5 * (K - 1) * span) / N / (F - E)) * 1.05 + 1e-12, `M jumps (${E}, ${F}, ratio ${K})`);
        prev = v;
      }
    }
  }
});

// ---------------------------------------------------------------------------------------------------------------------
// 3. At a ratio > 1.
// ---------------------------------------------------------------------------------------------------------------------
claim('at ratio 2 and at true ratios, a body at the sun surface is drawn at the sun\'s drawn surface (touching still touches)', () => {
  const out = { x: 0, y: 0, z: 0 };
  const zero = deepFreeze({ x: 0, y: 0, z: 0 });
  const hang = deepFreeze({ ringEdge: 1, firstMoon: 3 });
  for (const k of [{ STARS: 1, SUN: 2, MOONS: 1 }, { STARS: 2, SUN: 2, MOONS: 2 }, { STARS: 211, SUN: 52, MOONS: 18 }]) {
    for (const R of [0.4, 1, 2.5]) {
      const sun = deepFreeze({ x: 100, y: -50, z: 7, radius: R });
      const dir = [[1, 0, 0], [0, -1, 0], [0.6, 0, 0.8], [1 / Math.sqrt(3), 1 / Math.sqrt(3), 1 / Math.sqrt(3)]];
      for (const d of dir) {
        const body = deepFreeze({ x: d[0] * R, y: d[1] * R, z: d[2] * R });
        seen(sun, body, zero, hang, out, k);
        const gap = Math.hypot(out.x - sun.x, out.y - sun.y, out.z - sun.z);
        const drawnSurface = sizeSeen(R, k);
        assert.ok(Math.abs(gap - drawnSurface) <= drawnSurface * 1e-12 + 1e-12, `body on the sun drawn ${gap} from it, surface at ${drawnSurface} (ratios ${JSON.stringify(k)})`);
      }
    }
  }
});

claim('a moon at the ring edge is drawn at the ring\'s drawn edge, on its drawn planet, at every ratio', () => {
  const out = { x: 0, y: 0, z: 0 };
  const planetOut = { x: 0, y: 0, z: 0 };
  const zero = deepFreeze({ x: 0, y: 0, z: 0 });
  for (const k of [{ STARS: 1, SUN: 1, MOONS: 2 }, { STARS: 3, SUN: 5, MOONS: 18 }, { STARS: 211, SUN: 52, MOONS: 6 }]) {
    const sun = deepFreeze({ x: -10, y: 20, z: 30, radius: 1 });
    const orbit = deepFreeze({ x: 40, y: 3, z: -9 });
    const hang = deepFreeze({ ringEdge: 0.5, firstMoon: 2 });
    seen(sun, orbit, zero, hang, planetOut, k);
    for (const d of [[1, 0, 0], [0, 0, -1], [0.6, 0.8, 0]]) {
      const moon = deepFreeze({ x: d[0] * 0.5, y: d[1] * 0.5, z: d[2] * 0.5 });
      seen(sun, orbit, moon, hang, out, k);
      const gap = Math.hypot(out.x - planetOut.x, out.y - planetOut.y, out.z - planetOut.z);
      const edge = sizeSeen(0.5, k);
      assert.ok(Math.abs(gap - edge) <= edge * 1e-12 + 1e-12, `moon at the ring edge drawn ${gap} from its world, edge at ${edge}`);
    }
  }
});

claim('the three ratios each do their own work: far out a planet is at orbit / STARS, a far moon at offset x MOONS / (STARS x SUN)', () => {
  const out = { x: 0, y: 0, z: 0 };
  const zero = deepFreeze({ x: 0, y: 0, z: 0 });
  const k = { STARS: 4, SUN: 10, MOONS: 3 };
  const sun = deepFreeze({ x: 1000, y: 2000, z: 3000, radius: 1 });
  const hang = deepFreeze({ ringEdge: 0.5, firstMoon: 2 });
  seen(sun, deepFreeze({ x: 30, y: 0, z: 0 }), zero, hang, out, k);
  assert.ok(Math.abs(out.x - (1000 + 30 / 4)) < 1e-12 && out.y === 2000 && out.z === 3000, `planet at ${out.x}`);
  seen(sun, deepFreeze({ x: 30, y: 0, z: 0 }), deepFreeze({ x: 0, y: 5, z: 0 }), hang, out, k);
  assert.ok(Math.abs(out.y - (2000 + (5 * 3) / 40)) < 1e-12, `moon at ${out.y}`);
  // The sun's own place never moves, whatever the ratios.
  seen(sun, zero, zero, hang, out, k);
  assert.ok(out.x === 1000 && out.y === 2000 && out.z === 3000);
  // Only SUN divides the near body more than STARS alone: STARS 1, SUN 10, a far planet lands at its own distance.
  seen(sun, deepFreeze({ x: 30, y: 0, z: 0 }), zero, hang, out, { STARS: 1, SUN: 10, MOONS: 1 });
  assert.ok(Math.abs(out.x - 1030) < 1e-12, 'SUN alone leaves a far planet where it was');
  // M alone (MOONS 5, others 1) widens only the moon offset.
  seen(sun, deepFreeze({ x: 30, y: 0, z: 0 }), deepFreeze({ x: 0, y: 5, z: 0 }), hang, out, { STARS: 1, SUN: 1, MOONS: 5 });
  assert.ok(Math.abs(out.y - (2000 + 25)) < 1e-12 && Math.abs(out.x - 1030) < 1e-12);
});

// ---------------------------------------------------------------------------------------------------------------------
// 4. No allocation, no writing to inputs, no NaN.
// ---------------------------------------------------------------------------------------------------------------------
claim('inputs are untouched (frozen, seen would throw on a write) at ratio 1 and above; the result is `out`', () => {
  const out = { x: 0, y: 0, z: 0 };
  const sun = deepFreeze({ x: 1, y: 2, z: 3, radius: 0.5 });
  const o = deepFreeze({ x: 4, y: 5, z: 6 });
  const m = deepFreeze({ x: 0.1, y: 0.2, z: 0.3 });
  const hang = deepFreeze({ ringEdge: 0.2, firstMoon: 1 });
  const k = deepFreeze({ STARS: 2, SUN: 3, MOONS: 4 });
  assert.equal(seen(sun, o, m, hang, out, k), out);
  assert.equal(seen(sun, o, m, hang, out, ONE), out);
  assert.deepEqual({ ...RATIOS }, { STARS: 1, SUN: 1, MOONS: 1 }, 'seen does not write the shared ratios');
});

claim('no NaN at r = 0, at huge r, with and without a moon, at any ratio', () => {
  const out = { x: 0, y: 0, z: 0 };
  const zero = deepFreeze({ x: 0, y: 0, z: 0 });
  const huge = deepFreeze({ x: 1e200, y: -1e200, z: 1e155 });
  const tiny = deepFreeze({ x: 1e-300, y: 0, z: -1e-300 });
  const sun = deepFreeze({ x: 5, y: 6, z: 7, radius: 1 });
  const hang = deepFreeze({ ringEdge: 0.5, firstMoon: 2 });
  for (const k of [ONE, { STARS: 211, SUN: 52, MOONS: 18 }]) {
    for (const a of [zero, huge, tiny]) {
      for (const b of [zero, huge, tiny]) {
        seen(sun, a, b, hang, out, k);
        assert.ok(Number.isFinite(out.x) && Number.isFinite(out.y) && Number.isFinite(out.z), `non-finite at ${JSON.stringify([a, b])}`);
      }
    }
  }
  for (const R of [0, 1]) {
    assert.ok(Number.isFinite(sunRamp(0, R, 52)) && Number.isFinite(sunRamp(1e300, R, 52)) && Number.isFinite(sunRamp(Infinity, R, 52)), 'S finite at the ends');
  }
  assert.ok(Number.isFinite(moonRamp(0, 0, 0, 18)) && Number.isFinite(moonRamp(1e300, 1, 1, 18)) && Number.isFinite(moonRamp(Infinity, 1, 2, 18)));
});

claim('no allocation per call once warm: no typed array built, no growth of the young generation over 4,000,000 calls', () => {
  const TYPED = ['Float64Array', 'Float32Array', 'Int32Array', 'Uint8Array', 'Uint32Array', 'Int16Array'];
  const originals = Object.fromEntries(TYPED.map((n) => [n, globalThis[n]]));
  let built = 0;
  for (const n of TYPED) {
    globalThis[n] = new Proxy(originals[n], {
      construct(target, args, newTarget) {
        built += 1;
        return Reflect.construct(target, args, newTarget === globalThis[n] ? target : newTarget);
      },
    });
  }
  const out = { x: 0, y: 0, z: 0 };
  const sun = deepFreeze({ x: 1, y: 2, z: 3, radius: 0.5 });
  const o = deepFreeze({ x: 4, y: 5, z: 6 });
  const m = deepFreeze({ x: 0.1, y: 0.2, z: 0.3 });
  const hang = deepFreeze({ ringEdge: 0.2, firstMoon: 1 });
  const k = deepFreeze({ STARS: 2, SUN: 3, MOONS: 4 });
  for (let i = 0; i < 300000; i += 1) seen(sun, o, m, hang, out, k);
  // The young generation's used bytes are read before and after each batch of 20,000 calls: a call that allocates raises it by
  // about 40 bytes a call (800 KB a batch) unless a scavenge falls inside the batch, which most of the 200 batches cannot dodge: the check takes the median.
  const newSpace = () => require('node:v8').getHeapSpaceStatistics().find((s) => s.space_name === 'new_space').space_used_size;
  const before = built;
  const rises = [];
  for (let batch = 0; batch < 200; batch += 1) {
    const start = newSpace();
    for (let i = 0; i < 20000; i += 1) seen(sun, o, m, hang, out, i & 1 ? k : ONE);
    rises.push(newSpace() - start);
  }
  const after = built;
  for (const n of TYPED) globalThis[n] = originals[n];
  rises.sort((x, y) => x - y);
  const median = rises[rises.length >> 1];
  assert.equal(after - before, 0, 'a typed array was built in the loop');
  assert.ok(median < 100000, `the young generation rose by a median of ${median} bytes a batch of 20,000 calls: something is allocated per call`);
});

console.log(`check-omega-stretch-law: ${passed} claims passed`);
