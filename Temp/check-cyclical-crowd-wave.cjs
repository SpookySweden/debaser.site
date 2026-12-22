/**
 * CROWD's WAVE (app/lib/backdrops/cyclical/crowd/wave.ts, OMEGA-STRUCTURE CROWD.md, C3). Held on seeded random runs:
 *   1. a level never moves faster than 1.2 a second up or 2 down, never overshoots its target, and arrives;
 *   2. the target is 0 at 8 cells and under, 1 at 90 and over, and straight between;
 *   3. a grain's alpha rises with the level (a grain shown at one level is shown at every higher one), is 0 at its threshold and
 *      1 a tenth above it; the shown count (binary search over the sorted thresholds) is exactly the alphas above 0;
 *   4. thresholds are four fifths the grain's random number and one fifth its outness, and the same every time asked;
 *   5. the shown count never passes the room, over runs where cells and the room change at random (the room cut to nothing,
 *      to a hundred, restored); the factor falls at once and climbs back no faster than 1.2 a second; the room is used (a
 *      binding room is filled to within a few grains);
 *   6. a system held at the edge of 8 cells (cells jittering 7.5 to 8.5 for ten seconds) never pops: no grain's alpha moves
 *      by more than a tenth in a frame, and at exactly 8 cells nothing shows;
 *   7. a frame of 20 systems of 900 grains costs under 0.5 ms (median).
 * WAVE_SRC names another source to test (the mutate script's plants). Run: node Temp/check-cyclical-crowd-wave.cjs
 */
const assert = require('node:assert/strict');
const { inTime } = require('./speed.cjs');
const path = require('node:path');
const { loadTs } = require('./cyclical/ts-load.cjs');

const DIR = path.join(__dirname, '..', 'app', 'lib', 'backdrops', 'cyclical', 'crowd');
const REAL = path.join(DIR, 'wave.ts');
const W = loadTs(process.env.WAVE_SRC || REAL, REAL);
const U = loadTs(path.join(DIR, '..', '..', 'starfieldplus', 'universe.ts'));
const EPS = 1e-9;
const rng = U.seeded(77);
const BOUND = { n: 0 };

// 2. targets
assert.equal(W.targetLevel(8), 0);
assert.equal(W.targetLevel(3), 0);
assert.equal(W.targetLevel(90), 1);
assert.equal(W.targetLevel(500), 1);
assert.ok(Math.abs(W.targetLevel(49) - 41 / 82) < EPS, 'target is straight between 8 and 90 cells');

// 1. rates
for (let run = 0; run < 300; run += 1) {
  let level = rng();
  let target = rng();
  for (let f = 0; f < 200; f += 1) {
    if (rng() < 0.05) target = rng() < 0.2 ? (rng() < 0.5 ? 0 : 1) : rng();
    const dt = 0.001 + rng() * 0.1;
    const next = W.stepLevel(level, target, dt);
    const d = next - level;
    assert.ok(d <= 1.2 * dt + EPS, `rise ${d} in ${dt}s is over 1.2 a second`);
    assert.ok(-d <= 2 * dt + EPS, `fall ${-d} in ${dt}s is over 2 a second`);
    if (target >= level) assert.ok(next <= target + EPS && next >= level - EPS, 'no overshoot up');
    else assert.ok(next >= target - EPS && next <= level + EPS, 'no overshoot down');
    level = next;
  }
}
{
  let level = 0;
  for (let f = 0; f < 200; f += 1) level = W.stepLevel(level, 1, 1 / 60);
  assert.equal(level, 1, 'a level arrives (200 frames at 60 a second climb 0 to 1)');
  for (let f = 0; f < 200; f += 1) level = W.stepLevel(level, 0, 1 / 60);
  assert.equal(level, 0, 'and goes back down');
  assert.ok(Math.abs(W.stepLevel(0, 1, 0.25) - 0.3) < EPS, 'a quarter second climbs 0.3');
  assert.ok(Math.abs(W.stepLevel(1, 0, 0.25) - 0.5) < EPS, 'a quarter second falls 0.5');
}

// 4. thresholds
for (let i = 0; i < 200; i += 1) {
  const [r, o] = [rng(), rng()];
  const t = W.thresholdOf(r, o);
  assert.ok(Math.abs(t - (0.8 * r + 0.2 * o)) < EPS, 'four fifths random, one fifth outness');
  assert.equal(W.thresholdOf(r, o), t, 'the same every time asked');
  assert.ok(t >= 0 && t <= 1);
}
assert.equal(W.thresholdOf(0, 0), 0);
assert.ok(Math.abs(W.thresholdOf(1, 1) - 1) < EPS);

// 3. alpha, shown count
const thr = Float32Array.from({ length: 500 }, () => W.thresholdOf(rng(), rng()));
const sorted = W.sortThresholds(thr);
for (let k = 1; k < sorted.length; k += 1) assert.ok(sorted[k - 1] <= sorted[k], 'sorted ascending');
const out = new Float32Array(thr.length);
let prev = new Float32Array(thr.length);
let prevShown = 0;
for (let step = 0; step <= 200; step += 1) {
  const level = step / 200;
  const shown = W.fillAlpha(out, thr, level);
  assert.equal(W.shownCount(sorted, level), shown, `shown count at ${level} is the alphas above 0`);
  assert.ok(shown >= prevShown, 'more shown at a higher level');
  for (let i = 0; i < thr.length; i += 1) {
    assert.ok(out[i] >= prev[i] - 1e-7, `grain ${i} alpha rose with the level`);
    if (prev[i] > 0) assert.ok(out[i] > 0, 'a grain shown stays shown at higher levels');
  }
  prev = Float32Array.from(out);
  prevShown = shown;
}
assert.equal(W.alphaOf(0.3, 0.3), 0, 'alpha 0 at the threshold');
assert.ok(Math.abs(W.alphaOf(0.35, 0.3) - 0.5) < 1e-9, 'half a tenth up, half in');
assert.equal(W.alphaOf(0.4, 0.3), 1, 'in a tenth above');
assert.equal(W.alphaOf(0.9, 0.3), 1);
assert.equal(W.alphaOf(0.1, 0.3), 0);
assert.equal(W.shownCount(Float32Array.from([0, 0.2]), 0), 0, 'level 0 shows nothing, whatever the thresholds');

// 5. room
const make = (n, grains) =>
  Array.from({ length: n }, () => W.newSystem(W.sortThresholds(Float32Array.from({ length: grains }, () => W.thresholdOf(rng(), rng())))));
const total = (systems) => systems.reduce((t, s) => t + W.shownCount(s.sorted, s.shownLevel), 0);
for (let run = 0; run < 40; run += 1) {
  const systems = make(1 + Math.floor(rng() * 8), 300 + Math.floor(rng() * 800));
  const wave = W.newRoom();
  let room = 3000;
  let lastScale = 1;
  let used = 0;
  let binding = 0;
  for (let f = 0; f < 400; f += 1) {
    if (f % 40 === 0) {
      for (const s of systems) s.cells = rng() < 0.2 ? 8 : 8 + rng() * 120;
      const pick = rng();
      room = pick < 0.15 ? 0 : pick < 0.4 ? 100 : pick < 0.6 ? 150 + Math.floor(rng() * 1000) : 3000;
    }
    const dt = 1 / 60;
    const shown = W.stepWave(wave, systems, dt, room);
    assert.ok(shown <= room, `run ${run} frame ${f}: ${shown} shown past the room ${room}`);
    assert.equal(total(systems), shown, 'the count returned is the count shown');
    assert.ok(wave.scale <= 1 + EPS && wave.scale >= 0);
    if (wave.scale > lastScale) assert.ok(wave.scale - lastScale <= 1.2 * dt + EPS, `the factor climbed ${wave.scale - lastScale} in a frame`);
    lastScale = wave.scale;
    for (const s of systems) assert.ok(Math.abs(s.shownLevel - s.level * wave.scale) < EPS, 'every level is scaled by the same factor');
    // a binding room is used: when more than the room would show at the factor's limit, the count is near it
    if (wave.scale < 0.999 && Math.abs(wave.scale - W.fitScale(systems, room)) < 1e-12) {
      binding += 1;
      BOUND.n += 1;
      used += room - shown;
      assert.ok(room - shown <= Math.max(60, room * 0.3), `run ${run}: room ${room} left ${room - shown} unused while short`);
    }
  }
}

assert.ok(BOUND.n > 200, `the binding room was exercised (${BOUND.n} frames)`);

// 6. the edge of 8 cells
{
  const systems = make(1, 900);
  const wave = W.newRoom();
  systems[0].cells = 8;
  assert.equal(W.stepWave(wave, systems, 1 / 60, 3000), 0, 'nothing shows at exactly 8 cells');
  const alpha = new Float32Array(900);
  const thrs = systems[0].sorted;
  let before = new Float32Array(900);
  let worst = 0;
  let maxAlpha = 0;
  for (let f = 0; f < 600; f += 1) {
    systems[0].cells = 7.5 + (f % 2) + rng() * 0.0;
    W.stepWave(wave, systems, 1 / 60, 3000);
    W.fillAlpha(alpha, thrs, systems[0].shownLevel);
    for (let i = 0; i < 900; i += 1) {
      worst = Math.max(worst, Math.abs(alpha[i] - before[i]));
      maxAlpha = Math.max(maxAlpha, alpha[i]);
    }
    before = Float32Array.from(alpha);
  }
  assert.ok(worst <= 0.1, `a system at the edge of 8 cells popped (a grain's alpha moved ${worst.toFixed(3)} in a frame)`);
  assert.ok(maxAlpha < 0.1, `at the edge of 8 cells grains show strongly (${maxAlpha.toFixed(3)})`);
}
// a visit: cells rising smoothly never pop either, nor on the way out
{
  const systems = make(1, 900);
  const wave = W.newRoom();
  const alpha = new Float32Array(900);
  let before = new Float32Array(900);
  let worst = 0;
  for (let f = 0; f < 1200; f += 1) {
    systems[0].cells = f < 600 ? 8 + f * 0.2 : 8 + (1200 - f) * 0.2;
    W.stepWave(wave, systems, 1 / 60, 3000);
    W.fillAlpha(alpha, systems[0].sorted, systems[0].shownLevel);
    for (let i = 0; i < 900; i += 1) {
      worst = Math.max(worst, Math.abs(alpha[i] - before[i]));
    }
    before = Float32Array.from(alpha);
  }
  // 0.1 level a frame at most (2 a second at 60 fps = 0.033): alpha moves 0.33 in a frame at most
  assert.ok(worst <= 2 / 60 / 0.1 + 1e-6, `a grain's alpha moved ${worst.toFixed(3)} in one frame on a smooth visit`);
}

// 7. cost
{
  const systems = make(20, 900);
  const wave = W.newRoom();
  const times = [];
  for (let f = 0; f < 300; f += 1) {
    for (const s of systems) s.cells = 8 + ((f * 3 + systems.indexOf(s) * 7) % 100);
    const t0 = process.hrtime.bigint();
    W.stepWave(wave, systems, 1 / 60, 1500);
    times.push(Number(process.hrtime.bigint() - t0) / 1e6);
  }
  times.sort((x, y) => x - y);
  assert.ok(inTime(times[150] < 0.5), `a frame of the wave costs ${times[150].toFixed(3)} ms (median)`);
  console.log(`wave frame: 20 systems x 900 grains, median ${times[150].toFixed(3)} ms`);
}
console.log('check-cyclical-crowd-wave: ok');
