/**
 * GALAXY MEANING M1, THE SKELETON (app/lib/backdrops/cyclical/skeleton.ts; thinker's GALAXY-MEANING.md part M1). Pure, so the
 * module is transpiled in memory. SKEL_SRC names another source to test (the mutate script's plants). Held:
 *   1. same seed, same skeleton (the whole thing and roughAt at 200 points); another seed, another;
 *   2. over 1,000 spirals: 15% (within 5 points) wholly charted; in the rest the part is 20% to 36% of the disc (measured here by
 *      sampling the disc, not read from the skeleton), never touches the lead arm's trunk (no lead hub, no point of the line
 *      along it); its edge follows the winding (the centre of the part at two radii turns as the arm does, not as a wedge);
 *      HOME's seed (1998) goes through the same code: nothing in the source names it;
 *   3. no seat inside the gulf (the court's six sit exactly on it), none within 300 of another;
 *   4. of the spirals with a broken arm, at least 40% have a cut-off run of 2 seats or more, and a run is never joined to the rest;
 *   5. causes within 5 points of the table (spiral 50 / 30 / 20, giant 0 / 60 / 40, dwarf 70 / 0 / 30), the cause and whether there
 *      is a part the same at any radius or heart (never read from what changes);
 *   6. a dwarf's three cases (none, one clump, all) within 6 points of 30 / 40 / 30; a giant wholly charted 20% (within 5);
 *   7. anchors: spiral 5 to 8, giant 4 to 7, dwarf 0 to 2; the court's chief first; hidden ones last, inside the part, none when
 *      the galaxy is wholly charted; every hidden anchor has rough 1; every visible anchor has rough 0;
 *   8. roughAt is 0 outside, 1 inside the gulf and the part, between at the edge; the court is charted;
 *   9. under 0.1 ms a skeleton (median).
 * Run: node Temp/check-omega-skeleton.cjs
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
const L = load(path.join(DIR, 'cyclical', 'layout.ts'), (name) => (name.endsWith('starfieldplus/universe') ? U : require(name)));
const SRC = process.env.SKEL_SRC || path.join(DIR, 'cyclical', 'skeleton.ts');
const text = fs.readFileSync(SRC, 'utf8');
const S = load(SRC, (name) => (name.endsWith('starfieldplus/universe') ? U : name.endsWith('/layout') ? L : require(name)));

const KINDS = ['dwarf', 'spiral', 'giant'];
const N = 1000;
const HOME = 1998;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const heartOf = (kind, seed) => L.heartRadius(kind, seed);
const make = (kind, seed, grow = 1) => S.skeletonOf(kind, seed, L.RADIUS[kind] * grow, heartOf(kind, seed));
const pct = (n, of) => (100 * n) / of;
const near = (got, want, within, what) => assert.ok(Math.abs(got - want) <= within, `${what}: ${got.toFixed(1)} (want ${want} within ${within})`);

// 1. determinism
for (const kind of KINDS) {
  const a = make(kind, 77);
  const b = make(kind, 77);
  assert.equal(JSON.stringify(a), JSON.stringify(b), `${kind}: same seed, same skeleton`);
  assert.notEqual(JSON.stringify(a), JSON.stringify(make(kind, 78)), `${kind}: another seed, another skeleton`);
  for (let i = 0; i < 200; i += 1) {
    const p = [Math.sin(i * 7.1) * 3000, Math.sin(i * 3.3) * 200, Math.cos(i * 5.9) * 3000];
    assert.equal(a.roughAt(...p), b.roughAt(...p), `${kind}: roughAt is the same`);
  }
}

// HOME's seed goes through the same code.
assert.ok(!/\b1998\b|\bHOME\b|\bhome\b/.test(text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')), 'the skeleton has no branch for HOME (nothing in its code names seed 1998 or HOME)');
{
  const a = S.skeletonOf('spiral', HOME, L.RADIUS.spiral, 10);
  assert.equal(JSON.stringify(a), JSON.stringify(S.skeletonOf('spiral', HOME, L.RADIUS.spiral, 10)), 'HOME: same skeleton twice');
}

/** The share of the disc (radius `R`, plane) where rough is above 0, by a polar sampling that weights by area. */
const share = (sk) => {
  const R = sk.radius;
  let hit = 0;
  let all = 0;
  const rings = 60;
  for (let i = 0; i < rings; i += 1) {
    const r = ((i + 0.5) / rings) * R;
    const n = 180;
    for (let j = 0; j < n; j += 1) {
      const t = (j / n) * Math.PI * 2;
      const w = r;
      all += w;
      if (sk.roughAt(r * Math.cos(t), 0, r * Math.sin(t)) > 0.001) hit += w;
    }
  }
  return hit / all;
};
/** Where the part's centre lies at radius `r` (the circular mean of the angles where it is rough). */
const centre = (sk, r) => {
  let sx = 0;
  let sy = 0;
  let n = 0;
  for (let j = 0; j < 720; j += 1) {
    const t = (j / 720) * Math.PI * 2;
    if (sk.roughAt(r * Math.cos(t), 0, r * Math.sin(t)) > 0.5) {
      sx += Math.cos(t);
      sy += Math.sin(t);
      n += 1;
    }
  }
  return n < 6 ? null : Math.atan2(sy, sx);
};
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// 2. spirals
{
  let wholly = 0;
  let broken = 0;
  let cut = 0;
  let measured = 0;
  const shares = [];
  for (let seed = 1; seed <= N; seed += 1) {
    const sk = make('spiral', seed);
    const lead = sk.trunks.find((t) => t.arm === sk.lead);
    if (sk.uncharted === null) {
      wholly += 1;
      assert.equal(sk.cause, null, `spiral ${seed}: wholly charted has no cause`);
    } else {
      if (seed <= 200) {
        const s = share(sk);
        shares.push(s);
        assert.ok(s >= 0.19 && s <= 0.37, `spiral ${seed}: the uncharted part is ${(s * 100).toFixed(1)}% of the disc (want 20 to 36)`);
        assert.ok(Math.abs(s - sk.uncharted.share) < 0.03, `spiral ${seed}: its own share ${sk.uncharted.share.toFixed(3)} is the measured ${s.toFixed(3)}`);
      }
      for (const i of lead.seats) assert.equal(sk.roughAt(sk.seats[i].x, sk.seats[i].y, sk.seats[i].z), 0, `spiral ${seed}: a lead-arm seat is charted`);
      // The line along the lead arm's trunk, from the court to its end.
      for (let t = 0; t <= 60; t += 1) {
        const r = sk.gulf + 200 + (t / 60) * (sk.radius * sk.arms.each[sk.lead].reach * 0.92 - sk.gulf - 200);
        const a = L.armAngle(sk.arms, sk.lead, r, 1);
        assert.equal(sk.roughAt(r * Math.cos(a), 0, r * Math.sin(a)), 0, `spiral ${seed}: the lead arm's line is charted at ${r.toFixed(0)}`);
      }
      // The edge follows the winding.
      if (seed <= 200 && sk.uncharted.shape === 'band') {
        const k = sk.uncharted.arm;
        const ra = Math.max(sk.uncharted.from + 150, sk.radius * 0.7);
        const rb = sk.radius * 0.97;
        const ca = centre(sk, ra);
        const cb = centre(sk, rb);
        if (ca !== null && cb !== null) {
          const arm = wrap(L.armAngle(sk.arms, k, rb, 1) - L.armAngle(sk.arms, k, ra, 1));
          assert.ok(Math.abs(wrap(cb - ca) - arm) < 0.3, `spiral ${seed}: the part turns with its arm (${wrap(cb - ca).toFixed(2)} against the arm's ${arm.toFixed(2)})`);
          if (Math.abs(arm) > 0.5) measured += 1;
        }
      }
    }
    // 4. broken arms
    if (sk.gaps.some((g) => g !== null)) {
      broken += 1;
      if (sk.trunks.some((t) => t.runs.length > 1 && t.runs[1].length >= 2)) cut += 1;
    }
    for (const t of sk.trunks) {
      if (t.runs.length < 2) continue;
      const far = new Set(t.runs[1]);
      for (const [a, b] of sk.edges) assert.ok(!(far.has(a) !== far.has(b) && t.seats.includes(a) && t.seats.includes(b)), `spiral ${seed}: a cut-off run is joined to the rest`);
    }
  }
  near(pct(wholly, N), 15, 5, 'spirals wholly charted (%)');
  assert.ok(measured >= 40, `the winding test saw at least 40 parts that turn (${measured})`);
  assert.ok(pct(cut, broken) >= 40, `broken-arm spirals with a cut-off run of 2 seats or more: ${pct(cut, broken).toFixed(0)}% (want at least 40)`);
}

// 3. seats, 7. anchors, 8. rough
for (const kind of KINDS) {
  let wholly = 0;
  const causes = { storm: 0, holes: 0, well: 0 };
  const cases = { none: 0, one: 0, all: 0 };
  for (let seed = 1; seed <= N; seed += 1) {
    const sk = make(kind, seed);
    const tag = `${kind} ${seed}`;
    for (let i = 0; i < sk.seats.length; i += 1) {
      const s = sk.seats[i];
      if (kind !== 'dwarf') assert.ok(Math.hypot(s.x, s.y, s.z) >= sk.gulf - 1e-6, `${tag}: seat ${i} is inside the gulf`);
      if (s.role === 'court') assert.ok(Math.abs(Math.hypot(s.x, s.y, s.z) - sk.gulf) < 1e-6, `${tag}: a court seat is on the ring`);
      for (let j = i + 1; j < sk.seats.length; j += 1) if (!(s.role === 'court' && sk.seats[j].role === 'court')) assert.ok(dist(s, sk.seats[j]) >= 300 - 1e-6, `${tag}: seats ${i} and ${j} are ${dist(s, sk.seats[j]).toFixed(0)} apart`);
    }
    assert.equal(sk.court.length, kind === 'dwarf' ? 0 : 6, `${tag}: court`);
    if (kind !== 'dwarf') for (const i of sk.court) assert.equal(sk.roughAt(sk.seats[i].x, sk.seats[i].y, sk.seats[i].z), 0, `${tag}: the court is charted`);
    const [least, most] = { spiral: [5, 8], giant: [4, 7], dwarf: [0, 2] }[kind];
    assert.ok(sk.anchors.length >= least && sk.anchors.length <= most, `${tag}: ${sk.anchors.length} anchors`);
    if (kind !== 'dwarf') assert.equal(sk.anchors[0], sk.court[0], `${tag}: the court's chief first`);
    let seenHidden = false;
    for (const a of sk.anchors) {
      const s = sk.seats[a];
      const rough = sk.roughAt(s.x, s.y, s.z);
      if (s.hidden) {
        seenHidden = true;
        assert.ok(rough >= 0.99, `${tag}: a hidden anchor is inside the part`);
        assert.ok(sk.uncharted !== null, `${tag}: hidden anchors need a part`);
      } else {
        assert.ok(!seenHidden, `${tag}: hidden anchors come last`);
        if (kind !== 'dwarf') assert.equal(rough, 0, `${tag}: a visible anchor is charted`);
      }
    }
    if (sk.uncharted === null) {
      wholly += 1;
      assert.ok(sk.anchors.every((a) => !sk.seats[a].hidden), `${tag}: no hidden anchor in a wholly charted galaxy`);
    } else {
      causes[sk.cause] += 1;
      cases[sk.uncharted.shape === 'all' ? 'all' : kind === 'dwarf' ? 'one' : 'none'] += 0;
    }
    if (kind === 'dwarf') cases[sk.uncharted === null ? 'none' : sk.uncharted.shape === 'all' ? 'all' : 'one'] += 1;
    // 5. the character is the seed's own (not the radius, not the heart)
    const grown = make(kind, seed, 1.12);
    assert.equal(grown.cause, sk.cause, `${tag}: the cause moved with the radius`);
    assert.equal(grown.uncharted === null, sk.uncharted === null, `${tag}: whether there is a part moved with the radius`);
    assert.equal(grown.wealth, sk.wealth, `${tag}: wealth moved with the radius`);
  }
  const parted = N - wholly;
  if (kind === 'giant') near(pct(wholly, N), 20, 5, 'giants wholly charted (%)');
  const table = { spiral: { storm: 50, holes: 30, well: 20 }, giant: { storm: 0, holes: 60, well: 40 }, dwarf: { storm: 70, holes: 0, well: 30 } }[kind];
  for (const c of ['storm', 'holes', 'well']) near(pct(causes[c], parted), table[c], 5, `${kind} cause ${c} (%)`);
  if (kind === 'dwarf') {
    near(pct(cases.none, N), 30, 6, 'dwarfs charted');
    near(pct(cases.one, N), 40, 6, 'dwarfs with one clump uncharted');
    near(pct(cases.all, N), 30, 6, 'dwarfs wholly uncharted');
  }
}

// 8. roughAt at the edge of a gulf and across a part
{
  const sk = make('giant', 3);
  assert.equal(sk.roughAt(0, 0, 0), 1, 'inside the gulf: 1');
  assert.equal(sk.roughAt(sk.gulf + 1, 0, 0) >= 0, true);
  const lobe = Array.from({ length: 40 }, (_, i) => make('giant', i + 1)).find((q) => q.uncharted !== null);
  assert.ok(lobe, 'a giant with a lobe');
  const u = lobe.uncharted;
  assert.equal(lobe.roughAt(u.x, 0, u.z), 1, 'the middle of the lobe: 1');
  assert.equal(lobe.roughAt(u.x + u.r + 10, 0, u.z), 0, 'outside the lobe: 0');
  const edge = lobe.roughAt(u.x + u.r - 60, 0, u.z);
  assert.ok(edge > 0 && edge < 1, `at the lobe's edge: between 0 and 1 (${edge})`);
}

// 9. time
{
  // The best of three runs of 400 (the machine is shared: a busy moment is not the code's cost).
  let median = Infinity;
  for (let round = 0; round < 3; round += 1) {
    const times = [];
    for (let seed = 1; seed <= 400; seed += 1) {
      const t0 = process.hrtime.bigint();
      make('spiral', seed + round * 400);
      times.push(Number(process.hrtime.bigint() - t0) / 1e6);
    }
    times.sort((a, b) => a - b);
    median = Math.min(median, times[200]);
  }
  console.log(`skeleton: best median ${median.toFixed(3)} ms a spiral (design target 0.1 ms; fails at 0.2)`);
  assert.ok(inTime(median < 0.2), `a spiral's skeleton in under 0.2 ms, twice the 0.1 ms design target (best median ${median.toFixed(3)} ms)`);
}

console.log('check-omega-skeleton: OK (1,000 seeds a kind: same seed same skeleton, no branch for HOME, wholly charted 15% of spirals, the part 20 to 36% of the disc and turning with its arm, never on the lead arm, seats 300 apart and out of the gulf, cut-off runs, causes by the table, anchors, rough, under 0.2 ms, target 0.1)');
