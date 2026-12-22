/**
 * CYCLICAL OMEGA's islands (app/lib/backdrops/cyclical/layout.ts, OMEGA-STRUCTURE part 3). Held, over 200 seeds of each kind:
 *   1. no two systems nearer than 140; none inside the gulf round the heart; counts 96 / 224 / 320 (and HOME's 320 spiral);
 *   2. six court systems on the ring at exactly the gulf (spirals and giants), none in a dwarf; the heart first in the holes,
 *      none in a dwarf; the small holes at least 240 from every system;
 *   3. the input systems never changed (deep-equal before and after); the output systems are copies sharing the input's planets;
 *   4. same seed, same layout; another seed, another layout; span 8;
 *   5. a galaxy placed in under 5 ms (median).
 * The module is transpiled in memory. LAYOUT_SRC names another source to test (the mutate script's plants).
 * Run: node Temp/check-cyclical-layout.cjs
 */
const assert = require('node:assert/strict');
const { inTime } = require('./speed.cjs');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const ROOT = path.join(__dirname, '..');
const load = (file, extra) => {
  const js = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const mod = { exports: {} };
  new Function('module', 'exports', 'require', js)(mod, mod.exports, extra ?? require);
  return mod.exports;
};
const U = load(path.join(ROOT, 'app', 'lib', 'backdrops', 'starfieldplus', 'universe.ts'));
const SRC = process.env.LAYOUT_SRC || path.join(ROOT, 'app', 'lib', 'backdrops', 'cyclical', 'layout.ts');
const L = load(SRC, (name) => (name.endsWith('starfieldplus/universe') ? U : require(name)));

const input = U.makeUniverse();
const before = JSON.stringify(input);
const KINDS = ['dwarf', 'spiral', 'giant'];
const SEEDS = 200;
const EPS = 1e-6;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const ORIGIN = { x: 0, y: 0, z: 0 };

const times = [];
for (const kind of KINDS) {
  for (let seed = 1; seed <= SEEDS; seed += 1) {
    const t0 = process.hrtime.bigint();
    const lay = L.layoutGalaxy(kind, seed, input);
    times.push(Number(process.hrtime.bigint() - t0) / 1e6);
    const tag = `${kind} seed ${seed}`;
    const { systems } = lay;
    // 1. counts, apart, gulf
    const want = { dwarf: 96, spiral: 224, giant: 320 }[kind];
    assert.equal(systems.length, want, `${tag}: ${want} systems`);
    let least = Infinity;
    for (let i = 0; i < systems.length; i += 1) for (let j = i + 1; j < systems.length; j += 1) least = Math.min(least, dist(systems[i], systems[j]));
    assert.ok(least >= 140 - EPS, `${tag}: no two systems nearer than 140 (nearest ${least.toFixed(2)})`);
    assert.equal(lay.span, 8, `${tag}: span 8`);
    assert.equal(lay.kind, kind);
    for (const s of systems) assert.ok(Number.isFinite(s.x) && Number.isFinite(s.y) && Number.isFinite(s.z), `${tag}: finite places`);
    // 3. copies
    for (let i = 0; i < systems.length; i += 1) {
      assert.notEqual(systems[i], input[i], `${tag}: system ${i} is a copy`);
      assert.equal(systems[i].name, input[i].name, `${tag}: system ${i} keeps its name and order`);
      assert.equal(systems[i].planets, input[i].planets, `${tag}: system ${i} shares its planets`);
    }
    if (kind === 'dwarf') {
      assert.equal(lay.heart, null, `${tag}: a dwarf has no heart`);
      assert.deepEqual(lay.court, [], `${tag}: no court`);
      assert.equal(lay.holes.length, 12, `${tag}: twelve small holes`);
      assert.ok(!lay.holes.some((h) => h.giant), `${tag}: no giant hole`);
    } else {
      assert.ok(lay.heart !== null && lay.heart.giant === true, `${tag}: a heart marked giant`);
      assert.equal(lay.holes[0], lay.heart, `${tag}: the heart is first in the holes`);
      assert.equal(lay.holes.length, 12, `${tag}: heart and eleven small holes`);
      assert.deepEqual([lay.heart.x, lay.heart.y, lay.heart.z], [0, 0, 0], `${tag}: the heart at the middle`);
      const r = lay.heart.r;
      if (kind === 'spiral') assert.ok(r >= 6 && r <= 14, `${tag}: spiral heart 6 to 14 (${r})`);
      else assert.ok(r >= 16 && r <= 36, `${tag}: giant heart 16 to 36 (${r})`);
      const gulf = Math.max(6 * r, 240);
      assert.ok(Math.abs(lay.gulf - gulf) < EPS, `${tag}: gulf is max(6r, 240)`);
      for (const s of systems) assert.ok(dist(s, ORIGIN) >= gulf - EPS, `${tag}: no system inside the gulf (${dist(s, ORIGIN).toFixed(2)} < ${gulf})`);
      // 2. court
      assert.equal(lay.court.length, 6, `${tag}: six court systems`);
      assert.equal(new Set(lay.court).size, 6, `${tag}: six different ones`);
      for (const i of lay.court) assert.ok(Math.abs(dist(systems[i], ORIGIN) - gulf) < 1e-6, `${tag}: court system ${i} on the ring at exactly ${gulf} (${dist(systems[i], ORIGIN)})`);
    }
    for (const h of lay.holes.filter((hole) => !hole.giant)) {
      let near = Infinity;
      for (const s of systems) near = Math.min(near, dist(s, h));
      assert.ok(near >= 240 - EPS, `${tag}: a small hole at least 240 from every system (${near.toFixed(1)})`);
      assert.ok(h.r >= 0.5 && h.r <= 1.4, `${tag}: small hole size`);
    }
    assert.ok(lay.radius >= { dwarf: 1000, spiral: 2200, giant: 3000 }[kind] - EPS && lay.radius < { dwarf: 1000, spiral: 2200, giant: 3000 }[kind] * 1.5, `${tag}: radius ${lay.radius}`);
  }
}
// 3. the input never changed
assert.equal(JSON.stringify(input), before, 'the input systems are unchanged after 600 layouts');

// 2b. HOME: spiral, 320 systems, heart radius 10
{
  const home = L.layoutGalaxy('spiral', 1998, input, { heartR: 10, count: 320 });
  assert.equal(home.systems.length, 320, 'home keeps all 320 systems');
  assert.equal(home.heart.r, 10, 'home heart r 10');
  assert.deepEqual(home.systems.map((s) => s.name), input.map((s) => s.name), 'home: the same systems in the same order');
  let least = Infinity;
  for (let i = 0; i < 320; i += 1) for (let j = i + 1; j < 320; j += 1) least = Math.min(least, dist(home.systems[i], home.systems[j]));
  assert.ok(least >= 140 - EPS, `home: nearest ${least}`);
  const seat = L.layoutGalaxy('giant', 5, input, { heartR: 60 });
  assert.equal(seat.gulf, 360, 'a seat of r 60 has gulf 360');
  for (const i of seat.court) assert.ok(Math.abs(dist(seat.systems[i], ORIGIN) - 360) < 1e-6, 'seat court on its ring');
}

// 4. determinism
for (const kind of KINDS) {
  const a = L.layoutGalaxy(kind, 77, input);
  const b = L.layoutGalaxy(kind, 77, input);
  assert.equal(JSON.stringify(a), JSON.stringify(b), `${kind}: same seed, same layout`);
  const c = L.layoutGalaxy(kind, 78, input);
  assert.notEqual(JSON.stringify(a.systems.map((s) => [s.x, s.y, s.z])), JSON.stringify(c.systems.map((s) => [s.x, s.y, s.z])), `${kind}: another seed, another layout`);
}

// 5. time
times.sort((x, y) => x - y);
const median = times[Math.floor(times.length / 2)];
assert.ok(inTime(median < 5), `a galaxy in under 5 ms (median ${median.toFixed(2)} ms, 95th ${times[Math.floor(times.length * 0.95)].toFixed(2)})`);

console.log(`check-cyclical-layout: OK (200 seeds x 3 kinds: nothing nearer than 140, nothing in the gulf, counts 96/224/320, six court systems on the ring, heart first and none in a dwarf, small holes 240 clear, input untouched, same seed same layout; median ${median.toFixed(2)} ms)`);
