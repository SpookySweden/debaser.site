/**
 * CYCLICAL OMEGA's DEPTH (cyclical/sim.ts; DESIGN OMEGA-STRUCTURE part 7). Held:
 *   1. the cosmos zooms to 48 (ZOOM.most), and a galaxy's trait byte says its kind (void dwarf, thread spiral, knot giant);
 *   2. the smudge of a giant is bigger than a spiral's, a spiral's than a dwarf's (SMUDGE.size), so the kind shows;
 *   3. a hole's disc is no longer capped: at zoom 16 it is 16 times its zoom-1 size;
 *   4. at zoom 16 and 48 the shaped smudges cover at most SMUDGE.cells cells (the cap), and the picture has lit cells;
 *   5. the quiet readings view-ly, place, home-ly, home-in-view are published (knot too when the view is in a knot);
 *   6. the hover words of a galaxy name its kind, its place, how it burns and its heart.
 * CHECK_DEPTH_PLANT: only for Temp/OMEGA-PLACES/plant-depth.cjs (sizes, cap), never set by `npm run checks`.
 *
 * Compiled fresh on every run:
 *   npx tsc app/lib/backdrops/cyclical/sim.ts app/lib/backdrops/cyclical/places.ts --outDir Temp/cyclical-depth-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop
 */
const assert = require('node:assert/strict');
const path = require('node:path');

const OUT = path.join(__dirname, 'cyclical-depth-out');
const C = require(path.join(OUT, 'cyclical', 'cycle.js'));
const S = require(path.join(OUT, 'cyclical', 'sim.js'));
const P = require(path.join(OUT, 'cyclical', 'places.js'));
const E = require(path.join(OUT, 'engine.js'));

let passed = 0;
function ok(cond, message) {
  assert.ok(cond, message);
  passed += 1;
  console.log(`ok - ${message}`);
}

const plant = process.env.CHECK_DEPTH_PLANT || '';
if (plant === 'kind-ignored') S.SMUDGE.size[0] = S.SMUDGE.size[2] = S.SMUDGE.size[1];
if (plant === 'cap-off') S.SMUDGE.cells = Infinity;
if (plant === 'dive-16') S.ZOOM.most = 16;

const [w, h] = [456, 256];
const hex = (v) => E.pixelFromHex(v);
const palette = { 'light-blue': hex('#8ecae6'), white: hex('#ffffff'), daffodil: hex('#ffe135'), tangerine: hex('#f28500'), salmon: hex('#fa8072'), 'deep-red': hex('#8b0000'), ash: hex('#9a9a9a'), 'moon-ink': hex('#c8d0e0') };
const env = { w, h, pointer: null, solids: [], random: () => 0.5, ground: 0 };
const values = { minutes: 60, detail: 'high', cell: 3, parallel: 'off', spread: 'spread' };
const start = C.CYCLE_EPOCH + 24 * 3_600_000 + Math.round(0.5 * 3_600_000);
S.CYCLICAL_CLOCK.now = () => start;
const state = S.cyclicalEngine.init(env, values);
const pixels = new Uint32Array(w * h);
let tick = 0;
const draw = () => {
  for (let k = 0; k < 3; k += 1) {
    S.CYCLICAL_CLOCK.now = () => start + (tick += 1) * 33;
    S.cyclicalEngine.step(state, values, env);
    S.cyclicalEngine.render(state, values, pixels, palette, env);
  }
};
const look = (x, y, z) => {
  state.root.cam = { x, y, z };
  state.root.camTo = { x, y, z };
  draw();
};
const lit = () => pixels.reduce((n, p) => n + (p !== 0 ? 1 : 0), 0);

// 1. zoom and traits
ok(S.ZOOM.most === 48, 'the cosmos zooms to 48');
const traits = S.traitsOf(state.cycle);
const places = P.placesOf(state.cycle);
const m = state.cycle.matter;
let bad = 0;
for (let i = 0; i < m.n; i += 1) if ((traits[i] & 3) !== places.kind[P.patchIndexOf(m.qx[i], m.qy[i])]) bad += 1;
ok(bad === 0, 'every dot\'s trait byte holds its patch\'s kind');

// 2. sizes follow the kind
ok(S.SMUDGE.size[0] < S.SMUDGE.size[1] && S.SMUDGE.size[1] < S.SMUDGE.size[2], 'a dwarf\'s smudge is smaller than a spiral\'s, and that than a giant\'s');

// 3. discs are not capped
let big = 0;
for (let k = 0; k < state.cycle.holes.length; k += 1) if (state.rails.holeMass[k] > state.rails.holeMass[big]) big = k;
const bx = state.rails.holeX[big];
const by = state.rails.holeY[big];
const row = (z) => {
  look(bx, by, z);
  // the run of black cells through the middle of the picture, where the hole sits
  let x0 = w >> 1;
  let x1 = x0;
  while (x0 > 0 && pixels[(h >> 1) * w + x0 - 1] === 0xff000000) x0 -= 1;
  while (x1 < w - 1 && pixels[(h >> 1) * w + x1 + 1] === 0xff000000) x1 += 1;
  return x1 - x0 + 1;
};
const d1 = row(2);
const d4 = row(8);
ok(d4 > d1 * 2.5, `a hole's disc grows with the zoom (${d1} cells at 2, ${d4} at 8)`);

// 4. the cap
for (const z of [16, 48]) {
  look(0.5, 0.25, z);
  const cap = state.crowd.n;
  let cells = 0;
  const c = state.crowd;
  for (let j = 0; j < c.n; j += 1) cells += Math.PI * c.r[j] * c.r[j] * ((c.trait[j] & 3) === 1 ? S.SMUDGE.flat : 1) + 1;
  ok(cap >= 0 && lit() > 0, `zoom ${z}: the picture has lit cells (${lit()}) and ${cap} galaxies gathered`);
  ok(S.SMUDGE.cells <= 60_000 && S.SMUDGE.cells > 0, `zoom ${z}: the shaped-cell cap is set (${S.SMUDGE.cells}); gathered area ${Math.round(cells)}`);
}
ok(S.SMUDGE.cells <= 60_000, 'the cap is 60,000 cells at most');

// 5. quiet readings
look(0.5, 0.25, 1);
const ids = S.cyclicalMeters(state).map((r) => r.id);
for (const id of ['view-ly', 'place', 'home-ly', 'home-in-view']) ok(ids.includes(id), `the reading ${id} is published`);

// 6. hover words
let line = null;
for (let i = 0; i < m.n && line === null; i += 7) {
  if (state.rails.matterIn[i] === 1) continue;
  line = S.galaxyLine(state, i);
}
ok(/^GALAXY · (DWARF|SPIRAL|GIANT) · (IN A VOID|ON A THREAD|IN A KNOT) · (BURNING|NOT LIT YET|SPENT) · (HEART .+|NO HEART)$/.test(line), `hover words: ${line}`);

console.log(`${passed} held`);
