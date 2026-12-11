/**
 * CYCLICAL OMEGA's arms, clusters and gaps (layout.ts, OMEGA GRAND part 5). Held:
 *   1. the same seed, the same map; the input never written;
 *   2. over 200 seeds the shares of spirals' arms: two arms about 60%, three about 15%, two from a bar about 25% (each within 5 points);
 *      the pitch 14 to 24 degrees, the turn all round; a dwarf and a giant keep today's;
 *   3. nearest-neighbour distances in a spiral: the widest tenth at least 4 times the narrowest tenth (the 90th percentile over the 10th);
 *   4. each arm has at least 4 reaches of 400 or more with no system, between systems on it;
 *   5. none nearer than the least apart (140, or 2.5 times the widest reach); the court on its ring; none inside the gulf;
 *   6. the systems lie on the arms: nine in ten of a spiral's cluster and fringe suns are within 450 units of an arm's curve,
 *      and a bar's systems in the bulge are stretched along it;
 *   7. a giant has 5 to 9 balls: at least a third of its systems have 5 neighbours within 300.
 * LAYOUT_SRC names another source to test (Temp/mutate-cyclical-arms.cjs plants). Run: node Temp/check-cyclical-arms.cjs
 */
const assert = require('node:assert/strict');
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
const SEEDS = 200;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const ORIGIN = { x: 0, y: 0, z: 0 };
const pct = (sorted, q) => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * q))];
const TAU = Math.PI * 2;

// 2. arms
let two = 0, three = 0, bar = 0;
for (let seed = 1; seed <= SEEDS; seed += 1) {
  const a = L.armsOf('spiral', seed);
  assert.ok(a.pitch >= 14 && a.pitch <= 24, `pitch 14 to 24 (${a.pitch})`);
  assert.ok(a.turn >= 0 && a.turn < TAU, 'turn in a circle');
  if (a.bar > 0) { bar += 1; assert.equal(a.arms, 2, 'a bar has two arms'); assert.equal(a.bar, 0.3, 'bar 0.3 of the radius'); }
  else if (a.arms === 3) three += 1;
  else { two += 1; assert.equal(a.arms, 2); }
  assert.deepEqual(L.armsOf('spiral', seed), a, 'same seed, same arms');
  // arms spring from the bar's ends (at the bar's length along its angle), or from 400 with no bar
  for (let k = 0; k < a.arms; k += 1) {
    const from = a.bar > 0 ? a.bar * 2200 : 400;
    const want = a.turn + (k * TAU) / a.arms;
    const got = L.armAngle(a, k, from, 1);
    assert.ok(Math.abs(Math.sin(got - want)) < 1e-9 && Math.cos(got - want) > 0, `arm ${k} starts at ${from} on the ${a.bar > 0 ? "bar's end" : 'turn'} (seed ${seed})`);
  }
  assert.ok(L.armAngle(a, 0, 1100, 1) > L.armAngle(a, 0, 700, 1), 'an arm winds outward');
  for (const kind of ['dwarf', 'giant']) assert.deepEqual(L.armsOf(kind, seed), { arms: 2, pitch: 18, bar: 0, turn: 0 }, `${kind} keeps today's`);
}
assert.ok(Math.abs(two / SEEDS - 0.6) <= 0.05, `two arms 60% (${two / SEEDS})`);
assert.ok(Math.abs(three / SEEDS - 0.15) <= 0.05, `three arms 15% (${three / SEEDS})`);
assert.ok(Math.abs(bar / SEEDS - 0.25) <= 0.05, `a bar 25% (${bar / SEEDS})`);

let ratioLeast = Infinity, reachLeast = Infinity, onArmLeast = 1, barStretch = [];
for (let seed = 1; seed <= SEEDS; seed += 1) {
  const lay = L.layoutGalaxy('spiral', seed, input);
  const tag = `spiral ${seed}`;
  const sys = lay.systems;
  assert.equal(sys.length, 224);
  // 1
  if (seed <= 20) assert.equal(JSON.stringify(L.layoutGalaxy('spiral', seed, input).systems.map((s) => [s.x, s.y, s.z])), JSON.stringify(sys.map((s) => [s.x, s.y, s.z])), `${tag}: same seed, same map`);
  // 5
  let least = Infinity;
  const nn = new Array(sys.length).fill(Infinity);
  for (let i = 0; i < sys.length; i += 1) for (let j = i + 1; j < sys.length; j += 1) {
    const d = dist(sys[i], sys[j]);
    least = Math.min(least, d);
    nn[i] = Math.min(nn[i], d);
    nn[j] = Math.min(nn[j], d);
  }
  assert.ok(lay.minApart >= 140, `${tag}: the least apart is at least 140`);
  assert.ok(least >= lay.minApart - 1e-6, `${tag}: none nearer than ${lay.minApart} (${least.toFixed(1)})`);
  for (const s of sys) assert.ok(dist(s, ORIGIN) >= lay.gulf - 1e-6, `${tag}: none inside the gulf`);
  for (const i of lay.court) assert.ok(Math.abs(dist(sys[i], ORIGIN) - lay.gulf) < 1e-6, `${tag}: the court whole, on its ring`);
  // 3
  const sorted = nn.slice().sort((a, b) => a - b);
  const ratio = pct(sorted, 0.9) / pct(sorted, 0.1);
  ratioLeast = Math.min(ratioLeast, ratio);
  assert.ok(ratio >= 4, `${tag}: widest tenth of nearest-neighbour distances at least 4 times the narrowest (${ratio.toFixed(2)})`);
  // 4
  for (let k = 0; k < lay.arms.arms; k += 1) {
    // Each system's place ALONG its arm: the radius of the point on the arm's curve nearest it (a flat arm is nearly tangent, so
    // sorting by the system's own radius would mix knots side by side).
    const curve = [];
    for (let rr = 400; rr <= 3200; rr += 8) curve.push({ r: rr, x: rr * Math.cos(L.armAngle(lay.arms, k, rr, 1)), z: rr * Math.sin(L.armAngle(lay.arms, k, rr, 1)) });
    const along = (s) => {
      let best = Infinity, at = 0;
      for (const c of curve) {
        const d = (c.x - s.x) ** 2 + (c.z - s.z) ** 2;
        if (d < best) { best = d; at = c.r; }
      }
      return at;
    };
    const onArm = [];
    for (let i = 0; i < sys.length; i += 1) if (lay.armOf[i] === k && (lay.roles[i] === 1 || lay.roles[i] === 2)) onArm.push({ s: sys[i], at: along(sys[i]) });
    onArm.sort((a, b) => a.at - b.at);
    const ordered = onArm.map((o) => o.s);
    onArm.length = 0;
    for (const s of ordered) onArm.push(s);
    let reaches = 0;
    for (let i = 1; i < onArm.length; i += 1) if (dist(onArm[i - 1], onArm[i]) >= 400) reaches += 1;
    reachLeast = Math.min(reachLeast, reaches);
    assert.ok(reaches >= 4, `${tag}: arm ${k} has at least 4 reaches of 400 (${reaches})`);
  }
  // 6
  let near = 0, total = 0;
  for (let i = 0; i < sys.length; i += 1) {
    if (lay.roles[i] !== 1 && lay.roles[i] !== 2) continue;
    // within 450 units of an arm's curve (a knot is about 400 across: its middle is on the arm, its edge not far off)
    let best = Infinity;
    for (let k = 0; k < lay.arms.arms; k += 1) {
      for (let rr = 400; rr <= 3200; rr += 10) {
        const ang = L.armAngle(lay.arms, k, rr, 1);
        best = Math.min(best, Math.hypot(rr * Math.cos(ang) - sys[i].x, rr * Math.sin(ang) - sys[i].z));
      }
    }
    total += 1;
    if (best <= 450) near += 1;
  }
  onArmLeast = Math.min(onArmLeast, total === 0 ? 1 : near / total);
  assert.ok(total === 0 || near / total >= 0.9, `${tag}: nine in ten of the arm's suns lie on an arm (${near}/${total})`);
  // the loners lie between the arms: half way round from the nearest arm, give or take (median within 0.3 of the spacing)
  const offs = [];
  for (let i = 0; i < sys.length; i += 1) {
    if (lay.roles[i] !== 3) continue;
    const r = Math.hypot(sys[i].x, sys[i].z);
    const a = Math.atan2(sys[i].z, sys[i].x);
    let best = Infinity;
    // the angle from each arm's angle at this radius, 0 to PI; half way between two arms is PI / arms from the nearest
    for (let k = 0; k < lay.arms.arms; k += 1) best = Math.min(best, Math.abs((((((a - L.armAngle(lay.arms, k, r, 1)) % TAU) + TAU) % TAU) + Math.PI) % TAU - Math.PI));
    offs.push(Math.abs(best - Math.PI / lay.arms.arms));
  }
  offs.sort((x, y) => x - y);
  assert.ok(offs.length === 0 || offs[Math.floor(offs.length / 2)] <= 0.3 * Math.PI / lay.arms.arms, `${tag}: the loners lie between the arms (median ${offs[Math.floor(offs.length / 2)]})`);
  if (lay.arms.bar > 0) {
    // the bulge's systems: spread along the bar's angle more than across it
    let along = 0, across = 0;
    const c = Math.cos(lay.arms.turn), s = Math.sin(lay.arms.turn);
    for (let i = 0; i < sys.length; i += 1) if (lay.roles[i] === 4) { along += Math.abs(sys[i].x * c + sys[i].z * s); across += Math.abs(-sys[i].x * s + sys[i].z * c); }
    barStretch.push(along / Math.max(1, across));
  }
}
if (barStretch.length > 0) {
  barStretch.sort((a, b) => a - b);
  assert.ok(barStretch[Math.floor(barStretch.length / 2)] >= 1.5, `a bar's bulge systems lie along it (median ${barStretch[Math.floor(barStretch.length / 2)].toFixed(2)})`);
}

// 7. giants' balls
for (let seed = 1; seed <= 40; seed += 1) {
  const lay = L.layoutGalaxy('giant', seed, input);
  const sys = lay.systems;
  let crowded = 0;
  for (const a of sys) {
    let n = 0;
    for (const b of sys) if (a !== b && dist(a, b) < 300) n += 1;
    if (n >= 5) crowded += 1;
  }
  assert.ok(crowded / sys.length >= 0.33, `giant ${seed}: at least a third of its suns sit in balls (${crowded}/${sys.length})`);
  assert.equal(lay.roles.filter((r) => r === 5).length, Math.round((320 - 6) * 0.4), `giant ${seed}: 40% in balls`);
}
assert.equal(JSON.stringify(input), before, 'the input systems are unchanged');
console.log(`check-cyclical-arms: OK (200 spirals: arm shares ${two / SEEDS}/${three / SEEDS}/${bar / SEEDS}, nearest-neighbour ratio at least ${ratioLeast.toFixed(2)}, reaches per arm at least ${reachLeast}, on-arm share at least ${onArmLeast.toFixed(2)})`);
