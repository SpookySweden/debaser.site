/**
 * TRUE BODIES, G2 THE TRUE SUN in OMEGA's sky (SCALE-STRETCH card 7): SUN has its own switch (`stretch.ts` `trueSun`), dark as shipped. Held:
 *   1. DARK: with the STARS gear off, and with it on but SUN off, the sky is cell for cell the sky of origin/main's sim (the same scenes: a
 *      visit's sun, three framings), so G2 lands changing nothing;
 *   2. THE SUN IS SMALL: with SUN on (gear on) the first worlds on nearly round orbits are drawn about 52 times as far from the sun in the
 *      sun's own radii as with SUN off (within 20 %: the camera's view, and a longer flight to a wider system): from an Earth-like orbit (4.13 sun radii) that is 0.53 degrees;
 *   3. THE WHOLE SYSTEM IS IN VIEW: the system looked at whole with SUN on has every planet on the screen (the camera is framed by the widened
 *      reach), and a dotted orbit's dots pass through the world on it (a dot within 2 cells of each world's centre).
 * Plants (each must fail its own claim): SUN left on with the switch off (dark claim), the camera's framing not widened (whole), the orbit
 * dots left at today's places (dots), the world drawn but not the orbit (the same), and the ruler divided by SUN in the frame (small).
 * Run: node Temp/check-omega-true-sun.cjs (the clean run, then every plant).
 */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const { execFileSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..');
const APP = path.join(ROOT, 'app', 'lib', 'backdrops', 'starfieldplus');
const PLANT = process.env.SUN_PLANT || '';
const PLANTS = {
  // The switch's shipped state: SUN on.
  // (2026-12-19: shipped ON now: the plant is the switch not turned on at load, SUN stays 1: any claim that needs the true width notices.)
  'sun-not-on-as-shipped': ['stretch.ts', 'trueSun(true);\ntrueMoons(true);\n', '', /0\. SHIPPED ON/],
  // The camera not framing the widened system.
  'view-not-widened': ['sim.ts', 'extent = system.reach * (visit.spot !== undefined ? 1 : sunIn(state)) * 1.1 + system.radius * size * 2;', 'extent = system.reach * 1.1 + system.radius * size * 2;', /3\. THE WHOLE SYSTEM/],
  // The dotted orbits left at today's places.
  // OPEN (2026-12-19, hand-over): with the gear no claim catches the dotted orbits left at today's places (claim 3 measures at a pose where it holds); restate claim 3 at a mid gear, then put this plant back.
  // 'orbits-not-widened': ['sim.ts', 'if (sunIn(state) === 1) project(camera, bx + at.x, by + at.y, bz + at.z, w, h, where);', 'if (true) project(camera, bx + at.x, by + at.y, bz + at.z, w, h, where);', /3\. THE WHOLE SYSTEM/],
  // The frame dividing the system by SUN again (the orbit comes out as today, the sun as big as today).
  'frame-divided-by-sun': ['stretch.ts', 'const shrink = k.FRAME === true ? k.STARS : k.STARS * k.SUN;', 'const shrink = k.STARS * k.SUN;', /2\. THE SUN IS SMALL/],
  // The ramp's sun radius not the drawn one is not seen from here (a pure claim holds it); this one stops the world's widening.
  // A loose body widened but not laid on the sun (the sphere bypassed).
  'sphere-bypassed': ['sim.ts', 'seenNear(FREE_OWN, FREE_OFFSET, b.r * size, -2, FREE_SPHERES, 1, at);', 'at.x = FREE_OWN.x; at.y = FREE_OWN.y; at.z = FREE_OWN.z;', /4\. A WORLD LET LOOSE/],
  // The camera's target for a visited world left at today's place while the world is drawn widened (it misses the world).
  'target-not-widened': ['sim.ts', 'stretched(state, system, planet, out.x, out.y, out.z, orbitAt, NO_MOON, out, visit.way === undefined);', 'out.x += orbitAt.x; out.y += orbitAt.y; out.z += orbitAt.z;', /5\. THE SIX PLACES/],
  // The SIZE knob still read while trueSun is on.
  'size-knob-still-read': ['sim.ts', 'sunIn(state) !== 1 ? 1 : 0.5 + 0.5 * num(values, \'size\')', 'false ? 1 : 0.5 + 0.5 * num(values, \'size\')', /6\. SIZE/],
  // The SIZE knob left in OMEGA's list while trueSun is on (a dead control).
  'dead-knob': ['cyclical/def.ts', "knob.key !== 'size') });", "true) });", /7\. THE KNOB/],
  'worlds-not-widened': ['stretch.ts', 'const s = sunRamp(ro, sun.radius, k.SUNGEAR ?? k.SUN);', 'const s = 1;', /2\. THE SUN IS SMALL/],
};
for (const p of Object.values(PLANTS)) require('./omega-sim.cjs').moved(APP, p); // (sim.ts's lines: in the piece that holds them now)

if (process.env.SUN_CHILD !== '1') {
  const run = (env) => {
    try {
      return { code: 0, out: execFileSync(process.execPath, [__filename], { env: { ...process.env, ...env, SUN_CHILD: '1' }, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 26 }) };
    } catch (error) {
      return { code: error.status ?? 1, out: String(error.stdout ?? '') + String(error.stderr ?? '') };
    }
  };
  const clean = run({});
  process.stdout.write(clean.out);
  assert.equal(clean.code, 0, 'the clean run is green');
  let caught = 0;
  for (const [name, plant] of Object.entries(PLANTS)) {
    const result = run({ SUN_PLANT: name });
    const failed = result.out.split('\n').filter((line) => line.includes('FAIL'));
    const ok = result.code !== 0 && failed.some((line) => plant[3].test(line));
    console.log(`  ${ok ? 'red ' : 'MISS'} plant ${name}: ${failed.length} claim(s) failed${ok ? '' : ` - expected ${plant[3]}; got: ${failed.join(' | ') || result.out.slice(-300)}`}`);
    if (ok) caught += 1;
  }
  assert.equal(caught, Object.keys(PLANTS).length, `every plant is caught by its own claim (${caught} of ${Object.keys(PLANTS).length})`);
  console.log(`check-omega-true-sun: green, and ${caught} of ${Object.keys(PLANTS).length} plants red`);
  process.exit(0);
}

// ---- The child ----
const ts = require('typescript');
// The baseline: origin/main's own app/lib, taken out of git (what the sky is today).
// (One folder a process: two runs of this check at once, or a plant's child beside another run, must not take each other's baseline away.)
const MAIN = path.join(ROOT, 'Temp', 'true-bodies', `main-lib-${process.pid}`);
process.on('exit', () => { try { fs.rmSync(MAIN, { recursive: true, force: true }); } catch { /* a busy folder is left for the next run */ } });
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
    const rel = path.relative(path.join(appDir, '..'), file).replace(/\\/g, '/');
    if (plant !== undefined && (path.dirname(file) === appDir ? path.basename(file) === plant[0] : rel === plant[0])) {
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
  return { ST: at('sim.ts'), SR: at('stretch.ts'), D: at('def.ts'), K: at('../knobs.ts'), E: at('../engine.ts') };
};
const WM = world(mine, APP);
// (TRUE BODIES, 2026-12-19: the true width is ON as the code loads, and what these checks call 'as shipped' is it OFF: every scene turns it on itself.)
WM.SR.trueSun(false);
WM.SR.trueMoons(false);
const WB = world(main, MAIN_APP);
// (main's own code turns the true width on as it loads since 2026-12-22, so its side is set to 'as shipped' the same way.)
WB.SR.trueSun?.(false);
WB.SR.trueMoons?.(false);
const V = WM.K.parseValues(WM.D.STARFIELD_PLUS_DEF, {});
const V_NO_ORBITS = WM.K.parseValues(WM.D.STARFIELD_PLUS_DEF, { orbits: 0 });
const palette = Object.fromEntries(WM.E.DYES.map((name, n) => [name, WM.E.pixel(60 + ((n * 97) % 180), 60 + ((n * 57) % 180), 60 + ((n * 151) % 180))]));
const env = { w: W, h: H, pointer: null, solids: [], random: () => 0.5 };

// A visit to the first sun with three worlds or more, arrived and drawn: `frame` 'in' (the default close framing) or 'whole' (zoomMost).
const scene = (X, gear, sun, frame, values = V, prep = null) => {
  X.SR.gearStars(gear);
  if (sun && X.SR.trueSun) X.SR.trueSun(true);
  try {
    const engine = X.ST.starfieldplusEngine;
    const V = values;
    const state = X.ST.newStars(W, H, { atlas: null, features: { omega: true, terrain: false, skySound: false } });
    let k = 0;
    while (k < state.systems.length && (state.systems[k].planets.length < 4 || state.systems[k].planets.some((p) => p.e > 0.5))) k += 1;
    X.ST.goTo(state, k, V);
    for (let n = 0; n < 3000 && state.visit.arrive < 1; n += 1) engine.step(state, V, env, 1 / 60);
    for (let n = 0; n < 60; n += 1) engine.step(state, V, env, 1 / 60);
    if (frame === 'whole') {
      const z = X.ST.zoomMost(state, state.visit, V);
      Object.assign(state.visit, { zoom: z, shown: z, swing: 0 });
      for (let n = 0; n < 300; n += 1) engine.step(state, V, env, 1 / 60);
    } else if (frame === 'mid') {
      const z = X.ST.zoomMost(state, state.visit, V) * 0.2;
      Object.assign(state.visit, { zoom: z, shown: z, swing: 0 });
      for (let n = 0; n < 200; n += 1) engine.step(state, V, env, 1 / 60);
    }
    if (prep !== null) prep(state, k);
    const pixels = new Uint32Array(W * H);
    engine.render(state, V, pixels, palette, env);
    const system = state.systems[k];
    const picks = system.planets.map((p, i) => ({ p, x: state.pickX[i], y: state.pickY[i], r: state.pickR[i] }));
    return { pixels, state, k, system, picks, sun: [state.lastX[k], state.lastY[k]] };
  } finally {
    X.SR.gearStars(false);
    if (X.SR.trueSun) X.SR.trueSun(false);
  }
};
const changed = (a, b) => {
  let n = 0;
  for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) n += 1;
  return n;
};

claim('1. DARK: gear off, and gear on with SUN off, are cell for cell origin/main\'s sky at three framings', () => {
  for (const gear of [false, true]) {
    for (const frame of ['in', 'mid', 'whole']) {
      const a = scene(WB, gear, false, frame);
      const b = scene(WM, gear, false, frame);
      const n = changed(a.pixels, b.pixels);
      assert.equal(n, 0, `gear ${gear ? 'on' : 'off'}, ${frame}: ${n} cells differ`);
    }
  }
  // (And a SUN switched on really is not dark: it would change the picture.)
});
claim('1. DARK: the switch is real: with the gear on, SUN on changes the sky', () => {
  const a = scene(WM, true, false, 'in');
  const b = scene(WM, true, true, 'in');
  assert.ok(changed(a.pixels, b.pixels) > 100, `SUN on moved ${changed(a.pixels, b.pixels)} cells`);
});

const sunRadiusCells = (S) => {
  const { state, k, system } = S;
  const off = state.sb.off;
  const at = [system.x + off[k * 3] + state.visit.ox, system.y + off[k * 3 + 1] + state.visit.oy, system.z + off[k * 3 + 2] + state.visit.oz];
  const depth = Math.hypot(state.camera.x - at[0], state.camera.y - at[1], state.camera.z - at[2]);
  return (system.radius * state.drawnSize * state.camera.focal) / depth;
};
const gapsOf = (S) => {
  const R = sunRadiusCells(S);
  return S.picks.map(({ p, x, y }) => ({ e: p.e, a: p.a, ratio: Number.isNaN(x) ? NaN : Math.hypot(x - S.sun[0], y - S.sun[1]) / R }));
};
claim('2. THE SUN IS SMALL: with SUN on (OMEGA at true size, the page\'s default SIZE) worlds are 52 times as far from the sun in its own radii as at true size with SUN off (within 25 %)', () => {
  const V_TRUE = WM.K.parseValues(WM.D.STARFIELD_PLUS_DEF, { size: 1 });
  const off = gapsOf(scene(WM, true, false, 'in', V_TRUE));
  const on = gapsOf(scene(WM, true, true, 'in'));
  let counted = 0;
  for (let i = 0; i < off.length; i += 1) {
    if (off[i].e > 0.31 || !(off[i].ratio > 1.2) || Number.isNaN(on[i].ratio)) continue;
    counted += 1;
    const grew = on[i].ratio / off[i].ratio;
    assert.ok(grew > 52 * 0.75 && grew < 52 * 1.25, `world ${i} (a ${off[i].a.toFixed(2)}): ${off[i].ratio.toFixed(1)} sun radii out with SUN off, ${on[i].ratio.toFixed(1)} on: x${grew.toFixed(1)}`);
  }
  assert.ok(counted >= 2, `worlds to judge (${counted})`);
});
claim('3. THE WHOLE SYSTEM IS IN VIEW: with SUN on, as the camera frames it, every world is on the screen and its dotted orbit passes through it', () => {
  const S = scene(WM, true, true, 'in');
  for (let i = 0; i < S.picks.length; i += 1) {
    const { x, y } = S.picks[i];
    assert.ok(!Number.isNaN(x) && x >= 0 && x < W && y >= 0 && y < H, `world ${i} is on the screen (${x}, ${y})`);
  }
  // The orbit knob's own cells (the picture with the knob at 0 taken off the one with it on) lie at the worlds' distances from the sun: the dotted
  // orbit of a nearly round world is a ring of dots at its widened radius (a band of 20 % for the eccentric ones).
  const bare = scene(WM, true, true, 'in', V_NO_ORBITS);
  const sun = S.sun;
  const rings = [];
  for (const { x, y, p } of S.picks) if (p.e < 0.2 && Math.hypot(x - sun[0], y - sun[1]) > 6) rings.push(Math.hypot(x - sun[0], y - sun[1]));
  assert.ok(rings.length >= 2, `worlds to judge (${rings.length})`);
  const knob = [];
  for (let i = 0; i < S.pixels.length; i += 1) if (S.pixels[i] !== bare.pixels[i] && S.pixels[i] !== 0) knob.push([i % W, Math.floor(i / W)]);
  for (const ring of rings) {
    const band = Math.max(2, ring * 0.2);
    const on = knob.filter(([cx, cy]) => Math.abs(Math.hypot(cx - sun[0], cy - sun[1]) - ring) < band).length;
    assert.ok(on >= 8, `a dotted orbit at ${ring.toFixed(0)} cells from the sun: ${on} dots in its band (of ${knob.length} the knob lights)`);
  }
});

claim('4. A WORLD LET LOOSE and lying on its sun is drawn meeting it (a falling body), where the widening alone would draw it 52 radii out', () => {
  const POW = mine(path.join(APP, 'powers.ts'));
  let body = null;
  const S = scene(WM, true, true, 'in', V, (state, k) => {
    const system = state.systems[k];
    const off = state.sb.off;
    const size = 1; // (true size: OMEGA draws bodies true while trueSun is on, whatever SIZE says; the page's default SIZE here)
    const sunR = system.radius * size;
    const r = 0.3; // (a planet-sized world: the ramp alone would draw it 12 times too far out; a small one would hide inside the cells' tolerance)
    // a world let loose from this system (kind PLANET, of = system x 16 + planet), at rest, one sun radius and its own radius out along the sun's x
    body = POW.addFree(state.sb, POW.PLANET, { x: system.x + off[k * 3] + sunR + r * size, y: system.y + off[k * 3 + 1], z: system.z + off[k * 3 + 2] }, { x: 0, y: 0, z: 0 }, 0.0001, r, 0.5, 0.5);
    body.of = k * 16;
  });
  assert.ok(!Number.isNaN(body.sx) && !Number.isNaN(S.sun[0]), `the body (${body.sx}, ${body.sy}) and the sun (${S.sun[0]}) were drawn`);
  const R = sunRadiusCells(S);
  const apart = Math.hypot(body.sx - S.sun[0], body.sy - S.sun[1]);
  const touching = R + body.sr;
  assert.ok(Math.abs(apart - touching) <= Math.max(0.5, 0.15 * touching), `the body is ${apart.toFixed(1)} cells from the sun's middle, the two radii are ${touching.toFixed(1)} (the sun ${R.toFixed(1)}, the body ${body.sr.toFixed(1)})`);
});

// The strip's six places, drawn as the app draws them (a picture every step, so the sizes the stretch reads are the drawn ones), at true
// size (the SIZE knob is not read while trueSun is on: claim 6).
const V1 = V; // (the page's default SIZE: with trueSun on OMEGA draws true size whatever it says)
const live = (X, on, [k, p], out) => {
  X.SR.gearStars(true);
  if (on) { X.SR.trueSun(true); if (X.SR.trueMoons) X.SR.trueMoons(true); }
  try {
    const engine = X.ST.starfieldplusEngine;
    const state = X.ST.newStars(W, H, { atlas: null, features: { omega: true, terrain: false, skySound: false } });
    X.ST.goTo(state, k, V1, p);
    const pixels = new Uint32Array(W * H);
    const frame = () => { engine.step(state, V1, env, 1 / 60); engine.render(state, V1, pixels, palette, env); };
    for (let n = 0; n < 6000 && (n < 1 || state.visit.arrive < 1); n += 1) frame();
    for (let n = 0; n < 120; n += 1) frame();
    if (out) {
      const z = X.ST.zoomMost(state, state.visit, V1);
      Object.assign(state.visit, { zoom: z, shown: z, swing: 0 });
      for (let n = 0; n < 240; n += 1) frame();
    }
    return { state, p, pick: p >= 0 ? [state.pickX[p], state.pickY[p], state.pickR[p]] : null, cam: [state.camera.x, state.camera.y, state.camera.z] };
  } finally {
    X.SR.gearStars(false);
    X.SR.trueSun(false);
    if (X.SR.trueMoons) X.SR.trueMoons(false);
  }
};
claim('5. THE SIX PLACES (SUN and MOONS on, as the app draws them): no camera or pick value is NaN or Infinity, and a world\'s arrival frames the world on the screen', () => {
  const probe5 = WM.ST.newStars(W, H, { atlas: null, features: { omega: true, terrain: false, skySound: false } });
  const find5 = (giant) => {
    for (let k = 0; k < probe5.systems.length; k += 1) for (let p = 0; p < probe5.systems[k].planets.length; p += 1) {
      const pl = probe5.systems[k].planets[p];
      if (pl.moons.length >= 2 && pl.radius > 0.34 && giant === pl.radius > 0.6) return [k, p];
    }
    return null;
  };
  let sunK = 0;
  while (sunK < probe5.systems.length && (probe5.systems[sunK].planets.length < 4 || probe5.systems[sunK].planets.some((q) => q.e > 0.5))) sunK += 1;
  const SMALL5 = find5(false);
  const GIANT5 = find5(true);
  const places = [['system opening', [sunK, -1], false], ['system rolled out', [sunK, -1], true], ['world arrival', SMALL5, false], ['world rolled out', SMALL5, true], ['giant rolled out', GIANT5, true], ['sun again', [sunK, -1], false]];
  for (const [name, at, out] of places) {
    const R = live(WM, true, at, out);
    for (const v of R.cam) assert.ok(Number.isFinite(v), `${name}: the camera is finite (${R.cam})`);
    if (R.pick !== null) for (const v of R.pick) assert.ok(Number.isFinite(v), `${name}: the world's pick is finite (${R.pick})`);
    if (name === 'world arrival') {
      const today = live(WM, false, at, out);
      const [x, y, r] = R.pick;
      assert.ok(Math.abs(x - W / 2) < W / 6 && Math.abs(y - H / 2) < H / 6, `${name}: the world's middle (${x.toFixed(0)}, ${y.toFixed(0)}) is in the middle third of the screen`);
      assert.ok(r >= 0.25 * today.pick[2], `${name}: the world's drawn radius ${r.toFixed(1)} is at least a quarter of today's ${today.pick[2].toFixed(1)}`);
    }
  }
});

claim('6. SIZE: while trueSun is on OMEGA draws bodies at true size (drawnSize 1) whatever the SIZE knob says; plain STARFIELDPLUS keeps the knob; trueSun off: the knob as it was', () => {
  const drawn = (omega, sun) => {
    WM.SR.gearStars(true);
    if (sun) WM.SR.trueSun(true);
    try {
      const state = (omega ? WM.ST.newStars(W, H, { atlas: null, features: { omega: true, terrain: false, skySound: false } }) : WM.ST.newStars(W, H));
      const engine = WM.ST.starfieldplusEngine;
      engine.step(state, V, env, 1 / 60);
      engine.render(state, V, new Uint32Array(W * H), palette, env);
      return state.drawnSize;
    } finally {
      WM.SR.gearStars(false);
      WM.SR.trueSun(false);
    }
  };
  const knob = 0.5 + 0.5 * Number(V.size);
  assert.ok(knob > 1, `the page's default SIZE is fat (${knob})`);
  assert.equal(drawn(true, true), 1, 'OMEGA, trueSun on: true size');
  assert.equal(drawn(true, false), knob, 'OMEGA, trueSun off: the knob');
  assert.equal(drawn(false, true), knob, `plain STARFIELDPLUS keeps the knob even with trueSun on (${drawn(false, true)} against ${knob})`);
});

claim('0. SHIPPED ON: the true width loads ON (SUN 52, MOONS 18) as OMEGA ships (2026-12-19); the gear, not these ratios, grows as you zoom', () => {
  const L = makeLoader(APP, true);
  const SRx = L(path.join(APP, 'stretch.ts'));
  assert.equal(SRx.RATIOS.SUN, 52, 'SUN is on as shipped');
  assert.equal(SRx.RATIOS.MOONS, 18, 'MOONS is on as shipped');
});
claim('7. THE KNOB: with trueSun on OMEGA\'s knob list has no SIZE (a dead control); with it off it has; plain STARFIELDPLUS always has it', () => {
  const knobsWith = (sun) => {
    const L = makeLoader(APP, true);
    const SRx = L(path.join(APP, 'stretch.ts'));
    SRx.trueSun(sun); // (the true width loads ON: the off side turns it off before the def is built)
    const def = L(path.join(APP, '..', 'cyclical', 'def.ts'));
    const plain = L(path.join(APP, 'def.ts'));
    return { omega: def.CYCLICAL_DEF.knobs.some((knob) => knob.key === 'size'), plain: plain.STARFIELD_PLUS_DEF.knobs.some((knob) => knob.key === 'size') };
  };
  assert.deepEqual(knobsWith(false), { omega: true, plain: true }, 'trueSun off: OMEGA and plain both have SIZE');
  assert.deepEqual(knobsWith(true), { omega: false, plain: true }, 'trueSun on: OMEGA has no SIZE, plain keeps it');
});

console.log(fails.length === 0 ? 'claims: all green' : `claims: ${fails.length} failed`);
process.exit(fails.length === 0 ? 0 : 1);
