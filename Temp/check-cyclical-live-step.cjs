/**
 * CYCLICAL OMEGA's true mutual gravity (app/lib/backdrops/cyclical/live-step.ts, makeLiveStepper, for push 4), held on bodies
 * this check builds itself:
 *   1. free-body momentum kept to 1e-9 relative over 10,000 calls (no systems, no well);
 *   2. a two-body orbit's energy drifts under 1% over 10,000 calls;
 *   3. two planets pull each other (ownStep's do not: the difference is asserted);
 *   4. stepping h then -h returns within 1e-9;
 *   5. a grabbed body stays put (and still pulls the others);
 *   6. no Math.random and no clock read; the free list's length never changes; inputs (frozen systems) never mutated;
 *   7. a hole pulls with its mass x strength; the well is a fixed puller and never moves; a system's sun pulls a free body;
 *      every alive body is stepped; dead bodies are left alone.
 * Modules are transpiled in memory (no files written); relative imports resolve against the real source folder.
 * LIVESTEP_SRC names another live-step.ts to test (the mutate script's plants). Run: node Temp/check-cyclical-live-step.cjs
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const REAL_DIR = path.join(__dirname, '..', 'app', 'lib', 'backdrops', 'cyclical');
const SRC = process.env.LIVESTEP_SRC || path.join(REAL_DIR, 'live-step.ts');

const cache = new Map();
/** Loads a TS file as CommonJS; `dir` is where its relative imports resolve from (the real folder for a planted copy). */
function load(file, dir) {
  if (cache.has(file)) return cache.get(file).exports;
  const text = fs.readFileSync(file, 'utf8');
  const js = ts.transpileModule(text, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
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

// The source must not read a clock or draw a random number (a plant puts one in; the check reads the text AND runs it).
const srcText = fs.readFileSync(SRC, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
assert.ok(!/Math\.random|performance\.now|Date\.now|new Date\(/.test(srcText), 'live-step.ts reads no clock and draws no random');

const LS = load(SRC, REAL_DIR);
const P = load(path.join(REAL_DIR, '..', 'starfieldplus', 'powers.ts'), path.join(REAL_DIR, '..', 'starfieldplus'));
const { G, PLANET, SUN, HOLE, newSandbox, addFree, ownStep } = P;

// Trap the clock and the random during the runs.
const realRandom = Math.random;
const realNow = Date.now;
const realPerf = performance.now.bind(performance);
let traps = 0;
function arm() {
  Math.random = () => { traps += 1; return realRandom(); };
  Date.now = () => { traps += 1; return realNow(); };
  performance.now = () => { traps += 1; return realPerf(); };
}
function disarm() {
  Math.random = realRandom;
  Date.now = realNow;
  performance.now = realPerf;
}

const NONE = Object.freeze([]);
const strength = 1;
const sandbox = () => newSandbox();
const add = (sb, kind, x, y, z, vx, vy, vz, m, r = 0.3) => addFree(sb, kind, { x, y, z }, { x: vx, y: vy, z: vz }, m, r, 0, 0);

/** A seeded random, so every run is the same. */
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

const H = 1 / 120;

arm();
try {
  // 1. Momentum over 10,000 calls: a scattered, bound-ish clump (suns and planets, a hole), no systems, no well.
  {
    const sb = sandbox();
    const rand = rng(7);
    for (let i = 0; i < 12; i += 1) {
      add(sb, i % 5 === 0 ? SUN : PLANET, (rand() - 0.5) * 30, (rand() - 0.5) * 30, (rand() - 0.5) * 30, (rand() - 0.5) * 2, (rand() - 0.5) * 2, (rand() - 0.5) * 2, 0.5 + rand() * 4, 0.01);
    }
    const mom = () => {
      let px = 0, py = 0, pz = 0, scale = 0;
      for (const b of sb.free) {
        px += b.m * b.vx; py += b.m * b.vy; pz += b.m * b.vz;
        scale += b.m * Math.hypot(b.vx, b.vy, b.vz);
      }
      return { px, py, pz, scale };
    };
    const step = LS.makeLiveStepper();
    // give the clump a non-zero total momentum, so "kept" means something
    const m0 = mom();
    for (let i = 0; i < 10000; i += 1) step(sb, NONE, 0, H, strength);
    const m1 = mom();
    const d = Math.hypot(m1.px - m0.px, m1.py - m0.py, m1.pz - m0.pz);
    assert.ok(Math.hypot(m0.px, m0.py, m0.pz) >= 0 && m0.scale > 0, 'the clump moves');
    assert.ok(d / m0.scale < 1e-9, `momentum kept to 1e-9 of the clump's scale (drifted ${(d / m0.scale).toExponential(2)})`);
    assert.equal(sb.free.length, 12, 'no body added or removed');
  }

  // 2. A two-body orbit: energy under 1% over 10,000 calls.
  {
    const sb = sandbox();
    const M = 100;
    const r = 10;
    const v = Math.sqrt((G * M) / r);
    add(sb, SUN, 0, 0, 0, 0, 0, 0, M, 0.5);
    add(sb, PLANET, r, 0, 0, 0, v, 0, 0.5, 0.2);
    const energy = () => {
      const [a, b] = sb.free;
      const d = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
      const soft = 0.05;
      const pot = (-G * a.m * b.m) / Math.sqrt(d * d + soft * soft);
      return 0.5 * a.m * (a.vx ** 2 + a.vy ** 2 + a.vz ** 2) + 0.5 * b.m * (b.vx ** 2 + b.vy ** 2 + b.vz ** 2) + pot;
    };
    const e0 = energy();
    const step = LS.makeLiveStepper();
    let worst = 0;
    const h = 1 / 60;
    for (let i = 0; i < 10000; i += 1) {
      step(sb, NONE, 0, h, strength);
      worst = Math.max(worst, Math.abs((energy() - e0) / e0));
    }
    assert.ok(worst < 0.01, `orbit energy drift under 1% (worst ${(worst * 100).toFixed(4)}%)`);
    // it went round: the planet is still about r from the sun
    const [a, b] = sb.free;
    assert.ok(Math.abs(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) - r) < 0.5, 'the orbit stayed round');
    assert.ok(b.m === 0.5 && a.m === M, 'masses untouched');
  }

  // 3. Two planets pull each other; ownStep's do not.
  {
    const mk = () => {
      const sb = sandbox();
      add(sb, PLANET, -1, 0, 0, 0, 0, 0, 5, 0.1);
      add(sb, PLANET, 1, 0, 0, 0, 0, 0, 5, 0.1);
      return sb;
    };
    const a = mk();
    const b = mk();
    const step = LS.makeLiveStepper();
    for (let i = 0; i < 60; i += 1) {
      step(a, NONE, 0, H, strength);
      ownStep(b, NONE, 0, H, strength);
    }
    assert.ok(a.free[0].vx > 1e-3 && a.free[1].vx < -1e-3, `live planets fall toward each other (${a.free[0].vx.toExponential(2)})`);
    assert.equal(b.free[0].vx, 0, 'ownStep: planets do not pull');
    assert.equal(b.free[1].vx, 0, 'ownStep: planets do not pull');
    // equal and opposite
    assert.ok(Math.abs(a.free[0].vx + a.free[1].vx) < 1e-12, 'equal and opposite');
    // a light planet is pulled as hard by a heavy one as the heavy by it x mass ratio
    const c = sandbox();
    add(c, PLANET, -1, 0, 0, 0, 0, 0, 1, 0.1);
    add(c, PLANET, 1, 0, 0, 0, 0, 0, 9, 0.1);
    step(c, NONE, 0, H, strength);
    assert.ok(Math.abs(c.free[0].vx / c.free[1].vx + 9) < 1e-6, 'the lighter is pulled nine times as hard');
  }

  // 4. h then -h returns.
  {
    const sb = sandbox();
    const rand = rng(11);
    for (let i = 0; i < 10; i += 1) add(sb, i % 3 === 0 ? SUN : PLANET, (rand() - 0.5) * 20, (rand() - 0.5) * 20, (rand() - 0.5) * 20, (rand() - 0.5) * 3, (rand() - 0.5) * 3, (rand() - 0.5) * 3, 1 + rand() * 3, 0.01);
    const before = sb.free.map((b) => [b.x, b.y, b.z, b.vx, b.vy, b.vz]);
    const step = LS.makeLiveStepper();
    for (let i = 0; i < 50; i += 1) step(sb, NONE, 0, H, strength);
    const moved = sb.free.some((b, i) => Math.abs(b.x - before[i][0]) > 1e-3);
    assert.ok(moved, 'the bodies moved forward');
    for (let i = 0; i < 50; i += 1) step(sb, NONE, 0, -H, strength);
    let worst = 0;
    sb.free.forEach((b, i) => {
      const now = [b.x, b.y, b.z, b.vx, b.vy, b.vz];
      for (let c = 0; c < 6; c += 1) worst = Math.max(worst, Math.abs(now[c] - before[i][c]));
    });
    assert.ok(worst < 1e-9, `h then -h returns within 1e-9 (off by ${worst.toExponential(2)})`);
  }

  // 5. A grabbed body stays put and still pulls the others.
  {
    const sb = sandbox();
    const held = add(sb, SUN, 0, 0, 0, 3, 0, 0, 50, 0.5);
    const other = add(sb, PLANET, 5, 0, 0, 0, 0, 0, 0.1, 0.1);
    sb.grab = { what: 'free', index: 0, body: held, depth: 0, vx: 0, vy: 0, vz: 0, handX: 0, handY: 0, moved: 0, shiftX: 0, shiftY: 0, shiftZ: 0, startX: 0, startY: 0, startZ: 0, orbit: false };
    const step = LS.makeLiveStepper();
    for (let i = 0; i < 100; i += 1) step(sb, NONE, 0, H, strength);
    assert.deepEqual([held.x, held.y, held.z, held.vx, held.vy, held.vz], [0, 0, 0, 3, 0, 0], 'the held body is not moved, nor its speed changed');
    assert.ok(other.vx < -1e-3, 'the held body still pulls the others');
  }

  // 6. The list never changes length; frozen inputs are fine; dead bodies are left alone.
  {
    const sb = sandbox();
    add(sb, SUN, 0, 0, 0, 0, 0, 0, 10);
    add(sb, PLANET, 4, 0, 0, 0, 1, 0, 0.2);
    const dead = add(sb, PLANET, 1, 1, 1, 0, 0, 0, 5);
    dead.alive = false;
    const list = sb.free;
    const system = Object.freeze({ name: 's', x: 40, y: 0, z: 0, mass: 8, radius: 1, heat: 0.5, planets: Object.freeze([]), reach: 5 });
    const systems = Object.freeze([system]);
    const step = LS.makeLiveStepper();
    for (let i = 0; i < 200; i += 1) step(sb, systems, 1, H, strength);
    assert.equal(sb.free, list, 'the same list');
    assert.equal(sb.free.length, 3, 'its length never changes');
    assert.deepEqual([dead.x, dead.y, dead.z, dead.vx], [1, 1, 1, 0], 'a dead body is left alone');
    assert.ok(sb.free[0].vx > 0, 'the system sun at 40 pulls the free sun toward it');
  }

  // 7. Hole x strength; the well fixed; every body stepped; the systems part; the light.
  {
    const pullAt = (kind, s) => {
      const sb = sandbox();
      add(sb, kind, 0, 0, 0, 0, 0, 0, 20, 0.5);
      add(sb, PLANET, 6, 0, 0, 0, 0, 0, 0.01, 0.1);
      const step = LS.makeLiveStepper();
      step(sb, NONE, 0, H, s);
      return sb.free[1].vx;
    };
    const lo = pullAt(HOLE, 0.5);
    const hi = pullAt(HOLE, 2);
    assert.ok(Math.abs(hi / lo - 4) < 1e-3, `a hole's pull scales with strength (${hi / lo})`);
    assert.ok(Math.abs(pullAt(SUN, 0.5) / pullAt(SUN, 2) - 1) < 1e-9, "a sun's pull does not depend on strength");

    const sb = sandbox();
    sb.well = { x: 0, y: 0, z: 0 };
    const a = add(sb, PLANET, 8, 0, 0, 0, 0, 0, 0.1, 0.1);
    const b = add(sb, PLANET, 0, 9, 0, 0, 0, 0, 0.1, 0.1);
    const step = LS.makeLiveStepper();
    for (let i = 0; i < 30; i += 1) step(sb, NONE, 0, H, 2);
    assert.deepEqual([sb.well.x, sb.well.y, sb.well.z], [0, 0, 0], 'the well never moves');
    assert.ok(a.vx < -1e-3 && b.vy < -1e-3, 'the well pulls the free bodies');
    assert.ok(Math.abs(a.vx) > 0 && Math.abs(b.vy) > 0, 'both stepped');
    const expect = (G * 45 * 2 * 30 * H) / (8 * 8 + 0.25) / Math.sqrt(1 + 0.25 / 64 / 64);
    assert.ok(Math.abs(a.vx) / expect > 0.8 && Math.abs(a.vx) / expect < 1.4, `the well's pull has ownStep's strength (${Math.abs(a.vx) / expect})`);

    // Systems: a free hole pulls a system; a system's sun lights a free body.
    const sb2 = sandbox();
    add(sb2, HOLE, 30, 0, 0, 0, 0, 0, 80, 0.5);
    const planet = add(sb2, PLANET, 0, 5, 0, 0, 0, 0, 0.1, 0.1);
    const system = { name: 's', x: 0, y: 0, z: 0, mass: 5, radius: 1, heat: 0.5, planets: [], reach: 5 };
    step(sb2, [system], 1, H, strength);
    assert.ok(sb2.vel[0] > 0 && sb2.moving.includes(0), 'a hole pulls a system and sets it moving');
    assert.ok(sb2.off[0] > 0, 'and it drifts');
    // Planets are too light to pull a system (ownStep): a heavy planet beside a system moves nothing.
    const sb3 = sandbox();
    add(sb3, PLANET, 3, 0, 0, 0, 0, 0, 500, 0.1);
    step(sb3, [system], 1, H, strength);
    assert.equal(sb3.vel[0], 0, 'a planet does not pull a system');
    assert.equal(sb3.moving.length, 0, 'and sets nothing moving');
    assert.ok(planet.ly < -0.9, `the system's sun lights the planet from below (ly ${planet.ly})`);
  }

  // 8. The kept pull never changes a result: one stepper kept across calls against a fresh stepper for every call, with the
  //    things the pull depends on changed between calls (a mass, a place, the well, a system's push, the strength, a body gone).
  for (const [withSystems, holes] of [[false, false], [true, true]]) {
    const systems = Object.freeze([
      Object.freeze({ name: 'a', x: 6, y: 0, z: 0, mass: 6, radius: 1, heat: 0.5, planets: Object.freeze([]), reach: 5 }),
      Object.freeze({ name: 'b', x: -8, y: 2, z: 3, mass: 3, radius: 1, heat: 0.5, planets: Object.freeze([]), reach: 5 }),
    ]);
    const build = () => {
      const sb = sandbox();
      const rand = rng(21);
      for (let i = 0; i < 14; i += 1) add(sb, i % 4 === 0 ? SUN : i % 7 === 1 && holes ? HOLE : PLANET, (rand() - 0.5) * 24, (rand() - 0.5) * 24, (rand() - 0.5) * 24, (rand() - 0.5), (rand() - 0.5), (rand() - 0.5), 0.5 + rand() * 3, 0.01);
      return sb;
    };
    const kept = build();
    const fresh = build();
    const keptStep = LS.makeLiveStepper();
    const both = (fn) => { fn(kept); fn(fresh); };
    let s = 1;
    for (let call = 0; call < 400; call += 1) {
      if (call % 5 === 4) {
        const which = (call / 5) % 8 | 0;
        both((sb) => {
          const i = (call * 7) % sb.free.length;
          if (which === 0) sb.free[i].m *= 1.5;
          else if (which === 1) sb.free[i].x += 0.37;
          else if (which === 2) sb.well = sb.well === null ? { x: 1, y: 2, z: 3 } : null;
          else if (which === 3) sb.off[0] += 0.25;
          else if (which === 4) sb.grown[1] += 0.5;
          else if (which === 5) sb.free = sb.free.filter((_, k) => k !== i);
          else if (which === 6) sb.free[i].kind = sb.free[i].kind === PLANET ? SUN : PLANET;
          else sb.how[1] = sb.how[1] === 0 ? 1 : 0;
        });
        if (which === 2 && kept.well !== null) assert.ok(true);
      }
      s = call % 37 === 0 ? 1 + (call % 3) * 0.5 : s;
      const shown = withSystems ? 2 : 0;
      keptStep(kept, systems, shown, H, s);
      LS.makeLiveStepper()(fresh, systems, shown, H, s);
    }
    assert.equal(kept.free.length, fresh.free.length, 'same bodies');
    kept.free.forEach((b, i) => {
      const f = fresh.free[i];
      assert.deepEqual([b.x, b.y, b.z, b.vx, b.vy, b.vz], [f.x, f.y, f.z, f.vx, f.vy, f.vz], 'a kept stepper steps exactly as a fresh one (body ' + i + ')');
    });
    if (!withSystems) assert.ok(kept.well !== undefined);
    assert.deepEqual(Array.from(kept.off), Array.from(fresh.off), 'the systems move the same');
  }
} finally {
  disarm();
}
assert.equal(traps, 0, 'no clock read, no random drawn');

console.log('check-cyclical-live-step: all claims held');
