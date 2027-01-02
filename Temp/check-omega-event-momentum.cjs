/**
 * CYCLICAL OMEGA, an event's momentum and entropy carried on (API-MOMENTUM, Luke 2026-12-13: after something occurs "its entropy and
 * momentum" should be felt "for some time"; nothing snaps back or reverses). The event is the realm's pulse (every black hole's ring
 * brightens), which today lasts a third of a second and leaves nothing. Run on `momentum.ts`'s curves and the real engine:
 *   1. the glow: today's half sine up to its peak (same numbers), then a cooling that only falls, with no step (largest change a
 *      frame never over the rising sine's), 0 exactly at SETTLE and after, and no slope left at its end (it does not stop dead);
 *   2. the wave's run: only ever grows, ends at 1 exactly, its speed only ever falls (1e-12), to nearly nothing at the end;
 *   3. the wave's strength: 0 before, rises without a step, then only falls, 0 exactly at the end;
 *   4. one pulse's carry-on never reaches the next pulse (400 slots), and every value is a function of the time alone (the same at
 *      x1 and at x10: sampled every frame and every tenth frame, same numbers at the same times); before the pulse and from SETTLE
 *      on, `realmGlow` is today's `realmPulse` (0);
 *   5. in the picture (the real engine, a universe view with holes, TODAY's sim.ts from git against the new one, same clock, same
 *      frames): the two are pixel for pixel the same before the pulse and from SETTLE on; the extra light (sum of the pixel
 *      differences) is there after the pulse's own third of a second, never steps from one frame to the next by more than a fifth of
 *      its top, and, smoothed over 0.5 s, only falls after its peak (a quarter of slack). The hole looked at is one with much round it, counted BEFORE the pulse (in a void its light falls on nothing, and nothing is to be seen);
 *      and the wave lights no cell that is empty without it: it is light on what stands there, not a ring.
 * All of it twice: with the new black holes (`?holes=1`, `one-hole-switch.ts`) and, by a second run of itself (MOMENTUM_ONE=0), as everybody has it. The two claims of where the light falls are the new holes' alone: today's wave is a ring of its own.
 * MOMENTUM_LIB names another copy of app/lib to test (Temp/cyclical/mutate-event-momentum.cjs's plants).
 * Run through heavy-step: node Temp/check-omega-event-momentum.cjs
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..');
const LIB = process.env.MOMENTUM_LIB || path.join(ROOT, 'app', 'lib');
/** Whether this run is with the new black holes. */
const ONE = process.env.MOMENTUM_ONE !== '0';
const TMP = path.join(ROOT, 'Temp', 'omega-event-momentum-tmp' + (ONE ? '' : '-today') + (process.env.MOMENTUM_LIB ? '-plant' : ''));
const tsc = path.join(ROOT, 'node_modules', 'typescript', 'bin', 'tsc');

function compile(lib, out) {
  fs.rmSync(out, { recursive: true, force: true });
  const files = ['sim.ts', 'def.ts', 'dive.ts'].map((f) => path.join(lib, 'backdrops', 'cyclical', f));
  const r = spawnSync(process.execPath, [tsc, ...files, '--outDir', out, '--rootDir', lib, '--module', 'commonjs', '--target', 'es2020', '--moduleResolution', 'node', '--skipLibCheck', '--esModuleInterop'], { cwd: ROOT, encoding: 'utf8' });
  assert.ok(fs.existsSync(path.join(out, 'backdrops', 'cyclical', 'sim.js')), `the compile made nothing: ${(r.stdout || '') + (r.stderr || '')}`.slice(0, 700));
  // (The new black holes' switch, in this copy.)
  const key = path.join(out, 'backdrops', 'cyclical', 'one-hole-switch.js'), was = fs.readFileSync(key, 'utf8'), now = was.replace('ONE_HOLE = { on: false }', `ONE_HOLE = { on: ${ONE} }`);
  assert.ok(now.includes(`ONE_HOLE = { on: ${ONE} }`), 'the switch of the new black holes is not where this check looks for it');
  fs.writeFileSync(key, now);
}
fs.rmSync(TMP, { recursive: true, force: true });
fs.mkdirSync(TMP, { recursive: true });
const todayLib = path.join(TMP, 'today-lib');
fs.cpSync(path.join(ROOT, 'app', 'lib'), todayLib, { recursive: true });
// TODAY (CYCLICAL 2026-12-18): the real sim.ts with only the carry-on's hook undone (the pulse read as `realmPulse`, no wave), so
// the comparison stays right as the rest of sim.ts changes (a pinned old sim.ts went stale as soon as main moved on).
{
  const todaySim = path.join(todayLib, 'backdrops', 'cyclical', 'sim.ts');
  const text = fs.readFileSync(todaySim, 'utf8');
  assert.ok(text.includes('realmGlow(real)') && /wave\.strength = [^;]*;/.test(text), "sim.ts has the carry-on's hook (realmGlow(real), wave.strength)");
  fs.writeFileSync(todaySim, text.replace('realmGlow(real)', 'realmPulse(real)').replace(/wave\.strength = [^;]*;/, 'wave.strength = 0;'));
}
const todayOut = path.join(TMP, 'today-out');
const mineOut = path.join(TMP, 'mine-out');
compile(todayLib, todayOut);
compile(LIB, mineOut);
// The same engine with the wave switched off (the glow alone): it shows what the wave adds.
const glowLib = path.join(TMP, 'glow-lib');
fs.cpSync(LIB, glowLib, { recursive: true });
const simFile = path.join(glowLib, 'backdrops', 'cyclical', 'sim.ts');
const simText = fs.readFileSync(simFile, 'utf8');
assert.ok(/wave\.strength = [^;]*;/.test(simText), 'sim.ts sets no wave strength');
fs.writeFileSync(simFile, simText.replace(/wave\.strength = [^;]*;/, 'wave.strength = 0;'));
const glowOut = path.join(TMP, 'glow-out');
compile(glowLib, glowOut);
const rel = (o) => path.relative(ROOT, o);

const M = require(path.join(mineOut, 'backdrops', 'cyclical', 'momentum.js'));
const S = require(path.join(mineOut, 'backdrops', 'cyclical', 'sim.js'));
const C = require(path.join(mineOut, 'backdrops', 'cyclical', 'cycle.js'));
const TINY = 1e-12;
const { AFTER, SETTLE } = M;
const PEAK = AFTER.rise / 2;

// 1. The glow.
{
  let last = 0;
  for (let t = 0; t <= PEAK; t += 1) {
    const g = M.glowAt(t);
    assert.ok(Math.abs(g - Math.sin((Math.PI * t) / AFTER.rise)) < TINY, `the rise is today's half sine (at ${t} ms)`);
    assert.ok(g >= last - TINY, 'the glow rises to its peak without falling');
    last = g;
  }
  assert.equal(M.glowAt(PEAK), 1, 'the peak is 1');
  const step = (Math.PI / AFTER.rise) * 16 + 1e-9; // the rising sine's steepest change in a 16 ms frame
  last = 1;
  let worst = 0;
  for (let t = PEAK; t <= SETTLE + 2000; t += 1) {
    const g = M.glowAt(t);
    assert.ok(g >= -TINY && g <= 1 + TINY, `glow ${g} out of 0..1`);
    assert.ok(g <= last + TINY, `the glow rose again at ${t} ms: ${last} to ${g}`);
    worst = Math.max(worst, (last - g) * 16);
    last = g;
  }
  assert.ok(worst <= step, `the glow stepped: ${worst} in 16 ms`);
  assert.equal(M.glowAt(PEAK + AFTER.cool), 0, 'the glow is 0 exactly when it has cooled');
  assert.equal(M.glowAt(SETTLE + 1), 0, 'and stays 0');
  assert.equal(M.glowAt(-5), 0, 'and is 0 before the event');
  assert.ok(M.glowAt(PEAK + AFTER.cool - 1) < 1e-5, 'it arrives at 0 with no slope (it does not stop dead)');
  assert.ok(M.glowAt(PEAK + AFTER.cool / 2) > 0.3 && M.glowAt(PEAK + AFTER.cool / 2) < 0.7, 'and it takes its time: about half-lit half way through the cooling');
  console.log(`1. the glow: today's rise, then cools over ${AFTER.cool} ms, no step (worst ${worst.toFixed(4)} in a frame), 0 at ${SETTLE} ms`);
}

// 2. The wave's run.
{
  let last = 0;
  let lastSpeed = Infinity;
  for (let t = 0; t <= AFTER.run + 500; t += 1) {
    const v = M.waveRun(t);
    assert.ok(v >= last - TINY && v <= 1 + TINY, `the wave went back or past its reach: ${last} to ${v} at ${t} ms`);
    const speed = v - last;
    if (t > 1) assert.ok(speed <= lastSpeed + TINY, `the wave sped up at ${t} ms`);
    if (t > 0) lastSpeed = speed;
    last = v;
  }
  assert.equal(M.waveRun(0), 0, 'the wave starts at the disc');
  assert.equal(M.waveRun(AFTER.run), 1, 'and ends at its reach exactly');
  const first = M.waveRun(2) - M.waveRun(1);
  const final = M.waveRun(AFTER.run) - M.waveRun(AFTER.run - 1);
  assert.ok(first > 0 && final < first * 1e-5, `it leaves fast and arrives slow (${first} to ${final} a ms)`);
  console.log(`2. the wave runs out only forward, its speed only falls: ${first.toExponential(2)} a ms to ${final.toExponential(2)}`);
}

// 3. The wave's strength.
{
  let last = 0;
  let peaked = false;
  let worst = 0;
  for (let t = 0; t <= AFTER.run + 500; t += 1) {
    const s = M.waveStrength(t);
    assert.ok(s >= -TINY && s <= 1 + TINY, `strength ${s} out of 0..1`);
    if (!peaked && s < last - TINY) peaked = true;
    if (peaked) assert.ok(s <= last + TINY, `the stirred wave strengthened again at ${t} ms`);
    worst = Math.max(worst, Math.abs(s - last));
    last = s;
  }
  assert.ok(peaked, 'the strength rose then fell');
  assert.ok(worst < 0.01, `the strength stepped: ${worst} in a ms`);
  assert.equal(M.waveStrength(AFTER.run), 0, '0 exactly at the end');
  assert.equal(M.waveStrength(-3), 0, '0 before');
  assert.equal(M.waveStrength(0), 0, 'and starts at 0 (no first-frame pop)');
  console.log(`3. the stir fades in, then only thins out, 0 at ${AFTER.run} ms (largest change a ms ${worst.toFixed(5)})`);
}

// 4. One pulse never reaches the next; time alone decides; today's before and after.
{
  for (let k = -200; k < 200; k += 1) {
    assert.ok(S.realmStart(k) + SETTLE < S.realmStart(k + 1), `slot ${k}'s carry-on reaches slot ${k + 1}'s pulse`);
  }
  const probe = (stepMs) => {
    const out = new Map();
    const from = C.CYCLE_EPOCH + S.realmStart(5) - 2000;
    for (let t = from; t < from + SETTLE + 3000; t += stepMs) out.set(t - from, S.realmGlow(t));
    return out;
  };
  const x1 = probe(16);
  const x10 = probe(160);
  for (const [t, v] of x10) if (x1.has(t)) assert.equal(x1.get(t), v, `x1 and x10 differ at ${t}`);
  let checked = 0;
  for (const [t, v] of x1) {
    const into = t - 2000;
    if (into < 0 || into >= SETTLE) {
      assert.equal(v, S.realmPulse(C.CYCLE_EPOCH + S.realmStart(5) + into), `not today's picture at ${into} ms`);
      assert.equal(v, 0);
      checked += 1;
    } else {
      assert.equal(v, M.glowAt(into), `realmGlow is not the carry-on glow at ${into} ms`);
      if (into <= PEAK) assert.ok(Math.abs(v - S.realmPulse(C.CYCLE_EPOCH + S.realmStart(5) + into)) < TINY, `the rise differs from today's at ${into}`);
    }
  }
  console.log(`4. no overlap over 400 slots; the same at x1 and x10 (${x10.size} shared samples); ${checked} samples before and after equal today's`);
}

// 5. In the picture.
{
  const harness = require(path.join(ROOT, 'Temp', 'api-lane', 'bounce-r5', 'motion-harness.cjs'));
  const SIZE = [320, 180];
  const CYCLE = 1169;
  const LEN = 3_600_000;
  const base = C.CYCLE_EPOCH + CYCLE * LEN;
  const hA = harness(rel(todayOut), CYCLE, SIZE);
  const hB = harness(rel(mineOut), CYCLE, SIZE);
  const hG = harness(rel(glowOut), CYCLE, SIZE);
  const pulseAt = C.CYCLE_EPOCH + S.realmStart(Math.floor((C.CYCLE_EPOCH + CYCLE * LEN + 0.56 * LEN - C.CYCLE_EPOCH) / 80_000) + 1);
  const first = pulseAt - 600;
  // (GL6b, 2026-12-18: the resting view is the middle third of a universe spread three times apart, and at this pulse no hole
  // is in it. The camera goes to the biggest hole there, in all three copies alike, as a drag would take it.)
  // (Which one: of the twelve largest the one with the most lit cells round it, in a picture of well before the pulse, by a fourth copy that is not looked at again.)
  const scoutOut = path.join(TMP, 'scout-out');
  fs.cpSync(glowOut, scoutOut, { recursive: true });
  const before = harness(rel(scoutOut), CYCLE, SIZE);
  let [big, most] = [-1, -1];
  before.atMs(first - 3000);
  const masses = Array.from(before.state.cosmos.rails.holeMass);
  for (const k of masses.map((_, n) => n).filter((n) => masses[n] > 0).sort((a, b) => masses[b] - masses[a]).slice(0, 12)) {
    const { root, rails } = before.state.cosmos;
    const to = { ...root.cam, x: rails.holeX[k], y: rails.holeY[k] };
    Object.assign(root, { cam: { ...to }, camTo: { ...to }, glide: null, roamed: true });
    const px = before.frame(16);
    let lit = 0;
    for (let y = -24; y <= 24; y += 1) for (let x = -24; x <= 24; x += 1) { const i = ((SIZE[1] / 2 + y) * SIZE[0] + SIZE[0] / 2 + x) * 3; if (Math.hypot(x, y) > 5 && Math.hypot(x, y) <= 24 && px[i] + px[i + 1] + px[i + 2] > 0) lit += 1; }
    if (lit > most) [big, most] = [k, lit];
  }
  console.log(`   looked at: hole ${big}, ${most} cells lit within 24 cells of it three seconds before`);
  const aim = (hh) => {
    hh.atMs(first - 1200);
    const { root, rails } = hh.state.cosmos;
    assert.ok(rails.holeMass[big] > 0, 'no hole born to aim at');
    const to = { ...root.cam, x: rails.holeX[big], y: rails.holeY[big] };
    Object.assign(root, { cam: { ...to }, camTo: { ...to }, glide: null, roamed: true });
    hh.atMs(first);
    return big;
  };
  const aimed = [hA, hB, hG].map((hh) => aim(hh));
  assert.ok(aimed[0] === aimed[1] && aimed[1] === aimed[2], `the three copies aim at different holes (${aimed})`);
  const FR = 16;
  const energy = [];
  const cells = [];
  const waveCells = [];
  const waveFar = [];
  const intos = [];
  let t = first + 8 * 16;
  while (t < pulseAt + SETTLE + 1200) {
    const a = hA.frame(FR);
    const b = hB.frame(FR);
    const g = hG.frame(FR);
    t += FR;
    let e = 0;
    let n = 0;
    for (let i = 0; i < a.length; i += 3) {
      const d = Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]);
      e += d;
      if (d > 0) n += 1;
    }
    let m = 0;
    let drawn = 0;
    let [near, far] = [0, 0];
    for (let i = 0; i < b.length; i += 3) if (b[i] !== g[i] || b[i + 1] !== g[i + 1] || b[i + 2] !== g[i + 2]) { m += 1; if (g[i] + g[i + 1] + g[i + 2] === 0) drawn += 1; const k = i / 3; const away = Math.hypot((k % SIZE[0]) + 0.5 - SIZE[0] / 2, Math.floor(k / SIZE[0]) + 0.5 - SIZE[1] / 2); if (away < 30) { near += 1; far += away; } }
    if (ONE) assert.equal(drawn, 0, `the wave lights ${drawn} empty cells at ${t - pulseAt} ms: it is light on what stands there, and no ring`);
    waveCells.push(m);
    waveFar.push(near > 0 ? far / near : 0);
    energy.push(e);
    cells.push(n);
    intos.push(t - pulseAt);
  }
  let pre = 0;
  let post = 0;
  energy.forEach((e, i) => {
    if (intos[i] < 0) pre += e;
    if (intos[i] >= SETTLE) post += e;
  });
  assert.equal(pre, 0, 'before the pulse the picture is not today\'s');
  assert.equal(post, 0, 'from SETTLE on the picture is not today\'s');
  const top = Math.max(...energy);
  assert.ok(top > 0, 'no holes lit at all: the test saw nothing');
  const peakAt = energy.indexOf(top);
  let worstStep = 0;
  for (let i = 1; i < energy.length; i += 1) worstStep = Math.max(worstStep, Math.abs(energy[i] - energy[i - 1]));
  assert.ok(worstStep <= top * 0.2, `the picture stepped: ${worstStep} against a top of ${top}`);
  const win = Math.round(500 / FR);
  const smooth = energy.map((_, i) => {
    let s = 0;
    for (let j = 0; j < win; j += 1) s += energy[Math.min(energy.length - 1, i + j)];
    return s / win;
  });
  const tailFrom = peakAt + win;
  const sTop = Math.max(...smooth);
  for (let i = Math.max(tailFrom, smooth.indexOf(sTop)); i + win < smooth.length; i += win) {
    assert.ok(smooth[i + win] <= smooth[i] * 1.25 + 1, `the carried-on light rose again at ${intos[i + win]} ms: ${smooth[i]} to ${smooth[i + win]}`);
  }
  // The wave alone (this engine against the same with the wave off): there while it runs, gone before and after, and growing outward.
  const wat = (ms) => waveCells[intos.findIndex((v) => v >= ms)];
  console.log(`   cells the wave adds: at 100 ms ${wat(100)}, 300 ms ${wat(300)}, 1000 ms ${wat(1000)}, 2000 ms ${wat(2000)}, 3500 ms ${wat(3500)}`);
  waveCells.forEach((n, i) => {
    if (intos[i] < 0 || intos[i] >= AFTER.run) assert.equal(n, 0, `the wave is in the picture at ${intos[i]} ms, outside its run`);
  });
  assert.ok(wat(300) > 20 && wat(1000) > 20 && wat(2000) > 20, 'the wave is not in the picture while it runs');
  assert.ok(wat(1000) > wat(300) * 1.1, `the wave does not run outward (${wat(300)} cells at 300 ms, ${wat(1000)} at 1000 ms)`);
  // (And by where it falls, round the hole in the middle of the picture: farther and farther out.)
  const out = (ms) => waveFar[intos.findIndex((v) => v >= ms)];
  console.log(`   how far from the hole it falls: at 300 ms ${out(300).toFixed(1)} cells, 1000 ms ${out(1000).toFixed(1)}, 2000 ms ${out(2000).toFixed(1)}`);
  if (ONE) assert.ok(out(1000) > out(300) * 1.2 && out(2000) > out(1000) * 1.1, `the light does not run outward: it falls ${out(300).toFixed(1)} cells off at 300 ms, ${out(1000).toFixed(1)} at 1000 ms, ${out(2000).toFixed(1)} at 2000 ms`);
  const afterRise = energy.filter((e, i) => intos[i] > AFTER.rise && intos[i] < SETTLE && e > 0).length;
  assert.ok(afterRise > 100, `the light does not last: only ${afterRise} frames differ after the pulse's own third of a second`);
  console.log(`5. in the picture: equal before and from ${SETTLE} ms; ${afterRise} frames carry the light on; top ${top} at ${intos[peakAt]} ms, worst frame step ${(worstStep / top).toFixed(3)} of it`);
}
if (ONE) {
  const today = spawnSync(process.execPath, [__filename], { cwd: ROOT, encoding: 'utf8', env: { ...process.env, MOMENTUM_ONE: '0' }, maxBuffer: 1 << 26 });
  console.log(`-- and as everybody has it, without the new black holes:\n${today.stdout}`);
  if (today.status !== 0) { console.error(today.stderr); process.exit(1); }
}
console.log('check-omega-event-momentum: all held');
