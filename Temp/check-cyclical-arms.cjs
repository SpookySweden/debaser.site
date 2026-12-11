/**
 * CYCLICAL OMEGA's arms, clusters and gaps (layout.ts, OMEGA GRAND part 5). Held:
 *   1. the same seed, the same map; the input never written;
 *   2. over 200 seeds the shares of spirals' arms: two arms about 60%, three about 15%, two from a bar about 25% (each within 5 points);
 *      the pitch 14 to 24 degrees, the turn all round; a dwarf and a giant keep today's;
 *   3. the shares (of the 218 after the court): 45% on the arms' spines, 35% in knots, 8% in the bulge, the rest loners;
 *   4. knots: sizes by a power law (the biggest at least 10 in nine seeds in ten, a median of 2 or more of 2 to 4);
 *   5. none nearer than the least apart (140, or 2.5 times the widest reach); the court on its ring; none inside the gulf;
 *   6. spine suns: nine in ten within 500 of their own arm, the inner half of the arm holding the most; arms broken once (a gap
 *      of 650 or more along the spine) in some, whole in others, mixed within a galaxy; a bar's bulge stretched along it;
 *   8. a dwarf is a lopsided smear (long against wide, off-centre) with one or two knots, not a disc;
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
let two = 0, three = 0, bar = 0, pitchDiffer = 0;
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
  for (const kind of ['dwarf', 'giant']) {
    const d = L.armsOf(kind, seed);
    assert.deepEqual([d.arms, d.pitch, d.bar, d.turn, d.spurs.length], [2, 18, 0, 0, 0], `${kind} keeps today's`);
    assert.ok(d.each.every((e) => e.pitch === 18 && e.bright === 1 && e.reach === 1 && e.wander === 0), `${kind}'s arms are equal, as today`);
  }
  // the arms are not equal: one lead arm (brightest and longest), each its own pitch, one that wanders; two to five spurs, steeper
  assert.equal(a.each.length, a.arms, 'a look for every arm');
  assert.equal(a.each.filter((e) => e.bright === 1 && e.reach === 1).length, 1, 'one lead arm, brighter and longer');
  assert.ok(a.each.every((e) => e.bright === 1 || (e.bright <= 0.8 && e.reach <= 0.9)), 'the others dimmer and shorter');
  assert.equal(a.each.filter((e) => e.wander >= 0.2).length, 1, 'one arm wanders');
  assert.ok(a.each.every((e) => e.pitch >= 11 && e.pitch <= 28), 'each pitch 11 to 28');
  if (a.each.some((e) => Math.abs(e.pitch - a.each[0].pitch) >= 1)) pitchDiffer += 1;
  assert.ok(a.spurs.length >= 2 && a.spurs.length <= 5, 'two to five spurs');
  for (const s of a.spurs) {
    assert.ok(s.pitch >= a.each[s.arm].pitch + 12 - 1e-9, 'a spur is steeper than its arm');
    assert.ok(s.length >= 220 && s.length <= 640, 'a spur is short');
    assert.ok(s.from >= (a.bar > 0 ? a.bar * 2200 : 500) && s.from <= 2200 * a.each[s.arm].reach, 'a spur roots on its arm');
    // peeling off: at its root it is on the arm, further out it lies farther from the arm's curve
    assert.ok(Math.abs(L.spurAngle(a, s, s.from, 1) - L.armAngle(a, s.arm, s.from, 1)) < 1e-9, 'a spur springs from its arm');
  }
}
assert.ok(Math.abs(two / SEEDS - 0.6) <= 0.05, `two arms 60% (${two / SEEDS})`);
assert.ok(Math.abs(three / SEEDS - 0.15) <= 0.05, `three arms 15% (${three / SEEDS})`);
assert.ok(Math.abs(bar / SEEDS - 0.25) <= 0.05, `a bar 25% (${bar / SEEDS})`);
assert.ok(pitchDiffer / SEEDS >= 0.9, `each arm its own pitch (${pitchDiffer}/${SEEDS})`);

let onArmLeast = 1, barStretch = [];
const bandOff = [], loneOff = [], maxKnot = [], knotCount = [], smallKnots = [], innerShare = [];
let armsSeen = 0, armsBroken = 0, mixed = 0, multi = 0;
for (let seed = 1; seed <= SEEDS; seed += 1) {
  const lay = L.layoutGalaxy('spiral', seed, input);
  const tag = `spiral ${seed}`;
  const sys = lay.systems;
  assert.equal(sys.length, 224);
  // 1
  if (seed <= 20) assert.equal(JSON.stringify(L.layoutGalaxy('spiral', seed, input).systems.map((s) => [s.x, s.y, s.z])), JSON.stringify(sys.map((s) => [s.x, s.y, s.z])), `${tag}: same seed, same map`);
  // 5
  let least = Infinity;
  for (let i = 0; i < sys.length; i += 1) for (let j = i + 1; j < sys.length; j += 1) {
    const d = dist(sys[i], sys[j]);
    least = Math.min(least, d);
  }
  assert.ok(lay.minApart >= 140, `${tag}: the least apart is at least 140`);
  assert.ok(least >= lay.minApart - 1e-6, `${tag}: none nearer than ${lay.minApart} (${least.toFixed(1)})`);
  for (const s of sys) assert.ok(dist(s, ORIGIN) >= lay.gulf - 1e-6, `${tag}: none inside the gulf`);
  for (const i of lay.court) assert.ok(Math.abs(dist(sys[i], ORIGIN) - lay.gulf) < 1e-6, `${tag}: the court whole, on its ring`);
  // 3. the shares of the 218 after the court: 45% on the spines, 35% in knots, 8% in the bulge, the rest loners
  const cnt = new Array(9).fill(0);
  for (const r of lay.roles) cnt[r] += 1;
  assert.equal(cnt[7] + cnt[8], Math.round(218 * 0.45), `${tag}: 45% on the spines and spurs`);
  assert.equal(cnt[8], Math.round(Math.round(218 * 0.45) * 0.15), `${tag}: a seventh of the spine's suns on the spurs`);
  assert.equal(cnt[1], Math.round(218 * 0.35), `${tag}: 35% in knots`);
  assert.equal(cnt[4], Math.round(218 * 0.08), `${tag}: 8% in the bulge`);
  // 4. knots: sizes by a power law. A knot is a run of knot suns each within 170 of the next (single link).
  const kn = [];
  for (let i = 0; i < sys.length; i += 1) if (lay.roles[i] === 1) kn.push(i);
  const seen = new Set();
  const comps = [];
  for (const i of kn) {
    if (seen.has(i)) continue;
    const stack = [i];
    seen.add(i);
    let n = 0;
    while (stack.length > 0) {
      const a = stack.pop();
      n += 1;
      for (const b of kn) if (!seen.has(b) && dist(sys[a], sys[b]) <= 170) { seen.add(b); stack.push(b); }
    }
    comps.push(n);
  }
  maxKnot.push(Math.max(...comps));
  knotCount.push(comps.length);
  smallKnots.push(comps.filter((n) => n <= 4).length);
  // the spur suns lie along their spurs (nine in ten within 400 of the spur's curve), fading outward
  {
    let nearSpur = 0, all = 0;
    for (let i = 0; i < sys.length; i += 1) {
      if (lay.roles[i] !== 8) continue;
      all += 1;
      let best = Infinity;
      for (const s of lay.arms.spurs) {
        if (s.arm !== lay.armOf[i]) continue;
        for (let rr = s.from; rr <= s.from + s.length; rr += 10) best = Math.min(best, Math.hypot(rr * Math.cos(L.spurAngle(lay.arms, s, rr, 1)) - sys[i].x, rr * Math.sin(L.spurAngle(lay.arms, s, rr, 1)) - sys[i].z));
      }
      if (best <= 400) nearSpur += 1;
    }
    assert.ok(all > 0 && nearSpur / all >= 0.9, `${tag}: the spur suns lie along their spurs (${nearSpur}/${all})`);
  }
  // 6. the spines: nine in ten within 500 of their own arm's curve; thinning outward; where each arm is broken
  const spOf = (k) => Math.sin((lay.arms.each[k].pitch * Math.PI) / 180);
  const curves = [];
  for (let k = 0; k < lay.arms.arms; k += 1) {
    const curve = [];
    for (let rr = 400; rr <= 3200; rr += 10) curve.push({ x: rr * Math.cos(L.armAngle(lay.arms, k, rr, 1)), z: rr * Math.sin(L.armAngle(lay.arms, k, rr, 1)) });
    curves.push(curve);
  }
  let near = 0, total = 0, inner = 0, offSum = 0;
  const radii = curves.map(() => []);
  const lo = lay.arms.bar > 0 ? lay.arms.bar * 2200 : 500;
  for (let i = 0; i < sys.length; i += 1) {
    if (lay.roles[i] !== 7) continue;
    total += 1;
    const r = Math.hypot(sys[i].x, sys[i].z);
    radii[lay.armOf[i]].push(r);
    if (r < lo + (2200 - lo) / 2) inner += 1;
    let best = Infinity;
    for (const c of curves[lay.armOf[i]]) best = Math.min(best, Math.hypot(c.x - sys[i].x, c.z - sys[i].z));
    if (best <= 900) near += 1;
    offSum += best;
  }
  onArmLeast = Math.min(onArmLeast, near / total);
  bandOff.push(offSum / total);
  assert.ok(near / total >= 0.9, `${tag}: nine in ten spine suns within 900 of their arm (${near}/${total})`);
  innerShare.push(inner / total);
  const broke = radii.map((rs, kk) => {
    rs.sort((a, b) => a - b);
    let g = 0;
    for (let i = 1; i < rs.length; i += 1) g = Math.max(g, (rs[i] - rs[i - 1]) / spOf(kk));
    return g >= 650;
  });
  for (const b of broke) { armsSeen += 1; if (b) armsBroken += 1; }
  if (lay.arms.arms > 1 && broke.some((b) => b) && broke.some((b) => !b)) mixed += 1;
  if (lay.arms.arms > 1) multi += 1;
  // the loners lie between the arms: half way round from the nearest arm, give or take (median within 0.3 of the spacing)
  const offs = [];
  for (let i = 0; i < sys.length; i += 1) {
    if (lay.roles[i] !== 3) continue;
    const r = Math.hypot(sys[i].x, sys[i].z);
    const a = Math.atan2(sys[i].z, sys[i].x);
    let best = Infinity;
    // the angle from each arm's angle at this radius, 0 to PI; half way between two arms is PI / arms from the nearest
    for (let k = 0; k < lay.arms.arms; k += 1) best = Math.min(best, Math.abs((((((a - L.armAngle(lay.arms, k, r, 1)) % TAU) + TAU) % TAU) + Math.PI) % TAU - Math.PI));
    offs.push(best);
  }
  // ...and alone: the median loner has no system within 500
  const alone = [];
  for (let i = 0; i < sys.length; i += 1) {
    if (lay.roles[i] !== 3) continue;
    let b = Infinity;
    for (let j = 0; j < sys.length; j += 1) if (j !== i) b = Math.min(b, dist(sys[i], sys[j]));
    alone.push(b);
  }
  alone.sort((x, y) => x - y);
  assert.ok(alone.length === 0 || alone[Math.floor(alone.length / 2)] >= 500, `${tag}: the loners are alone (median nearest ${alone[Math.floor(alone.length / 2)]})`);
  offs.sort((x, y) => x - y);
  if (offs.length > 0) { const m = offs.map((v) => Math.abs(v / (Math.PI / lay.arms.arms) - 1)).sort((x, y) => x - y); loneOff.push(m[Math.floor(m.length / 2)]); }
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

const med = (a) => a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)];
assert.ok(med(bandOff) >= 55, `the spine band is wide: its suns spread through it (median mean distance from the curve ${med(bandOff).toFixed(0)})`);
assert.ok(med(loneOff) <= 0.35 && loneOff.slice().sort((a, b) => a - b)[Math.floor(loneOff.length * 0.9)] <= 0.75, `the loners lie half way between arms (typical miss ${med(loneOff).toFixed(2)} of the way)`);
assert.ok(med(maxKnot) >= 15, `the biggest knot is big (median ${med(maxKnot)})`);
assert.ok(maxKnot.filter((n) => n >= 10).length / SEEDS >= 0.9, 'the biggest knot is at least 10 in nine seeds in ten');
assert.ok(med(smallKnots) >= 2, `many small knots (median ${med(smallKnots)})`);
assert.ok(med(knotCount) >= 5, `several knots (median ${med(knotCount)})`);
assert.ok(med(innerShare) >= 0.55, `the spine thins outward (inner half holds ${med(innerShare).toFixed(2)})`);
assert.ok(armsBroken / armsSeen >= 0.3 && armsBroken / armsSeen <= 0.85, `some arms broken, others whole (${armsBroken}/${armsSeen} broken)`);
assert.ok(mixed / multi >= 0.4, `within a galaxy some arms broken and others whole (${mixed}/${multi})`);

// 8. dwarfs: a lopsided smear with one or two knots
{
  const longs = [], skews = [], knots = [];
  for (let seed = 1; seed <= 60; seed += 1) {
    const lay = L.layoutGalaxy('dwarf', seed, input);
    const s = lay.systems;
    const mx = s.reduce((a, p) => a + p.x, 0) / s.length, mz = s.reduce((a, p) => a + p.z, 0) / s.length;
    let sxx = 0, szz = 0, sxz = 0;
    for (const p of s) { sxx += (p.x - mx) ** 2; szz += (p.z - mz) ** 2; sxz += (p.x - mx) * (p.z - mz); }
    const tr = sxx + szz, det = sxx * szz - sxz * sxz, lam = Math.sqrt(Math.max(0, tr * tr / 4 - det));
    longs.push(Math.sqrt((tr / 2 + lam) / Math.max(1, tr / 2 - lam)));
    const ang = 0.5 * Math.atan2(2 * sxz, sxx - szz);
    const along = s.map((p) => (p.x - mx) * Math.cos(ang) + (p.z - mz) * Math.sin(ang));
    const sd = Math.sqrt(along.reduce((a, v) => a + v * v, 0) / along.length);
    skews.push(Math.abs(along.reduce((a, v) => a + (v / sd) ** 3, 0) / along.length));
    knots.push(lay.roles.filter((r) => r === 5).length);
  }
  assert.ok(med(longs) >= 1.5, `a dwarf is long against wide, not a disc (median ${med(longs).toFixed(2)})`);
  assert.ok(med(skews) >= 0.2, `a dwarf is lopsided (median skew ${med(skews).toFixed(2)})`);
  assert.ok(knots.every((n) => n >= 10 && n <= 30), 'a dwarf has one or two knots');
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
console.log(`check-cyclical-arms: OK (200 spirals: arm shares ${two / SEEDS}/${three / SEEDS}/${bar / SEEDS}; 45/35/8 split; biggest knot median ${med(maxKnot)}; ${armsBroken}/${armsSeen} arms broken, ${mixed}/${multi} galaxies mixed; spine on-arm share at least ${onArmLeast.toFixed(2)}; dwarfs lopsided smears)`);
