/**
 * @serial: it times itself (its clock calls and 10 ms limits), so it runs alone.
 * STARFIELDPLUS, a universe (SPEC-backgrounds.md, "STARFIELDPLUS"; Luke, 2026-11-29: "make it a universe with planets and systems that orbit"),
 * run with no browser.
 *
 * Held here: the orbit maths (Kepler's equation solved; a circle stays a circle; a stretched orbit's nearest and farthest
 * points; the same place again after one year; a planet sweeps equal areas in equal times, so it hurries near its sun; years
 * grow with size to the power 1.5 and shrink with the sun's mass); the universe (the same one every time from its seed, its
 * systems apart, planets in order outward); the camera (straight ahead is the middle of the screen, right is right, up is up,
 * behind is not drawn); the engine (a picture of suns, planets and orbits; ORBITS, SYSTEMS, PLANETS, MOONS, STARS, COLOURS
 * change it; the planets move along their orbits with time; DRIFT moves the camera and 0 holds it; TIME; a press is a warp
 * jump; long runs stay finite); knobs, looks and parties in range; and what a step and a picture cost at 1920 x 1080.
 *
 * Compiled fresh on every run:
 *   npx tsc app/lib/backdrops/starfieldplus/sim.ts app/lib/backdrops/starfieldplus/def.ts app/lib/backdrops/starfieldplus/universe.ts app/lib/backdrops/starfieldplus/powers.ts app/lib/backdrops/starfieldplus/galaxy.ts app/lib/backdrops/starfieldplus/moments.ts app/lib/backdrops/starfieldplus/closeup.ts app/lib/backdrops/starfieldplus/atlas.ts app/lib/backdrops/starfieldplus/music.ts app/lib/backdrops/starfieldplus/photo.ts app/lib/backdrops/engine.ts app/lib/backdrops/knobs.ts --outDir Temp/starfieldplus-out --rootDir app/lib --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop
 */
const assert = require('node:assert/strict');
const path = require('node:path');

const OUT = path.join(__dirname, 'starfieldplus-out', 'backdrops');
const ST = require(path.join(OUT, 'starfieldplus/sim.js'));
const U = require(path.join(OUT, 'starfieldplus/universe.js'));
const { STARFIELD_PLUS_DEF, STARFIELD_PLUS_OLD_DEFAULTS } = require(path.join(OUT, 'starfieldplus/def.js'));
const K = require(path.join(OUT, 'knobs.js'));
const E = require(path.join(OUT, 'engine.js'));
const SG = require(path.join(OUT, 'starfieldplus/stages.js'));
const LY = require(path.join(OUT, 'starfieldplus/layers.js'));
const AI = require(path.join(OUT, 'starfieldplus/air.js'));
const CL = require(path.join(OUT, 'starfieldplus/climate.js'));
const SKY = require(path.join(OUT, 'starfieldplus/sky.js'));
const GR = require(path.join(OUT, 'starfieldplus/ground.js'));
// The older steps' pinned pictures were taken before THE FAR STAGES (R1201-11), THE ORBIT LAYERS, INTO THE AIR and CLIMATE AND
// WEATHER, THE SKY and THE GROUND with its night texture (STARFIELD DESCENT pushes 3 to 7a, held by Temp/check-starfieldplus-descent.cjs): they are held with all of them off,
// as each step's own new thing is held at 0. Everything else runs with them on, as the site does.
const stagesOff = (draw) => {
  SG.STAGES.on = false;
  LY.LAYERS.on = false;
  AI.AIR.on = false;
  CL.WEATHER.on = false;
  SKY.SKY.on = false;
  GR.GROUND.on = false;
  try {
    return draw();
  } finally {
    SG.STAGES.on = true;
    LY.LAYERS.on = true;
    AI.AIR.on = true;
    CL.WEATHER.on = true;
    SKY.SKY.on = true;
    GR.GROUND.on = true;
  }
};

const palette = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel((n * 97 + 20) % 256, (n * 57 + 140) % 256, (n * 151 + 60) % 256)]));
const W = 320;
const H = 180;
const envOf = (w = W, h = H) => ({ w, h, pointer: null, solids: [], random: Math.random });
// Updated on purpose 2026-12-02 (R1201-34): STARFIELDPLUS now comes as POP on a 3 px grid; the pinned skies and every rule
// here are drawn from what it came as before, frozen as STARFIELD_PLUS_OLD_DEFAULTS.
const SD = STARFIELD_PLUS_OLD_DEFAULTS;
// The speed rules (ms a picture) judge the machine as much as the code. SFP_TIMING=0 prints them without judging, only for
// STARFIELDPLUS's own mutation proofs run beside other sessions' work on SERVER (STARFIELDPLUS-3 step 5); every ordinary run
// judges them, and nothing shared may set it (the coordinator's rule, 2026-12-01, as R1201-08: proved just below).
// (Since 2026-12-22 no speed is judged on SERVER, there least of all: `speed.cjs`, for every check alike.)
const JUDGE_TIME = process.env.SFP_TIMING !== '0' && require('./speed.cjs').SPEED_HELD;
if (!JUDGE_TIME) console.log(`  speed rules NOT JUDGED (${process.env.SFP_TIMING === '0' ? 'SFP_TIMING=0' : 'speed.cjs says why'})`);
{
  // No shared script names SFP_TIMING: none of the repo's tracked scripts but this check (run-checks, checks:changed, verify,
  // the night run live in scripts/ and package.json: the proof that holds everywhere), and, where the lane's folder is (on
  // SERVER, beside heavy-step.cjs and the worker runners), none of its scripts either. Notes (.md) may name it.
  const { execFileSync } = require('node:child_process');
  const fsx = require('node:fs');
  const root = path.join(__dirname, '..');
  const tracked = execFileSync('git', ['ls-files'], { cwd: root, encoding: 'utf8' }).split('\n').filter(Boolean);
  // From the home folder, with no drive letter written in, so the lane sees no SERVER-only path and a worker can run this check
  // (there the folder is absent and only the repo half of the proof runs; SERVER's runs do both).
  const lane = path.join(require('node:os').homedir(), 'AppData', 'Local', 'Claude-Data', 'claude_pzs8sxrjxfjjc', 'side-session-notes', 'local_4199eda8-86da-45a4-a7de-3c7b0c1c4383');
  const runners = fsx.existsSync(lane) ? fsx.readdirSync(lane).filter((n) => /\.(c?js|mjs|sh|cmd|ps1)$/.test(n)).map((n) => path.join(lane, n)) : [];
  const word = ['SFP', 'TIMING'].join('_');
  const naming = [...tracked.filter((n) => n !== 'Temp/check-starfieldplus.cjs' && /\.(c?js|mjs|ts|tsx|json|sh|cmd|ps1|ya?ml)$/.test(n)).map((n) => path.join(root, n)), ...runners].filter((file) => {
    try {
      return fsx.readFileSync(file, 'utf8').includes(word);
    } catch {
      return false;
    }
  });
  assert.deepEqual(naming, [], `no shared script sets ${word} (it names it: ${naming.join(', ')})`);
}
const timed = (ok, message) => {
  if (JUDGE_TIME) assert.ok(ok, message);
  else if (!ok) console.log(`  (not judged) ${message}`);
};
const vals = (changes = {}) => K.parseValues(STARFIELD_PLUS_DEF, { ...SD, twinkle: 0, ...changes });
const lit = (pixels) => pixels.reduce((sum, p) => sum + (p !== 0 ? 1 : 0), 0);
const len = (v) => Math.hypot(v.x, v.y, v.z);
const close = (a, b, eps, what) => assert.ok(Math.abs(a - b) <= eps, `${what}: ${a} against ${b}`);

/* ------------------------------------------------------------------ 1. the orbit maths */
{
  const flat = { a: 5, e: 0, px: 1, py: 0, pz: 0, qx: 0, qy: 0, qz: 1, m0: 0.3, n: 0.7 };
  const at = { x: 0, y: 0, z: 0 };
  for (let t = 0; t < 30; t += 0.37) close(len(U.placeOnOrbit(flat, t, at)), 5, 1e-9, 'a circle keeps its distance');
  const long = { a: 10, e: 0.6, px: 0, py: 1, pz: 0, qx: 1, qy: 0, qz: 0, m0: 0, n: 0.5 };
  close(len(U.placeOnOrbit(long, 0, at)), 4, 1e-9, 'at the start of its year a stretched orbit is at its nearest, a(1 - e)');
  close(len(U.placeOnOrbit(long, Math.PI / long.n, at)), 16, 1e-6, 'and half a year on at its farthest, a(1 + e)');
  let [near, far] = [Infinity, 0];
  for (let t = 0; t < 40; t += 0.05) {
    const d = len(U.placeOnOrbit(long, t, at));
    near = Math.min(near, d);
    far = Math.max(far, d);
  }
  assert.ok(near >= 4 - 1e-6 && far <= 16 + 1e-6, `it stays between them (${near.toFixed(3)} to ${far.toFixed(3)})`);
  // The same place after one year.
  const a0 = { ...U.placeOnOrbit(long, 1.234, at) };
  const a1 = U.placeOnOrbit(long, 1.234 + (2 * Math.PI) / long.n, { x: 0, y: 0, z: 0 });
  close(Math.hypot(a0.x - a1.x, a0.y - a1.y, a0.z - a1.z), 0, 1e-6, 'one year on it is back where it was');
  // Equal areas in equal times (Kepler's second law): the triangle swept in a short time is the same anywhere on the orbit.
  const swept = (t) => {
    const p = { ...U.placeOnOrbit(long, t, at) };
    const q = U.placeOnOrbit(long, t + 0.001, { x: 0, y: 0, z: 0 });
    return Math.hypot(p.y * q.z - p.z * q.y, p.z * q.x - p.x * q.z, p.x * q.y - p.y * q.x) / 2;
  };
  const areas = [0, 1, 2.5, 4, 6.28].map(swept);
  for (const area of areas) close(area / areas[0], 1, 1e-3, 'equal areas in equal times');
  const step = (t) => {
    const p = { ...U.placeOnOrbit(long, t, at) };
    const q = U.placeOnOrbit(long, t + 0.01, { x: 0, y: 0, z: 0 });
    return Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z);
  };
  assert.ok(step(0) > step(Math.PI / long.n) * 3, `so it hurries near its sun (${step(0).toFixed(4)}) and dawdles far out (${step(Math.PI / long.n).toFixed(4)})`);
  // Kepler's equation itself, at every stretch.
  for (const e of [0.05, 0.3, 0.6, 0.9]) {
    const o = { ...long, e };
    for (let t = 0; t < 20; t += 0.7) {
      const p = U.placeOnOrbit(o, t, at);
      // Back from the place to the eccentric anomaly, then the mean anomaly: it must be the time's.
      const x = p.y / o.a + e;
      const y = p.x / (o.a * Math.sqrt(1 - e * e));
      const big = Math.atan2(y, x);
      const mean = big - e * Math.sin(big);
      const want = (((o.n * t) % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI) - Math.PI;
      close(Math.cos(mean), Math.cos(want), 1e-6, `Kepler's equation solved (e ${e})`);
      close(Math.sin(mean), Math.sin(want), 1e-6, `Kepler's equation solved (e ${e})`);
    }
  }
}

/* ------------------------------------------------------------------ 2. the universe */
const systems = U.makeUniverse();
{
  assert.equal(systems.length, U.MOST_SYSTEMS, 'every system there can be');
  assert.deepEqual(U.makeUniverse().map((s) => [s.name, s.x, s.planets.length]), systems.map((s) => [s.name, s.x, s.planets.length]), 'the same universe every time');
  assert.notDeepEqual(U.makeUniverse(5).map((s) => s.x), systems.map((s) => s.x), 'another seed is another universe');
  assert.equal(new Set(systems.map((s) => s.name)).size >= systems.length - 2, true, 'names nearly all different');
  // Packed close (the sides of the view must fill), but no two systems' orbits overlap.
  let overlaps = 0;
  let spacing = 0;
  for (const a of systems) {
    let nearest = Infinity;
    for (const b of systems) {
      if (a === b) continue;
      const d = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
      nearest = Math.min(nearest, d);
      if (d <= a.reach + b.reach) overlaps += 1;
    }
    spacing += nearest / systems.length;
  }
  assert.equal(overlaps, 0, 'no two systems overlap');
  assert.ok(spacing < 60, `packed close: the nearest neighbour is ${spacing.toFixed(1)} away on average`);
  let planets = 0;
  let moons = 0;
  for (const s of systems) {
    assert.ok(s.planets.length >= 1 && s.planets.length <= 7, `${s.name}: 1 to 7 planets`);
    assert.ok(s.planets[0].a > s.radius * 2, `${s.name}: the first planet clear of its sun`);
    for (let n = 1; n < s.planets.length; n += 1) assert.ok(s.planets[n].a > s.planets[n - 1].a * 1.3, `${s.name}: planets in order outward`);
    for (const p of s.planets) {
      assert.ok(p.e >= 0 && p.e < 0.5, 'a modest stretch');
      // Kepler's third law: n squared times a cubed over the sun's mass is the same for every planet anywhere.
      close((p.n * p.n * p.a ** 3) / s.mass, U.KEPLER ** 2, 1e-6, "Kepler's third law");
      moons += p.moons.length;
      for (const m of p.moons) assert.ok(m.a > p.radius * 2, 'a moon clear of its planet');
    }
    planets += s.planets.length;
  }
  assert.ok(planets > 200 && moons > 30, `a full universe (${planets} planets, ${moons} moons)`);
  const inner = systems.map((s) => (2 * Math.PI) / s.planets[0].n);
  const outer = systems.map((s) => (2 * Math.PI) / s.planets[s.planets.length - 1].n);
  assert.ok(Math.min(...inner) > 1 && Math.max(...inner) < 30, `inner planets go round in seconds (${Math.min(...inner).toFixed(1)} to ${Math.max(...inner).toFixed(1)})`);
  assert.ok(Math.max(...outer) > 60, `the outermost take minutes (${Math.max(...outer).toFixed(0)} s)`);
}

/* ------------------------------------------------------------------ 3. the camera */
{
  const camera = U.newCamera();
  camera.yaw = 0.7;
  camera.pitch = -0.3;
  U.aimCamera(camera);
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const [f, r, u] = [[camera.fx, camera.fy, camera.fz], [camera.rx, camera.ry, camera.rz], [camera.ux, camera.uy, camera.uz]];
  for (const v of [f, r, u]) close(Math.hypot(...v), 1, 1e-9, 'unit directions');
  close(dot(f, r), 0, 1e-9, 'at right angles');
  close(dot(f, u), 0, 1e-9, 'at right angles');
  close(dot(r, u), 0, 1e-9, 'at right angles');
  const out = { sx: 0, sy: 0, depth: 0 };
  U.project(camera, f[0] * 10, f[1] * 10, f[2] * 10, 200, 100, out);
  close(out.sx, 100, 1e-6, 'straight ahead is the middle');
  close(out.sy, 50, 1e-6, 'straight ahead is the middle');
  U.project(camera, f[0] * 10 + r[0], f[1] * 10 + r[1], f[2] * 10 + r[2], 200, 100, out);
  assert.ok(out.sx > 100, 'right is right');
  U.project(camera, f[0] * 10 + u[0], f[1] * 10 + u[1], f[2] * 10 + u[2], 200, 100, out);
  assert.ok(out.sy < 50, 'up is up');
  U.project(camera, -f[0] * 10, -f[1] * 10, -f[2] * 10, 200, 100, out);
  assert.ok(out.depth < U.NEAR_PLANE, 'behind is behind');
  const level = U.newCamera();
  U.aimCamera(level);
  assert.equal(level.uy, 1, 'level, screen-up is the universe`s up');
}

/* ------------------------------------------------------------------ 4. the engine */
const engine = ST.starfieldplusEngine;
const picture = (state, values) => {
  const pixels = new Uint32Array(state.w * state.h);
  engine.render(state, values, pixels, palette, envOf(state.w, state.h));
  return pixels;
};
const fresh = (values = vals(), steps = 1, env = envOf()) => {
  const state = engine.init(env, values);
  for (let n = 0; n < steps; n += 1) engine.step(state, values, env);
  return state;
};
{
  // R7 (CYCLICAL OMEGA, SPEC-starfield-3): the sim's time split from flight. Unset (every pin here), the orbits read `t`
  // exactly as before; set, they run on `simT` at that rate while the camera's drift keeps `t`.
  const values = vals();
  const env = envOf();
  const s = fresh(values, 30, env);
  assert.equal(s.simRate, undefined, 'R7: a sky starts with no sim rate of its own');
  assert.equal(ST.simTime(s), s.t, 'and its orbits read t, as before');
  const where = (k = 0, p = 0) => {
    const at = { x: 0, y: 0, z: 0 };
    U.placeOnOrbit(s.systems[k].planets[p], ST.simTime(s), at);
    return [at.x, at.y, at.z];
  };
  // Held: a rate of 0 stops the orbits while the flight goes on. Set, it goes on from where the orbits were (no jump).
  s.simRate = 0;
  assert.equal(ST.simTime(s), s.t, 'R7: a rate set goes on from where the orbits were');
  const [held, t0, along0] = [where(), s.t, s.along];
  for (let n = 0; n < 60; n += 1) engine.step(s, values, env);
  assert.deepEqual(where(), held, 'R7: a sim rate of 0 holds every planet where it is');
  assert.ok(s.t > t0 && s.along !== along0, `while the flight's own time and drift go on (t ${t0.toFixed(2)} -> ${s.t.toFixed(2)})`);
  // A million times: the sim's time goes a million sixtieths a second, the flight's at TIME; nothing comes apart.
  s.simRate = 1e6;
  const [simT0, t1] = [s.simT, s.t];
  for (let n = 0; n < 60; n += 1) engine.step(s, values, env);
  assert.ok(Math.abs(s.simT - simT0 - 1e6) < 1e-3, `R7: at a rate of a million the sim goes a million seconds in 60 steps (${(s.simT - simT0).toFixed(3)})`);
  assert.ok(Math.abs(s.t - t1 - 60 * (1 / 60) * values.time) < 1e-9, 'and the flight still goes at TIME');
  assert.ok(where().every(Number.isFinite) && Math.hypot(...where()) > 0, 'and the planets are still somewhere real');
  const shot = picture(s, values);
  assert.ok(shot.some((c) => c !== shot[0]), 'and the sky still draws');
  // BACKWARDS runs the sim's time back too.
  const simT1 = s.simT;
  engine.step(s, { ...values, backwards: true }, env);
  assert.ok(s.simT < simT1, 'R7: BACKWARDS runs the sim time back');
  // Thrown bodies take at most TIME's top step (3x): after a nova, one step at a million moves a free body as far as one
  // step at 3 does, not a million sixtieths of a second's worth.
  engine.action(s, 'nova', values, env);
  const free = s.sb.free.find((b) => Number.isFinite(b.x));
  assert.ok(free, `R7: a nova sets bodies free (${s.sb.free.length})`);
  const moved = (rate) => {
    s.simRate = rate;
    const was = [free.x, free.y, free.z];
    engine.step(s, values, env);
    return Math.hypot(free.x - was[0], free.y - was[1], free.z - was[2]);
  };
  const atTop = moved(3);
  const atMillion = moved(1e6);
  assert.ok(atTop > 0 && atMillion < atTop * 1.5 && atMillion > atTop / 1.5, `R7: at a million a free body steps as at TIME's top (${atMillion.toExponential(2)} against ${atTop.toExponential(2)})`);
  assert.ok(s.sb.free.every((b) => [b.x, b.y, b.z].every(Number.isFinite)), 'and every free body is still somewhere real');
  // SANDBOX's REAL TIME and its pause (rates under TIME's own): bodies creep or stand, but a flash still burns out (1.6 s).
  for (const rate of [1 / 3600, 0]) {
    engine.action(s, 'nova', values, env);
    assert.ok(s.sb.flashes.length > 0, 'a nova flashes');
    s.simRate = rate;
    for (let n = 0; n < 120; n += 1) engine.step(s, values, env);
    assert.equal(s.sb.flashes.length, 0, `at a sim rate of ${rate.toFixed(5)} the flash is gone in 2 s`);
  }
  // Unset again: the orbits read t again.
  delete s.simRate;
  assert.equal(ST.simTime(s), s.t, 'R7: unset again, the orbits read t again');
}
{
  const values = vals();
  const state = fresh(values);
  const pixels = picture(state, values);
  assert.ok(lit(pixels) > 400, `a picture (${lit(pixels)} cells lit)`);
  assert.ok(state.systemsInView >= 5, `systems in view (${state.systemsInView})`);
  assert.ok(state.bodiesInView >= 10, `planets in view (${state.bodiesInView})`);
  const meters = engine.meters(state, values, envOf());
  assert.deepEqual(meters.map((m) => m.id), ['systems', 'bodies', 'visit', 'added'], 'its strips');

  const noOrbits = picture(fresh(vals({ orbits: 0 })), vals({ orbits: 0 }));
  const bright = picture(fresh(vals({ orbits: 100 })), vals({ orbits: 100 }));
  assert.ok(lit(pixels) > lit(noOrbits) + 50, `ORBITS dots the paths in (${lit(noOrbits)} without, ${lit(pixels)} with)`);
  const orbitColour = (p) => p.reduce((sum, c, i) => sum + (noOrbits[i] === 0 && c !== 0 ? (c & 255) + ((c >>> 8) & 255) + ((c >>> 16) & 255) : 0), 0);
  assert.ok(orbitColour(bright) > orbitColour(pixels), 'and more clearly the higher it is');

  const few = fresh(vals({ systems: 20 }));
  picture(few, vals({ systems: 20 }));
  assert.ok(few.systemsInView < state.systemsInView, `SYSTEMS: fewer systems (${few.systemsInView} against ${state.systemsInView})`);
  const noStars = picture(fresh(vals({ stars: 0, orbits: 0 })), vals({ stars: 0, orbits: 0 }));
  assert.ok(lit(noOrbits) - lit(noStars) > 100, `FAR STARS fill the sky (${lit(noOrbits) - lit(noStars)} cells)`);
  const one = fresh(vals({ planets: 1 }));
  picture(one, vals({ planets: 1 }));
  assert.ok(one.bodiesInView < state.bodiesInView, `PLANETS: a sun keeps fewer (${one.bodiesInView} against ${state.bodiesInView})`);
  const white = picture(fresh(vals({ colours: 'white' })), vals({ colours: 'white' }));
  const channels = (c) => [c & 255, (c >>> 8) & 255, (c >>> 16) & 255];
  const whiteDye = channels(palette.white);
  const shadeOfWhite = (c) => {
    const top = whiteDye.indexOf(Math.max(...whiteDye));
    const k = channels(c)[top] / whiteDye[top];
    return channels(c).every((v, i) => Math.abs(v - k * whiteDye[i]) <= 3);
  };
  assert.ok(white.filter((c) => c !== 0).every(shadeOfWhite), 'WHITE draws everything in shades of the white dye');
  assert.ok(!pixels.filter((c) => c !== 0).every(shadeOfWhite), 'SKY has colours');

  // Time moves the planets along their orbits, with the camera held (DRIFT 0).
  const still = vals({ drift: 0, stars: 0, orbits: 0 });
  const held = fresh(still);
  const before = picture(held, still);
  const camera = { x: held.camera.x, z: held.camera.z };
  for (let n = 0; n < 60; n += 1) engine.step(held, still, envOf());
  assert.deepEqual({ x: held.camera.x, z: held.camera.z }, camera, 'DRIFT 0 holds the camera');
  const after = picture(held, still);
  let changed = 0;
  for (let i = 0; i < before.length; i += 1) if (before[i] !== after[i]) changed += 1;
  assert.ok(changed > 10, `a second on, the planets have moved (${changed} cells changed)`);
  close(held.t, 61 / 60, 1e-9, 'the universe`s time runs at TIME');
  const fast = fresh(vals({ time: 3 }), 60);
  close(fast.t, 3, 1e-9, 'TIME 3: three seconds a second');

  // DRIFT moves the camera; a press is a warp jump, far faster for two seconds.
  const drift = (values, press) => {
    const s = fresh(values);
    if (press) engine.press(s, 10, 10, values, envOf());
    const [x, z] = [s.camera.x, s.camera.z];
    for (let n = 0; n < 60; n += 1) engine.step(s, values, envOf());
    return Math.hypot(s.camera.x - x, s.camera.z - z);
  };
  const slow = drift(vals({ drift: 25 }), false);
  assert.ok(slow > 3 && slow < 12, `DRIFT 25 is a slow drift (${slow.toFixed(2)} a second)`);
  assert.ok(drift(vals({ drift: 100 }), false) > slow * 3, 'DRIFT 100 is faster');
  const jump = drift(vals({ drift: 25 }), true);
  assert.ok(jump > slow * 5, `a press is a warp jump (${jump.toFixed(1)} against ${slow.toFixed(1)})`);
  const jumping = fresh(vals());
  engine.press(jumping, 10, 10, vals(), envOf());
  for (let n = 0; n < 150; n += 1) engine.step(jumping, vals(), envOf());
  assert.equal(jumping.hyper, 0, 'and it is over in two seconds and a half');

  // Long runs with everything up stay finite and draw.
  const loud = vals({ drift: 100, time: 3, systems: 90, stars: 1200, size: 5, orbits: 100, glow: 100, spin: 100 });
  const long = fresh(loud);
  for (let n = 0; n < 3000; n += 1) {
    engine.step(long, loud, envOf());
    if (n % 400 === 0) engine.press(long, 5, 5, loud, envOf());
    if (n % 250 === 0) picture(long, loud);
  }
  for (const v of [long.camera.x, long.camera.y, long.camera.z, long.camera.yaw, long.t]) assert.ok(Number.isFinite(v), 'finite after a long loud run');
  assert.ok(lit(picture(long, loud)) > 300, 'and still drawing');
  // A grid of one cell does not break it.
  const tiny = engine.init(envOf(1, 1), vals());
  engine.step(tiny, vals(), envOf(1, 1));
  picture(tiny, vals());
}

/* ------------------------------------------------------------------ 4b. RUSH */
{
  const R = (changes = {}) => vals({ mode: 'rush', ...changes });
  const values = R({ speed: 100 });
  const state = fresh(vals(), 30);
  const start = { x: state.camera.x, y: state.camera.y, z: state.camera.z };
  engine.step(state, values, envOf());
  assert.equal(state.rushing, true, 'RUSH takes the camera from where the drift left it');
  assert.ok(Math.hypot(state.camera.x - start.x, state.camera.z - start.z) < 2, 'with no jump');
  const early = state.velocity;
  for (let n = 0; n < 240; n += 1) engine.step(state, values, envOf());
  assert.ok(early < ST.TOP_SPEED * 0.3, `the speed builds up (${early.toFixed(1)} at first)`);
  assert.ok(state.velocity > ST.TOP_SPEED * 0.9, `to what RUSH SPEED asks (${state.velocity.toFixed(1)} after four seconds)`);
  // It flies along the way it looks.
  const before = { x: state.camera.x, y: state.camera.y, z: state.camera.z };
  engine.step(state, values, envOf());
  const way = [state.camera.x - before.x, state.camera.y - before.y, state.camera.z - before.z];
  const along = (way[0] * state.camera.fx + way[1] * state.camera.fy + way[2] * state.camera.fz) / Math.hypot(...way);
  assert.ok(along > 0.99, 'forward, the way it looks');
  // Slowing down eases too.
  const slow = R({ speed: 10 });
  engine.step(state, slow, envOf());
  assert.ok(state.velocity > ST.TOP_SPEED * 0.8, 'a lower speed is eased into, not jumped to');
  for (let n = 0; n < 300; n += 1) engine.step(state, slow, envOf());
  close(state.velocity, ST.TOP_SPEED * 0.1, 1, 'and reached');
  // An endless cosmos: a minute at full speed, far past the universe's edge, still full of systems.
  for (let n = 0; n < 3600; n += 1) engine.step(state, values, envOf());
  const travelled = Math.hypot(state.camera.x, state.camera.z);
  const pixels = picture(state, values);
  assert.ok(state.systemsInView >= 3 && lit(pixels) > 300, `a minute on, far out (${travelled.toFixed(0)} from the middle), still systems in view (${state.systemsInView})`);
  // REVERSE flies backwards.
  const back = fresh(R({ reverse: true, speed: 60 }), 200);
  const b0 = { x: back.camera.x, y: back.camera.y, z: back.camera.z };
  engine.step(back, R({ reverse: true, speed: 60 }), envOf());
  const bw = [back.camera.x - b0.x, back.camera.y - b0.y, back.camera.z - b0.z];
  assert.ok((bw[0] * back.camera.fx + bw[1] * back.camera.fy + bw[2] * back.camera.fz) / Math.hypot(...bw) < -0.99, 'REVERSE: backwards');
  // STEER: the pointer on the right turns the flight right.
  const steer = R({ steer: true, spin: 0 });
  const plain = fresh(steer, 10);
  const yaw = plain.camera.yaw;
  const env = envOf();
  env.pointer = { x: W - 5, y: H / 2, down: false };
  for (let n = 0; n < 30; n += 1) engine.step(plain, steer, env);
  assert.ok(plain.camera.yaw - yaw > 0.2, `STEER turns toward the pointer (${(plain.camera.yaw - yaw).toFixed(2)})`);
  // DUST and WARP: specks that streak in a rush.
  const rushing = (changes) => {
    const v = R({ speed: 100, stars: 0, nebulae: 0, orbits: 0, ...changes });
    const st = fresh(v, 200);
    // Streaks run back to where a speck was in the picture before.
    picture(st, v);
    engine.step(st, v, envOf());
    return lit(picture(st, v));
  };
  const none = rushing({ dust: 0 });
  const dusty = rushing({ dust: 100, warp: 0 });
  const streaky = rushing({ dust: 100, warp: 100 });
  assert.ok(dusty > none + 100, `DUST: specks fly past (${none} cells without, ${dusty} with)`);
  assert.ok(streaky > dusty * 1.5, `WARP: they streak (${streaky} with long streaks)`);
  // NEBULAE.
  const cloudy = (n) => {
    const v = vals({ stars: 0, orbits: 0, dust: 0, nebulae: n });
    return lit(picture(fresh(v, 5), v));
  };
  assert.ok(cloudy(100) > cloudy(0) + 200, `NEBULAE: faint clouds (${cloudy(0)} cells without, ${cloudy(100)} with)`);
  // Back to drifting: on the loop again, nothing broken.
  engine.step(state, vals(), envOf());
  assert.equal(state.rushing, false, 'back to DRIFT');
  assert.ok(Math.hypot(state.camera.x, state.camera.z) < 400, 'on its loop again');
  assert.ok(lit(picture(state, vals())) > 300, 'and drawing');
}

/* ------------------------------------------------------------------ 5. knobs, looks, parties */
{
  const seeded = (seed) => () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  assert.ok(K.sameValues(STARFIELD_PLUS_DEF, STARFIELD_PLUS_DEF.looks[0].values, SD), 'the first look, UNIVERSE, is STARFIELDPLUS as it came before R1201-34');
  const POPV = STARFIELD_PLUS_DEF.looks.find((look) => look.id === 'pop').values;
  assert.deepEqual(STARFIELD_PLUS_DEF.defaults, { ...POPV, cell: 3 }, 'as it comes now: POP on a 3 px grid (R1201-34, "(A) Bigger dots")');
  assert.equal(engine.cell(STARFIELD_PLUS_DEF.defaults), 3, 'whose dot is three screen pixels');
  assert.deepEqual(STARFIELD_PLUS_DEF.looks.map((look) => look.label), ['UNIVERSE', 'CROWDED', 'RUSH', 'QUIET', 'POP'], 'its looks');
  assert.equal(engine.cell(SD), 3, 'a dot is three screen pixels as it comes');
  for (const values of [...STARFIELD_PLUS_DEF.looks.map((look) => look.values), ...Array.from({ length: 8 }, (_, n) => K.partyValues(STARFIELD_PLUS_DEF, seeded(n + 1)))]) {
    assert.deepEqual(K.parseValues(STARFIELD_PLUS_DEF, values), values, 'a look or a party reads back as itself');
    const s = fresh(values, 5);
    assert.ok(lit(picture(s, values)) > 0, 'and draws');
  }
  // Old STARFIELD's knobs handed to it read as STARFIELDPLUS's own: what the two share kept, the rest dropped.
  const old = K.parseValues(STARFIELD_PLUS_DEF, { stars: 600, speed: 80, warp: 50, originX: 30, colours: 'rainbow', twinkle: 40, time: 2, touch: 'laser' });
  assert.equal(old.stars, 600, 'an old STARS count is kept as the far stars');
  assert.equal(old.colours, 'rainbow', 'an old COLOURS kept');
  assert.equal(old.drift, STARFIELD_PLUS_DEF.defaults.drift, 'the rest as the universe comes (since R1201-34, POP on GRID 3)');
  assert.equal(old.speed, 80, 'an old SPEED is the rush speed');
  assert.equal(old.mode, 'drift', 'and it drifts until RUSH is chosen');
  assert.equal(old.originX, undefined, 'the rushing stars` other knobs gone');
}

/* ------------------------------------------------------------------ 5b. FIND: fly to a system and go round it (step 3) */
{
  const values = vals();
  const env = envOf();
  const run = (state, steps, e = env) => {
    for (let n = 0; n < steps; n += 1) engine.step(state, values, e);
  };
  const dist = (state, k) => {
    const sy = state.systems[k];
    const v = state.visit;
    return Math.hypot(state.camera.x - (sy.x + v.ox), state.camera.y - (sy.y + v.oy), state.camera.z - (sy.z + v.oz));
  };
  const nameOf = (state) => engine.meters(state).find((m) => m.id === 'visit').label;

  // NEAREST: sets off for a system, arrives within the flight's seconds, and sits at the orbit's distance looking at the sun.
  const state = fresh(values, 30);
  assert.equal(nameOf(state), 'FREE FLIGHT, ATLAS 0', 'out in the open the meter says so, and how many systems the atlas holds');
  engine.action(state, 'nearest', values, env);
  assert.ok(state.visit !== null, 'NEAREST starts a visit');
  const k = state.visit.system;
  run(state, 60 * 5);
  assert.equal(state.visit.arrive, 1, 'the flight arrives within five seconds');
  const sys = state.systems[k];
  const there = dist(state, k);
  assert.ok(there > sys.reach && there < sys.reach * 4 + 12, `at the orbit's distance (${there.toFixed(1)}, reach ${sys.reach.toFixed(1)})`);
  const toSun = { x: sys.x + state.visit.ox - state.camera.x, y: sys.y + state.visit.oy - state.camera.y, z: sys.z + state.visit.oz - state.camera.z };
  const facing = (toSun.x * state.camera.fx + toSun.y * state.camera.fy + toSun.z * state.camera.fz) / len(toSun);
  assert.ok(facing > 0.999, `looking at the sun (${facing.toFixed(4)})`);
  assert.ok(nameOf(state).startsWith(`AT ${sys.name}`), `the meter names it (${nameOf(state)})`);
  const pixels = picture(state, values);
  assert.ok(state.sunR > 0.9, `the sun is drawn as a disc there (${state.sunR})`);
  assert.ok(lit(pixels) > 400, 'a picture there');

  // It goes round by itself; a drag turns it faster; the camera keeps its distance.
  const yaw0 = state.visit.yaw;
  run(state, 60);
  const self = state.visit.yaw - yaw0;
  assert.ok(self > 0.02, `it turns round by itself (${self.toFixed(3)})`);
  run(state, 1, { ...env, pointer: { x: 100, y: 90, down: true } });
  const yaw1 = state.visit.yaw;
  run(state, 1, { ...env, pointer: { x: 180, y: 90, down: true } });
  assert.ok(state.visit.yaw - yaw1 > 0.5, `a drag turns the view (${(state.visit.yaw - yaw1).toFixed(2)})`);
  const pitch1 = state.visit.pitch;
  run(state, 1, { ...env, pointer: { x: 180, y: 40, down: true } });
  assert.ok(state.visit.pitch !== pitch1, 'a drag up or down tips it');
  run(state, 1);
  close(dist(state, k), there, there * 0.02, 'the orbit keeps its distance');

  // The wheel (zoom-in, zoom-out), held between limits.
  // The camera follows the wheel on a spring (R1201-40 push 4, BOUNCE): settled in about 0.6 s.
  engine.action(state, 'zoom-in', values, env);
  run(state, 40);
  assert.ok(dist(state, k) < there * 0.9, 'zoom-in comes nearer');
  for (let n = 0; n < 40; n += 1) engine.action(state, 'zoom-out', values, env);
  assert.ok(state.visit.zoom > ST.ZOOM_SYSTEM && state.visit.zoom === ST.zoomMost(state, state.visit, values), 'zoom out on a sun is held at the PULL-BACK\'s end (NEVER LOST)');
  for (let n = 0; n < 40; n += 1) engine.action(state, 'zoom-in', values, env);
  assert.equal(state.visit.zoom, 0.2, 'and zoom in');
  assert.equal(state.visit.zoom, 0.2, 'still zoomed right in on the sun');

  // FOLLOW: each planet in turn, the camera near it and keeping up as it goes round; then back to the sun.
  engine.action(state, 'follow', values, env);
  assert.equal(state.visit.planet, 0, 'FOLLOW takes the first planet');
  assert.equal(state.visit.zoom, 1, 'a new body starts at its own distance, not the zoom kept from the last');
  run(state, 60 * 3);
  const gap = () => {
    const at = { x: 0, y: 0, z: 0 };
    U.placeOnOrbit(sys.planets[0], state.t, at);
    return Math.hypot(sys.x + state.visit.ox + at.x - state.camera.x, sys.y + state.visit.oy + at.y - state.camera.y, sys.z + state.visit.oz + at.z - state.camera.z);
  };
  const g0 = gap();
  assert.ok(g0 < 15, `near the planet (${g0.toFixed(2)})`);
  run(state, 120);
  close(gap(), g0, g0 * 0.05, 'and keeps up with it');
  assert.ok(nameOf(state).endsWith('PLANET 1'), `the meter names the planet (${nameOf(state)})`);
  const planets = Math.min(Math.round(values.planets), sys.planets.length);
  for (let n = 1; n < planets; n += 1) engine.action(state, 'follow', values, env);
  assert.equal(state.visit.planet, planets - 1, 'FOLLOW goes outward');
  engine.action(state, 'follow', values, env);
  assert.equal(state.visit.planet, -1, 'and back to the sun after the last');

  // A press: on a planet follows it; on empty space (in a visit) does nothing, so a drag can start.
  run(state, 60 * 3);
  picture(state, values);
  const p = [...state.pickX].findIndex((x) => !Number.isNaN(x));
  assert.ok(p >= 0, 'the visited planets are noted where they are drawn');
  // Let go where it was pressed (the step after), a press is a click (R1130-41).
  engine.press(state, state.pickX[p], state.pickY[p], values, env);
  engine.step(state, values, env);
  assert.equal(state.visit.planet, p, 'a click on a planet follows it');
  engine.press(state, 0, 0, values, env);
  engine.step(state, values, env);
  assert.equal(state.visit.planet, p, 'a click on nothing changes nothing');
  assert.equal(state.hyper, 0, 'and is no warp jump in a visit');

  // NEXT: a tour, never the same one twice running; A BIG ONE has a full family.
  const seen = new Set([state.visit.system]);
  for (let n = 0; n < 5; n += 1) {
    engine.action(state, 'next', values, env);
    assert.ok(!seen.has(state.visit.system), `NEXT is a new one each time (${state.visit.system})`);
    seen.add(state.visit.system);
  }
  engine.action(state, 'big', values, env);
  assert.ok(state.systems[state.visit.system].planets.length >= 6, 'A BIG ONE has six planets or more');

  // WIDE: back to the drift's loop, flown back to over two seconds, with no jump on the way.
  run(state, 60 * 4);
  engine.action(state, 'wide', values, env);
  assert.equal(state.visit, null, 'WIDE leaves');
  let jump = 0;
  for (let n = 0; n < 60 * 3; n += 1) {
    const [x, y, z] = [state.camera.x, state.camera.y, state.camera.z];
    run(state, 1);
    jump = Math.max(jump, Math.hypot(state.camera.x - x, state.camera.y - y, state.camera.z - z));
  }
  assert.ok(jump < 12, `the way back has no jump (${jump.toFixed(2)} a step at most)`);
  const loop = fresh(values, 1);
  loop.along = state.along;
  loop.gaze = state.gaze;
  run(loop, 1);
  run(state, 1);
  close(state.camera.x, loop.camera.x, 0.5, 'back on the drift loop (x)');
  close(state.camera.z, loop.camera.z, 0.5, 'back on the drift loop (z)');

  // Out in the open a press on a sun flies to it; on the empty sky it is a warp jump.
  const open = fresh(values, 30);
  picture(open, values);
  const sun = [...open.lastX].findIndex((x) => !Number.isNaN(x));
  assert.ok(sun >= 0, 'a sun is on the screen');
  engine.press(open, open.lastX[sun], open.lastY[sun], values, env);
  // LOOK (the default since R1130-41) waits to tell a click from a drag; let go where it was pressed, it flies to it.
  assert.equal(open.visit, null, 'not before it is let go');
  engine.step(open, values, env);
  assert.ok(open.visit !== null && open.visit.system === sun, 'a click on a sun flies to it');
  const looking = fresh(vals({ press: 'move' }), 30);
  picture(looking, vals({ press: 'move' }));
  engine.press(looking, looking.lastX[sun], looking.lastY[sun], vals({ press: 'move' }), env);
  engine.step(looking, vals({ press: 'move' }), env);
  assert.ok(looking.visit !== null && looking.visit.system === sun, 'with MOVE a press without a drag flies to it too');
  const sky = fresh(values, 30);
  picture(sky, values);
  let spot = null;
  for (let y = 2; y < H && spot === null; y += 7) {
    for (let x = 2; x < W && spot === null; x += 7) {
      if ([...sky.lastX].every((sx, n) => Number.isNaN(sx) || Math.hypot(sx - x, sky.lastY[n] - y) > 8)) spot = [x, y];
    }
  }
  engine.press(sky, spot[0], spot[1], values, env);
  engine.step(sky, values, env);
  assert.ok(sky.visit === null && sky.hyper > 0, 'a click on the empty sky is a warp jump');

  // In RUSH: NEAREST stops the flight at the repeat it chose; WIDE flies on from there, building speed again.
  const rv = vals({ mode: 'rush' });
  const rush = fresh(rv, 120);
  engine.action(rush, 'nearest', rv, env);
  for (let n = 0; n < 60 * 5; n += 1) engine.step(rush, rv, env);
  const rs = rush.systems[rush.visit.system];
  const rd = Math.hypot(rush.camera.x - (rs.x + rush.visit.ox), rush.camera.y - (rs.y + rush.visit.oy), rush.camera.z - (rs.z + rush.visit.oz));
  assert.ok(rd < rs.reach * 4 + 12, `in RUSH it arrives at the repeat it chose (${rd.toFixed(1)})`);
  engine.action(rush, 'wide', rv, env);
  engine.step(rush, rv, env);
  const slow = Math.abs(rush.velocity);
  for (let n = 0; n < 120; n += 1) engine.step(rush, rv, env);
  assert.ok(Math.abs(rush.velocity) > slow + 20, `WIDE in RUSH flies on, building speed (${slow.toFixed(1)} to ${rush.velocity.toFixed(1)})`);

  // Shown where the desk is bare: with a window over the right three quarters, the sun is drawn in the strip on the left,
  // and the whole system fits that strip; the planet it follows too.
  const covered = { ...env, solids: [{ x0: 80, y0: 0, x1: W, y1: H }] };
  const side = fresh(values, 30, covered);
  engine.action(side, 'nearest', values, covered);
  for (let n = 0; n < 60 * 5; n += 1) engine.step(side, values, covered);
  const ss = side.systems[side.visit.system];
  const sunAt = {};
  U.project(side.camera, ss.x + side.visit.ox, ss.y + side.visit.oy, ss.z + side.visit.oz, W, H, sunAt);
  assert.ok(sunAt.sx > 25 && sunAt.sx < 55 && sunAt.sy > 60 && sunAt.sy < 120, `the sun sits in the bare strip (${sunAt.sx.toFixed(1)}, ${sunAt.sy.toFixed(1)})`);
  let inStrip = 0;
  for (const planet of ss.planets.slice(0, Math.round(values.planets))) {
    const at = { x: 0, y: 0, z: 0 };
    U.placeOnOrbit(planet, side.t, at);
    U.project(side.camera, ss.x + side.visit.ox + at.x, ss.y + side.visit.oy + at.y, ss.z + side.visit.oz + at.z, W, H, sunAt);
    if (sunAt.depth > 0 && sunAt.sx >= 0 && sunAt.sx < 80 && sunAt.sy >= 0 && sunAt.sy < H) inStrip += 1;
  }
  assert.equal(inStrip, Math.min(Math.round(values.planets), ss.planets.length), 'and its planets in it too');
  engine.action(side, 'follow', values, covered);
  for (let n = 0; n < 60 * 4; n += 1) engine.step(side, values, covered);
  const pat = { x: 0, y: 0, z: 0 };
  U.placeOnOrbit(ss.planets[0], side.t, pat);
  U.project(side.camera, ss.x + side.visit.ox + pat.x, ss.y + side.visit.oy + pat.y, ss.z + side.visit.oz + pat.z, W, H, sunAt);
  assert.ok(sunAt.sx > 25 && sunAt.sx < 55, `a followed planet sits in the strip too (${sunAt.sx.toFixed(1)})`);

  // The FIND tab and its keys.
  assert.ok(STARFIELD_PLUS_DEF.tabs.some((t) => t.id === 'find'), 'a FIND tab');
  assert.deepEqual(STARFIELD_PLUS_DEF.actions.filter((a) => a.tab === 'find').map((a) => a.id), ['nearest', 'next', 'big', 'unseen', 'follow', 'wide', 'forget'], 'its keys');
}

/* ------------------------------------------------------------------ 5c. POWERS (step 4) */
{
  const P = require(path.join(OUT, 'starfieldplus/powers.js'));
  const values = vals();
  const env = envOf();
  const at = (pointer) => ({ ...env, pointer });
  const run = (state, steps, v = values, e = env) => {
    for (let n = 0; n < steps; n += 1) engine.step(state, v, e);
  };
  const added = (state) => engine.meters(state).find((m) => m.id === 'added').value;
  const sunOf = (state, k) => ({ x: state.systems[k].x + state.sb.off[k * 3], y: state.systems[k].y + state.sb.off[k * 3 + 1], z: state.systems[k].z + state.sb.off[k * 3 + 2] });

  // A universe nobody has touched is on its rails: the sandbox does nothing.
  const clean = fresh(values, 60);
  assert.equal(clean.sb.touched, false, 'untouched until something is done');
  assert.ok(clean.sb.off.every((v) => v === 0), 'every system where it was seeded');

  // MOVE (FLING until R1130-41): a sun held and dragged, then let go, flies on with its planets as the hand was moving.
  const mv = vals({ press: 'move' });
  const fling = fresh(mv, 30);
  picture(fling, mv);
  const k = [...fling.lastX].findIndex((x, n) => !Number.isNaN(x) && x > 40 && x < W - 80 && fling.lastY[n] > 30 && fling.lastY[n] < H - 30);
  assert.ok(k >= 0, 'a sun to take hold of');
  const [x0, y0] = [fling.lastX[k], fling.lastY[k]];
  engine.press(fling, x0, y0, mv, at({ x: x0, y: y0, down: true }));
  for (let n = 1; n <= 10; n += 1) engine.step(fling, mv, at({ x: x0 + n * 4, y: y0, down: true }));
  assert.ok(fling.sb.grab !== null && fling.sb.grab.what === 'system', 'MOVE holds the system');
  picture(fling, mv);
  assert.ok(Math.abs(fling.lastX[k] - (x0 + 40)) < 4, `it follows the hand (${fling.lastX[k].toFixed(1)} against ${x0 + 40})`);
  engine.step(fling, mv, env);
  assert.equal(fling.sb.grab, null, 'let go');
  const v = Math.hypot(fling.sb.vel[k * 3], fling.sb.vel[k * 3 + 1], fling.sb.vel[k * 3 + 2]);
  assert.ok(v > 5, `thrown (${v.toFixed(1)} units a second)`);
  const before = sunOf(fling, k);
  run(fling, 60, mv);
  const after = sunOf(fling, k);
  assert.ok(Math.hypot(after.x - before.x, after.y - before.y, after.z - before.z) > v * 0.5, 'and still flying a second later');

  // SUN: one is made where you press, in your hand; dragged and let go, it is thrown.
  const sv = vals({ press: 'sun' });
  const made = fresh(sv, 30);
  engine.press(made, 100, 90, sv, at({ x: 100, y: 90, down: true }));
  assert.equal(added(made), 1, 'SUN makes one (the strip counts it)');
  for (let n = 1; n <= 6; n += 1) engine.step(made, sv, at({ x: 100, y: 90 - n * 5, down: true }));
  engine.step(made, sv, env);
  const body = made.sb.free[0];
  assert.ok(body.kind === P.SUN && Math.hypot(body.vx, body.vy, body.vz) > 3, 'thrown');
  const drawn = picture(made, sv);
  assert.ok(!Number.isNaN(body.sx) && drawn[Math.floor(body.sy) * W + Math.floor(body.sx)] !== 0, 'and drawn where it is');

  // PLANET let go still beside a sun goes round it: its distance stays within bounds for seconds.
  const pv = vals({ press: 'planet' });
  const visit = fresh(pv, 30);
  engine.action(visit, 'nearest', pv, env);
  run(visit, 60 * 5, pv);
  picture(visit, pv);
  const vk = visit.visit.system;
  const [px, py] = [visit.lastX[vk] + visit.aim.r * 0.35, visit.lastY[vk]];
  engine.press(visit, px, py, pv, at({ x: px, y: py, down: true }));
  engine.step(visit, pv, env);
  const planet = visit.sb.free[0];
  const gap = () => {
    const c = sunOf(visit, vk);
    return Math.hypot(planet.x - c.x, planet.y - c.y, planet.z - c.z);
  };
  const g0 = gap();
  // Set going sideways at the speed of a round orbit there (not falling in, not flying off).
  {
    const c = sunOf(visit, vk);
    const [rx, ry, rz] = [(planet.x - c.x) / g0, (planet.y - c.y) / g0, (planet.z - c.z) / g0];
    const [vx, vy, vz] = [planet.vx - visit.sb.vel[vk * 3], planet.vy - visit.sb.vel[vk * 3 + 1], planet.vz - visit.sb.vel[vk * 3 + 2]];
    const out = vx * rx + vy * ry + vz * rz;
    const across = Math.hypot(vx - out * rx, vy - out * ry, vz - out * rz);
    const round = P.roundSpeed(P.massOf(visit.sb, visit.systems[vk], vk), g0);
    assert.ok(Math.abs(across / round - 1) < 0.25 && Math.abs(out) < round * 0.25, `let go still, it is set going round (${across.toFixed(2)} across, ${out.toFixed(2)} out, a round orbit is ${round.toFixed(2)})`);
  }
  let [least, most] = [g0, g0];
  for (let n = 0; n < 60 * 4; n += 1) {
    engine.step(visit, pv, env);
    [least, most] = [Math.min(least, gap()), Math.max(most, gap())];
  }
  assert.ok(planet.alive && least > g0 * 0.7 && most < g0 * 1.4, `a planet let go still orbits (${least.toFixed(2)} to ${most.toFixed(2)}, from ${g0.toFixed(2)})`);
  const speed = Math.hypot(planet.vx - visit.sb.vel[vk * 3], planet.vy - visit.sb.vel[vk * 3 + 1], planet.vz - visit.sb.vel[vk * 3 + 2]);
  assert.ok(speed > 1, `and keeps going round (${speed.toFixed(2)})`);

  // NOVA: the sun you are at blows apart: its planets thrown out, a dead white sun left, sparks and a flash.
  const nv = vals({ time: 1 });
  const boom = fresh(nv, 30);
  engine.action(boom, 'big', nv, env);
  run(boom, 60 * 5, nv);
  const bk = boom.visit.system;
  const count = Math.min(Math.round(nv.planets), boom.systems[bk].planets.length);
  engine.action(boom, 'nova', nv, env);
  assert.equal(boom.sb.how[bk], P.DWARF, 'NOVA leaves a dead sun');
  assert.equal(boom.sb.free.length, count, `its ${count} planets set loose`);
  assert.ok(boom.sb.flashes.length === 1 && boom.sb.sparks.some((s, n) => n % 8 === 6 && s > 0), 'with a flash and sparks');
  const spread = () => {
    const c = sunOf(boom, bk);
    return boom.sb.free.reduce((sum, b) => sum + Math.hypot(b.x - c.x, b.y - c.y, b.z - c.z), 0) / Math.max(1, boom.sb.free.length);
  };
  const s0 = spread();
  run(boom, 60 * 2, nv);
  assert.ok(spread() > s0 * 1.5, `thrown outward (${s0.toFixed(1)} to ${spread().toFixed(1)} on average)`);
  assert.equal(boom.visit.planet, -1, 'nothing left to follow there');
  assert.ok(lit(picture(boom, nv)) > 300, 'and still drawing');

  // BLACK HOLE: beside the system you are at, it pulls the whole system in and swallows it; the visit leaves.
  const hv = vals({ pull: 100, time: 3 });
  const hole = fresh(hv, 30);
  engine.action(hole, 'nearest', hv, env);
  run(hole, 60 * 5, hv);
  const hk = hole.visit.system;
  engine.action(hole, 'hole', hv, env);
  assert.equal(hole.sb.free[0].kind, P.HOLE, 'BLACK HOLE makes one');
  const holeDrawn = picture(hole, hv);
  assert.ok(holeDrawn.includes(E.pixel(0, 0, 0)), 'drawn as true black');
  let steps = 0;
  while (hole.sb.how[hk] !== P.GONE && steps < 60 * 20) {
    engine.step(hole, hv, env);
    steps += 1;
  }
  assert.equal(hole.sb.how[hk], P.GONE, `it swallows the system (${(steps / 60).toFixed(1)} s)`);
  engine.step(hole, hv, env);
  assert.equal(hole.visit, null, 'and the visit leaves');
  assert.ok(hole.sb.free[0].m > 25, 'the hole grew');

  // Collisions: slow, two suns merge (mass kept, momentum kept); fast, the smaller shatters.
  const sb = P.newSandbox();
  P.addFree(sb, P.SUN, { x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, 2, 0.8, 0, 0.5);
  P.addFree(sb, P.SUN, { x: 1, y: 0, z: 0 }, { x: -1, y: 0, z: 0 }, 1, 0.8, 0, 0.5);
  P.stepSandbox(sb, [], 0, 7, 0, 1 / 60, 50, Math.random);
  assert.equal(sb.free.length, 1, 'slow suns merge');
  close(sb.free[0].m, 3, 1e-9, 'their mass added');
  close(sb.free[0].vx, 1 / 3, 0.05, 'momentum kept');
  const fast = P.newSandbox();
  P.addFree(fast, P.SUN, { x: 0, y: 0, z: 0 }, { x: 15, y: 0, z: 0 }, 2, 0.8, 0, 0.5);
  P.addFree(fast, P.SUN, { x: 1.2, y: 0, z: 0 }, { x: -15, y: 0, z: 0 }, 1, 0.8, 0, 0.5);
  P.stepSandbox(fast, [], 0, 7, 0, 1 / 60, 50, Math.random);
  assert.ok(fast.free.length === 1 && fast.free[0].m === 2, 'fast, the smaller shatters');
  assert.ok(fast.sparks.some((s, n) => n % 8 === 6 && s > 0), 'into sparks');

  // BACKWARDS: time runs back; something thrown comes back where it was.
  const back = P.newSandbox();
  P.addFree(back, P.PLANET, { x: 0, y: 0, z: 0 }, { x: 5, y: 2, z: 0 }, 0.05, 0.3, 0, 0);
  for (let n = 0; n < 60; n += 1) P.stepSandbox(back, [], 0, 7, 0, 1 / 60, 50, Math.random);
  assert.ok(back.free[0].x > 4, 'flown on');
  for (let n = 0; n < 60; n += 1) P.stepSandbox(back, [], 0, 7, 0, -1 / 60, 50, Math.random);
  assert.ok(Math.hypot(back.free[0].x, back.free[0].y) < 1e-3, 'and back where it started');
  const bw = fresh(vals({ backwards: true }), 1);
  const t0 = bw.t;
  run(bw, 60, vals({ backwards: true }));
  assert.ok(bw.t < t0, 'BACKWARDS runs the universe back');
  const flight = Math.hypot(bw.camera.x - bw.lastCamera.x, bw.camera.z - bw.lastCamera.z);
  assert.ok(flight > 0, 'while your own drift goes on');

  // WELL: held, it pulls the systems near the hand toward it; let go, it is gone.
  const wv = vals({ press: 'well', pull: 100 });
  const well = fresh(wv, 30);
  engine.press(well, W / 2, H / 2, wv, at({ x: W / 2, y: H / 2, down: true }));
  run(well, 60 * 3, wv, at({ x: W / 2, y: H / 2, down: true }));
  assert.ok(well.sb.well !== null, 'WELL holds while pressed');
  assert.ok(well.sb.moving.length > 3, `systems pulled toward it (${well.sb.moving.length})`);
  engine.step(well, wv, env);
  assert.equal(well.sb.well, null, 'and lets go');

  // SHOWER and CLEAR.
  const shower = fresh(values, 30);
  engine.action(shower, 'shower', values, env);
  assert.equal(added(shower), 12, 'SHOWER throws a dozen planets');
  run(shower, 60, values);
  assert.ok(lit(picture(shower, values)) > 300, 'drawn');
  engine.action(shower, 'clear', values, env);
  assert.ok(added(shower) === 0 && shower.sb.off.every((v) => v === 0) && shower.sb.how.every((h) => h === P.WHOLE), 'CLEAR puts the universe back');

  // Long and loud: holes, novas and showers for a minute stay finite and drawing.
  const loud = fresh(vals({ pull: 100, time: 3 }), 30);
  for (let n = 0; n < 6; n += 1) {
    engine.action(loud, 'shower', vals({ pull: 100, time: 3 }), env);
    engine.action(loud, 'hole', vals({ pull: 100, time: 3 }), env);
    engine.action(loud, 'nova', vals({ pull: 100, time: 3 }), env);
    run(loud, 600, vals({ pull: 100, time: 3 }));
  }
  assert.ok(loud.sb.free.every((b) => Number.isFinite(b.x + b.y + b.z + b.vx)) && [...loud.sb.off].every(Number.isFinite), 'finite after a loud minute');
  assert.ok(lit(picture(loud, vals({ pull: 100, time: 3 }))) > 200, 'and still drawing');

  // The POWERS tab and its keys.
  assert.ok(STARFIELD_PLUS_DEF.tabs.some((t) => t.id === 'powers'), 'a POWERS tab');
  assert.deepEqual(STARFIELD_PLUS_DEF.knobs.find((kn) => kn.key === 'press').options.map((o) => o.value), ['look', 'move', 'sun', 'planet', 'hole', 'well', 'nova'], 'its powers (R1130-41: LOOK first and the default, FLING renamed MOVE)');
  assert.equal(SD.press, 'look', 'LOOK to start with (R1130-41)');
  assert.deepEqual(STARFIELD_PLUS_DEF.actions.filter((a) => a.tab === 'powers').map((a) => a.id), ['nova', 'hole', 'shower', 'clear'], 'its keys');
}

/* ------------------------------------------------------------------ 5d. PAN, ZOOM AND FOLLOW BY DEFAULT (R1130-41, 2026-11-30) */
// Luke: "by default you can accidentallly click and move a planet when trying to pan around, make panning around and zooming
// on planets and following them the default mode". A drag pans, even one that starts on a sun; a click follows what is under
// it; the wheel goes to what the pointer is over; a body moves only on purpose (SHIFT held, or PRESS: MOVE).
{
  const values = vals();
  const env = envOf();
  const at = (pointer) => ({ ...env, pointer });
  const run = (state, steps, v = values, e = env) => {
    for (let n = 0; n < steps; n += 1) engine.step(state, v, e);
  };
  const pressKnob = STARFIELD_PLUS_DEF.knobs.find((knob) => knob.key === 'press');
  assert.equal(SD.press, 'look', 'PRESS is LOOK to start with');
  assert.ok(pressKnob.options.some((o) => o.value === 'move') && !pressKnob.options.some((o) => o.value === 'fling'), 'FLING is MOVE now');
  assert.equal(K.parseValues(STARFIELD_PLUS_DEF, { ...SD, press: 'fling' }).press, 'look', 'a PRESS saved as FLING reads as LOOK');
  assert.match(pressKnob.tip, /HOLD SHIFT AND DRAG/, 'the help line names the gesture');
  const middle = (s) => [...s.lastX].findIndex((x, n) => !Number.isNaN(x) && x > 70 && x < W - 70 && s.lastY[n] > 45 && s.lastY[n] < H - 45);

  // A drag that starts on a sun: nothing is taken hold of, every system stays where it was, and the view goes with the hand.
  const drag = fresh(values, 30);
  picture(drag, values);
  const k = middle(drag);
  assert.ok(k >= 0, 'a sun to start a drag on');
  const [x0, y0] = [drag.lastX[k], drag.lastY[k]];
  engine.press(drag, x0, y0, values, at({ x: x0, y: y0, down: true }));
  for (let n = 1; n <= 10; n += 1) engine.step(drag, values, at({ x: x0 + n * 3, y: y0, down: true }));
  assert.equal(drag.sb.grab, null, 'a drag on a sun takes nothing');
  assert.ok(drag.sb.off.every((v) => v === 0) && !drag.sb.touched, 'every system is where it was');
  const still = fresh(values, 40);
  picture(still, values);
  picture(drag, values);
  const went = drag.lastX[k] - still.lastX[k];
  assert.ok(went > 20 && went < 55, `the view went with the hand (the sun drawn ${went.toFixed(1)} dots on, the hand 30)`);
  engine.step(drag, values, env);
  assert.ok(drag.visit === null && drag.hyper === 0, 'let go after a drag: no flight, no warp jump');

  // SHIFT held: the same drag moves the sun, its planets and all (the gesture on purpose).
  const shifted = fresh(values, 30);
  picture(shifted, values);
  engine.press(shifted, x0, y0, values, at({ x: x0, y: y0, down: true }), true);
  for (let n = 1; n <= 10; n += 1) engine.step(shifted, values, at({ x: x0 + n * 4, y: y0, down: true }));
  assert.ok(shifted.sb.grab !== null && shifted.sb.grab.what === 'system' && shifted.sb.grab.index === k, 'SHIFT and a drag takes hold of the sun');
  picture(shifted, values);
  assert.ok(Math.abs(shifted.lastX[k] - (x0 + 40)) < 4, `and it follows the hand (${shifted.lastX[k].toFixed(1)} against ${x0 + 40})`);
  engine.step(shifted, values, env);
  assert.ok(Math.hypot(shifted.sb.off[k * 3], shifted.sb.off[k * 3 + 1], shifted.sb.off[k * 3 + 2]) > 1, 'let go, it has been moved');

  // In RUSH a drag turns the heading the other way from the hand (the sky follows it), and still moves nothing.
  const rv = vals({ mode: 'rush' });
  const rushed = fresh(rv, 60);
  const rushStill = fresh(rv, 60);
  engine.press(rushed, W / 2, H / 2, rv, at({ x: W / 2, y: H / 2, down: true }));
  for (let n = 1; n <= 10; n += 1) engine.step(rushed, rv, at({ x: W / 2 + n * 3, y: H / 2 + n, down: true }));
  run(rushStill, 10, rv);
  assert.ok(rushed.camera.yaw < rushStill.camera.yaw - 0.1, `RUSH: a drag to the right turns the view left (${(rushed.camera.yaw - rushStill.camera.yaw).toFixed(3)})`);
  assert.ok(rushed.sb.grab === null && !rushed.sb.touched, 'and moves nothing');

  // A click on a planet out in the open flies to it and follows it: seconds on, it is still in the middle of the view.
  let found = null;
  for (let steps = 30; steps <= 600 && found === null; steps += 30) {
    const s = fresh(values, steps);
    picture(s, values);
    const most = Math.round(values.planets);
    for (let sk = 0; sk < s.systems.length && found === null; sk += 1) {
      if (Number.isNaN(s.lastX[sk])) continue;
      const system = s.systems[sk];
      for (let p = 0; p < Math.min(most, system.planets.length) && found === null; p += 1) {
        const o = { x: 0, y: 0, z: 0 };
        U.placeOnOrbit(system.planets[p], s.t, o);
        const seen = {};
        U.project(s.camera, system.x + o.x, system.y + o.y, system.z + o.z, W, H, seen);
        if (seen.depth < 1 || seen.sx < 10 || seen.sx > W - 10 || seen.sy < 10 || seen.sy > H - 10) continue;
        // Well clear of every sun, so the click can only mean the planet.
        if ([...s.lastX].some((sx, n) => !Number.isNaN(sx) && Math.hypot(sx - seen.sx, s.lastY[n] - seen.sy) < 7)) continue;
        found = { s, sk, p, x: seen.sx, y: seen.sy };
      }
    }
  }
  assert.ok(found !== null, 'a planet on the screen to click');
  const { s: follow, sk, p } = found;
  engine.press(follow, found.x, found.y, values, at({ x: found.x, y: found.y, down: true }));
  engine.step(follow, values, env);
  assert.ok(follow.visit !== null && follow.visit.system === sk && follow.visit.planet === p, `a click on a planet follows it (system ${sk}, planet ${p})`);
  const planetAt = () => {
    const system = follow.systems[sk];
    const o = { x: 0, y: 0, z: 0 };
    U.placeOnOrbit(system.planets[p], follow.t, o);
    const seen = {};
    U.project(follow.camera, system.x + follow.visit.ox + o.x, system.y + follow.visit.oy + o.y, system.z + follow.visit.oz + o.z, W, H, seen);
    return Math.hypot(seen.sx - follow.aim.x, seen.sy - follow.aim.y);
  };
  run(follow, 60 * 5);
  const off1 = planetAt();
  run(follow, 60 * 4);
  const off2 = planetAt();
  assert.ok(off1 < 2 && off2 < 2, `time passing keeps it in the middle of the view (${off1.toFixed(2)}, then ${off2.toFixed(2)} dots off)`);
  assert.equal(follow.visit.planet, p, 'and still following it');

  // The wheel: a flick (forty rolls at once) goes to the far zoom and stops there, still on the planet.
  for (let n = 0; n < 40; n += 1) engine.action(follow, 'wheel-out', values, at({ x: W / 2, y: H / 2, down: false }));
  assert.ok(follow.visit !== null && follow.visit.planet === p, 'a flick of the wheel stops at the far zoom: still following the planet');
  // NEVER LOST (R1201-14 step 1; Luke, 2026-12-01: "currently when zooming out too far in starfield you loose track of and
  // despawn the star you were looking at"). Rolled out with a pause between rolls, it goes farther, then out to the sun, then
  // on into the PULL-BACK, and stays with that sun to the end, PULL_FAR off: it never goes back to the open sky by itself.
  let sawSun = false;
  for (let n = 0; n < 90 && follow.visit !== null; n += 1) {
    run(follow, 30);
    engine.action(follow, 'wheel-out', values, at({ x: W / 2, y: H / 2, down: false }));
    if (follow.visit !== null && follow.visit.planet === -1) sawSun = true;
  }
  assert.ok(sawSun && follow.visit !== null && follow.visit.system === sk && follow.visit.planet === -1, 'rolled out: farther, then the sun, and never back to the open sky by itself');
  assert.ok(follow.visit.zoom > ST.ZOOM_SYSTEM && Math.abs(follow.visit.zoom - ST.zoomMost(follow, follow.visit, values)) < 1e-9, `at the PULL-BACK's end (zoom ${follow.visit.zoom.toFixed(1)})`);
  {
    run(follow, 60 * 2);
    const sys = follow.systems[sk];
    const sun = [sys.x + follow.sb.off[sk * 3] + follow.visit.ox, sys.y + follow.sb.off[sk * 3 + 1] + follow.visit.oy, sys.z + follow.sb.off[sk * 3 + 2] + follow.visit.oz];
    const away = Math.hypot(sun[0] - follow.camera.x, sun[1] - follow.camera.y, sun[2] - follow.camera.z);
    close(away, ST.PULL_FAR, ST.PULL_FAR * 0.03, 'the PULL-BACK ends PULL_FAR from the sun followed');
    const far = picture(follow, values);
    const seen = {};
    U.project(follow.camera, sun[0], sun[1], sun[2], W, H, seen);
    const [cx, cy] = [Math.round(seen.sx - 0.5), Math.round(seen.sy - 0.5)];
    assert.ok(far[cy * W + cx] !== 0, `the sun followed is still drawn, ${away.toFixed(0)} off (a distant star at ${cx}, ${cy})`);
    // The bracket: four corners of three dots, BRACKET cells out, each at least as light as its ink.
    const ink = SG.lightOf(E.mix(E.pixel(0, 0, 0), palette.white, 0.55));
    const b = ST.BRACKET;
    let inked = 0;
    for (const sx of [-1, 1])
      for (const sy of [-1, 1])
        for (const [ox, oy] of [[b, b], [b - 2, b], [b, b - 2]]) if (SG.lightOf(far[(cy + sy * oy) * W + cx + sx * ox]) >= ink) inked += 1;
    assert.ok(inked >= 11, `and marked by the dotted bracket (${inked} of its 12 dots)`);
    // Rolled in, it comes back down the same ladder, still on that sun; ESC (WIDE) or a click on the empty sky leaves.
    for (let n = 0; n < 30; n += 1) engine.action(follow, 'wheel-in', values, at({ x: W / 2 + 30, y: H / 2 + 20, down: false }));
    assert.ok(follow.visit !== null && follow.visit.system === sk && follow.visit.zoom < ST.ZOOM_SYSTEM, 'rolled in from the far end it comes back down to the sun');
    for (let n = 0; n < 60; n += 1) engine.action(follow, 'zoom-out', values, env);
    engine.action(follow, 'wide', values, env);
    assert.equal(follow.visit, null, 'ESC (WIDE) leaves the PULL-BACK for the open sky');
  }
  {
    // A click on nothing leaves only from the PULL-BACK; nearer in, it does nothing, as before.
    const c = fresh(values, 30);
    picture(c, values);
    engine.action(c, 'nearest', values, env);
    run(c, 60 * 4);
    picture(c, values);
    // Empty: no sun within 12 dots and no far star within twice its reach (A STAR TO CLICK makes those clickable).
    const emptySpot = (s) => {
      const far = ST.farStarsDrawn();
      for (let y = 2; y < H; y += 3)
        for (let x = 2; x < W; x += 3)
          if ([...s.lastX].every((sx, n) => Number.isNaN(sx) || Math.hypot(sx - x, s.lastY[n] - y) > 12) && far.every(([, fx, fy]) => Math.hypot(fx - x, fy - y) > ST.FAR_PICK * 2)) return [x, y];
      throw new Error('no empty sky to click');
    };
    const click = (s, [x, y]) => {
      engine.press(s, x, y, values, at({ x, y, down: true }));
      engine.step(s, values, env);
      engine.step(s, values, at({ x, y, down: false }));
    };
    click(c, emptySpot(c));
    assert.ok(c.visit !== null, 'a click on the empty sky near a sun does nothing');
    for (let n = 0; n < 60; n += 1) engine.action(c, 'zoom-out', values, env);
    run(c, 30);
    picture(c, values);
    click(c, emptySpot(c));
    assert.equal(c.visit, null, 'a click on the empty sky in the PULL-BACK goes back to the open sky');

    // A STAR TO CLICK (R1201-14 step 2): out in the PULL-BACK the other systems are far coloured stars, and a click on one
    // (the nearest far star to the click, within FAR_PICK cells) flies there and follows it; the star followed, clicked, is flown back down to; rolled in
    // over another, it flies there too, but only from the PULL-BACK (nearer in, the wheel only comes nearer). Out in the open,
    // rolled in over a far star, it flies there.
    const s = fresh(values, 30);
    picture(s, values);
    engine.action(s, 'nearest', values, env);
    run(s, 60 * 4);
    const pullBack = () => {
      for (let n = 0; n < 60; n += 1) engine.action(s, 'zoom-out', values, env);
      run(s, 60 * 2);
      picture(s, values);
    };
    pullBack();
    const lone = (k0) => {
      const stars = ST.farStarsDrawn();
      const found = stars.find(([k, x, y]) => k !== k0 && x > 8 && x < W - 8 && y > 8 && y < H - 8 && stars.every(([o, ox, oy]) => o === k || Math.hypot(ox - x, oy - y) > 1.5) && [...s.lastX].every((sx, n) => Number.isNaN(sx) || Math.hypot(sx - x, s.lastY[n] - y) > 8));
      assert.ok(found, `a far star on its own to point at (${stars.length} far stars drawn)`);
      return found;
    };
    const k0 = s.visit.system;
    assert.ok(ST.farStarsDrawn().length >= 20, `out in the PULL-BACK the other systems are far stars to click (${ST.farStarsDrawn().length})`);
    const [k1, x1, y1] = lone(k0);
    // R5 (CYCLICAL, SPEC-starfield-3): `bodyUnder` is exported read-only, the hover's answer: what a click there would go
    // to, and asking changes nothing (the visit, the camera and the picture's record stay as they were).
    const kept = JSON.stringify([s.visit, s.gaze, s.tilt, ST.farStarsDrawn()]);
    assert.deepEqual(ST.bodyUnder(s, x1 + 0.4, y1 + 0.3), [k1, -1], 'bodyUnder names the far star under the pointer as its sun');
    assert.equal(ST.bodyUnder(s, ...emptySpot(s)), null, 'and nothing over the empty sky');
    assert.equal(JSON.stringify([s.visit, s.gaze, s.tilt, ST.farStarsDrawn()]), kept, 'and asking changes nothing');
    click(s, [x1 + 0.4, y1 + 0.3]);
    assert.ok(s.visit !== null && s.visit.system === k1 && s.visit.planet === -1 && s.visit.zoom === 1, `a click on a far star flies to that system and follows its sun (${k0} -> ${k1})`);
    run(s, 60 * 5);
    pullBack();
    const mine = ST.farStarsDrawn().find(([k]) => k === k1);
    assert.ok(mine, 'the star followed is one of the far stars out in the PULL-BACK');
    click(s, [mine[1], mine[2]]);
    assert.ok(s.visit !== null && s.visit.system === k1 && s.visit.zoom === 1 && s.visit.arrive < 1, 'a click on the star followed, out in the PULL-BACK, flies back down to it');
    run(s, 60 * 5);
    pullBack();
    const [k2, x2, y2] = lone(k1);
    // Nearer in (at the far zoom or closer), rolled in over the same far star: it only comes nearer.
    const outThere = s.visit.zoom;
    s.visit.zoom = ST.ZOOM_SYSTEM;
    engine.action(s, 'wheel-in', values, at({ x: x2, y: y2, down: false }));
    assert.ok(s.visit.system === k1 && s.visit.zoom < ST.ZOOM_SYSTEM, 'nearer in, rolled in over a far star, the wheel only comes nearer');
    s.visit.zoom = outThere;
    engine.action(s, 'wheel-in', values, at({ x: x2, y: y2, down: false }));
    assert.ok(s.visit.system === k2, `rolled in over a far star from the PULL-BACK, it flies there (${k1} -> ${k2})`);
    run(s, 60 * 5);
    pullBack();
    engine.action(s, 'wide', values, env);
    picture(s, values);
    const [k3, x3, y3] = lone(-1);
    engine.action(s, 'wheel-in', values, at({ x: x3, y: y3, down: false }));
    assert.ok(s.visit !== null && s.visit.system === k3, 'out in the open, rolled in over a far star, it flies there');
  }

  // Out in the open, rolled in over a sun it flies there; over the empty sky it does nothing.
  const wheel = fresh(values, 30);
  picture(wheel, values);
  const wk = middle(wheel);
  engine.action(wheel, 'wheel-in', values, at({ x: wheel.lastX[wk], y: wheel.lastY[wk], down: false }));
  assert.ok(wheel.visit !== null && wheel.visit.system === wk, 'rolled in over a sun, it flies to it');
  const empty = fresh(values, 30);
  picture(empty, values);
  let gap = null;
  for (let y = 4; y < H && gap === null; y += 5) {
    for (let x = 4; x < W && gap === null; x += 5) {
      if ([...empty.lastX].every((sx, n) => Number.isNaN(sx) || Math.hypot(sx - x, empty.lastY[n] - y) > 12)) gap = [x, y];
    }
  }
  engine.action(empty, 'wheel-in', values, at({ x: gap[0], y: gap[1], down: false }));
  assert.ok(empty.visit === null && empty.hyper === 0, 'rolled in over the empty sky, nothing');

  // In a visit, rolled in over one of its planets it follows that one.
  run(wheel, 60 * 5);
  picture(wheel, values);
  const wp = [...wheel.pickX].findIndex((x, n) => !Number.isNaN(x) && Math.hypot(x - wheel.lastX[wk], wheel.pickY[n] - wheel.lastY[wk]) > 6);
  assert.ok(wp >= 0, 'a planet of the visit to point at');
  engine.action(wheel, 'wheel-in', values, at({ x: wheel.pickX[wp], y: wheel.pickY[wp], down: false }));
  assert.equal(wheel.visit.planet, wp, 'rolled in over a planet of the visit, it follows it');
}

/* ------------------------------------------------------------------ 7. THE GALAXY (STARFIELDPLUS-2 step 1, 2026-11-30) */
{
  const G = require(path.join(OUT, 'starfieldplus/galaxy.js'));
  const crypto = require('node:crypto');
  // GALAXY 0 is the sky of step 5 (a634c9c) dot for dot: these fingerprints were taken from that code, before the galaxy.
  const STEP5 = ['44de4ac41301e4fb', '7edc508483af2513', '3e7c274c5cecd0ee', '62ef8f44413dea01'];
  const cases = [{}, { colours: 'rainbow', stars: 1200, twinkle: 60 }, { mode: 'rush', speed: 80, nebulae: 60, dust: 80 }, { colours: 'white', size: 5, glow: 100 }];
  const fixed = { w: W, h: H, pointer: null, solids: [], random: () => 0.5 };
  const printOf = (changes) => {
    const v = K.parseValues(STARFIELD_PLUS_DEF, { ...SD, holes: 0, flybys: 0, dustlight: 0, ...changes });
    const st = ST.newStars(W, H);
    const px = new Uint32Array(W * H);
    for (let n = 0; n < 40; n += 1) ST.stepStars(st, v, fixed);
    ST.renderStars(st, v, px, palette);
    return crypto.createHash('sha1').update(Buffer.from(px.buffer)).digest('hex').slice(0, 16);
  };
  // (With the close-up of step 3 switched off: it only changes what is drawn once a body is big.)
  const CL = require(path.join(OUT, 'starfieldplus/closeup.js')).CLOSE;
  const kept = { ...CL };
  CL.sun = Infinity;
  CL.planet = Infinity;
  assert.deepEqual(stagesOff(() => cases.map((c) => printOf({ ...c, galaxy: 0 }))), STEP5, 'GALAXY 0: the same sky as before, dot for dot');
  Object.assign(CL, kept);
  assert.notEqual(stagesOff(() => printOf({ galaxy: 60 })), STEP5[0], 'GALAXY 60 changes it');

  // The knob: in SKY, 0 to 100, 60 to start with, and every look has it at 60 (POP too: Luke's own knobs, plus the galaxy).
  const knob = STARFIELD_PLUS_DEF.knobs.find((kn) => kn.key === 'galaxy');
  assert.ok(knob && knob.tab === 'sky' && knob.min === 0 && knob.max === 100, 'a GALAXY knob in SKY, 0 to 100');
  assert.equal(SD.galaxy, 60, 'GALAXY 60 to start with');
  for (const lk of STARFIELD_PLUS_DEF.looks) assert.equal(lk.values.galaxy, 60, `look ${lk.id} has GALAXY 60`);

  // A camera looking straight at a direction.
  const looking = (d) => {
    const cam = U.newCamera();
    cam.focal = 300;
    cam.yaw = Math.atan2(d.x, d.z);
    cam.pitch = Math.asin(Math.max(-1, Math.min(1, d.y)));
    U.aimCamera(cam);
    return cam;
  };
  const { N, A } = G.BAND_FRAME;
  const [gw, gh] = [640, 360];
  const sky = { sky: true, set: () => E.pixel(255, 255, 255) };
  const galaxyLit = (cam, amount) => {
    const px = new Uint32Array(gw * gh);
    G.drawGalaxy(cam, gw, gh, px, amount, palette, sky);
    return lit(px);
  };
  // The band: looking along it (at its heart, and a quarter turn round) is crowded; looking square away from it is not.
  const B = { x: N.y * A.z - N.z * A.y, y: N.z * A.x - N.x * A.z, z: N.x * A.y - N.y * A.x };
  const heart = galaxyLit(looking(A), 1);
  const along = galaxyLit(looking(B), 1);
  const pole = galaxyLit(looking(N), 1);
  const otherPole = galaxyLit(looking({ x: -N.x, y: -N.y, z: -N.z }), 1);
  assert.ok(along > 3 * Math.max(1, pole, otherPole) && heart > along, `GALAXY 100: the band crowds the sky along it (heart ${heart}, along ${along}) and not square away from it (${pole}, ${otherPole})`);
  assert.equal(galaxyLit(looking(A), 0), 0, 'GALAXY 0 draws nothing of it');
  // Its stars lie in the band, and fewer in the dust lane down its middle than just beside it.
  const band = G.bandStars();
  let inBand = 0, inLane = 0, besideLane = 0;
  for (let n = 0; n < G.MOST_BAND; n += 1) {
    const height = band.dirs[n * 3] * N.x + band.dirs[n * 3 + 1] * N.y + band.dirs[n * 3 + 2] * N.z;
    if (Math.abs(height) < 0.3) inBand += 1;
    if (Math.abs(height - 0.012) < 0.006) inLane += 1;
    if (Math.abs(height - 0.012 - 0.03) < 0.006) besideLane += 1;
  }
  assert.ok(inBand > 0.95 * G.MOST_BAND, `the band's stars lie in it (${inBand} of ${G.MOST_BAND})`);
  assert.ok(inLane < besideLane * 0.75, `a dark lane down its middle (${inLane} stars in it, ${besideLane} beside it)`);
  // The far sky at GALAXY 0 is as even as it was: as many far stars toward the band as away from it.
  const farLit = (d) => {
    const st = ST.newStars(gw, gh);
    st.camera = looking(d);
    const px = new Uint32Array(gw * gh);
    ST.renderStars(st, vals({ galaxy: 0, systems: 20, nebulae: 0, dust: 0, holes: 0 }), px, palette);
    return lit(px);
  };
  const [evenAlong, evenPole] = [farLit(B), farLit(N)];
  assert.ok(evenAlong < evenPole * 1.6 && evenPole < evenAlong * 1.6, `GALAXY 0: the far stars are even all round (${evenAlong} along, ${evenPole} away)`);

  // The far galaxies: nine, off the band, each drawn as an oval with a bright core where it is.
  const fars = G.farGalaxies();
  assert.equal(fars.length, 9, 'nine far galaxies');
  for (const far of fars) {
    assert.ok(Math.abs(far.x * N.x + far.y * N.y + far.z * N.z) >= 0.3, 'each off the band');
    const cam = looking(far);
    const px = new Uint32Array(gw * gh);
    G.drawGalaxy(cam, gw, gh, px, 0.6, palette, sky);
    // (Looked at straight, its middle lands on the corner of four cells, a hair either way.)
    const core = E.mix(E.pixel(0, 0, 0), palette.white, 0.75);
    const middle = [0, 1, gw, gw + 1].map((d) => px[(gh / 2 - 1) * gw + gw / 2 - 1 + d]);
    assert.ok(middle.includes(core), 'its bright core in the middle when looked at');
    let oval = 0;
    for (let y = gh / 2 - 12; y < gh / 2 + 12; y += 1) for (let x = gw / 2 - 12; x < gw / 2 + 12; x += 1) if (px[y * gw + x] !== 0) oval += 1;
    assert.ok(oval >= 6, `and a haze round it (${oval} dots)`);
  }

  // The far stars in their colours with the galaxy on (COLOURS SKY): several heats in one view, a few glinting.
  const tints = (amount) => {
    const st = ST.newStars(gw, gh);
    st.camera = looking(N);
    const px = new Uint32Array(gw * gh);
    ST.renderStars(st, vals({ galaxy: amount, stars: 1200, systems: 20, nebulae: 0, dust: 0, colours: 'sky' }), px, palette);
    // Which heat each lit dot is nearest to (by its own colour, scaled up to full brightness).
    const heats = ['light-blue', 'white', 'vellum', 'daffodil', 'tangerine', 'salmon'];
    const seen = new Set();
    let glints = 0;
    for (let i = 0; i < px.length; i += 1) {
      const p = px[i];
      if (p === 0) continue;
      const rgb = [p & 255, (p >>> 8) & 255, (p >>> 16) & 255];
      const top = Math.max(...rgb, 1);
      let best = '', bestD = Infinity;
      for (const name of heats) {
        const q = palette[name];
        const qr = [q & 255, (q >>> 8) & 255, (q >>> 16) & 255];
        const qt = Math.max(...qr, 1);
        const dd = rgb.reduce((sum, c, j) => sum + (c / top - qr[j] / qt) ** 2, 0);
        if (dd < bestD) [best, bestD] = [name, dd];
      }
      seen.add(best);
      const x = i % gw;
      // A glint is a small plus: its four arms lit, its corners not (a far galaxy's haze fills its corners too).
      const arms = px[i - 1] !== 0 && px[i + 1] !== 0 && px[i - gw] !== 0 && px[i + gw] !== 0;
      const corners = px[i - gw - 1] !== 0 || px[i - gw + 1] !== 0 || px[i + gw - 1] !== 0 || px[i + gw + 1] !== 0;
      if (x > 0 && x < gw - 1 && arms && !corners) glints += 1;
    }
    return { heats: seen.size, glints };
  };
  const coloured = tints(60);
  assert.ok(coloured.heats >= 5, `GALAXY on: far stars in ${coloured.heats} heats`);
  assert.ok(coloured.glints >= 3, `and a few glint (${coloured.glints})`);
}

/* ------------------------------------------------------------------ 8. MOMENTS (STARFIELDPLUS-2 step 2, 2026-11-30) */
{
  const M = require(path.join(OUT, 'starfieldplus/moments.js'));
  const crypto = require('node:crypto');
  // A window over the middle two thirds of the screen: the bare desk is the strips round it.
  const box = { x0: 100, y0: 20, x1: 220, y1: 160 };
  const fixed = { w: W, h: H, pointer: null, solids: [box], random: () => 0.5 };
  // MOMENTS 0 is the sky of step 1 (aa88221) dot for dot after fifteen seconds: fingerprints taken from that code.
  const STEP1 = ['2129c79ba7e511fe', '9a882b446de6606a', '29ad41f1a6be3910'];
  const cases = [{}, { mode: 'rush', speed: 80 }, { colours: 'rainbow', galaxy: 0, twinkle: 100 }];
  const printOf = (changes, steps = 900) => {
    const v = K.parseValues(STARFIELD_PLUS_DEF, { ...SD, holes: 0, flybys: 0, dustlight: 0, ...changes });
    const st = ST.newStars(W, H);
    const px = new Uint32Array(W * H);
    for (let n = 0; n < steps; n += 1) ST.stepStars(st, v, fixed);
    ST.renderStars(st, v, px, palette);
    return crypto.createHash('sha1').update(Buffer.from(px.buffer)).digest('hex').slice(0, 16);
  };
  // (With the close-up of step 3 switched off: it only changes what is drawn once a body is big.)
  const CL = require(path.join(OUT, 'starfieldplus/closeup.js')).CLOSE;
  const kept = { ...CL };
  CL.sun = Infinity;
  CL.planet = Infinity;
  assert.deepEqual(stagesOff(() => cases.map((c) => printOf({ ...c, moments: 0 }))), STEP1, 'MOMENTS 0: the same sky as step 1, dot for dot');
  Object.assign(CL, kept);
  assert.notEqual(stagesOff(() => printOf({ moments: 100 })), STEP1[0], 'MOMENTS 100 changes fifteen seconds of sky');
  // The still frame shown when motion is off (30 steps) never has one: nothing in the first seconds.
  assert.equal(printOf({ moments: 100 }, 30), printOf({ moments: 0 }, 30), 'nothing happens in the first seconds (the still frame)');

  // The knob: in SKY, 0 to 100, 50 to start with, every look at 50.
  const knob = STARFIELD_PLUS_DEF.knobs.find((kn) => kn.key === 'moments');
  assert.ok(knob && knob.tab === 'sky' && knob.min === 0 && knob.max === 100 && knob.tip.length > 20, 'a MOMENTS knob in SKY, 0 to 100, explained');
  assert.equal(SD.moments, 50, 'MOMENTS 50 to start with');
  for (const lk of STARFIELD_PLUS_DEF.looks) assert.equal(lk.values.moments, 50, `look ${lk.id} has MOMENTS 50`);

  // A long run (fewer systems, so it is quick): what happens, how often, where.
  const few = { systems: 30 };
  const run = (amount, seconds, watch = () => {}) => {
    const v = K.parseValues(STARFIELD_PLUS_DEF, { ...SD, ...few, moments: amount });
    const st = ST.newStars(W, H);
    for (let n = 0; n < seconds * 60; n += 1) {
      ST.stepStars(st, v, fixed);
      watch(st, v, n);
    }
    return st;
  };
  const before = run(100, M.FIRST_AFTER - 0.1).moments.counts;
  assert.deepEqual(before, { meteors: 0, showers: 0, comets: 0, flares: 0 }, `nothing before ${M.FIRST_AFTER} seconds`);

  const births = [];
  let showerChecked = 0;
  let tailChecked = 0;
  const drawnBy = { meteor: 0, comet: 0, flare: 0 };
  const changed = (st, v) => {
    // The same moment drawn with MOMENTS and without: the cells it adds, and how far they spread.
    // A picture remembers where things were drawn (for streaks), so one first settles that, then the two are compared.
    // (AFTERGLOW 0, STARFIELDPLUS-3 step 5: the three drawings are of one instant, and a glow would carry the moment into the
    // drawing without it.)
    const [a, b] = [new Uint32Array(W * H), new Uint32Array(W * H)];
    const none = K.parseValues(STARFIELD_PLUS_DEF, { ...v, moments: 0, afterglow: 0 });
    const some = K.parseValues(STARFIELD_PLUS_DEF, { ...v, afterglow: 0 });
    ST.renderStars(st, none, b, palette);
    ST.renderStars(st, some, a, palette);
    ST.renderStars(st, none, b, palette);
    let [count, x0, x1, y0, y1] = [0, W, -1, H, -1];
    for (let i = 0; i < W * H; i += 1) {
      if (a[i] === b[i]) continue;
      count += 1;
      const [x, y] = [i % W, Math.floor(i / W)];
      [x0, x1, y0, y1] = [Math.min(x0, x), Math.max(x1, x), Math.min(y0, y), Math.max(y1, y)];
    }
    return { count, spread: Math.max(x1 - x0, y1 - y0), a };
  };
  const st100 = run(100, 200, (st, v) => {
    const m = st.moments;
    const [bx, by] = [m.born[m.born.length - 2], m.born[m.born.length - 1]];
    if (bx !== undefined && (bx !== births[births.length - 2] || by !== births[births.length - 1])) births.push(bx, by);
    // A shower: each of its streaks starts near the radiant and flies on away from it.
    if (m.shower !== null) {
      for (const met of m.meteors) {
        const off = { x: met.x - m.shower.x, y: met.y - m.shower.y, z: met.z - m.shower.z };
        if (len(off) > 0.15 || met.age > 0.02) continue;
        assert.ok(off.x * met.tx + off.y * met.ty + off.z * met.tz > 0, 'a shower streak flies away from its radiant');
        showerChecked += 1;
      }
    }
    // A comet's tail streams the way its wind blows, away from the head.
    if (m.comets.length > 0 && m.comets[0].age > 6 && m.comets[0].age < 6 + 1 / 60) {
      const c = m.comets[0];
      let [sum, count] = [0, 0];
      for (let n = 0; n < m.specks.length; n += 8) {
        if (m.specks[n + 7] <= 0 || m.specks[n + 6] < 1) continue;
        sum += (m.specks[n] - c.x) * c.ax + (m.specks[n + 1] - c.y) * c.ay + (m.specks[n + 2] - c.z) * c.az;
        count += 1;
      }
      assert.ok(count > 50 && sum / count > 0.01, `a comet's tail streams one way (${count} specks, ${(sum / Math.max(1, count)).toFixed(3)} along)`);
      tailChecked += 1;
    }
    // Drawn, once it has a tail, the first time nothing else is under way.
    if (drawnBy.comet === 0 && m.comets.length > 0 && m.comets[0].age > 2.5 && m.comets[0].age < m.comets[0].life && m.meteors.length === 0 && m.flares.length === 0) {
      const seen = changed(st, v);
      if (seen.count > 0) drawnBy.comet = seen.spread;
    }
    if (m.meteors.length === 1 && m.shower === null && m.comets.length === 0 && m.flares.length === 0 && Math.abs(m.meteors[0].age - 0.3) < 0.5 / 60 && m.meteors[0].life > 0.5) {
      const seen = changed(st, v);
      if (seen.count > 0) drawnBy.meteor = Math.max(drawnBy.meteor, seen.spread);
    }
    if (m.flares.length === 1 && m.meteors.length === 0 && m.comets.length === 0 && Math.abs(m.flares[0].age - 0.6) < 0.5 / 60) {
      const seen = changed(st, v);
      if (seen.count > 0) drawnBy.flare = Math.max(drawnBy.flare, seen.count);
    }
  });
  const c100 = st100.moments.counts;
  assert.ok(c100.meteors >= 25 && c100.showers >= 1 && c100.comets >= 1 && c100.flares >= 2, `at MOMENTS 100 over 200 seconds: streaks, a shower, a comet, flares (${JSON.stringify(c100)})`);
  assert.ok(showerChecked >= 3, `shower streaks checked (${showerChecked})`);
  assert.ok(tailChecked >= 1, 'a comet tail checked');
  // Each is drawn: a streak some cells long, a comet's tail longer, a flare a cross of cells.
  assert.ok(drawnBy.meteor >= 6, `a streak is drawn across the sky (${drawnBy.meteor} cells long)`);
  assert.ok(drawnBy.comet >= 12, `a comet and its tail are drawn (${drawnBy.comet} cells long)`);
  assert.ok(drawnBy.flare >= 9, `a flaring star is drawn (${drawnBy.flare} cells)`);
  // Born where the desk is bare: never under the window.
  assert.ok(births.length >= 40, `births kept (${births.length / 2})`);
  for (let i = 0; i < births.length; i += 2) {
    const [x, y] = [births[i], births[i + 1]];
    assert.ok(!(x >= box.x0 && x < box.x1 && y >= box.y0 && y < box.y1), `born on bare desk, not under a window (${x.toFixed(0)}, ${y.toFixed(0)})`);
  }
  // Half as often at 50 (within what chance allows), none at 0.
  const c50 = run(50, 200).moments.counts;
  assert.ok(c50.meteors > c100.meteors * 0.3 && c50.meteors < c100.meteors * 0.75, `MOMENTS 50 about half as often (${c50.meteors} streaks against ${c100.meteors})`);
  console.log(`  moments numbers: at 100 over 200 s ${JSON.stringify(c100)}, at 50 ${c50.meteors} streaks; drawn: streak ${drawnBy.meteor}, comet ${drawnBy.comet}, flare ${drawnBy.flare} cells; ${showerChecked} shower streaks, ${births.length / 2} births`);
  const c0 = run(0, 60).moments.counts;
  assert.deepEqual(c0, { meteors: 0, showers: 0, comets: 0, flares: 0 }, 'MOMENTS 0: none');
  // Turned to 0 mid-comet: gone at once.
  const v0 = K.parseValues(STARFIELD_PLUS_DEF, { ...SD, ...few, moments: 0 });
  let gone = false;
  run(100, 200, (st) => {
    if (gone || st.moments.comets.length === 0 || st.moments.comets[0].age < 5) return;
    ST.stepStars(st, v0, fixed);
    const m = st.moments;
    assert.ok(m.comets.length + m.meteors.length + m.flares.length === 0 && m.shower === null, 'MOMENTS 0 mid-comet: gone at once');
    gone = true;
  });
  assert.ok(gone, 'a comet was turned off');
}

/* ------------------------------------------------------------------ 9. CLOSE UP (STARFIELDPLUS-2 step 3, 2026-11-30) */
{
  const C = require(path.join(OUT, 'starfieldplus/closeup.js'));
  const crypto = require('node:crypto');
  const box = { x0: 100, y0: 20, x1: 220, y1: 160 };
  const fixed = { w: W, h: H, pointer: null, solids: [box], random: () => 0.5 };
  // With the close-up switched off the sky is step 2's (73c42397) dot for dot; on, a far view with nothing big in it is too.
  const STEP2 = ['2129c79ba7e511fe', '9a882b446de6606a', '29ad41f1a6be3910'];
  const cases = [{}, { mode: 'rush', speed: 80 }, { colours: 'rainbow', galaxy: 0, twinkle: 100 }];
  const printOf = (changes, steps = 900) => {
    const v = K.parseValues(STARFIELD_PLUS_DEF, { ...SD, holes: 0, flybys: 0, dustlight: 0, ...changes, moments: 0 });
    const st = ST.newStars(W, H);
    const px = new Uint32Array(W * H);
    for (let n = 0; n < steps; n += 1) ST.stepStars(st, v, fixed);
    ST.renderStars(st, v, px, palette);
    return crypto.createHash('sha1').update(Buffer.from(px.buffer)).digest('hex').slice(0, 16);
  };
  const was = { ...C.CLOSE };
  C.CLOSE.sun = Infinity;
  C.CLOSE.planet = Infinity;
  assert.deepEqual(stagesOff(() => cases.map((c) => printOf(c))), STEP2, 'CLOSE UP off: the same sky as step 2, dot for dot');
  Object.assign(C.CLOSE, was);
  assert.equal(stagesOff(() => printOf(cases[1])), STEP2[1], 'a far view with nothing big in it is unchanged by the close-up');
  assert.notEqual(stagesOff(() => printOf(cases[0])), STEP2[0], 'a big sun or planet in the view is drawn with its surface');

  // A visit: the sun big and in the middle.
  const [CW, CH] = [640, 360];
  const env = envOf(CW, CH);
  // (AFTERGLOW 0, STARFIELDPLUS-3 step 5: these rules compare drawings of one instant, near and far, with and without.)
  const values = vals({ moments: 0, afterglow: 0 });
  const state = fresh(values, 30, env);
  engine.action(state, 'nearest', values, env);
  for (let n = 0; n < 300; n += 1) engine.step(state, values, env);
  for (let n = 0; n < 40; n += 1) engine.action(state, 'zoom-in', values, env);
  for (let n = 0; n < 60; n += 1) engine.step(state, values, env);
  const draw = (s = state, v = values) => {
    const px = new Uint32Array(CW * CH);
    ST.renderStars(s, v, px, palette);
    ST.renderStars(s, v, px, palette);
    return px;
  };
  const shine = (p) => (p & 255) + ((p >>> 8) & 255) + ((p >>> 16) & 255);
  const a = draw();
  const [cx, cy, r] = [CW / 2, CH / 2, state.sunR];
  assert.ok(r > C.CLOSE.sun, `the sun is big on the screen (radius ${r.toFixed(1)} cells)`);
  const cells = (from, to, each) => {
    for (let y = Math.max(0, Math.floor(cy - r * to)); y <= Math.min(CH - 1, Math.ceil(cy + r * to)); y += 1) {
      for (let x = Math.max(0, Math.floor(cx - r * to)); x <= Math.min(CW - 1, Math.ceil(cx + r * to)); x += 1) {
        const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy) / r;
        if (d >= from && d < to) each(y * CW + x);
      }
    }
  };
  const meanShine = (px, from, to) => {
    let [sum, count] = [0, 0];
    cells(from, to, (i) => {
      sum += shine(px[i]);
      count += 1;
    });
    return sum / count;
  };
  // R1201-27 (Luke, 2026-12-01: "im not a huge fan of the texture on the stars when up close"): a close sun is a few big flat
  // shapes in a few tones with stepped edges, a bright hard rim and a clean stepped halo: no grain, no dither inside a shape.
  /** Cells that differ from all four neighbours: dither and grain make many, flat shapes almost none. */
  const speckle = (px, from, to) => {
    let [odd, count] = [0, 0];
    cells(from, to, (i) => {
      count += 1;
      const p = px[i];
      if (p !== px[i - 1] && p !== px[i + 1] && p !== px[i - CW] && p !== px[i + CW]) odd += 1;
    });
    return odd / count;
  };
  {
    const look = 'cells with seams';
    const s = draw();
    const [middle, ring, edge] = [meanShine(s, 0, 0.4), meanShine(s, 0.8, 0.92), meanShine(s, 0.955, 0.995)];
    assert.ok(middle > ring * 1.15, `${look}: limb darkening, the middle brighter than the ring near the edge (${middle.toFixed(0)} against ${ring.toFixed(0)})`);
    assert.ok(edge > ring * 1.15, `${look}: a bright hard rim at the edge (${edge.toFixed(0)} against ${ring.toFixed(0)} inside it)`);
    const tones = new Set();
    cells(0, 0.9, (i) => tones.add(s[i]));
    assert.ok(tones.size >= 3 && tones.size <= 5, `${look}: the disc is a few tones, the sun's own, no orbit dots (${tones.size} tones)`);
    const grain = speckle(s, 0, 0.9);
    assert.ok(grain < 0.01, `${look}: no grain or dither inside the shapes (${(grain * 100).toFixed(2)}% speckled cells)`);
    const halo = speckle(s, 1.03, 1.2);
    assert.ok(halo < 0.02, `${look}: the halo near the disc is stepped, not dithered (${(halo * 100).toFixed(2)}% speckled)`);
    // A seam is a thin dark line: a cell darker than the cells 3 to either side of it (across or down). The cells have them
    // wherever two cells meet (once the sun is 40 cells round). Measured inside 0.7 of
    // the radius: nearer the edge the limb's steps and the shapes squashed toward it make thin dark bands of their own.
    let [thin, all] = [0, 0];
    cells(0, 0.7, (i) => {
      all += 1;
      const p = shine(s[i]);
      if ((p < shine(s[i - 3]) && p < shine(s[i + 3])) || (p < shine(s[i - 3 * CW]) && p < shine(s[i + 3 * CW]))) thin += 1;
    });
    const share = thin / all;
    assert.ok(r < 40 || share > 0.01, `${look}: dark seams between the cells (${(share * 100).toFixed(2)}% of the middle of the disc, radius ${r.toFixed(0)})`);
  }

  // It turns: later the surface is not the same (the sun's spin runs on the forward clock, TIME or not).
  state.clock += 20;
  const b = draw();
  let moved = 0;
  cells(0, 0.8, (i) => {
    if (a[i] !== b[i]) moved += 1;
  });
  assert.ok(moved > 40, `the granulation and spots turn with time (${moved} cells moved)`);
  // The corona: haze outside the disc, gone with GLOW 0.
  const hazeOf = (px) => {
    let n = 0;
    cells(1.05, 1.5, (i) => {
      if (px[i] !== 0) n += 1;
    });
    return n;
  };
  const haze = hazeOf(b);
  assert.ok(haze > r * 6, `a corona round the disc (${haze} cells)`);
  const none = hazeOf(draw(state, vals({ moments: 0, glow: 0 })));
  assert.ok(none < haze * 0.3, `GLOW 0 takes the corona away (${none} against ${haze})`);

  // A big planet has stripes (a gas giant) or turning patches, a dim night side.
  const disc = (bands, tilt, spin) => {
    const px = new Uint32Array(200 * 200);
    C.bandedDisc(px, 200, 200, 100, 100, 60, 0.6, 0, -0.8, palette.mint, E.pixel(10, 20, 10), bands, tilt, spin, 3, palette.white);
    return px;
  };
  const colours = (px) => new Set(Array.from(px).filter((p) => p !== 0)).size;
  assert.ok(colours(disc(5, 0.3, 0)) >= 5, 'a gas giant is striped');
  assert.ok(colours(disc(0, 0, 0)) >= 4, 'a rocky one has patches');
  assert.notDeepEqual(Array.from(disc(0, 0, 0)), Array.from(disc(0, 0, 3)), 'the patches turn with its spin');
  assert.ok(shine(disc(5, 0.3, 0)[100 * 200 + 45]) < shine(disc(5, 0.3, 0)[100 * 200 + 150]) * 0.6, 'the night side is dim');

  // Rings, close up: three round it, more dots than the one ring far off.
  const ringed = (() => {
    const s = fresh(values, 30, env);
    for (let n = 0; n < 250; n += 1) {
      engine.action(s, n === 0 ? 'nearest' : 'next', values, env);
      const p = s.systems[s.visit.system].planets.findIndex((pl, i) => pl.ring && pl.radius > 0.5 && i < Math.round(values.planets));
      if (p < 0) continue;
      for (let m = 0; m < 300; m += 1) engine.step(s, values, env);
      for (let m = 0; m <= p; m += 1) engine.action(s, 'follow', values, env);
      for (let m = 0; m < 200; m += 1) engine.step(s, values, env);
      // Far enough out that the rings are on the screen, near enough that the planet is big.
      for (let m = 0; m < 30 && (draw(s), s.pickR[p] > 22); m += 1) {
        engine.action(s, 'zoom-out', values, env);
        for (let q = 0; q < 8; q += 1) engine.step(s, values, env);
      }
      if (s.pickR[p] > 9 && s.pickR[p] <= 22) return { s, p };
    }
    return null;
  })();
  assert.ok(ringed !== null, 'found a big ringed planet to look at');
  {
    const { s, p } = ringed;
    const [px0, py0, pr] = [s.pickX[p], s.pickY[p], s.pickR[p]];
    // Each look seen fresh (no rung remembered, so no RIPPLE between the two drawings: R1201-40 push 4).
    s.rungs.clear();
    const near = draw(s);
    C.CLOSE.planet = Infinity;
    s.rungs.clear();
    const far = draw(s);
    Object.assign(C.CLOSE, was);
    let added = 0;
    for (let y = 0; y < CH; y += 1) {
      for (let x = 0; x < CW; x += 1) {
        if (Math.hypot(x - px0, y - py0) > pr * 1.1 && near[y * CW + x] !== 0 && far[y * CW + x] === 0) added += 1;
      }
    }
    assert.ok(added > pr * 3.5, `close up a ringed planet has more rings round it (${added} ring cells, where the old one-ring look had none, round a planet ${pr.toFixed(0)} cells across)`);
  }
}

/* ------------------------------------------------------------------ 10. DISCOVERY (STARFIELDPLUS-2 step 4, 2026-11-30) */
{
  const A = require(path.join(OUT, 'starfieldplus/atlas.js'));
  const env = envOf();
  const values = vals({ moments: 0 });
  const wasStore = A.atlasStore.current;
  try {
    // With nowhere to keep it (Node), the atlas is for this run only and nothing breaks.
    A.atlasStore.current = null;
    let bare = fresh(values, 30);
    engine.action(bare, 'nearest', values, env);
    assert.equal(bare.atlasCount, 1, 'a visit is written in the atlas');

    // A store of its own: what was kept comes back, and each find is written down.
    const kept = { list: [3, 7, 9], saves: 0 };
    A.atlasStore.current = {
      load: (done) => done(kept.list.slice()),
      save: (list) => {
        kept.list = list.slice();
        kept.saves += 1;
      },
    };
    const state = fresh(values, 30);
    assert.equal(state.atlasCount, 3, 'the atlas kept in this browser comes back');
    assert.deepEqual([state.atlas[3], state.atlas[7], state.atlas[9], state.atlas[4]], [1, 1, 1, 0], 'those systems are marked, no others');
    const label = (s) => engine.meters(s, values, env).find((m) => m.id === 'visit').label;
    const count = (s) => engine.meters(s, values, env).find((m) => m.id === 'visit');
    assert.deepEqual([count(state).value, count(state).label], [3, 'FREE FLIGHT, ATLAS 3'], 'the strip counts them');
    engine.action(state, 'nearest', values, env);
    const first = state.visit.system;
    assert.ok(state.atlas[first] === 1 && kept.list.includes(first), 'a first visit is marked and written down');
    assert.ok(kept.saves >= 1, 'saved when it happened');
    assert.equal(label(state).includes('(NEW)'), ![3, 7, 9].includes(first), 'a first visit says NEW (a remembered one does not)');
    const saves = kept.saves;
    for (let n = 0; n < 5; n += 1) engine.action(state, 'follow', values, env);
    assert.equal(kept.saves, saves, 'going round the same system writes nothing more');
    engine.action(state, 'wide', values, env);
    for (let n = 0; n < 300; n += 1) engine.step(state, values, env);
    // Back to one visited before: not NEW.
    engine.action(state, 'forget', values, env);
    engine.action(state, 'nearest', values, env);
    assert.ok(label(state).includes('(NEW)'), 'after FORGET it is a find again');

    // UNVISITED: only ever to a system not in the atlas; the last one left is the one it goes to.
    const goal = fresh(values, 30);
    for (let k = 0; k < goal.systems.length; k += 1) if (k !== 41) goal.atlas[k] = 1;
    goal.atlasCount = goal.systems.length - 1;
    const before = goal.atlasCount;
    engine.action(goal, 'unseen', values, env);
    assert.equal(goal.visit.system, 41, 'UNVISITED flies to the one system never been to');
    assert.equal(goal.atlasCount, before + 1, 'the find was counted');
    engine.action(goal, 'wide', values, env);
    engine.action(goal, 'unseen', values, env);
    assert.equal(goal.atlasCount, before + 1, 'and with none left to find, it goes nowhere new');

    // FORGET wipes it, here and where it is kept.
    engine.action(goal, 'forget', values, env);
    assert.equal(goal.atlasCount, 0, 'FORGET ATLAS empties it');
    assert.deepEqual(kept.list, [], 'and the kept copy');

    // A slow store (a worker, a slow disk): what was kept arrives after the first find. Nothing is written before it arrives
    // (that would wipe the kept list), and once it does the two together are written (code review, STARFIELDPLUS-2 step 5).
    const slow = { list: [3, 7, 9], saves: 0, arrive: null };
    A.atlasStore.current = {
      load: (done) => {
        slow.arrive = () => done(slow.list.slice());
      },
      save: (list) => {
        slow.list = list.slice();
        slow.saves += 1;
      },
    };
    const early = fresh(values, 30);
    engine.action(early, 'nearest', values, env);
    const found = early.visit.system;
    assert.equal(slow.saves, 0, 'a find before the kept atlas arrives writes nothing yet');
    slow.arrive();
    assert.ok([3, 7, 9, found].every((k) => slow.list.includes(k) && early.atlas[k] === 1), `when it arrives, the kept ones and the new find are written together (${slow.list})`);
    // FORGET ATLAS before it arrives: the kept list is thrown away, not brought back.
    slow.list = [3, 7, 9];
    slow.saves = 0;
    const forgetFirst = fresh(values, 30);
    engine.action(forgetFirst, 'forget', values, env);
    slow.arrive();
    assert.deepEqual([forgetFirst.atlasCount, forgetFirst.atlas[3], slow.list], [0, 0, []], 'FORGET ATLAS before the kept atlas arrives forgets it for good');

    // Two tabs on one browser: each writes what it found onto what is kept, so neither loses the other's (R1130-15).
    // The browser's own store, run on a pretend IndexedDB whose answers arrive when `answer` is called.
    const rows = new Map([['atlas', [3]]]);
    const owed = [];
    const answer = () => {
      while (owed.length > 0) owed.shift()();
    };
    const table = {
      transaction: {},
      get: (key) => {
        const get = {};
        owed.push(() => {
          get.result = rows.get(key);
          get.onsuccess();
        });
        return get;
      },
      put: (value, key) => rows.set(key, value.slice()),
    };
    globalThis.indexedDB = {
      open: () => {
        const request = { result: { transaction: () => ({ objectStore: () => table }), close: () => {} } };
        owed.push(() => request.onsuccess());
        return request;
      },
    };
    const atlasFile = require.resolve(path.join(OUT, 'starfieldplus/atlas.js'));
    const cached = require.cache[atlasFile];
    delete require.cache[atlasFile];
    A.atlasStore.current = require(atlasFile).atlasStore.current;
    require.cache[atlasFile] = cached;
    try {
      const one = fresh(values, 30);
      const two = fresh(values, 30);
      answer();
      ST.goTo(one, 11, values);
      answer();
      ST.goTo(two, 22, values);
      answer();
      assert.deepEqual(rows.get('atlas'), [3, 11, 22], 'two tabs open: the finds of both are kept');
      engine.action(one, 'forget', values, env);
      answer();
      assert.deepEqual(rows.get('atlas'), [], 'and FORGET ATLAS still empties what is kept');
    } finally {
      delete globalThis.indexedDB;
    }

    // The keys: in FIND, explained. There is no knob: the rings show only for a sun you have been to, and FORGET ATLAS is the old sky.
    for (const id of ['unseen', 'forget']) assert.ok(STARFIELD_PLUS_DEF.actions.some((a) => a.id === id && a.tab === 'find' && a.tip.length > 20), `a ${id} key in FIND, explained`);

    A.atlasStore.current = null;
    const wholeSky = (marked) => {
      const s = fresh(values, 30);
      if (marked) {
        s.atlas.fill(1);
        s.atlasCount = s.systems.length;
      }
      return picture(s, values);
    };
    const plain = wholeSky(false);
    const ringed = wholeSky(true);
    let differ = 0;
    for (let n = 0; n < plain.length; n += 1) if (plain[n] !== ringed[n]) differ += 1;
    assert.ok(differ > 25, `the suns you have been to wear a ring (${differ} cells)`);
    const forgotten = fresh(values, 30);
    forgotten.atlas.fill(1);
    forgotten.atlasCount = forgotten.systems.length;
    engine.action(forgotten, 'forget', values, env);
    assert.deepEqual(Array.from(picture(forgotten, values)), Array.from(plain), 'after FORGET ATLAS the sky is as it was, dot for dot');
  } finally {
    A.atlasStore.current = wasStore;
  }
}

/* ------------------------------------------------------------------ 11. MUSIC and PHOTO (STARFIELDPLUS-2 step 6, 2026-11-30) */
{
  const crypto = require('node:crypto');
  const M = require(path.join(OUT, 'starfieldplus/music.js'));
  const P = require(path.join(OUT, 'starfieldplus/photo.js'));
  const fixed = { w: W, h: H, pointer: null, solids: [{ x0: 100, y0: 20, x1: 220, y1: 160 }], random: () => 0.5 };
  // Step 5's sky (commit 6d5de12) after fifteen seconds: taken from that code, before MUSIC.
  // (R1201-27, 2026-12-01: re-taken where a close sun is in the view: its new surface. Every rule's sky moved the same way.)
  const STEP5 = ['6354b1c3fba9d89a', '5b2776535f9ab00d', 'f3f284687b4277cc'];
  const cases = [{}, { mode: 'rush', speed: 80 }, { colours: 'rainbow', galaxy: 0, twinkle: 100 }];
  const run = (changes, heard, steps = 900) => {
    M.loudness.current = typeof heard === 'function' ? heard : () => heard;
    const v = K.parseValues(STARFIELD_PLUS_DEF, { ...SD, holes: 0, flybys: 0, dustlight: 0, ...changes });
    const st = ST.newStars(W, H);
    for (let n = 0; n < steps; n += 1) ST.stepStars(st, v, fixed);
    const px = new Uint32Array(W * H);
    ST.renderStars(st, v, px, palette);
    return { print: crypto.createHash('sha1').update(Buffer.from(px.buffer)).digest('hex').slice(0, 16), state: st, lit: lit(px) };
  };
  const was = M.loudness.current;
  try {
    // MUSIC 0, loud music playing: today's sky dot for dot. Nothing playing, MUSIC 50: the same.
    assert.deepEqual(stagesOff(() => cases.map((c) => run({ ...c, music: 0 }, 0.9).print)), STEP5, 'MUSIC 0 with music playing: the sky as before, dot for dot');
    assert.deepEqual(stagesOff(() => cases.map((c) => run({ ...c, music: 100 }, null).print)), STEP5, 'nothing playing: the sky as before, dot for dot');
    // MUSIC 100 with loud music: swelled, the glow wider and the drift faster.
    const quiet = run({ music: 100, drift: 0 }, null);
    const loud = run({ music: 100, drift: 0 }, 0.9);
    assert.ok(loud.state.swell > 0.95 && loud.state.swell <= 1, `loud music swells the sky fully (${loud.state.swell.toFixed(2)})`);
    assert.ok(loud.lit > quiet.lit * 1.04, `the glow spreads: ${loud.lit} cells lit against ${quiet.lit}`);
    const far = (m) => run({ music: m }, 0.9).state.along - ST.newStars(W, H).along;
    assert.ok(far(100) > far(0) * 1.4, `the drift goes faster (${(far(100) / far(0)).toFixed(2)}x)`);
    // Half the knob, half as much; a quiet passage less than a loud one.
    assert.ok(Math.abs(run({ music: 50 }, 0.9).state.swell - 0.5) < 0.03, 'half the knob, half the swell');
    const soft = run({ music: 100 }, 0.1).state.swell;
    assert.ok(soft > 0.2 && soft < 0.3, `a quiet passage swells less (${soft.toFixed(2)})`);
    // It eases: calm, never a jump; and goes back to rest when the music stops.
    let playing = true;
    const eased = run({ music: 100 }, () => (playing ? 0.9 : null), 1);
    assert.ok(eased.state.swell < 0.05, 'the first moment barely moves');
    const v = K.parseValues(STARFIELD_PLUS_DEF, { ...SD, music: 100 });
    for (let n = 0; n < 120; n += 1) ST.stepStars(eased.state, v, fixed);
    assert.ok(eased.state.swell > 0.9, `four seconds on it follows the music (${eased.state.swell.toFixed(2)})`);
    playing = false;
    for (let n = 0; n < 400; n += 1) ST.stepStars(eased.state, v, fixed);
    assert.equal(eased.state.swell, 0, 'and rests again when it stops');
    // The knob: in LOOK, 50 to begin with, explained.
    const knob = STARFIELD_PLUS_DEF.knobs.find((k) => k.key === 'music');
    assert.deepEqual([knob.tab, knob.min, knob.max, SD.music, knob.tip.length > 40], ['look', 0, 100, 50, true], 'MUSIC in LOOK, 50, explained');
  } finally {
    M.loudness.current = was;
  }
  // Node has no page: nothing is heard and nothing saved.
  assert.equal(was(), null, 'with no page nothing is heard');
  // PHOTO: the key takes one picture and changes nothing in the sky.
  const wasPhoto = P.photographer.current;
  assert.equal(wasPhoto, null, 'with no page nothing can be saved');
  try {
    let shots = 0;
    P.photographer.current = () => {
      shots += 1;
    };
    const env = envOf();
    const values = vals({ moments: 0 });
    const a = fresh(values, 40);
    const b = fresh(values, 40);
    engine.action(a, 'photo', values, env);
    assert.equal(shots, 1, 'PHOTO takes one picture');
    assert.deepEqual(Array.from(picture(a, values)), Array.from(picture(b, values)), 'and leaves the sky as it was');
    const key = STARFIELD_PLUS_DEF.actions.find((x) => x.id === 'photo');
    assert.ok(key && key.tab === 'look' && key.tip.length > 40, 'a PHOTO key in LOOK, explained');
  } finally {
    P.photographer.current = wasPhoto;
  }
}


/* ------------------------------------------------------------------ 5f. BLACK HOLES (STARFIELDPLUS-3 step 2) */
// Black holes out between the systems, and the sky bent round every black hole (SPEC-backgrounds.md "STARFIELDPLUS-3, five
// more steps", step 2). BLACK HOLES 0 is the sky of R1130-41 (f3521fc) dot for dot: fingerprints taken from that code.
{
  const crypto = require('node:crypto');
  const LZ = require(path.join(OUT, 'starfieldplus/lensing.js'));
  const hash = (px) => crypto.createHash('sha1').update(Buffer.from(px.buffer)).digest('hex').slice(0, 16);
  const fixed = { w: W, h: H, pointer: null, solids: [{ x0: 100, y0: 20, x1: 220, y1: 160 }], random: () => 0.5 };
  const valuesOf = (changes) => K.parseValues(STARFIELD_PLUS_DEF, { ...SD, dustlight: 0, ...changes });

  // The knob: in UNIVERSE, 0 to 100, 50 to start with, every look at 50.
  const knob = STARFIELD_PLUS_DEF.knobs.find((kn) => kn.key === 'holes');
  assert.ok(knob && knob.tab === 'universe' && knob.label === 'BLACK HOLES' && knob.min === 0 && knob.max === 100 && /0: NONE/.test(knob.tip), 'a BLACK HOLES knob in UNIVERSE, 0 to 100, explained');
  assert.equal(SD.holes, 50, 'BLACK HOLES 50 to start with');
  for (const lk of STARFIELD_PLUS_DEF.looks) assert.equal(lk.values.holes, 50, `look ${lk.id} has BLACK HOLES 50`);
  const order = STARFIELD_PLUS_DEF.knobs.filter((kn) => kn.tab === 'universe').map((kn) => kn.key);
  assert.equal(order[order.indexOf('orbits') + 1], 'holes', 'under ORBITS');

  // Twelve of them, from a seed of their own, each well clear of every system (none sits inside one) and of each other.
  const st0 = ST.newStars(W, H);
  assert.equal(st0.holes.length, U.MOST_HOLES, `${U.MOST_HOLES} black holes in the universe`);
  assert.deepEqual(U.makeHoles(st0.systems), st0.holes, 'the same every time, from their seed');
  for (const [k, hole] of st0.holes.entries()) {
    const free = Math.min(...st0.systems.map((s) => Math.hypot(s.x - hole.x, s.y - hole.y, s.z - hole.z) - s.reach));
    assert.ok(free > 4, `black hole ${k} is clear of every system (${free.toFixed(1)} beyond the nearest one's reach)`);
  }

  // The scenes: today's 15-second skies; a hole added with POWERS, in view; the camera 30 and 200 from the first black hole.
  const print15 = (changes) => {
    const v = valuesOf(changes);
    const st = ST.newStars(W, H);
    for (let n = 0; n < 900; n += 1) ST.stepStars(st, v, fixed);
    const px = new Uint32Array(W * H);
    ST.renderStars(st, v, px, palette);
    return hash(px);
  };
  const added = (changes) => {
    const v = valuesOf(changes);
    const st = ST.newStars(W, H);
    engine.action(st, 'nearest', v, fixed);
    for (let n = 0; n < 300; n += 1) ST.stepStars(st, v, fixed);
    engine.action(st, 'hole', v, fixed);
    for (let n = 0; n < 10; n += 1) ST.stepStars(st, v, fixed);
    const px = new Uint32Array(W * H);
    ST.renderStars(st, v, px, palette);
    return hash(px);
  };
  const aheadOf = (k, dist, changes) => {
    const v = valuesOf(changes);
    const st = ST.newStars(W, H);
    ST.stepStars(st, v, fixed);
    const hole = st.holes[k];
    Object.assign(st.camera, { x: hole.x, y: hole.y, z: hole.z - dist, yaw: 0, pitch: 0 });
    U.aimCamera(st.camera);
    const px = new Uint32Array(W * H);
    ST.renderStars(st, v, px, palette);
    return { px, st };
  };
  // (R1201-27, 2026-12-01: re-taken where a close sun is in the view: its new surface. Every rule's sky moved the same way.)
  const OLD15 = ['6354b1c3fba9d89a', '5b2776535f9ab00d', 'f3f284687b4277cc'];
  // (TURNS, 2026-12-11, Luke's "3 in 10 odd": re-taken, the planets in the first two now turning on their own axes.)
  const OLD_SCENES = ['91d9f12a3a76d3cd', '0208b064ffc6bb2d', '0c4964f53f78d95f'];
  const cases = [{}, { mode: 'rush', speed: 80 }, { colours: 'rainbow', galaxy: 0, twinkle: 100 }];
  assert.deepEqual(stagesOff(() => cases.map((c) => print15({ ...c, holes: 0, flybys: 0 }))), OLD15, 'BLACK HOLES 0: the sky as before, dot for dot');
  const scenes = (changes) => [added(changes), hash(aheadOf(0, 30, changes).px), hash(aheadOf(0, 200, changes).px)];
  assert.deepEqual(stagesOff(() => scenes({ holes: 0 })), OLD_SCENES, 'BLACK HOLES 0: a hole added with POWERS, and the places where the black holes are, as before');
  const now = stagesOff(() => scenes({}));
  for (let n = 0; n < 3; n += 1) assert.notEqual(now[n], OLD_SCENES[n], `BLACK HOLES 50 changes scene ${n} (a hole added, near one, far from one)`);

  // How many: at 50 the first six, at 100 all twelve (the seventh is there at 100 and not at 50).
  const seventh = (holes) => hash(aheadOf(6, 30, { holes }).px);
  assert.equal(seventh(50), seventh(0), 'BLACK HOLES 50 shows six: the seventh is not there');
  assert.notEqual(seventh(100), seventh(0), 'BLACK HOLES 100 shows all twelve');

  // Near one: its black disc in the middle, and the sky round it bent (many cells changed, out past the disc's own ring).
  const plain = aheadOf(0, 30, { holes: 0 });
  const bent = aheadOf(0, 30, {});
  const [cx, cy] = [W / 2, H / 2];
  assert.equal(bent.px[Math.floor(cy) * W + Math.floor(cx)], E.pixel(0, 0, 0), 'the black disc in the middle');
  const rad = (st0.holes[0].r * (0.5 + 0.5 * SD.size) * bent.st.camera.focal) / 30;
  let outside = 0;
  for (let y = 0; y < H; y += 1) {
    for (let x = 0; x < W; x += 1) {
      const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
      if (d > rad * 2.8 && plain.px[y * W + x] !== bent.px[y * W + x]) outside += 1;
    }
  }
  assert.ok(outside > 400, `the sky round it is bent, out past its own ring (${outside} cells changed)`);
  // Very close (4 away), the disc stays inside its ring: the sky round it still bent, not a black screen.
  const close = aheadOf(0, 4, {}).px;
  const closeBlack = [...close].filter((c) => c === E.pixel(0, 0, 0)).length;
  assert.ok(closeBlack < W * H * 0.15, `a black hole 4 away keeps its ring round it (${closeBlack} of ${W * H} cells black)`);

  // In depth order. The sun nearest the first black hole, seen from beyond it with the hole straight behind: the sun is drawn as
  // it was (its middle twelve cells across, inside the hole's ring), while the sky round it is bent. Seen from beyond the hole
  // with the sun straight behind: the sun is bent away from the middle into a ring.
  const hole0 = st0.holes[0];
  const [si, D] = st0.systems.slice(0, SD.systems).map((s, i) => [i, Math.hypot(s.x - hole0.x, s.y - hole0.y, s.z - hole0.z)]).sort((a, b) => a[1] - b[1])[0];
  const throughSun = (holes, front, hide = false) => {
    const v = valuesOf({ holes });
    const st = ST.newStars(W, H);
    ST.stepStars(st, v, fixed);
    const s = st.systems[si];
    const u = { x: (s.x - hole0.x) / D, y: (s.y - hole0.y) / D, z: (s.z - hole0.z) / D };
    const [o, sg] = front ? [s, 1] : [hole0, -1];
    Object.assign(st.camera, { x: o.x + sg * u.x * 20, y: o.y + sg * u.y * 20, z: o.z + sg * u.z * 20 });
    st.camera.yaw = Math.atan2(-sg * u.x, -sg * u.z);
    st.camera.pitch = Math.asin(-sg * u.y);
    U.aimCamera(st.camera);
    if (hide) st.systems = st.systems.map((x, i) => (i === si ? { ...x, x: x.x + 1e5 } : x));
    const px = new Uint32Array(W * H);
    ST.renderStars(st, v, px, palette);
    return px;
  };
  const [sunPlain, sunBent, noSun] = [throughSun(0, true), throughSun(50, true), throughSun(0, true, true)];
  let sunCells = 0, sunChanged = 0, skyChanged = 0;
  for (let i = 0; i < W * H; i += 1) {
    const r = Math.hypot((i % W) + 0.5 - cx, Math.floor(i / W) + 0.5 - cy);
    if (sunPlain[i] !== noSun[i] && r <= 12) {
      sunCells += 1;
      if (sunBent[i] !== sunPlain[i]) sunChanged += 1;
    } else if (sunBent[i] !== sunPlain[i]) skyChanged += 1;
  }
  assert.ok(sunCells > 200, `a sun in the middle of the view (${sunCells} cells)`);
  assert.equal(sunChanged, 0, `a sun in front of a black hole is drawn as it was (${sunChanged} of its ${sunCells} cells changed)`);
  assert.ok(skyChanged > 500, `while the sky round it is bent (${skyChanged} cells)`);
  // Its dotted orbits are in front of the hole too: drawn as they were, not bent with the sky (code review, 2026-11-30). The
  // dots are the cells ORBITS 100 adds to ORBITS 0; a few may lose their place to a bent star (dots go on empty sky only).
  const orbitsAt = (holes, orbits) => {
    const v = valuesOf({ holes, orbits });
    const st = ST.newStars(W, H);
    ST.stepStars(st, v, fixed);
    const s = st.systems[si];
    const u = { x: (s.x - hole0.x) / D, y: (s.y - hole0.y) / D, z: (s.z - hole0.z) / D };
    Object.assign(st.camera, { x: s.x + u.x * 20, y: s.y + u.y * 20, z: s.z + u.z * 20 });
    st.camera.yaw = Math.atan2(-u.x, -u.z);
    st.camera.pitch = Math.asin(-u.y);
    U.aimCamera(st.camera);
    const px = new Uint32Array(W * H);
    ST.renderStars(st, v, px, palette);
    return px;
  };
  const [o0, o100, b0, b100] = [orbitsAt(0, 0), orbitsAt(0, 100), orbitsAt(50, 0), orbitsAt(50, 100)];
  let orbitDots = 0, orbitBent = 0;
  for (let i = 0; i < W * H; i += 1) {
    if (o100[i] === o0[i] || b0[i] !== o0[i]) continue;
    orbitDots += 1;
    if (b100[i] !== o100[i]) orbitBent += 1;
  }
  assert.ok(orbitDots > 150 && orbitBent <= orbitDots * 0.05, `orbits in front of a black hole are not bent (${orbitBent} of ${orbitDots} dots moved)`);

  // Behind: the sun's light lands round the hole's ring (3 to 7 times its disc out), not where the sun is (under the disc).
  const [behind, behindNoSun] = [throughSun(50, false), throughSun(50, false, true)];
  const discRad = (hole0.r * (0.5 + 0.5 * SD.size) * ST.newStars(W, H).camera.focal) / 20;
  let ringLight = 0;
  for (let i = 0; i < W * H; i += 1) {
    const r = Math.hypot((i % W) + 0.5 - cx, Math.floor(i / W) + 0.5 - cy) / discRad;
    if (r >= 3 && r < 7 && behind[i] !== behindNoSun[i]) ringLight += 1;
  }
  assert.ok(ringLight > 2000, `a sun behind a black hole is pulled out round it into a ring (${ringLight} cells of its light there)`);
  console.log(`  black holes: ${outside} cells bent round one 30 away; a sun in front (${sunCells} cells) as it was, ${skyChanged} cells of sky round it bent; a sun behind spread round the ring (${ringLight} cells)`);

  // The bending itself (lensing.ts), on a plain sky: a dot right behind the middle becomes a ring; one off to the side, two
  // images either side; an even sky stays even (no seam where the bending ends); nothing changes beyond its reach.
  const [w, h] = [200, 200];
  const lit = (px) => [...px.keys()].filter((i) => px[i] !== 0).map((i) => [i % w + 0.5 - 100, Math.floor(i / w) + 0.5 - 100]);
  {
    const px = new Uint32Array(w * h);
    px[100 * w + 100] = 7;
    LZ.bendSky(px, w, h, 100.5, 100.5, 10);
    const dots = lit(px);
    const near = dots.filter(([x, y]) => Math.abs(Math.hypot(x, y) - 10) < 1.6);
    assert.ok(near.length > 30 && near.length >= dots.length * 0.8, `a star right behind becomes a ring (${near.length} of ${dots.length} lit cells on it)`);
  }
  {
    const px = new Uint32Array(w * h);
    for (let y = 99; y <= 101; y += 1) for (let x = 103; x <= 105; x += 1) px[y * w + x] = 7;
    LZ.bendSky(px, w, h, 100.5, 100.5, 10);
    const dots = lit(px);
    assert.ok(dots.some(([x]) => x > 8) && dots.some(([x]) => x < -3), 'a star a little to one side (three cells across): two images, either side');
  }
  {
    const px = new Uint32Array(w * h).fill(9);
    LZ.bendSky(px, w, h, 100.5, 100.5, 10);
    const off = [...px.keys()].filter((i) => px[i] !== 9 && Math.hypot(i % w + 0.5 - 100.5, Math.floor(i / w) + 0.5 - 100.5) > 3);
    assert.equal(off.length, 0, 'an even sky stays even: no seam, nothing torn');
  }
  {
    // Every cell marked with where it is: toward the edge of what is bent each cell shows the sky at most a cell from itself.
    const px = new Uint32Array(w * h);
    for (let i = 0; i < px.length; i += 1) px[i] = (Math.floor(i / w) << 10) | (i % w) | (1 << 20);
    LZ.bendSky(px, w, h, 100.5, 100.5, 10);
    let worst = 0;
    for (let i = 0; i < px.length; i += 1) {
      const d = Math.hypot((i % w) + 0.5 - 100.5, Math.floor(i / w) + 0.5 - 100.5);
      if (d < 32 - 1.5 || d >= 32) continue;
      worst = Math.max(worst, Math.abs((px[i] & 1023) - (i % w)), Math.abs(((px[i] >> 10) & 1023) - Math.floor(i / w)));
    }
    assert.ok(worst <= 1, `no seam at the edge of what is bent: it fades out (cells there moved up to ${worst})`);
  }
  {
    const px = new Uint32Array(w * h);
    for (let i = 0; i < px.length; i += 7) px[i] = i;
    const was = px.slice();
    LZ.bendSky(px, w, h, 100.5, 100.5, 10);
    const changedFar = [...px.keys()].filter((i) => px[i] !== was[i] && Math.hypot(i % w + 0.5 - 100.5, Math.floor(i / w) + 0.5 - 100.5) > 32.5);
    assert.equal(changedFar.length, 0, 'nothing changes beyond its reach');
  }
}

/* ------------------------------------------------------------------ 5g. FLY-BYS (STARFIELDPLUS-3 step 3) */
// In RUSH the flight leans toward the next system ahead and passes beside it (SPEC-backgrounds.md "STARFIELDPLUS-3, five more
// steps", step 3). FLY-BYS 0 is the rush of step 2 (dd458af6) dot for dot: fingerprints taken from that code.
{
  const crypto = require('node:crypto');
  const hash = (px) => crypto.createHash('sha1').update(Buffer.from(px.buffer)).digest('hex').slice(0, 16);
  const wrapTo = (value, span) => value - span * Math.round(value / span);

  // The knob: in FLIGHT under RUSH SPEED, 0 to 100, 50 to start with, every look at 50.
  const knob = STARFIELD_PLUS_DEF.knobs.find((kn) => kn.key === 'flybys');
  assert.ok(knob && knob.tab === 'flight' && knob.label === 'FLY-BYS' && knob.min === 0 && knob.max === 100 && /0: STRAIGHT ON/.test(knob.tip), 'a FLY-BYS knob in FLIGHT, 0 to 100, explained');
  assert.equal(SD.flybys, 50, 'FLY-BYS 50 to start with');
  for (const lk of STARFIELD_PLUS_DEF.looks) assert.equal(lk.values.flybys, 50, `look ${lk.id} has FLY-BYS 50`);
  const order = STARFIELD_PLUS_DEF.knobs.filter((kn) => kn.tab === 'flight').map((kn) => kn.key);
  assert.equal(order[order.indexOf('speed') + 1], 'flybys', 'under RUSH SPEED');

  // FLY-BYS 0: four rushes as before (as it comes; fast, backwards and looking round; the RUSH look; STEER with the pointer
  // out). At 50 the first three change and the fourth does not (STEER wins). DRIFT is the same at 100 as it ever was.
  const print = (changes, frames, pointer = null) => {
    const env = { w: W, h: H, pointer, solids: [{ x0: 100, y0: 20, x1: 220, y1: 160 }], random: () => 0.5 };
    const v = K.parseValues(STARFIELD_PLUS_DEF, { ...SD, dustlight: 0, ...changes });
    const st = ST.newStars(W, H);
    for (let n = 0; n < frames; n += 1) ST.stepStars(st, v, env);
    const px = new Uint32Array(W * H);
    ST.renderStars(st, v, px, palette);
    return hash(px);
  };
  const rushes = (changes) => [
    print({ mode: 'rush', ...changes }, 1200),
    print({ mode: 'rush', speed: 100, reverse: true, spin: 40, ...changes }, 900),
    print({ ...STARFIELD_PLUS_DEF.looks.find((l) => l.id === 'rush').values, ...changes }, 1500),
    print({ mode: 'rush', steer: true, ...changes }, 900, { x: 250, y: 60, down: false }),
  ];
  // (TURNS, 2026-12-11, Luke's "3 in 10 odd": re-taken, the planets close by turning on their own axes, fixed among the stars.)
  const OLD_RUSH = ['0e22e9d141376621', 'bfeb3de29db9fd2c', '6cde6a193d621cbe', '4ec61f8d381f698c'];
  assert.deepEqual(stagesOff(() => rushes({ flybys: 0 })), OLD_RUSH, 'FLY-BYS 0: the rush as before, dot for dot');
  const now = stagesOff(() => rushes({}));
  for (let n = 0; n < 3; n += 1) assert.notEqual(now[n], OLD_RUSH[n], `FLY-BYS 50 changes rush ${n}`);
  assert.equal(now[3], OLD_RUSH[3], 'STEER with the pointer out wins over FLY-BYS');
  assert.equal(stagesOff(() => print({ holes: 0, flybys: 100 }, 900)), '6354b1c3fba9d89a', 'DRIFT is untouched, even at FLY-BYS 100');

  // A minute of rush: how many systems it passes close by, how near it comes to a sun, and how slow it goes at a pass.
  const minute = (changes) => {
    const env = { w: W, h: H, pointer: null, solids: [], random: () => 0.5 };
    const v = K.parseValues(STARFIELD_PLUS_DEF, { ...SD, mode: 'rush', ...changes });
    const st = ST.newStars(W, H);
    const count = Math.round(v.systems);
    const passed = new Set();
    let nearest = Infinity;
    let slowest = Infinity;
    for (let n = 0; n < 3600; n += 1) {
      ST.stepStars(st, v, env);
      const c = st.camera;
      if (n > 300) slowest = Math.min(slowest, Math.abs(st.velocity));
      for (let k = 0; k < count; k += 1) {
        const s = st.systems[k];
        const d = Math.hypot(wrapTo(s.x - c.x, ST.REPEAT), wrapTo(s.y - c.y, 300), wrapTo(s.z - c.z, ST.REPEAT));
        if (d < s.reach * 1.5 + 8) passed.add(k);
      }
      // How near the system it leans toward comes (others may pass close by chance, as they did before).
      if (st.flyBy >= 0) {
        const s = st.systems[st.flyBy];
        const d = Math.hypot(wrapTo(s.x - c.x, ST.REPEAT), wrapTo(s.y - c.y, 300), wrapTo(s.z - c.z, ST.REPEAT));
        nearest = Math.min(nearest, d / s.radius);
      }
    }
    return { passed: passed.size, nearest, slowest };
  };
  const off = minute({ flybys: 0 });
  const on = minute({});
  const full = minute({ flybys: 100 });
  console.log(`  fly-bys: a minute of rush passes ${off.passed} systems close at 0, ${on.passed} at 50, ${full.passed} at 100; nearest the chosen sun comes ${on.nearest.toFixed(1)} / ${full.nearest.toFixed(1)} of its own size away; slowest ${on.slowest.toFixed(1)} (asked ${(0.55 * ST.TOP_SPEED).toFixed(1)})`);
  assert.ok(on.passed >= off.passed * 1.5 && on.passed >= 30, `FLY-BYS 50 passes far more systems (${on.passed} against ${off.passed})`);
  assert.ok(full.passed >= off.passed * 1.5, `and at 100 (${full.passed})`);
  assert.ok(on.nearest > 2.5 && full.nearest > 2.5, `beside, never through: the system it leans toward never nearer than ${2.5} of its size (${on.nearest.toFixed(1)}, ${full.nearest.toFixed(1)})`);
  assert.ok(off.slowest > 0.55 * ST.TOP_SPEED - 1.5 && on.slowest < 0.55 * ST.TOP_SPEED * 0.95, `the slingshot: it eases at a pass (${on.slowest.toFixed(1)}), not at 0 (${off.slowest.toFixed(1)})`);
  const back = minute({ reverse: true });
  const backOff = minute({ reverse: true, flybys: 0 });
  assert.ok(back.passed >= backOff.passed * 1.2, `backwards too (${back.passed} against ${backOff.passed})`);

  // A warp jump carries straight on: the same flight during a jump at FLY-BYS 100 as at 0.
  const jump = (fb) => {
    const env = { w: W, h: H, pointer: null, solids: [], random: () => 0.5 };
    const v = K.parseValues(STARFIELD_PLUS_DEF, { ...SD, mode: 'rush', flybys: 100 });
    const st = ST.newStars(W, H);
    for (let n = 0; n < 600; n += 1) ST.stepStars(st, v, env);
    ST.starsPress(st);
    const during = K.parseValues(STARFIELD_PLUS_DEF, { ...SD, mode: 'rush', flybys: fb });
    for (let n = 0; n < 40; n += 1) ST.stepStars(st, during, env);
    return [st.camera.x, st.camera.y, st.camera.z, st.camera.yaw, st.camera.pitch];
  };
  assert.deepEqual(jump(100), jump(0), 'a warp jump carries straight on');

  // The system it leans toward never jumps to another repeat of the universe mid-pass (RUSH repeats every 300 up and down, and
  // a system is chosen from farther than that: review finding). Step to step it moves only as far as the flight goes.
  const jumps = (changes) => {
    const env = { w: W, h: H, pointer: null, solids: [], random: () => 0.5 };
    const v = K.parseValues(STARFIELD_PLUS_DEF, { ...SD, mode: 'rush', flybys: 100, ...changes });
    const st = ST.newStars(W, H);
    let [last, lastY, worst, far] = [-1, 0, 0, 0];
    for (let n = 0; n < 7200; n += 1) {
      // With STEER on, the pointer is on the desk near the top for four seconds in every ten: the flight climbs, then the
      // pointer goes and the fly-bys take over again.
      env.pointer = v.steer === true && n % 600 < 240 ? { x: W / 2, y: 2, down: false } : null;
      ST.stepStars(st, v, env);
      const k = st.flyBy;
      if (k < 0) {
        last = -1;
        continue;
      }
      const ry = wrapTo(st.systems[k].y + st.sb.off[k * 3 + 1] - st.camera.y, 300);
      if (k === last) worst = Math.max(worst, Math.abs(ry - lastY));
      far = Math.max(far, Math.abs(ry));
      [last, lastY] = [k, ry];
    }
    return [worst, far];
  };
  for (const changes of [{}, { spin: 60 }, { speed: 100, reverse: true }, { spin: -40, speed: 80 }, { steer: true }]) {
    const [worst, far] = jumps(changes);
    assert.ok(worst < 50, `the system it leans toward stays where it is, never a repeat 300 away (${JSON.stringify(changes)}: worst ${worst.toFixed(1)} a step)`);
    // Kept well inside the repeat: never more than a third of it above or below (one step's climb over, at most).
    assert.ok(far <= 103, `the system it leans toward is never more than 100 above or below, so never near the next repeat (${JSON.stringify(changes)}: ${far.toFixed(1)})`);
  }
}

/* ------------------------------------------------------------------ 5h. DUST LIGHT (STARFIELDPLUS-3 step 4) */
// The near dust takes the colour of the sun it is near, and a dust streak stops short of the middle of the screen
// (SPEC-backgrounds.md "STARFIELDPLUS-3, five more steps", step 4). DUST LIGHT 0 is the sky of step 3 (ca10242c) dot for dot:
// fingerprints taken from that code (one drawing after the steps, so no streak is in them and the clamp cannot show).
{
  const crypto = require('node:crypto');
  const hash = (px) => crypto.createHash('sha1').update(Buffer.from(px.buffer)).digest('hex').slice(0, 16);
  const wrapTo = (value, span) => value - span * Math.round(value / span);

  // The knob: in SKY under DUST, 0 to 100, 50 to start with, every look at 50.
  const knob = STARFIELD_PLUS_DEF.knobs.find((kn) => kn.key === 'dustlight');
  assert.ok(knob && knob.tab === 'sky' && knob.label === 'DUST LIGHT' && knob.min === 0 && knob.max === 100 && /0: WHITE DUST/.test(knob.tip), 'a DUST LIGHT knob in SKY, 0 to 100, explained');
  assert.equal(SD.dustlight, 50, 'DUST LIGHT 50 to start with');
  for (const lk of STARFIELD_PLUS_DEF.looks) assert.equal(lk.values.dustlight, 50, `look ${lk.id} has DUST LIGHT 50`);
  const order = STARFIELD_PLUS_DEF.knobs.filter((kn) => kn.tab === 'sky').map((kn) => kn.key);
  assert.equal(order[order.indexOf('dust') + 1], 'dustlight', 'under DUST');

  // The rush's closest pass by a coloured sun in its first 40 s, and the moment it is farthest from every sun (frames into the rush).
  const env = () => ({ w: W, h: H, pointer: null, solids: [], random: () => 0.5 });
  const sunsAt = () => {
    const v = K.parseValues(STARFIELD_PLUS_DEF, { ...SD, mode: 'rush' });
    const st = ST.newStars(W, H);
    const count = Math.round(v.systems);
    let [pass, passD, dark, darkD] = [0, Infinity, 0, -Infinity];
    for (let n = 1; n <= 2400; n += 1) {
      ST.stepStars(st, v, env());
      if (n < 300) continue;
      let best = Infinity;
      for (let k = 0; k < count; k += 1) {
        const s = st.systems[k];
        const d = Math.hypot(wrapTo(s.x + st.sb.off[k * 3] - st.camera.x, ST.REPEAT), wrapTo(s.y + st.sb.off[k * 3 + 1] - st.camera.y, 300), wrapTo(s.z + st.sb.off[k * 3 + 2] - st.camera.z, ST.REPEAT));
        // How far past the reach of its light at DUST LIGHT 100 (three times its reach), less the dust's box (46 across).
        best = Math.min(best, d - s.reach * 3 - 46);
        // The pass: by a coloured sun (a white one lights its dust white; SUN_HEAT's fifth heat is white).
        if (Math.floor(s.heat * 6) !== 4 && d / s.reach < passD) [pass, passD] = [n, d / s.reach];
      }
      if (best > darkD) [dark, darkD] = [n, best];
    }
    return { pass, passD, dark, darkD };
  };
  const { pass, passD, dark, darkD } = sunsAt();
  console.log(`  dust light: the closest pass at frame ${pass} (${passD.toFixed(1)} of its reach), the darkest moment at ${dark}`);
  assert.ok(passD < 3 && darkD > 10, `the rush passes a sun close (at ${pass}, ${passD.toFixed(1)} of its reach) and has dark between (at ${dark}, ${darkD.toFixed(0)} past every sun's light)`);

  // One drawing after the steps (so the dust shows as specks, with no streak).
  const once = (changes, frames) => {
    const v = K.parseValues(STARFIELD_PLUS_DEF, { ...SD, ...changes });
    const st = ST.newStars(W, H);
    for (let n = 0; n < frames; n += 1) ST.stepStars(st, v, env());
    const px = new Uint32Array(W * H);
    ST.renderStars(st, v, px, palette);
    return px;
  };
  const print = (changes, frames) => hash(once(changes, frames));
  const skies = (changes) => [
    print({ mode: 'rush', ...changes }, pass),
    print({ mode: 'rush', ...changes }, 1200),
    print({ ...STARFIELD_PLUS_DEF.looks.find((l) => l.id === 'rush').values, ...changes }, 1500),
    print({ holes: 0, ...changes }, 900),
  ];
  // (R1201-27, 2026-12-01: re-taken where a close sun is in the view: its new surface. Every rule's sky moved the same way.)
  // (TURNS, 2026-12-11, Luke's "3 in 10 odd": re-taken, the planets close by turning on their own axes, fixed among the stars.)
  const OLD_SKY = ['c1647d0b90ce1b43', '13f557bd703fc772', 'fa05516e5fdad539', 'e988956e2d0ecb35'];
  assert.deepEqual(stagesOff(() => skies({ dustlight: 0 })), OLD_SKY, 'DUST LIGHT 0: the sky as before, dot for dot');
  assert.notEqual(stagesOff(() => skies({}))[0], OLD_SKY[0], 'DUST LIGHT 50 changes the sky at a pass');

  // Near a sun the dust takes its colour, more at 100 than at 50; in the dark between the suns nothing changes.
  const changed = (frames, light) => {
    const [a, b] = [once({ mode: 'rush', dustlight: 0 }, frames), once({ mode: 'rush', dustlight: light }, frames)];
    let n = 0;
    for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) n += 1;
    return n;
  };
  const [near50, near100, dark100] = [changed(pass, 50), changed(pass, 100), changed(dark, 100)];
  console.log(`  dust light: at a pass ${near50} dust cells take the sun's light at 50, ${near100} at 100; in the dark between ${dark100}`);
  assert.ok(near50 >= 20, `near a sun the dust takes its colour at DUST LIGHT 50 (${near50} cells)`);
  assert.ok(near100 > near50 * 1.2, `more of it at 100 (${near100} against ${near50})`);
  assert.equal(dark100, 0, 'in the dark between the suns the dust is as it was, even at DUST LIGHT 100');
  // And it is a colour, not only a brightness: lit cells at 100 are nearer the sun's colour than at 0 (the dust's own white).
  // (Drawn with white a true grey, so any sun's colour turns it: the check's own inks have a bluish white.)
  const grey = { ...palette, white: E.pixel(200, 200, 200) };
  const onceIn = (changes) => {
    const v = K.parseValues(STARFIELD_PLUS_DEF, { ...SD, mode: 'rush', ...changes });
    const st = ST.newStars(W, H);
    for (let n = 0; n < pass; n += 1) ST.stepStars(st, v, env());
    const px = new Uint32Array(W * H);
    ST.renderStars(st, v, px, grey);
    return px;
  };
  const nothingElse = onceIn({ dust: 0 });
  const [a0, a100] = [onceIn({ dustlight: 0 }), onceIn({ dustlight: 100 })];
  let tinted = 0;
  const rgb = (p) => [p & 255, (p >>> 8) & 255, (p >>> 16) & 255];
  // A colour's direction (r, g, b over its length): brightness alone leaves a grey exactly where it was.
  const direction = (p) => { const c = rgb(p); const l = Math.hypot(...c) || 1; return c.map((x) => x / l); };
  for (let i = 0; i < a0.length; i += 1) {
    if (nothingElse[i] !== 0 || a0[i] === a100[i] || Math.max(...rgb(a0[i]), ...rgb(a100[i])) < 40) continue;
    const [d0, d1] = [direction(a0[i]), direction(a100[i])];
    if (Math.hypot(d0[0] - d1[0], d0[1] - d1[1], d0[2] - d1[2]) > 0.02) tinted += 1;
  }
  assert.ok(tinted >= 5, `the dust near the sun changes hue, not only brightness (${tinted} cells; brightness alone turns none)`);

  // In a crowd (more than six suns' light reaching the dust, at DUST LIGHT 100) the sun the camera is deepest inside the light
  // of still lights it, whatever its number: the dust turns toward that sun's colour (review finding; kept in order of number
  // it was left out in about a quarter of a rush). The moment: the first, after 1 s, where it comes after six others in range
  // by number and its colour is none of theirs (and not white). SUN_HEAT: the sun colours by heat, as in sim.ts.
  const SUN_HEAT = ['salmon', 'tangerine', 'daffodil', 'vellum', 'white', 'light-blue'];
  const heatDye = (s) => SUN_HEAT[Math.min(5, Math.floor(s.heat * 6))];
  const crowdAt = () => {
    const v = K.parseValues(STARFIELD_PLUS_DEF, { ...SD, mode: 'rush', dustlight: 100 });
    const st = ST.newStars(W, H);
    for (let n = 1; n <= 3600; n += 1) {
      ST.stepStars(st, v, env());
      if (n < 60) continue;
      const inRange = [];
      for (let k = 0; k < Math.round(v.systems); k += 1) {
        const s = st.systems[k];
        const d = Math.hypot(wrapTo(s.x + st.sb.off[k * 3] - st.camera.x, ST.REPEAT), wrapTo(s.y + st.sb.off[k * 3 + 1] - st.camera.y, 300), wrapTo(s.z + st.sb.off[k * 3 + 2] - st.camera.z, ST.REPEAT));
        if (d - s.reach * 3 <= 46 * 0.9) inRange.push({ k, edge: d - s.reach * 3, dye: heatDye(s) });
      }
      if (inRange.length <= 6) continue;
      const deepest = inRange.reduce((a, b) => (b.edge < a.edge ? b : a));
      if (inRange.indexOf(deepest) < 6 || deepest.edge > -20 || deepest.dye === 'white' || inRange.slice(0, 6).some((o) => o.dye === deepest.dye)) continue;
      return { frame: n, dye: deepest.dye, count: inRange.length };
    }
    return null;
  };
  const crowd = crowdAt();
  assert.ok(crowd, 'a crowded moment to test is found in the first minute');
  const crowdIn = (light) => {
    const v = K.parseValues(STARFIELD_PLUS_DEF, { ...SD, mode: 'rush', dustlight: light });
    const st = ST.newStars(W, H);
    for (let n = 0; n < crowd.frame; n += 1) ST.stepStars(st, v, env());
    const px = new Uint32Array(W * H);
    ST.renderStars(st, v, px, grey);
    return px;
  };
  const [c0, c100, cBare] = [crowdIn(0), crowdIn(100), (() => { const v = K.parseValues(STARFIELD_PLUS_DEF, { ...SD, mode: 'rush', dust: 0 }); const st = ST.newStars(W, H); for (let n = 0; n < crowd.frame; n += 1) ST.stepStars(st, v, env()); const px = new Uint32Array(W * H); ST.renderStars(st, v, px, grey); return px; })()];
  // Which way the sun's colour lies from the grey dust, and how many lit cells turned that way.
  const toward = direction(grey[crowd.dye]).map((x, i) => x - direction(grey.white)[i]);
  let [turned, toSun] = [0, 0];
  for (let i = 0; i < c0.length; i += 1) {
    if (cBare[i] !== 0 || c0[i] === c100[i] || Math.max(...rgb(c0[i]), ...rgb(c100[i])) < 40) continue;
    const [d0, d1] = [direction(c0[i]), direction(c100[i])];
    const moved = d1.map((x, j) => x - d0[j]);
    const size = Math.hypot(...moved);
    if (size < 0.02) continue;
    turned += 1;
    if (moved.reduce((sum, x, j) => sum + x * toward[j], 0) / (size * Math.hypot(...toward)) > 0.9) toSun += 1;
  }
  console.log(`  dust light: in a crowd of ${crowd.count} suns (frame ${crowd.frame}) ${toSun} of ${turned} turned cells take the colour of the sun it is deepest in the light of (${crowd.dye})`);
  assert.ok(turned >= 5 && toSun >= turned * 0.6, `in a crowd the dust takes the colour of the sun it is deepest in the light of, whatever its number (${toSun} of ${turned})`);

  // The streak stops short of the middle: in thin dust (5), drawn every step and every 3rd step (a busy machine), no drawing
  // lights the middle unless a speck is within 40 px of it (the step 3 engine: 11 to 46 drawings a run lit by a streak from
  // farther out, run on through the middle). What else lights the middle is taken from the same flight with no dust.
  const through = (changes, every) => {
    const mk = (ch) => ({ v: K.parseValues(STARFIELD_PLUS_DEF, { ...SD, mode: 'rush', stars: 0, galaxy: 0, nebulae: 0, holes: 0, moments: 0, systems: 0, dust: 5, ...ch }), st: ST.newStars(W, H), px: new Uint32Array(W * H) });
    const [a, b] = [mk(changes), mk({ ...changes, dust: 0 })];
    const middle = (px) => {
      for (let y = H / 2 - 2; y <= H / 2 + 2; y += 1) for (let x = W / 2 - 2; x <= W / 2 + 2; x += 1) if (px[y * W + x] !== 0) return true;
      return false;
    };
    let [bad, seen] = [0, 0];
    for (let n = 0; n < 1800; n += 1) {
      ST.stepStars(a.st, a.v, env());
      ST.stepStars(b.st, b.v, env());
      if (n < 120 || n % every !== 0) continue;
      ST.renderStars(a.st, a.v, a.px, palette);
      ST.renderStars(b.st, b.v, b.px, palette);
      if (!middle(a.px) || middle(b.px)) continue;
      seen += 1;
      let near = false;
      for (let k = 0; k < a.st.dustX.length; k += 1) if (!Number.isNaN(a.st.dustX[k]) && Math.hypot(a.st.dustX[k] - W / 2, a.st.dustY[k] - H / 2) < 40) near = true;
      if (!near) bad += 1;
    }
    return [bad, seen];
  };
  for (const every of [1, 3]) for (const changes of [{}, { speed: 100 }]) {
    const [bad, seen] = through(changes, every);
    assert.ok(seen >= 10, `the dust lights the middle often enough to tell (${seen} drawings)`);
    assert.equal(bad, 0, `no dust streak runs on through the middle of the screen (drawn every ${every}, ${JSON.stringify(changes)}: ${bad} of ${seen})`);
  }

  // What it costs at 1920 x 1080 through the closest pass: DUST LIGHT 100 adds under 1 ms a picture to DUST LIGHT 0 (the pass
  // itself, a sun drawn large, costs what it did at step 3).
  const costAt = (light) => {
    const big = K.parseValues(STARFIELD_PLUS_DEF, { ...SD, mode: 'rush', dustlight: light });
    const bs = ST.newStars(1920, 1080);
    const bigEnv = { w: 1920, h: 1080, pointer: null, solids: [], random: () => 0.5 };
    for (let n = 0; n < pass - 30; n += 1) ST.stepStars(bs, big, bigEnv);
    const bpx = new Uint32Array(1920 * 1080);
    let spent = 0;
    for (let n = 0; n < 60; n += 1) {
      ST.stepStars(bs, big, bigEnv);
      const t0 = process.hrtime.bigint();
      ST.renderStars(bs, big, bpx, palette);
      spent += Number(process.hrtime.bigint() - t0) / 1e6;
    }
    return spent / 60;
  };
  costAt(0);
  // The best of three each, taken in turn: one run caught by a pause of the machine (44.7 ms beside 31.4 in a probe, with the
  // eye at the same levels frame for frame at both settings) is not what DUST LIGHT costs.
  let [cost0, cost100] = [Infinity, Infinity];
  for (let r = 0; r < 3; r += 1) [cost0, cost100] = [Math.min(cost0, costAt(0)), Math.min(cost100, costAt(100))];
  console.log(`  dust light: ${cost0.toFixed(2)} ms a picture at 1920 x 1080 through the pass at DUST LIGHT 0, ${cost100.toFixed(2)} at 100`);
  timed(cost100 - cost0 < 1, `DUST LIGHT 100 adds under 1 ms a picture (${cost0.toFixed(2)} -> ${cost100.toFixed(2)})`);
}

/* ------------------------------------------------------------------ 6. what it costs */
{
  // 1920 x 1080 at three pixels a dot.
  const [w, h] = [640, 360];
  const values = vals({ twinkle: 20 });
  const env = envOf(w, h);
  const state = engine.init(env, values);
  const pixels = new Uint32Array(w * h);
  for (let n = 0; n < 60; n += 1) {
    engine.step(state, values, env);
    engine.render(state, values, pixels, palette, env);
  }
  const frames = 600;
  const start = process.hrtime.bigint();
  let worst = 0;
  for (let n = 0; n < frames; n += 1) {
    const one = process.hrtime.bigint();
    engine.step(state, values, env);
    engine.render(state, values, pixels, palette, env);
    worst = Math.max(worst, Number(process.hrtime.bigint() - one) / 1e6);
  }
  const mean = Number(process.hrtime.bigint() - start) / 1e6 / frames;
  console.log(`  cost at 1920x1080 (640x360 dots): ${mean.toFixed(2)} ms a frame on average, worst ${worst.toFixed(2)} ms (budget 8)`);
  timed(mean < 8, `a step and a picture under 8 ms on average (${mean.toFixed(2)})`);
  const rushValues = vals({ mode: 'rush', speed: 100, dust: 100, nebulae: 100, warp: 100, galaxy: 100 });
  const t0 = process.hrtime.bigint();
  for (let n = 0; n < frames; n += 1) {
    engine.step(state, rushValues, env);
    engine.render(state, rushValues, pixels, palette, env);
  }
  const rushMean = Number(process.hrtime.bigint() - t0) / 1e6 / frames;
  console.log(`  cost of a full rush (dust, nebulae, streaks all up, GALAXY 100): ${rushMean.toFixed(2)} ms a frame on average`);
  timed(rushMean < 8, `a full rush under 8 ms a frame (${rushMean.toFixed(2)})`);
  // A busy sandbox: five showers and two black holes thrown in, drifting.
  const busy = engine.init(env, values);
  for (let n = 0; n < 5; n += 1) engine.action(busy, 'shower', values, env);
  engine.action(busy, 'hole', values, env);
  engine.action(busy, 'nova', values, env);
  const t1 = process.hrtime.bigint();
  for (let n = 0; n < frames; n += 1) {
    engine.step(busy, values, env);
    engine.render(busy, values, pixels, palette, env);
  }
  const busyMean = Number(process.hrtime.bigint() - t1) / 1e6 / frames;
  console.log(`  cost of a busy sandbox (${busy.sb.free.length} bodies added, a nova's sparks): ${busyMean.toFixed(2)} ms a frame on average`);
  timed(busyMean < 8, `a busy sandbox under 8 ms a frame (${busyMean.toFixed(2)})`);
  // A black hole filling the view (STARFIELDPLUS-3 step 2): the bending at its biggest, every frame.
  const near = engine.init(env, values);
  engine.step(near, values, env);
  const nh = near.holes[0];
  // Timed with the far stages on and off by turns, five rounds of 300 pictures each, so a machine that is busy for a while
  // slows both alike; the middle round of each is the figure (R1201-11, the coordinator's ruling, 2026-12-01).
  const holeRound = () => {
    const t2 = process.hrtime.bigint();
    for (let n = 0; n < 300; n += 1) {
      Object.assign(near.camera, { x: nh.x, y: nh.y, z: nh.z - 6, yaw: 0, pitch: 0 });
      U.aimCamera(near.camera);
      engine.render(near, values, pixels, palette, env);
    }
    return Number(process.hrtime.bigint() - t2) / 1e6 / 300;
  };
  const middle = (xs) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];
  const [holeOn, holeOff] = [[], []];
  for (let round = 0; round < 5; round += 1) {
    holeOn.push(holeRound());
    holeOff.push(stagesOff(holeRound));
  }
  const [nearMean, nearOff] = [middle(holeOn), middle(holeOff)];
  const figures = (xs) => xs.map((x) => x.toFixed(2)).join(' ');
  console.log(`  cost of a black hole filling the view (the sky bent at its biggest): ${nearMean.toFixed(2)} ms a picture, middle of five (far stages on ${figures(holeOn)}; off ${figures(holeOff)})`);
  // The far stages add at most 15% to it: judged on any machine, busy or not, since both sides ran on the same one.
  timed(nearMean <= nearOff * 1.15, `a black hole filling the view: the far stages add under 15% (${nearMean.toFixed(2)} on against ${nearOff.toFixed(2)} off)`);
  // The 8 ms itself judges the machine as much as the code: when this check's own 1920 picture (above) runs over 1.5 times its
  // quiet figure, the machine is busy (Luke's game on SERVER, 2026-12-01: 7.40 against 3.91) and it is not judged.
  const QUIET_1920 = 3.91;
  if (mean > QUIET_1920 * 1.5) {
    console.log(`  (NOT JUDGED: SERVER is busy: ${mean.toFixed(2)} against ${QUIET_1920.toFixed(2)}) a black hole filling the view under 8 ms a picture (${nearMean.toFixed(2)})`);
  } else {
    timed(nearMean < 8, `a black hole filling the view under 8 ms a picture (${nearMean.toFixed(2)})`);
  }
  // A crowd of black holes added with POWERS, all close (code review): at most eight bent a frame, about two screens of sky.
  const crowd = engine.init(env, values);
  engine.action(crowd, 'nearest', values, env);
  for (let n = 0; n < 300; n += 1) engine.step(crowd, values, env);
  engine.action(crowd, 'hole', values, env);
  engine.step(crowd, values, env);
  // Holes added in one spot swallow each other, so the crowd is set out by hand: thirty, 6 to 18 ahead, spread over the view.
  const HOLE_KIND = require(path.join(OUT, 'starfieldplus/powers.js')).HOLE;
  const first = crowd.sb.free.find((b) => b.kind === HOLE_KIND);
  const cc = crowd.camera;
  for (let n = 0; n < 30; n += 1) {
    const [d, ox, oy] = [6 + (n % 5) * 3, (((n * 37) % 11) - 5) * 1.6, (((n * 53) % 7) - 3) * 1.1];
    crowd.sb.free.push({ ...first, x: cc.x + cc.fx * d + cc.rx * ox + cc.ux * oy, y: cc.y + cc.fy * d + cc.ry * ox + cc.uy * oy, z: cc.z + cc.fz * d + cc.rz * ox + cc.uz * oy });
  }
  const holesAdded = crowd.sb.free.filter((b) => b.kind === HOLE_KIND).length;
  const t3 = process.hrtime.bigint();
  for (let n = 0; n < frames; n += 1) engine.render(crowd, values, pixels, palette, env);
  const crowdMean = Number(process.hrtime.bigint() - t3) / 1e6 / frames;
  console.log(`  cost of ${holesAdded} black holes added with POWERS round a visit: ${crowdMean.toFixed(2)} ms a picture on average`);
  assert.ok(holesAdded >= 20, `a crowd of black holes added (${holesAdded})`);
  timed(crowdMean < 8, `a crowd of black holes under 8 ms a picture (${crowdMean.toFixed(2)})`);
}

/* ------------------------------------------------------------------ 5i. AFTERGLOW (STARFIELDPLUS-3 step 5) */
// Whatever moves glows on behind it (SPEC-backgrounds.md "STARFIELDPLUS-3, five more steps", step 5). AFTERGLOW 0 is the sky of
// step 4 dot for dot IN MOTION: fingerprints of whole sequences of drawings (Temp/step5-prints.cjs on the step 4 code).
{
  // The knob: in FLIGHT under TIME and BACKWARDS, 0 to 100, 10 to start with, every look at 10 (R1201-31; 30 until 2026-12-01).
  const knob = STARFIELD_PLUS_DEF.knobs.find((kn) => kn.key === 'afterglow');
  assert.ok(knob && knob.kind === 'range' && knob.tab === 'flight' && knob.label === 'AFTERGLOW' && knob.min === 0 && knob.max === 100 && /0: NO GLOW, AS BEFORE/.test(knob.tip), 'an AFTERGLOW knob in FLIGHT, 0 to 100, explained');
  assert.equal(SD.afterglow, 10, 'AFTERGLOW 10 to start with (R1201-31)');
  for (const lk of STARFIELD_PLUS_DEF.looks) assert.equal(lk.values.afterglow, 10, `look ${lk.id} has AFTERGLOW 10`);
  const order = STARFIELD_PLUS_DEF.knobs.filter((kn) => kn.tab === 'flight').map((kn) => kn.key);
  assert.deepEqual(order.slice(order.indexOf('time')), ['time', 'backwards', 'afterglow'], 'under TIME and BACKWARDS, last in FLIGHT');
  close(ST.afterglowHalf(vals({ afterglow: 10 })), 0.04, 1e-9, 'a half-life of 0.04 s at 10, the default');
  close(ST.afterglowHalf(vals({ afterglow: 30 })), 0.36, 1e-9, 'a half-life of 0.36 s at 30');
  close(ST.afterglowHalf(vals({ afterglow: 50 })), 1, 1e-9, 'a half-life of 1 s at 50');
  close(ST.afterglowHalf(vals({ afterglow: 100 })), 4, 1e-9, 'a half-life of 4 s at 100');

  // AFTERGLOW 0: every drawing of four sequences (DRIFT, RUSH drawn every 3rd step, POP, a FOLLOW) as step 4 drew it.
  const { spawnSync } = require('node:child_process');
  const prints = (glow) => JSON.parse(spawnSync(process.execPath, [path.join(__dirname, 'step5-prints.cjs'), OUT, String(glow), ...(SG.STAGES.on ? [] : ['--stages-off'])], { encoding: 'utf8' }).stdout);
  // (R1201-27, 2026-12-01: re-taken for the close sun's new surface. The compiled engine differs from step 4's only in sunClose(),
  // drawn only for a sun over CLOSE.sun cells: all four sequences pass one. Main's code still gives the old four.)
  // (R1201-40 push 4, 2026-12-02: re-taken again for BOUNCE, RIPPLE, the rungs' SLACK and EYE ADJUSTING, which change RUSH, POP
  // and the FOLLOW. With those four switched off in a copy of the compiled code (Temp/p4-neutral.cjs) the four come back as
  // R1201-27 left them, '789582595621fac8', '4e9cdd04a789216d', '92a7a2d3a1590a27', '9eaf23e880232844', dot for dot.)
  // (2026-12-04: RUSH's re-taken once more, the eye no longer adjusting out of a visit; the neutral copy still gives the four.)
  // (TURNS, 2026-12-11, Luke's "3 in 10 odd": re-taken, the planets close by turning on their own axes, fixed among the stars.)
  const OLD_MOTION = ['789582595621fac8', '5bec5c1ff0273915', 'f5a26d17026357b5', 'cbccce04aa8e735b'];
  assert.deepEqual(stagesOff(() => prints(0)), OLD_MOTION, 'AFTERGLOW 0: every drawing in motion as before, dot for dot');
  const at30 = stagesOff(() => prints(30));
  for (let n = 0; n < OLD_MOTION.length; n += 1) assert.notEqual(at30[n], OLD_MOTION[n], `AFTERGLOW 30 changes sequence ${n + 1}`);

  // What moves leaves a tail: in a FOLLOW (the stars sweep past), cells lit now that nothing is drawn on (the glow), more at
  // 100 than at 30; and each glowing cell is dimmer than when it was drawn.
  const tails = (glow) => {
    const v = vals({ afterglow: glow });
    const v0 = vals({ afterglow: 0 });
    const [a, b] = [ST.newStars(W, H), ST.newStars(W, H)];
    ST.actOn(a, 'follow', v, envOf());
    ST.actOn(b, 'follow', v0, envOf());
    const [pa, pb] = [new Uint32Array(W * H), new Uint32Array(W * H)];
    for (let n = 0; n < 600; n += 1) {
      ST.stepStars(a, v, envOf());
      ST.stepStars(b, v0, envOf());
      ST.renderStars(a, v, pa, palette);
      ST.renderStars(b, v0, pb, palette);
    }
    let [glowing, brighter] = [0, 0];
    for (let i = 0; i < pa.length; i += 1) {
      if (pb[i] === 0 && pa[i] !== 0) glowing += 1;
      if (pb[i] !== 0 && pa[i] !== pb[i]) {
        // Where something is drawn the glow can only make it brighter, colour by colour, never darker.
        for (const s of [0, 8, 16]) if (((pa[i] >>> s) & 255) < ((pb[i] >>> s) & 255)) brighter = -1e9;
        brighter += 1;
      }
    }
    return { glowing, brighter };
  };
  const [t30, t100] = [tails(30), tails(100)];
  console.log(`  afterglow: in a FOLLOW ${t30.glowing} cells glow on at 30, ${t100.glowing} at 100`);
  assert.ok(t30.glowing >= 30, `what moves leaves a glow at AFTERGLOW 30 (${t30.glowing} cells)`);
  assert.ok(t100.glowing > t30.glowing * 2, `far more at 100 (${t100.glowing} against ${t30.glowing})`);
  assert.ok(t30.brighter >= 0 && t100.brighter >= 0, 'the glow never darkens what is drawn');

  // The fade, on the engine's own clock: one white dot, then bare drawings for half a second at a half-life of 0.5 s, drawn
  // every step (30 drawings) or every 3rd step (10): about half as bright either way, and gone after long enough.
  const dot = (every) => {
    const kept = new Float32Array([240, 240, 240]);
    const px = new Uint32Array(1);
    for (let n = 0; n < 30 / every; n += 1) {
      px[0] = 0;
      ST.layGlow(kept, kept, px, 0.5 ** ((every / 60) / 0.5));
    }
    return px[0] & 255;
  };
  // One half-life fades toward GLOW_SINK (128) below black: (240 + 128) / 2 - 128 = 56.
  const [each, third] = [dot(1), dot(3)];
  console.log(`  afterglow: a white dot (240) after one half-life (0.5 s): ${each} drawn every step, ${third} every 3rd`);
  assert.ok(Math.abs(each - 56) <= 2 && Math.abs(third - 56) <= 2, `the same fade after one half-life however often it is drawn (${each}, ${third})`);
  // A faint dot goes far sooner than a bright one (the faint galaxy band does not smear while a planet leaves its tail).
  const lasts = (from, half) => {
    const kept = new Float32Array([from, from, from]);
    const px = new Uint32Array(1);
    let n = 0;
    for (; n < 2000 && kept[0] + kept[1] + kept[2] !== 0; n += 1) {
      px[0] = 0;
      ST.layGlow(kept, kept, px, 0.5 ** (1 / 60 / half));
    }
    return { n, kept, px };
  };
  const [faint, bright] = [lasts(60, 1).n, lasts(240, 1).n];
  console.log(`  afterglow: at a half-life of 1 s a faint dot (60) glows ${faint} drawings, a bright one (240) ${bright}`);
  assert.ok(faint * 2.5 < bright, `a faint glow goes far sooner than a bright one (${faint} against ${bright})`);
  {
    const { n, kept, px } = lasts(255, 4);
    assert.ok(kept[0] === 0 && kept[2] === 0 && px[0] === 0, 'a glow fades back to bare (0, the ground shows) at last');
    assert.ok(n > 300 && n < 450, `a bright one lasts about 6 s at AFTERGLOW 100 (${n} drawings)`);
  }

  // The same in the engine: a kept drawing of grey 200 everywhere, then half a second at a half-life of 1 s (AFTERGLOW 50),
  // drawn every step (30 drawings), every 3rd (as a thread behind) or every 10th (a slow page, inside GLOW_GAP): a bare dot
  // shows (200 + 128) x 0.707 - 128 = 104 every way (by the time passed, not by the drawings).
  const engineFade = (every) => {
    const v = vals({ afterglow: 50 });
    const st = ST.newStars(W, H);
    const px = new Uint32Array(W * H);
    for (let n = 0; n < 10; n += 1) ST.stepStars(st, v, envOf());
    ST.renderStars(st, v, px, palette);
    st.glow.fill(200);
    for (let n = 1; n <= 30; n += 1) {
      ST.stepStars(st, v, envOf());
      if (n % every === 0) ST.renderStars(st, v, px, palette);
    }
    const bare = new Uint32Array(W * H);
    ST.renderStars(st, vals({ afterglow: 0 }), bare, palette);
    const i = bare.findIndex((p) => p === 0);
    return px[i] & 255;
  };
  const [eachStep, byThree, byTen] = [engineFade(1), engineFade(3), engineFade(10)];
  console.log(`  afterglow: in the engine, grey 200 after half a second at a half-life of 1 s: ${eachStep} drawn every step, ${byThree} every 3rd, ${byTen} every 10th`);
  assert.ok([eachStep, byThree, byTen].every((x) => Math.abs(x - 104) <= 3), `the glow fades by the time passed, not by the drawings (${eachStep}, ${byThree}, ${byTen})`);

  // Off at once: from 100 to 0 the next drawing is the sky with no glow; a new size of sky or a long gap starts afresh.
  {
    const v = vals({ afterglow: 100 });
    const st = ST.newStars(W, H);
    const px = new Uint32Array(W * H);
    for (let n = 0; n < 300; n += 1) {
      ST.stepStars(st, vals({ afterglow: 100, drift: 100 }), envOf());
      ST.renderStars(st, v, px, palette);
    }
    const copy = JSON.parse(JSON.stringify({ clock: st.clock }));
    const v0 = vals({ afterglow: 0 });
    ST.renderStars(st, v0, px, palette);
    assert.ok(st.glow === null && st.glowBase === null, 'AFTERGLOW 0 keeps nothing');
    const bare = new Uint32Array(W * H);
    ST.renderStars(st, v0, bare, palette);
    assert.deepEqual(px, bare, 'turned to 0 the glow is gone at once');
    assert.equal(copy.clock, st.clock, 'drawing moves no clock');
    // The drawing before the gap has GLOW and ORBITS up (more than the one after), so a faded copy of it would show.
    ST.renderStars(st, vals({ afterglow: 100, glow: 100, orbits: 100 }), px, palette);
    st.clock += 2;
    const fresh = new Uint32Array(W * H);
    ST.renderStars(st, vals({ afterglow: 100, glow: 0, orbits: 0 }), fresh, palette);
    const plain = new Uint32Array(W * H);
    ST.renderStars(st, vals({ afterglow: 0, glow: 0, orbits: 0 }), plain, palette);
    assert.deepEqual(fresh, plain, 'after a gap of more than a quarter of a second the glow starts afresh');
    st.glow = new Float32Array(5);
    const resized = new Uint32Array(W * H);
    ST.renderStars(st, v, resized, palette);
    ST.renderStars(st, v0, plain, palette);
    assert.deepEqual(resized, plain, 'a kept drawing of another size (a new size of sky) starts the glow afresh');
    ST.renderStars(st, v, resized, palette);
    assert.equal(st.glow.length, W * H * 3, 'kept at the new size');
  }

  // A sky at rest (the one still picture under reduced motion) drawn again with a knob turned down shows the change at once:
  // the same instant is never laid on itself. And in motion, drawing one instant again changes nothing (a screen drawing
  // faster than the steps does not pile the glow up).
  {
    const st = ST.newStars(W, H);
    for (let n = 0; n < 200; n += 1) ST.stepStars(st, vals({ afterglow: 100 }), envOf());
    const px = new Uint32Array(W * H);
    ST.renderStars(st, vals({ afterglow: 100, glow: 100, orbits: 100 }), px, palette);
    ST.renderStars(st, vals({ afterglow: 100, glow: 0, orbits: 0 }), px, palette);
    const plain = new Uint32Array(W * H);
    const twin = ST.newStars(W, H);
    for (let n = 0; n < 200; n += 1) ST.stepStars(twin, vals({ afterglow: 100 }), envOf());
    ST.renderStars(twin, vals({ afterglow: 0, glow: 0, orbits: 0 }), plain, palette);
    assert.deepEqual(px, plain, 'a sky at rest drawn again with GLOW and ORBITS at 0 shows them gone at once');
    // DUST 0: the near dust is drawn over the glow, never kept in it, and streaks from where it was last drawn, so
    // drawing it twice shortens its own streaks (step 4's way); this rule is about the glow.
    const v = vals({ afterglow: 100, dust: 0 });
    for (let n = 0; n < 60; n += 1) {
      ST.stepStars(st, v, envOf());
      ST.renderStars(st, v, px, palette);
    }
    const again = new Uint32Array(W * H);
    ST.renderStars(st, v, again, palette);
    ST.renderStars(st, v, again, palette);
    assert.deepEqual(again, px, 'one instant drawn again and again is the same picture');
  }

  // Reduced motion (CanvasBackdrop's still sky): stillSteps steps out of sight, then one frame; a knob moved makes another the
  // same way, and a key (the wheel, the arrows) paints at once. None of them glows: each is the plain drawing. (DUST 0: the
  // near dust streaks from where it was last drawn, step 4's way, whatever AFTERGLOW is.)
  {
    const env = envOf();
    const v = vals({ afterglow: 100, dust: 0 });
    const v0 = vals({ afterglow: 0, dust: 0 });
    const st = engine.init(env, v);
    const still = () => {
      for (let n = 0; n < engine.stillSteps; n += 1) engine.step(st, v, env);
      const px = new Uint32Array(W * H);
      engine.render(st, v, px, palette, env);
      return px;
    };
    // The plain drawing of the same instant, leaving what the glow keeps as it was (drawn at 0 it would drop it).
    const plainNow = () => {
      const kept = { glow: st.glow, glowAt: st.glowAt, glowBase: st.glowBase, glowBaseAt: st.glowBaseAt };
      const px = new Uint32Array(W * H);
      engine.render(st, v0, px, palette, env);
      Object.assign(st, kept);
      return px;
    };
    let shown = still();
    assert.deepEqual(shown, plainNow(), 'under reduced motion the still frame does not glow');
    shown = still();
    assert.deepEqual(shown, plainNow(), 'under reduced motion a second still frame (a knob moved) shows no ghost of the first');
    still();
    engine.action(st, 'wheel-in', v, env);
    const keyed = new Uint32Array(W * H);
    engine.render(st, v, keyed, palette, env);
    assert.deepEqual(keyed, plainNow(), 'under reduced motion a key paints the sky plain, no ghost of the frame before');
  }

  // The cost at 1920 x 1080 with GRID 3 (640 x 360 dots): the glow pass goes over every dot of the sky, about 2 to 3 ms a
  // picture measured; AFTERGLOW 100 keeps the same drift under the engine's 8 ms and adds under 4.
  {
    const [bw, bh] = [640, 360];
    const env = envOf(bw, bh);
    const cost = (glow) => {
      const v = vals({ afterglow: glow });
      const st = ST.newStars(bw, bh);
      const px = new Uint32Array(bw * bh);
      for (let n = 0; n < 120; n += 1) {
        ST.stepStars(st, v, env);
        ST.renderStars(st, v, px, palette);
      }
      const t = process.hrtime.bigint();
      for (let n = 0; n < 120; n += 1) {
        ST.stepStars(st, v, env);
        ST.renderStars(st, v, px, palette);
      }
      return Number(process.hrtime.bigint() - t) / 1e6 / 120;
    };
    cost(100);
    const [off, on] = [cost(0), cost(100)];
    console.log(`  afterglow: a step and a picture at 1920 x 1080 ${off.toFixed(2)} ms at 0, ${on.toFixed(2)} ms at 100`);
    timed(on < 8 && on - off < 4, `AFTERGLOW 100 keeps a drift under the 8 ms budget and adds under 4 ms a picture (${off.toFixed(2)} -> ${on.toFixed(2)})`);
  }
}

/* ------------------------------------------------------------------ 10b. A UNIVERSE PER STATE (SPEC-starfield-3 R1, 2026-12-06) */
{
  // For CYCLICAL OMEGA's dive (push 2): a state may be given a galaxy of its own. Given nothing (every pin in this check), it
  // is THE universe, its holes and the browser's atlas, as STARFIELDPLUS always had; given its own, nothing of it reaches THE
  // universe's atlas unless a store is passed.
  const A = require(path.join(OUT, 'starfieldplus/atlas.js'));
  const env = envOf();
  const values = vals({ moments: 0 });
  const wasStore = A.atlasStore.current;
  try {
    const shared = { loads: 0, saves: 0 };
    A.atlasStore.current = {
      load: (done) => {
        shared.loads += 1;
        done([5]);
      },
      save: () => {
        shared.saves += 1;
      },
    };
    const home = ST.newStars(W, H);
    const home2 = engine.init(env, values);
    assert.ok(home.systems === home2.systems && home.holes === home2.holes, 'R1: given nothing, every state shares one universe and its holes');
    const seedSky = (systems) => JSON.stringify(systems.slice(0, 12).map((sys) => [sys.x, sys.y, sys.z, sys.heat, sys.planets.length]));
    assert.equal(seedSky(home.systems), seedSky(U.makeUniverse(U.UNIVERSE_SEED)), 'R1: and it is THE universe (seed 1998)');
    assert.equal(seedSky(home.holes.map((hole) => ({ ...hole, heat: 0, planets: [] }))), seedSky(U.makeHoles(home.systems).map((hole) => ({ ...hole, heat: 0, planets: [] }))), 'R1: with THE holes');
    assert.deepEqual([home.atlasKeeper, home.atlas[5], home.atlasCount], ['shared', 1, 1], 'R1: and the browser\'s atlas');

    const other = U.makeUniverse(U.UNIVERSE_SEED + 1);
    const g = ST.newStars(W, H, { systems: other });
    assert.ok(g.systems === other, 'R1: a galaxy of its own is the one given');
    assert.equal(seedSky(g.holes.map((hole) => ({ ...hole, heat: 0, planets: [] }))), seedSky(U.makeHoles(other).map((hole) => ({ ...hole, heat: 0, planets: [] }))), 'R1: its holes made from its own systems');
    assert.ok(g.holes !== home.holes, 'R1: not THE holes');
    assert.deepEqual([g.atlasKeeper, g.atlas[5], g.atlasCount], [null, 0, 0], 'R1: and none of THE universe\'s atlas');
    const [loads, saves] = [shared.loads, shared.saves];
    for (let n = 0; n < 30; n += 1) engine.step(g, values, env);
    engine.action(g, 'nearest', values, env);
    engine.action(g, 'forget', values, env);
    engine.action(g, 'nearest', values, env);
    assert.deepEqual([g.atlasCount, shared.loads, shared.saves], [1, loads, saves], 'R1: a find in it is marked in its own atlas, and THE universe\'s store is never read or written');

    const own = { list: [], saves: 0 };
    const g2 = ST.newStars(W, H, { systems: other, atlas: { load: (done) => done([2]), save: (list) => { own.list = list.slice(); own.saves += 1; } } });
    assert.deepEqual([g2.atlas[2], g2.atlasCount], [1, 1], 'R1: given a store, its atlas comes from it');
    engine.action(g2, 'nearest', values, env);
    assert.ok(own.saves >= 1 && own.list.includes(g2.visit.system) && shared.saves === saves, 'R1: and its finds are written there, not to THE universe\'s');
    const g3 = ST.newStars(W, H, { atlas: null });
    assert.deepEqual([g3.atlasKeeper, g3.atlasCount, g3.systems === home.systems], [null, 0, true], 'R1: THE universe with its atlas off');

    const holes = U.makeHoles(other, 99);
    assert.ok(ST.newStars(W, H, { systems: other, holes }).holes === holes, 'R1: holes given are the ones used');
    assert.throws(() => ST.newStars(W, H, { systems: [...other, ...other] }), /at most 320/, 'R1: more systems than the state holds is refused');

    // Drawn: the given galaxy is the sky (another sky from the same camera), THE universe's the same as before.
    const a = engine.init(env, values);
    const b = ST.newStars(W, H, { systems: other });
    for (let n = 0; n < 40; n += 1) [a, b].forEach((st) => engine.step(st, values, env));
    const [pa, pb] = [picture(a, values), picture(b, values)];
    let differ = 0;
    for (let i = 0; i < pa.length; i += 1) if (pa[i] !== pb[i]) differ += 1;
    assert.ok(differ > pa.length * 0.01, `R1: another galaxy draws another sky (${differ} of ${pa.length} cells differ)`);
  } finally {
    A.atlasStore.current = wasStore;
  }
}

/* ------------------------------------------------------------------ 10c. AN AGE PER STATE (SPEC-starfield-3 R3, 2026-12-06) */
{
  // For CYCLICAL OMEGA's phase (push 3): a galaxy may be old. Unset (every pin in this check) nothing changes; set, its suns
  // are redder, a share of them DWARF (the same ones each time), its holes larger, and THE universe's holes untouched.
  const P = require(path.join(OUT, 'starfieldplus/powers.js'));
  const env = envOf();
  const values = vals({ moments: 0 });
  const dwarfs = (st) => {
    const list = [];
    for (let k = 0; k < st.systems.length; k += 1) if (st.sb.how[k] === P.DWARF) list.push(k);
    return list;
  };
  const home = ST.newStars(W, H);
  const bornR = home.holes.map((hole) => hole.r);
  assert.deepEqual([home.age, home.holes === home.holesBorn, dwarfs(home).length], [undefined, true, 0], 'R3: unset, no age, the born holes, no dwarfs');
  assert.ok(ST.newStars(W, H, { age: undefined }).holes === home.holes, 'R3: age undefined is the same as none');

  const old = ST.newStars(W, H, { age: 1 });
  const n = old.systems.length;
  const d1 = dwarfs(old);
  // (About one in seven since THE LONG RED GLOW, 2026-12-22; half until then, and half of them white drowned the red.)
  assert.ok(old.age === 1 && d1.length > n * 0.08 && d1.length < n * 0.25, `R3: at age 1 about one in seven of the suns is DWARF (${d1.length} of ${n})`);
  assert.ok(old.holes !== home.holes && old.holes.every((hole, i) => Math.abs(hole.r - bornR[i] * (1 + ST.AGE_HOLES)) < 1e-9 && hole.x === home.holes[i].x), 'R3: its holes larger, in the same places');
  assert.deepEqual(home.holes.map((hole) => hole.r), bornR, 'R3: THE holes never change');

  const mid = ST.newStars(W, H, { age: 0.5 });
  const dm = dwarfs(mid);
  assert.ok(dm.length > 0 && dm.length < d1.length && dm.every((k) => d1.includes(k)), `R3: a younger age has fewer dwarfs, all of them among the older's (${dm.length} of ${d1.length})`);
  ST.ageStars(mid, 1);
  assert.deepEqual(dwarfs(mid), d1, 'R3: aged on, the same dwarfs as a galaxy born that old');

  const j = old.systems.findIndex((_, k) => old.sb.how[k] === P.WHOLE);
  old.sb.how[j] = P.DWARF; // as POWERS would
  ST.ageStars(old, 0);
  assert.deepEqual([dwarfs(old), old.holes === old.holesBorn, old.age], [[j], true, 0], 'R3: made young, only its age\'s dwarfs come back (one POWERS made stays), the born holes');
  ST.ageStars(old, Number.NaN);
  assert.equal(old.age, undefined, 'R3: no number, no age');

  const clr = ST.newStars(W, H, { age: 1 });
  engine.action(clr, 'clear', values, env);
  assert.deepEqual(dwarfs(clr), d1, 'R3: CLEAR puts back what POWERS did, not the age');
  const young = ST.newStars(W, H);
  young.sb.how[3] = P.DWARF;
  engine.action(young, 'clear', values, env);
  assert.equal(dwarfs(young).length, 0, 'R3: with no age, CLEAR as before');

  // Drawn. The colour alone (the age set by hand, no dwarfs or holes): in the 'sky' colours more salmon suns.
  const sky = vals({ moments: 0, colours: 'sky' });
  const [a, b] = [ST.newStars(W, H), ST.newStars(W, H)];
  b.age = 1;
  for (let m = 0; m < 40; m += 1) [a, b].forEach((st) => engine.step(st, sky, env));
  const salmon = (px) => px.reduce((c, v) => c + (v === palette.salmon ? 1 : 0), 0);
  const [pa, pb] = [picture(a, sky), picture(b, sky)];
  assert.ok(salmon(pb) > salmon(pa), `R3: an old galaxy's suns are redder (salmon cells ${salmon(pa)} young, ${salmon(pb)} old)`);
  // All of it, in the default colours: another picture.
  const [c, e] = [ST.newStars(W, H), ST.newStars(W, H, { age: 1 })];
  for (let m = 0; m < 40; m += 1) [c, e].forEach((st) => engine.step(st, values, env));
  const [pc, pe] = [picture(c, values), picture(e, values)];
  let differ = 0;
  for (let i = 0; i < pc.length; i += 1) if (pc[i] !== pe[i]) differ += 1;
  assert.ok(differ > 0, `R3: an old galaxy draws differently (${differ} cells)`);
}

/* ------------------------------------------------------------------ 10d. A STEPPER HOOK AND A FREE CAP PER STATE (SPEC-starfield-3 R4, 2026-12-06) */
{
  // For CYCLICAL OMEGA's live gravity (push 4): a state may move its free bodies its own way and hold more of them. Unset
  // (every pin in this check) STARFIELDPLUS's own step and its 160.
  const P = require(path.join(OUT, 'starfieldplus/powers.js'));
  const env = envOf();
  const values = vals({ moments: 0 });
  const home = ST.newStars(W, H);
  assert.deepEqual([home.sb.stepper, home.sb.mostFree, P.MOST_FREE, P.MOST_FREE_EVER], [null, 160, 160, 2000], 'R4: unset, no stepper and the 160');
  const sun = home.systems[0];
  const near = (st) => ({ x: st.systems[0].x + 30, y: st.systems[0].y, z: st.systems[0].z });

  // ownStep set by hand is the same as none: bodies and pushed systems where they would be.
  const [a, b] = [ST.newStars(W, H), ST.newStars(W, H)];
  b.sb.stepper = P.ownStep;
  for (const st of [a, b]) {
    P.addFree(st.sb, P.HOLE, near(st), { x: 0, y: 0, z: 0 }, 40, 1, 0.3, 0);
    P.addFree(st.sb, P.PLANET, { ...near(st), y: near(st).y + 6 }, { x: 0, y: 0, z: 3 }, 0.05, 0.3, 0.5, 0);
  }
  for (let n = 0; n < 60; n += 1) [a, b].forEach((st) => engine.step(st, values, env));
  const where = (st) => JSON.stringify([st.sb.free.map((body) => [body.x, body.y, body.z]), Array.from(st.sb.off.slice(0, 30))]);
  assert.equal(where(b), where(a), 'R4: STARFIELDPLUS\'s own step, set as the stepper, moves everything as unset does');
  assert.ok(Array.from(a.sb.off).some((v) => v !== 0), 'R4: (and something did move: a hole pulls the systems about)');

  // A stepper of its own: called twice a step (the substeps) with the step's h; what it moves is where the body goes; the
  // collisions after it stay STARFIELDPLUS's (a planet set inside a sun is swallowed with a flash, with a stepper that moves nothing).
  const c = ST.newStars(W, H);
  const calls = [];
  c.sb.stepper = (sb, systems, count, h, strength) => {
    calls.push([h, strength, count === Math.min(systems.length, count)]);
    for (const body of sb.free) body.x += 1;
  };
  const drifter = P.addFree(c.sb, P.PLANET, { x: sun.x + 200, y: sun.y + 200, z: sun.z }, { x: 0, y: 0, z: 0 }, 0.05, 0.3, 0.5, 0);
  const x0 = drifter.x;
  engine.step(c, values, env);
  assert.ok(calls.length === 2 && calls.every(([h]) => h === calls[0][0] && h !== 0), `R4: the stepper is called for each of the two substeps (${calls.length})`);
  assert.ok(Math.abs(drifter.x - x0 - 2) < 1e-9 && drifter.alive, `R4: and moves the bodies as it says, not by gravity (${drifter.x - x0})`);
  c.sb.stepper = () => {};
  const inSun = P.addFree(c.sb, P.PLANET, { x: sun.x, y: sun.y, z: sun.z }, { x: 0, y: 0, z: 0 }, 0.05, 0.3, 0.5, 0);
  const flashes = c.sb.flashes.length;
  engine.step(c, values, env);
  assert.ok(!inSun.alive && c.sb.flashes.length > flashes, 'R4: collisions stay STARFIELDPLUS\'s own whatever the stepper');

  // The cap per state: 160 unset, what it is set to (past it the oldest goes), never past MOST_FREE_EVER; CLEAR keeps both.
  const fill = (st, n) => {
    for (let i = 0; i < n; i += 1) P.addFree(st.sb, P.PLANET, { x: sun.x + 300 + i, y: sun.y + 300, z: sun.z }, { x: 0, y: 0, z: 0 }, 0.01, 0.2, 0.5, 0);
    return st.sb.free.length;
  };
  assert.equal(fill(ST.newStars(W, H), 300), 160, 'R4: unset, at most 160 free bodies');
  const d = ST.newStars(W, H);
  d.sb.mostFree = 500;
  assert.equal(fill(d, 700), 500, 'R4: set to 500, at most 500');
  const meter = engine.meters(d).find((m) => m.id === 'added');
  assert.deepEqual([meter.value, meter.most], [500, 500], 'R4: the ADDED meter reads the state\'s cap');
  const e = ST.newStars(W, H);
  e.sb.mostFree = 99999;
  assert.equal(fill(e, 2300), 2000, 'R4: never past MOST_FREE_EVER');
  assert.equal(engine.meters(e).find((m) => m.id === 'added').most, 2000, 'R4: and the meter reads the cap held to');
  const nan = ST.newStars(W, H);
  nan.sb.mostFree = Number.NaN;
  assert.deepEqual([fill(nan, 300), P.freeCap(nan.sb)], [160, 160], 'R4: a cap that is not a number is the 160');
  nan.sb.mostFree = Number.POSITIVE_INFINITY;
  assert.equal(P.freeCap(nan.sb), 2000, 'R4: a cap of Infinity is MOST_FREE_EVER');
  nan.sb.mostFree = 50;
  assert.equal(fill(nan, 1), 50, 'R4: a cap lowered while running holds from the next body added');
  const pic = picture(e, values);
  assert.ok(pic.length === W * H, 'R4: 2000 free bodies draw without trouble');
  d.sb.stepper = P.ownStep;
  engine.action(d, 'clear', values, env);
  assert.deepEqual([d.sb.free.length, d.sb.mostFree, d.sb.stepper === P.ownStep], [0, 500, true], 'R4: CLEAR empties the sandbox and keeps the stepper and the cap');
}

/* ------------------------------------------------------------------ 10e. FEATURES PER STATE (STARFIELDPLUS frozen; 2026-12-06) */
{
  // STARFIELDPLUS is frozen (tag starfieldplus-1): every addition reaches CYCLICAL OMEGA through per-state switches it leaves
  // off. Unset (every pin here) all off; terrain on draws the followed rocky planet close up by TERRAIN, as its module gate does.
  const T = require(path.join(OUT, 'starfieldplus/terrain/index.js'));
  const [SW, SH] = [480, 270];
  const env = { w: SW, h: SH, pointer: null, solids: [], random: Math.random };
  const still = vals({ moments: 0, afterglow: 0 });
  assert.equal(T.TERRAIN.on, false, 'features: the terrain module gate is off as shipped');
  assert.deepEqual(ST.newStars(W, H).features, { terrain: false, skySound: false, omega: false }, 'features: unset, all off');
  assert.deepEqual(ST.newStars(W, H, { features: { terrain: true, skySound: true } }).features, { terrain: true, skySound: true, omega: false }, 'features: given, on');
  assert.deepEqual(ST.newStars(W, H, { features: { terrain: true } }).features, { terrain: true, skySound: false, omega: false }, 'features: one given, the other off');
  assert.equal(ST.newStars(W, H, { atlas: null }).features.omega, true, "features: a galaxy of OMEGA's (an atlas of its own, or none): getting about its way");

  // Follow the first planet on the tour the terrain makes a world for, wheel in, and draw it still with terrain off and on.
  const t = engine.init(env, still);
  for (let n = 0; n < 30; n += 1) engine.step(t, still, env);
  let found = false;
  for (let n = 0; n < 250 && !found; n += 1) {
    engine.action(t, n === 0 ? 'nearest' : 'next', still, env);
    const k = t.visit.system;
    const p = t.systems[k].planets.findIndex((planet, i) => i < Math.round(still.planets) && T.terrainWorld(t.terrain, t.systems, k, i) !== null);
    if (p < 0) continue;
    for (let m = 0; m < 300; m += 1) engine.step(t, still, env);
    for (let m = 0; m <= p; m += 1) engine.action(t, 'follow', still, env);
    for (let m = 0; m < 300; m += 1) engine.step(t, still, env);
    found = t.visit.planet === p;
  }
  assert.ok(found, 'features: a rocky planet followed');
  for (let n = 0; n < 6; n += 1) engine.action(t, 'zoom-in', still, env);
  for (let m = 0; m < 200; m += 1) engine.step(t, still, env);
  const draw = () => {
    const px = new Uint32Array(SW * SH);
    ST.renderStars(t, still, px, palette, { ...env, still: true });
    return px;
  };
  const off = draw();
  t.features.terrain = true;
  let on = null;
  for (let n = 0; n < 60; n += 1) on = draw(); // its tiles bake a little each frame
  t.features.terrain = false;
  const back = draw();
  const changed = [];
  for (let i = 0; i < on.length; i += 1) if (on[i] !== off[i]) changed.push(i);
  let [mx, my] = [0, 0];
  for (const i of changed) [mx, my] = [mx + (i % SW), my + Math.floor(i / SW)];
  [mx, my] = [mx / Math.max(1, changed.length), my / Math.max(1, changed.length)];
  // (With its land drawn, every rocky planet is its land's colour from afar too, `true-colour.ts`: a dot that only changed colour.)
  const areaR = Math.sqrt(changed.length / Math.PI);
  const dots = changed.filter((i) => off[i] !== 0 && on[i] !== 0 && Math.hypot((i % SW) - mx, Math.floor(i / SW) - my) >= areaR * 1.35 + 3);
  assert.ok(dots.length < 0.03 * changed.length, `features: and other planets' dots their land's colour (${dots.length} cells)`);
  const recoloured = new Set(dots);
  const far = changed.reduce((most, i) => (recoloured.has(i) ? most : Math.max(most, Math.hypot((i % SW) - mx, Math.floor(i / SW) - my))), 0);
  assert.ok(changed.length > 500, `features: terrain on draws the followed planet another way (${changed.length} cells)`);
  assert.ok(far < areaR * 1.35 + 3, `features: and only its disc (farthest ${far.toFixed(1)} from the middle, its disc's radius ${areaR.toFixed(1)})`);
  assert.ok(back.every((v, i) => v === off[i]), 'features: switched off again, the picture as it was');
  assert.equal(T.TERRAIN.on, false, 'features: and the module gate was never touched');
}

/* ------------------------------------------------------------------ 5k. SKYLINE and ATMOSPHERES (R1201-40 push 3): Temp/check-starfieldplus-skyline.cjs */
require('./check-starfieldplus-skyline.cjs')({ assert, ST, U, engine, palette, envOf, fresh, vals, OUT });

/* ------------------------------------------------------------------ 5l. BOUNCE, RIPPLE and EYE ADJUSTING (R1201-40 push 4): Temp/check-starfieldplus-zoomfx.cjs */
require('./check-starfieldplus-zoomfx.cjs')({ assert, ST, U, engine, palette, envOf, fresh, vals, OUT });

/* ------------------------------------------------------------------ 5j. THE FAR STAGES (R1201-11): Temp/check-starfieldplus-stages.cjs */
require('./check-starfieldplus-stages.cjs')({ assert, ST, U, SG, engine, palette, W, H, envOf, fresh, picture, vals, lit, close, timed });

console.log('starfieldplus: ok');
console.log('  orbits    : Kepler solved, circles stay circles, nearest/farthest, a year, equal areas, third law');
console.log('  universe  : the same from its seed, systems apart, planets outward, moons clear');
console.log('  camera    : ahead is the middle, right, up, behind not drawn');
console.log('  rush      : picks up from the drift, builds and eases speed, endless, REVERSE, STEER, DUST, WARP, NEBULAE');
console.log('  find      : NEAREST arrives and faces the sun, turns by itself and by a drag, zoom held, FOLLOW keeps up, a press picks, NEXT tours, A BIG ONE, WIDE flies back, RUSH');
console.log('  pan       : (R1130-41) LOOK by default, a saved FLING reads as LOOK, a drag on a sun pans and moves nothing, SHIFT and a drag moves it, RUSH pans, a click on a planet follows it and keeps it centred, the wheel steps out (a flick stops at the far zoom) and goes to what it points at; NEVER LOST (the PULL-BACK holds the sun, bracketed) and A STAR TO CLICK (a far star clicked or rolled in over is flown to)');
console.log('  powers    : untouched costs nothing, MOVE holds and throws a system, SUN made and thrown, PLANET let go orbits, NOVA, BLACK HOLE swallows, merge/shatter, BACKWARDS, WELL, SHOWER, CLEAR, a loud minute');
console.log('  galaxy    : GALAXY 0 is step 5 dot for dot, the knob, the band crowds along it with a dark lane, an even sky at 0, nine far galaxies, star heats and glints');
console.log('  moments   : MOMENTS 0 is step 1 dot for dot, none in the first seconds, the knob, streaks, showers out of a radiant, comets with a tail one way, flares, born on bare desk, half as often at 50, off at once');
console.log('  closeup   : off is step 2 dot for dot, a far view unchanged, the sun darker at its edge and not flat, it turns, a corona (none at GLOW 0), stripes and patches, three rings');
console.log('  r1        : (SPEC-starfield-3 R1) a universe per state: given nothing THE universe, its holes and the browser\'s atlas; given one, its own holes, its own atlas or none, THE store never touched; too many refused');
console.log('  r3        : (SPEC-starfield-3 R3) an age per state: unset nothing changes; at 1 suns redder, about half DWARF (the same ones, a younger age gives back only its own), holes 2.5x (THE holes untouched); CLEAR keeps the age');
console.log('  r4        : (SPEC-starfield-3 R4) a stepper hook and a free cap per state: unset STARFIELDPLUS\'s own step and 160; ownStep set = unset; a stepper moves, collisions stay; cap 500 holds, never past 2000; CLEAR keeps both');
console.log('  features  : (STARFIELDPLUS frozen) per-state switches, all off unset; terrain on draws the followed rocky planet close up by TERRAIN, only its disc, off again as before, the module gate untouched');
console.log('  discovery : the atlas kept and brought back, written once a find, NEW, UNVISITED goes to the one left, FORGET, the keys, rings on visited suns, FORGET ATLAS is the old sky');
console.log('  music     : MUSIC 0 (and nothing playing) is step 5 dot for dot, loud music swells the glow and the drift, eases in and rests; PHOTO takes one picture and leaves the sky alone');
console.log('  holes     : (STARFIELDPLUS-3 step 2) BLACK HOLES 0 is R1130-41 dot for dot (a hole added, near one, far from one too), the knob, twelve clear of every system, six at 50, the disc and the sky bent round it, a sun in front not bent, a ring, two images, no seam, nothing past its reach');
console.log('  flybys    : (STARFIELDPLUS-3 step 3) FLY-BYS 0 is the rush of step 2 dot for dot, the knob, far more systems passed close, beside not through, the slingshot, backwards too, STEER wins, a warp jump carries straight on, DRIFT untouched');
console.log('  dustlight : (STARFIELDPLUS-3 step 4) DUST LIGHT 0 is step 3 dot for dot, the knob, the dust near a sun takes its colour (more at 100), none in the dark between, no dust streak through the middle (drawn every step or every 3rd), the cost');
console.log('  afterglow : (STARFIELDPLUS-3 step 5) AFTERGLOW 0 is step 4 dot for dot in motion (four sequences of drawings), the knob, what moves glows on (more at 100), never darker, the same fade however often it is drawn, a faint glow goes sooner than a bright one, back to bare, off at once, a gap or a new size starts afresh, the cost');
console.log('  skyline   : (R1201-40 push 3) a planet rolled in past the old nearest zoom to SKYLINE radii, its edge across the top third, past the screen below, a sun still stops at 0.2, never inside when a window goes, a small planet still drawn close; air thicker on giants, none on half the small, a rim on the sunny side in three shades, haze, twilight, too thin is not drawn, the stars behind show through');
console.log('  zoomfx    : (R1201-40 push 4) BOUNCE: a roll overshoots about 4% and settles in 0.6 s, a big jump never past 4%, the camera follows; RIPPLE: new look inside the ring, seam, old outside, from where the zoom is going, 5% slack, none under reduced motion; EYE ADJUSTING: a sudden bright screen dims and comes back in 1.2 s, a dark one brightens in over 1.5 s, a level a 0.2 s at most, the far stages kept as drawn');
console.log('  stages    : (R1201-11) lit to 4000 where it stopped at 1100, no pop from step to step, WHOLE dot for dot, HALO, SPARK, DISTANT STAR, a twinkle running and none in the still frame, nothing kept by AFTERGLOW, the cost; older pinned pictures held with the stages off');
console.log('  engine    : picture, ORBITS, SYSTEMS, PLANETS, FAR STARS, COLOURS, planets move, DRIFT, TIME, warp jump, long runs');
