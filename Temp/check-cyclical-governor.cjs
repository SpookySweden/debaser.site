/**
 * CYCLICAL OMEGA's frame governor (app/lib/backdrops/cyclical/governor.ts, D9 (b)), held from frame-time sequences this
 * check builds itself, at two budgets (455x256: 6 ms, 1366x768: 12 ms; the sim's own AUTO line is 8 ms):
 *   1. a sustained slow median steps down one rung per window, never two at once;
 *   2. one spike (a single 200 ms frame) never steps down;
 *   3. it climbs back one rung only after quietMs of a median at most 0.6x the budget;
 *   4. no flapping: a load right at the line gives at most 2 changes in 10 simulated minutes;
 *   5. each failed climb doubles quietMs, up to a cap;
 *   6. a time jump over 2 s resets the window instead of counting as a slow frame;
 *   7. it never goes outside 0..rungs-1;
 *   8. feed allocates nothing per call (1M feeds, heap compared with a control loop).
 *   9. by beats missed (the map's AUTO): in time for every beat, nothing goes; over a tenth of the beats empty, it steps down.
 * The module is transpiled in memory (no files written). GOVERNOR_SRC names another source to test (the mutate script's plants).
 * Run: node Temp/check-cyclical-governor.cjs
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const v8 = require('node:v8');
const vm = require('node:vm');
const ts = require('typescript');

const SRC = process.env.GOVERNOR_SRC || path.join(__dirname, '..', 'app', 'lib', 'backdrops', 'cyclical', 'governor.ts');
const js = ts.transpileModule(fs.readFileSync(SRC, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
const mod = { exports: {} };
new Function('module', 'exports', js)(mod, mod.exports);
const G = mod.exports;

const BUDGETS = [
  { name: '455x256', budget: 6 },
  { name: '1366x768', budget: 12 },
];
const VSYNC = 1000 / 60;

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

/**
 * Drives `g` for `ms` of simulated time from `sim.t`. `cost(rung, t)` is the frame's cost; frames come each vsync or each cost,
 * whichever is longer, with 5% noise. Returns the changes: [{ t, from, to }].
 */
function drive(g, sim, ms, cost, rand) {
  const changes = [];
  const end = sim.t + ms;
  while (sim.t < end) {
    const f = cost(G.rungOf(g), sim.t) * (0.95 + 0.1 * rand());
    sim.t += Math.max(VSYNC, f);
    const before = G.rungOf(g);
    const r = G.feed(g, f, sim.t);
    if (r !== null) {
      changes.push({ t: sim.t, from: before, to: r });
      assert.equal(r, G.rungOf(g), 'feed returns the rung it moved to');
    }
  }
  return changes;
}

/** A governor already pushed down to `rung` by a load too slow for any rung. */
function downTo(opts, rung, sim, rand) {
  const g = G.newGovernor(opts);
  const slow = (opts.budgetMs ?? 8) * 3;
  while (G.rungOf(g) < rung) drive(g, sim, g.window + 100, () => slow, rand);
  return g;
}

// Defaults match today's AUTO (sim.ts: 5 s, a median over 8 ms, 5 frames at least, 60 s).
{
  const d = G.newGovernor();
  assert.deepEqual([d.rungs, d.budgetMs, d.window, d.least, d.quietMs, d.backoff], [3, 8, 5000, 5, 60000, 2], 'defaults');
  assert.equal(G.rungOf(d), 0, 'starts at the best rung');
  assert.doesNotThrow(() => structuredClone(d), 'plain data: structured-clone safe');
  assert.deepEqual(structuredClone(d), d);
}

// 9. By beats missed (the map's AUTO): what is in time for every beat stays, however near the line; over a tenth of the beats empty steps down; the climb goes by the median as ever.
{
  const opts = { rungs: 3, budgetMs: 14, window: 5000, least: 5, quietMs: 60000, backoff: 2, beat: { ms: 16, missed: 0.1 } };
  const ride = (cost, ms = 30_000, seed = 9) => { const g = G.newGovernor(opts); let k = 0; drive(g, { t: 0 }, ms, () => cost((k += 1)), rng(seed)); return G.rungOf(g); };
  assert.equal(ride(() => 15), 0, '9: 15 ms, in time for every beat: nothing goes');
  assert.equal(ride((k) => (k % 12 === 0 ? 20 : 9)), 0, '9: one picture in twelve late is under a tenth');
  assert.ok(ride((k) => (k % 6 === 0 ? 20 : 9)) > 0, '9: one in six late is over a tenth');
  assert.ok(ride((k) => (k % 15 === 0 ? 40 : 9)) > 0, '9: a picture over two beats long leaves two empty');
  assert.equal(ride((k) => (k === 400 ? 900 : 9)), 0, '9: one long stumble in a minute is none');
  const g = G.newGovernor(opts), sim = { t: 0 }, rand = rng(10);
  drive(g, sim, 12_000, () => 25, rand);
  assert.equal(G.rungOf(g), 2);
  assert.equal(drive(g, sim, 200_000, () => 12, rand).length, 0, '9: in time, but not at ease: no climb');
  assert.ok(drive(g, sim, 62_000 + 2 * opts.window, () => 6, rand).length === 1, '9: a quiet minute at ease: one climb');
}

for (const { name, budget } of BUDGETS) {
  const opts = { rungs: 4, budgetMs: budget, window: 5000, least: 5, quietMs: 60000, backoff: 2 };
  const tag = `[${name}]`;

  // 1. Sustained slow: one rung per window, never two at once.
  {
    const rand = rng(1);
    const sim = { t: 0 };
    const g = G.newGovernor(opts);
    const changes = drive(g, sim, 60_000, () => budget * 2.5, rand);
    assert.deepEqual(changes.map((c) => c.to), [1, 2, 3], `${tag} 1: steps down 1, 2, 3 and stops at the last rung`);
    for (const c of changes) assert.equal(c.to - c.from, 1, `${tag} 1: one rung at a time`);
    for (let i = 1; i < changes.length; i += 1) assert.ok(changes[i].t - changes[i - 1].t >= opts.window - 1, `${tag} 1: at most one step per window`);
    assert.ok(changes[0].t >= opts.window && changes[0].t <= opts.window + 200, `${tag} 1: the first step comes as the first window closes (${changes[0].t})`);
    assert.equal(G.rungOf(g), 3);
  }

  // 2. A spike never steps down, wherever in the window it lands.
  {
    const rand = rng(2);
    const sim = { t: 0 };
    const g = G.newGovernor(opts);
    const mid = budget * 0.8; // in the dead band: nothing else moves
    const changes = [];
    for (let k = 0; k < 30; k += 1) {
      changes.push(...drive(g, sim, 1700 + k * 130, () => mid, rand));
      sim.t += 200;
      const r = G.feed(g, 200, sim.t);
      if (r !== null) changes.push(r);
    }
    assert.equal(changes.length, 0, `${tag} 2: 30 spikes of 200 ms moved nothing`);
    assert.equal(G.rungOf(g), 0);
  }

  // 3. Climb: only after quietMs of calm, one rung at a time.
  {
    const rand = rng(3);
    const sim = { t: 0 };
    const g = downTo(opts, 2, sim, rand);
    const T = sim.t;
    const calm = budget * 0.5;
    const changes = drive(g, sim, opts.quietMs * 2.6, () => calm, rand);
    assert.ok(changes.length >= 2, `${tag} 3: climbed (${changes.length})`);
    const first = changes[0];
    assert.equal(first.to, 1, `${tag} 3: first climb is one rung`);
    assert.ok(first.t - T >= opts.quietMs - opts.window, `${tag} 3: no climb before quietMs of calm (${first.t - T} ms)`);
    assert.ok(first.t - T <= opts.quietMs + 2 * opts.window, `${tag} 3: climbs once quietMs is up (${first.t - T} ms)`);
    for (const c of changes) assert.equal(c.from - c.to, 1, `${tag} 3: one rung per climb`);
    assert.ok(changes[1].t - first.t >= opts.quietMs - 1, `${tag} 3: the next climb waits a whole quietMs again (${changes[1].t - first.t})`);

    // A median between 0.6x and 1.0x never climbs (the dead band), nor steps down.
    const g2 = downTo(opts, 2, { t: 0 }, rng(33));
    const dead = drive(g2, { t: 100_000 }, 600_000, () => budget * 0.7, rng(34));
    assert.equal(dead.length, 0, `${tag} 3: 0.7x the budget climbs nothing in 10 minutes`);

    // One window in the dead band breaks the run of calm: the climb waits for a fresh quietMs.
    const g3 = downTo(opts, 2, { t: 0 }, rng(35));
    const s3 = { t: 100_000 };
    const T3 = s3.t;
    const early = drive(g3, s3, opts.quietMs - 12_000, () => calm, rng(36));
    const broke = drive(g3, s3, 7_000, () => budget * 0.8, rng(37));
    const after = drive(g3, s3, opts.quietMs * 2, () => calm, rng(38));
    assert.equal(early.length + broke.length, 0, `${tag} 3: nothing moved before quietMs`);
    assert.ok(after.length >= 1 && after[0].t - (T3 + opts.quietMs - 12_000) >= opts.quietMs - 2 * opts.window, `${tag} 3: a broken run of calm starts over (${after[0] && after[0].t - T3})`);
  }

  // 4. No flapping. Load right at the line, whatever the rung: at most 2 changes in 10 minutes.
  {
    for (const [label, cost] of [
      ['at the budget', () => budget],
      ['just over the budget', () => budget * 1.02],
      ['just under the budget', () => budget * 0.98],
      ['the rung makes it 0.8x', (rung) => (rung === 0 ? budget * 1.1 : budget * 0.8)],
      ['hovering over and under', (rung, t) => budget * (1 + 0.05 * Math.sin(t / 7000))],
    ]) {
      const g = G.newGovernor({ ...opts, rungs: 3 });
      const changes = drive(g, { t: 0 }, 600_000, cost, rng(4));
      assert.ok(changes.length <= 2, `${tag} 4: ${label}: ${changes.length} changes in 10 minutes`);
    }
  }

  // 5. Each failed climb doubles quietMs, up to the cap.
  {
    const quiet = 10_000;
    const o = { ...opts, rungs: 2, quietMs: quiet, window: 2000 };
    const g = G.newGovernor(o);
    // Rung 0 is too slow, rung 1 looks calm: every climb back fails.
    const changes = drive(g, { t: 0 }, 3_600_000, (rung) => (rung === 0 ? budget * 1.5 : budget * 0.4), rng(5));
    const ups = changes.filter((c) => c.to < c.from);
    const downs = changes.filter((c) => c.to > c.from);
    assert.ok(ups.length >= 6, `${tag} 5: it kept trying (${ups.length} climbs)`);
    let want = quiet;
    for (let k = 0; k < ups.length; k += 1) {
      const calmFrom = downs[k].t; // the down before this climb
      const gap = ups[k].t - calmFrom;
      assert.ok(gap >= want - o.window * 1.5, `${tag} 5: climb ${k} waited ${gap} ms, wanted about ${want}`);
      assert.ok(gap <= want + o.window * 3, `${tag} 5: climb ${k} waited ${gap} ms, wanted about ${want} (not longer)`);
      want = Math.min(quiet * 16, want * 2);
    }
    assert.equal(g.quietMs, quiet * 16, `${tag} 5: quietMs stops at its cap (${g.quietMs})`);
    // Reset puts the first quietMs back.
    G.reset(g);
    assert.equal(g.quietMs, quiet, `${tag} 5: reset brings back the first quietMs`);
    assert.equal(G.rungOf(g), 0);
  }

  // 6. A time jump over 2 s resets the window; it is not a slow frame.
  {
    const rand = rng(6);
    const sim = { t: 0 };
    const g = G.newGovernor(opts);
    const fast = budget * 0.8;
    // 4.5 s of a slow load, then a hidden tab: the next frame comes 30 s later and reports 30 s.
    drive(g, sim, 4500, () => budget * 3, rand);
    assert.equal(G.rungOf(g), 0);
    sim.t += 30_000;
    assert.equal(G.feed(g, 30_000, sim.t), null, `${tag} 6: the hidden tab's frame decides nothing`);
    assert.equal(G.rungOf(g), 0, `${tag} 6: ...and is not a step down`);
    // Same with a small reported cost but a long gap.
    drive(g, sim, 3000, () => fast, rand);
    sim.t += 9_000;
    assert.equal(G.feed(g, 16, sim.t), null);
    // The window restarted from the jump: slow frames for less than a window since do not step down...
    const none = drive(g, sim, opts.window - 1500, () => budget * 3, rand);
    assert.equal(none.length, 0, `${tag} 6: the window starts over after the jump`);
    // ...and a whole window of slow frames still does (the watch is not switched off).
    const some = drive(g, sim, 3000, () => budget * 3, rand);
    assert.equal(some.length, 1, `${tag} 6: a full slow window after the jump steps down`);

    // A jump also breaks a run of calm.
    const s2 = { t: 0 };
    const g2 = downTo(opts, 1, s2, rng(61));
    const T = s2.t;
    drive(g2, s2, opts.quietMs - 10_000, () => budget * 0.5, rng(62));
    s2.t += 5_000;
    G.feed(g2, 16, s2.t);
    const c2 = drive(g2, s2, opts.quietMs * 2, () => budget * 0.5, rng(63));
    assert.ok(c2.length >= 1 && c2[0].t - T > opts.quietMs + 5_000, `${tag} 6: a jump starts the calm over (${c2[0] && c2[0].t - T})`);

    // Without the jump rule a 30 s frame in a window of fast ones would be a slow sample; a window of only such is not.
    const g3 = G.newGovernor(opts);
    const s3 = { t: 0 };
    G.feed(g3, 16, s3.t);
    for (let i = 0; i < 20; i += 1) {
      s3.t += 2500; // 2.5 s between frames: each is a jump
      assert.equal(G.feed(g3, 5, s3.t), null);
    }
    assert.equal(G.rungOf(g3), 0, `${tag} 6: frames each 2.5 s apart (always jumps) never step down`);
  }

  // 7. Never outside 0..rungs-1, whatever it is fed.
  for (const rungs of [1, 2, 5]) {
    const g = G.newGovernor({ ...opts, rungs, quietMs: 3000, window: 1000 });
    const rand = rng(7 + rungs);
    let t = 0;
    for (let i = 0; i < 200_000; i += 1) {
      t += rand() < 0.001 ? 3000 + rand() * 9000 : rand() * 40;
      const f = rand() < 0.02 ? rand() * 400 : rand() < 0.5 ? budget * 3 * rand() : budget * 0.2;
      const r = G.feed(g, f, t);
      const k = G.rungOf(g);
      assert.ok(Number.isInteger(k) && k >= 0 && k <= rungs - 1, `${tag} 7: rung ${k} outside 0..${rungs - 1}`);
      if (r !== null) assert.equal(r, k);
    }
    if (rungs === 1) assert.equal(G.rungOf(g), 0, `${tag} 7: one rung never moves`);
    // Junk in is ignored.
    for (const bad of [NaN, -5, undefined, Infinity]) assert.equal(G.feed(g, bad, t + 16), null);
    assert.equal(G.feed(g, 5, NaN), null);
    assert.ok(G.rungOf(g) >= 0 && G.rungOf(g) <= rungs - 1);
  }
}

// 8. feed allocates nothing per call. Heap growth is summed in 1000-feed slices (a drop from a collection is ignored) and
// compared with a control loop that takes the same samples around an empty body.
{
  v8.setFlagsFromString('--expose-gc');
  const gc = vm.runInNewContext('gc');
  const g = G.newGovernor({ rungs: 4, budgetMs: 8, window: 500, least: 5, quietMs: 3000, backoff: 2 });
  const rand = rng(8);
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
  const clock = new Float64Array(1); // a closure variable holding a double would itself allocate a number on each write
  const run = () =>
    grow((i) => {
      const n = noise[i & 4095];
      clock[0] += 16 + ((n * 4) | 0);
      // Whole milliseconds, so the harness boxes no number of its own. Slow, calm and spiky stretches run every branch.
      const phase = (i >> 12) & 3;
      G.feed(g, phase === 0 ? 20 : phase === 1 ? 2 : phase === 2 ? 6 + ((n * 4) | 0) : n < 0.01 ? 300 : 4, clock[0]);
    });
  run(); // warm up the JIT
  const control = grow(() => {});
  // The lowest of three: the engine is still compiling `feed` in the first (about 1 MB of it, 40 KB in the ones after, measured
  // 2026-12-11), and what feed itself kept would be there in all three.
  const used = Math.min(run(), run(), run());
  const slack = 1_000_000; // a million feeds: even 8 bytes a call would be 8 MB
  assert.ok(used <= control + slack, `8: feed grew the heap by ${used} bytes over 1M calls (control ${control})`);
}

console.log('check-cyclical-governor: OK');
