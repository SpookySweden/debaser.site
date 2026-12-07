/**
 * CYCLICAL OMEGA's prefetch picker (app/lib/backdrops/cyclical/prefetch.ts, D9 (a)), held from inputs this check builds itself:
 *   1. defaults, plain data, structured-clone safe;
 *   2. the candidate is the dot nearest the pointer (both axes), ties to the first; dots ahead along the heading beat dots behind;
 *   3. hysteresis: a wobble between two dots never thrashes (changes over a simulated minute); a lead under switchMargin never
 *      wins; a lead by the margin wins only after holdMs, not before; a slow real move does switch; a rival that loses the
 *      lead starts its hold over; a held dot out of reach hands over at once;
 *   4. null when zoom is under zoomShare of zoomMost (exactly at it is not), and when no dot is within reach (the edge is in);
 *      zooming out forgets the held dot;
 *   5. deterministic: Math.random, Date.now and performance.now throw during the run; two pickers on one script agree;
 *   6. prefetchAt allocates nothing per call for column inputs (1M calls, heap compared with a control loop);
 *   7. clone-safe mid-run (a clone carries on identically); junk (NaN pointer, empty dots, NaN heading...) never throws;
 *      frozen inputs and typed columns come back unchanged.
 * The module is transpiled in memory (no files written). PREFETCH_SRC names another source to test (the mutate script's plants).
 * Run: node Temp/check-cyclical-prefetch.cjs
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const v8 = require('node:v8');
const vm = require('node:vm');
const ts = require('typescript');

const SRC = process.env.PREFETCH_SRC || path.join(__dirname, '..', 'app', 'lib', 'backdrops', 'cyclical', 'prefetch.ts');
const js = ts.transpileModule(fs.readFileSync(SRC, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
const mod = { exports: {} };
new Function('module', 'exports', js)(mod, mod.exports);
const P = mod.exports;

/** A small seeded random, so every run is the same. */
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

const ZM = 10; // zoomMost
const view = (px, py, heading = null, zoom = ZM) => ({ px, py, heading, zoom, zoomMost: ZM });
const dot = (seed, x, y) => ({ seed, x, y });
const FRAME = 1000 / 60;

// Determinism guard: nothing in the module may read a clock or a random while the check runs it.
const real = { random: Math.random, now: Date.now, perf: globalThis.performance && globalThis.performance.now };
const stubs = () => {
  Math.random = () => { throw new Error('Math.random read'); };
  Date.now = () => { throw new Error('Date.now read'); };
  if (globalThis.performance) globalThis.performance.now = () => { throw new Error('performance.now read'); };
};
const unstub = () => {
  Math.random = real.random;
  Date.now = real.now;
  if (globalThis.performance) globalThis.performance.now = real.perf;
};
const src = fs.readFileSync(SRC, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
assert.ok(!/Math\.random|Date\.now|performance\.now|new Date\b/.test(src), '5: no random or clock in the source');

try {
  stubs();

  // 1. Defaults, plain data.
  {
    const d = P.newPrefetch();
    assert.deepEqual([d.holdMs, d.switchMargin, d.reach, d.zoomShare], [400, 0.15, 120, 0.6], '1: defaults');
    assert.equal(P.heldOf(d), null);
    assert.doesNotThrow(() => structuredClone(d), '1: structured-clone safe');
    assert.deepEqual(structuredClone(d), d);
    assert.equal(typeof d, 'object');
    for (const k of Object.keys(d)) assert.ok(['number', 'boolean'].includes(typeof d[k]), `1: ${k} is plain`);
    const o = P.newPrefetch({ holdMs: 50, switchMargin: 0.4, reach: 30 });
    assert.deepEqual([o.holdMs, o.switchMargin, o.reach], [50, 0.4, 30], '1: options taken');
    const bad = P.newPrefetch({ holdMs: NaN, switchMargin: -1, reach: 0 });
    assert.deepEqual([bad.holdMs, bad.switchMargin, bad.reach], [400, 0.15, 120], '1: junk options fall back to the defaults');
  }

  // 2. The candidate: nearest, both axes; ahead beats behind.
  {
    const p = P.newPrefetch();
    const dots = [dot(11, 100, 100), dot(22, 160, 100), dot(33, 100, 180)];
    assert.equal(P.prefetchAt(p, view(105, 98), dots, 0), 11, '2: nearest to the pointer');
    const q = P.newPrefetch();
    assert.equal(P.prefetchAt(q, view(158, 102), dots, 0), 22, '2: another pointer, another dot');
    const r = P.newPrefetch();
    assert.equal(P.prefetchAt(r, view(100, 170), dots, 0), 33, '2: nearest in y too (a dot straight below)');
    // Ties go to the first dot.
    const t = P.newPrefetch();
    assert.equal(P.prefetchAt(t, view(130, 100), [dot(5, 100, 100), dot(6, 160, 100)], 0), 5, '2: an exact tie goes to the first');
    const t2 = P.newPrefetch();
    assert.equal(P.prefetchAt(t2, view(130, 100), [dot(6, 160, 100), dot(5, 100, 100)], 0), 6, '2: ...whichever is first');

    // Equidistant either side: heading toward one picks it, toward the other picks that, none picks the first.
    const pair = [dot(1, 70, 100), dot(2, 130, 100)];
    for (const [h, want] of [[[1, 0], 2], [[-1, 0], 1], [[5, 0.001], 2], [[-40, 0], 1], [null, 1]]) {
      const a = P.newPrefetch();
      assert.equal(P.prefetchAt(a, view(100, 100, h), pair, 0), want, `2: heading ${JSON.stringify(h)} picks ${want}`);
    }
    // Heading across the pair favours neither: the first (tie).
    const across = P.newPrefetch();
    assert.equal(P.prefetchAt(across, view(100, 100, [0, 1]), pair, 0), 1, '2: heading across favours neither');
    // A dot a little behind but nearer loses to one ahead; a dot far behind-near still beats one ahead and far.
    const ahead = P.newPrefetch();
    assert.equal(P.prefetchAt(ahead, view(100, 100, [1, 0]), [dot(1, 70, 100), dot(2, 128, 100)], 0), 2, '2: ahead beats equally near behind');
    const mixed = P.newPrefetch();
    assert.equal(P.prefetchAt(mixed, view(100, 100, [1, 0]), [dot(1, 92, 100), dot(2, 200, 100)], 0), 1, '2: a much nearer dot behind still beats a far one ahead');
    // A dot under the pointer wins whatever the heading (direction means nothing there).
    for (const h of [[1, 0], [-1, 0], [0, 1], null]) {
      const u = P.newPrefetch();
      assert.equal(P.prefetchAt(u, view(100, 100, h), [dot(1, 100, 100), dot(2, 110, 100)], 0), 1, '2: under the pointer wins');
    }
    // Heading's length does not matter.
    const s1 = P.newPrefetch();
    const s2 = P.newPrefetch();
    assert.equal(P.prefetchAt(s1, view(100, 100, [0.001, 0]), pair, 0), P.prefetchAt(s2, view(100, 100, [900, 0]), pair, 0), '2: only the direction counts');
  }

  // 3. Hysteresis.
  {
    const A = dot(1, 100, 100);
    const B = dot(2, 140, 100);
    const run = (opts, ms, px, heading = null) => {
      const p = P.newPrefetch(opts);
      const log = [];
      let last = null;
      let changes = 0;
      for (let t = 0; t <= ms; t += FRAME) {
        const r = P.prefetchAt(p, view(px(t), 100, heading), [A, B], t);
        if (last !== null && r !== last) changes += 1;
        if (r !== last) log.push({ t, r });
        last = r;
      }
      return { changes, log };
    };
    // A fast wobble between the dots: the pointer crosses the middle every 200 ms (period 400 = holdMs).
    const fast = run({}, 60_000, (t) => 120 + 30 * Math.sin((t / 400) * 2 * Math.PI));
    assert.equal(fast.changes, 0, `3: a pointer wobbling between two dots changed ${fast.changes} times in a minute`);
    const wobble2 = run({}, 60_000, (t) => 120 + 15 * Math.sin((t / 90) * 2 * Math.PI));
    assert.equal(wobble2.changes, 0, `3: a wobble just around the middle changed ${wobble2.changes} times`);
    // Jitter: pseudo-random hops between the two dots every frame.
    const rand = rng(3);
    const jit = run({}, 60_000, () => 100 + 40 * rand());
    assert.ok(jit.changes <= 2, `3: random jitter changed ${jit.changes} times in a minute`);
    // The held dot is the first one seen, and a slow honest swing does switch (so it is not stuck): period 6 s, dwell 3 s per side.
    const slow = run({}, 60_000, (t) => 120 + 30 * Math.sin((t / 6000) * 2 * Math.PI));
    assert.ok(slow.changes >= 17 && slow.changes <= 20, `3: a slow swing switches about once per half period (${slow.changes})`);

    // A lead under the margin never wins, however long: pointer a little nearer B (score diff 0.05 < 0.15).
    // (A is held first from 100; then B leads by 0.017 for two minutes.)
    const near = run({}, 120_000, (t) => (t < 100 ? 100 : 121));
    assert.equal(near.changes, 0, '3: a lead under switchMargin never wins');
    assert.equal(near.log.length, 1, '3: ...and only the first pick is ever logged');

    // Just over the margin wins, but not before holdMs: pointer at 130 (A 30 away, B 10 away; diff = 20/120 = 0.167 > 0.15) after a start at A.
    const p = P.newPrefetch({ holdMs: 500 });
    assert.equal(P.prefetchAt(p, view(100, 100), [A, B], 0), 1);
    let t = 1000;
    assert.equal(P.prefetchAt(p, view(130, 100), [A, B], t), 1, '3: the lead starts the hold, no switch yet');
    assert.equal(P.prefetchAt(p, view(130, 100), [A, B], t + 499), 1, '3: 499 ms of lead is not enough');
    assert.equal(P.prefetchAt(p, view(130, 100), [A, B], t + 500), 2, '3: 500 ms of lead switches');
    assert.equal(P.heldOf(p), 2);
    // ...and back again the same way.
    t += 600;
    assert.equal(P.prefetchAt(p, view(105, 100), [A, B], t), 2);
    assert.equal(P.prefetchAt(p, view(105, 100), [A, B], t + 499), 2);
    assert.equal(P.prefetchAt(p, view(105, 100), [A, B], t + 500), 1, '3: and back');

    // A rival that loses the lead starts over: 400 ms of lead, one frame under the margin, then the clock restarts.
    const q = P.newPrefetch({ holdMs: 500 });
    P.prefetchAt(q, view(100, 100), [A, B], 0);
    P.prefetchAt(q, view(130, 100), [A, B], 1000);
    assert.equal(P.prefetchAt(q, view(130, 100), [A, B], 1400), 1);
    assert.equal(P.prefetchAt(q, view(125, 100), [A, B], 1450), 1, '3: the lead lapses (B still nearer, but under the margin)');
    assert.equal(P.prefetchAt(q, view(130, 100), [A, B], 1500), 1, '3: it leads again: a fresh hold');
    assert.equal(P.prefetchAt(q, view(130, 100), [A, B], 1999), 1, '3: the earlier 400 ms do not count');
    assert.equal(P.prefetchAt(q, view(130, 100), [A, B], 2000), 2, '3: a whole holdMs of the new lead switches');

    // A different rival restarts the hold too: held A, B leads, then C leads: C needs its own holdMs.
    const C = dot(3, 60, 100);
    const w = P.newPrefetch({ holdMs: 500, reach: 200 });
    P.prefetchAt(w, view(100, 100), [A, B, C], 0);
    assert.equal(P.prefetchAt(w, view(140, 100), [A, B, C], 1000), 1);
    assert.equal(P.prefetchAt(w, view(60, 100), [A, B, C], 1400), 1);
    assert.equal(P.prefetchAt(w, view(60, 100), [A, B, C], 1899), 1, '3: another rival does not inherit the first one\'s hold');
    assert.equal(P.prefetchAt(w, view(60, 100), [A, B, C], 1900), 3);

    // holdMs 0 and switchMargin 0: no hysteresis at all, it follows the nearest.
    const z = P.newPrefetch({ holdMs: 0, switchMargin: 0 });
    assert.equal(P.prefetchAt(z, view(100, 100), [A, B], 0), 1);
    assert.equal(P.prefetchAt(z, view(139, 100), [A, B], 1), 2, '3: with no hold and no margin it follows at once');

    // A held dot that leaves reach (or the list) hands over at once, hold or not.
    const g = P.newPrefetch({ holdMs: 60_000, reach: 50 });
    assert.equal(P.prefetchAt(g, view(100, 100), [A, B], 0), 1);
    assert.equal(P.prefetchAt(g, view(160, 100), [A, B], 10), 2, '3: out of reach hands over at once');
    assert.equal(P.prefetchAt(g, view(140, 100), [B], 20), 2);
    assert.equal(P.prefetchAt(g, view(100, 100), [A], 30), 1, '3: the held dot gone from the list: the best takes over at once');
    const h2 = P.newPrefetch({ holdMs: 60_000 });
    P.prefetchAt(h2, view(100, 100), [A, B], 0);
    assert.equal(P.prefetchAt(h2, view(140, 100), [B], 10), 2, '3: held dot removed from the list');
    // The time going backwards restarts a hold rather than switching on a negative gap.
    const back = P.newPrefetch({ holdMs: 500 });
    P.prefetchAt(back, view(100, 100), [A, B], 5000);
    P.prefetchAt(back, view(130, 100), [A, B], 5100);
    assert.equal(P.prefetchAt(back, view(130, 100), [A, B], 100), 1, '3: time going back does not switch');
    assert.equal(P.prefetchAt(back, view(130, 100), [A, B], 599), 1);
    assert.equal(P.prefetchAt(back, view(130, 100), [A, B], 600), 2);
  }

  // 4. Null rules.
  {
    const dots = [dot(1, 100, 100)];
    const p = P.newPrefetch();
    assert.equal(P.prefetchAt(p, view(100, 100, null, 0), dots, 0), null, '4: zoomed fully out is null');
    assert.equal(P.prefetchAt(p, view(100, 100, null, 0.59 * ZM), dots, 0), null, '4: under the share is null');
    assert.equal(P.prefetchAt(p, view(100, 100, null, 0.6 * ZM), dots, 0), 1, '4: exactly at the share is not null');
    assert.equal(P.prefetchAt(p, view(100, 100, null, ZM), dots, 0), 1);
    assert.equal(P.prefetchAt(p, view(100, 100, null, ZM * 3), dots, 0), 1, '4: zoomed past most is fine');
    const share = P.newPrefetch({ zoomShare: 0.9 });
    assert.equal(P.prefetchAt(share, view(100, 100, null, 0.8 * ZM), dots, 0), null, '4: zoomShare is an option');
    // Reach: the edge is in, just past is out.
    const r = P.newPrefetch({ reach: 50 });
    assert.equal(P.prefetchAt(r, view(150, 100), dots, 0), 1, '4: a dot exactly at reach is in');
    const r2 = P.newPrefetch({ reach: 50 });
    assert.equal(P.prefetchAt(r2, view(150.5, 100), dots, 0), null, '4: just past reach is out');
    const r3 = P.newPrefetch();
    assert.equal(P.prefetchAt(r3, view(100, 100), [], 0), null, '4: no dots is null');
    assert.equal(P.prefetchAt(r3, view(5000, 5000), [dot(1, 0, 0), dot(2, 9, 9)], 0), null, '4: no dot near is null');
    // Zooming out forgets the held dot: coming back, the best wins at once with a long hold.
    const f = P.newPrefetch({ holdMs: 60_000 });
    const A = dot(1, 100, 100);
    const B = dot(2, 140, 100);
    assert.equal(P.prefetchAt(f, view(100, 100), [A, B], 0), 1);
    assert.equal(P.prefetchAt(f, view(140, 100, null, 1), [A, B], 10), null);
    assert.equal(P.heldOf(f), null, '4: zooming out forgets the held dot');
    assert.equal(P.prefetchAt(f, view(140, 100), [A, B], 20), 2, '4: back in, the nearest takes it at once');
    // Same when the pointer leaves every dot.
    const e = P.newPrefetch({ holdMs: 60_000 });
    P.prefetchAt(e, view(100, 100), [A, B], 0);
    assert.equal(P.prefetchAt(e, view(9000, 9000), [A, B], 10), null);
    assert.equal(P.prefetchAt(e, view(140, 100), [A, B], 20), 2, '4: after nothing was near, the hold is gone');
  }

  // 5. Deterministic.
  {
    const rand = rng(5);
    const dots = [];
    for (let i = 0; i < 40; i += 1) dots.push(dot(1000 + i, rand() * 600, rand() * 400));
    const script = [];
    let t = 0;
    for (let i = 0; i < 4000; i += 1) {
      t += 8 + rand() * 20;
      script.push({ px: rand() * 600, py: rand() * 400, h: rand() < 0.3 ? null : [rand() - 0.5, rand() - 0.5], z: ZM * (0.5 + rand() * 0.6), t });
    }
    const go = () => {
      const p = P.newPrefetch({ reach: 150 });
      return script.map((s) => P.prefetchAt(p, { px: s.px, py: s.py, heading: s.h, zoom: s.z, zoomMost: ZM }, dots, s.t));
    };
    const one = go();
    assert.deepEqual(go(), one, '5: the same script gives the same answers');
    assert.ok(one.some((x) => x === null) && one.some((x) => x !== null), '5: the script covers null and picks');
    assert.ok(new Set(one.filter((x) => x !== null)).size >= 3, '5: and several different dots');
    // The same call twice on a copy of one state agrees.
    const p = P.newPrefetch({ reach: 150 });
    for (let i = 0; i < 100; i += 1) P.prefetchAt(p, { px: script[i].px, py: script[i].py, heading: script[i].h, zoom: ZM, zoomMost: ZM }, dots, script[i].t);
    const a = structuredClone(p);
    const b = structuredClone(p);
    const s = script[200];
    assert.equal(P.prefetchAt(a, { px: s.px, py: s.py, heading: s.h, zoom: ZM, zoomMost: ZM }, dots, s.t), P.prefetchAt(b, { px: s.px, py: s.py, heading: s.h, zoom: ZM, zoomMost: ZM }, dots, s.t));
    assert.deepEqual(a, b);
  }

  // 7 (before 6: it uses the clone). Clone-safe mid-run, junk, inputs untouched.
  {
    const rand = rng(7);
    const dots = [];
    for (let i = 0; i < 30; i += 1) dots.push(dot(i + 1, rand() * 300, rand() * 300));
    const step = (p, i) => P.prefetchAt(p, { px: 150 + 120 * Math.sin(i / 40), py: 150 + 120 * Math.cos(i / 53), heading: i % 7 === 0 ? null : [Math.cos(i / 30), Math.sin(i / 30)], zoom: ZM, zoomMost: ZM }, dots, i * 16);
    const p = P.newPrefetch({ reach: 140 });
    for (let i = 0; i < 700; i += 1) step(p, i);
    const c = structuredClone(p);
    assert.deepEqual(c, p, '7: the clone is the same state');
    for (let i = 700; i < 3000; i += 1) assert.equal(step(c, i), step(p, i), `7: the clone carries on identically (frame ${i})`);
    assert.deepEqual(c, p);

    // Junk never throws; the stated answers.
    const j = P.newPrefetch();
    const D = [dot(1, 100, 100), dot(2, 200, 100)];
    assert.equal(P.prefetchAt(j, view(100, 100), D, 0), 1);
    const before = structuredClone(j);
    for (const [label, v, d, t] of [
      ['NaN pointer', view(NaN, 100), D, 1],
      ['Infinity pointer', view(100, Infinity), D, 1],
      ['NaN zoom', view(100, 100, null, NaN), D, 1],
      ['NaN nowMs', view(100, 100), D, NaN],
      ['zoomMost 0', { px: 100, py: 100, heading: null, zoom: 5, zoomMost: 0 }, D, 1],
    ]) {
      let out;
      assert.doesNotThrow(() => { out = P.prefetchAt(j, v, d, t); }, `7: ${label} does not throw`);
      assert.equal(out, null, `7: ${label} gives null`);
    }
    assert.deepEqual(j, before, '7: junk leaves the state alone');
    // Heading junk is "still".
    for (const h of [[NaN, 1], [1, NaN], [0, 0], [Infinity, 0], [], [undefined, undefined], new Float32Array(0)]) {
      const a = P.newPrefetch();
      const b = P.newPrefetch();
      const pair = [dot(1, 70, 100), dot(2, 130, 100)];
      let out;
      assert.doesNotThrow(() => { out = P.prefetchAt(a, view(100, 100, h), pair, 0); }, `7: heading ${String(h)} does not throw`);
      assert.equal(out, P.prefetchAt(b, view(100, 100, null), pair, 0), `7: heading ${String(h)} acts as still`);
    }
    // Dots junk.
    for (const d of [[], null, undefined, { seed: [], x: [], y: [] }, { n: 0, seed: [1], x: [1], y: [1] }, { n: -3, seed: [1], x: [1], y: [1] }]) {
      const a = P.newPrefetch();
      let out;
      assert.doesNotThrow(() => { out = P.prefetchAt(a, view(1, 1), d, 0); }, `7: dots ${JSON.stringify(d)} do not throw`);
      assert.equal(out, null);
    }
    const a = P.newPrefetch();
    assert.equal(P.prefetchAt(a, view(100, 100), [dot(NaN, 100, 100), dot(7, NaN, 100), dot(8, 100, NaN), dot(9, 130, 100)], 0), 9, '7: dots with a NaN seed or position are skipped');
    // Columns: same answers as objects, n respected, the shortest column bounds without n.
    const seeds = Uint32Array.from([10, 20, 30, 4000000000]);
    const xs = Float32Array.from([100, 130, 160, 100]);
    const ys = Float32Array.from([100, 100, 100, 100]);
    const k1 = P.newPrefetch();
    assert.equal(P.prefetchAt(k1, view(131, 100), { seed: seeds, x: xs, y: ys }, 0), 20, '7: columns');
    const k2 = P.newPrefetch();
    assert.equal(P.prefetchAt(k2, view(131, 100), { n: 1, seed: seeds, x: xs, y: ys }, 0), 10, '7: n bounds the columns');
    const k3 = P.newPrefetch();
    assert.equal(P.prefetchAt(k3, view(100, 100), { seed: seeds.subarray(0, 0), x: xs, y: ys }, 0), null, '7: the shortest column bounds the count');
    const k4 = P.newPrefetch({ reach: 5 });
    assert.equal(P.prefetchAt(k4, view(100, 100), { n: 4, seed: seeds, x: xs, y: ys }, 0), 10, '7: first of two coincident dots');
    // Never mutates: frozen objects (a write would throw), typed columns compared before and after.
    const frozen = Object.freeze(D.map((o) => Object.freeze({ ...o })));
    const fh = Object.freeze([1, 0.5]);
    const fv = Object.freeze({ px: 100, py: 100, heading: fh, zoom: ZM, zoomMost: ZM });
    const fp = P.newPrefetch();
    assert.doesNotThrow(() => { for (let i = 0; i < 50; i += 1) P.prefetchAt(fp, fv, Object.freeze(frozen), i * 20); }, '7: frozen inputs are only read');
    const cols = { seed: seeds.slice(), x: xs.slice(), y: ys.slice() };
    const snap = [Array.from(cols.seed), Array.from(cols.x), Array.from(cols.y)];
    const colView = { px: 130, py: 100, heading: [1, 1], zoom: ZM, zoomMost: ZM };
    for (let i = 0; i < 50; i += 1) P.prefetchAt(P.newPrefetch(), colView, cols, i);
    assert.deepEqual([Array.from(cols.seed), Array.from(cols.x), Array.from(cols.y)], snap, '7: typed columns come back unchanged');
    assert.deepEqual(colView, { px: 130, py: 100, heading: [1, 1], zoom: ZM, zoomMost: ZM }, '7: the view comes back unchanged');
  }
} finally {
  unstub();
}

// 6. prefetchAt allocates nothing per call (Float32Array x/y, Uint32Array seeds). Heap growth is summed in 1000-call slices (a
// drop from a collection is ignored) and compared with a control loop that takes the same samples around an empty body.
// It runs on a FRESH copy of the module, the way the page uses it (columns only): the calls above feed it objects, columns, plain
// and typed arrays, and V8 then keeps its loads generic and boxes the numbers they read, which is the checks' doing, not the page's.
{
  const mod2 = { exports: {} };
  new Function('module', 'exports', js)(mod2, mod2.exports);
  const P = mod2.exports;
  v8.setFlagsFromString('--expose-gc');
  const gc = vm.runInNewContext('gc');
  const N = 400;
  const rand = rng(6);
  const seeds = new Uint32Array(N);
  const xs = new Float32Array(N);
  const ys = new Float32Array(N);
  for (let i = 0; i < N; i += 1) {
    seeds[i] = 1 + i * 997; // under 2^31: a seed is a small integer, so returning it boxes nothing
    xs[i] = rand() * 800;
    ys[i] = rand() * 500;
  }
  const cols = { seed: seeds, x: xs, y: ys };
  const p = P.newPrefetch({ reach: 200, holdMs: 100 });
  const heading = [1, 0];
  const v = { px: 0.5, py: 0.5, heading, zoom: ZM + 0.5, zoomMost: ZM };
  const clock = new Float64Array(1);
  const wander = new Float64Array(4096);
  for (let i = 0; i < wander.length; i += 1) wander[i] = rand();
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
  let sink = 0;
  // The control does all the harness's own work (moving the pointer, the heading, the zoom) but makes no call.
  const run = (call) =>
    grow((i) => {
      const n = wander[i & 4095];
      clock[0] += 16;
      v.px = 400 + 380 * Math.sin(i / 300) + n * 30;
      v.py = 250 + 230 * Math.cos(i / 411) + n * 30;
      heading[0] = Math.cos(i / 97);
      heading[1] = Math.sin(i / 97);
      v.zoom = ZM * ((i >> 14) & 7 ? 1.5 : 0.2); // an eighth of the run is far out: the null branch too
      if (call && P.prefetchAt(p, v, cols, clock[0]) !== null) sink += 1;
    });
  run(true); // warm up the JIT
  const control = run(false);
  const used = run(true);
  assert.ok(sink > 0);
  const slack = 1_000_000; // a million calls: even 8 bytes a call would be 8 MB
  assert.ok(used <= control + slack, `6: prefetchAt grew the heap by ${used} bytes over 1M calls (control ${control})`);
}

console.log('check-cyclical-prefetch: OK');
