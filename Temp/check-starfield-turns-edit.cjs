// TURNS T5, EDIT LIVE (TERRAIN's half: the globe's re-bake; OMEGA-STRUCTURE's TURNS-AND-CRASHES.md T5; coordinator-1211,
// 2026-12-12: "T5, the globe re-baking under a live edit"): dragging AXIS leans the world under his hand, dragging SPIN
// speeds it; half a second after he lets go its ice caps and wind belts move to suit. The climate and biome grids are made
// again 0.5 s after the last change, in the baker's own slices; RESET puts both back to the bit.
//   node Temp/check-starfield-turns-edit.cjs
// Its plants (each must turn it red): T5_PLANT=every (the re-bake on every change: no rest), stay (the climate made again
// but the tiles not baked again), fresh (RESET makes a new world instead of the one it was), belts (the weather keeps the
// turning it was first met with), rest (a view at rest keeps its set while AXIS moves).
const fs = require('node:fs');
const { inTime } = require('./speed.cjs');
const path = require('node:path');
const Module = require('node:module');
const assert = require('node:assert');
const ts = require(require.resolve('typescript', { paths: [process.cwd(), __dirname] }));

const LIB = path.join(__dirname, '..', 'app', 'lib');
const APP = path.join(LIB, 'backdrops', 'starfieldplus');
// (Or --plant=<name>: heavy-step carries no env var to the gaming PC, where T5_PLANT would run unplanted and pass.)
const PLANT = process.argv.find((a) => a.startsWith('--plant='))?.slice(8) || process.env.T5_PLANT || '';
const PLANTS = {
  every: ['terrain/globe.ts', 'export const RETURN_REST = 500;', 'export const RETURN_REST = 0;'],
  stay: ['terrain/globe.ts', '    wt.world = next;\n    bakeAgain(wt);', '    wt.world = next;'],
  fresh: ['terrain/globe.ts', 'const next = first.spin === spin && first.axis === axis ? first : { ...first, spin, axis };', 'const next = { ...first, spin, axis };'],
  rest: ['terrain/rest.ts', '  a === null || b === null ? (a === b ? 0 : Infinity) : Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) * r;', '  0;'],
  belts: ['climate.ts', '  if (c !== null && live !== undefined && (live.spin !== c.spin || live.axis !== c.axis)) {', '  if (c !== null && live !== undefined && false) {'],
};
const cache = new Map();
function load(file) {
  if (cache.has(file)) return cache.get(file).exports;
  let source = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  const plant = PLANTS[PLANT];
  if (plant !== undefined && path.resolve(file) === path.join(APP, plant[0])) {
    assert.ok(source.includes(plant[1]), `the plant ${PLANT} finds its place`);
    source = source.replace(plant[1], plant[2]);
  }
  const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true } }).outputText;
  const mod = { exports: {} };
  cache.set(file, mod);
  const near = Module.createRequire(file);
  const req = (spec) => {
    if (!spec.startsWith('.')) return near(spec);
    const base = path.resolve(path.dirname(file), spec);
    for (const f of [`${base}.ts`, `${base}.tsx`, path.join(base, 'index.ts'), base]) if (fs.existsSync(f) && fs.statSync(f).isFile()) return f.endsWith('.json') ? near(f) : load(f);
    throw new Error(`cannot resolve ${spec} from ${file}`);
  };
  new Function('module', 'exports', 'require', js)(mod, mod.exports, req);
  return mod.exports;
}
const of = (name) => load(path.join(APP, name));
const U = of('universe.ts');
const TU = of('turns.ts');
const CL = of('climate.ts');
const G = of('terrain/globe.ts');
const TI = of('terrain/tiles.ts');
const BI = of('terrain/biome.ts');
const E = load(path.join(LIB, 'backdrops', 'engine.ts'));
const themes = load(path.join(LIB, 'ui', 'themes.ts'));

let held = 0;
const failed = [];
const ok = (condition, message) => {
  if (condition) held += 1;
  else failed.push(message);
};
const lines = [];
// AIMED: every plant still finds its place, once, in today's source (a plant whose text was rewritten under it would test
// nothing, and only a planted run would say so).
for (const [name, [file, from]] of Object.entries(PLANTS)) {
  const found = fs.readFileSync(path.join(APP, file), 'utf8').replace(/\r\n/g, '\n').split(from).length - 1;
  ok(found === 1, `AIMED: the plant ${name} finds its place in ${file} once (found ${found})`);
}
const DEG = 180 / Math.PI;

const systems = U.makeUniverse();
const palette = {};
for (const [name, hex] of Object.entries(themes.DYES)) palette[name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)] = E.pixelFromHex(hex);
const FACE = { rx: 1, ry: 0, rz: 0, ux: 0, uy: 1, uz: 0, fx: 0, fy: 0, fz: 1 };
const SIZE = 96;
const R = 40;
const frameNow = new Float64Array(9);
const viewOf = (k, p, bakeMs) => {
  TU.planetFrame(frameNow, 0, systems, k, p, 100, 100, FACE, 0.08);
  return {
    cx: SIZE / 2, cy: SIZE / 2, r: R, away: Infinity, lx: -0.5, ly: -0.3, lz: -0.8, spin: 0, tilt: 0, frame: Array.from(frameNow),
    colour: palette['light-blue'], sun: palette.flavine, airHeight: 0, palette, clock: 100, manmade: false, weather: null, bakeMs,
  };
};
const FROZEN = new Set([BI.BIOME.ICE, BI.BIOME.SNOW, BI.BIOME.TUNDRA, BI.BIOME.SEA_ICE]);
const P = new Float64Array(3);
/** The ice line from the six root tiles as baked: the lowest 5-degree band (from the equator out) at least half frozen. */
function iceOf(wt) {
  const bands = new Float64Array(18);
  const frozen = new Float64Array(18);
  const all = [];
  for (const t of wt.roots) {
    for (let sj = 0; sj < TI.TILE; sj += 1) for (let si = 0; si < TI.TILE; si += 1) {
      TI.facePoint(t.face, t.a0 + (si / (TI.TILE - 1)) * t.side, t.b0 + (sj / (TI.TILE - 1)) * t.side, P);
      const l = Math.hypot(P[0], P[1], P[2]);
      const band = Math.min(17, Math.floor((Math.abs(Math.asin(P[1] / l)) * DEG) / 5));
      const b = t.biome[sj * TI.TILE + si];
      bands[band] += 1;
      if (FROZEN.has(b)) frozen[band] += 1;
      all.push(b);
    }
  }
  let line = 90;
  for (let n = 0; n < 18; n += 1) if (bands[n] > 0 && frozen[n] / bands[n] >= 0.5) {
    line = n * 5;
    break;
  }
  return { line, biomes: Uint8Array.from(all) };
}
let sliceNow = 0;
const stepTimes = [];
/** One frame: the world as the sky asks for it, then drawn. */
function frame(st, k, p, bakeMs = 1.5) {
  const w = G.terrainWorld(st, systems, k, p);
  // (The re-bake's own steps timed, each frame's share of them summed: the slice it takes, whatever else the machine does.)
  if (st.retune !== undefined && st.retune.timed !== true) {
    const steps = st.retune.steps;
    st.retune.steps = { next: () => {
      const t0 = performance.now();
      const r = steps.next();
      sliceNow += performance.now() - t0;
      stepTimes.push(performance.now() - t0);
      return r;
    } };
    st.retune.timed = true;
  }
  sliceNow = 0;
  const pixels = new Uint32Array(SIZE * SIZE);
  const from = performance.now();
  const stats = G.terrainDraw(st, w, pixels, SIZE, SIZE, viewOf(k, p, bakeMs));
  return { w, pixels, stats, ms: performance.now() - from, slice: sliceNow };
}
const settle = (st, k, p) => {
  for (let n = 0; n < 200; n += 1) {
    const f = frame(st, k, p, 1e9);
    if (f.stats.wanted === 0 && f.stats.baked === 0 && st.retune === undefined) return f;
  }
  return frame(st, k, p, 1e9);
};

// The world: the first temperate one with ice caps of its own and an axis well short of a far lean.
let pick = null;
const probe = Object.assign(G.makeTerrainState(), { riversOff: true });
let untouched = 0;
let met = 0;
for (let k = 0; k < systems.length && pick === null; k += 1) {
  for (let p = 0; p < (systems[k].planets?.length ?? 0); p += 1) {
    const w = G.terrainWorld(probe, systems, k, p);
    if (w === null) continue;
    met += 1;
    // Unedited, a world is never made again: the one it is asked for twice is the one made.
    if (G.terrainWorld(probe, systems, k, p) === w && probe.turning === undefined) untouched += 1;
    if (w.kind !== 'temperate' || Math.abs(w.axis) > 0.5) continue;
    const wt = TI.makeWorldTiles(w, false, true);
    const ice = iceOf(wt);
    if (ice.line >= 40 && ice.line <= 80) {
      pick = { k, p };
      break;
    }
  }
}
assert.ok(pick !== null, 'a temperate world with ice caps is found');
ok(untouched === met && met > 3, `unedited, every world met is the one made (${untouched} of ${met})`);
const { k, p } = pick;
const body = TU.turnBody(systems, k, p);
const was = { spin: body.spin, axis: body.axis };

// The state the sky keeps, with the rest measured on our own clock (milliseconds).
let clock = 0;
const st = Object.assign(G.makeTerrainState(), { riversOff: true, timeNow: () => clock });
const first = settle(st, k, p);
const wt = st.seen.get(first.w.key).tiles;
const before = iceOf(wt);

// 1. A set AXIS shows in the next picture.
const lean = 1.25;
TU.setTurning(systems, k, p, was.spin, lean);
clock += 16;
const next = frame(st, k, p);
let differ = 0;
let disc = 0;
for (let n = 0; n < SIZE * SIZE; n += 1) {
  if (first.pixels[n] !== 0 || next.pixels[n] !== 0) disc += 1;
  if (first.pixels[n] !== next.pixels[n]) differ += 1;
}
ok(differ > disc * 0.2, `a set AXIS shows in the next picture (${differ} of ${disc} cells changed)`);
ok(next.w === first.w, 'and the ground is the world it was until the edit rests');

// 2. A drag: a change every 100 ms for a second; nothing is made again while it goes on, nor in the 0.5 s after it.
let early = 0;
for (let n = 0; n < 60; n += 1) {
  if (n % 6 === 0 && n <= 60) TU.setTurning(systems, k, p, was.spin * (1 + n / 60), lean - 0.2 + (n / 60) * 0.2);
  clock += 16;
  const f = frame(st, k, p);
  if (st.retune !== undefined || f.w !== first.w) early += 1;
}
TU.setTurning(systems, k, p, was.spin * 2, lean);
const lastChange = clock;
let startedAt = null;
for (let n = 0; n < 60 && startedAt === null; n += 1) {
  clock += 16;
  frame(st, k, p);
  if (st.retune !== undefined || G.terrainWorld(st, systems, k, p) !== first.w) startedAt = clock - lastChange;
}
ok(early === 0, `no re-bake while the drag goes on (${early} of 60 frames re-baked)`);
ok(startedAt !== null && startedAt >= G.RETURN_REST && startedAt <= G.RETURN_REST + 50, `the climate is made again ${G.RETURN_REST} ms after the last change (it began at ${startedAt} ms)`);

// 3. In the baker's slices: the climate over several frames, each frame's share of it about a slice (1.5 ms).
let frames = 0;
let climateFrames = 0;
const slices = [];
while ((st.retune !== undefined || wt.stale.length > 0) && frames < 2000) {
  clock += 16;
  const f = frame(st, k, p);
  if (f.slice > 0) {
    slices.push(f.slice);
    climateFrames += 1;
  }
  frames += 1;
}
slices.sort((a, b) => a - b);
const stepCount = stepTimes.length;
const stepMid = [...stepTimes].sort((a, b) => a - b)[stepCount >> 1] ?? Infinity;
const sliceTop = slices[slices.length >> 1] ?? Infinity;
ok(stepCount >= 10 && frames >= 3, `the climate is made in small steps (${stepCount}, over ${climateFrames} frames; the tiles baked again over ${frames})`);
ok(inTime(stepMid < G.BAKE_MS / 2), `each step well inside the baker's slice: no heights measured again (middle step ${stepMid.toFixed(2)} ms, the slice ${G.BAKE_MS} ms)`);
const after = G.terrainWorld(st, systems, k, p);
const leaned = iceOf(st.seen.get(after.key).tiles);
ok(after !== first.w && after.axis === lean && after.spin === was.spin * 2, `then the ground is the world with its new turning (axis ${(after.axis * DEG).toFixed(1)} deg)`);
ok(Math.abs(leaned.line - before.line) >= 10, `the ice line's latitude differs after the rest (${before.line} deg, leaned ${(lean * DEG).toFixed(0)} deg: ${leaned.line} deg)`);

// 4. The weather's belts follow the edit (climate.ts), and come back with RESET.
const c = CL.conditionsOf(systems, k, p);
ok(c !== null && c.spin === was.spin * 2 && c.axis === lean, `the weather turns as edited (spin ${c?.spin.toFixed(3)}, axis ${c === null ? '-' : (c.axis * DEG).toFixed(1)} deg)`);

// 5. RESET: both back to the bit.
TU.resetTurning(systems, k);
for (let n = 0; n < 60; n += 1) {
  clock += 16;
  frame(st, k, p);
}
for (let n = 0; n < 2000 && (st.retune !== undefined || wt.stale.length > 0); n += 1) {
  clock += 16;
  frame(st, k, p);
}
const back = G.terrainWorld(st, systems, k, p);
const reset = iceOf(st.seen.get(back.key).tiles);
let same = before.biomes.length === reset.biomes.length;
for (let n = 0; same && n < before.biomes.length; n += 1) same = before.biomes[n] === reset.biomes[n];
ok(back === first.w, 'RESET puts the very world back (its kept climate, made once)');
ok(same && reset.line === before.line, `and every biome back to the bit (ice line ${reset.line} deg)`);
const c2 = CL.conditionsOf(systems, k, p);
ok(c2 !== null && c2.spin === was.spin && c2.axis === was.axis, 'and the weather turns as the universe made it');

// 6. A view at rest (rest.ts: its samples taken over a few frames while nothing moves): an AXIS set ends the rest, so the
// frame is drawn whole at its new lean, never a set taken at one lean and drawn at another; and the world's own turning
// does not (its axis stays put on the screen), so once still it rests again.
{
  const st2 = Object.assign(G.makeTerrainState(), { riversOff: true, timeNow: () => clock });
  const live = new Float64Array(9);
  let t = 200;
  const draw = () => {
    t += 0.016;
    TU.planetFrame(live, 0, systems, k, p, t, t, FACE, 0.08);
    G.terrainDraw(st2, G.terrainWorld(st2, systems, k, p), new Uint32Array(SIZE * SIZE), SIZE, SIZE, { ...viewOf(k, p, 1e9), clock: t, frame: live });
    return st2.rest?.still ?? -1;
  };
  let still = 0;
  for (let n = 0; n < 12; n += 1) still = draw();
  TU.setTurning(systems, k, p, was.spin, was.axis + 0.5);
  const moved = draw();
  let again = 0;
  for (let n = 0; n < 12; n += 1) again = draw();
  TU.resetTurning(systems, k);
  ok(still >= 3 && moved === 0, `at rest, an AXIS set ends the rest: that frame is drawn whole (still ${still} frames, then ${moved})`);
  ok(again >= 3, `and the world's own turning leaves it at rest (still ${again} frames after)`);
}

lines.push(`s${k}p${p}: ice line ${before.line} -> ${leaned.line} -> ${reset.line} deg; climate over ${climateFrames} frames (middle frame ${sliceTop.toFixed(2)} ms, ${stepCount} steps, middle step ${stepMid.toFixed(2)} ms), tiles over ${frames}`);
if (failed.length > 0) throw new assert.AssertionError({ message: `${failed.length} of ${held + failed.length} failed:\n${failed.join('\n')}\n${lines.join('\n')}` });
console.log(`check-starfield-turns-edit: ok (${held} held; ${lines.join('; ')})`);
