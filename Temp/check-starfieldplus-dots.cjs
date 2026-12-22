/*
 * DOTS HANDED TO A GALAXY (OMEGA-STRUCTURE C6, for CYCLICAL OMEGA's crowd; app/lib/backdrops/starfieldplus/sim.ts
 * `StarState.dots`): drawn in among its bodies by depth. Held: with none handed over, or none lit, the same picture dot for
 * dot (STARFIELDPLUS itself is held by the older checks' pinned pictures); each is one cell, where it is, in a planet's
 * colour and as bright as it is told; one behind a sun, a planet, a hole or the heart is hidden and one in front shows, the
 * planet followed as the ball it is; off the screen nothing is written; 3,000 of them under 0.6 ms a picture.
 *   npx tsc app/lib/backdrops/starfieldplus/sim.ts app/lib/backdrops/starfieldplus/def.ts app/lib/backdrops/starfieldplus/universe.ts app/lib/backdrops/starfieldplus/powers.ts app/lib/backdrops/engine.ts app/lib/backdrops/knobs.ts --outDir Temp/starfieldplus-dots-out --rootDir app/lib --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop
 * Alone (`node Temp/check-starfieldplus-dots.cjs [out]`, the mutation proofs): `out` is a compiled copy's folder.
 * @serial: it times itself.
 */
const assert = require('node:assert/strict');
const { inTime } = require('./speed.cjs');
const fs = require('node:fs');
const path = require('node:path');

const given = path.resolve(process.argv[2] ?? path.join(__dirname, 'starfieldplus-dots-out'));
const OUT = fs.existsSync(path.join(given, 'backdrops', 'starfieldplus', 'sim.js')) ? path.join(given, 'backdrops') : given;
const ST = require(path.join(OUT, 'starfieldplus/sim.js'));
const U = require(path.join(OUT, 'starfieldplus/universe.js'));
const D = require(path.join(OUT, 'starfieldplus/def.js'));
const E = require(path.join(OUT, 'engine.js'));
const K = require(path.join(OUT, 'knobs.js'));
// G1 (SCALE-STRETCH 17.1: a system drawn STARS 211 times smaller, 24 rolls more) (2026-12-18): these claims are the dots' depth logic at ratio 1, so the gear is off till the cost; with it on (as shipped)
// a handed dot is a point of the galaxy, drawn by the frame (check-omega-stretch claim 9, its plant `dots`).
const SR = require(path.join(OUT, 'starfieldplus/stretch.js'));
SR.gearStars(false);
// (TRUE BODIES, 2026-12-22: ratio 1 is the three rulers' now: with the true width alone on, a dot is a point of a galaxy drawn 52 times as far, so one at 0.2 stands at 10.)
SR.trueSun(false);
SR.trueMoons(false);

let count = 0;
const bad = [];
const ok = (yes, what) => {
  count += 1;
  if (!yes) bad.push(what);
};

const [W, H] = [320, 180];
const FOCAL = Math.max(W, H) * 0.55;
const palette = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel((n * 97 + 20) % 256, (n * 57 + 140) % 256, (n * 151 + 60) % 256)]));
const BLACK = E.pixel(0, 0, 0);
const env = { w: W, h: H, pointer: null, solids: [], random: () => 0.5 };
const vals = (changes = {}) => K.parseValues(D.STARFIELD_PLUS_DEF, { ...D.STARFIELD_PLUS_OLD_DEFAULTS, dust: 0, moments: 0, music: 0, nebulae: 0, galaxy: 0, glow: 0, twinkle: 0, stars: 20, systems: 320, ...changes });
const engine = ST.starfieldplusEngine;
const born = U.makeUniverse();

/** A sky with these systems and holes, its camera at `cam` looking along +z. */
const sky = (systems, holes, cam) => {
  const state = ST.newStars(W, H, { systems, holes, atlas: null });
  Object.assign(state.camera, { x: 0, y: 0, z: 0, ...cam, yaw: 0, pitch: 0, focal: FOCAL });
  U.aimCamera(state.camera);
  if (state.camera.fz < 0.99) {
    state.camera.yaw = Math.PI;
    U.aimCamera(state.camera);
  }
  assert.ok(state.camera.fz > 0.99, 'the camera looks along +z');
  return state;
};
const draw = (state, dots, values = vals()) => {
  const pixels = new Uint32Array(W * H);
  state.glow = null;
  state.glowBase = null;
  if (dots !== undefined) state.dots = dots;
  engine.render(state, values, pixels, palette, env);
  return pixels;
};
/** A list of dots: [x, y, z, tone, light]. */
const list = (...rows) => ({
  count: rows.length,
  x: Float64Array.from(rows, (r) => r[0]),
  y: Float64Array.from(rows, (r) => r[1]),
  z: Float64Array.from(rows, (r) => r[2]),
  tone: Float32Array.from(rows, (r) => r[3] ?? 0.3),
  light: Float32Array.from(rows, (r) => r[4] ?? 1),
});
const differ = (a, b) => {
  const cells = [];
  for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) cells.push(i);
  return cells;
};
const cellOf = (state, x, y, z) => {
  const p = U.project(state.camera, x, y, z, W, H, { sx: 0, sy: 0, depth: 0 });
  return Math.floor(p.sy) * W + Math.floor(p.sx);
};
const same = (a, b) => differ(a, b).length === 0;
const seeded = (s) => () => {
  s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
  return s / 4294967296;
};

/* ------------------------------------------------------------------ none handed over: nothing changes */
const full = () => sky(undefined, undefined, { x: 10, y: 4, z: -120 });
{
  const none = draw(full());
  ok(full().dots === null, 'NONE: a state comes with none');
  ok(same(none, draw(full(), null)), 'NONE: null');
  ok(same(none, draw(full(), { ...list(), count: 0 })), 'NONE: an empty list');
  ok(same(none, draw(full(), { ...list([10, 4, 0]), count: 0 })), 'NONE: a list with none in use');
  ok(same(none, draw(full(), list([10, 4, 0, 0.3, 0], [10, 8, 0, 0.3, -1], [10, 9, 0, 0.3, Number.NaN]))), 'NONE: dots with no light');
  const lost = full();
  delete lost.dots;
  ok(same(none, draw(lost)), 'NONE: a state made before there were any');
  // Drawn and then none: nothing of the last frame's is left.
  const state = full();
  draw(state, list([10, 4, -100], [14, 4, -100]));
  ok(same(none, draw(state, null)), 'NONE: after some');
}

/* ------------------------------------------------------------------ one: its cell, its colour, its light */
const empty = () => sky([], [], {});
const bare = draw(empty());
/** The colour a dot of this tone and light is drawn in. */
const inkOf = (tone, light = 1) => draw(empty(), list([0.2, 0.2, 30, tone, light]))[cellOf(empty(), 0.2, 0.2, 30)];
const INK = inkOf(0.3);
{
  for (const [x, y, z] of [[0.2, 0.2, 30], [-20, 9, 60], [70, -30, 300], [-800, 400, 2000]]) {
    const state = empty();
    const cells = differ(bare, draw(state, list([x, y, z])));
    ok(cells.length === 1 && cells[0] === cellOf(state, x, y, z), `ONE: at ${[x, y, z]} one cell, its own (${cells} of ${cellOf(state, x, y, z)})`);
  }
  ok(INK !== 0 && INK !== BLACK, 'ONE: it can be seen');
  ok(new Set([0.02, 0.3, 0.55, 0.8].map((t) => inkOf(t))).size >= 3, 'ONE: its tone is its colour');
  const BLUE = (p) => (p & 255) + ((p >>> 8) & 255) + ((p >>> 16) & 255);
  ok(inkOf(0.3, 0.5) === E.mix(BLACK, INK, 0.5) && BLUE(inkOf(0.3, 0.2)) < BLUE(inkOf(0.3, 0.6)), 'ONE: its light is how bright');
  ok(inkOf(0.3, 7) === INK, 'ONE: past 1 is 1');
  ok([-1, 2, Number.NaN].every((t) => Number.isFinite(inkOf(t))), 'ONE: any tone is drawn');
  // A planet's own colours (its sun on the camera's side of it, so it is lit).
  const planet = { ...born[0].planets[0], a: 40, e: 0, px: 0, py: 0, pz: 1, qx: 1, qy: 0, qz: 0, m0: 0, n: 0, radius: 6, ring: false, moons: [], tone: 0.3 };
  const ball = draw(sky([{ ...born[0], x: 0, y: 0, z: 20, radius: 0.001, planets: [planet], reach: 50 }], [], {}), null, vals({ planets: 7, orbits: 0, size: 1 }));
  ok([...ball].includes(INK), "ONE: in a planet's own colour of that tone");
  // Only so many are read.
  ok(differ(bare, draw(empty(), { ...list([0, 0, 30], [5, 0, 30], [9, 0, 30]), count: 2 })).length === 2, 'ONE: only the first `count` are drawn');
  // Two on one cell: the nearer.
  const two = draw(empty(), list([0.2, 0.2, 30, 0.3], [0.4, 0.4, 60, 0.8]));
  ok(two[cellOf(empty(), 0.2, 0.2, 30)] === INK && inkOf(0.8) !== INK, 'TWO on a cell: the nearer shows');
  const other = draw(empty(), list([0.4, 0.4, 60, 0.8], [0.2, 0.2, 30, 0.3]));
  ok(other[cellOf(empty(), 0.2, 0.2, 30)] === INK, 'TWO on a cell: whichever is listed first');
  // Far out (a galaxy many times wider than THE universe): depths in the tens and hundreds of thousands, where the sort's
  // higher bytes decide. Each pair is on one cell, the nearer listed second and then first.
  for (const [near, far] of [[300, 600], [3000, 6000], [70000, 140000], [300000, 600000]]) {
    const at = (depth) => [0.2 * (depth / 30), 0.2 * (depth / 30), depth];
    const cell = cellOf(empty(), ...at(near));
    const mine = inkOf(0.3);
    ok(draw(empty(), list([...at(far), 0.8], [...at(near), 0.3]))[cell] === mine, `TWO on a cell, ${near} and ${far} out: the nearer shows (listed second)`);
    ok(draw(empty(), list([...at(near), 0.3], [...at(far), 0.8]))[cell] === mine, `TWO on a cell, ${near} and ${far} out: the nearer shows (listed first)`);
  }
}

/* ------------------------------------------------------------------ off the screen: nothing written, nothing thrown */
{
  const out = [[0, 0, -30], [0, 0, 0], [0, 0, 0.2], [500, 0, 30], [-500, 0, 30], [0, 500, 30], [0, -500, 30], [Number.NaN, 0, 30], [0, Number.POSITIVE_INFINITY, 30], [0, 0, Number.NaN], [0, 0, Number.POSITIVE_INFINITY]];
  for (const at of out) ok(same(bare, draw(empty(), list(at))), `OFF SCREEN: ${at}`);
  // After one that is on it (whose place must not be used again).
  const on = draw(empty(), list([9, 3, 30]));
  for (const at of out) ok(same(on, draw(empty(), list([9, 3, 30], [...at, 0.8]))), `OFF SCREEN: ${at}, after one on it`);
  // Just over each edge, and just inside.
  const edge = (px, py) => [((px + 0.5 - W / 2) * 30) / FOCAL, (-(py + 0.5 - H / 2) * 30) / FOCAL, 30];
  for (const [px, py] of [[0, 90], [W - 1, 90], [160, 0], [160, H - 1]]) ok(differ(bare, draw(empty(), list(edge(px, py))))[0] === py * W + px, `AT THE EDGE: ${px}, ${py} is drawn`);
  for (const [px, py] of [[-1, 90], [W, 90], [160, -1], [160, H]]) ok(same(bare, draw(empty(), list(edge(px, py)))), `AT THE EDGE: ${px}, ${py} is not`);
}

/* ------------------------------------------------------------------ in among the bodies */
/** In front of it, behind it and beside it: `make` the sky, the body at (0, 0, 60), `r` well inside its disc. */
const among = (name, make, r, values) => {
  const plainSky = draw(make(), null, values);
  for (const [x, y] of [[0.1, 0.1], [r, 0.1], [-r, -r * 0.5]]) {
    const front = make();
    const i = cellOf(front, x * 0.5, y * 0.5, 30);
    ok(draw(front, list([x * 0.5, y * 0.5, 30]), values)[i] === INK, `${name}: one in front of it shows`);
    const behind = draw(make(), list([x * 1.5, y * 1.5, 90]), values);
    ok(same(behind, plainSky), `${name}: one behind it is hidden (${differ(behind, plainSky).length} cells)`);
  }
  const beside = make();
  const i = cellOf(beside, 24, 3, 90);
  ok(draw(beside, list([24, 3, 90]), values)[i] === INK, `${name}: one behind and beside it shows`);
};
const sun = () => sky([{ ...born[0], x: 0, y: 0, z: 60, radius: 4, planets: [], reach: 5 }], [], {});
among('A SUN', sun, 1.8, vals({ size: 1 }));
among('A SUN in its glow', sun, 1.8, vals({ size: 1, glow: 100 }));
const world = { ...born[0].planets[0], a: 0.001, e: 0, radius: 4, ring: false, moons: [], tone: 0.8 };
among('A PLANET', () => sky([{ ...born[0], x: 0, y: 0, z: 60, radius: 0.001, planets: [world], reach: 5 }], [], {}), 1.8, vals({ size: 1, planets: 7, orbits: 0 }));
// (heart.ts's drawing of it, not GRAND's: there, what is behind the dark or in front of it is check-starfieldplus-grand's.)
const GRAND = require(path.join(OUT, 'starfieldplus/grand.js')).GRAND;
GRAND.on = false;
among('THE HEART', () => sky([], [{ x: 0, y: 0, z: 60, r: 6, giant: true }], {}), 2, vals({ holes: 0 }));
GRAND.on = true;
{
  // A hole that bends the sky: one in front of it is where it is, not bent with the sky behind.
  const hole = () => sky([], [{ x: 0, y: 0, z: 60, r: 3 }], {});
  for (const x of [0.05, 2, 4]) {
    const state = hole();
    ok(draw(state, list([x * 0.5, 0.05, 30]), vals({ holes: 14 }))[cellOf(state, x * 0.5, 0.05, 30)] === INK, `A HOLE: one in front of it at ${x} shows, unbent`);
  }
  // (Its light comes round the edge, with the sky's: what it is hidden from is its own place.)
  const i = cellOf(hole(), 0.05, 0.05, 90);
  ok(draw(hole(), list([0.05, 0.05, 90]), vals({ holes: 14 }))[i] === draw(hole(), null, vals({ holes: 14 }))[i], 'A HOLE: one behind its middle does not show through it');
}
{
  // The planet followed, close up, is the ball it is: one nearer than its middle but round behind its edge is hidden.
  const planet = { ...born[0].planets[0], a: 0.001, e: 0, radius: 4, ring: false, moons: [], tone: 0.8 };
  const r = 4;
  const make = () => {
    const state = sky([{ ...born[0], x: 0, y: 0, z: 2 * r, radius: 0.0001, planets: [planet], reach: 5 }], [], {});
    state.visit = { system: 0, planet: 0, yaw: 0, pitch: 0, zoom: 1, shown: 1, swing: 0, ox: 0, oy: 0, oz: 0, arrive: 1, seconds: 1, from: { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 } };
    return state;
  };
  const values = vals({ size: 1, planets: 7, orbits: 0 });
  const at = (degrees, away) => [Math.sin((degrees * Math.PI) / 180) * away * r, 0.1, Math.cos((degrees * Math.PI) / 180) * away * r];
  const round = at(28.5, 2.2);
  ok(round[2] < 2 * r, 'THE PLANET FOLLOWED: (the claim is of one nearer than its middle)');
  ok(same(draw(make(), list(round), values), draw(make(), null, values)), 'THE PLANET FOLLOWED: one round behind its edge is hidden');
  const before = make();
  ok(draw(before, list(at(28.5, 1.2)), values)[cellOf(before, ...at(28.5, 1.2))] === INK, 'THE PLANET FOLLOWED: one in front of its edge shows');
}
{
  // Many, in a whole sky: nothing but their own cells changes.
  const random = seeded(4);
  const rows = Array.from({ length: 800 }, () => [(random() - 0.5) * 200, (random() - 0.5) * 90, (random() - 0.5) * 200, random(), random()]);
  const state = full();
  const cells = new Set(rows.map(([x, y, z]) => cellOf(state, x, y, z)));
  const changed = differ(draw(full()), draw(state, list(...rows)));
  ok(changed.length > 150 && changed.every((i) => cells.has(i)), `MANY: only their own cells change (${changed.length})`);
  // However many are handed over, no more than the room for them, and no harm.
  const over = { count: 20000, x: new Float64Array(20000), y: new Float64Array(20000), z: new Float64Array(20000).fill(30), tone: new Float32Array(20000), light: new Float32Array(20000).fill(1) };
  for (let k = 0; k < 20000; k += 1) over.x[k] = ((k % 200) - 100) * 0.2;
  const crowd = differ(bare, draw(empty(), over)).length;
  ok(crowd > 150 && crowd <= 200, `MANY: 20,000 (${crowd} cells)`);
  ok(differ(bare, draw(empty(), { ...over, count: 1e9 })).length === crowd, 'MANY: a count past the end of the list');
  // Only MOST_DOTS are read: the first 8,192 on one cell, the rest each on a cell of its own, which must stay empty.
  const room = ST.MOST_DOTS;
  const spill = { count: room + 600, x: new Float64Array(room + 600), y: new Float64Array(room + 600), z: new Float64Array(room + 600).fill(30), tone: new Float32Array(room + 600), light: new Float32Array(room + 600).fill(1) };
  for (let k = room; k < room + 600; k += 1) spill.x[k] = ((k % 300) - 150) * 0.2;
  for (let k = room; k < room + 600; k += 1) spill.y[k] = (Math.floor((k - room) / 300) - 1) * 4 + 2;
  ok(differ(bare, draw(empty(), spill)).length === 1, `MANY: no more than ${room} are read (${differ(bare, draw(empty(), spill)).length} cells)`);
}

/* ------------------------------------------------------------------ what they cost */
if (process.env.DOTS_PLANTS === undefined) {
  SR.gearStars(true); // (as shipped)
  SR.trueSun(true);
  SR.trueMoons(true);
  const [w, h] = [640, 360];
  const state = ST.newStars(w, h, { atlas: null });
  Object.assign(state.camera, { x: 10, y: 4, z: -120, yaw: Math.PI, pitch: 0, focal: w * 0.55 });
  U.aimCamera(state.camera);
  const { camera } = state;
  const pixels = new Uint32Array(w * h);
  const big = { ...env, w, h };
  const values = vals();
  // N dots spread through the view, near and far (3,000 is the room CROWD.md gives; a median system's crowd is about 900).
  const spread = (N, seed) => {
    const random = seeded(seed);
    const many = { count: N, x: new Float64Array(N), y: new Float64Array(N), z: new Float64Array(N), tone: new Float32Array(N), light: new Float32Array(N) };
    for (let k = 0; k < N; k += 1) {
      const [depth, across, up] = [20 + random() * 200, (random() - 0.5) * 1.7, (random() - 0.5) * 0.95];
      many.x[k] = camera.x + depth * (camera.fx + across * camera.rx + up * camera.ux);
      many.y[k] = camera.y + depth * (camera.fy + across * camera.ry + up * camera.uy);
      many.z[k] = camera.z + depth * (camera.fz + across * camera.rz + up * camera.uz);
      many.tone[k] = random();
      many.light[k] = 0.2 + random() * 0.8;
    }
    return many;
  };
  const round = (dots) => {
    state.dots = dots;
    const t = process.hrtime.bigint();
    for (let n = 0; n < 60; n += 1) engine.render(state, values, pixels, palette, big);
    return Number(process.hrtime.bigint() - t) / 1e6 / 60;
  };
  // A against B in one process, alternating (so whatever else the machine is doing lands on both), the quickest round of each:
  // the difference rules, not either time. Run alone, at raised priority, on SERVER for the number that is quoted.
  for (const [N, most] of [[900, 0.3], [3000, 0.6]]) {
    const many = spread(N, 11);
    const [on, off] = [[], []];
    for (let n = 0; n < 12; n += 1) {
      off.push(round(null));
      on.push(round(many));
    }
    const cost = Math.min(...on) - Math.min(...off);
    console.log(`  ${N} dots: ${cost.toFixed(2)} ms a picture (a picture ${Math.min(...off).toFixed(2)} without, ${Math.min(...on).toFixed(2)} with)`);
    ok(inTime(cost < most), `COST: ${N} dots under ${most} ms (${cost.toFixed(2)})`);
  }
}
if (bad.length > 0) {
  for (const b of bad) console.error(`FAIL ${b}`);
  console.error(`check-starfieldplus-dots: ${bad.length} of ${count} failed`);
  process.exit(1);
}
console.log(`check-starfieldplus-dots: ${count} passed`);
