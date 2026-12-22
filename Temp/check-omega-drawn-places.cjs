/**
 * TRUE BODIES (2026-12-22): the worlds of OMEGA are drawn up to 52 times as far from their sun as the numbers they move by, so whatever meets them from outside the drawing has to go
 * by where things are DRAWN (`sim.ts` `seenPlace`, and backwards `fromDrawn`). Held at a system's own view, where the width is full:
 *   HAND: a sun, a world or a hole made by a press is drawn under the hand, anywhere in the view, follows it as it is dragged and is taken hold of again where it is seen;
 *   THROW: let go, it goes on as fast on the screen as the hand threw it, not 52 times as fast;
 *   STRIKE: a body lying on a world is drawn lying on it (a comet strikes the world it flies to), and farther out it lies among the widened orbits;
 *   FLIGHT: the flight to a coming crash ends looking at the two that will meet, where they are drawn;
 *   FLASH: a crash's flash is drawn where the crash was seen.
 * With the true width off the hand's place is the body's own, number for number.
 * Plants (each must fail its own claim): held by the hand's own place, a body carried past a world sticking to it, thrown at the hand's own speed, no world pulls what flies to it, the flight to the old place, the flash at the old place.
 * Run: node Temp/check-omega-drawn-places.cjs (the clean run, then every plant).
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
  'held-by-the-hand': ['starfieldplus/sim.ts', 'const share = fromDrawn(state, grab.body, handAt);', 'const share = 1;', /HAND:/],
  'held-sticks-to-worlds': ['starfieldplus/sim.ts', ' && state.sb.grab?.body !== b) {', ') {', /HAND:/],
  'thrown-too-fast': ['starfieldplus/sim.ts', 'const thrown = grab.body === null ? THROW : THROW * handShare(state, grab.body);', 'const thrown = THROW;', /THROW:/],
  'no-world-pulls': ['starfieldplus/sim.ts', 'if (gap >= (radius + b.r * size) * SPHERE_SPAN) continue;', 'if (gap >= 0) continue;', /STRIKE:/],
  'flight-to-the-old-place': ['cyclical/crash-go.ts', 'const a = aAt === null ? null : seen(aAt);\n  const b = bAt === null ? null : seen(bAt);', 'const a = aAt;\n  const b = bAt;', /FLIGHT:/],
  'flash-at-the-old-place': ['starfieldplus/sim.ts', 'if (own) seenPlace(state, f, at);', 'if (own) seenAt(state, f.x, f.y, f.z, at);', /FLASH:/],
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
  console.log(`check-omega-drawn-places: green, and ${caught} of ${Object.keys(PLANTS).length} plants red`);
  process.exit(0);
}

const ts = require('typescript');
const cache = new Map();
const load = (file) => {
  if (cache.has(file)) return cache.get(file).exports;
  let source = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  const plant = PLANTS[PLANT];
  if (plant !== undefined && file.replace(/\\/g, '/').endsWith(`backdrops/${plant[0]}`)) {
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


const ST = at('sim.ts');
const U = at('universe.ts');
const P = at('powers.ts');
const D = at('def.ts');
const K = at('../knobs.ts');
const E = at('../engine.ts');
const G = at('../cyclical/crash-go.ts');
const V = K.parseValues(D.STARFIELD_PLUS_DEF, {});
const palette = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel(60 + ((n * 97) % 180), 60 + ((n * 57) % 180), 60 + ((n * 151) % 180))]));
const [W, H] = [320, 180];
const engine = ST.starfieldplusEngine;
const envAt = (pointer) => ({ w: W, h: H, pointer, solids: [], random: () => 0.5 });
const px = new Uint32Array(W * H);
const frame = (state, pointer = null, values = V) => {
  engine.step(state, values, envAt(pointer), 1 / 60);
  engine.render(state, values, px, palette, envAt(pointer));
};
const arrived = (k) => {
  const state = ST.newStars(W, H, { atlas: null, features: { omega: true, terrain: false, skySound: false } });
  ST.goTo(state, k, V, -1);
  for (let n = 0; n < 6000 && (n < 1 || state.visit.arrive < 1); n += 1) engine.step(state, V, envAt(null), 1 / 60);
  for (let n = 0; n < 5; n += 1) frame(state);
  return state;
};
const K0 = (() => {
  const probe = ST.newStars(W, H, { atlas: null, features: { omega: true } });
  let k = 0;
  while (k < probe.systems.length && probe.systems[k].planets.length < 3) k += 1;
  return k;
})();
const sunOf = (state) => {
  const [s, off] = [state.systems[K0], state.sb.off];
  return { x: s.x + off[K0 * 3], y: s.y + off[K0 * 3 + 1], z: s.z + off[K0 * 3 + 2] };
};
/** World `p`'s place in the numbers it moves by, and where it is drawn. */
const worldOf = (state, p) => {
  const sun = sunOf(state);
  const o = U.placeOnOrbit(state.systems[K0].planets[p], ST.simTime(state), { x: 0, y: 0, z: 0 });
  return { today: { x: sun.x + o.x, y: sun.y + o.y, z: sun.z + o.z }, drawn: ST.planetPlace(state, K0, p, { x: 0, y: 0, z: 0 }) };
};
const apart = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const cellOf = (state, p) => U.project(state.camera, p.x, p.y, p.z, W, H, { sx: 0, sy: 0, depth: 0 });
// (Inside the farthest world's orbit: past it a neighbour star's own system pulls on what is drawn, as it did before the true width.)
const SPOTS = [[0.62, 0.42], [0.74, 0.3], [0.3, 0.7], [0.68, 0.78]].map(([x, y]) => ({ x: Math.round(W * x) + 0.5, y: Math.round(H * y) + 0.5 }));

claim('HAND: a sun, a world and a hole made by a press at a system\'s own view are drawn under the hand, follow it, and are taken again where they are seen', () => {
  const one = arrived(K0);
  for (const press of ['sun', 'planet', 'hole']) {
    const values = { ...V, press };
    for (const spot of SPOTS) {
      const state = one;
      state.sb.grab = null;
      ST.actOn(state, 'clear', V, envAt(null));
      frame(state);
      assert.ok(state.ruler.of === K0 && state.gear[K0] > 51, 'at the system\'s own view, its width full');
      ST.pressSky(state, spot.x, spot.y, values, envAt(null));
      const b = state.sb.grab?.body;
      assert.ok(b, `${press}: in the hand`);
      let hand = { ...spot, down: true };
      for (let n = 0; n < 3; n += 1) frame(state, hand, values);
      assert.ok(Math.hypot(b.sx - hand.x, b.sy - hand.y) < 1.5, `${press} at ${spot.x}, ${spot.y}: drawn at ${b.sx?.toFixed(1)}, ${b.sy?.toFixed(1)}`);
      assert.ok(apart(b, sunOf(state)) < state.systems[K0].reach * 3, `${press}: and it is among the worlds in the numbers they move by (${(apart(b, sunOf(state)) / state.systems[K0].reach).toFixed(2)} reaches out)`);
      for (let n = 0; n < 12; n += 1) frame(state, (hand = { x: hand.x - 3, y: hand.y + (spot.y > H / 2 ? -2 : 2), down: true }), values);
      assert.ok(Math.hypot(b.sx - hand.x, b.sy - hand.y) < 1.5, `${press} dragged to ${hand.x}, ${hand.y}: drawn at ${b.sx?.toFixed(1)}, ${b.sy?.toFixed(1)}`);
    }
  }
  // Carried right past a world, a little to its side: it goes on under the hand, and does not stick to the world.
  {
    const state = one;
    state.sb.grab = null;
    ST.actOn(state, 'clear', V, envAt(null));
    frame(state);
    const by = cellOf(state, worldOf(state, 2).drawn);
    const values = { ...V, press: 'planet' };
    let hand = { x: by.sx - 12, y: by.sy + 2.5, down: true };
    ST.pressSky(state, hand.x, hand.y, values, envAt(null));
    const b = state.sb.grab.body;
    state.sb.grab.depth = by.depth; // (as far off as the world, so it does pass by it)
    for (let n = 0; n < 12; n += 1) {
      frame(state, (hand = { x: hand.x + 2, y: hand.y, down: true }), values);
      assert.ok(Math.hypot(b.sx - hand.x, b.sy - hand.y) < 1.5, `carried past a world at ${by.sx.toFixed(0)}, ${by.sy.toFixed(0)}: the hand at ${hand.x.toFixed(1)}, ${hand.y.toFixed(1)}, drawn at ${b.sx?.toFixed(1)}, ${b.sy?.toFixed(1)}`);
    }
  }
  // Taken again by SHIFT, where it is seen: it stays there.
  const state = arrived(K0);
  const { drawn, today } = worldOf(state, 1);
  const put = { x: drawn.x + 40, y: drawn.y + 12, z: drawn.z };
  ST.fromDrawn(state, null, put);
  const b = P.addFree(state.sb, P.HOLE, put, { x: 0, y: 0, z: 0 }, 0.01, 0.4, 0, 0);
  state.sb.touched = true;
  frame(state);
  const was = { x: b.sx, y: b.sy };
  ST.pressSky(state, was.x, was.y, V, envAt(null), true);
  assert.ok(state.sb.grab?.body === b, 'SHIFT takes it where it is seen');
  for (let n = 0; n < 5; n += 1) frame(state, { ...was, down: true });
  assert.ok(Math.hypot(b.sx - was.x, b.sy - was.y) < 1.5, `and held still it stays there (${was.x.toFixed(1)}, ${was.y.toFixed(1)} to ${b.sx.toFixed(1)}, ${b.sy.toFixed(1)})`);
  assert.ok(apart(today, drawn) > 10, '(the worlds are drawn well out from their numbers)');
});

claim('HAND: with the true width off the hand\'s place is the body\'s own, number for number', () => {
  const state = arrived(K0);
  SR.trueSun(false);
  SR.trueMoons(false);
  const p = { x: state.camera.x + 3, y: state.camera.y - 2, z: state.camera.z + 9 };
  const share = ST.fromDrawn(state, null, p);
  SR.trueSun(true);
  SR.trueMoons(true);
  assert.ok(share === 1 && p.x === state.camera.x + 3 && p.y === state.camera.y - 2 && p.z === state.camera.z + 9, 'nothing moved');
});

claim('THROW: let go, a body goes on as fast on the screen as the hand threw it', () => {
  const values = { ...V, press: 'hole', pull: 0 };
  const state = arrived(K0);
  let hand = { x: W * 0.7, y: H * 0.3, down: true };
  ST.pressSky(state, hand.x, hand.y, values, envAt(null));
  const b = state.sb.grab.body;
  for (let n = 0; n < 25; n += 1) frame(state, (hand = { x: hand.x + 1, y: hand.y + 0.5, down: true }), values);
  frame(state, { ...hand, down: false }, values);
  const from = { x: b.sx, y: b.sy };
  for (let n = 0; n < 6; n += 1) frame(state, null, values);
  const pace = Math.hypot(b.sx - from.x, b.sy - from.y) / 6 / Math.hypot(1, 0.5);
  assert.ok(pace > ST.THROW * 0.5 && pace < ST.THROW * 2, `${pace.toFixed(2)} times the hand's own pace (the throw is ${ST.THROW})`);
});

claim('STRIKE: a body lying on a world is drawn lying on it, and one far from every world lies out among the widened orbits', () => {
  const state = arrived(K0);
  state.systems[K0].planets.forEach((planet, p) => {
    const { today, drawn } = worldOf(state, p);
    const sun = sunOf(state);
    if (apart(today, sun) < state.systems[K0].radius * 2.5) return;
    const r = planet.radius * 0.2;
    const body = { kind: P.PLANET, r, x: today.x, y: today.y + planet.radius + r, z: today.z };
    const seen = ST.seenPlace(state, body, { x: 0, y: 0, z: 0 });
    assert.ok(Math.abs(apart(seen, drawn) / (planet.radius + r) - 1) < 0.05, `world ${p}: touching it, drawn ${(apart(seen, drawn) / (planet.radius + r)).toFixed(2)} times that far from it`);
    const out = { kind: P.PLANET, r, x: sun.x + (today.x - sun.x) * -1, y: sun.y + (today.y - sun.y) * -1, z: sun.z + (today.z - sun.z) * -1 };
    if (state.systems[K0].planets.some((other, q) => apart(worldOf(state, q).today, out) < (other.radius + r) * 5)) return;
    const far = ST.seenPlace(state, out, { x: 0, y: 0, z: 0 });
    if (apart(out, sun) < state.systems[K0].reach * 1.4) assert.ok(Math.abs(apart(far, sun) / apart(out, sun) / 52 - 1) < 0.05, `world ${p}: across the sun from it, x${(apart(far, sun) / apart(out, sun)).toFixed(1)}`);
  });
});

claim('FLIGHT: the flight to a coming crash ends looking at the two that will meet, where they are drawn', () => {
  const state = arrived(K0);
  const { today } = worldOf(state, 1);
  const add = (dx) => P.addFree(state.sb, P.PLANET, { x: today.x + dx, y: today.y + 3, z: today.z }, { x: 0, y: 0, z: 0 }, 1e-9, 0.1, 0.4, 0);
  const [a, b] = [add(0.4), add(-0.4)];
  const seen = (v) => ST.seenPlace(state, v, { x: 0, y: 0, z: 0 });
  const c = { key: 'c1', soon: true, x: today.x, y: today.y + 3, z: today.z, who: [`f${a.id}`, `f${b.id}`], t: 1e9 };
  const go = G.startGo(c, state.camera, 1, 1, seen);
  for (let n = 0; n < 900; n += 1) G.stepGo(go, state.sb, state.systems, state.camera, 0, 1 / 60, 1, W, seen);
  U.aimCamera(state.camera);
  const [sa, sb] = [cellOf(state, seen(a)), cellOf(state, seen(b))];
  for (const s of [sa, sb]) assert.ok(s.depth > 0 && s.sx > 0 && s.sx < W && s.sy > 0 && s.sy < H, `both in the picture (${s.sx.toFixed(0)}, ${s.sy.toFixed(0)})`);
  const [pa, pb] = [seen(a), seen(b)];
  const mid = cellOf(state, { x: (pa.x + pb.x) / 2, y: (pa.y + pb.y) / 2, z: (pa.z + pb.z) / 2 });
  assert.ok(Math.hypot(mid.sx - W / 2, mid.sy - H / 2) < 1, `and the middle between them in the middle of it (${mid.sx.toFixed(1)}, ${mid.sy.toFixed(1)})`);
});

claim('FLASH: a crash\'s flash is drawn where the crash was seen', () => {
  const state = arrived(K0);
  const last = state.systems[K0].planets.length - 1;
  const { today, drawn } = worldOf(state, last);
  const spot = cellOf(state, drawn);
  assert.ok(spot.sx > 0 && spot.sx < W && spot.sy > 0 && spot.sy < H, 'the world is in the picture');
  state.sb.touched = true;
  const without = new Uint32Array(W * H);
  const draw = (into) => { state.glow = null; state.glowBase = null; engine.render(state, V, into, palette, envAt(null)); };
  draw(without);
  state.sb.flashes.push({ x: today.x, y: today.y, z: today.z, age: 0.5, size: 40, heat: 0.5 });
  const lit = new Uint32Array(W * H);
  draw(lit);
  let [n, x, y] = [0, 0, 0];
  for (let i = 0; i < W * H; i += 1) if (lit[i] !== without[i]) [n, x, y] = [n + 1, x + (i % W) + 0.5, y + Math.floor(i / W) + 0.5];
  assert.ok(n >= 4, `the flash is seen (${n} cells)`);
  assert.ok(Math.hypot(x / n - spot.sx, y / n - spot.sy) < 4, `round ${(x / n).toFixed(1)}, ${(y / n).toFixed(1)}, the world at ${spot.sx.toFixed(1)}, ${spot.sy.toFixed(1)}`);
});

console.log(fails.length === 0 ? 'claims: all green' : `claims: ${fails.length} failed`);
process.exit(fails.length === 0 ? 0 : 1);
