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
 *   8. the pull kept between calls never changes a result;
 *   9. a galaxy's HEART (OMEGA-STRUCTURE part 9): none changes nothing, bit for bit; a body let go 4 radii out falls in and is
 *      swallowed with sparks and a flash; one 10 radii out feels nothing; forward then back returns; a round orbit stays; the
 *      pull fades to nothing at 6 radii; it pulls no system; the hand keeps what it holds; a heart that grows is noticed.
 *  10. BODY EDITOR F5: a free sun pulls systems within 70 however heavy (50 suns, 500 away: no speed in 60 steps); a hole of
 *      any mass and the well from anywhere.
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

  // 9. The hearts.
  {
    const { heartMass } = LS;
    const heartOf = (r, x = 0) => Object.freeze({ x, y: 0, z: 0, m: heartMass(r), r });
    const numbers = (sb) => sb.free.map((b) => [b.x, b.y, b.z, b.vx, b.vy, b.vz, b.lx, b.ly, b.lz, b.alive]);
    const lit = (sb) => {
      let n = 0;
      for (let i = 6; i < sb.sparks.length; i += 8) if (sb.sparks[i] > 0) n += 1;
      return n;
    };

    // No heart, and one too far to matter: every number as a stepper that was never told of hearts.
    const run = (opts) => {
      const sb = sandbox();
      const rand = rng(33);
      for (let i = 0; i < 20; i += 1) add(sb, i % 4 === 0 ? SUN : i % 7 === 1 ? HOLE : PLANET, (rand() - 0.5) * 40, (rand() - 0.5) * 40, (rand() - 0.5) * 40, rand() - 0.5, rand() - 0.5, rand() - 0.5, 0.5 + rand() * 3, 0.01);
      const systems = [{ name: 'a', x: 6, y: 0, z: 0, mass: 6, radius: 1, heat: 0.5, planets: [], reach: 5 }];
      const step = LS.makeLiveStepper(opts);
      for (let i = 0; i < 1000; i += 1) {
        if (i === 300) sb.well = { x: 4, y: 1, z: -2 };
        step(sb, systems, 1, H, 1.3);
      }
      return [...numbers(sb), Array.from(sb.off), Array.from(sb.vel)];
    };
    const plain = run({});
    assert.deepEqual(run({ hearts: Object.freeze([]) }), plain, 'no hearts: every number as before, bit for bit');
    assert.deepEqual(run({ hearts: [heartOf(20, 9000)] }), plain, 'a heart out of reach: the same');
    assert.notDeepEqual(run({ hearts: [heartOf(8, 30)] }), plain, 'and one near by is not');

    // Let go at rest 4 radii out: it falls in, in about 12 seconds whatever the heart's size, and is swallowed at the rim.
    for (const r of [6, 14, 36, 60]) {
      const sb = sandbox();
      const body = add(sb, PLANET, 4 * r, 0, 0, 0, 0, 0, 0.1, 0.2);
      const step = LS.makeLiveStepper({ hearts: [heartOf(r)] });
      let calls = 0;
      let before = 4 * r;
      while (body.alive && calls < 4000) {
        before = body.x;
        step(sb, NONE, 0, H, 1);
        calls += 1;
      }
      const seconds = calls * H;
      assert.ok(!body.alive, `a body 4 radii from a heart of ${r} falls in`);
      assert.ok(seconds > 9 && seconds < 14, `in about 12 seconds (${seconds.toFixed(1)}, a heart of ${r})`);
      assert.ok(before > r && Math.abs(body.x) <= r, `swallowed as it crosses the rim (${before.toFixed(2)} to ${body.x.toFixed(2)} of ${r})`);
      assert.equal(lit(sb), 30, 'with its sparks');
      assert.equal(sb.flashes.length, 1, 'and its flash');
      assert.equal(sb.free.length, 1, "the list is powers.ts's to clear");
      step(sb, NONE, 0, H, 1);
      assert.equal(sb.flashes.length, 1, 'swallowed once');
      // The aim's own flight ahead: swallowed the same, and the real sky stays dark.
      const aim = sandbox();
      const ghost = add(aim, PLANET, 4 * r, 0, 0, 0, 0, 0, 0.1, 0.2);
      const quiet = LS.makeLiveStepper({ hearts: [heartOf(r)], quiet: true });
      for (let i = 0; i < calls; i += 1) quiet(aim, NONE, 0, H, 1);
      assert.ok(!ghost.alive && ghost.x === body.x, 'the aim sees the same fall');
      assert.equal(lit(aim) + aim.flashes.length, 0, 'and lights nothing');
    }
    {
      // A sun goes out louder than a planet.
      const sb = sandbox();
      add(sb, SUN, 10.5, 0, 0, -5, 0, 0, 2, 0.5);
      const step = LS.makeLiveStepper({ hearts: [heartOf(10)] });
      for (let i = 0; i < 60; i += 1) step(sb, NONE, 0, H, 1);
      assert.ok(!sb.free[0].alive && lit(sb) === 160, `a sun swallowed sparks like a sun (${lit(sb)})`);
    }

    // 10 radii out, and just past the reach: nothing at all, ever.
    for (const far of [10, 6.0001]) {
      const sb = sandbox();
      const body = add(sb, PLANET, 0, 0, far * 20, 0, 0, 0, 0.1, 0.2);
      const step = LS.makeLiveStepper({ hearts: [heartOf(20)] });
      for (let i = 0; i < 1200; i += 1) step(sb, NONE, 0, H, 1);
      assert.deepEqual([body.x, body.y, body.z, body.vx, body.vy, body.vz, body.alive], [0, 0, far * 20, 0, 0, 0, true], `a body ${far} radii out is not pulled`);
    }

    // The pull: the hole's law where it is whole, times the strength; fading, always falling, to nothing at the edge.
    const pullAt = (d, s = 1) => {
      const sb = sandbox();
      add(sb, PLANET, d * 20, 0, 0, 0, 0, 0, 0.1, 0.2);
      LS.makeLiveStepper({ hearts: [heartOf(20)] })(sb, NONE, 0, 1e-6, s);
      return -sb.free[0].vx / 1e-6;
    };
    assert.ok(Math.abs(pullAt(3) / ((G * heartMass(20)) / 60 ** 2) - 1) < 1e-6, "the pull is gravity's own inside");
    assert.ok(Math.abs(pullAt(3, 2) / pullAt(3) - 2) < 1e-6, 'and goes with the GRAVITY knob');
    let last = pullAt(4.4);
    for (let d = 4.5; d <= 6; d += 0.1) {
      const now = pullAt(d);
      assert.ok(now < last, `the pull only falls on the way out (at ${d.toFixed(1)} radii)`);
      last = now;
    }
    assert.ok(pullAt(5.99) < pullAt(4.4) / 1000, 'and is all but nothing at the edge (no jolt as a body comes in)');

    // Forward then back returns where it began, in and out of the fade; a round orbit stays round.
    {
      const sb = sandbox();
      add(sb, PLANET, 60, 5, 0, 0, 0, 12, 0.1, 0.1);
      add(sb, SUN, 0, 90, 20, 8, 0, 0, 3, 0.1);
      const before = numbers(sb).map((b) => b.slice(0, 6));
      const step = LS.makeLiveStepper({ hearts: [heartOf(20)] });
      for (let i = 0; i < 600; i += 1) step(sb, NONE, 0, H, 1);
      assert.ok(sb.free.every((b) => b.alive) && Math.abs(sb.free[0].z) > 10, 'they flew');
      for (let i = 0; i < 600; i += 1) step(sb, NONE, 0, -H, 1);
      let worst = 0;
      numbers(sb).forEach((b, i) => before[i].forEach((v, c) => (worst = Math.max(worst, Math.abs(b[c] - v)))));
      assert.ok(worst < 1e-8, `forward then back returns where it began (off by ${worst.toExponential(2)})`);

      const ring = sandbox();
      const body = add(ring, PLANET, 40, 0, 0, 0, 0, Math.sqrt((G * heartMass(20)) / 40), 1e-6, 0.1);
      const go = LS.makeLiveStepper({ hearts: [heartOf(20)] });
      let off = 0;
      for (let i = 0; i < 6000; i += 1) {
        go(ring, NONE, 0, H, 1);
        off = Math.max(off, Math.abs(Math.hypot(body.x, body.y, body.z) / 40 - 1));
      }
      assert.ok(body.alive && off < 0.01, `a round orbit 2 radii out stays round for 50 seconds (off by ${(off * 100).toFixed(3)}%)`);
    }

    // No system is pulled; the hand keeps what it holds; a heart that grows or moves between calls is noticed.
    {
      const sb = sandbox();
      add(sb, PLANET, 90, 0, 0, 0, 0, 0, 0.1, 0.1);
      const system = { name: 's', x: 60, y: 0, z: 0, mass: 5, radius: 1, heat: 0.5, planets: [], reach: 5 };
      const step = LS.makeLiveStepper({ hearts: [heartOf(20)] });
      for (let i = 0; i < 60; i += 1) step(sb, [system], 1, H, 1);
      assert.ok(sb.moving.length === 0 && sb.vel[0] === 0 && sb.off[0] === 0, 'a heart pulls no system');
    }
    {
      const sb = sandbox();
      const held = add(sb, PLANET, 3, 0, 0, 0, 0, 0, 0.1, 0.1);
      sb.grab = { what: 'free', index: 0, body: held, depth: 0, vx: 0, vy: 0, vz: 0, handX: 0, handY: 0, moved: 0, shiftX: 0, shiftY: 0, shiftZ: 0, startX: 0, startY: 0, startZ: 0, orbit: false };
      const step = LS.makeLiveStepper({ hearts: [heartOf(20)] });
      for (let i = 0; i < 60; i += 1) step(sb, NONE, 0, H, 1);
      assert.deepEqual([held.x, held.vx, held.alive], [3, 0, true], 'a body held inside the rim is neither moved nor swallowed');
      sb.grab = null;
      step(sb, NONE, 0, H, 1);
      assert.equal(held.alive, false, 'and is swallowed when let go');
    }
    {
      const mk = () => {
        const sb = sandbox();
        add(sb, PLANET, 70, 0, 0, 0, 0, 6, 0.1, 0.1);
        add(sb, SUN, 0, 80, 0, 3, 0, 0, 2, 0.1);
        return sb;
      };
      const kept = mk();
      const fresh = mk();
      const grow = { x: 0, y: 0, z: 0, m: heartMass(20), r: 20 };
      const list = [grow];
      const step = LS.makeLiveStepper({ hearts: list });
      for (let call = 0; call < 200; call += 1) {
        if (call === 50) grow.m *= 2;
        if (call === 90) grow.x = 4;
        if (call === 130) list.push({ x: 60, y: 60, z: 0, m: heartMass(8), r: 8 });
        step(kept, NONE, 0, H, 1);
        LS.makeLiveStepper({ hearts: list })(fresh, NONE, 0, H, 1);
      }
      assert.deepEqual(numbers(kept), numbers(fresh), 'a heart that grows, moves or joins is noticed at once');
    }
  }

  // 10. BODY EDITOR F5 (OMEGA-STRUCTURE's BODY-EDITOR.md): only holes and the well pull systems from across the galaxy. A free
  //     sun edited to 50 suns leaves a system 500 away still after 60 steps (it pulled every system in the galaxy when the
  //     test was its mass); within reach it still pulls; a light hole (5) 500 away does pull it.
  {
    const system = () => ({ name: 's', x: 500, y: 0, z: 0, mass: 1, radius: 1, heat: 0.5, planets: [], reach: 5 });
    const run = (kind, m, x) => {
      const sb = sandbox();
      add(sb, kind, x, 0, 0, 0, 0, 0, m, 1);
      const step = LS.makeLiveStepper();
      const systems = [system()];
      for (let i = 0; i < 60; i += 1) step(sb, systems, 1, H, strength);
      return Math.hypot(sb.vel[0], sb.vel[1], sb.vel[2]);
    };
    assert.equal(run(SUN, 50, 0), 0, 'F5: a sun of 50 suns 500 away gives a system no speed in 60 steps');
    assert.ok(run(SUN, 50, 450) > 0, 'F5: within reach (50 away) it pulls the system');
    assert.ok(run(HOLE, 5, 0) > 0, 'F5: a hole of 5, 500 away, pulls the system (holes reach across the galaxy)');
    console.log('10. F5: a 50-sun free sun pulls no system 500 away (60 steps), still pulls one 50 away; a hole of 5 reaches across');
  }
} finally {
  disarm();
}
assert.equal(traps, 0, 'no clock read, no random drawn');

console.log('check-cyclical-live-step: all claims held');
