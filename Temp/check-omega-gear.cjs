/**
 * TRUE BODIES, SCALE-STRETCH section 24 (THE WIDTH GROWS AS YOU ZOOM; Luke, 2026-12-19: "no it grows as you zoom"): the gear.
 *   PURE (`stretch.ts`): `gearOf(n, full, rolls)` is `full` at n <= 0, 1 from `rolls` out, the same share a roll in the middle (about 1.39 for 52 over 12), no corner at either end (each eased
 *     over 1.5 rolls), never above `full`, never under 1, smooth; a body's SIZE (the divisor `sizeSeen`) never follows the gear, and the ramps stay 1 at a surface at every gear (touching touches).
 *   IN THE SKY (`sim.ts`): at `visitDistance`'s OWN distance the gear is exactly the true 52 whatever room the visit has (three sizes); two systems at different distances have their own gears in one
 *     frame; the gear reads no clock; rolling in then out returns the same gears and the same drawn world.
 * Plants (each must fail its own claim): the ease dropped (a corner), the gear never reaching full, a body's size divided by the gear, the arrival counted from the view's half-height, one gear for
 * every system, a gear that reads the clock.
 * Run: node Temp/check-omega-gear.cjs (the clean run, then every plant).
 */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const { execFileSync } = require('node:child_process');

const APP = path.join(__dirname, '..', 'app', 'lib', 'backdrops', 'starfieldplus');
const PLANT = process.env.GEAR_PLANT || '';
const PLANTS = {
  'no-ease': ['stretch.ts', 'const e = Math.min(GEAR_EASE, rolls / 2);', 'const e = 1e-6;', /GEAR: THE LAW/],
  'never-full': ['stretch.ts', 'return full <= 1 ? 1 : full ** (1 - gearAlong(n, rolls));', 'return full <= 1 ? 1 : (full * 0.8) ** (1 - gearAlong(n, rolls));', /GEAR: THE LAW/],
  'size-by-gear': ['stretch.ts', 'return length / (k.FRAME === true ? k.STARS : k.STARS * k.SUN);', 'return length / (k.FRAME === true ? k.STARS : k.STARS * (k.SUNGEAR ?? k.SUN));', /GEAR: A BODY'S SIZE/],
  'half-height': ['sim.ts', 'gearOf(Math.log((away * arrivalHalf(out === 1 ? system : { ...system, reach: system.reach * out }, sunTrue, state.drawnSize, gearRoom)) / (system.reach * out * sunTrue * focal)) / LOG_ROLL, sunTrue, SUN_ROLLS);', 'gearOf(Math.log((away * (Math.min(w, h) / 2 / 1.1)) / (system.reach * out * sunTrue * focal)) / LOG_ROLL, sunTrue, SUN_ROLLS);', /GEAR: AT THE ARRIVAL FRAMING/],
  'one-gear': ['sim.ts', '      state.gear[k] = gearHere;', '      state.gear.fill(gearHere);', /GEAR: EVERY SYSTEM/],
  'marks-at-full': ['sim.ts', 'gearOfSystem(state, k, sun));\n    return inFrameOf(state, sx + dx * s', 'sun);\n    return inFrameOf(state, sx + dx * s', /GEAR: THE SEAM/],
  'surface-ramp': ['stretch.ts', 'if (!(r > sunRadius)) return 1;', 'if (!(r > sunRadius)) return sun;', /GEAR: A BODY'S SIZE/],
  // (2026-12-22: the dots are drawn by the readable sky's loop, BEACONS on, as shipped; the plant of 2026-12-19 edited the other loop's line, which draws nothing then.)
  'orbits-not-widened': ['sim.ts', '            stretched(state, system, planet, bx, by, bz, at, NO_MOON, orbitDot);\n            project(camera, orbitDot.x, orbitDot.y, orbitDot.z, w, h, where);\n            [ringX[d]', '            project(camera, bx + at.x, by + at.y, bz + at.z, w, h, where);\n            [ringX[d]', /GEAR: THE ORBITS GROW/],
  'worlds-not-widened': ['stretch.ts', 'const s = sunRamp(ro, sun.radius, k.SUNGEAR ?? k.SUN);', 'const s = 1;', /GEAR: THE FIRST WORLD/],
  'clock': ['sim.ts', '      state.gear[k] = gearHere;', '      state.gear[k] = gearHere * (1 + 0.05 * Math.sin(state.t * 3));', /GEAR: NO CLOCK/],
};
for (const p of Object.values(PLANTS)) require('./omega-sim.cjs').moved(APP, p); // (sim.ts's lines: in the piece that holds them now)

if (process.env.GEAR_CHILD !== '1') {
  const run = (env) => {
    try {
      return { code: 0, out: execFileSync(process.execPath, [__filename], { env: { ...process.env, ...env, GEAR_CHILD: '1' }, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 26 }) };
    } catch (error) {
      return { code: error.status ?? 1, out: String(error.stdout ?? '') + String(error.stderr ?? '') };
    }
  };
  const clean = run({});
  process.stdout.write(clean.out);
  assert.equal(clean.code, 0, 'the clean run is green');
  let caught = 0;
  for (const [name, plant] of Object.entries(PLANTS)) {
    const result = run({ GEAR_PLANT: name });
    const failed = result.out.split('\n').filter((line) => line.includes('FAIL'));
    const ok = result.code !== 0 && failed.some((line) => plant[3].test(line));
    console.log(`  ${ok ? 'red ' : 'MISS'} plant ${name}: ${failed.length} claim(s) failed${ok ? '' : ` - expected ${plant[3]}; got: ${failed.join(' | ') || result.out.slice(-300)}`}`);
    if (ok) caught += 1;
  }
  assert.equal(caught, Object.keys(PLANTS).length, `every plant is caught by its own claim (${caught} of ${Object.keys(PLANTS).length})`);
  console.log(`check-omega-gear: green, and ${caught} of ${Object.keys(PLANTS).length} plants red`);
  process.exit(0);
}

const ts = require('typescript');
const cache = new Map();
const load = (file) => {
  if (cache.has(file)) return cache.get(file).exports;
  let source = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  const plant = PLANTS[PLANT];
  if (plant !== undefined && path.dirname(file) === APP && path.basename(file) === plant[0]) {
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
const at = (f) => load(path.join(APP, f));
const SR = at('stretch.ts');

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
const near = (got, want, tolerance, what) => assert.ok(Math.abs(got - want) <= tolerance, `${what}: ${got} is not within ${tolerance} of ${want}`);

claim('GEAR: THE LAW: full at the arrival framing and nearer, 1 from the roll count out, the same share a roll between (no corner), never over full or under 1, for the sun (52 over 12), a world\'s moons (18 over 9) and a giant\'s (6 over 6)', () => {
  for (const [full, rolls] of [[52, 12], [18, 9], [6, 6], [52, 8], [52, 18]]) {
    near(SR.gearOf(0, full, rolls), full, 1e-9, `at the framing (full ${full})`);
    near(SR.gearOf(-5, full, rolls), full, 1e-9, 'nearer than the framing');
    near(SR.gearOf(rolls, full, rolls), 1, 1e-9, `from ${rolls} rolls out`);
    near(SR.gearOf(rolls + 7, full, rolls), 1, 1e-9, 'beyond');
    near(SR.gearOf(rolls / 2, full, rolls), Math.sqrt(full), 1e-9, 'half way is the middle of the way');
    let was = SR.gearOf(0, full, rolls);
    for (let n = 0.01; n <= rolls; n += 0.01) {
      const now = SR.gearOf(n, full, rolls);
      assert.ok(now <= was + 1e-12 && now >= 1 - 1e-12 && now <= full + 1e-12, `monotone and in range at n ${n.toFixed(2)}: ${now}`);
      assert.ok(Math.log(was / now) < 0.02 * Math.log(full) + 1e-9, `no step: ${was} to ${now} at n ${n.toFixed(2)}`);
      was = now;
    }
    // the same share every roll in the middle
    const e = 1.5;
    const share = (n) => SR.gearOf(n, full, rolls) / SR.gearOf(n + 1, full, rolls);
    const mid = share(e + 0.5);
    for (let n = e; n + 1 <= rolls - e; n += 0.25) near(share(n), mid, 1e-9, `the same share a roll in the middle (n ${n})`);
    near(mid, full ** (1 / (rolls - e)), 1e-9, 'that share is full ^ (1 / (rolls - ease))');
    // no corner: the rate (per roll, of the exponent) is continuous where the ease meets the middle and where it meets the ends
    const rate = (n) => (SR.gearAlong(n + 0.001, rolls) - SR.gearAlong(n - 0.001, rolls)) / 0.002;
    for (const n of [e, rolls - e]) assert.ok(Math.abs(rate(n + 0.01) - rate(n - 0.01)) < 0.01 / (rolls - e), `no corner at ${n} (full ${full}, rolls ${rolls})`);
    assert.ok(Math.abs(rate(0.0005)) < 0.01 / (rolls - e) && Math.abs(rate(rolls - 0.0005)) < 0.01 / (rolls - e), `no corner at the ends (full ${full}, rolls ${rolls}): the rate there is nothing`);
  }
});
claim('GEAR: A BODY\'S SIZE never follows the gear: what a length is drawn as is the same at gear 1, 7 and 52; and the ramps are 1 at a surface at every gear (a body on its sun, touching worlds)', () => {
  const sun = { x: 0, y: 0, z: 0, radius: 1.2 };
  const out = { x: 0, y: 0, z: 0 };
  const hang = { ringEdge: 0.5, firstMoon: 3, moons: 18 };
  let size = null;
  for (const gear of [1, 7, 52]) {
    const k = { STARS: 211, SUN: 52, MOONS: 18, SUNGEAR: gear, MOONGEAR: Math.min(18, gear) };
    const length = SR.sizeSeen(1.5, k);
    if (size === null) size = length;
    near(length, size, 1e-12, `a length at gear ${gear}`);
    // a body on its sun's surface: drawn on it (the offset of one sun radius is drawn as one sun radius, whatever the gear)
    SR.seen(sun, { x: 1.2, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }, hang, out, k);
    near(out.x * (211 * 52), 1.2, 1e-9, `on its sun's surface at gear ${gear}`);
    // a moon on its planet's surface, drawn on it
    SR.seen(sun, { x: 5, y: 0, z: 0 }, { x: 0.5, y: 0, z: 0 }, hang, out, k);
    const planetOnly = SR.seen(sun, { x: 5, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }, hang, { x: 0, y: 0, z: 0 }, k);
    near((out.x - planetOnly.x) * (211 * 52), 0.5, 1e-9, `a moon on its planet's surface at gear ${gear}`);
  }
  // and the ramps run at the gear: far from the sun, the drawn offset is the gear's share of the true one
  const far = SR.seen(sun, { x: 40, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }, hang, { x: 0, y: 0, z: 0 }, { STARS: 211, SUN: 52, MOONS: 18, SUNGEAR: 4 });
  near(far.x * 211 * 52, 40 * 4, 1e-6, 'far from the sun the orbit is drawn gear (4) times as wide');
});

// ---- in the sky
const ST = at('sim.ts');
const D = at('def.ts');
const K = at('../knobs.ts');
const E = at('../engine.ts');
const V = K.parseValues(D.STARFIELD_PLUS_DEF, {});
const palette = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel(60 + ((n * 97) % 180), 60 + ((n * 57) % 180), 60 + ((n * 151) % 180))]));
const [W, H] = [320, 180];
const env = { w: W, h: H, pointer: null, solids: [], random: () => 0.5 };
const engine = ST.starfieldplusEngine;
const arrived = (k, solids = []) => {
  const env = { w: W, h: H, pointer: null, solids, random: () => 0.5 };
  const state = ST.newStars(W, H, { atlas: null, features: { omega: true, terrain: false, skySound: false } });
  ST.goTo(state, k, V, -1);
  const px = new Uint32Array(W * H);
  const frame = () => { engine.step(state, V, env, 1 / 60); engine.render(state, V, px, palette, env); };
  for (let n = 0; n < 6000 && (n < 1 || state.visit.arrive < 1); n += 1) frame();
  for (let n = 0; n < 200; n += 1) frame();
  return { state, frame };
};
const firstSystem = (() => { const probe = ST.newStars(W, H, { atlas: null, features: { omega: true } }); let k = 0; while (k < probe.systems.length && probe.systems[k].planets.length < 3) k += 1; return k; })();

claim('GEAR: AT THE ARRIVAL FRAMING the gear is exactly the true 52, whatever room the visit has (the bare patch of desk, three sizes): nothing stretches inside a system', () => {
  const rooms = new Set();
  for (const solids of [[], [{ x0: Math.floor(W * 0.5), y0: 0, x1: W, y1: H }], [{ x0: Math.floor(W * 0.25), y0: 0, x1: W, y1: H }]]) {
    const { state } = arrived(firstSystem, solids);
    rooms.add(Math.round(state.aim.r));
    near(state.gear[firstSystem], SR.SUN_TRUE, 1e-3, `the gear at the arrival with room ${state.aim.r.toFixed(1)}`);
  }
  assert.ok(rooms.size === 3, `three different rooms were tried (${[...rooms].join(', ')})`);
});
claim('GEAR: EVERY SYSTEM has its own gear in one frame: the one arrived at is at 52, another in the picture is at its own (smaller)', () => {
  const { state } = arrived(firstSystem);
  let others = 0;
  for (let j = 0; j < state.systems.length; j += 1) if (j !== firstSystem && state.gear[j] > 0) { others += 1; assert.ok(state.gear[j] < state.gear[firstSystem] - 1e-6, `system ${j}'s gear ${state.gear[j]} is under the arrived one's ${state.gear[firstSystem]}`); }
  assert.ok(others > 0, 'at least one other system is in the picture with a gear of its own');
});
claim('GEAR: NO CLOCK: rolled in, out and in again, the gear and the world are as they were, and the gear does not move with the clock at rest', () => {
  const { state, frame } = arrived(firstSystem);
  const run = (zoom) => {
    Object.assign(state.visit, { zoom, shown: zoom, swing: 0 });
    for (let n = 0; n < 120; n += 1) frame();
    return [state.gear[firstSystem], state.pickX[0], state.pickY[0]];
  };
  const a = run(1.25 ** 7);
  const b = run(1.25 ** 3);
  const c = run(1.25 ** 7);
  assert.ok(a[0] > 1 && a[0] < SR.SUN_TRUE, `rolled out 7 the gear is between (${a[0]})`);
  assert.ok(b[0] > a[0], `rolled in it is wider (${b[0]} against ${a[0]})`);
  near(c[0], a[0], 1e-6, 'in then out returns the gear');
  const still = [];
  for (let n = 0; n < 5; n += 1) { for (let m = 0; m < 37; m += 1) frame(); still.push(state.gear[firstSystem]); }
  for (const g of still) near(g, still[0], 1e-6, 'at rest the gear does not move with the clock');
});

claim('GEAR: THE SEAM: a world, its rail and its crash mark are drawn in the same place at every gear (a point on a world\'s orbit asked of the marks\' seam `inFrameDrawn` is where `planetPlace` draws the world), and a body on its sun\'s surface is drawn on it (touching) at every gear', () => {
  const { state, frame } = arrived(firstSystem);
  const system = state.systems[firstSystem];
  const U = at('universe.ts');
  for (const n of [14, 10, 6, 2, 0]) {
    Object.assign(state.visit, { zoom: 1.25 ** n, shown: 1.25 ** n, swing: 0 });
    for (let i = 0; i < 150; i += 1) frame();
    for (let p = 0; p < Math.min(3, system.planets.length); p += 1) {
      const world = { x: 0, y: 0, z: 0 };
      const mark = { x: 0, y: 0, z: 0 };
      ST.planetPlace(state, firstSystem, p, world);
      const orbit = { x: 0, y: 0, z: 0 };
      U.placeOnOrbit(system.planets[p], ST.simTime(state), orbit);
      const off = state.sb.off;
      ST.inFrameDrawn(state, system.x + off[firstSystem * 3] + orbit.x, system.y + off[firstSystem * 3 + 1] + orbit.y, system.z + off[firstSystem * 3 + 2] + orbit.z, firstSystem, mark);
      const apart = Math.hypot(world.x - mark.x, world.y - mark.y, world.z - mark.z);
      const scale = Math.max(1e-9, Math.hypot(world.x - system.x, world.y - system.y, world.z - system.z));
      assert.ok(apart <= 1e-6 * Math.max(1, scale), `n ${n}, world ${p}: its mark is ${apart} from it (gear ${state.gear[firstSystem].toFixed(2)})`);
    }
    // a body on the sun's surface is drawn on it: the drawn offset keeps its length
    const sunR = system.radius * state.drawnSize;
    const at1 = { x: 0, y: 0, z: 0 };
    const off = state.sb.off;
    ST.inFrameDrawn(state, system.x + off[firstSystem * 3] + sunR, system.y + off[firstSystem * 3 + 1], system.z + off[firstSystem * 3 + 2], firstSystem, at1);
    const base = { x: 0, y: 0, z: 0 };
    ST.inFrameDrawn(state, system.x + off[firstSystem * 3], system.y + off[firstSystem * 3 + 1], system.z + off[firstSystem * 3 + 2], firstSystem, base);
    const drawnOut = Math.hypot(at1.x - base.x, at1.y - base.y, at1.z - base.z);
    const sameAs = { x: 0, y: 0, z: 0 };
    ST.inFrameOf(state, system.x + off[firstSystem * 3] + sunR, system.y + off[firstSystem * 3 + 1], system.z + off[firstSystem * 3 + 2], firstSystem, sameAs);
    const plain = Math.hypot(sameAs.x - base.x, sameAs.y - base.y, sameAs.z - base.z);
    assert.ok(Math.abs(drawnOut - plain) <= 1e-9 * Math.max(1, plain) + 1e-12, `n ${n}: a body on the sun's surface is drawn ${drawnOut} out, the plain frame has ${plain}`);
  }
});

claim('GEAR: THE ORBITS GROW: a world is drawn farther from its sun the nearer you come, over the notches, and at the system\'s own view at the true distance (52 times today\'s); and its dotted orbit is drawn where the world is, at every gear (the planted fault: the dots left at today\'s places)', () => {
  const { state, frame } = arrived(firstSystem);
  const system = state.systems[firstSystem];
  const U = at('universe.ts');
  const off = state.sb.off;
  const sun = { x: system.x + off[firstSystem * 3], y: system.y + off[firstSystem * 3 + 1], z: system.z + off[firstSystem * 3 + 2] };
  let was = 0;
  const px = new Uint32Array(W * H);
  const noOrbits = { ...V, orbits: 0 };
  for (const n of [16, 12, 8, 4, 2, 0]) {
    Object.assign(state.visit, { zoom: 1.25 ** n, shown: 1.25 ** n, swing: 0 });
    for (let i = 0; i < 150; i += 1) frame();
    // the first world's drawn distance from its sun, in the picture's frame: grows over the notches, 52 times today's at the system's own view
    const world = { x: 0, y: 0, z: 0 };
    ST.planetPlace(state, firstSystem, 0, world);
    const planet = system.planets[0];
    const drawn = Math.hypot(world.x - sun.x, world.y - sun.y, world.z - sun.z);
    const today = Math.hypot(...Object.values(U.placeOnOrbit(planet, ST.simTime(state), { x: 0, y: 0, z: 0 })));
    assert.ok(drawn >= was - 1e-9, `n ${n}: the world is no nearer its sun than at the notch before (${drawn} against ${was})`);
    was = drawn;
    if (n === 0) assert.ok(Math.abs(drawn / today / SR.SUN_TRUE - 1) < 0.02, `at the system's own view the world is 52 times as far as today's (x${(drawn / today).toFixed(2)})`);
    if (n === 16) assert.ok(drawn / today < 52 * 0.2, `far out the system is still compact (x${(drawn / today).toFixed(2)})`);
    // the dotted orbits lie where the worlds are: every cell the orbits add to the picture is near an orbit drawn through the same seam
    if (n === 2 || n === 0) {
      // (the dotted orbits alone: the orbit layers, which draw rails through the seam on their own, are off for both pictures)
      const LAY = at('layers.ts');
      LAY.LAYERS.on = false;
      const a = new Uint32Array(W * H);
      engine.render(state, V, a, palette, env);
      px.fill(0);
      engine.render(state, noOrbits, px, palette, env);
      LAY.LAYERS.on = true;
      const near = new Set();
      const where = { sx: 0, sy: 0, depth: 0 };
      for (const pl of system.planets) {
        for (let d = 0; d < 720; d += 1) {
          const p = U.pointOnEllipse(pl, (d / 720) * Math.PI * 2, { x: 0, y: 0, z: 0 });
          const dr = { x: 0, y: 0, z: 0 };
          ST.inFrameDrawn(state, sun.x + p.x, sun.y + p.y, sun.z + p.z, firstSystem, dr);
          U.project(state.camera, dr.x, dr.y, dr.z, W, H, where);
          if (where.depth <= 0) continue;
          const cx = Math.floor(where.sx), cy = Math.floor(where.sy);
          for (let dy = -2; dy <= 2; dy += 1) for (let dx = -2; dx <= 2; dx += 1) near.add((cy + dy) * W + cx + dx);
        }
      }
      // where the sun and the first world are on the screen: some cell the orbits add lies as far from the sun as the world is (the dots are not all crowded round the sun at today's size)
      const sunAt = { x: 0, y: 0, z: 0 };
      ST.inFrameDrawn(state, sun.x, sun.y, sun.z, firstSystem, sunAt);
      const s0 = { sx: 0, sy: 0, depth: 0 };
      U.project(state.camera, sunAt.x, sunAt.y, sunAt.z, W, H, s0);
      U.project(state.camera, world.x, world.y, world.z, W, H, where);
      const reach = Math.hypot(where.sx - s0.sx, where.sy - s0.sy);
      let added = 0, onOrbit = 0, farthest = 0;
      for (let i = 0; i < W * H; i += 1) if (a[i] !== px[i]) { added += 1; if (near.has(i)) onOrbit += 1; farthest = Math.max(farthest, Math.hypot((i % W) + 0.5 - s0.sx, Math.floor(i / W) + 0.5 - s0.sy)); }
      assert.ok(farthest >= 0.7 * reach, `n ${n}: the orbits reach out as far from the sun as the world is drawn (${farthest.toFixed(1)} cells against ${reach.toFixed(1)})`);
      assert.ok(added >= 8, `n ${n}: the orbits add cells to the picture (${added})`);
      assert.ok(onOrbit >= 0.8 * added, `n ${n}: the cells the orbits add lie on the orbits drawn through the seam (${onOrbit} of ${added})`);
    }
  }
});

claim('GEAR: THE FIRST WORLD IS CLEAR OF THE SUN (Luke, 2026-12-19: "i zoomed in on a star and the first planet i saw was basically inside it"): at a system\'s own view, in each of several systems, the nearest world that the sun has not swallowed is drawn well outside the sun\'s disc: at least 8 sun radii from its middle', () => {
  const U = at('universe.ts');
  const probeState = ST.newStars(W, H, { atlas: null, features: { omega: true } });
  const picks = [];
  for (let k = 0; k < Math.min(probeState.systems.length, 60) && picks.length < 5; k += 1) if (probeState.systems[k].planets.length >= 2) picks.push(k);
  assert.ok(picks.length >= 4, 'enough systems to look at (' + picks.length + ')');
  for (const k of picks) {
    const { state } = arrived(k);
    const system = state.systems[k];
    const off = state.sb.off;
    const sun = { x: system.x + off[k * 3], y: system.y + off[k * 3 + 1], z: system.z + off[k * 3 + 2] };
    const sunR = system.radius * state.drawnSize;
    let least = Infinity;
    system.planets.forEach((planet, p) => {
      const o = U.placeOnOrbit(planet, ST.simTime(state), { x: 0, y: 0, z: 0 });
      if (Math.hypot(o.x, o.y, o.z) < sunR * 1.05) return; // (swallowed: not drawn)
      const world = { x: 0, y: 0, z: 0 };
      ST.planetPlace(state, k, p, world);
      least = Math.min(least, Math.hypot(world.x - sun.x, world.y - sun.y, world.z - sun.z) / sunR);
    });
    assert.ok(least >= 8, `system ${k}: the nearest world is ${least.toFixed(2)} sun radii from the sun's middle at the system's own view (gear ${state.gear[k].toFixed(1)}): clear of the disc needs 8`);
  }
});

console.log(fails.length === 0 ? 'claims: all green' : `claims: ${fails.length} failed`);
process.exit(fails.length === 0 ? 0 : 1);
