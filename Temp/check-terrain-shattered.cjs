// SHATTERED WORLDS (terrain/shattered.ts; Luke, 2026-12-12: "SHATTERED (Recommended)"): a very young, warm world whose plates are great
// tilted slabs with glowing seams where they part. Files it reads and plants on (named in full so checks:changed picks it up):
// app/lib/backdrops/starfieldplus/terrain/shattered.ts, planet.ts, biome.ts, finish.ts, tiles.ts, globe.ts, rivers.ts, hue.ts, palette.ts,
// app/lib/backdrops/starfieldplus/true-colour.ts, app/lib/backdrops/cyclical/edit-model.ts, home-arrival.ts.
//   AIMED   every plant's target text is still in its file, once
//   WHICH   the rule, worked out here afresh, names 21 worlds, the same ones everywhere it is asked; made twice, the same world
//   OTHERS  no world of another kind changed by a cell: their facts, ground, climate, tiles and frames are main's (terrain-others.json)
//   TILT    each plate leans: over its own ground the land climbs from one side to the other by more than another world's tall peak; and some plates are far bigger than others
//   TORN    no two plates that touch tear alike: an edge between two that do is a ruler's line across the world
//   JUMP    coming down, no place's height leaps as a finer tile takes over from a coarser: the land doesn't change under you
//   CUT     from the foot of its steepest walls every column of the picture meets its ground: no wall ends in a ruled line down the screen
//   SCARP   along most plates' edges the ground turns the light ONE way, for the whole length of the edge, as orbit draws it: a scarp, not rough hills (whose turns cancel out)
//   QUIET   its land is dark and near grey, whatever its own colour: the seams are the loudest thing on it
//   WHOLE1  on the globe as drawn from orbit the glow is a few long lines, not crumbs: nearly all of it lies in runs that hang together
//   WHITE   no snow or land ice lies on them: never a screen of near white
//   LINES   no seam lies along a tile's grid from end to end, as a ruler's line does: next to none on all the coarse tiles of all of them
//   ROUGH   flat ground is scarcer than on temperate worlds
//   SEAMS   every world has lava, only where the nearest two plates part, and within the seam's width of that edge
//   NIGHT   its seams glow from orbit on the side turned from its sun, in lava's own colours
//   DRY     no water stands on a seam; no river or lake on the world at all; its sea is level and lies lower than its land
//   WHOLE   the slope said is the height's own, over the torn edges, the lean, the seams' lava and the broken country
//   SAME    a place is the same ground seen from orbit and from close to
//   AFAR    its colour from afar is near what its lit side shows once the ground takes over
//   WORDS   the card calls these 21 SHATTERED WORLD and no other; with its air gone or moved far out it no longer does; RESET brings it back
// Run: npm run checks -- --names check-terrain-shattered.cjs   (or: node Temp/check-terrain-shattered.cjs; --plants runs every plant)
// (What this asks about is behind switches that are off: they are turned on in memory here, in every process it starts.)
{ const S = require('./terrain-bake2/loader.cjs'); S.switchOn(...S.KINDS_ON, 'READ.on'); }
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawn } = require('node:child_process');
const SF = path.join(__dirname, '..', 'app', 'lib', 'backdrops', 'starfieldplus');
const CARD = path.join(SF, '..', 'cyclical', 'edit-model.ts');
const at = (f) => (f === 'edit-model.ts' ? CARD : path.join(SF, f));
const PLANTS = [
  { n: 1, red: 'WHICH', file: 'terrain/shattered.ts', from: 'if (age >= SHATTER.age || light < SHATTER.light) return false;', to: 'if (age >= SHATTER.age) return false;' },
  { n: 2, red: 'WHICH', file: 'true-colour.ts', from: 'return worldBasics(body, sys.suns[0]).kind;', to: 'return worldBasics(body, sys.suns[0], undefined, 0.6).kind;' },
  { n: 3, red: 'OTHERS', file: 'terrain/planet.ts', from: "  const torn = w.kind === 'shattered';\n  if (torn) {\n    for", to: "  const torn = w.kind === 'shattered' || w.kind === 'temperate';\n  if (torn) {\n    for" },
  { n: 4, red: 'TILT', file: 'terrain/shattered.ts', from: 'const k = (LEAN_LEAST + LEAN_MORE * roll(n, 5))', to: 'const k = 0 * (LEAN_LEAST + LEAN_MORE * roll(n, 5))' },
  { n: 5, red: 'TILT', file: 'terrain/shattered.ts', from: 'const SIZES = 0.18;', to: 'const SIZES = 0;' },
  { n: 6, red: 'ROUGH', file: 'terrain/shattered.ts', from: 'export const TALLER = 4.6;', to: 'export const TALLER = 0.7;' },
  { n: 7, red: 'SEAMS', file: 'terrain/biome.ts', from: 'seamAt(w, x, y, z, OUT[4], OUT[5] < 0, jitter)', to: 'seamAt(w, x, y, z, OUT[4], true, jitter)' },
  { n: 8, red: 'NIGHT', file: 'terrain/palette.ts', from: 'b[k] = glow ? a[k]', to: 'b[k] = glow ? b[k]' },
  { n: 9, red: 'DRY', file: 'terrain/planet.ts', from: 'if (torn) lin = fillSeam(lin);', to: 'if (torn) fillSeam(lin);' },
  { n: 10, red: 'DRY', file: 'terrain/rivers.ts', from: "isFrozen(w) || w.kind === 'eye';", to: "isFrozen(w) || w.kind === 'eye' || w.kind === 'shattered';" },
  { n: 11, red: 'WHOLE', file: 'terrain/planet.ts', from: 'if (torn) tearSlope(w, a, n, DE, near * 3);', to: '' },
  { n: 12, red: 'WHOLE', file: 'terrain/planet.ts', from: 'cx = cx * FILLED[0] + FILLED[1] * RIFT[1];', to: 'cx = cx * FILLED[0];' },
  { n: 13, red: 'WHOLE', file: 'terrain/planet.ts', from: 'gx += dr * ROUGH[1];', to: '' },
  { n: 14, red: 'SAME', file: 'terrain/planet.ts', from: 'const edge = d1 - d2;', to: 'const edge = d1 - d2; if (torn && fp > 0.005) height += 0.12;' },
  { n: 15, red: 'AFAR', file: 'true-colour.ts', from: 'shattered: [[[BIOME.BASALT, 1]]]', to: 'shattered: [[[BIOME.DEEP, 1]]]' },
  { n: 16, red: 'WORDS', file: 'edit-model.ts', from: "shattered: 'SHATTERED WORLD', ", to: '' },
  { n: 17, red: 'WORDS', file: 'edit-model.ts', from: 'firstFacts({ id: b.id, kind, radius: b.r, air: b.air, spin: b.spin, axis: b.axis, starDistance, locked }', to: 'firstFacts({ id: b.id, kind, radius: b.r, air: b.air || 0.008, spin: b.spin, axis: b.axis, starDistance, locked }' },
  { n: 18, red: 'TORN', file: 'terrain/shattered.ts', from: 'if (least > most) [most, a] = [least, angle];', to: 'a = Math.PI * 2 * n * 0.277;' },
  { n: 20, red: 'WHITE', file: 'terrain/biome.ts', from: 'BIOME.ROCK : BIOME.BASALT;\n  }', to: 'BIOME.SNOW : BIOME.BASALT;\n  }' },
  { n: 21, red: 'QUIET', file: 'terrain/palette.ts', from: 'shade(mix(a[k], b[k], 0.3), YOUNG_ROCK)', to: 'b[k]' },
  { n: 22, red: 'SCARP', file: 'terrain/shattered.ts', from: 'export const TALLER = 4.6;', to: 'export const TALLER = 1;' },
  { n: 24, red: 'JUMP', file: 'terrain/finish.ts', from: "w.kind === 'drowned' || w.kind === 'shattered' ? 0 : tS", to: "w.kind === 'drowned' ? 0 : tS" },
  { n: 25, red: 'CUT', file: 'terrain/shattered.ts', from: 'export const STANDS = 0.52;', to: 'export const STANDS = 2.4;' },
  { n: 23, red: 'WHOLE1', file: 'terrain/shattered.ts', from: '0.45 * fp', to: '0.12 * fp' },
  { n: 19, red: 'LINES', file: 'terrain/shattered.ts', from: 'const TEAR_FALL = 0.56;', to: 'const TEAR_FALL = 0.15;' },
];
const read = (f) => fs.readFileSync(at(f), 'utf8').replace(/\r\n/g, '\n');

if (process.argv.includes('--plants')) {
  const list = [...PLANTS];
  let bad = 0;
  const one = async () => {
    for (let p = list.shift(); p !== undefined; p = list.shift()) {
      const out = await new Promise((done) => {
        let text = '';
        const c = spawn(process.execPath, [__filename], { env: { ...process.env, SHATTER_PLANT: String(p.n) } });
        c.stdout.on('data', (d) => (text += d));
        c.stderr.on('data', (d) => (text += d));
        c.on('close', () => done(text));
      });
      const red = out.split('\n').filter((l) => l.startsWith('FAIL')).map((l) => l.split(/\s+/)[1]);
      const ok = red.includes(p.red);
      if (!ok) bad += 1;
      console.log(`PLANT ${p.n} (${p.red}): ${ok ? 'red as wanted' : 'NOT RED'} [${red.join(' ')}]${ok ? '' : `\n${out.slice(-600)}`}`);
    }
  };
  Promise.all([one(), one(), one(), one()]).then(() => {
    console.log(bad === 0 ? 'every plant turned its claim red' : `${bad} plant(s) not red`);
    process.exit(bad === 0 ? 0 : 1);
  });
  return;
}

let failed = 0;
const plant = PLANTS.find((p) => p.n === Number(process.env.SHATTER_PLANT ?? 0));
/** A plant's run asks only the claim it must turn red. */
const ask = (name) => (process.env.SHATTER_ONLY ? process.env.SHATTER_ONLY.split(',').includes(name) : plant === undefined || plant.red === name);
const claim = (name, ok, text) => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name.padEnd(7)} ${text}`);
  if (!ok) failed += 1;
};
{
  const lost = PLANTS.filter((p) => read(p.file).split(p.from).length !== 2).map((p) => p.n);
  claim('AIMED', lost.length === 0, `each of ${PLANTS.length} plants finds its place once${lost.length ? ` (lost: ${lost})` : ''}`);
}
const { makeLoader } = require('./terrain-bake2/loader.cjs');
const overrides = {};
if (plant !== undefined) {
  const f = path.join(os.tmpdir(), `shatter-plant-${process.pid}.ts`);
  fs.writeFileSync(f, read(plant.file).replace(plant.from, () => plant.to));
  process.on('exit', () => fs.rmSync(f, { force: true }));
  overrides[at(plant.file)] = f;
}
const load = makeLoader(overrides);
const T = load(at('terrain/index.ts'));
const TL = load(at('terrain/tiles.ts'));
const P = load(at('terrain/planet.ts'));
const HU = load(at('terrain/hue.ts'));
const { SHATTER } = load(at('terrain/shattered.ts'));
const PA = load(at('terrain/palette.ts'));
const RE = load(at('terrain/read.ts'));
const TC = load(at('true-colour.ts'));
const U = load(at('universe.ts'));
const L = load(at('layers.ts'));
TL.bakeHand.start = null;
const B = T.BIOME;
const systems = U.makeUniverse();
const list = L.bodiesOf(systems);
const COUNT = 6000;
const PTS = T.fibonacci(COUNT);
const placeAt = (n) => [PTS[n * 3], PTS[n * 3 + 1], PTS[n * 3 + 2]];
/** The ground at a place as the tiles have it (round eight reads a biome's slope three times as steep). */
const ground = (w, p, fp = 0.004) => {
  T.sample(w, ...p, T.BIOME_FOOTPRINT, true);
  const s = T.slopeOfOut() * 3;
  const h = T.sample(w, ...p, fp, true);
  const [edge, meets] = [P.OUT[4], P.OUT[5]];
  return { biome: T.biomeAt(w, ...p, h, s, 0.5), h, s, edge, meets };
};

/* ------------------------------------------------------------------ WHICH */
const mine = [];
const temperate = [];
{
  let wrong = 0;
  let elsewhere = 0;
  const ts = T.makeTerrainState();
  for (const e of list) for (const b of e.bodies) {
    const kind = P.worldBasics(b, e.suns[0]).kind;
    // (The rule in this file's own words: the age of its system, its light, and what its roll would else have made it.)
    const light = P.lightOf(e.suns[0].heat, b.starDistance);
    const age = HU.hueAge({ key: `${U.UNIVERSE_SEED}:${b.id}`, age: 0.5 });
    const free = b.kind === 'rocky' && b.air > 0 && b.locked !== true;
    const older = free ? P.worldBasics(b, e.suns[0], U.UNIVERSE_SEED, 0.4).kind : null;
    const should = free && age < 0.1 && light >= 0.8 && (older === 'temperate' || older === 'desert');
    if ((kind === 'shattered') !== should) wrong += 1;
    if (b.moon === -1 && TC.worldKindOf(ts, systems, b.system, b.planet) !== kind) elsewhere += 1;
    if (kind === 'shattered') mine.push({ b, sun: e.suns[0], w: T.makeWorld(b, e.suns[0]) });
    if (kind === 'temperate' && b.moon === -1 && temperate.length < 21) temperate.push(T.makeWorld(b, e.suns[0]));
  }
  let twice = 0;
  if (ask('WHICH')) for (const { b, sun, w } of mine) {
    const again = T.makeWorld(b, sun);
    if (again.kind !== P.worldBasics(b, sun).kind) elsewhere += 1;
    for (let n = 0; n < COUNT; n += 97) if (JSON.stringify(ground(w, placeAt(n))) !== JSON.stringify(ground(again, placeAt(n)))) twice += 1;
  }
  claim('WHICH', wrong === 0 && elsewhere === 0 && twice === 0 && mine.length === 21, `${mine.length} SHATTERED worlds (${mine.map((m) => m.b.id).join(' ')}), ${wrong} wrongly named, ${elsewhere} named otherwise by the colour from afar, ${twice} places differ on a second making`);
}

const E = load(path.join(SF, '..', 'engine.ts'));
const themes = load(path.join(SF, '..', '..', 'ui', 'themes.ts'));
const palette = {};
// (The engine's own dyes, all a visitor's page hands the sky.)
for (const [name, hex] of Object.entries(themes.DYES)) { const key = name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`); if (E.DYES.includes(key)) palette[key] = E.pixelFromHex(hex); }
const DYE = ['mint', 'light-blue', 'salmon', 'tangerine', 'ash', 'orchid', 'daffodil', 'coral'];
const HEAT = ['salmon', 'tangerine', 'daffodil', 'vellum', 'white', 'light-blue'];
const inkOf = ({ b, sun }) => ({ world: palette[DYE[Math.floor(systems[b.system].planets[b.planet].tone * 8) % 8]], sun: palette[HEAT[Math.min(5, Math.floor(sun.heat * 6))]] });

/* ------------------------------------------------------------------ OTHERS */
if (ask('OTHERS')) {
  const pinned = JSON.parse(fs.readFileSync(path.join(__dirname, 'terrain-others.json'), 'utf8'));
  const now = require('./eye-digest.cjs').digest(undefined, 3, load);
  const off = Object.keys({ ...pinned.worlds, ...now.worlds }).filter((k) => pinned.worlds[k] !== now.worlds[k]);
  claim('OTHERS', off.length === 0 && now.facts === pinned.facts && now.counted === pinned.counted, `${now.counted} other bodies' facts and ${Object.keys(now.worlds).length} worlds' ground, tiles and frames as main has them${off.length ? ` but for ${off.join(', ')}` : ''}`);
}

/* ------------------------------------------------------------------ TILT */
if (ask('TILT')) {
  let plates = 0;
  let leaning = 0;
  let least = Infinity;
  for (const { w } of mine) {
    // Which plate each place is on: the lift and lean are the plate's, so places are sorted by the nearest TORN middle (shattered.ts `tear`).
    const S = load(at('terrain/shattered.ts'));
    const dot = new Float64Array(w.plateCount);
    const on = Array.from({ length: w.plateCount }, () => []);
    for (let n = 0; n < COUNT; n += 2) {
      const p = placeAt(n);
      for (let k = 0; k < w.plateCount; k += 1) dot[k] = p[0] * w.plates[k * 3] + p[1] * w.plates[k * 3 + 1] + p[2] * w.plates[k * 3 + 2];
      S.tear(w, dot, p[0], p[1], p[2], 0.05, 0.1, false);
      let best = 0;
      for (let k = 1; k < w.plateCount; k += 1) if (dot[k] > dot[best]) best = k;
      on[best].push(p);
    }
    const big = on.map((l) => l.length).sort((x, y) => y - x);
    least = Math.min(least, big[0] / Math.max(1, big[Math.floor(big.length * 0.8)]));
    for (const l of on) {
      if (l.length < 60) continue;
      plates += 1;
      // The plane that fits its ground best (least squares over x, y, z): how much higher its high side is than its low one.
      const m = [0, 1, 2].map((c) => l.reduce((s, p) => s + p[c], 0) / l.length);
      const hs = l.map((p) => T.sample(w, ...p, 0.05, false));
      const mh = hs.reduce((s, h) => s + h, 0) / hs.length;
      const g = [0, 0, 0];
      for (let it = 0; it < 400; it += 1) {
        const d = [0, 0, 0];
        l.forEach((p, n) => { const e = hs[n] - mh - g[0] * (p[0] - m[0]) - g[1] * (p[1] - m[1]) - g[2] * (p[2] - m[2]); for (let c = 0; c < 3; c += 1) d[c] += e * (p[c] - m[c]); });
        const reach = l.reduce((s, p) => s + (p[0] - m[0]) ** 2 + (p[1] - m[1]) ** 2 + (p[2] - m[2]) ** 2, 0);
        for (let c = 0; c < 3; c += 1) g[c] += (1.5 * d[c]) / reach;
      }
      const lean = l.map((p) => g[0] * p[0] + g[1] * p[1] + g[2] * p[2]);
      if (Math.max(...lean) - Math.min(...lean) > 1) leaning += 1;
    }
  }
  claim('TILT', leaning / plates > 0.85 && least > 2.2, `${leaning} of ${plates} plates climb, from one side to the other, by more than a tall peak of another world stands; the biggest plate of a world is ${least.toFixed(1)} times its fifth smallest or more`);
}

if (ask('TORN')) {
  const S = load(at('terrain/shattered.ts'));
  const pairs = new Map();
  for (const { w, b } of mine) {
    const dot = new Float64Array(w.plateCount);
    for (let n = 0; n < COUNT; n += 1) {
      const p = placeAt(n);
      for (let k = 0; k < w.plateCount; k += 1) dot[k] = p[0] * w.plates[k * 3] + p[1] * w.plates[k * 3 + 1] + p[2] * w.plates[k * 3 + 2];
      S.tear(w, dot, p[0], p[1], p[2], 0.02, 0.1, false);
      const [i, j] = [...dot.keys()].sort((x, y) => dot[y] - dot[x]);
      if (dot[i] - dot[j] > 0.02) continue;
      const key = `${b.id} ${Math.min(i, j)}-${Math.max(i, j)}`;
      const got = pairs.get(key) ?? [0, S.apartOf(w, i, j)];
      got[0] += 1;
      pairs.set(key, got);
    }
  }
  // (An edge of a few places is a corner, not a line.)
  const long = [...pairs].filter(([, [n]]) => n >= 8).sort((x, y) => x[1][1] - y[1][1]);
  claim('TORN', long.length > 400 && long[0][1][1] > 0.45, `${long.length} edges; the two plates least unlike in how they tear (${long[0][0]}) are ${long[0][1][1].toFixed(2)} apart, of 2`);
}

if (ask('JUMP')) {
  // (From where the ground starts to stand up in front of the camera, down: tile levels 6 and finer.)
  let worst = 0;
  const all = [];
  for (const { w } of mine) for (let n = 0; n < COUNT; n += 11) for (let level = 6; level < 13; level += 1) {
    const f = 2 / (1 << level) / 16;
    const d = Math.abs(Math.max(0, T.sample(w, ...placeAt(n), f, false)) - Math.max(0, T.sample(w, ...placeAt(n), f / 2, false)));
    all.push(d);
    worst = Math.max(worst, d);
  }
  all.sort((a, b) => a - b);
  claim('JUMP', worst < 0.25 && all[Math.floor(all.length * 0.99)] < 0.03, `from one tile level to the next, close in, a place moves by ${all[Math.floor(all.length * 0.99)].toFixed(3)} at the 99th of 100 and ${worst.toFixed(3)} at worst (a tall peak on other worlds is 1)`);
}
if (ask('CUT')) {
  const G = load(at('terrain/globe.ts'));
  let [views, cut] = [0, 0];
  for (const m of mine.slice(0, 7)) {
    const ts = Object.assign(T.makeTerrainState(), { riversOff: true });
    let spots = 0;
    for (let n = 5; n < COUNT && spots < 9; n += 37) {
      const p = placeAt(n);
      const h = T.sample(m.w, ...p, 0.004, true);
      const g = [P.OUT[1], P.OUT[2], P.OUT[3]];
      if (h < 0.02 || Math.hypot(...g) < 14) continue;
      spots += 1;
      for (const way of [g, g.map((v) => -v), [p[1] * g[2] - p[2] * g[1], p[2] * g[0] - p[0] * g[2], p[0] * g[1] - p[1] * g[0]]]) {
        const l = Math.hypot(...way);
        const back = p.map((c, i) => c - (way[i] / l) * 0.006);
        const q = Math.hypot(...back);
        const cam = T.makeCamera(back[0] / q, back[1] / q, back[2] / q, way[0] / l, way[1] / l, way[2] / l, 1.003, 0.00005);
        cam.user = 0;
        for (let f = 0; f < 240; f += 1) T.cameraStep(cam, 1 / 60, 0.5);
        const camera = T.cameraBasis(cam, { px: 0, py: 0, pz: 0, rx: 0, ry: 0, rz: 0, dx: 0, dy: 0, dz: 0, fx: 0, fy: 0, fz: 0 });
        const px = new Uint32Array(152 * 100);
        const ink = inkOf(m);
        for (let f = 0; f < 60; f += 1) if (T.terrainDraw(ts, m.w, px, 152, 100, { cx: 76, cy: 50, r: 50, away: Infinity, lx: -0.8, ly: 0.2, lz: 0.5, spin: 0, tilt: 0, frame: [1, 0, 0, 0, 1, 0, 0, 0, 1], camera, fovHalf: 0.5, colour: ink.world, sun: ink.sun, airHeight: 0.02, palette, clock: 50, manmade: false, weather: null, bakeMs: 1e6 }).wanted === 0) break;
        const got = G.rayLast();
        if (got === null) continue;
        views += 1;
        const top = Array.from(got.grid.top.subarray(0, got.us.length), (v) => Math.max(-1.2, Math.min(1.2, v)));
        if (top.some((v, i) => i > 0 && Math.abs(v - top[i - 1]) > 0.5)) cut += 1;
      }
    }
  }
  claim('CUT', views > 150 && cut === 0, `${cut} of ${views} views from the steepest places are cut down the screen`);
}
if (ask('SCARP')) {
  // Each edge between two plates, over the band beside it on the high side and the low: the mean of the ground's slope there, straight across it.
  const S = load(at('terrain/shattered.ts'));
  let [edges, scarps] = [0, 0];
  let hills = 0;
  for (const { w } of mine) {
    const dot = new Float64Array(w.plateCount);
    const band = new Map();
    for (let n = 0; n < COUNT; n += 1) {
      const p = placeAt(n);
      for (let k = 0; k < w.plateCount; k += 1) dot[k] = p[0] * w.plates[k * 3] + p[1] * w.plates[k * 3 + 1] + p[2] * w.plates[k * 3 + 2];
      S.tear(w, dot, p[0], p[1], p[2], 0.02, 0.1, false);
      const [i, j] = [...dot.keys()].sort((x, y) => dot[y] - dot[x]);
      if (dot[i] - dot[j] > 0.03 || T.sample(w, ...p, 0.012, true) < 0) continue;
      const [a, b] = [Math.min(i, j), Math.max(i, j)];
      const across = [0, 1, 2].map((c) => w.plates[a * 3 + c] - w.plates[b * 3 + c]);
      const out = across[0] * p[0] + across[1] * p[1] + across[2] * p[2];
      const u = across.map((v, c) => v - out * p[c]);
      const got = band.get(a * 99 + b) ?? [0, 0, 0];
      const turn = ((P.OUT[1] * u[0] + P.OUT[2] * u[1] + P.OUT[3] * u[2]) / Math.hypot(...u)) * P.RELIEF * 28;
      got[0] += 1;
      got[1] += turn;
      got[2] += Math.abs(turn);
      band.set(a * 99 + b, got);
    }
    for (const [n, sum, size] of band.values()) if (n >= 15) { edges += 1; hills += Math.abs(sum) / size; if (Math.abs(sum / n) > 0.12) scarps += 1; }
  }
  claim('SCARP', edges > 200 && scarps / edges > 0.6, `along ${scarps} of ${edges} edges with land by them the ground turns the light one way by 7 degrees or more on the whole; ${Math.round((hills / edges) * 100)}% of all the turning there is that one way (a seam is a trench: its two walls cancel)`);
}
if (ask('QUIET')) {
  let [most, light] = [0, 0];
  for (const m of mine) {
    const pal = RE.fourInks(m.w, PA.huedPaletteOf(m.w, palette, inkOf(m)), HU.hueOf(m.w), RE.kindsOn(m.w), palette, palette.white);
    for (const b of [B.ROCK, B.BASALT]) for (const half of [0, T.BIOMES]) {
      const c = pal[(b + half) * T.TONES + 2];
      const v = [c & 255, (c >>> 8) & 255, (c >>> 16) & 255];
      most = Math.max(most, Math.max(...v) - Math.min(...v));
      light = Math.max(light, 0.3 * v[0] + 0.59 * v[1] + 0.11 * v[2]);
    }
  }
  claim('QUIET', most < 70 && light < 110, `its rock is ${Math.round(light)} of 255 light at most by its middle tone, and ${Math.round(most)} of 255 from grey at most`);
}
if (ask('WHITE')) {
  let white = 0;
  for (const { w } of mine) for (let n = 0; n < COUNT; n += 1) { const { biome } = ground(w, placeAt(n)); if (biome === B.SNOW || biome === B.ICE) white += 1; }
  claim('WHITE', white === 0, `${white} places of snow or land ice on all of them`);
}
if (ask('LINES')) {
  let tiles = 0;
  let lines = 0;
  const N = T.TILE;
  const hot = (v) => v === B.LAVA || v === B.RUST;
  for (const { w } of mine) {
    const wt = T.makeWorldTiles(w, true);
    for (let level = 0; level <= 2; level += 1) for (let face = 0; face < 6; face += 1) for (let i = 0; i < 1 << level; i += 1) for (let j = 0; j < 1 << level; j += 1) for (let n = 0; n < 12; n += 1) {
      if (T.finest(wt, face, -1 + ((i + 0.5) * 2) / (1 << level), -1 + ((j + 0.5) * 2) / (1 << level), level, 1).level >= level) break;
      T.bakeSome(wt, 0, 1e9, () => 0, 1);
    }
    const walk = (t) => {
      tiles += 1;
      for (const across of [true, false]) for (let r = 0; r < N; r += 1) {
        const line = (o) => (o < 0 || o >= N ? [] : Array.from({ length: N }, (_, s) => hot(t.biome[across ? o * N + s : s * N + o])));
        const beside = [...line(r - 2), ...line(r + 2)].filter(Boolean).length;
        let [run, most] = [0, 0];
        for (const v of line(r)) { run = v ? run + 1 : 0; most = Math.max(most, run); }
        if (most === N && beside < 9) lines += 1;
      }
      for (const c of t.children) if (c !== null) walk(c);
    };
    for (const r of wt.roots) walk(r);
  }
  claim('LINES', tiles > 2000 && lines <= 6, `${lines} ruler-straight stretches of seam on ${tiles} tiles`);
}

/* ------------------------------------------------------------------ ROUGH, SEAMS, DRY, SAME */
const slopes = (w) => { const s = []; for (let n = 0; n < COUNT; n += 3) { const g = ground(w, placeAt(n)); if (g.h > 0) s.push(g.s / 3); } return s; };
if (ask('ROUGH')) {
  const all = temperate.flatMap(slopes).sort((a, b) => a - b);
  const flat = all[Math.floor(all.length / 2)];
  const share = (w) => { const s = slopes(w); return s.filter((v) => v < flat).length / s.length; };
  const mean = mine.reduce((s, m) => s + share(m.w), 0) / mine.length;
  const most = Math.max(...mine.map((m) => share(m.w)));
  claim('ROUGH', mean < 0.4 && most < 0.5, `ground as flat as the flatter half of the temperate worlds': ${Math.round(mean * 100)}% of the land here, ${Math.round(most * 100)}% at most`);
}
if (ask('SEAMS')) {
  let astray = 0;
  let least = Infinity;
  let met = 0;
  for (const { w } of mine) {
    let lava = 0;
    for (let n = 0; n < COUNT; n += 1) {
      const g = ground(w, placeAt(n));
      if (g.meets > 0 && g.edge < SHATTER.lava * 1.5) met += 1;
      if (g.biome !== B.LAVA) continue;
      lava += 1;
      if (g.meets > 0 || g.edge > SHATTER.lava * 1.5) astray += 1;
    }
    least = Math.min(least, lava);
  }
  claim('SEAMS', astray === 0 && least >= 30 && met > 100, `lava at ${least} of ${COUNT} places or more on every world, ${astray} of it off the middle of a parting edge (${met} places on edges that meet, none glowing)`);
}
if (ask('DRY')) {
  let wet = 0;
  let water = 0;
  let sea = 0;
  let above = 0;
  let sunk = 0;
  for (const { w } of mine) {
    for (let n = 0; n < COUNT; n += 1) { const g = ground(w, placeAt(n)); if (T.isSea(g.biome)) { sea += 1; if (g.h >= 0) above += 1; if (g.meets < 0 && g.edge < SHATTER.lava * 0.5) wet += 1; } if (g.biome === B.LAVA) { const c = ground(w, placeAt(n), 0.0005); if (c.biome === B.LAVA && c.h < 0) sunk += 1; } }
  }
  for (const { w } of mine.slice(0, 4)) {
    const wt = T.makeWorldTiles(w, true);
    for (let n = 0; n < 60 && !wt.rivers.baked; n += 1) T.bakeRiversSome(wt.rivers, Infinity);
    for (const [face, a, b] of [[0, 0.1, 0.1], [1, -0.4, 0.3], [2, 0.5, -0.2], [3, 0, 0], [4, 0.3, 0.6], [5, -0.6, -0.1]]) {
      let t = null;
      for (let n = 0; n < 20; n += 1) { t = T.finest(wt, face, a, b, 3, 1); if (t.level >= 3) break; T.bakeSome(wt, 0, 1e9, () => 0, 1); }
    }
    const P3 = new Float64Array(3);
    const walk = (t) => {
      for (let k = 0; k < t.biome.length; k += 1) if (T.isSea(t.biome[k])) { const n = T.TILE - 1; T.facePoint(t.face, t.a0 + ((k % T.TILE) / n) * t.side, t.b0 + (Math.floor(k / T.TILE) / n) * t.side, P3); if (t.height[k] > 0.0001) water += 1; }
      for (const c of t.children) if (c !== null) walk(c);
    };
    for (const r of wt.roots) walk(r);
  }
  claim('DRY', sunk === 0 && wet === 0 && water === 0 && above === 0 && sea > 1000, `${wet} places of water on a seam and ${sunk} of its lava under the sea's level, ${water} of river or lake above the sea on four worlds' tiles, ${above} of the ${sea} places of sea over its level`);
}
if (ask('SAME')) {
  // (The seams' own ground is left out: from orbit a seam is drawn a dot wide at least, `seenEdge`.)
  const seam = new Set([B.LAVA, B.RUST]);
  let least = 1;
  let shift = 0;
  for (const { w } of mine) {
    let [same, all] = [0, 0];
    for (let n = 0; n < COUNT; n += 7) {
      const [far, close] = [ground(w, placeAt(n), 0.015), ground(w, placeAt(n), 0.00005)];
      if (seam.has(far.biome) || seam.has(close.biome)) continue;
      all += 1;
      if (T.isSea(far.biome) === T.isSea(close.biome) && (T.isSea(far.biome) || far.biome === close.biome)) same += 1;
      shift = Math.max(shift, Math.abs(Math.max(0, far.h) - Math.max(0, close.h)));
    }
    least = Math.min(least, same / all);
  }
  claim('SAME', least > 0.85, `the same ground from orbit and from close to at ${Math.round(least * 100)}% of places or more; the furthest any place's height is off, seen from orbit: ${shift.toFixed(2)}`);
}

/* ------------------------------------------------------------------ WHOLE */
if (ask('WHOLE')) {
  const off = { edge: [0, 0], seam: [0, 0], broken: [0, 0], inside: [0, 0] };
  for (const { w: made } of mine.slice(0, 6)) {
    // (Its planes, its hills' erosion and its ranges' weights off: their slopes are held still on every world, planet.ts, and would hide what is asked here.)
    const w = { ...made, eight: false, erosion: 0, rangeAmp: Number(process.env.SHATTER_RANGES ?? 0) * made.rangeAmp };
    for (let n = 0; n < COUNT; n += 1) {
      const p = placeAt(n);
      const fp = 0.004;
      T.sample(w, ...p, fp, true);
      const [edge, meets] = [P.OUT[4], P.OUT[5]];
      const where = edge < 0.0025 ? 'edge' : meets < 0 && edge < 0.012 ? 'seam' : edge < 0.08 ? 'broken' : 'inside';
      if (where !== 'edge' && where !== 'seam' && n % 6 !== 0) continue;
      const said = [P.OUT[1], P.OUT[2], P.OUT[3]];
      const u = [p[1] - p[2], p[2] - p[0], p[0] - p[1]];
      const l0 = Math.hypot(...u);
      if (l0 < 0.2) continue;
      const slope = (said[0] * u[0] + said[1] * u[1] + said[2] * u[2]) / l0;
      const go = (s) => { const q = p.map((v, i) => v + (u[i] / l0) * s); const l = Math.hypot(...q); return T.sample(w, q[0] / l, q[1] / l, q[2] / l, fp, false); };
      const real = (go(2e-6) - go(-2e-6)) / 4e-6;
      const size = Math.hypot(...said);
      off[where][1] += 1;
      if (Math.abs(real - slope) > 0.01 + 0.03 * size) off[where][0] += 1;
    }
  }
  const worst = Math.max(...Object.values(off).map(([a, all]) => a / all));
  claim('WHOLE', worst < 0.02 && Object.values(off).every(([, all]) => all > 60), `slopes not the height's own: ${Object.entries(off).map(([k, [a, all]]) => `${a} of ${all} ${k}`).join(', ')}`);
}

/* ------------------------------------------------------------------ NIGHT, AFAR */
const disc = (m, night) => {
  const px = new Uint32Array(200 * 200);
  const ts = Object.assign(T.makeTerrainState(), { riversOff: true });
  const ink = inkOf(m);
  for (let n = 0; n < 60; n += 1) { px.fill(0); if (T.terrainDraw(ts, m.w, px, 200, 200, { cx: 100, cy: 100, r: 92, away: 6, lx: 0, ly: 0, lz: night ? 1 : -1, spin: 0.9, tilt: 0.2, colour: ink.world, sun: ink.sun, airHeight: 0.02, palette, clock: 50, manmade: false, weather: null, bakeMs: 1e6 }).wanted === 0) break; }
  return px;
};
const warm = (c) => (c & 255) > 150 && (c & 255) > ((c >>> 16) & 255) * 1.8 && (c & 255) > ((c >>> 8) & 255) * 1.2;
if (ask('NIGHT')) {
  let least = Infinity;
  let other = 0;
  // (On the ball: outside its edge its air is lit from behind, by ONE LIGHT (terrain/one-light.ts) brightly.)
  const onBall = (i) => (i % 200 - 99.5) ** 2 + (Math.floor(i / 200) - 99.5) ** 2 < 91 ** 2;
  for (const m of mine) { let n = 0; for (const [i, c] of disc(m, true).entries()) if (!onBall(i)) continue; else if (warm(c)) n += 1; else if (Math.max(c & 255, (c >>> 8) & 255, (c >>> 16) & 255) > 130) other += 1; least = Math.min(least, n); }
  claim('NIGHT', least >= 60 && other < 40, `${least} cells or more glow lava's own orange on the dark side of every one, from orbit, and ${other} on all of them glow any other colour`);
}
if (ask('WHOLE1')) {
  let [held, all, least] = [0, 0, 1];
  for (const m of mine) {
    const px = disc(m, true);
    const lit = Array.from(px, warm);
    const seenAt = new Uint8Array(lit.length);
    let [long, sum] = [0, 0];
    for (let n = 0; n < lit.length; n += 1) {
      if (!lit[n] || seenAt[n]) continue;
      const run = [n];
      seenAt[n] = 1;
      let [x0, x1, y0, y1] = [999, 0, 999, 0];
      for (let q = 0; q < run.length; q += 1) {
        const [x, y] = [run[q] % 200, Math.floor(run[q] / 200)];
        [x0, x1, y0, y1] = [Math.min(x0, x), Math.max(x1, x), Math.min(y0, y), Math.max(y1, y)];
        // (A gap of one dot at the limb, where the ground is seen edge on, is no break.)
        for (let dy = -2; dy <= 2; dy += 1) for (let dx = -2; dx <= 2; dx += 1) { const to = (y + dy) * 200 + x + dx; if (x + dx >= 0 && x + dx < 200 && y + dy >= 0 && y + dy < 200 && lit[to] && !seenAt[to]) { seenAt[to] = 1; run.push(to); } }
      }
      sum += run.length;
      // (Long: as long as a third of the globe's own radius.)
      if (Math.hypot(x1 - x0, y1 - y0) > 30) long += run.length;
    }
    held += long;
    all += sum;
    least = Math.min(least, long / sum);
  }
  claim('WHOLE1', held / all > 0.86 && least > 0.65, `${Math.round((held / all) * 100)}% of the glow on the drawn globes is in unbroken lines longer than a third of the radius, ${Math.round(least * 100)}% on the least of them`);
}
if (ask('AFAR')) {
  const far = [];
  let grey = 0;
  for (const m of mine) {
    const ink = inkOf(m);
    const dot = TC.faceInk('shattered', palette, ink.world, ink.sun, P.hueWorldOf(m.b, m.sun));
    // The mean of its rock by day (its seams aside).
    const sum = [0, 0, 0];
    const pal = RE.fourInks(m.w, PA.huedPaletteOf(m.w, palette, ink), HU.hueOf(m.w), RE.kindsOn(m.w), palette, palette.white);
    for (let n = 0; n < COUNT; n += 9) { const p = placeAt(n); const g = ground(m.w, p); if (g.h < 0 || g.biome === B.LAVA || g.biome === B.RUST) continue; const k = HU.shareAt(HU.hueOf(m.w), g.h, 0.5); for (const [half, part] of [[0, 1 - k], [T.BIOMES, k]]) { const c = pal[(g.biome + half) * T.TONES + 2]; sum[0] += (c & 255) * part; sum[1] += ((c >>> 8) & 255) * part; sum[2] += ((c >>> 16) & 255) * part; } }
    const top = Math.max(...sum);
    // (Grey rock has no hue to be near: its dot keeps the world's own ink, by true-colour.ts's own rule, GREY_LAND.)
    if (top - Math.min(...sum) < 0.06 * top) { grey += 1; continue; }
    far.push(HU.huesApart(dot, E.pixel(...sum.map((v) => Math.round((v / top) * 255)))));
  }
  far.sort((a, b) => a - b);
  claim('AFAR', far[Math.floor(far.length / 2)] < 25 && far[far.length - 1] < 60 && grey <= 5, `${grey} of them bare grey; on the others its dot is ${Math.round(far[Math.floor(far.length / 2)])} degrees of hue from its land by day at the middle world, ${Math.round(far[far.length - 1])} at the furthest`);
}

/* ------------------------------------------------------------------ WORDS */
if (ask('WORDS')) {
  const CD = load(CARD);
  const said = [];
  for (let k = 0; k < systems.length; k += 1) { const s = CD.makeEditState(systems, list, k, 0); for (const b of s.bodies) if (/SHATTERED WORLD/.test(CD.cardOf(s, b.id).line)) said.push(b.id); }
  const { b } = mine[0];
  const s = CD.makeEditState(systems, list, b.system, 0);
  const airless = CD.applyEdit(s, b.id, 'air', 0);
  const far = CD.applyEdit(s, b.id, 'distance', CD.rowsOf(s, b.id).find((row) => row.key === 'distance').value * 3);
  const line = (x) => CD.cardOf(x, b.id).line;
  const ok = said.sort().join() === mine.map((m) => m.b.id).sort().join() && !/SHATTERED/.test(line(airless)) && !/SHATTERED/.test(line(far)) && /^SHATTERED WORLD/.test(line(CD.reset(airless)));
  claim('WORDS', ok, `the card says "${line(s)}" on ${said.length} worlds, those very ones; "${line(airless)}" with its air gone, "${line(far)}" three times further out; RESET: "${line(CD.reset(airless))}"`);
}
console.log(failed === 0 ? 'check-terrain-shattered: all claims held' : `check-terrain-shattered: ${failed} claim(s) failed`);
process.exit(failed === 0 ? 0 : 1);
