/**
 * TRUE BODIES (SCALE-STRETCH cards 7 and 9, G2 THE TRUE SUN / G3 THE TRUE MOONS), the pure part: starfieldplus/spheres.ts with
 * stretch.ts's ramps at the true ratios (STARS 211, SUN 52, MOONS 18, giants 6). No sim, no browser, no clock.
 *
 *   1. SUN: through `seen`, the sun is within 10 % of 0.53 degrees from orbits of 3.8 to 4.5 sun radii (the Earth-like ones,
 *      4.13 is true; coordinator-1218's reading of "within a tenth of true": the first worlds of universe.ts sit at 3.3 to 5 radii
 *      and see 0.66 to 0.42, so a tenth of 0.53 can only be asked of the middle), and for EVERY orbit of 3.3 to 6 radii the drawn
 *      angle is the law's own, 2 atan(R / (d x SUN)), within 1 % (the law does not depend on where the world is). The helper
 *      agrees with the drawing, and a farther world sees a smaller sun.
 *   2. MOONS: a big moon (radius 0.12) from the ground of a world 0.33 to 0.6 across is 0.4 to 0.8 degrees; a giant (0.62 to
 *      0.89) from its first moon fills 6 to 8.5 degrees; `moonsOf` gives giants 6 and the rest 18. "Giant" is planet radius > 0.6,
 *      the line universe.ts:166 already uses (`radius > 0.6 ? 4 : 2.5` moons): `GIANT_RADIUS` in spheres.ts.
 *   3. TOUCHING: a body at the sun's surface is drawn touching the drawn sun; a moon at the ring edge, or spiralling in to the
 *      world's surface, is drawn touching it; rings stay at the same place in their world's radii (2.2) at MOONS 1 and 6.
 *   4. SPHERES: two worlds that touch (at 10 sun radii out, where the ordinary law draws them 52 radii apart) are drawn touching;
 *      sweeping one away, the drawn gap grows smoothly (no step) and is the ordinary drawing exactly from the sphere's edge out;
 *      the bigger anchors the smaller (equal: the lower id), never the other way, and the biggest is never moved; with every ratio
 *      1 nothing moves.
 *   5. PURE: spheres.ts reads no clock or random and imports only universe (a type) and stretch.
 *
 * Run: node Temp/check-omega-true-bodies.cjs  (the clean run, then every plant: each must fail on its own claim)
 *   TB_CHILD=1 runs the claims only; SPHERES_SRC / STRETCH_SRC name sources to test (the plants).
 */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const REAL_DIR = path.join(__dirname, '..', 'app', 'lib', 'backdrops', 'starfieldplus');
const SPHERES = process.env.SPHERES_SRC || path.join(REAL_DIR, 'spheres.ts');
const STRETCH = process.env.STRETCH_SRC || path.join(REAL_DIR, 'stretch.ts');

if (process.env.TB_CHILD !== '1') {
  // ---- The parent: the clean run, then each plant. One call (heavy-step rule 1). ----
  const PLANTS = [
    { name: 'ramp-off', file: 'spheres', from: 'if (!(d > inner)) return 1;', to: 'return 0;', expect: /SPHERES: two touching worlds drawn touching/, what: 'the sphere off: a crash drawn 52 radii from what it hit' },
    { name: 'hard-edge', file: 'spheres', from: 'return 1 - ease((d - inner) / (outer - inner));', to: 'return d < (inner + outer) / 2 ? 1 : 0;', expect: /SPHERES: no step/, what: 'a sphere with a hard edge' },
    { name: 'smaller-anchors', file: 'spheres', from: 'if (!(a.sun === true || a.radius > radius || (a.radius === radius && a.id < id))) continue;', to: '', expect: /SPHERES: the biggest is never moved/, what: 'the smaller world anchors the bigger' },
    { name: 'giants-told-18', file: 'spheres', from: 'return planetRadius > GIANT_RADIUS ? Math.min(moons, GIANT_MOONS) : moons;', to: 'return moons;', expect: /MOONS: a giant/, what: 'a giant given the 18 of the rest' },
    { name: 'angle-helper-off', file: 'spheres', from: '(distance * sunRamp(distance, sunRadius, k.SUN)) / shrink', to: 'distance * sunRamp(distance, sunRadius, k.SUN)', expect: /SUN: the helper agrees/, what: 'the sun-angle helper not dividing by STARS x SUN' },
    { name: 'touching-off-surface', file: 'spheres', from: 'const inner = a.reach + radius;', to: 'const inner = a.reach;', expect: /TOUCHING: a body falling into the sun/, what: 'a body touching the sun drawn off its surface (the sphere all-in only to the centre on the surface)' },
    { name: 'reach-halved', file: 'spheres', from: 'const inner = a.reach + radius;', to: 'const inner = (a.reach + radius) / 2;', expect: /SPHERES: two touching worlds drawn touching/, what: 'the sphere\'s reach wrong by 2x' },
    { name: 'frame-divided-by-sun-anyway', file: 'stretch', from: 'const shrink = k.FRAME === true ? k.STARS : k.STARS * k.SUN;', to: 'const shrink = k.STARS * k.SUN;', expect: /FRAME: in the system's own ruler/, what: 'the frame flag ignored: the system drawn divided by SUN (the orbit stays as today)' },
    { name: 'sun-on-as-shipped', file: 'stretch', from: 'RATIOS.SUN = on ? SUN_WIDTH : 1;', to: 'RATIOS.SUN = on ? SUN_WIDTH : SUN_WIDTH;', expect: /FRAME: SUN has its own switch/, what: 'SUN 52 as shipped (the live picture moving with no look first)' },
    { name: 'rings-widened', file: 'stretch', from: 'if (!(r > ringEdge)) return 1;', to: 'if (!(r > ringEdge / 2.2)) return 1;', expect: /TOUCHING: rings stay/, what: 'rings widened with the moons' },
    { name: 'sun-step', file: 'stretch', from: 'return 1 + (sun - 1) * ease((r - sunRadius) / (end - sunRadius));', to: 'return sun;', expect: /TOUCHING: a body falling into the sun/, what: 'a body falling into its sun not drawn meeting it' },
  ];
  const runChild = (env) => {
    try {
      const out = execFileSync(process.execPath, [__filename], { env: { ...process.env, ...env, TB_CHILD: '1' }, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
      return { code: 0, out };
    } catch (error) {
      return { code: error.status ?? 1, out: String(error.stdout ?? '') + String(error.stderr ?? '') };
    }
  };
  const clean = runChild({});
  process.stdout.write(clean.out);
  assert.equal(clean.code, 0, 'the clean run is green');
  const dir = path.join(__dirname, 'true-bodies', 'plants');
  fs.rmSync(dir, { recursive: true, force: true });
  let caught = 0;
  for (const plant of PLANTS) {
    const sources = { spheres: SPHERES, stretch: STRETCH };
    const text = fs.readFileSync(sources[plant.file], 'utf8');
    assert.equal(text.split(plant.from).length, 2, `plant ${plant.name}: its target text is in ${plant.file}.ts exactly once`);
    const folder = path.join(dir, plant.name);
    fs.mkdirSync(folder, { recursive: true });
    const planted = path.join(folder, `${plant.file}.ts`);
    fs.writeFileSync(planted, text.replace(plant.from, plant.to));
    const result = runChild({ [plant.file === 'spheres' ? 'SPHERES_SRC' : 'STRETCH_SRC']: planted, ...(plant.file === 'spheres' ? { STRETCH_SRC: STRETCH } : { SPHERES_SRC: SPHERES }) });
    const failed = result.out.split('\n').filter((line) => line.includes('FAIL'));
    const ok = result.code !== 0 && failed.some((line) => plant.expect.test(line));
    console.log(`  ${ok ? 'red ' : 'MISS'} plant ${plant.name} (${plant.what}): ${failed.length} claim(s) failed${ok ? '' : ` — expected ${plant.expect}; got: ${failed.join(' | ') || result.out.slice(-300)}`}`);
    if (ok) caught += 1;
  }
  assert.equal(caught, PLANTS.length, `every plant is caught by its own claim (${caught} of ${PLANTS.length})`);
  console.log(`check-omega-true-bodies: green, and ${caught} of ${PLANTS.length} plants red`);
  process.exit(0);
}

// ---- The child: the claims. ----
const ts = require('typescript');
const cache = new Map();
function load(file) {
  if (cache.has(file)) return cache.get(file).exports;
  const js = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const mod = { exports: {} };
  cache.set(file, mod);
  const req = (id) => {
    if (!id.startsWith('.')) return require(id);
    if (id === './stretch') return load(STRETCH);
    if (id === './universe') return load(path.join(REAL_DIR, 'universe.ts'));
    throw new Error(`unexpected import ${id}`);
  };
  new Function('module', 'exports', 'require', js)(mod, mod.exports, req);
  return mod.exports;
}
const ST = load(STRETCH);
const SP = load(SPHERES);
const { seen, sizeSeen, trueSun } = ST;
const { TRUE_RATIOS, GIANT_MOONS, moonsOf, seenNear, sphereWeight, SPHERE_SPAN, sunAngleAt, moonAngleFromGround, planetAngleFromMoon, angleOf } = SP;

const fails = [];
const claim = (name, fn) => {
  try {
    fn();
    console.log(`  ok   ${name}`);
  } catch (error) {
    fails.push(name);
    console.log(`  FAIL ${name}: ${String(error.message).split('\n')[0]}`);
  }
};
const near = (got, want, tolerance, what) => assert.ok(Math.abs(got - want) <= tolerance, `${what}: ${got} is not within ${tolerance} of ${want}`);
const rel = (got, want, share, what) => near(got, want, Math.abs(want) * share, what);
const V = (x = 0, y = 0, z = 0) => ({ x, y, z });
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const K = TRUE_RATIOS;
const shrink = K.STARS * K.SUN;
const SUN_AT = { x: 3.2, y: -1.1, z: 40, radius: 0.97 };
const NO_HANG = { ringEdge: 0.5, firstMoon: 1 };
const placed = (orbit, moon, hang, k) => seen(SUN_AT, orbit, moon, hang, V(), k);

// ---- 1. SUN ----
claim('SUN: within 10 % of 0.53 degrees from orbits of 3.8 to 4.5 sun radii, and the law\'s own angle within 1 % at every orbit of 3.3 to 6', () => {
  const R = SUN_AT.radius;
  for (let ratio = 3.8; ratio <= 4.5001; ratio += 0.1) {
    const world = placed(V(ratio * R), V(), NO_HANG, K);
    const angle = angleOf(sizeSeen(R, K), gap(world, SUN_AT));
    near(angle, 0.53, 0.053, `the sun's angle ${angle.toFixed(3)} deg at ${ratio.toFixed(1)} radii`);
  }
  for (let ratio = 3.3; ratio <= 6.0001; ratio += 0.1) {
    const world = placed(V(ratio * R), V(), NO_HANG, K);
    const angle = angleOf(sizeSeen(R, K), gap(world, SUN_AT));
    rel(angle, 2 * Math.atan(1 / (ratio * K.SUN)) * (180 / Math.PI), 0.01, `the law at ${ratio.toFixed(1)} radii`);
  }
});
claim('SUN: the helper agrees with the drawing at every orbit from 3.3 to 6 sun radii, and a farther world sees a smaller sun', () => {
  const R = SUN_AT.radius;
  let before = Infinity;
  for (let ratio = 3.3; ratio <= 6.0001; ratio += 0.1) {
    const world = placed(V(ratio * R), V(), NO_HANG, K);
    const drawn = angleOf(sizeSeen(R, K), gap(world, SUN_AT));
    rel(sunAngleAt(R, ratio * R, K), drawn, 1e-9, `helper at ${ratio.toFixed(1)} radii`);
    assert.ok(drawn < before, `a world ${ratio.toFixed(1)} radii out sees a smaller sun than the one before`);
    before = drawn;
  }
  assert.ok(before > 0.3 && before < 0.6, `at 6 radii ${before}`);
});

// ---- 1b. THE SYSTEM'S OWN RULER (G2: the frame, where bodies keep today's sizes) ----
claim('FRAME: in the system\'s own ruler the orbit is widened by SUN and nothing divides by it: the sun is 0.53 degrees from 4.13 radii, sizes untouched', () => {
  const R = SUN_AT.radius;
  const kf = { STARS: 1, SUN: K.SUN, MOONS: K.MOONS, FRAME: true };
  for (const ratio of [3.3, 3.8, 4.13, 4.5, 6]) {
    const world = placed(V(ratio * R), V(), NO_HANG, kf);
    near(gap(world, SUN_AT), ratio * R * K.SUN, 1e-9, `the world ${ratio} radii out is drawn ${K.SUN} times as far, undivided`);
    rel(angleOf(sizeSeen(R, kf), gap(world, SUN_AT)), 2 * Math.atan(1 / (ratio * K.SUN)) * (180 / Math.PI), 0.01, `the law at ${ratio} radii in the frame`);
  }
  near(sizeSeen(R, kf), R, 0, 'a length in the frame is today\'s');
  const one = placed(V(4.13 * R), V(), NO_HANG, { STARS: 1, SUN: 1, MOONS: 1 });
  near(gap(one, SUN_AT), 4.13 * R, 1e-12, 'with SUN 1 nothing moves');
  const at413 = angleOf(R, gap(placed(V(4.13 * R), V(), NO_HANG, kf), SUN_AT));
  near(at413, 0.534, 0.053, `the sun's angle from 4.13 radii in the frame ${at413.toFixed(3)} deg`);
});
// (2026-12-19: the true width is ON as the code loads, 52 always (the gear, not this ratio, grows as you zoom, section 24); trueSun(false) puts it to 1 for the dark side of a check.)
claim('FRAME: SUN has its own switch: the true 52 as shipped (on), trueSun(false) makes it 1, trueSun(true) puts it back', () => {
  const R0 = ST.RATIOS;
  const was = R0.SUN;
  try {
    assert.equal(was, 52, 'RATIOS.SUN is the true width as shipped');
    assert.equal(ST.SUN_TRUE, 52);
    R0.STARS = 211; // (the STARS gear on does not turn SUN on)
    assert.equal(R0.SUN, 52, 'the STARS gear on leaves SUN as it was');
    trueSun(false);
    assert.equal(R0.SUN, 1, 'trueSun(false)');
    trueSun(true);
    assert.equal(R0.SUN, 52, 'trueSun(true)');
  } finally { R0.SUN = was; R0.STARS = 1; }
});

// ---- 2. MOONS ----
const hangOf = (radius, ringed, firstA) => {
  const ringEdge = radius * (ringed ? 2.2 : 1);
  return { ringEdge, firstMoon: Math.max(firstA, ringEdge * 1.05) };
};
claim('MOONS: a big moon is 0.4 to 0.8 degrees from the ground of a world 0.33 to 0.6 across (ours: 0.52)', () => {
  for (const radius of [0.33, 0.4, 0.5, 0.6]) {
    const a = radius * 2.2 + 0.35;
    const hang = hangOf(radius, false, a);
    const k = { ...K, MOONS: moonsOf(radius) };
    const planet = placed(V(10), V(), hang, k);
    const moon = placed(V(10), V(a), hang, k);
    const angle = angleOf(0.12 / shrink, gap(planet, moon) - radius / shrink);
    assert.ok(angle > 0.4 && angle < 0.8, `world ${radius}: ${angle.toFixed(3)} deg`);
    rel(moonAngleFromGround(0.12, radius, a, hang.ringEdge, hang.firstMoon, k), angle, 1e-9, `helper at world ${radius}`);
  }
});
claim('MOONS: a giant fills 6 to 8.5 degrees from its first moon, a world of 0.6 or less takes 18', () => {
  for (const radius of [0.62, 0.7, 0.8, 0.89]) {
    const a = radius * 2.2 + 0.35;
    const hang = hangOf(radius, true, a);
    assert.equal(moonsOf(radius), GIANT_MOONS, `a giant of ${radius} takes 6`);
    const k = { ...K, MOONS: moonsOf(radius) };
    const planet = placed(V(10), V(), hang, k);
    const moon = placed(V(10), V(a), hang, k);
    const angle = angleOf(radius / shrink, gap(planet, moon));
    assert.ok(angle > 6 && angle < 8.5, `giant ${radius}: ${angle.toFixed(3)} deg`);
    rel(planetAngleFromMoon(radius, a, hang.ringEdge, hang.firstMoon, k), angle, 1e-9, `helper at giant ${radius}`);
  }
  assert.equal(moonsOf(0.6), 18);
  assert.equal(moonsOf(0.33), 18);
  assert.equal(moonsOf(0.61), 6);
});

// ---- 3. TOUCHING ----
claim('TOUCHING: a body falling into the sun is drawn meeting it (the sun a sphere that anchors it; the ramp smooth)', () => {
  const R = SUN_AT.radius;
  const b = 0.05;
  const sun = { id: -1, at: V(), drawn: V(SUN_AT.x, SUN_AT.y, SUN_AT.z), radius: R, reach: R, sun: true };
  for (const r of [R + b, R + b * 1.0001, R]) {
    const own = placed(V(r), V(), NO_HANG, K);
    const body = seenNear(own, V(r), b, 7, [sun], shrink, V());
    near(gap(body, SUN_AT), r / shrink, 1e-9 / shrink, `a body ${r.toFixed(3)} from the sun's middle is drawn ${r.toFixed(3)} / (STARS x SUN) from it`);
  }
  // The bare ramp has no sphere to lean on: its centre on the sun's surface is drawn on it, and it never steps.
  near(gap(placed(V(R), V(), NO_HANG, K), SUN_AT), R / shrink, 1e-12, 'on the surface');
  let last = R / shrink;
  for (let r = R + R / 400; r <= 3 * R; r += R / 400) {
    const drawn = gap(placed(V(r), V(), NO_HANG, K), SUN_AT);
    assert.ok(drawn >= last - 1e-15, `the drawn distance from the sun never shrinks as it goes out (${r})`);
    // (The ramp's steepest: the widening's own rise, 1.5 x (SUN - 1) over one sun radius, on top of the widening itself.)
    assert.ok(drawn - last <= (4.2 * K.SUN * (R / 400)) / shrink + 1e-15, `no jump at ${r.toFixed(3)}`);
    last = drawn;
  }
});
claim('TOUCHING: a moon spiralling in to its world, or lying on its rings, is drawn touching it', () => {
  const radius = 0.8;
  const a = radius * 2.2 + 0.35;
  const hang = hangOf(radius, true, a);
  const k = { ...K, MOONS: moonsOf(radius) };
  const planet = placed(V(10), V(), hang, k);
  for (const out of [radius + 0.1, hang.ringEdge]) {
    const moon = placed(V(10), V(out), hang, k);
    near(gap(planet, moon), out / shrink, 1e-12, `a moon ${out} out is drawn ${out} / (STARS x SUN) out`);
  }
});
claim('TOUCHING: rings stay where they are (2.2 world radii out) at MOONS 1 and at 6', () => {
  const radius = 0.8;
  const a = radius * 2.2 + 0.35;
  const hang = hangOf(radius, true, a);
  for (const moons of [1, 6]) {
    const k = { ...K, MOONS: moons };
    const planet = placed(V(10), V(), hang, k);
    const edge = placed(V(10), V(hang.ringEdge * 0.999), hang, k);
    const inRadii = gap(planet, edge) / sizeSeen(radius, k);
    near(inRadii, 2.2 * 0.999, 1e-9, `the ring's edge at MOONS ${moons}, in the world's radii`);
  }
});

// ---- 4. SPHERES ----
const world = (id, radius, orbit) => {
  const drawn = placed(orbit, V(), NO_HANG, K);
  return { id, at: orbit, drawn, radius, reach: radius };
};
const drawThrough = (thing, id, radius, anchors, k = K) => {
  const own = placed(thing, V(), NO_HANG, k);
  return seenNear(own, thing, radius, id, anchors, k.STARS * k.SUN, V());
};
claim('SPHERES: two touching worlds drawn touching (where the ordinary law draws them 52 radii apart)', () => {
  const big = world(0, 0.5, V(10));
  const small = { id: 1, radius: 0.2, at: V(10.7) };
  const own = placed(small.at, V(), NO_HANG, K);
  near(gap(own, big.drawn) / ((0.5 + 0.2) / shrink), K.SUN, 1e-6, 'without a sphere: the gap in touching gaps');
  const through = drawThrough(small.at, 1, 0.2, [big]);
  near(gap(through, big.drawn), (0.5 + 0.2) / shrink, 1e-12, 'with the sphere');
});
claim('SPHERES: no step; a smooth, growing gap out to the edge, and the ordinary drawing exactly beyond it', () => {
  const big = world(0, 0.5, V(10));
  let last = 0;
  const edge = (0.5 + 0.2) * SPHERE_SPAN;
  const top = edge * 1.5;
  const dd = 0.7 / 200;
  for (let d = 0.7; d <= top; d += dd) {
    const through = drawThrough(V(10 + d), 1, 0.2, [big]);
    const drawn = gap(through, big.drawn);
    if (last > 0) {
      assert.ok(drawn >= last - 1e-15, `the drawn gap never shrinks (${d.toFixed(3)})`);
      assert.ok(drawn - last <= (3 * K.SUN * dd) / shrink * 1.01, `no step at ${d.toFixed(3)}: ${drawn - last}`);
    }
    last = drawn;
    if (d >= edge) {
      const own = placed(V(10 + d), V(), NO_HANG, K);
      assert.equal(gap(through, own), 0, `beyond the sphere's edge it is drawn as ever (${d.toFixed(3)})`);
    }
  }
  assert.equal(sphereWeight(0.4, 0.5, 2), 1);
  assert.equal(sphereWeight(2, 0.5, 2), 0);
  near(sphereWeight(1.25, 0.5, 2), 0.5, 1e-12, 'half way is half');
});
claim('SPHERES: the biggest is never moved; the bigger anchors the smaller (equal: the lower id)', () => {
  const big = world(0, 0.5, V(10));
  const small = world(1, 0.2, V(10.7));
  const bigThrough = drawThrough(V(10), 0, 0.5, [big, small]);
  assert.equal(gap(bigThrough, big.drawn), 0, 'the biggest world is not pulled by the small one');
  const smallThrough = drawThrough(small.at, 1, 0.2, [big, small]);
  near(gap(smallThrough, big.drawn), 0.7 / shrink, 1e-12, 'the small one is drawn touching');
  const first = world(2, 0.3, V(20));
  const second = world(3, 0.3, V(20.6));
  assert.equal(gap(drawThrough(first.at, 2, 0.3, [first, second]), first.drawn), 0, 'the lower id stays');
  near(gap(drawThrough(second.at, 3, 0.3, [first, second]), first.drawn), 0.6 / shrink, 1e-12, 'the higher id is drawn touching it');
});
claim('SPHERES: two anchors at once share the pull (never past the one)', () => {
  const a = world(0, 0.5, V(10));
  const b = world(1, 0.5, V(11.4));
  const thing = V(10.7);
  const through = drawThrough(thing, 5, 0.1, [a, b]);
  const own = placed(thing, V(), NO_HANG, K);
  const viaA = { x: a.drawn.x + (thing.x - a.at.x) / shrink, y: a.drawn.y, z: a.drawn.z };
  const lo = Math.min(own.x, viaA.x) - 1e-9;
  const hi = Math.max(own.x, viaA.x, b.drawn.x + (thing.x - b.at.x) / shrink) + 1e-9;
  assert.ok(through.x >= lo && through.x <= hi, 'the result stays between the ordinary place and the anchors');
  assert.ok(Number.isFinite(through.x + through.y + through.z));
});
claim('SPHERES: with every ratio 1 nothing moves', () => {
  const one = { STARS: 1, SUN: 1, MOONS: 1 };
  const big = world(0, 0.5, V(10));
  const bigOne = { ...big, drawn: placed(V(10), V(), NO_HANG, one) };
  const own = placed(V(10.7), V(), NO_HANG, one);
  const through = seenNear(own, V(10.7), 0.2, 1, [bigOne], 1, V());
  near(gap(through, own), 0, 1e-12, 'a sphere at ratio 1 moves nothing');
});

// ---- 5. PURE ----
claim('PURE: spheres.ts reads no clock or random and imports only universe and stretch', () => {
  const text = fs.readFileSync(SPHERES, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  assert.ok(!/Math\.random|performance\.now|Date\.now|new Date\(/.test(text), 'no clock, no random');
  const imports = [...text.matchAll(/from\s+'([^']+)'/g)].map((m) => m[1]).sort();
  assert.deepEqual(imports, ['./stretch', './universe']);
});

console.log(fails.length === 0 ? 'claims: all green' : `claims: ${fails.length} failed`);
process.exit(fails.length === 0 ? 0 : 1);
