/**
 * SCALE STRETCH V2, TWO SUNS IN ONE SKY (app/lib/backdrops/cyclical/two-suns.ts; SCALE-STRETCH.md sections 19.3 and 20, card 12).
 * Pure, so the module is transpiled in memory, on pairs the deal really makes (layout.ts + variety.ts). Held:
 *   1. a pair's world gets light from BOTH suns: two lights, each in its own direction (to the bit against a plain
 *      normalise), the shares sum to 1, the light is the sum of each sun's (light over distance squared);
 *   2. two lit sides can show: between two equal suns the world is lit on both faces and dark across; one sun alone lights one
 *      face; a much dimmer second sun lights only the part facing it, a near-equal one lights its whole face;
 *   3. both suns true-sized in the sky: each one's angular radius is asin(radius / distance), its own, whatever the other is;
 *   4. the far SPARK is one cell for each sun, each in its own sun's heat, never merged (a pair too close to tell apart is
 *      two adjacent cells), the first sun's cell the system's own (0, 0), a triple three;
 *   5. single-sun systems unchanged to the bit: one sun, one light (share 1, rel 1, direction = plain normalise), `litValue`
 *      equal to the plain `n . l` over thousands of normals (Object.is), one spark cell (0, 0) in the sun's heat;
 *   6. a wide pair's own world is lit mostly by its own sun; the input (frozen) is never written to; no clock, no random.
 * Plants (`--plant=<name>`, a flag so the gaming PC plants too): see PLANTS. Run: node Temp/check-omega-two-suns.cjs [--plant=<name>]
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const ROOT = path.join(__dirname, '..');
const DIR = path.join(ROOT, 'app', 'lib', 'backdrops');
const TWO = path.join(DIR, 'cyclical', 'two-suns.ts');
const PLANT = (process.argv.find((a) => a.startsWith('--plant=')) ?? '').slice('--plant='.length);
const PLANTS = {
  'second sun drawn, not lighting': ['for (let i = 0; i < lights.length; i += 1) {\n    const l = lights[i];', 'for (let i = 0; i < 1; i += 1) {\n    const l = lights[i];'],
  'light of the first sun only': ['total += irradiance;', 'if (out.length === 0) total += irradiance;'],
  'no cut for a dim sun': ['- (1 - l.rel) * DIM_COST', '- 0'],
  'cut taken off the brightest too': ['- (1 - l.rel) * DIM_COST', '- DIM_COST'],
  'sun sized by the first sun': ['Math.asin(Math.min(1, s.radius / d))', 'Math.asin(Math.min(1, suns[0].radius / d))'],
  'spark cells merged': ['tries < 8', 'tries < 0'],
  'spark in the first sun colour': ['heat: s.heat, light: most', 'heat: suns[0].heat, light: most'],
  'companions ignored': ['const companions = (system as VariedSystem).companions;', 'const companions = undefined as VariedSystem["companions"];'],
  'direction away from the sun': ['const vx = s.x - at.x;', 'const vx = at.x - s.x;'],
  'light without distance': ['s.light / Math.max(d * d, MOST_NEAR)', 's.light'],
  'rel not worked out': ['l.rel = most > 0 ? l.irradiance / most : 1;', 'l.rel = 1;'],
  'single sun cut': ['const v = nx * l.dx + ny * l.dy + nz * l.dz - (1 - l.rel) * DIM_COST;', 'const v = (nx * l.dx + ny * l.dy + nz * l.dz) * 0.999;'],
};
if (PLANT !== '' && PLANTS[PLANT] === undefined) throw new Error(`no plant ${PLANT}`);

const cache = new Map();
function load(file) {
  if (cache.has(file)) return cache.get(file).exports;
  let source = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  if (PLANT !== '' && file === TWO) {
    const [from, to] = PLANTS[PLANT];
    assert.ok(source.includes(from), `the plant ${PLANT} finds its place`);
    source = source.replace(from, to);
  }
  const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const mod = { exports: {} };
  cache.set(file, mod);
  new Function('module', 'exports', 'require', js)(mod, mod.exports, (name) => (name.startsWith('.') ? load(`${path.resolve(path.dirname(file), name)}.ts`) : require(name)));
  return mod.exports;
}
const U = load(path.join(DIR, 'starfieldplus', 'universe.ts'));
const L = load(path.join(DIR, 'cyclical', 'layout.ts'));
const V = load(path.join(DIR, 'cyclical', 'variety.ts'));
const T = load(TWO);

let held = 0;
let fails = 0;
const failed = [];
const ok = (condition, message) => {
  if (condition) held += 1;
  else {
    fails += 1;
    if (failed.length < 40) failed.push(message);
  }
};
const close = (a, b, eps = 1e-9) => Math.abs(a - b) <= eps * Math.max(1, Math.abs(b));
const deepFreeze = (o) => {
  if (o !== null && typeof o === 'object' && !Object.isFrozen(o)) {
    Object.freeze(o);
    for (const k of Object.keys(o)) deepFreeze(o[k]);
  }
  return o;
};
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const AXES = { right: { x: 1, y: 0, z: 0 }, up: { x: 0, y: 1, z: 0 } };

// Real pairs, from real deals.
const pairs = { close: [], wide: [], triple: [], single: [] };
for (const [kind, seed] of [['spiral', 1], ['spiral', 2], ['spiral', 3], ['spiral', 4]]) {
  const lay = L.layoutGalaxy(kind, seed, U.makeUniverse(seed));
  const deal = V.dealVariety(lay.systems, { seed, count: lay.core });
  deal.systems.forEach((s, i) => {
    const kindOf = deal.dealt[i].pairing;
    if (pairs[kindOf].length < 12 && i < lay.core) pairs[kindOf].push(s);
  });
}
ok(pairs.close.length >= 3 && pairs.wide.length >= 3 && pairs.single.length >= 3, `the deal gives pairs to try (${pairs.close.length} close, ${pairs.wide.length} wide, ${pairs.single.length} single)`);

// 1, 3, 4, 6 on every real pair, frozen.
for (const [label, list] of [['close', pairs.close], ['wide', pairs.wide], ['triple', pairs.triple]]) {
  list.forEach((sys, n) => {
    const frozen = deepFreeze(JSON.parse(JSON.stringify(sys)));
    let suns;
    try {
      suns = T.sunsOf(frozen, 37.5 + n);
    } catch (e) {
      ok(false, `6. ${label} ${n}: frozen input writes (${e.message})`);
      return;
    }
    ok(suns.length === 1 + frozen.companions.length && suns.length >= 2, `${label} ${n}: a sun for the system and one for each companion`);
    ok(suns[0].x === 0 && suns[0].y === 0 && suns[0].z === 0, `${label} ${n}: the first sun at the origin`);
    ok(suns.slice(1).every((s, i) => s.radius === frozen.companions[i].radius && s.heat === frozen.companions[i].heat), `${label} ${n}: each companion's own size and heat`);
    const at = { x: 0.37 * suns[1].x + 3, y: 2, z: -1.5 };
    const lights = T.lightsAt(suns, at);
    ok(lights.length === suns.length, `1. ${label} ${n}: a light for each sun`);
    let sum = 0;
    lights.forEach((l, i) => {
      const s = suns[i];
      const vx = s.x - at.x, vy = s.y - at.y, vz = s.z - at.z;
      const d = Math.hypot(vx, vy, vz);
      ok(Object.is(l.dx, vx / d) && Object.is(l.dy, vy / d) && Object.is(l.dz, vz / d), `1. ${label} ${n} sun ${i}: its own direction`);
      ok(close(l.irradiance, s.light / (d * d)), `1. ${label} ${n} sun ${i}: its light over distance squared`);
      ok(close(l.angular, Math.asin(Math.min(1, s.radius / d))), `3. ${label} ${n} sun ${i}: its own true size in the sky`);
      sum += l.share;
    });
    ok(close(sum, 1), `1. ${label} ${n}: the shares sum to 1`);
    ok(close(T.totalLight(lights), lights.reduce((a, l) => a + l.irradiance, 0)) && T.totalLight(lights) > Math.max(...lights.map((l) => l.irradiance)), `1. ${label} ${n}: the light is summed, more than either sun alone`);
    // 3. the other sun's place changes nothing of a sun's size.
    const moved = suns.map((s, i) => (i === 1 ? { ...s, x: s.x + 5 } : s));
    const again = T.lightsAt(moved, at);
    ok(Object.is(again[0].angular, lights[0].angular), `3. ${label} ${n}: the first sun's size does not depend on the other`);
    // 4. the spark.
    for (const scale of [0.001, 0.3, 5]) {
      const cells = T.sparkCells(suns, scale, AXES.right, AXES.up);
      ok(cells.length === suns.length, `4. ${label} ${n} at ${scale}: a cell for each sun`);
      ok(new Set(cells.map((c) => `${c.dx},${c.dy}`)).size === cells.length, `4. ${label} ${n} at ${scale}: never two suns in one cell`);
      ok(cells[0].dx === 0 && cells[0].dy === 0, `4. ${label} ${n} at ${scale}: the first sun's cell the system's own`);
      ok(cells.every((c, i) => c.heat === suns[i].heat), `4. ${label} ${n} at ${scale}: each cell its own sun's heat`);
      ok(cells.every((c) => c.light > 0 && c.light <= 1), `4. ${label} ${n} at ${scale}: light in range`);
    }
    ok(T.sparkCells(suns, 0.001, AXES.right, AXES.up).length === (label === 'triple' ? 3 : 2) || label === 'wide' || label === 'close', `4. ${label} ${n}: counted`);
  });
}
ok(pairs.close.every((s) => T.sunsOf(s, 0).length === 2), '4. a close pair is two suns, so two cells');
// Two heats really differ somewhere in the deal (else "two colours" is empty).
ok(pairs.close.concat(pairs.wide).some((s) => s.companions.some((c) => c.heat !== s.heat)), '4. some pair has two different heats in the deal');

// 6. a wide pair's own world is lit mostly by its own sun.
for (const [n, sys] of pairs.wide.entries()) {
  const suns = T.sunsOf(sys, 5);
  const c = suns[1];
  const lights = T.lightsAt(suns, { x: c.x + c.radius * 3, y: c.y, z: c.z });
  ok(lights[1].dist < lights[0].dist, `6. wide ${n}: its own world nearer its own sun`);
}

// 2. two lit sides, on a made-up pair (equal suns either side).
const sun = (x, radius = 1, heat = 0.5) => ({ x, y: 0, z: 0, radius, heat, light: radius * radius });
const world = { x: 0, y: 0, z: 0 };
const LIT = 0.12;
const eq = T.lightsAt([sun(-20), sun(20)], world);
ok(T.litValue(eq, 1, 0, 0) > LIT && T.litValue(eq, -1, 0, 0) > LIT, '2. between equal suns: both faces lit');
ok(T.litValue(eq, 0, 1, 0) < LIT, '2. between equal suns: across is dark');
const alone = T.lightsAt([sun(20)], world);
ok(T.litValue(alone, 1, 0, 0) > LIT && T.litValue(alone, -1, 0, 0) < LIT, '2. one sun lights one face only');
const dim = T.lightsAt([sun(20), sun(-20, 0.3)], world);
ok(dim[1].rel < 0.1, '2. the dim sun is dim (setup)');
ok(T.litValue(dim, -1, 0, 0) > LIT, '2. a dim second sun still lights the face looking straight at it');
const a60 = [-Math.cos(Math.PI / 3), Math.sin(Math.PI / 3), 0];
ok(T.litValue(dim, ...a60) < LIT, '2. a dim second sun does not light as far round as a bright one');
ok(T.litValue(eq, ...a60.map((v, i) => (i === 0 ? v : v))) > LIT, '2. an equal second sun lights that same part');
const near = T.lightsAt([sun(20), sun(-22)], world);
ok(near[1].rel > 0.8 && T.litValue(near, -1, 0, 0) > 0.8, '2. a near-equal sun lights its face nearly full');
ok(T.litValue(dim, 1, 0, 0) === 1 - 0, '2. the brightest sun is never cut');

// 5. single-sun systems unchanged to the bit.
const r = rng(11);
for (const [n, sys] of pairs.single.entries()) {
  const suns = T.sunsOf(sys, 12 + n);
  ok(suns.length === 1 && suns[0].x === 0 && suns[0].y === 0 && suns[0].z === 0, `5. single ${n}: one sun at the origin`);
  const at = { x: 3 + n, y: -2, z: 4 };
  const [l] = T.lightsAt(suns, at);
  const d = Math.hypot(-at.x, -at.y, -at.z);
  ok(Object.is(l.dx, -at.x / d) && Object.is(l.dy, -at.y / d) && Object.is(l.dz, -at.z / d), `5. single ${n}: direction the plain normalise`);
  ok(l.share === 1 && l.rel === 1, `5. single ${n}: share 1, rel 1`);
  let same = true;
  for (let i = 0; i < 3000; i += 1) {
    const a = r() * 2 - 1;
    const b = (r() * 2 - 1) * Math.sqrt(Math.max(0, 1 - a * a));
    const nz = -Math.sqrt(Math.max(0, 1 - a * a - b * b));
    const plain = a * l.dx + b * l.dy - Math.sqrt(1 - (a * a + b * b)) * l.dz;
    if (!Object.is(T.litValue([l], a, b, nz), plain)) same = false;
  }
  ok(same, `5. single ${n}: litValue is the plain n . l over 3000 normals, to the bit`);
  const cells = T.sparkCells(suns, 0.5, AXES.right, AXES.up);
  ok(cells.length === 1 && cells[0].dx === 0 && cells[0].dy === 0 && cells[0].heat === sys.heat, `5. single ${n}: one spark cell, the sun's heat`);
}
ok(pairs.single.every((s) => s.companions === undefined), '5. single systems carry no companions (setup)');

// 6. a tight made-up pair from afar is two adjacent cells, in both axes' directions.
const tight = T.sparkCells([sun(0, 1, 0.2), sun(0.0001, 1, 0.9)], 1, AXES.right, AXES.up);
ok(tight.length === 2 && tight[1].dx === 1 && tight[1].dy === 0 && tight[1].heat === 0.9 && tight[0].heat === 0.2, '4. a pair too close to tell apart is two adjacent cells in two heats');
const tightUp = T.sparkCells([sun(0, 1, 0.2), { ...sun(0, 1, 0.9), y: -0.0001, x: 0 }], 1, AXES.right, AXES.up);
ok(tightUp[1].dy === -1 && tightUp[1].dx === 0, '4. ... stepping the way the second sun lies');

const bare = fs.readFileSync(TWO, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
ok(!/Math\.random|performance\.now|Date\.now|new Date\(/.test(bare), '6. no clock and no random');

const summary = `${held} held, ${fails} failed${PLANT ? ` (plant ${PLANT})` : ''}`;
if (fails > 0) throw new assert.AssertionError({ message: `${summary}:\n${failed.slice(0, 12).join('\n')}` });
console.log(`check-omega-two-suns: ok, ${summary}`);
