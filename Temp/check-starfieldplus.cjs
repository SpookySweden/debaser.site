/**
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
 *   npx tsc app/lib/backdrops/starfieldplus/sim.ts app/lib/backdrops/starfieldplus/def.ts app/lib/backdrops/starfieldplus/universe.ts app/lib/backdrops/engine.ts app/lib/backdrops/knobs.ts --outDir Temp/starfieldplus-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop
 */
const assert = require('node:assert/strict');
const path = require('node:path');

const OUT = path.join(__dirname, 'starfieldplus-out');
const ST = require(path.join(OUT, 'starfieldplus/sim.js'));
const U = require(path.join(OUT, 'starfieldplus/universe.js'));
const { STARFIELD_PLUS_DEF } = require(path.join(OUT, 'starfieldplus/def.js'));
const K = require(path.join(OUT, 'knobs.js'));
const E = require(path.join(OUT, 'engine.js'));

const palette = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel((n * 97 + 20) % 256, (n * 57 + 140) % 256, (n * 151 + 60) % 256)]));
const W = 320;
const H = 180;
const envOf = (w = W, h = H) => ({ w, h, pointer: null, solids: [], random: Math.random });
const SD = STARFIELD_PLUS_DEF.defaults;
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
  const values = vals();
  const state = fresh(values);
  const pixels = picture(state, values);
  assert.ok(lit(pixels) > 400, `a picture (${lit(pixels)} cells lit)`);
  assert.ok(state.systemsInView >= 5, `systems in view (${state.systemsInView})`);
  assert.ok(state.bodiesInView >= 10, `planets in view (${state.bodiesInView})`);
  const meters = engine.meters(state, values, envOf());
  assert.deepEqual(meters.map((m) => m.id), ['systems', 'bodies'], 'its strips');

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
  assert.ok(K.sameValues(STARFIELD_PLUS_DEF, STARFIELD_PLUS_DEF.looks[0].values, SD), 'the first look is STARFIELDPLUS as it comes');
  assert.deepEqual(STARFIELD_PLUS_DEF.looks.map((look) => look.label), ['UNIVERSE', 'CROWDED', 'RUSH', 'QUIET'], 'its looks');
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
  assert.equal(old.drift, SD.drift, 'the rest as the universe comes');
  assert.equal(old.speed, 80, 'an old SPEED is the rush speed');
  assert.equal(old.mode, 'drift', 'and it drifts until RUSH is chosen');
  assert.equal(old.originX, undefined, 'the rushing stars` other knobs gone');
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
  assert.ok(mean < 8, `a step and a picture under 8 ms on average (${mean.toFixed(2)})`);
  const rushValues = vals({ mode: 'rush', speed: 100, dust: 100, nebulae: 100, warp: 100 });
  const t0 = process.hrtime.bigint();
  for (let n = 0; n < frames; n += 1) {
    engine.step(state, rushValues, env);
    engine.render(state, rushValues, pixels, palette, env);
  }
  const rushMean = Number(process.hrtime.bigint() - t0) / 1e6 / frames;
  console.log(`  cost of a full rush (dust, nebulae, streaks all up): ${rushMean.toFixed(2)} ms a frame on average`);
  assert.ok(rushMean < 8, `a full rush under 8 ms a frame (${rushMean.toFixed(2)})`);
}

console.log('starfieldplus: ok');
console.log('  orbits    : Kepler solved, circles stay circles, nearest/farthest, a year, equal areas, third law');
console.log('  universe  : the same from its seed, systems apart, planets outward, moons clear');
console.log('  camera    : ahead is the middle, right, up, behind not drawn');
console.log('  rush      : picks up from the drift, builds and eases speed, endless, REVERSE, STEER, DUST, WARP, NEBULAE');
console.log('  engine    : picture, ORBITS, SYSTEMS, PLANETS, FAR STARS, COLOURS, planets move, DRIFT, TIME, warp jump, long runs');
