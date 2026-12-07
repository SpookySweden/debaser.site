/**
 * CYCLICAL OMEGA's sandbox rewind (app/lib/backdrops/cyclical/sandbox-rewind.ts, push 4), held on sandboxes this check builds:
 *   1. the restore is exact to the bit: every free body's fields (NaN and -0 too) and every array;
 *   2. a merge or a removed body is undone;
 *   3. a stored copy never aliases the live state (editing one never touches the other, both ways);
 *   4. at most `most` snapshots, the oldest dropped first;
 *   5. a tick before `every` stores nothing;
 *   6. rewindBack on an empty ring returns false and changes nothing;
 *   7. time going backwards restarts the spacing;
 *   8. the stored state is structured-clone safe;
 *   9. no Math.random and no clock read (the clock comes in as clockS).
 * Also: seconds back counts snapshots from the newest, the newer ones are dropped after a rewind, grab is let go, the
 * sandbox's own array identities are kept, and a tick never mutates a frozen input.
 * The module is transpiled in memory (no files written). REWIND_SRC names another source to test (the mutate script's plants).
 * Run: node Temp/check-cyclical-rewind.cjs
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const SRC = process.env.REWIND_SRC || path.join(__dirname, '..', 'app', 'lib', 'backdrops', 'cyclical', 'sandbox-rewind.ts');
const code = fs.readFileSync(SRC, 'utf8');
const js = ts.transpileModule(code, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
const mod = { exports: {} };
new Function('module', 'exports', js)(mod, mod.exports);
const R = mod.exports;

const SYSTEMS = 64;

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

function freeBody(rand) {
  return {
    kind: Math.floor(rand() * 3), x: rand() * 100 - 50, y: rand() * 100 - 50, z: rand() * 100 - 50,
    vx: rand(), vy: rand(), vz: rand(), m: rand() * 10, r: rand(), tone: rand(), heat: rand(),
    lx: rand(), ly: rand(), lz: rand(), alive: rand() > 0.2, sx: rand() * 800, sy: rand() * 600, sr: rand() * 9,
  };
}

function sandbox(rand, nFree) {
  const sb = {
    off: new Float32Array(SYSTEMS * 3), vel: new Float32Array(SYSTEMS * 3), how: new Uint8Array(SYSTEMS),
    grown: new Float32Array(SYSTEMS).fill(1), moving: [], free: [],
    sparks: new Float32Array(80), sparkNext: 0, flashes: [], grab: null, well: null, touched: false, stepper: null, mostFree: 1000,
  };
  for (let i = 0; i < nFree; i += 1) sb.free.push(freeBody(rand));
  scramble(sb, rand);
  return sb;
}

/** Changes everything a snapshot holds (and sparks/flashes/grab too), so two states differ in every field. */
function scramble(sb, rand) {
  for (let i = 0; i < sb.off.length; i += 1) { sb.off[i] = rand() * 9; sb.vel[i] = rand() - 0.5; }
  for (let i = 0; i < SYSTEMS; i += 1) { sb.how[i] = Math.floor(rand() * 3); sb.grown[i] = 1 + rand() * 5; }
  sb.moving.length = 0;
  for (let i = 0; i < SYSTEMS; i += 1) if (rand() > 0.6) sb.moving.push(i);
  for (const f of sb.free) { f.x += rand(); f.vy -= rand(); f.m += rand(); f.alive = !f.alive; f.heat = rand(); f.sx = rand(); }
  sb.well = rand() > 0.5 ? { x: rand(), y: rand(), z: rand() } : null;
  sb.touched = !sb.touched;
  sb.sparks[3] = rand();
  sb.flashes.push({ x: 1, y: 2, z: 3, age: 0, size: 1, heat: 1 });
  sb.grab = { what: 'free', index: 0, body: sb.free[0] ?? null };
}

const f32 = (a) => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('hex');
/** Everything a snapshot keeps, in a form that compares to the bit (NaN, -0). */
function image(sb) {
  const bits = (n) => { const b = Buffer.alloc(8); b.writeDoubleLE(n); return b.toString('hex'); };
  return JSON.stringify({
    free: sb.free.map((f) => Object.keys(f).sort().map((k) => [k, typeof f[k] === 'number' ? bits(f[k]) : f[k]])),
    off: f32(sb.off), vel: f32(sb.vel), how: f32(sb.how), grown: f32(sb.grown),
    moving: sb.moving, well: sb.well && [bits(sb.well.x), bits(sb.well.y), bits(sb.well.z)], touched: sb.touched,
  });
}

// Defaults.
{
  const r = R.newRewind();
  assert.deepEqual([r.every, r.most, r.snaps.length], [1, 120, 0], 'defaults: one a second, 120 kept, empty');
  assert.equal(R.newRewind(0, 0).every, 1, 'a bad every falls back to 1');
  assert.equal(R.newRewind(1, 0).most, 1, 'most is at least 1');
}

// 1 + 2 + 3 (restore side) + grab + identities. A run of states, ticked once a second; rewind to each exactly.
{
  const rand = rng(1);
  const sb = sandbox(rand, 40);
  const r = R.newRewind(1, 120);
  const images = [];
  for (let t = 0; t < 30; t += 1) {
    assert.equal(R.rewindTick(r, sb, t), true, `1: a snapshot at second ${t}`);
    images.push(image(sb));
    scramble(sb, rand);
    if (t % 3 === 0) sb.free.pop(); // a body removed
    if (t % 5 === 0) sb.free.push(freeBody(rand)); // a body added
  }
  const arrays = [sb.off, sb.vel, sb.how, sb.grown, sb.moving, sb.free];
  for (const back of [29, 7, 0, 3]) {
    // Make the live state differ from every snapshot, then go back.
    scramble(sb, rand);
    const newest = r.snaps.length - 1;
    const want = images[newest - Math.min(back, newest)];
    assert.equal(R.rewindBack(r, sb, back), true);
    assert.equal(image(sb), want, `1: ${back} s back restores that snapshot to the bit`);
    assert.equal(sb.grab, null, '1: a rewind lets go of the grab');
    assert.ok(sb.off === arrays[0] && sb.vel === arrays[1] && sb.how === arrays[2] && sb.grown === arrays[3] && sb.moving === arrays[4] && sb.free === arrays[5], '1: the sandbox keeps its own array objects');
    assert.equal(r.snaps.length, newest - Math.min(back, newest) + 1, '1: the ring holds the restored snapshot and the older ones');
    // Rewinding to a snapshot more than once is stable (the ring's copy was not spoiled by the restore).
    scramble(sb, rand);
    assert.equal(R.rewindBack(r, sb, 0), true);
    assert.equal(image(sb), want, `1: rewinding again to the same snapshot is exact (${back})`);
  }
  // Beyond the oldest: the oldest.
  assert.equal(R.rewindBack(r, sb, 9999), true);
  assert.equal(image(sb), images[0], '1: further back than the ring reaches gives the oldest');
  assert.equal(r.snaps.length, 1, '1: and only the oldest is left');
  // Not kept: sparks and flashes stay as they are.
  const sparksBefore = sb.sparks.slice();
  const flashes = sb.flashes.length;
  scramble(sb, rand);
  const sp = sb.sparks.slice();
  R.rewindBack(r, sb, 0);
  assert.deepEqual(sb.sparks, sp, '1: sparks are not restored');
  assert.ok(sb.flashes.length > flashes && sparksBefore.length === sp.length, '1: flashes are not restored');
}

// Bit exactness for awkward numbers.
{
  const rand = rng(2);
  const sb = sandbox(rand, 3);
  sb.free[0].x = NaN; sb.free[0].y = -0; sb.free[1].vx = Infinity; sb.free[1].m = 5e-324; sb.free[2].sx = NaN;
  sb.grown[0] = NaN; sb.off[1] = -0;
  sb.well = { x: -0, y: NaN, z: 1 };
  const r = R.newRewind();
  R.rewindTick(r, sb, 0);
  const img = image(sb);
  scramble(sb, rand);
  R.rewindBack(r, sb, 0);
  assert.equal(image(sb), img, '1: NaN, -0, Infinity and a denormal come back to the bit');
  assert.ok(Object.is(sb.free[0].y, -0) && Number.isNaN(sb.free[0].x), '1: -0 stays -0');
}

// 2. A merge (two bodies become one, a system swallowed, grown) and a removed body are undone.
{
  const rand = rng(3);
  const sb = sandbox(rand, 10);
  const r = R.newRewind();
  R.rewindTick(r, sb, 0);
  const img = image(sb);
  const [a, b] = sb.free;
  a.m += b.m; a.vx = (a.vx + b.vx) / 2; // the merged body
  sb.free.splice(1, 1); // the other is gone
  sb.free.splice(4, 1); // another removed
  sb.how[5] = 1; sb.grown[6] = 9; sb.moving.push(5);
  assert.equal(sb.free.length, 8);
  R.rewindBack(r, sb, 0);
  assert.equal(sb.free.length, 10, '2: both bodies are back');
  assert.equal(image(sb), img, '2: the merge is undone exactly');
}

// 3. No aliasing, both ways.
{
  const rand = rng(4);
  const sb = sandbox(rand, 6);
  const r = R.newRewind();
  R.rewindTick(r, sb, 0);
  const img = image(sb);
  // Live edited after the copy: the copy keeps its state.
  sb.free[0].x = 12345; sb.off[0] = 777; sb.how[0] = 2; sb.grown[0] = 31; sb.vel[0] = 5;
  sb.moving.push(63); sb.well = { x: 9, y: 9, z: 9 }; sb.touched = !sb.touched; sb.free.push(freeBody(rand));
  R.rewindBack(r, sb, 0);
  assert.equal(image(sb), img, '3: editing the live state did not touch the copy');
  // The restored live state edited: the ring's copy keeps its state (a second restore is exact).
  sb.free[0].x = -1; sb.off[0] = -1; sb.how[0] = 1; sb.grown[0] = -1; sb.vel[0] = -1;
  sb.moving.push(62); sb.well = { x: 8, y: 8, z: 8 }; sb.free.push(freeBody(rand));
  R.rewindBack(r, sb, 0);
  assert.equal(image(sb), img, '3: editing the restored state did not touch the ring');
  // Directly: no stored object, array or well is the live one.
  const snap = r.snaps[0];
  assert.ok(snap.off !== sb.off && snap.vel !== sb.vel && snap.how !== sb.how && snap.grown !== sb.grown && snap.moving !== sb.moving && snap.free !== sb.free, '3: arrays are not shared');
  for (let i = 0; i < snap.free.length; i += 1) assert.ok(snap.free[i] !== sb.free[i], '3: bodies are not shared');
  if (snap.well) assert.ok(snap.well !== sb.well, '3: the well is not shared');
  sb.well = { x: 1, y: 2, z: 3 };
  R.rewindTick(r, sb, 5); // anchors (a rewind was just made)
  assert.equal(R.rewindTick(r, sb, 6), true);
  assert.ok(r.snaps[1].well !== sb.well, '3: a stored well is a copy');
}

// 4. At most `most`, the oldest dropped first.
{
  const rand = rng(5);
  const sb = sandbox(rand, 2);
  const r = R.newRewind(1, 5);
  const images = [];
  for (let t = 0; t < 12; t += 1) {
    sb.free[0].x = t;
    sb.grown[0] = 100 + t;
    R.rewindTick(r, sb, t);
    images.push(image(sb));
    assert.ok(r.snaps.length <= 5, `4: never more than most (${r.snaps.length})`);
  }
  assert.equal(r.snaps.length, 5);
  assert.deepEqual(r.snaps.map((s) => s.free[0].x), [7, 8, 9, 10, 11], '4: the oldest are the ones dropped');
  R.rewindBack(r, sb, 4);
  assert.equal(image(sb), images[7], '4: the oldest kept is 4 s back from the newest');
  const one = R.newRewind(1, 1);
  R.rewindTick(one, sb, 0); R.rewindTick(one, sb, 1); R.rewindTick(one, sb, 2);
  assert.equal(one.snaps.length, 1, '4: most 1 keeps one');
}

// 5. A tick before `every` stores nothing; `every` is honoured (not 1 s only).
{
  const rand = rng(6);
  const sb = sandbox(rand, 2);
  const r = R.newRewind(2, 10);
  assert.equal(R.rewindTick(r, sb, 10), true, '5: the first tick stores');
  for (const t of [10, 10.5, 11, 11.99]) assert.equal(R.rewindTick(r, sb, t), false, `5: at ${t} (before 2 s) nothing is stored`);
  assert.equal(r.snaps.length, 1);
  assert.equal(R.rewindTick(r, sb, 12), true, '5: exactly every later it stores');
  assert.equal(R.rewindTick(r, sb, 13.9), false);
  assert.equal(R.rewindTick(r, sb, 14.1), true, '5: spacing runs from the last stored clock');
  assert.equal(r.snaps.length, 3);
  // Seconds count in snapshots: 2 s back with every = 2 is one snapshot back.
  sb.free[0].x = 4242;
  R.rewindBack(r, sb, 2);
  assert.equal(r.snaps.length, 2, '5: with every 2, 2 s back is one snapshot back');
  assert.equal(R.rewindTick(r, { ...sb, free: [] }, NaN), false, '5: a NaN clock stores nothing');
  assert.equal(R.rewindTick(r, sb, Infinity), false, '5: an infinite clock stores nothing');
}

// 6. An empty ring: false, nothing changed.
{
  const rand = rng(7);
  const sb = sandbox(rand, 5);
  const before = image(sb);
  const grab = sb.grab;
  const r = R.newRewind();
  assert.equal(R.rewindBack(r, sb, 3), false, '6: false on an empty ring');
  assert.equal(R.rewindBack(r, sb, 0), false);
  assert.equal(image(sb), before, '6: nothing changed');
  assert.equal(sb.grab, grab, '6: the grab is still held');
  assert.equal(r.snaps.length, 0);
  // A non-number is refused too, on a ring that has something.
  R.rewindTick(r, sb, 0);
  scramble(sb, rand);
  const live = image(sb);
  assert.equal(R.rewindBack(r, sb, NaN), false, '6: NaN seconds is refused');
  assert.equal(image(sb), live, '6: and changes nothing');
  assert.equal(r.snaps.length, 1);
}

// Seconds back counts from the newest, and the newer ones are dropped.
{
  const rand = rng(8);
  const sb = sandbox(rand, 2);
  const r = R.newRewind(1, 120);
  const marks = [];
  for (let t = 0; t < 10; t += 1) { sb.free[0].x = t * 10; marks.push(t * 10); R.rewindTick(r, sb, t); }
  R.rewindBack(r, sb, 0);
  assert.equal(sb.free[0].x, 90, '0 s back is the newest snapshot');
  assert.equal(r.snaps.length, 10, '0 s back drops nothing');
  R.rewindBack(r, sb, 1);
  assert.equal(sb.free[0].x, 80, '1 s back is the one before the newest');
  assert.equal(r.snaps.length, 9, 'the newer snapshot is gone');
  R.rewindBack(r, sb, 3);
  assert.equal(sb.free[0].x, 50, '3 s back from there');
  assert.deepEqual(r.snaps.map((s) => s.free[0].x), [0, 10, 20, 30, 40, 50], 'only the older ones and the restored one are left');
  R.rewindBack(r, sb, 0.4);
  assert.equal(sb.free[0].x, 50, '0.4 s rounds to 0 snapshots');
  R.rewindBack(r, sb, -5);
  assert.equal(sb.free[0].x, 50, 'a negative number is 0 s back');
}

// 7. Time going backwards restarts the spacing.
{
  const rand = rng(9);
  const sb = sandbox(rand, 2);
  const r = R.newRewind(1, 120);
  assert.equal(R.rewindTick(r, sb, 100), true);
  assert.equal(R.rewindTick(r, sb, 101), true);
  assert.equal(R.rewindTick(r, sb, 3), false, '7: the clock went back: nothing is stored');
  assert.equal(R.rewindTick(r, sb, 3.5), false, '7: spacing runs from the new clock (not stored at 3.5)');
  assert.equal(R.rewindTick(r, sb, 4), true, '7: stored one `every` after the new clock');
  assert.equal(r.snaps.length, 3);
  // Without the restart, a clock far behind would never store again until it passed 101.
  for (let t = 5; t <= 9; t += 1) R.rewindTick(r, sb, t);
  assert.equal(r.snaps.length, 8, '7: and goes on once a second');
  // After a rewind the spacing restarts too (the clock keeps going: anchor, then every).
  R.rewindBack(r, sb, 2);
  const n = r.snaps.length;
  assert.equal(R.rewindTick(r, sb, 10), false, 'after a rewind the first tick only anchors');
  assert.equal(R.rewindTick(r, sb, 10.5), false);
  assert.equal(R.rewindTick(r, sb, 11), true);
  assert.equal(r.snaps.length, n + 1);
}

// 8. Structured-clone safe (the ring, and the clone restores).
{
  const rand = rng(10);
  const sb = sandbox(rand, 20);
  const r = R.newRewind(1, 10);
  for (let t = 0; t < 4; t += 1) { R.rewindTick(r, sb, t); scramble(sb, rand); }
  let copy;
  assert.doesNotThrow(() => { copy = structuredClone(r); }, '8: the ring survives a structured clone');
  const want = image(sb);
  assert.deepEqual(copy, r, '8: the clone equals the ring');
  const sb2 = sandbox(rng(99), 3);
  R.rewindBack(copy, sb2, 2);
  R.rewindBack(r, sb, 2);
  assert.equal(image(sb2), image(sb), '8: the cloned ring restores the same state');
  assert.notEqual(image(sb), want);
  assert.doesNotThrow(() => structuredClone(r.snaps[0]));
}

// A tick never mutates its inputs (frozen ones).
{
  const rand = rng(11);
  const sb = sandbox(rand, 4);
  Object.freeze(sb.free);
  for (const f of sb.free) Object.freeze(f);
  Object.freeze(sb.moving);
  if (sb.well) Object.freeze(sb.well);
  Object.freeze(sb);
  const before = image(sb);
  const r = R.newRewind();
  assert.doesNotThrow(() => R.rewindTick(r, sb, 0), 'a frozen sandbox is fine to tick');
  assert.equal(image(sb), before);
  assert.equal(r.snaps.length, 1);
}

// 9. No Math.random, no clock read.
{
  const body = code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  assert.ok(!/Math\.random/.test(body), '9: no Math.random');
  assert.ok(!/Date\.now|new Date|performance\.now|process\.hrtime|requestAnimationFrame|setTimeout|setInterval/.test(body), '9: no clock read');
  // Run it with those made to throw.
  const rand = rng(12);
  const sb = sandbox(rand, 3);
  const realRandom = Math.random;
  const realNow = Date.now;
  const realPerf = performance.now;
  Math.random = () => { throw new Error('Math.random called'); };
  Date.now = () => { throw new Error('Date.now called'); };
  performance.now = () => { throw new Error('performance.now called'); };
  try {
    const r = R.newRewind();
    for (let t = 0; t < 5; t += 1) R.rewindTick(r, sb, t);
    R.rewindBack(r, sb, 2);
  } finally {
    Math.random = realRandom; Date.now = realNow; performance.now = realPerf;
  }
}

console.log('check-cyclical-rewind: all claims held');
