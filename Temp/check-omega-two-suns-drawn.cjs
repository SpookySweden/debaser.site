// check-omega-two-suns-drawn (SCALE STRETCH V2, TWO SUNS IN ONE SKY wired, 2026-12-18): a dealt galaxy's pairs and triples
// (`cyclical/variety.ts` companions) are drawn by starfieldplus/sim.ts in OMEGA (`cyclical/two-suns.ts` the numbers):
//   1. DISC: a system visited with a companion shows a second sun: cells changed off every planet, gathered more than 3 cells
//      from the first sun.
//   2. LIGHT: a world near the companion is lit by it too: at least one planet has 3 or more cells brighter.
//   3. FAR: seen far off, a pair is two cells: most far suns (half or more of those with a changed cell near) get a changed
//      cell 1 to 4 cells off their own, and none is changed on its own cell.
//   4. ONE SUN: a system whose companions are none (`[]`) is drawn exactly as before, cell for cell.
//   5. STARFIELDPLUS: with OMEGA off a companion changes nothing, cell for cell (the frozen sky never reads them).
//   6. The same picture twice is the same (so the comparisons above are fair).
// Plants (`--plant <name>`, each must fail a claim): disc (the companion's disc not drawn: 1), light (the second light not
// handed to the drawers: 2), far (the far pair's cell not drawn: 3), gate (the companions read with OMEGA off: 5).
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const REPO = process.cwd();
const PLANT = process.argv.includes('--plant') ? process.argv[process.argv.indexOf('--plant') + 1] : '';
let lib = path.join(REPO, 'app', 'lib');
if (PLANT) {
  const copy = path.join(REPO, 'Temp', 'two-suns-plant-src');
  fs.rmSync(copy, { recursive: true, force: true });
  fs.cpSync(path.join(REPO, 'app', 'lib'), path.join(copy, 'lib'), { recursive: true });
  const f = path.join(copy, 'lib', 'backdrops', 'starfieldplus', 'sim.ts');
  let t = fs.readFileSync(f, 'utf8');
  const swap = (a, b) => { if (t.split(a).length !== 2) throw new Error('plant anchor: ' + a); t = t.replace(a, () => b); };
  if (PLANT === 'disc') swap('      for (let c = 0; c < pair.length && drawn < MOST_DRAWN; c += 1) {', '      for (let c = 0; c < 0 && drawn < MOST_DRAWN; c += 1) {');
  else if (PLANT === 'light') swap('s.cap[n], frame, twoAt(n));', 's.cap[n], frame, undefined);'), swap('s.colour[n], s.night[n], twoAt(n));', 's.colour[n], s.night[n], undefined);');
  else if (PLANT === 'far') swap('            farCell(farCells, pixels, w, h, cx + dx, cy + dy,', '            if (false) farCell(farCells, pixels, w, h, cx + dx, cy + dy,');
  else if (PLANT === 'gate') swap('const pair = state.features.omega && how !== DWARF ? companionsOf(system) : null;', 'const pair = how !== DWARF ? companionsOf(system) : null;');
  else throw new Error('no plant ' + PLANT);
  fs.writeFileSync(f, t);
  lib = path.join(copy, 'lib');
}
const OUT_DIR = path.join(REPO, 'Temp', PLANT ? 'two-suns-plant-out' : 'two-suns-drawn-out');
fs.rmSync(OUT_DIR, { recursive: true, force: true });
execFileSync(process.execPath, [require.resolve('typescript/bin/tsc'),
  ...['starfieldplus/sim.ts', 'starfieldplus/def.ts', 'knobs.ts', 'engine.ts'].map((f) => path.join(lib, 'backdrops', f)),
  '--outDir', OUT_DIR, '--rootDir', lib, '--module', 'commonjs', '--target', 'es2020', '--moduleResolution', 'node', '--skipLibCheck', '--esModuleInterop', '--strict', '--jsx', 'react-jsx'], { stdio: 'inherit' });
const at = (f) => require(path.join(OUT_DIR, 'backdrops', f));
const ST = at('starfieldplus/sim.js');
const D = at('starfieldplus/def.js');
const K = at('knobs.js');
const E = at('engine.js');

const [W, H] = [640, 360];
const V = K.parseValues(D.STARFIELD_PLUS_DEF, {});
const palette = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel(60 + ((n * 97) % 180), 60 + ((n * 57) % 180), 60 + ((n * 151) % 180))]));
const env = { w: W, h: H, pointer: null, solids: [], random: () => 0.5 };
const engine = ST.starfieldplusEngine;
const fails = [];
const ok = (yes, what) => {
  if (!yes) fails.push(what);
  console.log(`  ${yes ? 'ok  ' : 'FAIL'} ${what}`);
};
const light = (p) => (p & 255) + ((p >>> 8) & 255) + ((p >>> 16) & 255);

const base = ST.newStars(W, H, { atlas: null }).systems;
let k = 0;
while (k < base.length && base[k].planets.length < 3) k += 1;
// A companion: a smaller, cooler sun fixed on a flat rail (n 0), at six tenths of the system's last world's way out.
const companionOf = (sys) => {
  const last = sys.planets[sys.planets.length - 1];
  const a = last ? last.a * 0.6 : sys.radius * 6 + 2;
  const plane = last ? { px: last.px, py: last.py, pz: last.pz, qx: last.qx, qy: last.qy, qz: last.qz } : { px: 1, py: 0, pz: 0, qx: 0, qy: 0, qz: 1 };
  return { role: 'close', mass: 0.5, radius: sys.radius * 0.7, heat: 0.12, apart: a, orbit: { a, e: 0, ...plane, m0: (last ? last.m0 : 0) + 2.1, n: 0 }, planets: [] };
};
const systemsWith = (which, list) => base.map((sys, n) => (which(n) ? { ...sys, companions: list(sys) } : sys));
const picture = (systems, omega, visit) => {
  const state = ST.newStars(W, H, { systems, atlas: null, features: { omega, terrain: false, skySound: false } });
  const pixels = new Uint32Array(W * H);
  if (visit) {
    ST.goTo(state, k, V);
    for (let n = 0; n < 1200 && state.visit.arrive < 1; n += 1) engine.step(state, V, env, 1 / 60);
    for (let n = 0; n < 90; n += 1) engine.step(state, V, env, 1 / 60);
    if (visit === 'out') {
      // Pulled right back (as check-starfieldplus-zoomfx does): the others are far stars.
      const z = ST.zoomMost(state, state.visit, V);
      Object.assign(state.visit, { zoom: z, shown: z, swing: 0 });
      for (let n = 0; n < 120; n += 1) engine.step(state, V, env, 1 / 60);
    }
  } else for (let n = 0; n < 3; n += 1) engine.step(state, V, env, 1 / 60);
  engine.render(state, V, pixels, palette, env);
  const picks = Array.from({ length: state.systems[k].planets.length }, (_, p) => [state.pickX[p], state.pickY[p], state.pickR[p]]);
  return { pixels, far: ST.farStarsDrawn(), sun: [state.lastX[k], state.lastY[k]], picks };
};
const changed = (a, b) => {
  const out = [];
  for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) out.push(i);
  return out;
};

// 6. The same twice.
const plain = picture(base, true, true);
ok(changed(plain.pixels, picture(base, true, true).pixels).length === 0, '6. the same visit drawn twice is the same picture');

// 1 + 2. Visited with a companion.
const pair = picture(systemsWith((n) => n === k, (sys) => [companionOf(sys)]), true, true);
const diff = changed(plain.pixels, pair.pixels);
const onPlanet = (x, y) => plain.picks.some(([px, py, pr]) => !Number.isNaN(px) && Math.hypot(x - px, y - py) <= pr * 2.6 + 2);
const off = diff.map((i) => [i % W, Math.floor(i / W)]).filter(([x, y]) => !onPlanet(x, y));
const [mx, my] = off.reduce(([sx, sy], [x, y]) => [sx + x / off.length, sy + y / off.length], [0, 0]);
const fromSun = Math.hypot(mx - plain.sun[0], my - plain.sun[1]);
// PIN (true width, 2026-12-19): the companion's rail is drawn SUN times wider and its disc at its true size, under a cell: one changed cell, where the sun is drawn (pairDrawn), not five.
const drawnAt = ST.pairDrawn().filter(([s]) => s === k);
const atDisc = drawnAt.length > 0 && off.some(([x, y]) => Math.hypot(x + 0.5 - drawnAt[0][1], y + 0.5 - drawnAt[0][2]) <= 1.5);
ok(off.length >= 1 && fromSun > 3 && atDisc, `1. DISC: a second sun drawn: ${off.length} cells changed off the planets, gathered ${fromSun.toFixed(1)} cells from the first sun (system ${k})`);
let litMost = 0;
for (const [px, py, pr] of plain.picks) {
  if (Number.isNaN(px)) continue;
  let brighter = 0;
  // PIN (true width): a true-size world is under a cell (radius ~0.1): its own cell and the ring round it count, not a disc of 3 cells.
  const reach = Math.max(pr, 1.5);
  for (let y = Math.floor(py - reach); y <= Math.ceil(py + reach); y += 1) for (let x = Math.floor(px - reach); x <= Math.ceil(px + reach); x += 1) {
    if (x < 0 || x >= W || y < 0 || y >= H || Math.hypot(x + 0.5 - px, y + 0.5 - py) > reach) continue;
    if (light(pair.pixels[y * W + x]) > light(plain.pixels[y * W + x])) brighter += 1;
  }
  litMost = Math.max(litMost, brighter);
}
ok(litMost >= 1, `2. LIGHT: a world lit by the second sun too (most cells brighter on one planet: ${litMost})`);

// 3. Far off: every system but the one visited a pair, seen from the visit pulled right back (the others are far stars from there).
const farPlain = picture(base, true, 'out');
const farPair = picture(systemsWith((n) => n !== k, (sys) => [companionOf(sys)]), true, 'out');
const farDiff = new Set(changed(farPlain.pixels, farPair.pixels));
let paired = 0;
let onOwn = 0;
let crowded = 0;
let judged = 0;
for (const [fk, sx, sy] of farPlain.far) {
  if (fk === k) continue;
  const [cx, cy] = [Math.round(sx - 0.5), Math.round(sy - 0.5)];
  if (cx < 4 || cy < 4 || cx >= W - 4 || cy >= H - 4) continue;
  judged += 1;
  // (A neighbour's pair may land on this one's cell: only a far sun with no other within 6 cells is judged for its own cell.)
  const alone = farPlain.far.every(([ok2, ox, oy]) => ok2 === fk || Math.hypot(ox - sx, oy - sy) > 6);
  if (farDiff.has(cy * W + cx)) { if (alone) onOwn += 1; else crowded += 1; }
  let near = false;
  for (let dy = -4; dy <= 4 && !near; dy += 1) for (let dx = -4; dx <= 4 && !near; dx += 1) if ((dx !== 0 || dy !== 0) && farDiff.has((cy + dy) * W + cx + dx)) near = true;
  if (near) paired += 1;
}
ok(judged >= 20 && paired >= judged * 0.5, `3. FAR: far suns with their pair's cell beside them: ${paired} of ${judged}`);
ok(onOwn === 0, `3. FAR: no far sun alone has its own cell changed (${onOwn}; with a neighbour within 6 cells: ${crowded})`);

// 4. Companions none.
ok(changed(plain.pixels, picture(systemsWith((n) => n === k, () => []), true, true).pixels).length === 0, '4. ONE SUN: companions [] drawn exactly as with none');

// 5. STARFIELDPLUS (OMEGA off).
const frozen = picture(base, false, true);
const frozenPair = picture(systemsWith((n) => n === k, (sys) => [companionOf(sys)]), false, true);
ok(changed(frozen.pixels, frozenPair.pixels).length === 0, '5. STARFIELDPLUS: with OMEGA off a companion changes nothing');

assert.equal(fails.length, 0, `${fails.length} failed: ${fails.join(' | ')}`);
console.log('check-omega-two-suns-drawn: a pair is drawn as two suns, lights its worlds twice, is two cells far off; one sun unchanged');
