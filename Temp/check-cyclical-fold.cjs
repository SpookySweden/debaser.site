/**
 * GL8a THE FOLD (app/lib/backdrops/cyclical/fold.ts), held to GALAXY-LIFE 20.3 as 20.7, 20.8, 20.9 and 20.10 revised it, and to the house's
 * rules for a pure module. The tide (tide.ts, with its TIDE LINE 2: `fateOf`, `tideFated`, GALAXY-LIFE 20.11) is read as it is on main; the discs are the sheet's (R 2,200,
 * mass 1; seeds 5 and 6), BOTH WITH [1, 1] and A AGAINST [-1, 1], handed over at 0.5625 and 0.5; the short form; a visitor tilted 0.6 and
 * turned 1.1. The folded things are GRAINS (28,000 a disc: real); a test star is folded as the grain at its dealt place (the STARS runs).
 * Claims 1, 2 (on its home), 3 and 7 are read on an even SAMPLE of the grains (the printed counts), the homes themselves on every grain.
 *   1. THE JOIN: at `tide.fold` the fold's place IS `tideFated`'s (bit for bit; its light too) and the speed just after equals the speed it was drawn moving
 *      just before (a one-sided second-order difference, e 1e-7 against one at 3e-7; jump under 1e-3 of the outer circle speed a moment).
 *   2. THE HOMES: by `meet` (a stream's by 1) every grain is on its home; the shells are caps of a sphere about the joined heart, FOLD.shell.half (45 degrees until 2026-12-23: they read as brackets on the map)
 *      either side of the hearts' line at the last pass (outer on the visitor's side at 1.8 R, inner opposite at 1.2 R), they widen a tenth a
 *      third of the way through what is left and are home at the end; the swarm has half its grains within 0.3 R, none inside 110 or past
 *      1.4 R; the stream is an arc from its root (1.1 R, inside the edge), back within the remnant's edge by `fEnd`, faint until then; kept grains are at their dealt place, `deep` times as high.
 *   3. THE SWING (T1): every grain's least distance from its own heart over the whole fold is at least half the lesser of its start's and its
 *      home's distance (sampled finely, near the join most of all); no home is nearer the joined heart than 110.
 *      T2: no grain of the swarm or the shells turns against its disc's sense; none sweeps more than two turns; a kept grain the short way.
 *   4. KEPT: the share of the host's disc that is thin at 1 (grains, and stars as grains, over the WHOLE disc) is KEPT within 0.05 at 0.1,
 *      0.4, 0.8.
 *   5. The same twice; the Remnant the same in one go and at two slice sizes; read backwards and shuffled as forwards.
 *   6. ARMS: KEPT 0.8's host grains at 1 show the arms, 0.1's none (ARMS_HIGH, ARMS_LOW times an even disc's share).
 *   7. NO JOLT: in the world (the hearts' own path included) every grain's speed just before and just after the join, the meeting, the breath's
 *      turn, the event's end and `fEnd` is the same, and at a true 60 frames a second of HOME's eight minutes no step is over 0.06 R (one pair of frames in 41).
 *   8. NO WHIP: every grain close by its heart and fast at the join keeps under 0.06 R a frame to the meeting (all of them, no sample).
 *   Also: the short form has one shell and no stream; a tearing is refused with its named error; each grain's home and start take at most
 *   36 bytes; a lone read before `fold` is untouched. Printed: the least distance from the OTHER heart before `meet`, the fastest inward
 *   speed, the shortest swing, an unequal pair's figures.
 * Source: app/lib/backdrops/cyclical/fold.ts (FOLD_SRC names another, Temp/cyclical/mutate-fold.cjs's plants).
 * Run: node Temp/check-cyclical-fold.cjs [--time]   (--time: only the cost block, alone in its process; through heavy-step --alone --worker-only)
 */
const assert = require('node:assert/strict');
const { inTime } = require('./speed.cjs');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const REAL_DIR = path.join(__dirname, '..', 'app', 'lib', 'backdrops', 'cyclical');
const SRC = process.env.FOLD_SRC || path.join(REAL_DIR, 'fold.ts');
const TIME = process.argv.includes('--time');

const realNow = performance.now.bind(performance);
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
// The throwers, BEFORE fold.ts (and tide.ts, rails.ts, grains.ts) are loaded.
const boom = (what) => () => { throw new Error(`${what} was read`); };
Date.now = boom('Date.now');
Math.random = boom('Math.random');
Object.defineProperty(globalThis.performance, 'now', { value: boom('performance.now'), configurable: true, writable: true });
const T = load(path.join(REAL_DIR, 'tide.ts'), REAL_DIR);
const F = load(SRC, REAL_DIR);
const GR = load(path.join(REAL_DIR, 'grains.ts'), REAL_DIR);
const LO = load(path.join(REAL_DIR, 'layout.ts'), REAL_DIR);
const RAILS = load(path.join(REAL_DIR, 'rails.ts'), REAL_DIR);
const say = (...a) => console.log(...a);

const R = 2200;
const TAU = Math.PI * 2;
const ARMS_HIGH = 1.6; // KEPT 0.8: the share within 0.15 rad of an arm line (0.3 to 0.9 R) is at least this many times an even disc's
const ARMS_LOW = 1.25; // KEPT 0.1: at most this many times
const KIND = F.KIND;

const disc = (over = {}) => ({ mass: 1, radius: R, turn: 1, tilt: 0, bearing: 0, seed: 5, ...over });
const swing = (sense = 1, form = 'long', a = { mass: 1, radius: R }, b = { mass: 1, radius: R }) => T.swingPath({ a, b, sense, form });
const run = (it) => { for (;;) { const r = it['next'](); if (r.done) return r.value; } };
const makeTide = (a, b, sw, fold) => run(T.makeTide(a, b, sw.path, sw.length, 1e9, [], fold, sw.mean));

// ---- the grains (real: 28,000 a disc) and the stars as grains (a ring star's dealt place) ----
const GRAINS = [GR.makeGrains('spiral', 5, R, 10), GR.makeGrains('spiral', 6, R, 10)];
const ARMS5 = LO.armsOf('spiral', 5);
const starsAsGrains = (d) => {
  const n = T.TIDE.rings * T.TIDE.round;
  const x = new Float32Array(n);
  const y = new Float32Array(n);
  const z = new Float32Array(n);
  for (let i = 0; i < n; i += 1) {
    const k = Math.floor(i / T.TIDE.round);
    const rr = d.radius * (T.TIDE.inner + ((1 - T.TIDE.inner) * k) / (T.TIDE.rings - 1));
    const a = (RAILS.hash(d.seed, k) / 4294967296) * TAU + (TAU * (i - k * T.TIDE.round)) / T.TIDE.round;
    x[i] = rr * Math.cos(a);
    z[i] = rr * Math.sin(a);
  }
  return { n, x, y, z };
};

const pairOf = (o = {}) => {
  const turns = o.turns || [1, 1];
  const form = o.form || 'long';
  const a = disc({ turn: turns[0], seed: 5 });
  const b = disc({ turn: turns[1], seed: 6, tilt: o.tilt || 0, bearing: o.bearing || 0 });
  const sw = o.unequal ? swing(1, form, { mass: 1, radius: R }, { mass: 1 / 3, radius: R / 2 }) : swing(1, form);
  if (o.unequal) { b.mass = 1 / 3; b.radius = R / 2; }
  const fold = o.fold === undefined ? sw.moments.fold : o.fold;
  const tide = makeTide(a, b, sw, fold);
  const grains = o.stars ? [starsAsGrains(a), starsAsGrains(b)] : GRAINS;
  const fate = T.fateOf(tide, { pass1: sw.moments.pass1, pass2: sw.moments.pass2, apo: sw.moments.apo });
  const pair = { discs: [a, b], fate, swing: sw, seed: 7, kept: o.kept === undefined ? 0.4 : o.kept, grains, fEnd: 1.875 };
  return { tide, pair, sw, fold, a, b, form, grains };
};
const remOf = (ctx, o = {}) => F.runRemnant(ctx.tide, { ...ctx.pair, ...o });

const WITH = pairOf({ turns: [1, 1], tilt: 0.6, bearing: 1.1 });
const AGAINST = pairOf({ turns: [-1, 1], tilt: 0.6, bearing: 1.1 });
const WITH5 = pairOf({ turns: [1, 1], tilt: 0.6, bearing: 1.1, fold: 0.5 });
const AGAINST5 = pairOf({ turns: [-1, 1], tilt: 0.6, bearing: 1.1, fold: 0.5 });
const SHORT = pairOf({ turns: [1, 1], tilt: 0.6, bearing: 1.1, form: 'short' });
const STARS = pairOf({ turns: [1, 1], tilt: 0.6, bearing: 1.1, stars: true });
const LIST = [['BOTH WITH 0.5625', WITH], ['A AGAINST 0.5625', AGAINST], ['BOTH WITH 0.5', WITH5], ['A AGAINST 0.5', AGAINST5], ['SHORT', SHORT], ['STARS AS GRAINS', STARS]];
const circleSpeed = (ctx) => Math.sqrt(1 / R) * ctx.tide.length; // the outer circle's speed, a moment
const sh = [0, 0, 0];
const o2 = [0, 0, 0];

// ---- a tearing is refused, by message ----
{
  const sw = swing(1);
  const hole = disc({ radius: 0, mass: 1, seed: 6 });
  const t = makeTide(disc(), hole, sw, sw.moments.fold);
  let said = '';
  try { run(F.remnantOf(t, { discs: [disc(), hole], swing: sw, seed: 7, kept: 0.4, grains: [GRAINS[0], null], fEnd: 1.875 })); } catch (error) { said = String(error.message || error); assert.equal(error.name, 'FoldError'); }
  assert.ok(/tearing is not folded/.test(said), `a tearing is refused with its named error (got "${said}")`);
}

// a fall-back that ends with the event is refused (the tail would jump home in no time)
for (const fEnd of [1, 0.5, NaN]) assert.throws(() => run(F.remnantOf(STARS.tide, { ...STARS.pair, fEnd })), /fall-back must end after/, `fEnd ${fEnd} is refused`);

// the grain at a place, at a moment (own frame, the place itself, not the shift)
const grainAt = (ctx, d, g, f, out) => {
  F.foldGrainAt(ctx.tide, ctx.rem, f, d, g, sh);
  const G_ = ctx.grains[d];
  out[0] = G_.x[g] + sh[0]; out[1] = G_.y[g] + sh[1]; out[2] = G_.z[g] + sh[2];
  return out;
};

// ---- 9. cost (first, and alone in its process: see TIME) ----
if (TIME) {
  const BUDGET_MS = 120000;
  const t0 = realNow();
  const ctx = WITH;
  const g = GRAINS[0];
  const n0 = 6000;
  // warm first: the slice is sized by what tideFated costs once it is compiled
  for (let i = 0; i < 20000; i += 1) T.tideFated(ctx.tide, ctx.pair.fate, 0.5, 0, Math.hypot(g.x[i], g.z[i]), Math.atan2(g.z[i], g.x[i]), sh);
  let a0 = realNow();
  for (let i = 0; i < n0; i += 1) { const k = (i * 4) % g.n; T.tideFated(ctx.tide, ctx.pair.fate, 0.5, 0, Math.hypot(g.x[k], g.z[k]), Math.atan2(g.z[k], g.x[k]), sh); }
  const nsReal = ((realNow() - a0) * 1e6) / n0;
  const K = Math.max(50, Math.round(500000 / nsReal));
  say(`COST (${require('node:os').hostname()}): tideFated ${nsReal.toFixed(0)} ns a grain; a slice is ${K} grains (0.5 ms of tideFated)`);
  // the starts, made once (remnantOf), in slices of K
  // Three passes: every pass hands back at the same places, so a slice that is slow in the CODE is slow in all three; one that is slow once is
  // the machine's (a collection, another program). Judged: each slice's best. Printed: the worst of any pass.
  const passes = [];
  let rem;
  for (let pass = 0; pass < 3; pass += 1) {
    const it = F.remnantOf(ctx.tide, ctx.pair, K);
    const slices = [];
    let last = realNow();
    for (;;) { const r = it['next'](); const now = realNow(); slices.push(now - last); last = now; if (r.done) { rem = r.value; break; } if (realNow() - t0 > BUDGET_MS) { say('time limit: stopped'); process.exit(1); } }
    passes.push(slices);
  }
  assert.ok(passes.every((v) => v.length === passes[0].length), 'every pass hands back at the same places');
  const best = passes[0].map((_, i) => Math.min(...passes.map((v) => v[i])));
  const worst = best.reduce((x, y) => Math.max(x, y), 0);
  const raw = passes.map((v) => v.reduce((x, y) => Math.max(x, y), 0).toFixed(2)).join(', ');
  say(`  remnantOf (the starts made once, both discs: ${GRAINS[0].n + GRAINS[1].n} grains): ${best.length} slices; the slowest slice ${worst.toFixed(2)} ms (slice ${best.indexOf(worst) + 1}; its best of three), ${best.filter((v) => v > 2).length} over 2 ms; the worst seen in each pass ${raw} ms; total ${passes.map((v) => v.reduce((x, y) => x + y, 0).toFixed(0)).join(', ')} ms`);
  assert.ok(inTime(worst < 5), `remnantOf's worst slice under 5 ms (${worst.toFixed(2)})`);
  const c = { ...ctx, rem };
  for (const total of [28000, 40000]) {
    for (const f of [0.6, 0.75, 1.2]) {
      const sl = [];
      let at = realNow();
      let done = 0;
      const t1 = realNow();
      for (let i = 0; i < total; i += 1) {
        F.foldGrainAt(c.tide, rem, f, i % 2, i % g.n, sh);
        done += 1;
        if (done === K) { const now = realNow(); sl.push(now - at); at = now; done = 0; }
        if (realNow() - t0 > BUDGET_MS) { say('time limit: stopped'); process.exit(1); }
      }
      const one = realNow() - t1;
      sl.sort((x, y) => x - y);
      const p95 = sl[Math.floor(sl.length * 0.95)];
      say(`  one step of the fold, ${total} grains at ${f}: ${sl.length} slices, 95th ${p95.toFixed(2)} ms, worst ${sl[sl.length - 1].toFixed(2)} ms, ${((one * 1e6) / total).toFixed(0)} ns a grain, the step ${one.toFixed(1)} ms`);
      assert.ok(inTime(p95 < 1), `the fold's 95th-percentile slice under 1 ms at ${f} (${p95.toFixed(2)})`);
    }
  }
  say(`  bytes: ${rem.bytes} for ${GRAINS[0].n + GRAINS[1].n} grains (${(rem.bytes / (GRAINS[0].n + GRAINS[1].n)).toFixed(1)} a grain: a 3-byte home and a 32-byte start)`);
  process.exit(0);
}

for (const [, ctx] of LIST) ctx.rem = remOf(ctx);

// ---- 1. THE JOIN ----
for (const [name, ctx] of LIST) {
  const { tide, rem } = ctx;
  const cs = circleSpeed(ctx);
  // The step: the start is stored as 32-bit floats (a place step of about 1e-4 units at the join), which a difference over 1e-7 of a moment reads as a speed
  // error of 3e-3 of the circle speed; at 1e-5 rounding and truncation balance (1.7e-5). The place step itself is asserted below.
  const e = 1e-5;
  const e2 = 3e-5;
  const fold = tide.fold;
  let worst = 0;
  let count = 0;
  let skipped = 0;
  const vel = (fn, f0, side, h) => {
    const p0 = fn(f0, [0, 0, 0]);
    const p1 = fn(f0 + side * h, [0, 0, 0]);
    const p2 = fn(f0 + 2 * side * h, [0, 0, 0]);
    return [0, 1, 2].map((q) => (side * (-3 * p0[q] + 4 * p1[q] - p2[q])) / (2 * h));
  };
  for (const d of [0, 1]) {
    const G_ = ctx.grains[d];
    const step = name === 'STARS AS GRAINS' ? 5 : 47;
    for (let g = 0; g < G_.n; g += step) {
      const x = G_.x[g];
      const z = G_.z[g];
      const before = (f, out) => T.tideFated(tide, ctx.pair.fate, f, d, Math.hypot(x, z), Math.atan2(z, x), out);
      const after = (f, out) => F.foldGrainAt(tide, rem, f, d, g, out);
      const a = after(fold, [0, 0, 0]);
      const b = before(fold, [0, 0, 0]);
      assert.deepEqual(Array.from(a), Array.from(b), `${name}: at fold the fold's place and light are tideFated's (disc ${d} grain ${g})`);
      const vb1 = vel(before, fold, -1, e);
      const vb2 = vel(before, fold, -1, e2);
      if (Math.hypot(vb1[0] - vb2[0], vb1[1] - vb2[1], vb1[2] - vb2[2]) / cs > 1e-5) { skipped += 1; continue; } // a star index crossing it in the window: its speed kinks there
      const m = Math.hypot(a[0], a[1], a[2]);
      if (m < 1e-3 * R) { skipped += 1; continue; }
      const va = vel(after, fold, 1, e);
      const jump = Math.hypot(va[0] - vb1[0], va[1] - vb1[1], va[2] - vb1[2]) / cs;
      const lightJump = Math.abs(after(fold + e, [0, 0, 0, 1])[3] - b[3]);
      assert.ok(lightJump < 1e-5, `${name}: the light is continuous at the join (disc ${d} grain ${g}: ${lightJump.toExponential(2)})`);
      const stepPlace = Math.hypot(...after(fold + 1e-9, [0, 0, 0]).map((v, q) => v - b[q]).slice(0, 3));
      assert.ok(stepPlace < 2e-3, `${name}: the place just after the join is the place at it (disc ${d} grain ${g}: a step of ${stepPlace.toExponential(2)} units)`);
      const pa = after(fold + e, [0, 0, 0]);
      const slide = Math.hypot(pa[0] - b[0], pa[1] - b[1], pa[2] - b[2]) / (cs * e + 1e-12);
      worst = Math.max(worst, jump);
      count += 1;
      assert.ok(jump < 1e-3, `${name}: the join's speed jump under 1e-3 of the outer circle speed (disc ${d} grain ${g}: ${jump.toExponential(2)})`);
      assert.ok(slide < 3 + Math.hypot(...vb1) / cs, `${name}: the place just after is the place just before (disc ${d} grain ${g}: ${slide.toFixed(2)})`);
    }
  }
  say(`1 THE JOIN ${name}: ${count} probes (${skipped} still, or with a star index crossing within the window), worst speed jump ${worst.toExponential(2)} of the outer circle speed`);
}

// ---- 2. THE HOMES ----
const toWorld = (d, x, y, z) => {
  const ct = Math.cos(d.tilt); const st = Math.sin(d.tilt);
  const yy = y * ct - z * st; const z1 = y * st + z * ct;
  const cb = Math.cos(d.bearing); const sb = Math.sin(d.bearing);
  return [x * cb + z1 * sb, yy, -x * sb + z1 * cb];
};
for (const [name, ctx] of LIST) {
  const { rem } = ctx;
  const meetF = ctx.sw.moments.meet;
  const home = [0, 0, 0];
  const at = [0, 0, 0];
  let n = 0;
  let worst = 0;
  const p6 = new Float64Array(6);
  ctx.sw.path(ctx.sw.moments.pass2, p6);
  const ll = Math.hypot(p6[3] - p6[0], p6[5] - p6[2]);
  const axisW = [(p6[3] - p6[0]) / ll, 0, (p6[5] - p6[2]) / ll]; // the visitor's side, in the world
  const swarm = [];
  const elev = [];
  let outerHalf = 0; // shell grains in the outer half of their cap
  const counts = { shell: [0, 0] };
  for (const d of [0, 1]) {
    const G_ = ctx.grains[d];
    for (let g = 0; g < G_.n; g += 1) {
      const kind = rem.gk[d][g];
      F.homeOf(rem, d, g, home);
      if (g % 23 === 0) {
        const f = kind === KIND.stream ? 1 : meetF + 1e-9;
        grainAt(ctx, d, g, kind === KIND.stream ? 1.875 : f, at); // a tail grain has its light back when it has fallen back
        assert.ok(Math.abs(sh[3] - 1) < 1e-6, `${name}: a grain's light has eased to 1 at its home (disc ${d} grain ${g}: ${sh[3]})`);
        grainAt(ctx, d, g, f, at);
        const miss = Math.hypot(at[0] - home[0], at[1] - home[1], at[2] - home[2]);
        worst = Math.max(worst, miss);
        n += 1;
        assert.ok(miss < 1e-3 * R, `${name}: disc ${d} grain ${g} (kind ${kind}) is on its home by ${kind === KIND.stream ? 1 : 'meet'} (off by ${miss.toFixed(2)})`);
      }
      if (kind === KIND.kept) {
        assert.ok(Math.hypot(home[0] - G_.x[g], home[2] - G_.z[g]) < 1e-3, `${name}: a kept grain is at its dealt place in the plane`);
        const y0 = G_.y[g];
        if (Math.abs(y0) >= 1e-6) assert.ok(Math.abs(home[1] - F.FOLD.deep * y0) < 1e-3, `${name}: and ${F.FOLD.deep} times as high (${home[1].toFixed(2)} for ${y0.toFixed(2)})`);
        else assert.ok(Math.abs(home[1]) <= F.FOLD.flat * R, `${name}: one dealt flat is given a height`);
      }
      if (kind !== KIND.kept) {
        const rr = Math.hypot(home[0], home[1], home[2]);
        if (kind !== KIND.stream) assert.ok(rr >= 110 - 1e-3, `3 ${name}: no home nearer the joined heart than 110 (kind ${kind}: ${rr.toFixed(1)})`);
      }
      if (d === 1 && (kind === KIND.inner || kind === KIND.outer)) {
        const w = toWorld(ctx.b, home[0], home[1], home[2]);
        const rr = Math.hypot(w[0], w[1], w[2]);
        const dot = (w[0] * axisW[0] + w[2] * axisW[2]) / rr;
        const want = ctx.form === 'short' ? 1.5 : kind === KIND.outer ? 1.8 : 1.2;
        assert.ok(rr <= (want + 1e-6) * R && rr >= 0.6 * (want - F.FOLD.shell.thick - 1e-6) * R, `${name}: shell grain at ${(rr / R).toFixed(3)} R (the ${want} R shell, squashed)`);
        assert.ok(Math.acos(Math.max(-1, Math.min(1, ctx.form === 'short' || kind === KIND.outer ? dot : -dot))) <= F.FOLD.shell.half + 1e-6, `${name}: a shell grain lies within its cap round its axis (cos ${dot.toFixed(3)}, kind ${kind})`);
        counts.shell[kind === KIND.outer ? 1 : 0] += 1;
        elev.push(Math.abs(w[1]) / rr);
        const uy = w[1] / F.FOLD.shell.squash;
        const cosT = Math.abs(w[0] * axisW[0] + w[2] * axisW[2]) / Math.hypot(w[0], uy, w[2]);
        if ((1 - cosT) / (1 - Math.cos(F.FOLD.shell.half)) > 0.5) outerHalf += 1;
      }
      if (kind === KIND.swarm) {
        const w = d === 1 ? toWorld(ctx.b, home[0], home[1], home[2]) : toWorld(ctx.a, home[0], home[1], home[2]);
        swarm.push(Math.hypot(w[0], w[1], w[2]));
      }
    }
  }
  elev.sort((x, y) => x - y);
  if (elev.length > 20) {
    assert.ok(outerHalf / elev.length < 0.4, `2 ${name}: a shell thins toward its rim, it is not cut off (${(outerHalf / elev.length).toFixed(3)} of its grains in the outer half of the cap; even would be 0.5)`);
    // CAPS of a sphere, not flat arcs (20.10): the shells' grains lie off the host's plane (the world's y; the host is flat in the world here)
    const me = elev[elev.length >> 1];
    assert.ok(me > 0.06, `2 ${name}: the shells are caps of a sphere, off the disc's plane (median elevation ${me.toFixed(3)})`);
  }
  swarm.sort((x, y) => x - y);
  const med = swarm[swarm.length >> 1] / R;
  assert.ok(med > 0.2 && med < 0.32, `${name}: half the swarm lies within 0.3 R (median ${med.toFixed(3)} R, after the squash)`);
  const rim = swarm.filter((v) => v > 1.2 * R).length / swarm.length;
  assert.ok(rim < 0.02, `${name}: the swarm thins to nothing at its edge (${(100 * rim).toFixed(2)}% of it past 1.2 R)`);
  assert.ok(swarm[swarm.length - 1] <= 1.4 * R + 1e-3, `${name}: none past 1.4 R (${(swarm[swarm.length - 1] / R).toFixed(3)})`);
  say(`2 HOMES ${name}: ${n} grains on their homes, worst miss ${worst.toExponential(2)}; swarm median ${med.toFixed(3)} R, ${(100 * rim).toFixed(2)}% past 1.2 R; ${counts.shell[1]} on the outer shell, ${counts.shell[0]} on the inner; kinds host ${rem.counts[0].join(',')} visitor ${rem.counts[1].join(',')}; tail past ${rem.tail[0].toFixed(0)} / ${rem.tail[1].toFixed(0)}, shortfall ${rem.shortfall}`);
  // the shells breathe once: out to a tenth wider a third of the way through what is left, and home at the end
  const shells = [];
  for (let g = 0; g < ctx.grains[1].n && shells.length < 40; g += 1) if (rem.gk[1][g] === KIND.inner || rem.gk[1][g] === KIND.outer) shells.push(g);
  if (name !== 'SHORT' && name !== 'STARS AS GRAINS') assert.ok(shells.length > 0, `${name}: the visitor has shell grains`);
  for (const g of shells) {
    const a = grainAt(ctx, 1, g, meetF + 1e-9, [0, 0, 0]);
    const b = grainAt(ctx, 1, g, meetF + (1 - meetF) / 3, [0, 0, 0]);
    const c = grainAt(ctx, 1, g, 1, [0, 0, 0]);
    assert.ok(Math.abs(Math.hypot(...b) / Math.hypot(...a) - 1.1) < 1e-3, `${name}: a shell is a tenth wider a third of the way through what is left (${(Math.hypot(...b) / Math.hypot(...a)).toFixed(4)})`);
    assert.ok(Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]) < 1e-3 * R, `${name}: and home at the end`);
  }
  // the stream: its far end by 1, its root on the edge by fEnd, held after; none on a short event or a disc that turned against
  for (const d of [0, 1]) {
    const st = rem.stream[d];
    if (name === 'SHORT') assert.equal(st.count, 0, 'the short form has no stream');
    if (st.count === 0) continue;
    let far = 0;
    let checked = 0;
    const edge = [];
    for (let g = 0; g < ctx.grains[d].n && checked < 80; g += 7) {
      if (rem.gk[d][g] !== KIND.stream) continue;
      checked += 1;
      const p1 = grainAt(ctx, d, g, 1, [0, 0, 0]);
      const l0 = F.startOf(rem, d, g, new Array(8))[7];
      assert.ok(sh[3] - l0 <= 0.35 * (1 - l0) + 1e-6, `${name}: a tail grain is still faint while it is out (light ${l0.toFixed(2)} at the hand-over, ${sh[3].toFixed(2)} at 1)`);
      const pe = grainAt(ctx, d, g, 1.875, [0, 0, 0]);
      const ph = grainAt(ctx, d, g, 3, [0, 0, 0]);
      far = Math.max(far, Math.hypot(p1[0], p1[2]) / R);
      edge.push(Math.hypot(pe[0], pe[2]) / R);
      assert.ok(edge[edge.length - 1] <= F.FOLD.swarm.reach + 1e-6, `${name}: by fEnd a tail grain is within the remnant's edge (${edge[edge.length - 1].toFixed(3)} R)`);
      assert.ok(Math.hypot(pe[0] - ph[0], pe[1] - ph[1], pe[2] - ph[2]) < 1e-6 * R, `${name}: held after fEnd`);
    }
    edge.sort((x, y) => x - y);
    assert.ok(Math.abs(edge[edge.length >> 1] - F.FOLD.stream.root) < 0.08, `${name}: by fEnd the tail lies about its root (median ${edge[edge.length >> 1].toFixed(3)} R)`);
    assert.ok(far > 1.5, `${name}: the stream reaches out at the event's end (${far.toFixed(2)} R)`);
    say(`2 STREAM ${name} disc ${d}: ${st.count} tail grains, reaching ${far.toFixed(2)} R at 1 (the tail's own length ${(st.length / R).toFixed(2)} R), on the edge by fEnd`);
  }
}

// ---- 3. THE SWING (T1) and the winding's sweep (T2) ----
for (const [name, ctx] of LIST) {
  const { tide, rem } = ctx;
  const cs = circleSpeed(ctx);
  const meetF = ctx.sw.moments.meet;
  let worstRatio = Infinity;
  let fastIn = 0;
  let shortest = Infinity;
  let probes = 0;
  let sweepWorst = 0;
  let against = 0;
  const home = [0, 0, 0];
  const p6 = new Float64Array(6);
  let otherLeast = Infinity;
  for (const d of [0, 1]) {
    const G_ = ctx.grains[d];
    const step = name === 'STARS AS GRAINS' ? 3 : 37;
    for (let g = 0; g < G_.n; g += step) {
      const kind = rem.gk[d][g];
      F.homeOf(rem, d, g, home);
      const s0 = F.startOf(rem, d, g, [0, 0, 0, 0, 0, 0, 0]);
      const r0 = Math.hypot(s0[0], s0[2]);
      const r1 = Math.hypot(home[0], home[2]);
      const t1 = kind === KIND.stream ? 1 : meetF;
      const span = t1 - tide.fold;
      const floor = 0.5 * Math.min(r0, r1);
      const times = [];
      for (let k = 0; k <= 800; k += 1) times.push(tide.fold + (span * k) / 800);
      for (let j = 1; j <= 24; j += 1) times.push(tide.fold + span * Math.pow(2, -j));
      let prevR = r0;
      let prevF = tide.fold;
      let least = Infinity;
      const p = [0, 0, 0];
      let ang = Math.atan2(s0[2], s0[0]);
      const a00 = ang;
      for (const f of times.sort((x, y) => x - y)) {
        grainAt(ctx, d, g, f, p);
        const r = Math.hypot(p[0], p[2]);
        least = Math.min(least, r);
        if (f > prevF) fastIn = Math.max(fastIn, (prevR - r) / ((f - prevF) * cs));
        prevR = r;
        prevF = f;
        let da = Math.atan2(p[2], p[0]) - ang;
        da -= TAU * Math.round(da / TAU);
        ang += da;
      }
      worstRatio = Math.min(worstRatio, least / floor);
      probes += 1;
      assert.ok(least >= 0.995 * floor, `3 ${name}: disc ${d} grain ${g} (kind ${kind}) comes no nearer its own heart than half the lesser of its start's and home's distance (${least.toFixed(1)} against ${floor.toFixed(1)})`);
      // the sweep: the sense and size (T2)
      const sweep = ang - a00;
      const turn = ctx.pair.discs[d].turn;
      if (kind === KIND.swarm || kind === KIND.inner || kind === KIND.outer) {
        sweepWorst = Math.max(sweepWorst, Math.abs(sweep));
        if (sweep * turn < -0.3) against += 1;
        assert.ok(Math.abs(sweep) <= 2 * TAU + 0.5, `T2 ${name}: no grain sweeps more than two turns (${(sweep / TAU).toFixed(2)})`);
      } else if (kind === KIND.kept) assert.ok(Math.abs(sweep) <= Math.PI + 0.3, `T2 ${name}: a kept grain goes the short way (${(sweep / TAU).toFixed(2)} turns)`);
      else assert.ok(Math.abs(sweep) <= 1.5 * TAU + 0.5, `T2 ${name}: a stream grain sweeps within a turn and a half (${(sweep / TAU).toFixed(2)})`);
      shortest = Math.min(shortest, s0[6] * span);
      // the other heart, before meet (printed): the grain's world place against the other disc's heart
      if (g % (step * 5) === 0) {
        for (const f of [tide.fold + 0.3 * span, tide.fold + 0.6 * span, tide.fold + 0.9 * span]) {
          if (f >= meetF) continue;
          ctx.sw.path(f, p6);
          grainAt(ctx, d, g, f, p);
          const w = toWorld(ctx.pair.discs[d], p[0], p[1], p[2]);
          const ox = (d === 0 ? p6[3] : p6[0]);
          const oy = (d === 0 ? p6[4] : p6[1]);
          const oz = (d === 0 ? p6[5] : p6[2]);
          const hx = (d === 0 ? p6[0] : p6[3]);
          const hy = (d === 0 ? p6[1] : p6[4]);
          const hz = (d === 0 ? p6[2] : p6[5]);
          otherLeast = Math.min(otherLeast, Math.hypot(w[0] + hx - ox, w[1] + hy - oy, w[2] + hz - oz));
        }
      }
    }
  }
  assert.equal(against, 0, `T2 ${name}: no grain of the swarm or the shells turns against its disc's sense (${against})`);
  say(`3 SWING ${name}: ${probes} grains, the least distance from its own heart is ${worstRatio.toFixed(3)} of the bound (at least 0.995); fastest inward speed ${fastIn.toFixed(2)} outer circle speeds; shortest swing ${(shortest * 480).toFixed(3)} minutes of the event (${(shortest * 480 * 60).toFixed(2)} s of HOME's eight minutes); least distance from the OTHER heart before meet ${(otherLeast / R).toFixed(3)} R; widest sweep ${(sweepWorst / TAU).toFixed(2)} turns`);
}

// ---- 7. NO JOLT, in the world ----
for (const [name, ctx] of LIST) {
  const cs = circleSpeed(ctx);
  const meetF = ctx.sw.moments.meet;
  const p6 = new Float64Array(6);
  const p = [0, 0, 0];
  const world = (d, g, f) => {
    grainAt(ctx, d, g, f, p);
    ctx.sw.path(Math.min(1, f), p6);
    const w = toWorld(ctx.pair.discs[d], p[0], p[1], p[2]);
    return [w[0] + p6[d * 3], w[1] + p6[d * 3 + 1], w[2] + p6[d * 3 + 2]];
  };
  const speed = (d, g, f, side, h) => {
    const a = world(d, g, f); const b = world(d, g, f + side * h); const c = world(d, g, f + 2 * side * h);
    return [0, 1, 2].map((q) => (side * (-3 * a[q] + 4 * b[q] - c[q])) / (2 * h));
  };
  const corners = [['the join', ctx.tide.fold], ['the meeting', meetF], ["the breath's turn", meetF + (1 - meetF) / 3], ['the end', 1], ['fEnd', 1.875]];
  const worst = corners.map(() => 0);
  let step = 0;
  const frame = 1 / 28800;
  for (const d of [0, 1]) {
    const n = ctx.grains[d].n;
    for (let g = 3; g < n; g += Math.max(1, Math.floor(n / 220))) {
      corners.forEach(([what, f], k) => {
        const a = speed(d, g, f, -1, 1e-5);
        const b = speed(d, g, f, 1, 1e-5);
        const jump = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / cs;
        worst[k] = Math.max(worst[k], jump);
        assert.ok(jump < (k === 0 ? 2e-3 : 1e-5), `7 ${name}: no jolt at ${what} (disc ${d} grain ${g} kind ${ctx.rem.gk[d][g]}: a jump of ${jump.toExponential(2)} of the outer circle speed)`);
      });
      for (let f = ctx.tide.fold; f < 1.9; f += frame * 41) {
        const a = world(d, g, f);
        const b = world(d, g, f + frame);
        step = Math.max(step, Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / R);
      }
    }
  }
  assert.ok(step < 0.06, `7 ${name}: no step over 0.06 R at 60 frames a second (${step.toFixed(4)} R)`);
  say(`7 NO JOLT ${name}: worst speed jump ${corners.map(([what], k) => `${what} ${worst[k].toExponential(1)}`).join(', ')} of the outer circle speed; the largest step at 60 frames a second ${step.toFixed(4)} R`);
}

// ---- 4. KEPT, and 6. ARMS ----
const armShare = (ctx, rem) => {
  const p = [0, 0, 0];
  let inWin = 0;
  let near = 0;
  for (let g = 0; g < GRAINS[0].n; g += 1) {
    grainAt({ ...ctx, rem }, 0, g, 1, p);
    const r = Math.hypot(p[0], p[2]);
    if (r < 0.3 * R || r > 0.9 * R) continue;
    inWin += 1;
    if (Math.abs(GR.insideArm(ARMS5, p[0], p[2], 1)) <= 0.15) near += 1;
  }
  return near / inWin;
};
{
  const base = WITH;
  const even = (2 * 0.15 * ARMS5.arms) / TAU;
  const ys = Float64Array.from(GRAINS[0].y, Math.abs).sort();
  const thick = F.FOLD.deep * ys[Math.floor(ys.length * 0.99)];
  const flatThick = F.FOLD.flat * R;
  const shares = {};
  for (const kept of [0.1, 0.4, 0.8]) {
    const rem = remOf(base, { kept });
    const c = { ...base, rem };
    const p = [0, 0, 0];
    let gThin = 0;
    let gHeight = 0;
    for (let g = 0; g < GRAINS[0].n; g += 1) {
      grainAt(c, 0, g, 1, p);
      const hOk = Math.abs(p[1]) <= thick + 1e-6;
      if (hOk) gHeight += 1;
      if (hOk && Math.hypot(p[0] - GRAINS[0].x[g], p[2] - GRAINS[0].z[g]) <= 0.05 * R) gThin += 1;
    }
    const gShare = gThin / GRAINS[0].n;
    // stars as grains
    const sctx = { ...STARS, rem: remOf(STARS, { kept }) };
    let sThin = 0;
    for (let g = 0; g < STARS.grains[0].n; g += 1) {
      grainAt(sctx, 0, g, 1, p);
      if (Math.abs(p[1]) <= flatThick + 1e-6 && Math.hypot(p[0] - STARS.grains[0].x[g], p[2] - STARS.grains[0].z[g]) <= 0.05 * R) sThin += 1;
    }
    const sShare = sThin / STARS.grains[0].n;
    assert.ok(Math.abs(gShare - kept) <= 0.05, `4 KEPT ${kept}: the thin share of the host's grains is ${gShare.toFixed(3)}`);
    assert.ok(Math.abs(sShare - kept) <= 0.05, `4 KEPT ${kept}: the thin share of the host's stars as grains is ${sShare.toFixed(3)}`);
    shares[kept] = armShare(c, rem);
    say(`4 KEPT ${kept}: thin share grains ${gShare.toFixed(3)} (height alone ${(gHeight / GRAINS[0].n).toFixed(3)}), stars as grains ${sShare.toFixed(3)}; shortfall ${rem.shortfall}; arms share ${shares[kept].toFixed(3)} (even ${even.toFixed(3)})`);
  }
  assert.ok(shares[0.8] >= ARMS_HIGH * even, `6 ARMS: KEPT 0.8 shows the arms (${shares[0.8].toFixed(3)} against an even disc's ${even.toFixed(3)}, at least ${ARMS_HIGH} times)`);
  assert.ok(shares[0.1] <= ARMS_LOW * even, `6 ARMS: KEPT 0.1 shows none (${shares[0.1].toFixed(3)} against ${even.toFixed(3)}, at most ${ARMS_LOW} times)`);
}

// ---- 5. DETERMINISM, and the bytes ----
{
  const ctx = WITH;
  const hashOf = (rem) => {
    const h = crypto.createHash('sha1');
    for (const d of [0, 1]) for (const a of [rem.gk[d], rem.gr[d], rem.start[d]]) if (a) h.update(Buffer.from(a.buffer, a.byteOffset, a.byteLength));
    return h.digest('hex');
  };
  const whole = remOf(ctx);
  const again = remOf(ctx);
  const sliced = (n) => run(F.remnantOf(ctx.tide, ctx.pair, n));
  assert.equal(hashOf(again), hashOf(whole), 'the Remnant is the same twice');
  assert.equal(hashOf(sliced(500)), hashOf(whole), 'the Remnant is the same at slice 500');
  assert.equal(hashOf(sliced(7777)), hashOf(whole), 'the Remnant is the same at slice 7777');
  const moments = [0.5, 0.5626, 0.6, 0.65, 0.7, 0.79, 0.85, 0.95, 1, 1.2, 1.7, 1.875, 2.5];
  const picks = [];
  for (let g = 0; g < GRAINS[0].n; g += 2111) picks.push([0, g]);
  for (let g = 0; g < GRAINS[1].n; g += 3001) picks.push([1, g]);
  const read = (rem, order) => {
    const out = new Map();
    for (const [mi, pi] of order) {
      const [d, i] = picks[pi];
      const v = [0, 0, 0];
      F.foldGrainAt(ctx.tide, rem, moments[mi], d, i, v);
      out.set(mi * 1000 + pi, v.slice());
    }
    return out;
  };
  const fwd = [];
  for (let mi = 0; mi < moments.length; mi += 1) for (let pi = 0; pi < picks.length; pi += 1) fwd.push([mi, pi]);
  const back = fwd.slice().reverse();
  const shuffled = fwd.slice();
  let s = 12345;
  for (let i = shuffled.length - 1; i > 0; i -= 1) { s = (Math.imul(s, 1103515245) + 12345) >>> 0; const j = s % (i + 1); [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]; }
  const A = read(whole, fwd);
  const B = read(again, fwd);
  const C = read(whole, back);
  const D = read(whole, shuffled);
  for (const [key, v] of A) for (const other of [B, C, D]) assert.deepEqual(other.get(key), v, `the same place however it is read (key ${key})`);
  const nG = GRAINS[0].n + GRAINS[1].n;
  assert.ok(whole.bytes <= 36 * nG, `at most 36 bytes a grain for its home and start (${whole.bytes} bytes)`);
  say(`5 SAME: the Remnant the same twice and at two slice sizes (sha1 ${hashOf(whole).slice(0, 12)}); ${picks.length * moments.length} reads the same forwards, backwards and shuffled; ${(whole.bytes / nG).toFixed(1)} bytes a grain (a 3-byte home and a 32-byte start)`);
}

// ---- the short form: one shell, no long stream ----
{
  const rem = SHORT.rem;
  assert.equal(rem.counts[1][KIND.inner], 0, 'the short form has one shell (no inner)');
  assert.equal(rem.counts[0][KIND.stream] + rem.counts[1][KIND.stream], 0, 'and no stream');
  assert.ok(rem.counts[1][KIND.outer] > 0, 'its one shell has grains');
  say(`SHORT: one shell (${rem.counts[1][KIND.outer]} grains), no stream`);
}
// a disc that turned against throws no tail and has none (one stream a disc: A AGAINST's host has none)
assert.equal(AGAINST.rem.stream[0].count, 0, 'a disc that turned against the pass has no stream');
assert.ok(WITH.rem.stream[0].count > 0 && WITH.rem.stream[1].count > 0, 'a disc that turned with the pass has one');

// ---- printed: an unequal pair (visitor at half the radius and a third of the mass) ----
{
  const ctx = pairOf({ turns: [1, 1], unequal: true, tilt: 0.6, bearing: 1.1 });
  ctx.rem = remOf(ctx);
  const p6 = new Float64Array(6);
  ctx.sw.path(ctx.tide.fold, p6);
  const hv = [p6[3] - p6[0], p6[4] - p6[1], p6[5] - p6[2]];
  let nearer = 0;
  let n = 0;
  const p = [0, 0, 0];
  for (let g = 0; g < GRAINS[1].n; g += 5) {
    grainAt(ctx, 1, g, ctx.tide.fold, p);
    const w = toWorld(ctx.b, p[0], p[1], p[2]);
    n += 1;
    if (Math.hypot(w[0] + hv[0], w[1] + hv[1], w[2] + hv[2]) < Math.hypot(w[0], w[1], w[2])) nearer += 1;
  }
  say(`UNEQUAL pair (visitor at half the radius and a third of the mass): ${(100 * nearer / n).toFixed(1)}% of the visitor's grains are nearer the host's heart than their own at the hand-over; the stream takes ${(100 * ctx.rem.stream[1].count / GRAINS[1].n).toFixed(1)}% of them`);
}
// ---- 8. NO WHIP: the grains that swing close by their heart at the join (2026-12-22, GALAXIES MEET: a sample had missed them) ----
{
  let worst = 0; let who = ''; let n = 0;
  for (const [name, ctx, frames] of [['SHORT', SHORT, 14400], ['BOTH WITH', WITH, 28800]]) {
    const meet = ctx.sw.moments.meet;
    const p = [0, 0, 0]; const q = [0, 0, 0]; const st = new Float64Array(8);
    for (const d of [0, 1]) for (let g = 0; g < ctx.grains[d].n; g += 1) {
      F.startOf(ctx.rem, d, g, st);
      if (Math.hypot(st[0], st[2]) > 0.16 * R || Math.hypot(st[3], st[5]) < 2 * circleSpeed(ctx)) continue;
      n += 1;
      grainAt(ctx, d, g, ctx.fold, p);
      for (let k = 1; ctx.fold + k / 1920 <= meet; k += 1) {
        grainAt(ctx, d, g, ctx.fold + k / 1920, q);
        const s = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) / R / (frames / 1920);
        if (s > worst) { worst = s; who = `${name} disc ${d} grain ${g}`; }
        p[0] = q[0]; p[1] = q[1]; p[2] = q[2];
      }
    }
  }
  assert.ok(n > 20, `8 NO WHIP: there are such grains (${n})`);
  assert.ok(worst < 0.06, `8 NO WHIP: no grain that swung close by its heart moves over 0.06 R a frame (${worst.toFixed(3)}, ${who})`);
  say(`8 NO WHIP: ${n} grains that swung close by their heart, at most ${worst.toFixed(3)} R a frame (${who})`);
}
say('check-cyclical-fold: ok');
