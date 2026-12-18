// The look of round eight's ground (terrain/finish.ts, R8.on; coordinator-1218, 2026-12-18): what a visitor sees must be the old
// ground's rivers, streams and light, with only the planes new. Written because the two old checks (check-starfield-terrain,
// check-starfield-ground) judge TODAY's noise ground and pin R8 off; these claims judge the ground that ships.
//   RIVERS   on a temperate, an ice and a desert world, round eight ON, every sample of a tile near its greatest rivers that the
//            river map says is water (not on bare rock: round eight draws none there, a named choice) comes out as water
//            (frozen on the ice world), and so for the small streams at close range: 99% or more of them
//   COAST    round eight keeps the continents: land or sea is the same on the round-eight world and on the noise world at 90% or
//            more of 20000 points of a temperate, an ice and a desert world. (Measured 95, 92 and 98%. Its rivers are NOT claimed to
//            stay where they are: the river map is made on the finished ground, so a river runs where the new ground leads it, about
//            a third of the old river cells.)
//   SLOPES   the same ground by the same light from the camera's left and from its right: on a temperate and an airless world, in
//            each of the three near views, 3% or more of the pixels brighter by one and 3% or more brighter by the other
// Run: npm run checks -- --names check-terrain-r8-look.cjs   (or: node Temp/check-terrain-r8-look.cjs; R8LOOK_MEASURE=1 prints and fails nothing)
// Plants (R8LOOK_PLANT=1..5, each must turn a claim red): 1 snow and ice draw no frozen channel again; 2 round eight draws no river;
// 3 round eight draws no stream; 4 round eight's slope is flat (no light on it); 5 the coast is read against another world.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const PLANT = Number(process.env.R8LOOK_PLANT ?? 0);
const TILES_TS = path.join(__dirname, '..', 'app', 'lib', 'backdrops', 'starfieldplus', 'terrain', 'tiles.ts');
if (PLANT >= 1 && PLANT <= 4) {
  let text = fs.readFileSync(TILES_TS, 'utf8').replace(/\r\n/g, '\n');
  const swap = (from, to) => {
    if (!text.includes(from)) throw new Error(`plant ${PLANT}: the text to plant on is gone: ${from.slice(0, 60)}`);
    text = text.replace(from, to);
  };
  if (PLANT === 1) swap('const BARE = new Set<number>([BIOME.ROCK]);', 'const BARE = new Set<number>([BIOME.SNOW, BIOME.ICE, BIOME.ROCK]);');
  if (PLANT === 2) swap('!(w.eight && RO.lake <= 0.5 && BARE.has(t.biome[k]))', '!(w.eight && RO.lake <= 0.5)');
  if (PLANT === 3) swap('SO.river > jitter && !(net.world.eight && BARE.has(biome))', 'SO.river > jitter && !net.world.eight');
  if (PLANT === 4) {
    swap('t.slope[k * 3] = OUT[1];\n      t.slope[k * 3 + 1] = OUT[2];\n      t.slope[k * 3 + 2] = OUT[3];\n      if (w.eight) {\n        t.raw[k * 3] = RAW[0];\n        t.raw[k * 3 + 1] = RAW[1];\n        t.raw[k * 3 + 2] = RAW[2];', 't.slope[k * 3] = w.eight ? 0 : OUT[1];\n      t.slope[k * 3 + 1] = w.eight ? 0 : OUT[2];\n      t.slope[k * 3 + 2] = w.eight ? 0 : OUT[3];\n      if (w.eight) {\n        t.raw[k * 3] = 0;\n        t.raw[k * 3 + 1] = 0;\n        t.raw[k * 3 + 2] = 0;');
  }
  const planted = path.join(os.tmpdir(), `r8look-plant-${PLANT}-tiles.ts`);
  fs.writeFileSync(planted, text);
  process.env.TILES_SRC = planted;
}
const D = require('./terrain-bake2/drive.cjs');
const { T, W, H, palette } = D;
const MEASURE = process.env.R8LOOK_MEASURE === '1';
let failed = 0;
const claim = (name, ok, text) => {
  console.log(`${ok || MEASURE ? 'ok  ' : 'FAIL'} ${name.padEnd(7)} ${text}`);
  if (!ok && !MEASURE) failed += 1;
};

// ------------------------------------------------------------------------------------------------- RIVERS and COAST
const so = T.makeSubOut();
const ro = T.makeRiverOut();
const P = new Float64Array(3);
const pts = T.fibonacci(40000);
const small = { cx: 40, cy: 40, r: 30, away: Infinity, spin: 0, tilt: 0, lx: 0, ly: 0, lz: 1, colour: palette['light-blue'], sun: palette.flavine, airHeight: 0.04, palette, clock: 100, fovHalf: 0.5, camera: { px: 0, py: 0, pz: 3, rx: 1, ry: 0, rz: 0, dx: 0, dy: 1, dz: 0, fx: 0, fy: 0, fz: -1 }, bakeMs: 1e6, weather: { rows: 16, cols: 32, sunAt: 0, cloud: new Float32Array(512), storm: new Float32Array(512) }, frame: [1, 0, 0, 0, 1, 0, 0, 0, 1] };
const tileAt = (ts, w, x, y, z, level) => {
  T.terrainDraw(ts, w, new Uint32Array(80 * 80), 80, 80, small);
  const wt = ts.seen.get(w.key).tiles;
  T.faceOf(x, y, z);
  const [face, a, b] = T.FA;
  let t = null;
  for (let n = 0; n < 300; n += 1) {
    t = T.finest(wt, face, a, b, level, 1);
    if (t.level >= level) break;
    T.bakeSome(wt, 0, 1e9, () => 0, 1);
  }
  return t;
};
D.TL.bakeHand.start = null;
const ROCK = T.BIOME.ROCK;
/** Samples the river map (net) says are water in tiles at `spots`, level `level`, and how many the baked tile draws as water. */
function tally(w, net, spots, level) {
  const g = { reading: 0, drawn: 0, dryOnRock: 0 };
  for (const [x, y, z] of spots) {
    const a = tileAt(Object.assign(T.makeTerrainState(), { riversAtOnce: true }), w, x, y, z, level);
    const dry = tileAt(Object.assign(T.makeTerrainState(), { riversOff: true }), w, x, y, z, level);
    for (let k = 0; k < T.TILE * T.TILE; k += 1) {
      if (T.isSea(dry.biome[k])) continue;
      const pa = a.a0 + ((k % T.TILE) / (T.TILE - 1)) * a.side;
      const pb = a.b0 + (Math.floor(k / T.TILE) / (T.TILE - 1)) * a.side;
      T.facePoint(a.face, pa, pb, P);
      const fp = T.footprintAt(level, pa, pb);
      T.riverAt(net, P[0], P[1], P[2], fp, ro);
      const inRiver = ro.river > 0 || ro.lake > 0.5;
      T.subriverAt(net, P[0], P[1], P[2], fp, so);
      const reads = level >= 12 ? so.river > 0.97 && !inRiver : ro.river > 0.97 && ro.lake <= 0.5;
      if (!reads || Math.hypot(dry.slope[k * 3], dry.slope[k * 3 + 1], dry.slope[k * 3 + 2]) > 80) continue;
      if (dry.biome[k] === ROCK) {
        g.dryOnRock += 1;
        continue;
      }
      g.reading += 1;
      if (T.isSea(a.biome[k])) g.drawn += 1;
    }
  }
  return g;
}
function spotsOf(net, count) {
  const streams = [];
  for (let n = 0; n < 40000 && streams.length < count; n += 1) {
    const [x, y, z] = [pts[n * 3], pts[n * 3 + 1], pts[n * 3 + 2]];
    T.subriverAt(net, x, y, z, 3e-5, so);
    if (so.river >= 0.9) streams.push([x, y, z]);
  }
  const cells = [];
  for (let c = 0; c < net.cells; c += 1) if (net.height[c] >= 0.02) cells.push(c);
  cells.sort((p, q) => net.flow[q] - net.flow[p]);
  const rivers = [];
  for (const c of cells) {
    T.riverAt(net, net.P[c * 3], net.P[c * 3 + 1], net.P[c * 3 + 2], 1e-4, ro);
    if (ro.river > 0.5 && rivers.every((s) => Math.hypot(s[0] - net.P[c * 3], s[1] - net.P[c * 3 + 1], s[2] - net.P[c * 3 + 2]) > 0.05)) rivers.push([net.P[c * 3], net.P[c * 3 + 1], net.P[c * 3 + 2]]);
    if (rivers.length >= count) break;
  }
  return { streams, rivers };
}
const MIN_SAMPLES = 100;
for (const kind of ['temperate', 'ice', 'desert']) {
  const on = D.worldsOf([kind], 1, true)[0];
  const off = D.worldsOf([kind], 1, false)[0];
  const net = T.makeRivers(on);
  T.bakeRiversSome(net, Infinity);
  const { streams, rivers } = spotsOf(net, 6);
  for (const [label, spots, level] of [['rivers', rivers, 9], ['streams', streams, 12]]) {
    const g = tally(on, net, spots, level);
    const share = g.reading === 0 ? 0 : g.drawn / g.reading;
    claim('RIVERS', g.reading >= MIN_SAMPLES && share >= 0.99, `${kind} world, round eight on, ${label} close in: ${g.drawn} of ${g.reading} water samples the map says are drawn as water (${(100 * share).toFixed(1)}%; ${g.dryOnRock} on bare rock left out; wanted at least ${MIN_SAMPLES} and 99%)`);
  }
  // COAST: round eight moves some of a world's ground (its planes and brushes), but not its continents: land stays land
  const other = PLANT === 5 ? D.worldsOf([kind], 2, false)[1] : off;
  const marks = T.fibonacci(20000);
  let agree = 0;
  for (let n = 0; n < 20000; n += 1) {
    const [x, y, z] = [marks[n * 3], marks[n * 3 + 1], marks[n * 3 + 2]];
    if (T.sample(on, x, y, z, 0.005, false) >= 0 === T.sample(other, x, y, z, 0.005, false) >= 0) agree += 1;
  }
  claim('COAST', agree / 200 >= 90, `${kind} world: land or sea is the same on the round-eight world and the noise world at ${(agree / 200).toFixed(1)}% of 20000 points (wanted 90%)`);
}

// ------------------------------------------------------------------------------------------------- SLOPES
const FOV = 0.5;
const IDENTITY = [1, 0, 0, 0, 1, 0, 0, 0, 1];
const CALM = small.weather;
const TINTS = { temperate: 'light-blue', airless: 'orchid' };
const VIEWS = [['range', 1.01], ['range', 1.004], ['valley', 1.004]];
function basisAt(g, n, away) {
  const nl = Math.hypot(...n);
  const q = g.map((v, i) => v - (n[i] / nl) * 2 * (away - 1));
  const ql = Math.hypot(...q);
  const cam = T.makeCamera(q[0] / ql, q[1] / ql, q[2] / ql, n[0] / nl, n[1] / nl, n[2] / nl, away, 0.00005);
  cam.user = 0;
  for (let f = 0; f < 240; f += 1) T.cameraStep(cam, 1 / 60, FOV);
  cam.user = 0;
  return T.cameraBasis(cam, { px: 0, py: 0, pz: 0, rx: 0, ry: 0, rz: 0, dx: 0, dy: 0, dz: 0, fx: 0, fy: 0, fz: 0 });
}
function draw(w, basis, light) {
  const [a, b, c] = light;
  const l = [a * basis.rx + b * basis.dx + c * basis.fx, a * basis.ry + b * basis.dy + c * basis.fy, a * basis.rz + b * basis.dz + c * basis.fz];
  const ll = Math.hypot(...l);
  const ts = Object.assign(T.makeTerrainState(), { riversAtOnce: true });
  const px = new Uint32Array(W * H);
  const v = () => ({ cx: W / 2, cy: H / 2, r: H / 2, away: Infinity, lx: l[0] / ll, ly: l[1] / ll, lz: l[2] / ll, spin: 0.9, tilt: 0.2, colour: palette[TINTS[w.kind] ?? 'light-blue'], sun: palette.flavine, airHeight: 0.04, palette, clock: 100, fovHalf: FOV, camera: basis, bakeMs: 1e6, weather: CALM, frame: IDENTITY });
  for (let k = 0; k < 400; k += 1) {
    const s = T.terrainDraw(ts, w, px, W, H, v());
    if (s.wanted === 0 && s.baked === 0) break;
  }
  px.fill(0);
  T.terrainDraw(ts, w, px, W, H, v());
  return px;
}
const bright = (p) => Math.max(p & 255, (p >>> 8) & 255, (p >>> 16) & 255);
for (const kind of ['temperate', 'airless']) {
  const w = D.worldsOf([kind], 1, true)[0];
  for (const [spot, away] of VIEWS) {
    const S = D.SPOTS[spot];
    const basis = basisAt(S.p, S.heading, away);
    const left = draw(w, basis, [-0.9, -0.3, 0.3]);
    const right = draw(w, basis, [0.9, -0.3, 0.3]);
    let more = 0;
    let less = 0;
    let ground = 0;
    for (let i = Math.floor(H * 0.45) * W; i < W * H; i += 1) {
      ground += 1;
      const d = bright(left[i]) - bright(right[i]);
      if (d > 20) more += 1;
      else if (d < -20) less += 1;
    }
    claim('SLOPES', Math.min(more, less) >= ground * 0.03, `${kind} world, round eight on, ${spot} view at ${away}: from the left ${((100 * more) / ground).toFixed(1)}% of the ground brighter and ${((100 * less) / ground).toFixed(1)}% darker than from the right (wanted 3% each way)`);
  }
}
if (failed > 0) {
  console.log(`${failed} claim(s) failed`);
  process.exit(1);
}
console.log('check-terrain-r8-look: all claims held');
