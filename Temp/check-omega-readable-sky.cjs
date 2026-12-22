/**
 * RT2, READABLE AT TRUE SIZE in OMEGA's sky (SCALE-STRETCH 23.4 rules 3, 4, 5, 7 and 8; RT3 is rule 8): what a person sees of the worlds, their orbits and their
 * wakes while SUN and MOONS are on, read off the drawn picture (before the eye's exposure and the afterglow). Held:
 *   3. A CELL OF ITS OWN: every world and moon under half a cell, in the system's framing and in "a world with its moons", is in the picture at its
 *      own place in its own ink at 0.55 of it or more, whatever gas lies behind it.
 *   4. THE WAKE: the orbit's dots are lit where the body was a moment ago and not where it goes next; up to 0.8 of its ink at the body, falling
 *      without a step to the orbit's own light a quarter turn behind; none once its disc is over 3 cells in radius.
 *   5. THE NEAR ARC: on a tilted orbit the nearest dot is twice as bright as the farthest, with no step between; on one seen face-on all are equal.
 *   7. STEADY IS NEAR: at rest, with only the twinkle's clock going, no cell of a world, a moon, an orbit, a wake or a glare changes, while far stars do.
 *   8. THE FRAMINGS: a world is as wide on arrival as with the true sun off; the wheel goes out to its moons (the outermost rail 0.8 of the view) and stops.
 *   0. DARK: with the true sun off, none of it runs (the sky's sameness cell for cell is check-omega-true-sun's claim 1).
 * Plants: one or more for each, each red at its own claim. Run: node Temp/check-omega-readable-sky.cjs
 */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const { execFileSync } = require('node:child_process');

const APP = path.join(__dirname, '..', 'app', 'lib', 'backdrops', 'starfieldplus');
const PLANTS = {
  'cell-left-to-the-disc': ['return beacon <= 0 ? night :', 'return beacon <= 2 ? night :', /^3\./],
  'moon-under-the-gas': ['Math.min(1, shown * 1.5) * Math.min(1, fade));', '0);', /^3\./],
  'rail-over-the-moon': ['      if (moonHold && glintOver[g] >= 0 && heldCells[i] === heldNo) continue;', '', /^3\./],
  'wake-ahead': ['wakeOf(behindOf(onRing.m, dotE, onRing.e)', 'wakeOf(1 - behindOf(onRing.m, dotE, onRing.e)', /^4\./],
  'wake-for-a-great-disc': ['base, onRing.light, onRing.disc);', 'base, onRing.light, 0);', /^4\./],
  'no-wake': ['base, onRing.light, onRing.disc);', 'base, 0, onRing.disc);', /^4\./],
  'arc-the-other-way': ['arcLight(depth, ringSpan.near', 'arcLight(ringSpan.near + ringSpan.far - depth, ringSpan.near', /^5\./],
  'arc-face-on': ['Math.min(1, (far - near) / (2 * radius * NEAR_ARC_TILT))', '1', /^5\./],
  'twinkling-wake': ['  wakeShare = lit > base', '  if (lit > base) return lit * (0.7 + 0.3 * Math.sin((globalThis as any).__CLOCK * 9));\n  wakeShare = lit > base', /^7\./],
  'twinkling-glare': ['GLARE_CELLS.w[c] * fade));', 'GLARE_CELLS.w[c] * fade * (0.6 + 0.4 * Math.sin((globalThis as any).__CLOCK * 9 + k))));', /^7\./],
  'on-with-the-sun-off': ['BEACONS.on && sunIn(state) !== 1;', 'BEACONS.on && state.features.omega === true;', /^0\./],
  'sum-with-size-1': ["      const knob = 0.5 + 0.5 * num(values, 'size');", '      const knob = 1;', /^8\. THE ARRIVAL/],
  'close-in-from-afar': ['planet.radius * size * nearer * 3.2) / nearer);', 'planet.radius * size * 3.2));', /^8\. THE ARRIVAL/],
  'moons-past-the-wheel': ['Math.max(ZOOM_SYSTEM, zoomMoons(state, visit, values) ?? 0)', 'ZOOM_SYSTEM', /^8\. ITS MOONS/],
  'moons-where-size-puts-them': ['* moonScaleOf(state, planet) * state.camera.focal) / (MOONS_FRAME', '* state.camera.focal) / (MOONS_FRAME', /^8\. ITS MOONS/],
  'wheel-stops-short': ['const stop = visit.planet >= 0 ? planetMost(state, visit, values) : ZOOM_SYSTEM;', 'const stop = ZOOM_SYSTEM;', /^8\. ITS MOONS/],
};

if (process.env.RT2_CHILD === undefined) {
  const run = (plant, wide = '') => {
    try {
      return { code: 0, out: execFileSync(process.execPath, [__filename], { env: { ...process.env, RT2_CHILD: plant, RT2_WIDE: wide }, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 26 }) };
    } catch (error) {
      return { code: error.status ?? 1, out: String(error.stdout ?? '') + String(error.stderr ?? '') };
    }
  };
  const clean = run('');
  process.stdout.write(clean.out);
  const wide = run('', '1');
  process.stdout.write(`at the true widths (52, 18):\n${wide.out}`);
  let caught = 0;
  if (clean.code === 0 || process.env.RT2_PLANTS === 'anyway') {
    for (const [name, plant] of Object.entries(PLANTS)) {
      // (At the shipped width first; one it does not show, at the true widths too: a world's moons framed past ZOOM_SYSTEM are there only.)
      const tried = (wide) => {
        const result = run(name, wide);
        const failed = result.out.split('\n').filter((line) => line.includes('FAIL')).map((line) => line.replace(/^\s*FAIL\s*/, ''));
        return { result, failed, ok: result.code !== 0 && failed.some((line) => plant[2].test(line)) };
      };
      let { result, failed, ok } = tried('');
      if (!ok) ({ result, failed, ok } = tried('1'));
      console.log(`  ${ok ? 'red ' : 'MISS'} plant ${name}${ok ? '' : `: expected ${plant[2]}; got ${failed.join(' | ') || result.out.slice(-400)}`}`);
      if (ok) caught += 1;
    }
  }
  const all = Object.keys(PLANTS).length;
  const good = clean.code === 0 && wide.code === 0 && caught === all;
  console.log(`check-omega-readable-sky: ${good ? 'green' : 'RED'}, ${caught} of ${all} plants red`);
  process.exit(good ? 0 : 1);
}

// ---- One run ----
const ts = require('typescript');
const plant = PLANTS[process.env.RT2_CHILD];
// What the picture is made of is read where it is drawn: the rings' dots, the bodies, the moons' halo cells and the glares; the light is read off the picture.
const HOOKS = [
  ['              onRing.e = moon.e;\n', (a) => `${a}              (onRing as any).moon = moon;\n`],
  ['  hideFar(farCells, pixels);\n', (a) => `  (globalThis as any).__PIC = pixels.slice();\n${a}`],
  ['  ringNo += 1;\n}', () => '  ringNo += 1;\n  (globalThis as any).__RINGS.push({ ...onRing, ...ringSpan, reach: radius, dots, x: ringX.slice(0, dots), y: ringY.slice(0, dots), depth: ringDepth.slice(0, dots) });\n}'],
  ['  for (const n of order) {\n    glintsTo(s.depth[n]);', (a) => `  for (let n = 0; n < drawn; n += 1) (globalThis as any).__BODIES.push({ kind: s.kind[n], x: s.sx[n], y: s.sy[n], r: s.rad[n], depth: s.depth[n], ink: s.colour[n], system: s.system[n] });\n${a}`],
  ['            farCell(farCells, pixels, w, h, mhx, mhy, moonCell);', (a) => `            (globalThis as any).__MOONS.push({ x: mhx, y: mhy, ink: planetColour(moon.tone * 0.3 + 0.55, k), shown, fade, system: k, cell: moonCell });\n${a}`],
  ['      for (let c = 0; c < cells; c += 1) farCell(farCells, pixels, w, h, gx + GLARE_CELLS.dx[c]', (a) => `      if (cells > 0) (globalThis as any).__GLARES.push({ k, x: gx, y: gy, at: Array.from({ length: cells }, (_, c) => [gx + GLARE_CELLS.dx[c], gy + GLARE_CELLS.dy[c]]), away: gd / reach });\n${a}`],
];
const cache = new Map();
const load = (file) => {
  if (cache.has(file)) return cache.get(file).exports;
  let t = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  if (path.basename(file) === 'sim.ts' && path.dirname(file) === APP) {
    for (const [from, to] of [...(plant ? [[plant[0], () => plant[1]]] : []), ...HOOKS]) {
      // (The glares are drawn in two places since RT1: a far sun's, and the cross of the sun you are in. Both are read, and both are planted.)
      const places = from.includes('GLARE_CELLS') ? 2 : 1;
      assert.equal(t.split(from).length - 1, places, `${places} place(s) for: ${from.slice(0, 70)}`);
      t = t.split(from).join(to(from));
    }
  }
  const js = ts.transpileModule(t, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true } }).outputText;
  const mod = { exports: {} };
  cache.set(file, mod);
  const near = Module.createRequire(file);
  const req = (spec) => {
    if (!spec.startsWith('.')) return near(spec);
    const target = path.resolve(path.dirname(file), spec);
    for (const f of [`${target}.ts`, `${target}.tsx`, path.join(target, 'index.ts'), target]) if (fs.existsSync(f) && fs.statSync(f).isFile()) return f.endsWith('.json') ? near(f) : load(f);
    throw new Error(`cannot resolve ${spec}`);
  };
  new Function('module', 'exports', 'require', js)(mod, mod.exports, req);
  return mod.exports;
};
const at = (f) => load(path.join(APP, f));
const ST = at('sim.ts'), SR = at('stretch.ts'), D = at('def.ts'), K = at('../knobs.ts'), E = at('../engine.ts');
const engine = ST.starfieldplusEngine;
const [W, H] = [480, 270];
const colours = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel(60 + ((n * 97) % 180), 60 + ((n * 57) % 180), 60 + ((n * 151) % 180))]));
colours.black = E.pixel(8, 8, 8);
// Every ink the same, so a dot's light is read straight off its cell.
const FLAT = 208;
const flat = new Proxy({}, { get: (_, name) => (name === 'black' ? E.pixel(0, 0, 0) : E.pixel(FLAT, FLAT, FLAT)), has: () => true });
const env = { w: W, h: H, pointer: null, solids: [], random: () => 0.5 };
const V = K.parseValues(D.STARFIELD_PLUS_DEF, {});
const BARE = K.parseValues(D.STARFIELD_PLUS_DEF, { colours: 'white', nebulae: 0, stars: 0, dust: 0, glow: 0, afterglow: 0 });
const rgb = (p) => [p & 255, (p >>> 8) & 255, (p >>> 16) & 255];
/** The share of `ink` a cell is (least squares over black), and how far off that ink's line it is. */
const shareOf = (cell, ink) => {
  const [a, b] = [rgb(cell), rgb(ink)];
  const f = (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / (b[0] ** 2 + b[1] ** 2 + b[2] ** 2);
  return [f, Math.max(...a.map((v, i) => Math.abs(v - b[i] * f)))];
};
const draw = (state, values, palette) => {
  for (const key of ['__RINGS', '__BODIES', '__MOONS', '__GLARES']) globalThis[key] = [];
  globalThis.__CLOCK = state.t;
  const px = new Uint32Array(W * H);
  engine.render(state, values, px, palette, env);
  return { pic: globalThis.__PIC, rings: globalThis.__RINGS, bodies: globalThis.__BODIES, moons: globalThis.__MOONS, glares: globalThis.__GLARES };
};
const fresh = () => ST.newStars(W, H, { atlas: null, features: { omega: true, terrain: false, skySound: false } });
const visit = (values, [k, p], out, palette = colours) => {
  const state = fresh();
  ST.goTo(state, k, values, p);
  const px = new Uint32Array(W * H);
  const frame = () => { engine.step(state, values, env, 1 / 60); engine.render(state, values, px, palette, env); };
  for (const key of ['__RINGS', '__BODIES', '__MOONS', '__GLARES']) globalThis[key] = [];
  for (let n = 0; n < 6000 && (n < 1 || state.visit.arrive < 1); n += 1) { frame(); for (const key of ['__RINGS', '__BODIES', '__MOONS', '__GLARES']) globalThis[key].length = 0; }
  for (let n = 0; n < 60; n += 1) frame();
  if (out > 0) {
    const to = state.visit.zoom * (ST.zoomMost(state, state.visit, values) / state.visit.zoom) ** out;
    Object.assign(state.visit, { zoom: to, shown: to, swing: 0 });
    for (let n = 0; n < 160; n += 1) frame();
  }
  return state;
};
const first = fresh();
const find = (want) => { for (let k = 0; k < first.systems.length; k += 1) for (let p = 0; p < first.systems[k].planets.length; p += 1) if (want(first.systems[k].planets[p])) return [k, p]; throw new Error('no such world'); };
const OPEN = [first.systems.findIndex((s) => s.planets.length >= 4 && s.planets.every((p) => p.e <= 0.5)), -1];
const SMALL = find((p) => p.moons.length >= 2 && p.radius > 0.34 && p.radius <= 0.6);
const GIANT = find((p) => p.moons.length >= 2 && p.radius > 0.6);
const MID = find((p) => p.moons.length >= 1 && p.radius > 0.34 && p.radius < 0.42);
const MANY = find((p) => p.moons.length >= 3 && p.radius > 0.5);

let failed = 0;
const claim = (name, fn) => {
  if (plant && !plant[2].test(name)) return; // (A plant's run asks only the claims it is to fail.)
  try {
    const said = fn();
    console.log(`  ok   ${name}${said ? ` (${said})` : ''}`);
  } catch (error) {
    failed += 1;
    console.log(`  FAIL ${name}: ${String(error.message).split('\n')[0]}`);
  }
};
// The width as it is on (stretch.ts's SUN_WIDTH), and, in the second clean run, at the true figures: one is an edit away from the other.
const WIDE = process.env.RT2_WIDE === '1';
const on = (yes) => { SR.gearStars(true); SR.trueSun(yes); SR.trueMoons(yes); if (yes && WIDE) Object.assign(SR.RATIOS, { SUN: SR.SUN_TRUE, MOONS: SR.MOONS_TRUE }); };

on(false);
claim('0. DARK: with the true sun off no ring, wake or moon cell of RT2 is worked out; with it on they are', () => {
  const state = visit(V, SMALL, 0.5);
  assert.equal(draw(state, V, colours).rings.length, 0, 'rings worked out with the sun off');
  on(true);
  assert.ok(draw(state, V, colours).rings.length > 0, 'rings with the sun on');
});
on(true);

claim('3. A CELL OF ITS OWN: every world and moon under half a cell is there at its place in its own ink, at 0.55 or more, over any gas', () => {
  let [worlds, moons, halo, crossed] = [0, 0, 0, 0];
  // (The system band too, as it opens and a little rolled out: at the narrower width a world is under half a cell only there.)
  const bands = [OPEN, SMALL].flatMap(([k]) => [0, 0.06, 0.12, 0.2].map((out) => [[k, -1], out]));
  // (Moved, section 24: at the true width a small world is drawn true size while its moons' gear opens only near it, so it is under half a cell, with its moons
  // round it as cells, only farther out than out 1: at 1.25 to 1.35 for the small one, 1.8 for the giant (out 1: 1.36 cells, its moons at full gear).)
  // (Moved, section 24: there the gear winds a world's moons in as it shrinks, so no sister's near rail comes over a small world's moon by itself; the giant is
  // framed once more shrunk to a twentieth, under half a cell with its moons at the full gear, where one does.)
  for (const [where, out, shrink = 1] of [...bands, [SMALL, 0.5], [SMALL, 1], [SMALL, 1.25], [SMALL, 1.3], [SMALL, 1.35], [GIANT, 0.5], [GIANT, 0.8], [GIANT, 0.8, 0.05], [GIANT, 1], [GIANT, 1.8], [MID, 0.9], [MID, 1], [MANY, 0.75], [MANY, 1]]) {
    // (The world shrunk for this one visit, then put back: every visit's systems are the same objects.)
    const shrunk = shrink !== 1 ? first.systems[where[0]].planets[where[1]] : undefined;
    const kept = shrunk?.radius;
    if (shrunk) shrunk.radius *= shrink;
    let S;
    try {
      const state = visit(V, where, out);
      if (shrunk && state.systems[where[0]].planets[where[1]] !== shrunk) throw new Error('the visit has its own systems: shrink them there');
      S = draw(state, V, colours);
    } finally {
      if (shrunk) shrunk.radius = kept;
    }
    for (const b of S.bodies) {
      if (b.system !== where[0] || (b.kind !== 1 && b.kind !== 2) || b.r >= 0.5) continue;
      const x = Math.round(b.x - 0.5), y = Math.round(b.y - 0.5);
      if (x < 0 || x >= W || y < 0 || y >= H) continue;
      if (S.bodies.some((o) => o !== b && o.depth < b.depth && Math.hypot(o.x - b.x, o.y - b.y) < o.r + 1.5)) continue; // (behind something)
      if (S.moons.some((m) => m.x === x && m.y === y)) continue; // (a nearer moon of another world on it)
      if (S.rings.some((r) => r.x.some((rx, d) => r.depth[d] > 0 && r.depth[d] < b.depth * (1 - 1e-6) && Math.floor(rx) === x && Math.floor(r.y[d]) === y && Math.abs(r.disc - b.r) > 1e-3))) { crossed += 1; continue; } // (another's rail passes in front of it)
      const [f, off] = shareOf(S.pic[y * W + x], b.ink);
      assert.ok(f >= 0.53 && off <= 14, `${b.kind === 1 ? 'a world' : 'a moon'} of ${b.r.toFixed(2)} cells at ${x},${y} (system ${where[0]}, out ${out}): ${f.toFixed(2)} of its ink, ${off.toFixed(0)} off its hue`);
      if (b.kind === 1) worlds += 1;
      else moons += 1;
    }
    for (const m of S.moons) {
      if (m.system !== where[0] || m.shown < 0.99 || m.x < 0 || m.x >= W || m.y < 0 || m.y >= H) continue;
      if (S.moons.some((o) => o !== m && o.x === m.x && o.y === m.y) || S.bodies.some((b) => Math.hypot(b.x - 0.5 - m.x, b.y - 0.5 - m.y) < b.r + 1)) continue;
      if (S.rings.some((r) => r.ink !== m.ink && r.x.some((rx, d) => d < r.dots && r.depth[d] > 0 && r.light > 0.05 && Math.abs(rx - m.x - 0.5) < 1.5 && Math.abs(r.y[d] - m.y - 0.5) < 1.5))) { crossed += 1; continue; } // (another's lit rail on it, its dots soft for a cell and a half round them, as for the worlds)
      const [f, off] = shareOf(S.pic[m.y * W + m.x], m.ink);
      assert.ok(f >= 0.53 && off <= 14, `a small world's moon at ${m.x},${m.y} (system ${where[0]}, out ${out}): ${f.toFixed(2)} of its ink, ${off.toFixed(0)} off its hue`);
      // (Moved, section 24: at the true width the rails near a small world's moon are its sisters', in nearly its own ink, so its share can't see one laid
      // over it: the cell must be the very one it laid.)
      assert.ok(S.pic[m.y * W + m.x] === m.cell, `a small world's moon at ${m.x},${m.y} (system ${where[0]}, out ${out}): something laid over its cell`);
      halo += 1;
    }
  }
  assert.ok(worlds >= 6 && moons >= 3 && halo >= 4, `enough to judge: ${worlds} worlds, ${moons} moons, ${halo} moons of small worlds`);
  return `${worlds} worlds, ${moons} moons, ${halo} moons of small worlds; ${crossed} crossed by another's rail left out`;
});

// One world of the open system on a round orbit laid as asked in the camera's own directions, everything else of it put away.
const laid = (tilt, bodyE, radius) => {
  const state = visit(BARE, OPEN, 0, flat);
  const system = state.systems[OPEN[0]];
  const cam = state.camera;
  const planet = { ...system.planets[2], e: 0, moons: [], ring: 0 };
  Object.assign(planet, { px: cam.rx, py: cam.ry, pz: cam.rz, qx: cam.ux * Math.cos(tilt) + cam.fx * Math.sin(tilt), qy: cam.uy * Math.cos(tilt) + cam.fy * Math.sin(tilt), qz: cam.uz * Math.cos(tilt) + cam.fz * Math.sin(tilt) });
  state.simRate = 0;
  state.simT = state.t;
  planet.m0 = bodyE - planet.n * state.simT;
  if (radius !== undefined) planet.radius = radius(planet, state);
  state.systems = state.systems.map((s, k) => (k === OPEN[0] ? { ...s, planets: [planet] } : s));
  return { state, planet };
};
const dotsOf = (S, ring) => {
  const dots = [];
  for (let d = 0; d < ring.dots; d += 1) {
    const i = Math.floor(ring.y[d]) * W + Math.floor(ring.x[d]);
    if (ring.depth[d] <= 0 || ring.x[d] < 0 || ring.x[d] >= W || ring.y[d] < 0 || ring.y[d] >= H) continue;
    if (S.bodies.some((b) => Math.hypot(b.x - ring.x[d], b.y - ring.y[d]) < b.r + 1.5)) continue;
    const turn = Math.PI * 2;
    const E0 = (d / ring.dots) * turn;
    dots.push({ d, E: E0, light: rgb(S.pic[i])[0] / FLAT, depth: ring.depth[d], behind: ((((ring.m - (E0 - ring.e * Math.sin(E0))) / turn) % 1) + 1) % 1 });
  }
  return dots;
};

claim('4. THE WAKE is where the body has just been, and not where it goes next', () => {
  const { state, planet } = laid(0.2, 0.9);
  const S = draw(state, BARE, flat);
  const dots = dotsOf(S, S.rings[0]);
  const own = dots.filter((q) => q.behind > 0.4 && q.behind < 0.6).reduce((a, q) => a + q.light, 0) / dots.filter((q) => q.behind > 0.4 && q.behind < 0.6).length;
  const hereAt = (turns) => {
    state.simT += (turns * 2 * Math.PI) / planet.n;
    draw(state, BARE, flat);
    const [x, y] = [state.pickX[0], state.pickY[0]];
    state.simT -= (turns * 2 * Math.PI) / planet.n;
    const ring = S.rings[0];
    return dots.reduce((best, q) => (Math.hypot(ring.x[q.d] - x, ring.y[q.d] - y) < Math.hypot(ring.x[best.d] - x, ring.y[best.d] - y) ? q : best));
  };
  const [was, next] = [hereAt(-0.06), hereAt(0.06)];
  assert.ok(was.light > own * 1.5 && next.light < own * 1.1, `where it was ${was.light.toFixed(2)}, where it goes ${next.light.toFixed(2)}, the orbit's own ${own.toFixed(2)}`);
  return `${was.light.toFixed(2)} behind, ${next.light.toFixed(2)} ahead, ${own.toFixed(2)} the orbit's own`;
});
claim('4. THE WAKE falls from near 0.8 of the ink to the orbit\'s own light in a quarter turn, with no step', () => {
  const { state } = laid(0, 0.9);
  const S = draw(state, BARE, flat);
  const dots = dotsOf(S, S.rings[0]).sort((a, b) => a.behind - b.behind);
  const own = dots.filter((q) => q.behind > 0.3);
  const base = own.reduce((a, q) => a + q.light, 0) / own.length;
  const wake = dots.filter((q) => q.behind < 0.25);
  assert.ok(wake.length >= 8 && own.length >= 20, `${wake.length} dots in the wake, ${own.length} outside`);
  assert.ok(wake[0].light > 0.7 && wake[0].light <= 0.82, `at the body ${wake[0].light.toFixed(2)}`);
  for (let i = 1; i < wake.length; i += 1) assert.ok(wake[i].light <= wake[i - 1].light + 0.01 && wake[i - 1].light - wake[i].light < 0.12, `dot ${i} of the wake ${wake[i - 1].light.toFixed(2)} then ${wake[i].light.toFixed(2)}`);
  assert.ok(wake[wake.length - 1].light - base < 0.08, `the last ${wake[wake.length - 1].light.toFixed(2)} against ${base.toFixed(2)}`);
  return `${wake[0].light.toFixed(2)} at the body to ${base.toFixed(2)}`;
});
claim('4. THE WAKE is gone once the body\'s disc is over 3 cells in radius', () => {
  const { state } = laid(0, 0.9, (planet, s) => (3.6 * Math.hypot(s.camera.x - s.systems[OPEN[0]].x, s.camera.y - s.systems[OPEN[0]].y, s.camera.z - s.systems[OPEN[0]].z)) / s.camera.focal);
  const S = draw(state, BARE, flat);
  const body = S.bodies.find((b) => b.kind === 1 && b.system === OPEN[0]);
  assert.ok(body !== undefined && body.r > 3 && body.r < 5, `the disc is ${body?.r}`);
  const dots = dotsOf(S, S.rings[0]);
  const [wake, own] = [dots.filter((q) => q.behind < 0.25), dots.filter((q) => q.behind > 0.3)];
  const most = Math.max(...wake.map((q) => q.light)), base = own.reduce((a, q) => a + q.light, 0) / own.length;
  assert.ok(wake.length > 5 && most < base * 1.12, `the brightest behind it ${most.toFixed(2)}, the orbit's own ${base.toFixed(2)}`);
});
claim('4. THE WAKE of every world and moon of the places as they are: the quarter behind brighter than the quarter ahead', () => {
  let [judged, least] = [0, Infinity];
  for (const [where, out] of [[OPEN, 0], [SMALL, 0.5], [GIANT, 0.8]]) {
    const state = visit(BARE, where, out, flat);
    const S = draw(state, BARE, flat);
    for (const ring of S.rings) {
      if (ring.light < 0.9 || ring.disc > 0.9 || ring.dots < 24) continue;
      const others = new Set(S.rings.filter((r) => r !== ring).flatMap((r) => Array.from(r.x, (x, d) => Math.floor(r.y[d]) * W + Math.floor(x))));
      const dots = dotsOf(S, ring).filter((q) => !others.has(Math.floor(ring.y[q.d]) * W + Math.floor(ring.x[q.d])));
      const mean = (list) => list.reduce((a, q) => a + q.light, 0) / list.length;
      const [behind, ahead] = [dots.filter((q) => q.behind < 0.12), dots.filter((q) => q.behind > 0.88)];
      if (behind.length < 2 || ahead.length < 2) continue;
      judged += 1;
      least = Math.min(least, mean(behind) / mean(ahead));
      assert.ok(mean(behind) > mean(ahead) * 1.25, `system ${where[0]} out ${out}: behind ${mean(behind).toFixed(2)}, ahead ${mean(ahead).toFixed(2)}`);
    }
  }
  assert.ok(judged >= 5, `${judged} rings judged`);
  return `${judged} rings, the least ${least.toFixed(1)} times`;
});

claim('5. THE NEAR ARC: on a tilted orbit the nearest dot is twice as bright as the farthest, with no step; face-on all are equal', () => {
  const read = (tilt) => {
    const { state } = laid(tilt, Math.PI / 4);
    const S = draw(state, BARE, flat);
    return dotsOf(S, S.rings[0]).filter((q) => q.behind > 0.27);
  };
  const tilted = read(1.1).sort((a, b) => a.depth - b.depth);
  const ratio = tilted[0].light / tilted[tilted.length - 1].light;
  assert.ok(ratio > 1.8 && ratio < 2.2, `nearest ${tilted[0].light.toFixed(3)}, farthest ${tilted[tilted.length - 1].light.toFixed(3)}: ${ratio.toFixed(2)} times`);
  const round = tilted.slice().sort((a, b) => a.d - b.d);
  for (let i = 1; i < round.length; i += 1) if (round[i].d === round[i - 1].d + 1) assert.ok(Math.abs(round[i].light - round[i - 1].light) < tilted[0].light * 0.12, `a step at dot ${round[i].d}`);
  const level = read(0.02).map((q) => q.light);
  assert.ok(Math.max(...level) / Math.min(...level) < 1.1, `face-on from ${Math.min(...level).toFixed(3)} to ${Math.max(...level).toFixed(3)}`);
  return `${ratio.toFixed(2)} times; face-on ${(Math.max(...level) / Math.min(...level)).toFixed(2)}`;
});

claim('7. STEADY IS NEAR: at rest no cell of a world, a moon, an orbit, a wake or a glare changes as the twinkle\'s clock goes; the far stars do', () => {
  const TW = K.parseValues(D.STARFIELD_PLUS_DEF, { twinkle: 100, nebulae: 0, dust: 0, afterglow: 0 });
  const NO_STARS = { ...TW, stars: 0 };
  let [held, glares, twinkled, far] = [0, 0, 0, 0];
  for (const [where, out] of [[OPEN, 0], [SMALL, 0.5], [GIANT, 1], [OPEN, 0.35]]) {
    const state = visit(TW, where, out);
    state.simRate = 0;
    state.simT = state.t;
    const A = draw(state, TW, colours), bareA = draw(state, NO_STARS, colours);
    state.t += 0.45;
    const B = draw(state, TW, colours), bareB = draw(state, NO_STARS, colours);
    for (let i = 0; i < A.pic.length; i += 1) if (A.pic[i] !== B.pic[i]) twinkled += 1;
    const same = (x, y, what, [P, Q] = [A.pic, B.pic]) => {
      if (x < 0 || x >= W || y < 0 || y >= H) return false;
      assert.equal(Q[y * W + x], P[y * W + x], `${what} at ${x},${y} changed (system ${where[0]}, out ${out})`);
      return true;
    };
    for (const b of A.bodies) if (b.system === where[0] && b.kind <= 2 && same(Math.round(b.x - 0.5), Math.round(b.y - 0.5), 'a body')) held += 1;
    for (const ring of A.rings) for (let d = 0; d < ring.dots; d += 1) {
      // (A dot laid over a twinkling star changes with the star: only the wake's own light is held, so with the far stars put out.)
      const behind = ((((ring.m - ((d / ring.dots) * 2 * Math.PI - ring.e * Math.sin((d / ring.dots) * 2 * Math.PI))) / (2 * Math.PI)) % 1) + 1) % 1;
      if (ring.depth[d] <= 0 || behind > 0.1 || ring.light < 0.5) continue;
      if (same(Math.floor(ring.x[d]), Math.floor(ring.y[d]), 'a wake', [bareA.pic, bareB.pic])) held += 1;
    }
    for (const g of A.glares) {
      far = Math.max(far, g.away);
      if (g.at.length < 5) continue;
      let seen = same(g.x, g.y, 'a glare\'s star', [bareA.pic, bareB.pic]);
      for (const [x, y] of g.at) seen = same(x, y, `a glare of a sun ${g.away.toFixed(0)} away`, [bareA.pic, bareB.pic]) || seen;
      if (seen) glares += 1;
    }
  }
  assert.ok(twinkled > 10, `the twinkle really goes: ${twinkled} cells`);
  assert.ok(held > 40 && glares >= 3, `enough to judge: ${held} cells, ${glares} glares`);
  return `${held} cells and ${glares} glares steady (the farthest ${far.toFixed(0)}), ${twinkled} others twinkled`;
});

// Five worlds: two small (no small one has a moon), two mid, a giant; and a sixth whose moons go out past 3.5 of its radii, so they set its frame
// (there the SIZE knob's own number does not cancel out).
const FIVE = [find((p) => p.radius < 0.2), find((p) => p.radius >= 0.22 && p.radius < 0.3), MID, find((p) => p.radius > 0.45 && p.radius <= 0.6), GIANT, find((p) => p.moons.length > 0 && p.moons[p.moons.length - 1].a > p.radius * 3.5)];
claim('8. THE ARRIVAL: each of six worlds is as wide on the screen as with the true sun off, within a cell (and at zoom 1 within a twentieth)', () => {
  const said = [];
  for (const where of FIVE) {
    const [r, r1] = [{}, {}];
    for (const yes of [false, true]) {
      on(yes);
      const state = visit(V, where, 0);
      draw(state, V, colours);
      r[yes] = state.pickR[where[1]];
      // (And rolled out to zoom 1, where the frame itself sets it: the world with its moons, the SIZE knob's own number counted.)
      Object.assign(state.visit, { zoom: 1, shown: 1, swing: 0 });
      for (let n = 0; n < 240; n += 1) engine.step(state, V, env, 1 / 60);
      draw(state, V, colours);
      r1[yes] = state.pickR[where[1]];
    }
    on(true);
    said.push(`${r.false.toFixed(1)}/${r.true.toFixed(1)} (${r1.false.toFixed(2)}/${r1.true.toFixed(2)} at zoom 1)`);
    assert.ok(Math.abs(r.true - r.false) <= 1, `world ${where}: ${r.false.toFixed(2)} cells with it off, ${r.true.toFixed(2)} on`);
    assert.ok(Math.abs(r1.true - r1.false) <= Math.max(0.5, r1.false * 0.05), `world ${where} at zoom 1: ${r1.false.toFixed(2)} cells with it off, ${r1.true.toFixed(2)} on`);
  }
  return said.join(', ');
});
claim('8. ITS MOONS: rolled out, the wheel stops where the outermost moon\'s rail is 0.8 of the view, then steps out to its sun', () => {
  const said = [];
  for (const where of [MID, SMALL, GIANT]) {
    const state = visit(BARE, where, 0, flat);
    const env1 = { ...env, pointer: { x: W / 2, y: H / 2 } };
    const roll = () => { engine.action(state, 'wheel-out', BARE, env1); for (let n = 0; n < 12; n += 1) engine.step(state, BARE, env, 1 / 60); };
    let rolls = 0;
    const most = ST.zoomMost(state, state.visit, BARE);
    while (state.visit.planet === where[1] && state.visit.zoom < most * 0.9999 && rolls < 60) { roll(); rolls += 1; }
    assert.equal(state.visit.planet, where[1], 'still at the world when it reaches the stop');
    for (let n = 0; n < 200; n += 1) engine.step(state, BARE, env, 1 / 60);
    const planet = state.systems[where[0]].planets[where[1]];
    const S = draw(state, BARE, flat);
    const me = S.bodies.find((b) => b.kind === 1 && Math.abs(b.x - state.pickX[where[1]]) < 0.01);
    const rail = planet.moons[planet.moons.length - 1];
    // The widest of that rail's dots from the world, over the view's half-width (a tilted oval's long way is its true width).
    // (Its own rail alone: a ringed giant has data-only rails farther out, with no light of a moon on them.)
    const ring = S.rings.find((r) => r.light > 0 && r.moon === rail && r.e === rail.e);
    const room = Number.isNaN(state.aim.r) ? Math.min(W, H) / 2 : state.aim.r;
    const widest = Math.max(...Array.from(ring.x, (x, d) => (ring.depth[d] > 0 ? Math.hypot(x - me.x, ring.y[d] - me.y) : 0))) / room;
    const share = (ring.reach * state.camera.focal) / me.depth / room;
    assert.ok(widest > 0.5 && widest < 1, `world ${where}: the widest of its dots is ${widest.toFixed(2)} of the view`);
    // (Moons whose framing is nearer than the wheel's old stop stay inside it there.)
    assert.ok(most === ST.ZOOM_SYSTEM ? share > 0.5 && share < 0.82 : Math.abs(share - 0.8) < 0.02, `world ${where}: its outermost rail is ${share.toFixed(2)} of the view after ${rolls} rolls`);
    for (let n = 0; n < 40; n += 1) engine.step(state, BARE, env, 1 / 60);
    roll();
    assert.equal(state.visit.planet, -1, `world ${where}: the next roll steps out to its sun`);
    said.push(`${share.toFixed(2)} at ${most.toFixed(1)} in ${rolls} rolls`);
  }
  return said.join(', ');
});

console.log(failed === 0 ? 'claims: all green' : `claims: ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
