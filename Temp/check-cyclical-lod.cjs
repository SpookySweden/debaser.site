/**
 * CYCLICAL OMEGA's LOD rung picker (app/lib/backdrops/cyclical/lod.ts, D9 (a)), held from depth sequences this check builds:
 *   1. the rung changes only past a band edge times (1 +- hysteresis): z jittering at an edge never flaps;
 *   2. prefetch names the next rung when z will cross within prefetchS at the current vz, null when still or moving away;
 *   3. never skips a rung on a jump: each is reported in turn over successive calls, unless told it is a teleport;
 *   4. lodAt allocates nothing per call (1M calls, heap compared with a control loop);
 *   5. clone-safe: a structuredClone of a Lod mid-run behaves identically after;
 *   6. stays within 0..bands.length; bad bands (empty, NaN, Infinity, unsorted, equal) are refused with a RangeError;
 *      inputs (frozen here) are never mutated.
 * The module is transpiled in memory (no files written). LOD_SRC names another source to test (the mutate script's plants).
 * Run: node Temp/check-cyclical-lod.cjs
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const v8 = require('node:v8');
const vm = require('node:vm');
const ts = require('typescript');

const SRC = process.env.LOD_SRC || path.join(__dirname, '..', 'app', 'lib', 'backdrops', 'cyclical', 'lod.ts');
const js = ts.transpileModule(fs.readFileSync(SRC, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
const mod = { exports: {} };
new Function('module', 'exports', js)(mod, mod.exports);
const L = mod.exports;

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

const BANDS = Object.freeze([2, 9, 40]); // up lines (h 0.1): 2.2, 9.9, 44; down lines: 1.8, 8.1, 36
const H = 0.1;
const PS = 2;
const TELE = { teleport: true };
const mk = (bands = BANDS, hysteresis = H, prefetchS = PS) => L.newLod(bands, { hysteresis, prefetchS });
/** Calls lodAt and copies the (reused) result. */
const at = (l, z, vz = 0, o) => {
  const r = L.lodAt(l, z, vz, o);
  return { rung: r.rung, prefetch: r.prefetch };
};
/** A z well inside rung k of BANDS. */
const centre = (k) => (k === 0 ? BANDS[0] * 0.5 : k === BANDS.length ? BANDS[BANDS.length - 1] * 2 : (BANDS[k - 1] + BANDS[k]) / 2);
/** A Lod standing on rung k. */
const on = (k) => {
  const l = mk();
  at(l, centre(k), 0, TELE);
  assert.equal(l.rung, k, `setup: standing on rung ${k}`);
  return l;
};

// Shape and defaults.
{
  const l = L.newLod([5, 50]);
  assert.equal(l.rung, 0, 'starts at rung 0');
  assert.equal(at(l, 1).rung, 0);
  assert.doesNotThrow(() => structuredClone(l), 'plain data');
  assert.deepEqual(structuredClone(l), l);
  assert.ok(L.DEFAULT_HYSTERESIS > 0 && L.DEFAULT_HYSTERESIS < 1);
  assert.equal(L.lodAt(l, 1, 0), L.lodAt(l, 1, 0), 'the result object is reused');
}

// 1. Hysteresis: the edge times (1 +- h), and no flapping on jitter.
for (let e = 0; e < BANDS.length; e += 1) {
  const edge = BANDS[e];
  const up = edge * (1 + H);
  const dn = edge * (1 - H);
  const g = on(e);
  assert.equal(at(g, up * 0.9999).rung, e, `1: just under ${up} stays on rung ${e}`);
  assert.equal(at(g, edge).rung, e, `1: the edge ${edge} itself does not move rung ${e}`);
  assert.equal(at(g, up * 1.0001).rung, e + 1, `1: past ${up} moves to rung ${e + 1}`);
  assert.equal(at(g, edge).rung, e + 1, `1: back at the edge ${edge} keeps rung ${e + 1}`);
  assert.equal(at(g, dn * 1.0001).rung, e + 1, `1: just over ${dn} keeps rung ${e + 1}`);
  assert.equal(at(g, dn * 0.9999).rung, e, `1: under ${dn} drops to rung ${e}`);
  // Jitter inside the margin, from either side, 100k calls, with any vz: never a change.
  const rand = rng(10 + e);
  for (const start of [e, e + 1]) {
    const j = on(start);
    let changes = 0;
    for (let i = 0; i < 100_000; i += 1) {
      const z = dn * 1.0001 + (up * 0.9999 - dn * 1.0001) * rand();
      if (L.lodAt(j, z, (rand() - 0.5) * 20).rung !== start) changes += 1;
    }
    assert.equal(changes, 0, `1: jitter inside the margin of edge ${edge} from rung ${start} changed the rung ${changes} times`);
  }
}
{
  // A zig-zag across the edge's whole margin changes the rung only twice for two full crossings.
  const l = on(0);
  let changes = 0;
  let prev = 0;
  for (let i = 0; i < 4000; i += 1) {
    const z = 2 + 1.0 * Math.sin(i / 40); // 1..3, the margin is 1.8..2.2
    const r = L.lodAt(l, z, 0).rung;
    if (r !== prev) changes += 1;
    prev = r;
  }
  assert.ok(changes >= 2 && changes <= 2 * Math.ceil(4000 / 40 / (2 * Math.PI)) + 2, `1: a sine across the edge changes ${changes} times, once per real crossing`);
  // No hysteresis: the edge itself, no margin.
  const z0 = mk(BANDS, 0);
  assert.equal(at(z0, 2).rung, 1, '1: with no hysteresis z at the edge moves up');
  assert.equal(at(z0, 1.9999).rung, 0, '1: and just under moves down');
  // Negative edges (a log depth): the margin is the size of the edge, so up stays above down.
  const neg = mk([-10, -1, 4], 0.1);
  assert.equal(at(neg, -9.5).rung, 0, '1: negative edge: inside the margin keeps rung 0');
  assert.equal(at(neg, -8.9).rung, 1, '1: negative edge: past the up line (-9) moves up');
  assert.equal(at(neg, -10.5).rung, 1, '1: negative edge: inside the margin keeps rung 1');
  assert.equal(at(neg, -11.1).rung, 0, '1: negative edge: past the down line (-11) drops');
}

// 2. Prefetch.
{
  const l = on(0);
  assert.equal(at(l, 1, 0).prefetch, null, '2: still: null');
  assert.equal(at(l, 1, 0.7).prefetch, 1, '2: 1 + 0.7 x 2 = 2.4, past the up line 2.2 within 2 s: rung 1');
  assert.equal(at(l, 1, 0.5).prefetch, null, '2: 1 + 0.5 x 2 = 2.0, short of 2.2: null');
  assert.equal(at(l, 1, -5).prefetch, null, '2: moving away (and no rung below): null');
  assert.equal(at(l, 1, 0.7).rung, 0, '2: asking for the prefetch does not move the rung');
  const m = on(1); // z 5.5
  assert.equal(at(m, 5.5, -2).prefetch, 0, '2: heading down: 5.5 - 4 = 1.5 under 1.8: rung 0');
  assert.equal(at(m, 5.5, -1).prefetch, null, '2: heading down but 3.5 is still above 1.8: null');
  assert.equal(at(m, 5.5, 0.1).prefetch, null, '2: moving away from the upper edge too slowly to reach it: null');
  assert.equal(at(m, 5.5, 3).prefetch, 2, '2: heading up: 5.5 + 6 = 11.5 past 9.9: rung 2');
  assert.equal(at(m, 5.5, 1.5).prefetch, null, '2: 5.5 + 3 = 8.5 short of 9.9: null');
  assert.equal(at(m, 5.5, NaN).prefetch, null, '2: NaN vz: null');
  assert.equal(at(m, 5.5, Infinity).prefetch, null, '2: infinite vz: null');
  assert.equal(at(m, 5.5, -Infinity).prefetch, null, '2: -infinite vz: null');
  const last = on(3);
  assert.equal(at(last, 100, 1e6).prefetch, null, '2: on the last rung nothing is beyond');
  // prefetchS is the horizon.
  const s1 = mk(BANDS, H, 1);
  at(s1, 5.5, 0, TELE);
  assert.equal(at(s1, 5.5, 3).prefetch, null, '2: with a 1 s horizon 5.5 + 3 = 8.5 is short');
  assert.equal(at(s1, 5.5, 5).prefetch, 2, '2: with a 1 s horizon 5.5 + 5 = 10.5 is past');
  const s0 = mk(BANDS, H, 0);
  at(s0, 5.5, 0, TELE);
  assert.equal(at(s0, 5.5, 1e9).prefetch, null, '2: a 0 s horizon looks at nothing ahead');
  // It names the rung the rung will be after this call's own step (a pending one-rung walk included).
  const w = mk();
  const r = at(w, 100, 1); // steps 0 -> 1; heading up, z already past the next line
  assert.deepEqual(r, { rung: 1, prefetch: 2 }, '2: mid-walk it names the rung after the one just reported');
}

// 3. Never skips a rung on a jump.
{
  const l = mk();
  const seen = [];
  for (let i = 0; i < 6; i += 1) seen.push(at(l, 1000, 0).rung);
  assert.deepEqual(seen, [1, 2, 3, 3, 3, 3], '3: a jump to far out reports 1, 2, 3 in turn');
  const back = [];
  for (let i = 0; i < 6; i += 1) back.push(at(l, 0, 0).rung);
  assert.deepEqual(back, [2, 1, 0, 0, 0, 0], '3: a jump back reports 2, 1, 0 in turn');
  // Teleport settles at once, and still counts the margin from where it was.
  const t = mk();
  assert.equal(at(t, 1000, 0, TELE).rung, 3, '3: teleport far out lands on 3');
  assert.equal(at(t, -1000, 0, TELE).rung, 0, '3: teleport back lands on 0');
  const t2 = mk();
  assert.equal(at(t2, 2.1, 0, TELE).rung, 0, '3: teleport into the margin of the edge from rung 0 stays on 0');
  const t3 = on(1);
  assert.equal(at(t3, 2.1, 0, TELE).rung, 1, '3: ...and from rung 1 stays on 1');
  // placeLod settles like a teleport for a first call.
  const p = mk();
  assert.equal(L.placeLod(p, 25), 2, '3: placeLod puts the first call on its rung');
  assert.equal(p.rung, 2);
  assert.equal(L.placeLod(p, NaN), 2, '3: placeLod with junk changes nothing');
  // Random jumps: never more than one rung per call, and the walk ends where a teleport would.
  const rand = rng(3);
  const w = mk([1, 3, 10, 30, 100, 300], 0.15, 1);
  for (let i = 0; i < 20_000; i += 1) {
    const before = w.rung;
    const z = rand() < 0.3 ? rand() * 600 : w.rung * 0 + rand() * 6 - 1;
    const r = L.lodAt(w, z, (rand() - 0.5) * 10).rung;
    assert.ok(Math.abs(r - before) <= 1, `3: moved ${before} -> ${r} in one call`);
    if (i % 50 === 0) {
      const k = w.rung;
      for (let j = 0; j < 8; j += 1) L.lodAt(w, z, 0);
      const ref = L.newLod(w.bands, { hysteresis: 0.15, prefetchS: 1 });
      ref.rung = k;
      L.lodAt(ref, z, 0, TELE);
      assert.equal(w.rung, ref.rung, '3: a walk of calls ends where a teleport does');
    }
  }
}

// 4. lodAt allocates nothing per call.
{
  v8.setFlagsFromString('--expose-gc');
  const gc = vm.runInNewContext('gc');
  const l = L.newLod([2, 9, 40, 200, 900], { hysteresis: 0.1, prefetchS: 2 });
  const rand = rng(4);
  const noise = new Float64Array(4096);
  for (let i = 0; i < noise.length; i += 1) noise[i] = rand();
  const grow = (body) => {
    gc();
    let prev = process.memoryUsage().heapUsed;
    let up = 0;
    for (let i = 0; i < 1_000_000; i += 1) {
      body(i);
      if (i % 1000 === 999) {
        const now = process.memoryUsage().heapUsed;
        if (now > prev) up += now - prev;
        prev = now;
      }
    }
    return up;
  };
  const z = new Float64Array(1); // a closure variable holding a double would itself allocate a number on each write
  const sink = new Int32Array(2);
  const run = () =>
    grow((i) => {
      const n = noise[i & 4095];
      // Whole numbers, so the harness boxes no number of its own; sweeps, jumps and teleports run every branch.
      z[0] = ((i >> 6) & 1023) * (1 + ((i >> 16) & 1)) + (n * 8) | 0;
      const r = L.lodAt(l, z[0], ((i >> 9) & 1 ? 3 : -3) * ((i >> 11) & 3), i % 997 === 0 ? TELE : undefined);
      sink[0] += r.rung;
      if (r.prefetch !== null) sink[1] += r.prefetch;
    });
  run(); // warm up the JIT
  const control = grow(() => {});
  const used = run();
  const slack = 1_000_000;
  assert.ok(used <= control + slack, `4: lodAt grew the heap by ${used} bytes over 1M calls (control ${control})`);
}

// 5. Clone-safe: a clone made mid-run behaves identically afterwards, and is its own object.
{
  const l = mk([1, 3, 10, 30], 0.12, 1.5);
  const rand = rng(5);
  for (let i = 0; i < 700; i += 1) L.lodAt(l, rand() * 60, (rand() - 0.5) * 20);
  const c = structuredClone(l);
  assert.deepEqual(c, l, '5: the clone equals the original');
  assert.notStrictEqual(c.out, l.out, '5: the clone has its own result object');
  const r1 = rng(55);
  const r2 = rng(55);
  for (let i = 0; i < 20_000; i += 1) {
    const zz = r1() * 60;
    const vv = (r1() - 0.5) * 20;
    const tele = r1() < 0.01;
    const a = at(l, zz, vv, tele ? TELE : undefined);
    const zz2 = r2() * 60;
    const vv2 = (r2() - 0.5) * 20;
    const tele2 = r2() < 0.01;
    const b = at(c, zz2, vv2, tele2 ? TELE : undefined);
    assert.deepEqual(a, b, `5: step ${i}: original and clone agree`);
  }
  assert.deepEqual(c, l);
}

// 6. Bounds, bad bands, inputs.
{
  const rand = rng(6);
  for (const n of [1, 2, 5]) {
    const bands = Array.from({ length: n }, (_, i) => 3 * 2 ** i);
    const l = L.newLod(bands, { hysteresis: 0.2, prefetchS: 3 });
    const junk = [NaN, Infinity, -Infinity, 1e300, -1e300, undefined];
    for (let i = 0; i < 100_000; i += 1) {
      const z = i % 11 === 0 ? junk[i % junk.length] : rand() * 3 * 2 ** n * 1.5 - 2;
      const r = L.lodAt(l, z, i % 13 === 0 ? junk[i % junk.length] : (rand() - 0.5) * 100, i % 29 === 0 ? TELE : undefined);
      assert.ok(Number.isInteger(r.rung) && r.rung >= 0 && r.rung <= n, `6: rung ${r.rung} outside 0..${n}`);
      assert.ok(r.prefetch === null || (Number.isInteger(r.prefetch) && r.prefetch >= 0 && r.prefetch <= n), `6: prefetch ${r.prefetch} outside 0..${n}`);
      assert.equal(r.rung, l.rung);
    }
  }
  // Junk z changes nothing and prefetches nothing.
  const j = on(2);
  for (const z of [NaN, Infinity, -Infinity, undefined]) assert.deepEqual(at(j, z, 5, TELE), { rung: 2, prefetch: null }, `6: z = ${z} is ignored`);
  // Bad bands are refused with a RangeError.
  for (const [name, bad] of [
    ['empty', []],
    ['NaN', [1, NaN, 5]],
    ['Infinity', [1, Infinity]],
    ['-Infinity', [-Infinity, 1]],
    ['unsorted', [5, 2, 9]],
    ['equal edges', [2, 2, 9]],
    ['a string', [1, '2', 3]],
    ['undefined edge', [1, undefined]],
    ['not an array', 5],
    ['undefined', undefined],
  ]) assert.throws(() => L.newLod(bad), RangeError, `6: ${name} bands are refused`);
  for (const [name, o] of [
    ['hysteresis 1', { hysteresis: 1 }],
    ['negative hysteresis', { hysteresis: -0.1 }],
    ['NaN hysteresis', { hysteresis: NaN }],
    ['negative prefetchS', { prefetchS: -1 }],
    ['NaN prefetchS', { prefetchS: NaN }],
    ['infinite prefetchS', { prefetchS: Infinity }],
  ]) assert.throws(() => L.newLod([1, 2], o), RangeError, `6: ${name} is refused`);
  // Inputs: frozen bands are fine, never mutated, and not kept by reference.
  const frozen = Object.freeze([4, 8, 16]);
  const f = L.newLod(frozen);
  assert.deepEqual([...frozen], [4, 8, 16]);
  assert.notStrictEqual(f.bands, frozen, '6: the Lod keeps its own copy of the bands');
  assert.doesNotThrow(() => at(f, 10, 1, Object.freeze({ teleport: true })), '6: a frozen opts is fine');
  assert.equal(f.rung, 2);
  // Rung of a one-band Lod: 2 rungs.
  const one = L.newLod([10]);
  assert.equal(at(one, 100, 0, TELE).rung, 1);
  assert.equal(at(one, -100, 0, TELE).rung, 0);
  assert.equal(L.rungOfLod(one), 0);
  // resetLod goes home.
  const rs = on(3);
  L.resetLod(rs);
  assert.deepEqual([rs.rung, rs.out.rung, rs.out.prefetch], [0, 0, null], '6: resetLod goes back to rung 0');
}

console.log('check-cyclical-lod: OK');
