/**
 * MAP INTUITIVE N1, HOME AND BEEN-THERE RINGS (Luke, 2026-12-12: "Build all five"; I:\DEBASER\sessions\thinkers\
 * OMEGA-STRUCTURE\MAP-INTUITIVE.md N1; `app/lib/backdrops/cyclical/map-marks.ts`), on the engine the page runs (`omegaEngine`):
 *   1. at zooms 1, 3, 16 and 48, HOME (set off the screen's middle) wears its two dotted rings, centred within 1 cell of its dot;
 *   2. HOME's hover starts `HOME · `; another galaxy's does not;
 *   3. HOME off the screen: a short dotted line at the screen's edge points to it, its bearing within 3 degrees of HOME's;
 *   1b. HOME's word beside its rings, cell for cell (Luke on the live map: "like ive got two home galaxies");
 *   4. a galaxy gone into and left wears four faint dotted corner ticks, and it is not a ring (no tick on its sides); one
 *      never gone into has none; they are still there once the browser's record is read again (a reload); FORGET VISITS
 *      takes them away.
 * Plants (--plants), on the compiled map-marks.js: each must fail.
 *
 * Compiled fresh on every run:
 *   npx tsc app/lib/backdrops/cyclical/dive.ts app/lib/backdrops/cyclical/def.ts app/lib/backdrops/engine.ts app/lib/backdrops/knobs.ts --outDir Temp/cyclical-map-rings-out --rootDir app/lib --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --strict
 */
process.env.NEXT_PUBLIC_OMEGA_HOME = 'on'; // HOME is switched off on the site (home-switch.ts): held here as it is with the switch on
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const BUILT = path.join(__dirname, 'cyclical-map-rings-out');
const PLANTS = {
  // HOME's rings on the dot nearest the screen's middle, not HOME's own.
  'ring-on-middle-dot': ['const home = (0, sim_1.homeDotOf)(state.cycle);', 'const home = (0, sim_1.dotUnder)(state, env.w / 2, env.h / 2, env, 1e9);'],
  // The visited ring by the dot's number in place of its galaxy's seed.
  'visited-by-dot-number': ['VISITS.seeds.has((0, galaxies_1.galaxySeed)(state.u, state.n, m, i))', 'VISITS.seeds.has(i)'],
  // The edge line drawn from the middle outward (pointing nowhere in particular).
  // No dark edge on bright ground.
  'no-dark-edge': ['exports.BRIGHT = 96;', 'exports.BRIGHT = 1e9;'],
  // The outer ring as thin as the inner, far out.
  'outer-ring-thin': ['exports.BOLD_UNDER = 8;', 'exports.BOLD_UNDER = 0;'],
  // The edge line as short as the first strip's.
  'edge-line-short': ['exports.EDGE = { inset: 2, long: 27 };', 'exports.EDGE = { inset: 2, long: 9 };'],
  // A visited galaxy wearing a ring again, its ticks kept (it read as a second HOME).
  'visited-ring': ['corners(pixels, w, h, Math.round(p.x), Math.round(p.y), r, exports.TICK.arm, visitedInk, ground);', 'ring(pixels, w, h, p.x, p.y, r, visitedInk, ground); corners(pixels, w, h, Math.round(p.x), Math.round(p.y), r, exports.TICK.arm, visitedInk, ground);'],
  // HOME's rings without its word.
  'no-home-word': ['if (word !== null)', 'if (word === 0)'],
  'edge-line-from-middle': ['const x = Math.floor(edge.x - edge.ux * k);\n        const y = Math.floor(edge.y - edge.uy * k);', 'const x = Math.floor(w / 2 + edge.uy * k);\n        const y = Math.floor(h / 2 + edge.ux * k);'],
};
if (process.argv.includes('--plants')) {
  let bad = 0;
  for (const [name, [from, to]] of Object.entries(PLANTS)) {
    const dir = path.join(__dirname, `cyclical-map-rings-plant-${name}`);
    fs.rmSync(dir, { recursive: true, force: true });
    fs.cpSync(BUILT, dir, { recursive: true });
    const file = path.join(dir, 'backdrops/cyclical/map-marks.js');
    const code = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
    if (!code.includes(from)) {
      console.log(`NO PLANT TEXT: ${name}`);
      bad += 1;
      continue;
    }
    fs.writeFileSync(file, code.replace(from, to));
    const run = spawnSync(process.execPath, [__filename], { env: { ...process.env, MAP_RINGS_OUT: dir }, encoding: 'utf8' });
    fs.rmSync(dir, { recursive: true, force: true });
    const caught = run.status !== 0 && /AssertionError/.test(run.stderr);
    console.log(`${caught ? 'caught' : 'MISSED'}: ${name}${caught ? ` (${(run.stderr.match(/AssertionError[^\n]*/) || [''])[0].slice(0, 200)})` : ''}`);
    if (!caught) bad += 1;
  }
  process.exit(bad === 0 ? 0 : 1);
}

const OUT = path.join(process.env.MAP_RINGS_OUT || BUILT, 'backdrops');
const O = require(path.join(OUT, 'cyclical/dive.js'));
const S = require(path.join(OUT, 'cyclical/sim.js'));
const C = require(path.join(OUT, 'cyclical/cycle.js'));
const G = require(path.join(OUT, 'cyclical/galaxies.js'));
const MM = require(path.join(OUT, 'cyclical/map-marks.js'));
const W = require(path.join(OUT, 'cyclical/map-words.js'));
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
// A browser's record of the galaxies gone into, kept in memory here (a "reload" reads it again).
const kept = [];
OA.OMEGA_VISITS.of = () => ({ load: (done) => done([...kept]), save: (list, over = false) => (over ? kept.splice(0, kept.length, ...list) : kept.push(...list)) });

const palette = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel((n * 97 + 20) % 256, (n * 57 + 140) % 256, (n * 151 + 60) % 256)]));
const engine = O.omegaEngine;
S.AUTO.on = false;
const LENGTH = 60 * 60_000;
const REAL = C.CYCLE_EPOCH + 24 * LENGTH + Math.round(0.3 * LENGTH);
S.CYCLICAL_CLOCK.now = () => REAL;
const values = K.parseValues(CYCLICAL_DEF, { twinkle: 0, crowd: 0 });
const w = 228;
const h = 128;
const env = { w, h, pointer: null, solids: [], random: Math.random, ground: 0 };
const state = engine.init(env, values);
engine.step(state, values, env);
const cosmos = state.cosmos;
const home = S.homeDotOf(cosmos.cycle);
const px = new Uint32Array(w * h);
const inks = () => {
  const ground = cosmos.ground === 0 ? E.pixel(0, 0, 0) : cosmos.ground;
  const ink = E.dye(palette, 'moon-ink');
  return { home: E.mix(ground, ink, MM.MARK_INK.home), visited: E.mix(ground, ink, MM.MARK_INK.visited), edge: E.mix(ground, ink, MM.MARK_INK.edge) };
};
/** The camera set so dot `i` is drawn at (x, y) at zoom z, settled, and the picture drawn. */
function view(i, z, x, y) {
  const cam = S.camForDot(cosmos, i, z, x, y, env);
  cosmos.root.cam = { ...cam };
  cosmos.root.camTo = { ...cam };
  cosmos.root.aim = null;
  for (let n = 0; n < 4; n += 1) engine.step(state, values, env);
  cosmos.root.cam = { ...cam };
  cosmos.root.camTo = { ...cam };
  engine.render(state, values, px, palette, env);
}
/** The cells of one colour (less those in `skip`): how many, and their middle. */
function cellsOf(colour, skip = new Set()) {
  let n = 0;
  let sx = 0;
  let sy = 0;
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) if (px[y * w + x] === colour && !skip.has(y * w + x)) [n, sx, sy] = [n + 1, sx + x + 0.5, sy + y + 0.5];
  return { n, x: sx / Math.max(1, n), y: sy / Math.max(1, n) };
}

// 1. HOME's rings at four zooms, HOME a third of the way across.
ok(state.rung === 'cosmos', 'on the map');
for (const z of [1, 3, 16, 48]) {
  view(home, z, Math.round(w * 0.36), Math.round(h * 0.42));
  const at = S.dotAt(cosmos, home, env);
  const r = MM.ringRadius(cosmos, home, MM.RING.home);
  // (Less HOME's word, in the same ink: claim 1b.)
  const wordAt = MM.homeWordAt(cosmos, env);
  const rings = cellsOf(inks().home, wordAt === null ? new Set() : W.wordCells(MM.HOME_WORD.text, wordAt.x, wordAt.y, w, h));
  // Two rings of dots round it, whole on the screen here: at least 2 x 12 dots (fewer where they fall on one cell).
  const least = Math.min(2 * 12, Math.round(2 * Math.PI * r));
  ok(rings.n >= least && Math.hypot(rings.x - at.x, rings.y - at.y) <= 1, `zoom ${z}: HOME wears its two rings (${rings.n} dots, radius ${r.toFixed(1)}), centred ${Math.hypot(rings.x - at.x, rings.y - at.y).toFixed(2)} cells from its dot`);
  // Far out (the coordinator, on the strip: "I can barely find HOME's rings in the noise"): the outer ring's dots are 2 by 2.
  const ink = inks().home;
  // The outer ring's cells (beyond the inner ring by more than a cell) against the dots it has: 2 by 2 dots give 2 or more each.
  const outerR = r + MM.RING.apart;
  const outerDots = Math.max(12, Math.min(400, Math.round(outerR * 3.1)));
  let outerCells = 0;
  const wordSkip = wordAt === null ? new Set() : W.wordCells(MM.HOME_WORD.text, wordAt.x, wordAt.y, w, h);
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) if (px[y * w + x] === ink && !wordSkip.has(y * w + x) && Math.hypot(x + 0.5 - at.x, y + 0.5 - at.y) > r + 1) outerCells += 1;
  // HOME's word beside the rings: the cells of its letters lit in HOME's ink, and nothing else of that ink in its box.
  const word = MM.homeWordAt(cosmos, env);
  const want = W.wordCells(MM.HOME_WORD.text, word?.x ?? 0, word?.y ?? 0, w, h);
  let lit = 0;
  let stray = 0;
  for (let y = word?.y ?? 0; y < (word?.y ?? 0) + W.LETTER.h; y += 1) {
    for (let x = word?.x ?? 0; x < (word?.x ?? 0) + W.wordWidth(MM.HOME_WORD.text); x += 1) {
      if (x < 0 || x >= w || y < 0 || y >= h) continue;
      if (want.has(y * w + x)) lit += px[y * w + x] === ink ? 1 : 0;
      else stray += px[y * w + x] === ink ? 1 : 0;
    }
  }
  ok(word !== null && want.size >= 30 && lit === want.size && stray === 0 && word.x > at.x, `zoom ${z}: HOME's word beside its rings, every one of its ${want.size} cells lit (${lit}), none stray (${stray}), ${((word?.x ?? 0) - at.x).toFixed(1)} cells right of its dot`);
  if (z <= 3) ok(outerCells >= 2 * outerDots, `zoom ${z}: HOME's outer ring is bold, its dots 2 cells across (${outerCells} cells for ${outerDots} dots)`);
  // On bright ground (the marks drawn over a screen of near-white): no cell beside a ring dot, not a dot itself, is left bright.
  const ground = cosmos.ground === 0 ? E.pixel(0, 0, 0) : cosmos.ground;
  px.fill(E.pixel(240, 240, 240));
  MM.drawMapMarks(cosmos, px, palette, env);
  let edged = 0;
  let open = 0;
  for (let y = 1; y + 1 < h; y += 1) {
    for (let x = 1; x + 1 < w; x += 1) {
      if (px[y * w + x] !== ink) continue;
      for (const near of [y * w + x - 1, y * w + x + 1, (y - 1) * w + x, (y + 1) * w + x]) {
        if (px[near] === ink) continue;
        if (px[near] === ground) edged += 1;
        else open += 1;
      }
    }
  }
  ok(edged > 0 && open === 0, `zoom ${z}: on bright ground every one of HOME's ring dots has a dark edge (${edged} dark cells beside them, ${open} bright)`);
}

// 2. The hover.
view(home, 16, Math.round(w * 0.36), Math.round(h * 0.42));
const at = S.dotAt(cosmos, home, env);
const homeWords = S.probeCyclical(cosmos, Math.round(at.x), Math.round(at.y), env);
ok(typeof homeWords === 'string' && homeWords.startsWith('HOME · GALAXY · '), `HOME's hover starts HOME · (${homeWords})`);
let other = -1;
for (let i = 0; i < cosmos.cycle.matter.n && other < 0; i += 1) if (i !== home && cosmos.rails.matterIn[i] !== 1 && G.galaxySeed(cosmos.u, cosmos.n, cosmos.cycle.matter, i) !== G.HOME_SEED) other = i;
ok(S.galaxyLine(cosmos, other).startsWith('GALAXY · '), `another galaxy's does not (${S.galaxyLine(cosmos, other)})`);

// 3. HOME off the screen: the edge line points at it. From three places round it.
for (const [fx, fy] of [[1.9, 0.5], [-0.8, -0.6], [0.3, 1.7]]) {
  view(home, 16, Math.round(w * fx), Math.round(h * fy));
  const p = S.dotAt(cosmos, home, env);
  const line = cellsOf(inks().edge);
  const want = Math.atan2(p.y - h / 2, p.x - w / 2);
  const got = Math.atan2(line.y - h / 2, line.x - w / 2);
  const off = Math.abs(((got - want + 3 * Math.PI) % (2 * Math.PI)) - Math.PI) * (180 / Math.PI);
  const edgeGap = Math.min(line.x, w - line.x, line.y, h - line.y);
  // About 3 times the first strip's 5 dots ("about 3x longer, at full ink").
  ok(cellsOf(inks().home).n === 0 && line.n >= 12 && off <= 3 && edgeGap <= MM.EDGE.inset + MM.EDGE.long, `HOME off the screen (${p.x.toFixed(0)}, ${p.y.toFixed(0)}): no rings, an edge line of ${line.n} dots ${edgeGap.toFixed(1)} cells from the edge, ${off.toFixed(2)} degrees off HOME's bearing`);
}

// 4. A galaxy gone into, and left.
view(home, 1, w / 2, h / 2);
let dot = -1;
const n = cosmos.cycle.matter.n;
for (let i = Math.floor(n / 5); i < n && dot < 0; i += 1) if (cosmos.rails.matterIn[i] !== 1 && G.galaxySeed(cosmos.u, cosmos.n, cosmos.cycle.matter, i) !== G.HOME_SEED) dot = i;
S.centreOnDot(cosmos, dot, S.ZOOM.most);
engine.action(state, 'wheel-in', values, env);
for (let i = 0; i < 900 && (state.rung === 'in' || (state.due ?? null) !== null); i += 1) engine.step(state, values, env);
ok(state.rung === 'galaxy', 'dived into a galaxy');
const seed = G.galaxySeed(cosmos.u, cosmos.n, cosmos.cycle.matter, dot);
for (let i = 0; i < 80 && state.rung !== 'cosmos'; i += 1) {
  engine.action(state, 'wheel-out', values, env);
  for (let k = 0; k < 6; k += 1) engine.step(state, values, env);
}
ok(state.rung === 'cosmos', 'and back out on the map');
// A dot of another galaxy near it (never gone into), on the screen with it.
let near = -1;
let nearD = Infinity;
for (let i = 0; i < n; i += 1) {
  if (cosmos.rails.matterIn[i] === 1 || G.galaxySeed(cosmos.u, cosmos.n, cosmos.cycle.matter, i) === seed || G.galaxySeed(cosmos.u, cosmos.n, cosmos.cycle.matter, i) === G.HOME_SEED) continue;
  const dd = Math.hypot(cosmos.rails.matterX[i] - cosmos.rails.matterX[dot], cosmos.rails.matterY[i] - cosmos.rails.matterY[dot]);
  // (Far enough that the visited ring is off the screen when this one is drawn: 0.02 is 80 cells at zoom 16.)
  if (dd > 0.02 && dd < nearD) [near, nearD] = [i, dd];
}
/** A visited galaxy's mark: how many of its four corners are ticked, and how many cells of its ink lie on a ring's sides. */
const markAround = (i) => {
  const p = S.dotAt(cosmos, i, env);
  const r = Math.max(MM.TICK.side, Math.round(MM.ringRadius(cosmos, i, MM.RING.visited)));
  const [cx, cy] = [Math.round(p.x), Math.round(p.y)];
  const ink = inks().visited;
  const at = (x, y) => x >= 0 && x < w && y >= 0 && y < h && px[y * w + x] === ink;
  let corners = 0;
  for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) if (at(cx + sx * r, cy + sy * r)) corners += 1;
  // A ring's sides: within 1.5 cells of radius r, within 25 degrees of straight right, left, up or down.
  let sides = 0;
  for (let y = Math.max(0, cy - r - 2); y < Math.min(h, cy + r + 3); y += 1) {
    for (let x = Math.max(0, cx - r - 2); x < Math.min(w, cx + r + 3); x += 1) {
      if (px[y * w + x] !== ink) continue;
      const d = Math.hypot(x + 0.5 - p.x, y + 0.5 - p.y);
      const a = Math.abs(Math.atan2(y + 0.5 - p.y, x + 0.5 - p.x)) % (Math.PI / 2);
      if (Math.abs(d - r) <= 1.5 && Math.min(a, Math.PI / 2 - a) <= (25 * Math.PI) / 180) sides += 1;
    }
  }
  return { corners, sides, r };
};
view(dot, 16, Math.round(w * 0.4), Math.round(h * 0.5));
const marked = markAround(dot);
ok(marked.corners === 4, `the galaxy gone into wears its four corner ticks (${marked.corners} of 4, half-side ${marked.r})`);
ok(marked.sides === 0, `a visited mark is not a ring: no cell of it on a ring's sides (${marked.sides})`);
view(near, 16, Math.round(w * 0.6), Math.round(h * 0.5));
const plain = markAround(near);
ok(plain.corners === 0 && plain.sides === 0, `a galaxy never gone into wears none (${plain.corners} corners, ${plain.sides} side cells)`);
// A reload: the record read again from the browser's store.
MM.VISITS.seeds.clear();
MM.VISITS.loaded = false;
MM.VISITS.version += 1;
view(dot, 16, Math.round(w * 0.4), Math.round(h * 0.5));
ok(markAround(dot).corners === 4 && kept.includes(seed), `after a reload it still wears them (the store keeps ${kept.length} seed(s))`);
engine.action(state, 'forget', values, env);
view(dot, 16, Math.round(w * 0.4), Math.round(h * 0.5));
ok(markAround(dot).corners === 0 && kept.length === 0, `FORGET VISITS takes them away (${markAround(dot).corners} corners; the store keeps ${kept.length})`);

console.log(`MAP RINGS: ${passed} claims held`);
