/**
 * MAP INTUITIVE N2, CLICK A GALAXY TO GO TO IT (Luke, 2026-12-12: "Build all five"; idea 2 as described; I:\DEBASER\sessions\
 * thinkers\OMEGA-STRUCTURE\MAP-INTUITIVE.md N2; `app/lib/backdrops/cyclical/click-go.ts`), on the engine the page runs
 * (`omegaEngine`), with POINTER set to BLACK HOLE (a press that acts leaves a hole to count):
 *   1. pointing at a galaxy puts a dotted bracket round it, centred on it, as big as its drawn size; pointing at nothing, none;
 *   2. a quick click (100 ms, still) glides the map until that galaxy is in the middle, at least GO.zoom close: no hole dropped;
 *   3. a second click on it goes in to that galaxy;
 *   4. a press held half a second drops the hole as before, and the map does not glide;
 *   5. a roll where the click was goes in to the clicked galaxy (it has glided from under the pointer);
 *   6. a roll out while it glides takes over: the glide stops;
 *   7. pointing inside a galaxy's drawn oval, well off its dot, means that galaxy.
 * Plants (--plants), on the compiled click-go.js, sim.js and map-marks.js: each must fail.
 *
 * Compiled fresh on every run:
 *   npx tsc app/lib/backdrops/cyclical/dive.ts app/lib/backdrops/cyclical/def.ts app/lib/backdrops/starfieldplus/def.ts app/lib/backdrops/knobs.ts app/lib/backdrops/engine.ts --outDir Temp/cyclical-go-out --rootDir app/lib --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --strict
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const BUILT = path.join(__dirname, 'cyclical-go-out');
// [file, from, to]
const PLANTS = {
  // A press on a galaxy acts at once (drops its hole) as before N2.
  'press-acts-at-once': ['sim.js', '(0, click_go_1.goPress)(root, real, x, y, dot);\n        return;', '(0, click_go_1.goPress)(root, real, x, y, dot);'],
  // A click does not glide.
  'no-glide': ['click-go.js', 'go.gliding = true;', 'go.gliding = false;'],
  // A hold is taken for a click.
  'hold-is-click': ['click-go.js', 'quick: 250,', 'quick: 1e9,'],
  // A second click glides again instead of going in.
  'second-click-glides': ['click-go.js', 'if (p.dot === go.to) {', 'if (p.dot === -2) {'],
  // A roll does not take over from the glide.
  'roll-keeps-glide': ['sim.js', '(0, click_go_1.stopGo)(root);', ''],
  // No bracket on the galaxy pointed at.
  'no-bracket': ['map-marks.js', 'if (i < 0 && p !== null && !p.down)', 'if (i < 0 && p === undefined)'],
  // Pointing means only a galaxy whose dot is within a couple of cells (not its drawn size).
  'pick-by-dot': ['sim.js', 'const named = hoverDot(state, x, y, env);', 'const named = dotUnder(state, x, y, env, click_go_1.GO.still);'],
};
if (process.argv.includes('--plants')) {
  let bad = 0;
  for (const [name, [file, from, to]] of Object.entries(PLANTS)) {
    const dir = path.join(__dirname, `cyclical-go-plant-${name}`);
    fs.rmSync(dir, { recursive: true, force: true });
    fs.cpSync(BUILT, dir, { recursive: true });
    const at = path.join(dir, 'backdrops/cyclical', file);
    const code = fs.readFileSync(at, 'utf8').replace(/\r\n/g, '\n');
    if (!code.includes(from)) {
      console.log(`NO PLANT TEXT: ${name}`);
      bad += 1;
      continue;
    }
    fs.writeFileSync(at, code.replace(from, to));
    const run = spawnSync(process.execPath, [__filename], { env: { ...process.env, MAP_GO_OUT: dir }, encoding: 'utf8' });
    fs.rmSync(dir, { recursive: true, force: true });
    const caught = run.status !== 0 && /AssertionError/.test(run.stderr);
    console.log(`${caught ? 'caught' : 'MISSED'}: ${name}${caught ? ` (${(run.stderr.match(/AssertionError[^\n]*/) || [''])[0].slice(0, 200)})` : ''}`);
    if (!caught) bad += 1;
  }
  process.exit(bad === 0 ? 0 : 1);
}

const OUT = path.join(process.env.MAP_GO_OUT || BUILT, 'backdrops');
const O = require(path.join(OUT, 'cyclical/dive.js'));
const S = require(path.join(OUT, 'cyclical/sim.js'));
// GL6b (2026-12-18): the spread (galaxies drawn up to 3x further apart, minute 4:48 to POINT B) is check-cyclical-spread's; this check's
// zoom, aim and picture claims are at today's distances, so the spread is off here.
require(path.join(OUT, 'cyclical/cosmology.js')).SPREAD.on = false;
const C = require(path.join(OUT, 'cyclical/cycle.js'));
const MM = require(path.join(OUT, 'cyclical/map-marks.js'));
const GO = require(path.join(OUT, 'cyclical/click-go.js'));
const OA = require(path.join(OUT, 'cyclical/omega-atlas.js'));
const { CYCLICAL_DEF } = require(path.join(OUT, 'cyclical/def.js'));
const K = require(path.join(OUT, 'knobs.js'));
const E = require(path.join(OUT, 'engine.js'));
require(path.join(OUT, 'starfieldplus/grand.js')).CARE.on = false;
require(path.join(OUT, 'cyclical/structure.js')).HOME_ISLANDS.on = false;

let passed = 0;
const ok = (condition, message) => {
  if (process.env.MAP_SAY) console.log(message);
  assert.ok(condition, message);
  passed += 1;
};
OA.OMEGA_VISITS.of = () => ({ load: (done) => done([]), save: () => {} });

const palette = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel((n * 97 + 20) % 256, (n * 57 + 140) % 256, (n * 151 + 60) % 256)]));
const engine = O.omegaEngine;
S.AUTO.on = false;
const LENGTH = 60 * 60_000;
let T = C.CYCLE_EPOCH + 24 * LENGTH + Math.round(0.3 * LENGTH);
S.CYCLICAL_CLOCK.now = () => T;
const values = K.parseValues(CYCLICAL_DEF, { twinkle: 0, crowd: 0, pointer: 'hole' });
const w = 228;
const h = 128;
const env = { w, h, pointer: null, solids: [], random: Math.random, ground: 0 };
const px = new Uint32Array(w * h);
const AT = { x: Math.round(w * 0.3), y: Math.round(h * 0.35) };
const Z = 6;

/** A fresh map, galaxy `i` drawn at AT at zoom Z, settled. */
function fresh(i) {
  const state = engine.init(env, values);
  env.pointer = null;
  engine.step(state, values, env);
  const cosmos = state.cosmos;
  const cam = S.camForDot(cosmos, i, Z, AT.x, AT.y, env);
  for (let n = 0; n < 4; n += 1) {
    cosmos.root.cam = { ...cam };
    cosmos.root.camTo = { ...cam };
    cosmos.root.aim = null;
    engine.step(state, values, env);
  }
  cosmos.root.cam = { ...cam };
  cosmos.root.camTo = { ...cam };
  return state;
}
/** `n` steps of the page (a 60th of a second each), the pointer at `p` (null: off the screen). */
function run(state, n, p) {
  for (let k = 0; k < n; k += 1) {
    env.pointer = p;
    engine.step(state, values, env);
    T += 1000 / 60;
  }
}
/** A press at (x, y) held `ms`, then let go there. */
function click(state, x, y, ms) {
  env.pointer = { x, y, down: true };
  engine.press(state, x, y, values, env, false);
  run(state, Math.max(1, Math.round(ms / (1000 / 60))), { x, y, down: true });
  run(state, 2, { x, y, down: false });
}
const off = (state, i) => {
  const p = S.dotAt(state.cosmos, i, env);
  return Math.hypot(p.x - w / 2, p.y - h / 2);
};

// The galaxy: the first one that, drawn at AT, is the one pointing at AT means.
let I = -1;
{
  const probe = engine.init(env, values);
  engine.step(probe, values, env);
  for (let i = 0; i < probe.cosmos.cycle.matter.n && I < 0; i += 1) {
    if (probe.cosmos.rails.matterIn[i] === 1) continue;
    const cam = S.camForDot(probe.cosmos, i, Z, AT.x, AT.y, env);
    probe.cosmos.root.cam = { ...cam };
    probe.cosmos.root.camTo = { ...cam };
    if (S.goDotAt(probe.cosmos, AT.x, AT.y, env) === i) I = i;
  }
}
ok(I >= 0, `a galaxy to click (${I})`);

// 1. The bracket.
{
  const state = fresh(I);
  const cosmos = state.cosmos;
  const ground = cosmos.ground === 0 ? E.pixel(0, 0, 0) : cosmos.ground;
  const ink = E.mix(ground, E.dye(palette, 'moon-ink'), MM.MARK_INK.bracket);
  const cells = () => {
    const out = [];
    for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) if (px[y * w + x] === ink) out.push([x, y]);
    return out;
  };
  env.pointer = { x: AT.x, y: AT.y, down: false };
  engine.render(state, values, px, palette, env);
  const on = cells();
  const at = S.dotAt(cosmos, I, env);
  const xs = on.map((c) => c[0]);
  const ys = on.map((c) => c[1]);
  const mid = { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2 };
  const half = (Math.max(...xs) - Math.min(...xs)) / 2;
  // (Its drawn size, or twice its shortest arm for a small one: each side's middle open.)
  const r = Math.max(Math.round(MM.ringRadius(cosmos, I, MM.BRACKET.gap)), 2 * MM.BRACKET.least);
  ok(on.length >= 12 && Math.hypot(mid.x - at.x, mid.y - at.y) <= 1.5 && Math.abs(half - r) <= 1, `pointing at it: a bracket of ${on.length} dots, centred ${Math.hypot(mid.x - at.x, mid.y - at.y).toFixed(2)} cells from it, half-side ${half} (its drawn size ${r})`);
  // A cell no galaxy is meant at.
  let empty = null;
  for (let y = 4; y < h - 4 && empty === null; y += 3) for (let x = 4; x < w - 4 && empty === null; x += 3) if (S.goDotAt(cosmos, x, y, env) < 0) empty = { x, y, down: false };
  env.pointer = empty;
  engine.render(state, values, px, palette, env);
  ok(empty !== null && cells().length === 0, `pointing at nothing (${empty?.x}, ${empty?.y}): no bracket (${cells().length} dots)`);
}

// 2 and 3. A quick click glides to it; a second goes in.
{
  const state = fresh(I);
  const before = off(state, I);
  click(state, AT.x, AT.y, 100);
  run(state, 150, { x: AT.x, y: AT.y, down: false });
  const z = state.cosmos.root.cam.z;
  ok(state.cosmos.root.pokes.length === 0 && off(state, I) <= 1 && z >= GO.GO.zoom * 0.99, `a quick click: it glides to the middle (${before.toFixed(1)} cells off, now ${off(state, I).toFixed(2)}), zoom ${z.toFixed(1)} (at least ${GO.GO.zoom}), no hole dropped (${state.cosmos.root.pokes.length})`);
  const mid = S.dotAt(state.cosmos, I, env);
  click(state, Math.round(mid.x), Math.round(mid.y), 100);
  for (let k = 0; k < 900 && state.rung === 'cosmos'; k += 1) run(state, 1, null);
  ok(state.rung !== 'cosmos' && state.dot === I, `a second click goes in to it (rung ${state.rung}, galaxy ${state.dot})`);
}

// 4. A hold drops the hole, and the map stays.
{
  const state = fresh(I);
  click(state, AT.x, AT.y, 500);
  run(state, 60, { x: AT.x, y: AT.y, down: false });
  const at = S.dotAt(state.cosmos, I, env);
  ok(state.cosmos.root.pokes.length === 1 && Math.hypot(at.x - AT.x, at.y - AT.y) <= 2, `a held press drops the hole (${state.cosmos.root.pokes.length}) and the map stays (${Math.hypot(at.x - AT.x, at.y - AT.y).toFixed(2)} cells moved)`);
}

// 5. A roll where the click was goes in.
{
  const state = fresh(I);
  click(state, AT.x, AT.y, 100);
  run(state, 20, { x: AT.x, y: AT.y, down: false });
  env.pointer = { x: AT.x, y: AT.y, down: false };
  engine.action(state, 'wheel-in', values, env);
  for (let k = 0; k < 900 && state.rung === 'cosmos'; k += 1) run(state, 1, { x: AT.x, y: AT.y, down: false });
  ok(state.rung !== 'cosmos' && state.dot === I, `a roll where the click was goes in to it (rung ${state.rung}, galaxy ${state.dot})`);
}

// 6. A roll out takes over.
{
  const state = fresh(I);
  click(state, AT.x, AT.y, 100);
  run(state, 4, { x: w / 2, y: h / 2, down: false });
  env.pointer = { x: w / 2, y: h / 2, down: false };
  engine.action(state, 'wheel-out', values, env);
  ok(GO.goingTo(state.cosmos.root) === -1, `a roll out stops the glide (going to ${GO.goingTo(state.cosmos.root)})`);
}

// 7. Its drawn size: pointing well inside its oval, off its dot.
// (On a side of it where no other galaxy is drawn nearer the pointer, as that one is meant then: the first galaxy from `I` on that has such a side.
// In the threads of the map that gathers gently they stand closer, and to the right of `I` there is one.)
{
  const state = fresh(I);
  const cosmos = state.cosmos;
  const z = 30;
  const { n } = cosmos.cycle.matter;
  let [mine, dx, half, side, tried] = [-1, 0, 0, undefined, 0];
  for (let i = I; i < n && side === undefined && tried < 60; i += 1) {
    if (cosmos.rails.matterIn[i] === 1) continue;
    tried += 1;
    const cam = S.camForDot(cosmos, i, z, w / 2, h / 2, env);
    cosmos.root.cam = { ...cam };
    cosmos.root.camTo = { ...cam };
    mine = i;
    half = S.webOvalOf(cosmos, i, S.dotZoom(cosmos, i)).half;
    const at = S.dotAt(cosmos, i, env);
    dx = Math.max(GO.GO.still + 1.5, half * 0.6);
    if (!(dx < half)) continue;
    const near = [];
    for (let d = 0; d < n; d += 1) if (d !== i && cosmos.rails.matterIn[d] !== 1) { const p = S.dotAt(cosmos, d, env); if (Math.hypot(p.x - at.x, p.y - at.y) < 3 * dx + 8) near.push(p); }
    side = Array.from({ length: 16 }, (_, k) => ({ x: at.x + Math.cos((k * Math.PI) / 8) * dx, y: at.y + Math.sin((k * Math.PI) / 8) * dx })).find((c) => near.every((p) => Math.hypot(p.x - c.x, p.y - c.y) > dx + 1));
  }
  ok(side !== undefined, `a galaxy with a side to itself (${tried} looked at)`);
  const picked = S.goDotAt(cosmos, side.x, side.y, env);
  ok(dx < half && picked === mine, `pointing ${dx.toFixed(1)} cells off its dot, inside its oval (half ${half.toFixed(1)}), means it (${mine}: ${picked})`);
}

console.log(`MAP GO: ${passed} claims held`);
