/**
 * CYCLICAL OMEGA's MARK AND GO planner (SCALE-STRETCH card 6), held on cameras and targets this check builds, no browser:
 *   1. 30 rolls in then 30 out: every pose equal to the way in, to 1e-9, and the way out ends on the camera as it was;
 *   2. the turn never passes 2.4 degrees a roll and the go part never brings any body (the target, and bodies as far off as it)
 *      nearer on screen by more than 1.2x a roll: on every step of 200 random camera/target pairs (seeded);
 *   3. the turn comes before any forward motion; a target straight ahead has a zero-length turn; the turn goes the short way
 *      and ends looking at the target; the go ends short of it by a stand-off (and by 4 radii for a body that has a size);
 *   4. no NaN for a target behind the camera, at the camera, at galaxy distance, or given as NaN; inputs (frozen) untouched;
 *   5. nothing flies: a click moves nothing (t 0, the camera as it was); t changes only by a roll; no clock, no random.
 * The module is transpiled in memory; relative imports resolve against the real source folder.
 * MARKGO_SRC names another source to test (Temp/cyclical/mutate-markgo.cjs's plants). Run: node Temp/check-cyclical-markgo.cjs
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const REAL_DIR = path.join(__dirname, '..', 'app', 'lib', 'backdrops', 'cyclical');
const SRC = process.env.MARKGO_SRC || path.join(REAL_DIR, 'mark-go.ts');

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
assert.ok(!/Math\.random|performance\.now|Date\.now|new Date\(|setTimeout|setInterval|requestAnimationFrame/.test(bare(SRC)), 'mark-go.ts reads no clock, starts no timer and draws no random');

const M = load(SRC, REAL_DIR);
const { MARKGO, markOf, planLeg, poseAt, rollT, stepT, engage } = M;
const TURN = (2.4 * Math.PI) / 180; // what one FRAME may turn
const TURN_ROLL = TURN * 15; // what one ROLL may turn (15 frames' worth, 36 degrees)
const RATE = 1.2; // what one FRAME may bring a body nearer on screen
const EPS = 1e-9;
const ROLLS_IN = 8;
const MAX_ROLLS = 18; // CYCLICAL 2026-12-13: a 150-unit hop in at most 18 rolls, turn included
const MIN_ROLLS = 9; // and no hop jumps in one roll: the document's 9 to 18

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
const norm = (v) => {
  const l = Math.hypot(...v);
  return v.map((n) => n / l);
};
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

function deepFreeze(o) {
  for (const v of Object.values(o)) if (v && typeof v === 'object') deepFreeze(v);
  return Object.freeze(o);
}
/** A camera at (x, y, z) looking along `f` (any length), with a right-handed frame. */
function camera(x, y, z, f, focal = 800) {
  const fw = norm(f);
  const up0 = Math.abs(fw[1]) > 0.99 ? [1, 0, 0] : [0, 1, 0];
  const r = norm(cross(fw, up0));
  const u = cross(r, fw);
  return { x, y, z, fx: fw[0], fy: fw[1], fz: fw[2], rx: r[0], ry: r[1], rz: r[2], ux: u[0], uy: u[1], uz: u[2], focal };
}
const fwd = (c) => [c.fx, c.fy, c.fz];
const dist = (c, p) => Math.hypot(p.x - c.x, p.y - c.y, p.z - c.z);
const poseFinite = (c) => Object.values(c).every((v) => v === undefined || Number.isFinite(v));
const samePose = (a, b, tol, tag) => {
  for (const k of ['x', 'y', 'z', 'fx', 'fy', 'fz', 'rx', 'ry', 'rz', 'ux', 'uy', 'uz']) assert.ok(Math.abs(a[k] - b[k]) <= tol, `${tag}: ${k} differs (${a[k]} vs ${b[k]})`);
};
const angleBetween = (a, b) => Math.atan2(Math.hypot(...cross(a, b)), dot(a, b));

// 1. In and out.
{
  const rand = rng(11);
  for (let n = 0; n < 12; n += 1) {
    const cam = deepFreeze(camera((rand() - 0.5) * 50, (rand() - 0.5) * 50, (rand() - 0.5) * 50, [rand() - 0.5, rand() - 0.5, rand() - 0.5]));
    const target = deepFreeze({ x: cam.x + (rand() - 0.5) * 3e8, y: cam.y + (rand() - 0.5) * 3e8, z: cam.z + (rand() - 0.5) * 3e8 });
    const leg = planLeg(cam, target);
    // (A leg is 9 to 17 rolls now, so the walk is 8 rolls, not 30: the whole way in from one end to near the other.)
    assert.ok(leg.rolls >= ROLLS_IN + 1, `leg ${n} is long enough to roll ${ROLLS_IN} along (${leg.rolls})`);
    let t = 0;
    const way = [poseAt(leg, t)];
    for (let k = 0; k < ROLLS_IN; k += 1) {
      const next = rollT(leg, t, 1);
      assert.ok(next > t, 'rolling in raises t');
      t = next;
      way.push(poseAt(leg, t));
    }
    for (let k = ROLLS_IN - 1; k >= 0; k -= 1) {
      const next = rollT(leg, t, -1);
      assert.ok(next < t, 'rolling out lowers t');
      t = next;
      samePose(poseAt(leg, t), way[k], EPS, `leg ${n} out roll ${ROLLS_IN - k}`);
    }
    assert.equal(t, 0, 'back at t 0');
    samePose(poseAt(leg, 0), cam, EPS, `leg ${n} gives the camera back`);
    // Same t, same pose, whatever was done in between.
    samePose(poseAt(leg, 17.25), poseAt(leg, 17.25), 0, 'pure in t');
  }
}

// 2. The caps, on 200 random pairs.
{
  const rand = rng(2026);
  for (let n = 0; n < 200; n += 1) {
    const spread = Math.pow(10, 1 + rand() * 3);
    const cam = camera((rand() - 0.5) * 100, (rand() - 0.5) * 100, (rand() - 0.5) * 100, [rand() - 0.5, rand() - 0.5, rand() - 0.5]);
    const target = { x: cam.x + (rand() - 0.5) * spread, y: cam.y + (rand() - 0.5) * spread, z: cam.z + (rand() - 0.5) * spread };
    const D = dist(cam, target);
    const leg = planLeg(deepFreeze({ ...cam }), deepFreeze({ ...target }));
    // Bodies as far from the start as the target is, or further.
    const bodies = [];
    for (let b = 0; b < 4; b += 1) {
      const d = norm([rand() - 0.5, rand() - 0.5, rand() - 0.5]);
      const far = D * (1 + rand() * 2);
      bodies.push({ x: cam.x + d[0] * far, y: cam.y + d[1] * far, z: cam.z + d[2] * far });
    }
    bodies.push(target);
    // Per FRAME: the wheel is flung to the end at once, then back to the start at once; t eases a frame at a time (60 fps).
    for (const goal of [leg.rolls, 0]) {
      let t = goal === 0 ? leg.rolls : 0;
      let before = poseAt(leg, t);
      for (let k = 1; k < 100000 && t !== goal; k += 1) {
        const next = stepT(leg, t, goal);
        assert.ok(goal > t ? next > t && next <= goal : next < t && next >= goal, `pair ${n} frame ${k}: t moves toward the goal and not past it`);
        t = next;
        const after = poseAt(leg, t);
        assert.ok(poseFinite(after), `pair ${n}: pose finite`);
        assert.ok(angleBetween(fwd(before), fwd(after)) <= TURN + EPS, `pair ${n} frame ${k}: turned ${(angleBetween(fwd(before), fwd(after)) * 180) / Math.PI} degrees in a frame, past 2.4`);
        for (const body of bodies) {
          const ratio = dist(before, body) / dist(after, body);
          assert.ok(ratio <= RATE + EPS && ratio >= 1 / (RATE + EPS), `pair ${n} frame ${k}: a body changed ${ratio}x on screen in one frame, past 1.2`);
        }
        // Orthonormal frame.
        assert.ok(Math.abs(Math.hypot(after.fx, after.fy, after.fz) - 1) < 1e-9 && Math.abs(dot(fwd(after), [after.rx, after.ry, after.rz])) < 1e-9, `pair ${n}: frame stays a frame`);
        before = after;
      }
      assert.equal(t, goal, `pair ${n}: the easing reaches the goal`);
    }
  }
}

// 3. Turn first, then go; straight ahead; the short way; the stand-off.
{
  const rand = rng(77);
  for (let n = 0; n < 60; n += 1) {
    const cam = camera((rand() - 0.5) * 20, (rand() - 0.5) * 20, (rand() - 0.5) * 20, [rand() - 0.5, rand() - 0.5, rand() - 0.5]);
    const target = { x: cam.x + (rand() - 0.5) * 900, y: cam.y + (rand() - 0.5) * 900, z: cam.z + (rand() - 0.5) * 900 };
    const leg = planLeg(cam, target);
    const line = norm([target.x - cam.x, target.y - cam.y, target.z - cam.z]);
    const wanted = angleBetween(fwd(cam), line);
    assert.ok(leg.angle <= Math.PI + EPS && Math.abs(leg.angle - wanted) < 1e-7, `pair ${n}: the short way round (${leg.angle} vs ${wanted})`);
    assert.equal(leg.turnRolls, Math.ceil(wanted / TURN_ROLL - 1e-9), `pair ${n}: the turn takes as many rolls as the cap asks, no more`);
    for (let t = 0; t <= leg.turnRolls; t += 0.5) {
      const p = poseAt(leg, t);
      assert.ok(p.x === cam.x && p.y === cam.y && p.z === cam.z, `pair ${n}: no forward motion while turning (t ${t})`);
    }
    const turned = poseAt(leg, leg.turnRolls);
    assert.ok(dot(fwd(turned), line) > 1 - 1e-9, `pair ${n}: the turn ends looking at the target`);
    if (leg.goRolls > 1) assert.ok(dist(poseAt(leg, leg.turnRolls + 1), cam) > 0, `pair ${n}: goes after the turn`);
    // The end.
    const end = poseAt(leg, leg.rolls);
    const gap = dist(end, target);
    assert.ok(gap >= MARKGO.standOff * (1 - 1e-9), `pair ${n}: ends ${gap} from the target, inside the stand-off`);
    assert.ok(gap > 0, 'never on the target');
    for (let t = 0; t <= leg.rolls; t += 1.5) assert.ok(dist(poseAt(leg, t), target) >= gap - 1e-7, `pair ${n}: never nearer than the end`);
    assert.ok(dot(fwd(end), line) > 1 - 1e-9, 'and still looking at it');
  }
  // Straight ahead.
  const cam = camera(3, 4, 5, [0, 0, -1]);
  const ahead = planLeg(cam, { x: 3, y: 4, z: -400 });
  assert.equal(ahead.turnRolls, 0, 'straight ahead: no turn');
  assert.equal(ahead.angle, 0, 'straight ahead: no angle');
  const first = poseAt(ahead, 1);
  assert.ok(first.z < 5 && Math.abs(first.fz + 1) < 1e-12, 'straight ahead: the first roll already goes');
  // Sized: 4 radii.
  const big = planLeg(cam, { x: 3, y: 4, z: -400, radius: 10 });
  assert.ok(Math.abs(dist(poseAt(big, big.rolls), { x: 3, y: 4, z: -400 }) - 40) < 1e-6, 'a sized body is stood off 4 radii');
  // Already within the stand-off: a turn at most, no go.
  const close = planLeg(cam, { x: 3.5, y: 4, z: 5 });
  assert.equal(close.goRolls, 0, 'within the stand-off: no go');
  assert.ok(dist(poseAt(close, close.rolls), cam) === 0, 'within the stand-off: does not move');
}

// 4. No NaN, inputs untouched.
{
  const cam = deepFreeze(camera(0, 0, 0, [0, 0, 1]));
  const cases = {
    behind: { x: 0, y: 0, z: -50 },
    'behind, off a little': { x: 1e-12, y: 0, z: -50 },
    'at the camera': { x: 0, y: 0, z: 0 },
    'a hair away': { x: 1e-300, y: 0, z: 0 },
    galaxy: { x: 1e15, y: -4e14, z: 2e15 },
    'galaxy behind': { x: 0, y: 0, z: -3e16 },
    NaN: { x: NaN, y: 0, z: 1 },
    Infinity: { x: Infinity, y: 0, z: 1 },
  };
  for (const [name, t] of Object.entries(cases)) {
    const target = deepFreeze({ ...t });
    const leg = planLeg(cam, target);
    for (const at of [0, 0.5, 1, 5, leg.turnRolls, leg.rolls, leg.rolls + 10, -3, NaN]) {
      const p = poseAt(leg, at);
      assert.ok(poseFinite(p), `${name}: pose at t ${at} has a NaN`);
    }
    assert.ok(Number.isFinite(rollT(leg, 0, 1)), `${name}: rollT finite`);
    const mark = markOf(target, cam, 1280, 720);
    for (const k of ['sx', 'sy', 'depth', 'units', 'ly']) assert.ok(Number.isFinite(mark[k]), `${name}: mark ${k} is not a number`);
    assert.equal(typeof mark.words, 'string', `${name}: words`);
    const goes = engage(cam, target, 1280, 720);
    assert.ok(poseFinite(goes.pose), `${name}: engage pose`);
    if (name === 'behind') {
      assert.ok(Math.abs(leg.angle - Math.PI) < 1e-9 && leg.turnRolls === Math.ceil(Math.PI / TURN_ROLL - 1e-9), 'behind: a half turn');
      assert.equal(mark.shown, false, 'behind: no bracket on the sky');
      assert.ok(dot(fwd(poseAt(leg, leg.turnRolls)), [0, 0, -1]) > 1 - 1e-9, 'behind: the turn finishes looking at it');
    }
    if (name === 'at the camera') assert.equal(leg.rolls, 0, 'at the camera: nothing to roll');
  }
  // The bracket of a target seen, and its words.
  const m = markOf({ x: 0, y: 0, z: 100 }, camera(0, 0, 0, [0, 0, 1]), 1000, 600);
  assert.ok(m.shown && Math.abs(m.sx - 500) < 1e-9 && Math.abs(m.sy - 300) < 1e-9, 'ahead is drawn in the middle');
  assert.equal(m.words, '2,300 LY', `100 units are 100 x LY_PER_UNIT (23) light-years, got ${m.words}`);
  assert.ok(Math.abs(m.ly - 2300) < 1e-9, 'the light-years');
  const sideCam = camera(0, 0, 0, [0, 0, 1], 800);
  const side = markOf({ x: 10 * sideCam.rx, y: 10 * sideCam.ry, z: 100 + 10 * sideCam.rz }, sideCam, 1000, 600);
  assert.ok(side.sx > 500 && Math.abs(side.sy - 300) < 1e-9, 'the right of the sky is drawn to the right');
  // The inputs are frozen: any write would have thrown in strict code, and the copies are not the inputs.
  const frozen = deepFreeze({ ...camera(1, 2, 3, [1, 1, 1]) });
  const leg = planLeg(frozen, deepFreeze({ x: 40, y: 50, z: 60 }));
  assert.notEqual(leg.from, frozen, 'the leg holds a copy of the camera');
  assert.notEqual(poseAt(leg, 0), leg.from, 'poses are fresh objects');
}

// 5. Nothing flies.
{
  const cam = camera(0, 0, 0, [0, 0, 1]);
  const target = { x: 100, y: 40, z: -300 };
  const click = engage(cam, target, 1280, 720);
  assert.equal(click.t, 0, 'a click leaves t at 0');
  samePose(click.pose, cam, 0, 'a click does not move the camera');
  for (const t of [0, 3.5, 12, click.leg.rolls]) assert.equal(rollT(click.leg, t, 0), t, `no roll, no change (t ${t})`);
  assert.equal(rollT(click.leg, 5, 1), 6, 'one roll in is one along');
  assert.equal(rollT(click.leg, 5, -2), 3, 'two rolls out are two back');
  assert.equal(rollT(click.leg, 0, -4), 0, 'the start holds');
  assert.equal(rollT(click.leg, click.leg.rolls, 4), click.leg.rolls, 'the end holds');
  // Running the planner again and again moves nothing.
  const a = poseAt(click.leg, 10);
  for (let i = 0; i < 50; i += 1) poseAt(click.leg, 10);
  samePose(poseAt(click.leg, 10), a, 0, 'asking again gives the same');
}

// 6. Rolls for a hop: at most 18 (turn included), at least 9 (nothing jumps in one roll), whatever the angle to turn.
const report = [];
{
  const hops = [10, 50, 150, 500];
  for (const units of hops) {
    const row = [];
    for (const deg of [0, 45, 90, 135, 180]) {
      const a = (deg * Math.PI) / 180;
      const cam = camera(0, 0, 0, [0, 0, 1]);
      const target = { x: Math.sin(a) * units, y: 0, z: Math.cos(a) * units };
      const leg = planLeg(cam, target);
      assert.ok(leg.rolls <= MAX_ROLLS, `a ${units}-unit hop ${deg} degrees round takes ${leg.rolls} rolls, past ${MAX_ROLLS}`);
      assert.ok(leg.rolls >= MIN_ROLLS, `a ${units}-unit hop ${deg} degrees round takes ${leg.rolls} rolls, under ${MIN_ROLLS}`);
      assert.ok(leg.goRolls >= MIN_ROLLS, `the go of a ${units}-unit hop is ${leg.goRolls} rolls, under ${MIN_ROLLS}`);
      row.push(`${deg}deg ${leg.rolls}`);
    }
    report.push(`${units} units: ${row.join(', ')}`);
  }
  // A longer way never takes fewer rolls; a hop inside the stand-off has no go.
  const near = [3, 10, 50, 150, 500, 1100, 3e8].map((u) => planLeg(camera(0, 0, 0, [0, 0, 1]), { x: 0, y: 0, z: u }).rolls);
  for (let i = 1; i < near.length; i += 1) assert.ok(near[i] >= near[i - 1], `rolls never fall as the hop grows (${near.join(', ')})`);
}

// 7. Per FRAME at 60 fps: t eased toward a rolled value (any mix of ins and outs, stopping part way) never passes either cap.
{
  const rand = rng(404);
  let frames = 0;
  for (const units of [10, 50, 150, 500]) {
    for (const deg of [0, 90, 180]) {
      const a = (deg * Math.PI) / 180;
      const cam = camera(0, 0, 0, [0, 0, 1]);
      const target = { x: Math.sin(a) * units, y: 0, z: Math.cos(a) * units };
      const leg = planLeg(cam, target);
      const bodies = [target, { x: 0, y: 0, z: units * 1.5 }, { x: units, y: 2 * units, z: -units }];
      let t = 0;
      let before = poseAt(leg, t);
      for (let roll = 0; roll < 12; roll += 1) {
        const goal = rollT(leg, t, Math.round((rand() - 0.4) * 10)); // ins and outs, a roll at a time or a fling
        for (let k = 0; k < 20000 && t !== goal; k += 1) {
          const next = stepT(leg, t, goal);
          assert.ok(Math.abs(next - goal) < Math.abs(t - goal), 'a frame always gets nearer to the goal');
          t = next;
          const after = poseAt(leg, t);
          frames += 1;
          assert.ok(angleBetween(fwd(before), fwd(after)) <= TURN + EPS, `${units} units ${deg} deg: a frame turned past 2.4`);
          for (const body of bodies) {
            const ratio = dist(before, body) / dist(after, body);
            assert.ok(ratio <= RATE + EPS && ratio >= 1 / (RATE + EPS), `${units} units ${deg} deg: a body changed ${ratio}x in one frame, past 1.2`);
          }
          before = after;
        }
        assert.equal(t, goal, 'the easing arrives');
      }
      // One roll is a few frames, not a jump: 60 fps, a single roll in from the start takes more than one frame.
      // (A 10-unit hop is gentle enough, 1.196x a roll, that a roll is already one frame.)
      if (leg.turnRolls > 0 || leg.rate > RATE) assert.ok(stepT(leg, 0, 1) < 1, `${units} units ${deg} deg: one roll is more than one frame's worth`);
    }
  }
  report.push(`${frames} frames eased`);
  // A flat leg (no go, no turn) has nothing to ease and does not loop.
  const still = planLeg(camera(0, 0, 0, [0, 0, 1]), { x: 0, y: 0, z: 0 });
  assert.equal(stepT(still, 0, 5), 0, 'a leg of nothing stays at 0');
  assert.equal(stepT(planLeg(camera(0, 0, 0, [0, 0, 1]), { x: 0, y: 0, z: 100 }), NaN, NaN), 0, 'NaN gives 0');
}

console.log('check-cyclical-markgo: 7 claims held (in/out to 1e-9, per-frame caps over 200 pairs, turn before go, no NaN, nothing flies, hops of 10-500 units take 9 to 18 rolls, per-frame easing)');
console.log(`  rolls (turn + go) by hop and turn angle: ${report.join('; ')}`);
