/**
 * TRUE BODIES, G3 THE TRUE MOONS in OMEGA's sky (SCALE-STRETCH card 9): MOONS has its own switch (`stretch.ts` `trueMoons`), dark as shipped. Held:
 *   1. DARK: with the STARS gear off, and with it on but MOONS off, the sky is cell for cell the sky of origin/main's sim: a visit to a world with
 *      moons, a visit to a giant, and a visit to a sun (so G3 lands changing nothing; check-starfield-terrain and -ground are run apart);
 *   2. the switch is real: with the gear on, MOONS on changes the picture;
 *   3. THE MOONS ARE FAR: with MOONS on every drawn moon of the visited world is 18 times as far from its world's centre (in space: `moonsDrawn`'s
 *      3rd value) as with it off, a giant's 6 times; and none is lost (the same moons are drawn, the camera frames them);
 *   4. THE RAILS: the moons' dotted rails (the orbit layers) are drawn where the moons are: the cells the layers add reach out to the outermost
 *      moon's ring, not to today's 1/18 of it.
 * Plants (each must fail its own claim): MOONS 18 as shipped, the giant's own 6 ignored, the moons not widened, the camera's framing not widened,
 * the rails not widened.   Run: node Temp/check-omega-true-moons.cjs (the clean run, then every plant).
 */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const { execFileSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..');
const APP = path.join(ROOT, 'app', 'lib', 'backdrops', 'starfieldplus');
const PLANT = process.env.MOONS_PLANT || '';
const PLANTS = {
  // (2026-12-19: shipped ON now: the plant is the switch not turned on at load.)
  'moons-not-on-as-shipped': ['stretch.ts', 'trueSun(true);\ntrueMoons(true);\n', '', /0\. SHIPPED ON/],
  'giants-take-18': ['stretch.ts', 'k.MOONGEAR ?? hang.moons ?? k.MOONS', 'k.MOONS', /3\. THE MOONS ARE FAR/],
  'moons-not-widened': ['stretch.ts', 'const m = moonRamp(rm, hang.ringEdge, hang.firstMoon, k.MOONGEAR ?? hang.moons ?? k.MOONS);', 'const m = 1;', /3\. THE MOONS ARE FAR/],
  'view-not-widened': ['sim.ts', 'moonsOut(planet, sizeOf(state, values))) * moonScaleOf(state, planet) * state.camera.focal', 'moonsOut(planet, sizeOf(state, values))) * state.camera.focal', /3\. THE MOONS ARE FAR/],
  'rails-not-widened': ['sim.ts', 'layerRing(pixels, camera, w, h, moon, (1 + out / moon.a) * moonScale, px,', 'layerRing(pixels, camera, w, h, moon, (1 + out / moon.a), px,', /4\. THE RAILS/],
};
for (const p of Object.values(PLANTS)) require('./omega-sim.cjs').moved(APP, p); // (sim.ts's lines: in the piece that holds them now)

if (process.env.MOONS_CHILD !== '1') {
  const run = (env) => {
    try {
      return { code: 0, out: execFileSync(process.execPath, [__filename], { env: { ...process.env, ...env, MOONS_CHILD: '1' }, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 26 }) };
    } catch (error) {
      return { code: error.status ?? 1, out: String(error.stdout ?? '') + String(error.stderr ?? '') };
    }
  };
  const clean = run({});
  process.stdout.write(clean.out);
  assert.equal(clean.code, 0, 'the clean run is green');
  let caught = 0;
  for (const [name, plant] of Object.entries(PLANTS)) {
    const result = run({ MOONS_PLANT: name });
    const failed = result.out.split('\n').filter((line) => line.includes('FAIL'));
    const ok = result.code !== 0 && failed.some((line) => plant[3].test(line));
    console.log(`  ${ok ? 'red ' : 'MISS'} plant ${name}: ${failed.length} claim(s) failed${ok ? '' : ` - expected ${plant[3]}; got: ${failed.join(' | ') || result.out.slice(-300)}`}`);
    if (ok) caught += 1;
  }
  assert.equal(caught, Object.keys(PLANTS).length, `every plant is caught by its own claim (${caught} of ${Object.keys(PLANTS).length})`);
  console.log(`check-omega-true-moons: green, and ${caught} of ${Object.keys(PLANTS).length} plants red`);
  process.exit(0);
}

// ---- The child ----
const ts = require('typescript');
// (One folder a process: see check-omega-true-sun.cjs.)
const MAIN = path.join(ROOT, 'Temp', 'true-bodies', `main-lib-moons-${process.pid}`);
process.on('exit', () => { try { fs.rmSync(MAIN, { recursive: true, force: true }); } catch { /* left for the next run */ } });
fs.rmSync(MAIN, { recursive: true, force: true });
fs.mkdirSync(MAIN, { recursive: true });
execFileSync('git', ['-C', ROOT, 'archive', 'origin/main', 'app/lib', '-o', path.join(MAIN, 'lib.tar')]);
execFileSync('tar', ['-xf', 'lib.tar'], { cwd: MAIN });
const MAIN_APP = path.join(MAIN, 'app', 'lib', 'backdrops', 'starfieldplus');
const makeLoader = (appDir, planted) => {
  const cache = new Map();
  const load = (file) => {
    if (cache.has(file)) return cache.get(file).exports;
    let source = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
    const plant = planted ? PLANTS[PLANT] : undefined;
    if (plant !== undefined && path.dirname(file) === appDir && path.basename(file) === plant[0]) {
      assert.equal(source.split(plant[1]).length, 2, `the plant ${PLANT} finds its place`);
      source = source.replace(plant[1], plant[2]);
    }
    const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true } }).outputText;
    const mod = { exports: {} };
    cache.set(file, mod);
    const near = Module.createRequire(file);
    const req = (spec) => {
      if (!spec.startsWith('.')) return near(spec);
      const target = path.resolve(path.dirname(file), spec);
      for (const f of [`${target}.ts`, `${target}.tsx`, path.join(target, 'index.ts'), target]) if (fs.existsSync(f) && fs.statSync(f).isFile()) return f.endsWith('.json') ? near(f) : load(f);
      throw new Error(`cannot resolve ${spec} from ${file}`);
    };
    new Function('module', 'exports', 'require', js)(mod, mod.exports, req);
    return mod.exports;
  };
  return load;
};
const mine = makeLoader(APP, true);
const main = makeLoader(MAIN_APP, false);
const fails = [];
const claim = (name, fn) => {
  try {
    fn();
    console.log(`  ok   ${name}`);
  } catch (error) {
    fails.push(name);
    console.log(`  FAIL ${name}: ${String(error.message).split('\n')[0]}`);
  }
};

const [W, H] = [480, 270];
const world = (load, dir) => {
  const at = (f) => load(path.join(dir, f));
  // (What is round a great hole by the plain way in both skies: its kernel draws a cell here and there otherwise, `check-omega-around.cjs`, and one of the two may not have it.)
  if (fs.existsSync(path.join(dir, 'around-quick.ts'))) at('around-quick.ts').ROUNDS.kernel = false;
  return { ST: at('sim.ts'), SR: at('stretch.ts'), D: at('def.ts'), K: at('../knobs.ts'), E: at('../engine.ts'), LAY: at('layers.ts'), get SAME() { return at('same-for-all.ts'); } };
};
const WM = world(mine, APP);
// (TRUE BODIES, 2026-12-19: the true width is ON as the code loads, and what these checks call 'as shipped' is it OFF: every scene turns it on itself.)
const SHIPPED = { SUN: WM.SR.RATIOS.SUN, MOONS: WM.SR.RATIOS.MOONS };
WM.SR.trueSun(false);
WM.SR.trueMoons(false);
const WB = world(main, MAIN_APP);
// (main's own code turns the true width on as it loads since 2026-12-22, so its side is set to 'as shipped' the same way.)
WB.SR.trueSun?.(false);
WB.SR.trueMoons?.(false);
const V = WM.K.parseValues(WM.D.STARFIELD_PLUS_DEF, {});
const palette = Object.fromEntries(WM.E.DYES.map((name, n) => [name, WM.E.pixel(60 + ((n * 97) % 180), 60 + ((n * 57) % 180), 60 + ((n * 151) % 180))]));
const env = { w: W, h: H, pointer: null, solids: [], random: () => 0.5 };

// The worlds to visit: the first with 2 or more moons and a radius under 0.6, the first giant (over 0.6) with 2 or more moons.
const probe = WM.ST.newStars(W, H, { atlas: null, features: { omega: true, terrain: false, skySound: false } });
const find = (giant) => {
  for (let k = 0; k < probe.systems.length; k += 1) {
    for (let p = 0; p < probe.systems[k].planets.length; p += 1) {
      const planet = probe.systems[k].planets[p];
      if (planet.moons.length >= 2 && planet.radius > 0.34 && giant === planet.radius > 0.6) return [k, p];
    }
  }
  return null;
};
const SMALL = find(false);
const GIANT = find(true);
assert.ok(SMALL !== null && GIANT !== null, `a world with moons and a giant with moons exist (${SMALL}, ${GIANT})`);

// A visit to world [k, p] (or the sun, p -1), arrived and drawn, with the gear and MOONS as given and the rails on or off.
const scene = (X, gear, moons, [k, p], rails = true, out = true, sun = !!moons) => {
  X.SR.gearStars(gear);
  if (moons && X.SR.trueMoons) X.SR.trueMoons(true);
  if (X.SR.trueSun) X.SR.trueSun(sun); // (2026-12-19: the true width is both ratios together as OMEGA ships, so with MOONS on the SUN is on too, with MOONS off both off (the dark side): the world-with-its-moons framing, which the moon gear is counted from, exists only with the true sun on)
  X.LAY.LAYERS.on = rails;
  try {
    const engine = X.ST.starfieldplusEngine;
    const state = X.ST.newStars(W, H, { atlas: null, features: { omega: true, terrain: false, skySound: false } });
    X.ST.goTo(state, k, V, p);
    // (Every scene as long after it set off, whenever it arrived: a flight may take longer in one sky than in the other (ROLL JUMP, 2026-12-24: it waits for the
    // view), and claim 1, cell for cell, would then hold two moments of the worlds' own clock against each other.)
    let n = 0;
    for (; n < 4000 && (n < 900 || state.visit.arrive < 1); n += 1) engine.step(state, V, env, 1 / 60);
    assert.equal(n, 900, `every flight is over in 900 pictures (${n})`);
    if (out) {
      // (The arrival's framing is the world's alone, its moons far outside it: pulled back to take in the world and its moons.)
      const z = X.ST.zoomMost(state, state.visit, V);
      Object.assign(state.visit, { zoom: z, shown: z, swing: 0 });
      for (let n = 0; n < 400; n += 1) engine.step(state, V, env, 1 / 60);
    }
    const pixels = new Uint32Array(W * H);
    engine.render(state, V, pixels, palette, env);
    return { pixels, state, k, p, moons: X.ST.moonsDrawn ? X.ST.moonsDrawn().filter((m) => m[0] === k && m[1] === p) : [], pick: p >= 0 ? [state.pickX[p], state.pickY[p], state.pickR[p]] : null };
  } finally {
    X.SR.gearStars(false);
    if (X.SR.trueMoons) X.SR.trueMoons(false);
    X.LAY.LAYERS.on = true;
  }
};
const changed = (a, b) => {
  let n = 0;
  for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) n += 1;
  return n;
};

claim('1. DARK: gear off, and gear on with MOONS off, are cell for cell origin/main\'s sky (a world with moons, a giant, a sun)', () => {
  // (Main's sky as it was before SAME FOR ALL: with that on a sun's face and the twinkle are at another moment. For the other claims it is on, as shipped.)
  const main = (() => { try { return WB.SAME.SAME_FOR_ALL; } catch { return { on: false }; } })(), was = main.on; // (Main's own has it too, once it is there.)
  WM.SAME.SAME_FOR_ALL.on = main.on = false;
  try { for (const gear of [false, true]) {
    for (const [name, at] of [['world', SMALL], ['giant', GIANT], ['sun', [SMALL[0], -1]]]) {
      const n = changed(scene(WB, gear, false, at).pixels, scene(WM, gear, false, at).pixels);
      assert.equal(n, 0, `gear ${gear ? 'on' : 'off'}, ${name}: ${n} cells differ`);
    }
  } } finally { WM.SAME.SAME_FOR_ALL.on = true; main.on = was; }
});
claim('2. the switch is real: with the gear on, MOONS on changes the sky', () => {
  const n = changed(scene(WM, true, false, SMALL).pixels, scene(WM, true, true, SMALL).pixels);
  assert.ok(n > 100, `MOONS on moved ${n} cells`);
});
claim('0. SHIPPED ON: the true width loads ON (MOONS 18 with SUN 52) as OMEGA ships (2026-12-19)', () => {
  assert.equal(SHIPPED.MOONS, 18, 'MOONS is on as shipped');
  assert.equal(SHIPPED.SUN, 52, 'and SUN with it');
});
claim('3. THE MOONS ARE FAR: every drawn moon 18 times as far from its world (a giant\'s 6), and none lost', () => {
  for (const [name, at, scale] of [['world', SMALL, 18], ['giant', GIANT, 6]]) {
    // (2026-12-19: the baseline is the same true-size sky with MOONS off, so the moons' `moonsOut` (which follows the planet's drawn size) is the same on both sides: the ratio is the gear, 18 (a giant's 6) at the wheel's stop.)
    const off = scene(WM, true, false, at, true, true, true);
    const on = scene(WM, true, true, at);
    if (process.env.MOONS_DEBUG) console.log('dbg', name, JSON.stringify({ at, planet: off.state.systems[at[0]].planets[at[1]].radius, moonsA: off.state.systems[at[0]].planets[at[1]].moons.map((m) => m.a), off: off.moons.map((m) => [m[2], m[3] | 0, m[4] | 0, +m[5].toFixed(2)]), on: on.moons.map((m) => [m[2], m[3] | 0, m[4] | 0, +m[5].toFixed(2)]), pickOff: off.pick, pickOn: on.pick }));
    assert.ok(off.moons.length >= 1, `${name}: moons drawn with MOONS off (${off.moons.length})`);
    assert.equal(on.moons.length, off.moons.length, `${name}: the same moons are drawn (${off.moons.length} off, ${on.moons.length} on)`);
    for (const m of off.moons) {
      const [, , moonNo, , , apart] = m;
      const twin = on.moons.find((o) => o[2] === moonNo);
      assert.ok(twin !== undefined, `${name}: moon ${moonNo} is drawn with MOONS on`);
      assert.ok(twin[3] >= 0 && twin[3] < W && twin[4] >= 0 && twin[4] < H, `${name}: moon ${moonNo} is on the screen (${twin[3].toFixed(0)}, ${twin[4].toFixed(0)}): the camera frames the widened moons`);
      const grew = twin[5] / apart;
      assert.ok(Math.abs(grew / scale - 1) < 0.02, `${name}: moon ${moonNo} is ${apart.toFixed(3)} from its world with MOONS off, ${twin[5].toFixed(3)} on: x${grew.toFixed(2)} (want ${scale})`);
    }
  }
});
claim('4. THE RAILS: the layers add cells out to the outermost moon\'s ring (not to today\'s 1/18 of it)', () => {
  const on = scene(WM, true, true, SMALL, true);
  const bare = scene(WM, true, true, SMALL, false);
  const [px, py, pr] = on.pick;
  assert.ok(!Number.isNaN(px) && pr > 0, 'the world is drawn');
  const planet = on.state.systems[SMALL[0]].planets[SMALL[1]];
  const size = on.state.drawnSize;
  const farthest = Math.max(...on.moons.map((m) => m[5]));
  const ring = (farthest * pr) / (planet.radius * size); // the outermost ring's radius in cells (cells per unit: the world's radius in cells over its own)
  let reach = 0;
  let count = 0;
  for (let i = 0; i < on.pixels.length; i += 1) {
    if (on.pixels[i] === bare.pixels[i]) continue;
    count += 1;
    reach = Math.max(reach, Math.hypot((i % W) - px, Math.floor(i / W) - py));
  }
  assert.ok(count >= 10, `the layers add cells (${count})`);
  assert.ok(reach >= 0.7 * ring && reach <= 2 * ring, `the rails reach ${reach.toFixed(1)} cells from the world; the outermost moon's ring is ${ring.toFixed(1)} (the data-only rails go a little farther)`);
});

console.log(fails.length === 0 ? 'claims: all green' : `claims: ${fails.length} failed`);
process.exit(fails.length === 0 ? 0 : 1);
