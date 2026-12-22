/**
 * CYCLICAL OMEGA's foresight, X2 (app/lib/backdrops/cyclical/foresee.ts; TURNS-AND-CRASHES.md), held on a real sandbox stepped
 * by the real code (`stepSandbox`, the live stepper), with the foresight called after each step as the engine does:
 *   1. 20 seeded throws: every crash that happens was marked before it happened, its time within one step and its place within
 *      0.5 units, and no mark for a crash that did not happen;
 *   2. a changed body (a throw) or a body in the hand removes the old mark at once;
 *   3. a chain (a shattering, then a second crash at the remnant): both are marked before the first happens;
 *   4. 200 free bodies: a frame's foresight costs under 0.5 ms and the marks say ABOUT;
 *   5. the red mark's place and the purple record's differ by under half a unit (with 1);
 *   6. with 200 loose bodies the followed body's coming crash is still marked, and exact;
 *   7. coarse foresight (a dear step: twelve real steps at once) over the same 20 throws finds the same crashes, within three seconds
 *      of the true time, with no red for a crash that did not happen, and a red that turns out wrong goes away rather than turn purple;
 *   8. at 320 systems the foresight's frame averages at or under 0.4 ms, no single frame over 2 ms.
 * Plants (FORESEE_PLANT=name, or --plants): the copy given a different step, the epoch never raised, the copy's crash outcome
 * left out: each must fail the proof named for it.
 * Run: node Temp/check-omega-foresee.cjs [--plants]
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const v8 = require('node:v8');
v8.setFlagsFromString('--expose-gc');
const sweep = require('node:vm').runInNewContext('gc');
const ts = require('typescript');

const OUT = path.join(__dirname, '..', 'app', 'lib', 'backdrops');
const PLANTS = {
  'other-step': ['stepSandbox(s, L.systems, fs.count, fs.shown, t, fs.dt * stride,', 'stepSandbox(s, L.systems, fs.count, fs.shown, t, fs.dt * stride * 1.1,'],
  'about-late': ['out.push({ ...c, t: now + (k - fs.real) * fs.tPer });', 'out.push({ ...c, t: now + (k - fs.real + (c.about ? 20 : 0)) * fs.tPer });'],
  'stride-dt-unscaled': ['stepSandbox(s, L.systems, fs.count, fs.shown, t, fs.dt * stride,', 'stepSandbox(s, L.systems, fs.count, fs.shown, t, fs.dt,'],
  'epoch-never': ['if (fs.real > fs.k || !same(fs, L)) fs.live = false;', 'if (fs.real > fs.k) fs.live = false;'],
  'no-outcome': ['fs.sb.crash = lumpsCrash(() => fs.crowdOn);', 'fs.sb.crash = null;'],
  // The heart's swallow is told by the quiet copy too (live-step.ts); this plant is on that file, so foresight.ts is loaded as it is.
  'heart-quiet': null,
  // Suns meeting suns left out of the copy again (what foresight did before): section 10 must catch it.
  'suns-skipped': ['fs.sb.onCrash = (e) => hear(fs, e);', 'fs.sb.onCrash = (e) => hear(fs, e);\n  fs.sb.skipSunCrashes = true;'],
};
const PLANT_LS = { 'heart-quiet': ['        sb.onCrash?.({ t: Number.NaN, x: b.x, y: b.y, z: b.z, a: { kind: HOLE, m: heart.m', '        if (!quiet) sb.onCrash?.({ t: Number.NaN, x: b.x, y: b.y, z: b.z, a: { kind: HOLE, m: heart.m'] };
// The plant also comes as `--plant=name`: the heavy-step lane does not carry FORESEE_PLANT to a worker (a worker run said
// "45 held" on the plant for that reason, 2026-12-12), but it does carry the command line.
const plantArg = process.argv.find((a) => a.startsWith('--plant='));
const plant = plantArg ? plantArg.slice(8) : process.env.FORESEE_PLANT;
// FORESEE_NOTIME=1 leaves the timing lines out (for working on a loaded machine); the real run never sets it. On SERVER they are never held (speed.cjs).
const NOTIME = process.env.FORESEE_NOTIME === "1" || !require("./speed.cjs").SPEED_HELD;

if (process.argv.includes('--plants')) {
  let bad = 0;
  for (const name of Object.keys(PLANTS)) {
    const run = spawnSync(process.execPath, [__filename], { env: { ...process.env, FORESEE_PLANT: name }, encoding: 'utf8' });
    const caught = run.status !== 0;
    console.log(`${caught ? 'caught' : 'MISSED'}: ${name}${caught ? ` (${(run.stderr.match(/AssertionError[^\n]*\n?[^\n]*/) || [''])[0].replace(/\s+/g, ' ').slice(0, 140)})` : ''}`);
    if (!caught) bad += 1;
  }
  process.exit(bad === 0 ? 0 : 1);
}

const cache = new Map();
function resolveTs(from, spec) {
  const base = path.resolve(path.dirname(from), spec);
  for (const f of [base + '.ts', path.join(base, 'index.ts'), base]) if (fs.existsSync(f) && fs.statSync(f).isFile()) return f;
  throw new Error(`cannot resolve ${spec} from ${from}`);
}
function loadTs(file, edit) {
  if (cache.has(file)) return cache.get(file).exports;
  let code = fs.readFileSync(file, 'utf8');
  if (edit) {
    assert.ok(code.includes(edit[0]), `plant text found: ${edit[0]}`);
    code = code.replace(edit[0], edit[1]);
  }
  const js = ts.transpileModule(code, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const mod = { exports: {} };
  cache.set(file, mod);
  const req = (spec) => (spec.startsWith('.') ? loadTs(resolveTs(file, spec)) : require(spec));
  new Function('module', 'exports', 'require', js)(mod, mod.exports, req);
  return mod.exports;
}
const P = loadTs(path.join(OUT, 'starfieldplus/powers.ts'));
const ST = loadTs(path.join(OUT, 'starfieldplus/sim.ts'));
const LS = loadTs(path.join(OUT, 'cyclical/live-step.ts'), plant ? PLANT_LS[plant] : undefined);
const CL = loadTs(path.join(OUT, 'cyclical/crash-log.ts'));
const F = loadTs(path.join(OUT, 'cyclical/foresee.ts'), plant ? PLANTS[plant] : undefined);

if (plant) console.log(`   plant: ${plant}`);
let held = 0;
const ok = (cond, what) => {
  assert.ok(cond, what);
  held += 1;
};

const sky = ST.newStars(200, 120);
const systems = sky.systems;
const COUNT = 10;
const SHOWN = 4;
const DT = 1 / 60;
const PULL = 50;
const BASE = { x: 600, y: 600, z: 600 };
const still = { x: 0, y: 0, z: 0 };
const at = (x, y, z) => ({ x: BASE.x + x, y: BASE.y + y, z: BASE.z + z });
const rand = () => 0.5;

/** A real world: the sandbox with the live stepper, its log, the foresight, and one frame as the engine runs it. */
function world(opts = {}) {
  const sb = P.newSandbox();
  sb.stepper = LS.makeLiveStepper({ hearts: opts.hearts || [] });
  sb.mostFree = 400;
  const log = CL.newCrashLog();
  const w = { hearts: opts.hearts || [], sb, log, fs: F.newForesight(), t: 100, frame: 0, looked: [], on: opts.on === true, ms: [], sweep: false, preds: new Map() };
  if (w.on) sb.crash = F.lumpsCrash(() => true);
  CL.watchCrashes(log, sb, systems, () => w.t);
  return w;
}
// Every section but the two that time foresight reads a clock that makes each step cheap, so what they hold does not depend on how fast the machine is.
let cheapT = 0;
const cheap = () => (cheapT += 0.001);
function frame(w, clock) {
  w.t += DT;
  w.frame += 1;
  const sys = w.systems || systems;
  const cnt = w.count || COUNT;
  P.stepSandbox(w.sb, sys, cnt, SHOWN, w.t, DT, PULL, rand);
  // The harness's own garbage (the real step, the prediction map) is swept before the call when asked, so the call times only
  // what foresight itself causes: a sweep the harness brought on is the harness's, not the flight's.
  if (w.sweep) sweep({ type: 'minor' });
  const t0 = performance.now();
  F.stepForesight(w.fs, {
    sb: w.sb, systems: sys, count: cnt, shown: SHOWN, pull: PULL, t: w.t, dt: DT * 1, crowdOn: w.on, hearts: w.hearts, looked: () => w.looked,
    camera: { x: BASE.x, y: BASE.y, z: BASE.z }, log: w.log, clock: clock || (w.timed ? () => performance.now() : cheap),
  });
  w.ms.push(performance.now() - t0);
  // The newest prediction of each coming crash: which frame it falls in, where.
  for (const c of F.comingOf(w.fs, w.t)) w.preds.set(c.key, { frame: w.frame + Math.round((c.t - w.t) / DT), x: c.x, y: c.y, z: c.z, seen: w.frame, about: c.about === true });
}
const run = (w, n) => {
  for (let i = 0; i < n; i += 1) frame(w);
};
const hasCrash = (w, key) => w.log.records.find((r) => `x${r.heavy.key}.${r.light.key}` === key);

// ---- 1 and 5: 20 seeded throws ----
{
  let seed = 7;
  const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  let crashes = 0;
  let missed = 0;
  let worstFrames = 0;
  let worstPlace = 0;
  let falseMarks = 0;
  for (let n = 0; n < 20; n += 1) {
    const w = world();
    P.addFree(w.sb, P.PLANET, at(0, 0, 0), still, 1, 0.3, 0.5, 0);
    const dist = 8 + rnd() * 12;
    const aim = rnd() * 0.6 * dist;
    const speed = 3 + rnd() * 4;
    const dx = dist;
    const len = Math.hypot(dx, aim);
    P.addFree(w.sb, P.PLANET, at(dx, aim, 0), { x: (-dx / len) * speed, y: (-aim / len) * speed, z: 0 }, 0.2, 0.2, 0.5, 0);
    w.sb.touched = true;
    run(w, 900);
    for (const r of w.log.records) {
      crashes += 1;
      const key = `x${r.heavy.key}.${r.light.key}`;
      const p = w.preds.get(key);
      if (p === undefined) {
        missed += 1;
        continue;
      }
      const rf = Math.round((r.t - 100) / DT);
      worstFrames = Math.max(worstFrames, Math.abs(p.frame - rf));
      worstPlace = Math.max(worstPlace, Math.hypot(p.x - r.x, p.y - r.y, p.z - r.z));
    }
    for (const [key, p] of w.preds) if (p.frame < 880 && !hasCrash(w, key)) falseMarks += 1;
  }
  ok(crashes >= 6, `1a seeded throws make crashes to test (${crashes})`);
  ok(missed === 0, `1b every crash was marked before it happened (${missed} of ${crashes} missed)`);
  ok(worstFrames <= 1, `1c its time within one step (worst ${worstFrames} frames)`);
  ok(worstPlace < 0.5, `1d and 5 its place within half a unit, the red mark's and the purple record's (worst ${worstPlace.toFixed(3)})`);
  ok(falseMarks === 0, `1e no mark for a crash that did not happen (${falseMarks})`);
}

// ---- 2: a changed body, or one in the hand ----
{
  const w = world();
  P.addFree(w.sb, P.PLANET, at(0, 0, 0), still, 1, 0.3, 0.5, 0);
  const b = P.addFree(w.sb, P.PLANET, at(14, 0, 0), { x: -4, y: 0, z: 0 }, 0.2, 0.2, 0.5, 0);
  w.sb.touched = true;
  run(w, 20);
  const before = F.comingOf(w.fs, w.t);
  ok(before.length === 1, `2a a crash is foreseen (${before.length})`);
  b.vx *= -1;
  frame(w);
  frame(w);
  ok(F.comingOf(w.fs, w.t).every((c) => c.key !== before[0].key), '2b a throw (a changed speed) takes the old mark off the list within two frames');
  // Back on course, then taken in the hand.
  b.vx = 4;
  w.sb.grab = { what: 'free', index: 0, body: b };
  frame(w);
  ok(F.comingOf(w.fs, w.t).length === 0, '2c a body in the hand: no marks');
  w.sb.grab = null;
}

// ---- 3: a chain ----
{
  // A heavy body shattered by a fast one (twelve lumps), then another comes in on the remnant. A probe world finds where the
  // remnant is later; the second body is aimed there.
  const build = (withC) => {
    const w = world({ on: true });
    const a = P.addFree(w.sb, P.PLANET, at(0, 0, 0), still, 30, 0.6, 0.5, 0);
    P.addFree(w.sb, P.PLANET, at(60, 0, 0), { x: -40, y: 0, z: 0 }, 0.5, 0.2, 0.5, 0);
    let c = null;
    if (withC) c = P.addFree(w.sb, P.PLANET, withC, { x: 0, y: -3, z: 0 }, 0.6, 0.2, 0.5, 0);
    w.sb.touched = true;
    return { w, a, c };
  };
  const probe = build(null);
  run(probe.w, 450);
  const rem = probe.w.sb.free.find((f) => f.id === probe.a.id);
  const { w, c } = build({ x: rem.x, y: rem.y + 30, z: rem.z });
  run(w, 70);
  ok(w.log.records.length === 0, `3a0 nothing has happened yet (${w.log.records.length})`);
  const coming = F.comingOf(w.fs, w.t);
  const second = coming.find((x) => x.key.includes(`f${c.id}`));
  ok(coming.length >= 2 && second !== undefined, `3a both crashes of a chain are marked before the first (${coming.map((x) => x.key).join(' ')})`);
  run(w, 800);
  ok(w.log.records.length >= 2, `3b both happened (${w.log.records.length})`);
  const real = w.log.records.find((r) => r.light.key === `f${c.id}` || r.heavy.key === `f${c.id}`);
  const p = second && w.preds.get(second.key);
  ok(real !== undefined && p !== undefined && Math.abs(p.frame - Math.round((real.t - 100) / DT)) <= 1, '3c and the second came when it was marked to');
}

// ---- 4 and 6: 200 free bodies ----
{
  const w = world();
  P.addFree(w.sb, P.PLANET, at(0, 0, 0), still, 1, 0.3, 0.5, 0);
  const b = P.addFree(w.sb, P.PLANET, at(12, 0, 0), { x: -4, y: 0, z: 0 }, 0.2, 0.2, 0.5, 0);
  let seed = 3;
  const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < 198; i += 1) {
    const ang = rnd() * Math.PI * 2;
    const far = 250 + rnd() * 150;
    P.addFree(w.sb, P.PLANET, at(Math.cos(ang) * far, Math.sin(ang) * far, (rnd() - 0.5) * 100), { x: (rnd() - 0.5) * 0.5, y: (rnd() - 0.5) * 0.5, z: 0 }, 0.05, 0.1, 0.5, 0);
  }
  w.sb.touched = true;
  w.looked = [b.id];
  w.sweep = true;
  w.timed = true;
  ok(w.sb.free.length === 200, '4a 200 free bodies');
  run(w, 300);
  const sorted = w.ms.slice(20).sort((p, q) => p - q);
  const cost = sorted[Math.floor(sorted.length / 2)];
  const top = sorted[Math.floor(sorted.length * 0.9)];
  ok(NOTIME || (cost < 0.5 && top < 0.5), `4b a frame's foresight costs ${cost.toFixed(3)} ms in the middle, ${top.toFixed(3)} at the 95th (under 0.5)`);
  const slow = w.ms.slice(20).filter((x) => x > 2).length;
  console.log(`   ${slow} frames of ${w.ms.length - 20} over 2 ms, the slowest ${Math.max(...w.ms.slice(20)).toFixed(2)} ms; median ${cost.toFixed(2)}, 90th ${top.toFixed(2)}; ${w.fs.flown} steps flown`);
  ok(NOTIME || slow <= 2, `4e no more than two frames of 280 over 2 ms (${slow})`);
  const first = [...w.preds.values()][0];
  ok(first !== undefined && first.about, '4c its marks say ABOUT');
  ok(w.fs.about && w.fs.flyingN <= F.FLY_MOST, `4d the flight was partial (${w.fs.flyingN} of 200 flown)`);
  run(w, 300);
  const r = w.log.records.find((x) => x.light.key === `f${b.id}`);
  const key = r && `x${r.heavy.key}.${r.light.key}`;
  const p = key && w.preds.get(key);
  ok(r !== undefined && p !== undefined, '6a the followed body\'s coming crash was marked');
  ok(Math.abs(p.frame - Math.round((r.t - 100) / DT)) <= Math.max(1, w.fs.stride) && Math.hypot(p.x - r.x, p.y - r.y, p.z - r.z) < 0.5, `6b and exact: ${p.frame - Math.round((r.t - 100) / DT)} frames, ${Math.hypot(p.x - r.x, p.y - r.y, p.z - r.z).toFixed(3)} units`);
}

// ---- 7: coarse foresight against the true crashes ----
// A clock that makes every step look dear (1 ms and 3 ms: what a galaxy of 320 systems costs), so the flight takes big steps.
for (const each of [0.5, 1.5]) {
  let tick = 0;
  const dear = () => (tick += each);
  let seed = 7;
  const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  let crashes = 0;
  let missed = 0;
  let worst = 0;
  let falseMarks = 0;
  let stride = 0;
  let wrongStayed = 0;
  for (let n = 0; n < 20; n += 1) {
    const w = world();
    P.addFree(w.sb, P.PLANET, at(0, 0, 0), still, 1, 0.3, 0.5, 0);
    const dist = 8 + rnd() * 12;
    const aim = rnd() * 0.6 * dist;
    const speed = 3 + rnd() * 4;
    const dx = dist;
    const len = Math.hypot(dx, aim);
    P.addFree(w.sb, P.PLANET, at(dx, aim, 0), { x: (-dx / len) * speed, y: (-aim / len) * speed, z: 0 }, 0.2, 0.2, 0.5, 0);
    w.sb.touched = true;
    let lead = 0;
    for (let i = 0; i < 900; i += 1) {
      frame(w, dear);
      lead = Math.max(lead, w.fs.k - w.fs.real);
    }
    w.maxLead = lead;
    stride = Math.max(stride, w.fs.stride);
    for (const r of w.log.records) {
      crashes += 1;
      const key = `x${r.heavy.key}.${r.light.key}`;
      const pr = w.preds.get(key);
      if (pr === undefined) {
        missed += 1;
        console.log(`   missed (step ${each * 2} ms): the crash fell at frame ${Math.round((r.t - 100) / DT)}, stride ${w.fs.stride}, flights ${w.fs.epoch}, the most ahead ${w.maxLead} steps`);
        continue;
      }
      worst =Math.max(worst, Math.abs(pr.frame - Math.round((r.t - 100) / DT)));
    }
    for (const [key, pr] of w.preds) if (pr.frame < 880 && !hasCrash(w, key)) falseMarks += 1;
    // What is still on the list after the world has moved on holds only crashes still to come: nothing wrong is left to turn purple.
    for (const c of F.comingOf(w.fs, w.t)) if (hasCrash(w, c.key)) wrongStayed += 1;
  }
  ok(stride >= 4, `7a (step ${each * 2} ms) the dear flights took big steps (stride ${stride})`);
  ok(crashes >= 6, `7b (step ${each * 2} ms) the same throws make crashes (${crashes})`);
  ok(missed === 0, `7c (step ${each * 2} ms) coarse foresight found every crash (${missed} of ${crashes} missed)`);
  ok(worst <= 180, `7d (step ${each * 2} ms) its time within three seconds of the true one (worst ${worst} frames)`);
  ok(falseMarks === 0, `7e (step ${each * 2} ms) no red for a crash that did not happen (${falseMarks})`);
  ok(wrongStayed === 0, `7f (step ${each * 2} ms) no coming mark stays once its crash has happened (${wrongStayed})`);
}

// ---- 8: the budget at 320 systems ----
{
  const big = ST.newStars(320, 120);
  ok(big.systems.length >= 320, `8a a sky of 320 systems (${big.systems.length})`);
  const w = world();
  w.systems = big.systems;
  w.count = 320;
  w.timed = true;
  P.addFree(w.sb, P.HOLE, at(0, 0, 0), still, 20, 0.5, 0.5, 0);
  P.addFree(w.sb, P.PLANET, at(80, 0, 0), { x: 0, y: 0.3, z: 0 }, 0.2, 0.2, 0.5, 0);
  w.sb.touched = true;
  w.sweep = true;
  run(w, 600);
  const ms = w.ms.slice(60);
  const mean = ms.reduce((a, b) => a + b, 0) / ms.length;
  const slow = ms.filter((x) => x > 2).length;
  const slowest = Math.max(...ms);
  console.log(`   320 systems: mean ${mean.toFixed(3)} ms a frame, slowest ${slowest.toFixed(2)} ms, ${slow} over 2 ms; stride ${w.fs.stride} (asked ${w.fs.strideCost}), a step costs ${w.fs.cost.toFixed(3)} ms, flights ${w.fs.epoch}, lead ${w.fs.k - w.fs.real} steps`);
  ok(NOTIME || mean <= 0.4, `8b the average frame of foresight at 320 systems is ${mean.toFixed(3)} ms (at most 0.4)`);
  ok(NOTIME || slow === 0, `8c no single frame over 2 ms (${slow}; the slowest ${slowest.toFixed(2)})`);
  ok(w.fs.k - w.fs.real > 60, `8d and the copy got ahead of the real world (${w.fs.k - w.fs.real} steps)`);
}

// ---- 9: the heart's swallow is foreseen (a planet falling into the galaxy's heart) ----
{
  const heart = { x: BASE.x, y: BASE.y, z: BASE.z, m: 400, r: 5 };
  const w = world({ hearts: [heart] });
  P.addFree(w.sb, P.PLANET, at(30, 0, 0), { x: -1.5, y: 0, z: 0 }, 0.2, 0.2, 0.5, 0);
  w.sb.touched = true;
  run(w, 1500);
  const swallows = w.log.records.filter((r) => r.heavy.key === CL.HEART_KEY || r.light.key === CL.HEART_KEY);
  ok(swallows.length >= 1, `9a the planet is swallowed by the heart (${swallows.length} swallow(s) in the log)`);
  let missed = 0;
  let worst = 0;
  for (const r of swallows) {
    const key = `x${r.heavy.key}.${r.light.key}`;
    const pr = w.preds.get(key);
    if (pr === undefined) {
      missed += 1;
      continue;
    }
    worst = Math.max(worst, Math.abs(pr.frame - Math.round((r.t - 100) / DT)));
  }
  ok(missed === 0, `9b the swallow was marked before it happened (${missed} of ${swallows.length} missed)`);
  ok(worst <= 1, `9c its time within one step (worst ${worst} frames)`);
}

// ---- 10: suns meeting suns are foreseen, and a galaxy with many moving suns still fits the budget ----
{
  const big = ST.newStars(320, 120);
  const sys = big.systems;
  // The nearest pair of systems: they are sent at each other, to meet in about ten seconds.
  let pair = null;
  for (let i = 0; i < 320; i += 1) {
    for (let j = i + 1; j < 320; j += 1) {
      const d = Math.hypot(sys[i].x - sys[j].x, sys[i].y - sys[j].y, sys[i].z - sys[j].z);
      if (pair === null || d < pair[2]) pair = [i, j, d];
    }
  }
  ok(pair !== null, '10a a pair of suns close enough to throw at each other');
  const w = world();
  w.systems = sys;
  w.count = 320;
  const [a, b, d] = pair;
  const gap = Math.max(0.1, d - (sys[a].radius + sys[b].radius) * 1.4);
  const sp = gap / 20;
  console.log(`   the pair: ${d.toFixed(2)} apart, gap ${gap.toFixed(2)}, each at ${sp.toFixed(3)}`);
  for (const [k, sign, o] of [[a, 1, b], [b, 1, a]]) {
    w.sb.vel[k * 3] = (sign * (sys[o].x - sys[k].x) / d) * sp;
    w.sb.vel[k * 3 + 1] = (sign * (sys[o].y - sys[k].y) / d) * sp;
    w.sb.vel[k * 3 + 2] = (sign * (sys[o].z - sys[k].z) / d) * sp;
    w.sb.moving.push(k);
  }
  // The steppers do their work when there is a free body to move: a small one far from everything keeps them going.
  P.addFree(w.sb, P.PLANET, at(300, 300, 300), still, 0.01, 0.1, 0.5, 0);
  w.sb.touched = true;
  run(w, 900);
  console.log(`   after 900 frames: the pair ${Math.hypot(sys[a].x + w.sb.off[a * 3] - sys[b].x - w.sb.off[b * 3], sys[a].y + w.sb.off[a * 3 + 1] - sys[b].y - w.sb.off[b * 3 + 1], sys[a].z + w.sb.off[a * 3 + 2] - sys[b].z - w.sb.off[b * 3 + 2]).toFixed(2)} apart, how ${w.sb.how[a]}/${w.sb.how[b]}, vel ${w.sb.vel[a * 3].toFixed(3)}, records ${w.log.records.length}`);
  console.log(`   the copy leaves sun crashes out: ${w.fs.sb.skipSunCrashes === true}`);
  const sunCrashes = w.log.records.filter((r) => /^s\d+$/.test(r.heavy.key) && /^s\d+$/.test(r.light.key));
  ok(sunCrashes.length >= 1, `10b the two suns meet (${sunCrashes.length} sun-on-sun crash(es) in the log)`);
  let missed = 0;
  let worst = 0;
  for (const r of sunCrashes) {
    const pr = w.preds.get(`x${r.heavy.key}.${r.light.key}`);
    if (pr === undefined) {
      missed += 1;
      continue;
    }
    worst = Math.max(worst, Math.abs(pr.frame - Math.round((r.t - 100) / DT)));
  }
  ok(missed === 0, `10c the sun-on-sun crash was marked before it happened (${missed} of ${sunCrashes.length} missed)`);
  ok(worst <= 1, `10d its time within one step (worst ${worst} frames)`);
}
{
  // Many suns on the move (a crowd pulled toward a heart): the budget holds.
  const big = ST.newStars(320, 120);
  const w = world();
  w.systems = big.systems;
  w.count = 320;
  w.timed = true;
  for (let k = 0; k < 250; k += 1) {
    w.sb.vel[k * 3] = ((k % 7) - 3) * 0.004;
    w.sb.vel[k * 3 + 1] = ((k % 5) - 2) * 0.004;
    w.sb.vel[k * 3 + 2] = ((k % 3) - 1) * 0.004;
    w.sb.moving.push(k);
  }
  P.addFree(w.sb, P.PLANET, at(0, 0, 0), still, 0.2, 0.2, 0.5, 0);
  w.sb.touched = true;
  w.sweep = true;
  run(w, 600);
  const ms = w.ms.slice(60);
  const mean = ms.reduce((x, y) => x + y, 0) / ms.length;
  const slow = ms.filter((x) => x > 2).length;
  console.log(`   250 moving suns of 320: mean ${mean.toFixed(3)} ms a frame, slowest ${Math.max(...ms).toFixed(2)} ms, ${slow} over 2 ms; stride ${w.fs.stride}, a step costs ${w.fs.cost.toFixed(3)} ms, lead ${w.fs.k - w.fs.real} steps`);
  ok(NOTIME || mean <= 0.4, `10e the average frame of foresight with 250 moving suns is ${mean.toFixed(3)} ms (at most 0.4)`);
  ok(NOTIME || slow === 0, `10f no single frame over 2 ms (${slow})`);
  ok(w.fs.k - w.fs.real > 60, `10g the copy got ahead of the real world (${w.fs.k - w.fs.real} steps)`);
}

console.log(`ok: ${held} things held`);
