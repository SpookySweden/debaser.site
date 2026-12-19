// The look of round eight's ground (terrain/finish.ts, R8.on; coordinator-1218, 2026-12-18): what a visitor sees under round eight, claimed in
// its own terms. Written because the three old checks (check-starfield-terrain, check-starfield-ground, check-terrain-subrivers) judge TODAY's
// noise ground and pin R8 off; these claims judge the ground that ships. Files it reads and plants on (named in full so checks:changed picks it
// up when one changes): app/lib/backdrops/starfieldplus/terrain/tiles.ts, finish.ts, rivers.ts, subrivers.ts, planet.ts, globe.ts.
// What round eight changes, said plainly: it rescales the hills and ranges (finish.ts scaleEight, applied in planet.ts after the sea level is set:
// hills 1.67x broader and 1.5x taller, ranges 0.65x as tall with ridges 1.4x finer: the round-four scale-up Luke asked for), and that moves the
// rivers, because they run down the new ground. Nothing here promises the old river places; COAST claims the continents, KEEPS the switch that
// brings today's rivers back.
//   AIMED    each plant's target text is still in its file (a plant that finds nothing would turn nothing red)
//   SHIPPED  the switch R8.rescale ships true: round eight's own scales
//   RIVERS   on a temperate, an ice and a desert world, round eight ON, every sample of a tile near its greatest rivers (level 9) and small
//            streams (level 12) that the river map says is water comes out as water (frozen on the ice world), 99% or more of at least 100;
//            the samples left out are counted: on bare rock (no water there: ROCK), and on snow and ice of a world that is not an ice world
//   (ROCK  the rule that no water is drawn on bare rock has nothing to be claimed on: over nine worlds the map never reads water on a cell of bare rock; the
//            check prints its count as `info ROCK`, and its guard is not proved here. Said in STATE.)
//   STEEP    no frozen water on a frozen face too steep to hold it (slope over 80): on three ice worlds, where the map reads water on steep high land (at least 10 samples seen; 139 measured)
//   DENSITY  the small streams do not crowd: on the quiet land of a temperate and an ice world, 0.01 radian patches at the 2e-5 footprint, up to
//            40 spread over the quiet land cells: the streams cover on average 1% to 10% of a patch, no patch over 30%, and the densest is no more
//            than a quarter above the noise ground's own densest (temperate 25.4% against 21.3%, ice 17.2% against 27.4%; the picture of the densest
//            patch off and on is I:\DEBASER\sessions\handovers\r8-streams-densest.png). A desert world has no quiet land with streams.
//   COAST    round eight keeps the continents: of today's sea at 20000 points, 80% or more is still sea, and of today's land, 80% or more still
//            land, on each of the three worlds (measured sea 97.6/95.2/85.9%, land 88.3/85.3/98.8%; another world gives about the share of sea or
//            land it has). Plain agreement could not fail on a desert whose sea is 4 to 16%.
//   KEEPS    with R8.rescale off (today's hills under round eight's planes) the river map keeps 90% or more of today's river cells (those carrying
//            a flow of 5 or more) and COAST holds at 97%, on the three worlds (measured 98% and 100%)
//   SLOPES   the same ground by the same light from the camera's left and from its right: on a temperate and an airless world, in each of the
//            three near views, 3% or more of the pixels brighter by one and 3% or more brighter by the other
// Info lines (RIVERMOVE): how many of today's river cells round eight's own map keeps (27/24/7%), and what that counts.
// Run: npm run checks -- --names check-terrain-r8-look.cjs   (or: node Temp/check-terrain-r8-look.cjs; R8LOOK_MEASURE=1 prints and fails nothing;
// --plants runs every plant and saves what each turned red to Temp/r8look-plants.txt)
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const TERRAIN = path.join(__dirname, '..', 'app', 'lib', 'backdrops', 'starfieldplus', 'terrain');
/** Every plant: what it breaks, the file and the text it plants on, what it puts there, and the claim that must turn red. */
const PLANTS = [
  { n: 1, red: 'RIVERS', file: 'tiles.ts', what: 'snow and ice draw no frozen channel on an ice world', from: "(w.kind !== 'ice' && BARE_COLD.has(biome))", to: 'BARE_COLD.has(biome)' },
  { n: 2, red: 'RIVERS', file: 'tiles.ts', what: 'round eight draws no river', from: '!(w.eight && RO.lake <= 0.5 && noWater(w, t.biome[k]))', to: '!(w.eight && RO.lake <= 0.5)' },
  { n: 3, red: 'RIVERS', file: 'tiles.ts', what: 'round eight draws no stream', from: 'SO.river > jitter && !(net.world.eight && noWater(net.world, biome))', to: 'SO.river > jitter && !net.world.eight' },
  { n: 4, red: 'SLOPES', file: 'tiles.ts', what: "round eight's slope is flat (no light on it)", from: 't.slope[k * 3] = OUT[1];\n      t.slope[k * 3 + 1] = OUT[2];\n      t.slope[k * 3 + 2] = OUT[3];\n      if (w.eight) {\n        t.raw[k * 3] = RAW[0];\n        t.raw[k * 3 + 1] = RAW[1];\n        t.raw[k * 3 + 2] = RAW[2];', to: 't.slope[k * 3] = w.eight ? 0 : OUT[1];\n      t.slope[k * 3 + 1] = w.eight ? 0 : OUT[2];\n      t.slope[k * 3 + 2] = w.eight ? 0 : OUT[3];\n      if (w.eight) {\n        t.raw[k * 3] = 0;\n        t.raw[k * 3 + 1] = 0;\n        t.raw[k * 3 + 2] = 0;' },
  { n: 5, red: 'COAST', file: null, what: 'the coast is read against another world', from: null, to: null },
  { n: 6, red: 'DENSITY', file: 'subrivers.ts', what: 'the streams are drawn over twice as wide (SHOW 0.35 -> 0.15): they crowd', from: 'const SHOW = 0.35;', to: 'const SHOW = 0.15;' },
  { n: 8, red: 'STEEP', file: 'tiles.ts', what: 'frozen water on a face too steep to hold it (the sunk test dropped)', from: 'water > jitter && !sunk && !(w.eight', to: 'water > jitter && !(w.eight' },
  { n: 9, red: 'SHIPPED', file: 'finish.ts', what: 'the switch ships at today\'s hills (rescale false)', from: 'rescale: true, step', to: 'rescale: false, step' },
  { n: 10, red: 'KEEPS', file: 'finish.ts', what: 'the switch is ignored (scaleEight rescales whatever it says)', from: '  if (!R8.rescale) return;\n', to: '' },
];
const PLANT = Number(process.env.R8LOOK_PLANT ?? 0);
const sourceOf = (p) => fs.readFileSync(path.join(TERRAIN, p.file), 'utf8').replace(/\r\n/g, '\n');
if (process.argv.includes('--plants')) {
  // Every plant in its own run; each must turn its named claim red; what each said is kept in Temp/r8look-plants.txt.
  let out = '';
  let bad = 0;
  for (const p of PLANTS) {
    const r = spawnSync(process.execPath, [__filename], { encoding: 'utf8', env: { ...process.env, R8LOOK_PLANT: String(p.n) } });
    const lines = (r.stdout || '').split('\n').filter((l) => /^FAIL|claim\(s\) failed|all claims held|Error/.test(l));
    const red = lines.some((l) => l.startsWith('FAIL ' + p.red));
    if (!red) bad += 1;
    out += `PLANT ${p.n} (${p.what}): ${red ? 'red as wanted (' + p.red + ')' : 'NOT RED: ' + p.red + ' held'}\n${lines.map((l) => '    ' + l.slice(0, 260)).join('\n')}\n`;
  }
  fs.writeFileSync(path.join(__dirname, 'r8look-plants.txt'), out);
  console.log(out);
  console.log(bad === 0 ? 'check-terrain-r8-look --plants: every plant turned its claim red' : `${bad} plant(s) did not turn their claim red`);
  process.exit(bad === 0 ? 0 : 1);
}
{
  // The plant: the text patched in a copy, taken in by the loader instead of the real file.
  const planted = PLANTS.find((p) => p.n === PLANT);
  if (planted && planted.file) {
    const text = sourceOf(planted);
    if (!text.includes(planted.from)) throw new Error(`plant ${PLANT}: the text to plant on is gone: ${planted.from.slice(0, 60)}`);
    const f = path.join(os.tmpdir(), `r8look-plant-${PLANT}-${planted.file}`);
    fs.writeFileSync(f, text.replace(planted.from, planted.to));
    if (planted.file === 'tiles.ts') process.env.TILES_SRC = f;
    else process.env.SRC_OVERRIDES = JSON.stringify({ [planted.file]: f });
  }
}
const D = require('./terrain-bake2/drive.cjs');
const { T, W, H, palette } = D;
const MEASURE = process.env.R8LOOK_MEASURE === '1' || process.argv.includes('--measure');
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
const FROZEN = new Set([T.BIOME.ICE, T.BIOME.SNOW, T.BIOME.TUNDRA, T.BIOME.SEA_ICE]);
const COLD = new Set([T.BIOME.SNOW, T.BIOME.ICE]);
/**
 * Samples the river map (net) says are water in tiles at `spots`, level `level`, and how many the baked tile draws as water. Counted apart: on bare
 * rock (round eight draws none), on snow and ice of a world that is not an ice world (none either), and on a frozen face over slope 80 (held
 * under the snow). The rest is the RIVERS reading.
 */
function tally(w, net, spots, level) {
  const g = { reading: 0, drawn: 0, rock: 0, rockDrawn: 0, cold: 0, steep: 0, steepDrawn: 0 };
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
      if (!reads) continue;
      const drawn = T.isSea(a.biome[k]);
      if (dry.biome[k] === ROCK) {
        g.rock += 1;
        if (drawn) g.rockDrawn += 1;
        continue;
      }
      if (w.kind !== 'ice' && COLD.has(dry.biome[k])) {
        g.cold += 1;
        continue;
      }
      if (FROZEN.has(dry.biome[k]) && Math.hypot(dry.slope[k * 3], dry.slope[k * 3 + 1], dry.slope[k * 3 + 2]) > 80) {
        g.steep += 1;
        if (drawn) g.steepDrawn += 1;
        continue;
      }
      g.reading += 1;
      if (drawn) g.drawn += 1;
    }
  }
  return g;
}
const sum = (list, key) => list.reduce((q, r) => q + r[key], 0);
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
const pts400 = T.fibonacci(400000);
/** Places on high land steeper than `min` where the river map reads a river or a stream (the greatest rivers run in valleys: bare rock and too-steep frozen faces are found by scanning, 400000 points). */
function faceSpots(w, net, count, min) {
  const out = [];
  for (let n = 0; n < 400000 && out.length < count; n += 1) {
    const [x, y, z] = [pts400[n * 3], pts400[n * 3 + 1], pts400[n * 3 + 2]];
    if (T.sample(w, x, y, z, 2e-5, true) < 0.1 || Math.hypot(T.OUT[1], T.OUT[2], T.OUT[3]) < min) continue;
    T.riverAt(net, x, y, z, 2e-5, ro);
    T.subriverAt(net, x, y, z, 2e-5, so);
    if (!((ro.river > 0.5 && ro.lake <= 0.5) || so.river > 0.5)) continue;
    if (out.every((q) => Math.hypot(q[0] - x, q[1] - y, q[2] - z) > 0.01)) out.push([x, y, z]);
  }
  return out;
}
/** Stream cover of 0.01 rad patches on the quiet land of `net`: [{share, at: [x,y,z]}] densest first. */
function coverOf(net, count) {
  const NP = 120;
  const FPU = 2e-5;
  const SIDE = 0.01;
  const quiet = [];
  for (let c = 0; c < net.cells; c += 1) {
    if (net.height[c] < 0.02 || net.lake[c] || net.rain[c] < 0.5 || net.flow[c] < T.LINE_SHOW || net.flow[c] > 2) continue;
    let ok = true;
    for (let d = 0; d < 8; d += 1) {
      const to = net.nbr[c * 8 + d];
      if (to < 0 || net.height[to] < 0.02 || net.lake[to] || net.flow[to] > T.RIVER_SHOW * 0.5) {
        ok = false;
        break;
      }
    }
    if (ok) quiet.push(c);
  }
  const step = Math.max(1, Math.floor(quiet.length / count));
  const out = [];
  for (let i = 0; i < quiet.length && out.length < count; i += step) {
    const c = quiet[i];
    const p = [net.P[c * 3], net.P[c * 3 + 1], net.P[c * 3 + 2]];
    const a = Math.abs(p[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0];
    let e1 = [a[1] * p[2] - a[2] * p[1], a[2] * p[0] - a[0] * p[2], a[0] * p[1] - a[1] * p[0]];
    const l1 = Math.hypot(e1[0], e1[1], e1[2]);
    e1 = e1.map((v) => v / l1);
    const e2 = [p[1] * e1[2] - p[2] * e1[1], p[2] * e1[0] - p[0] * e1[2], p[0] * e1[1] - p[1] * e1[0]];
    let cover = 0;
    for (let j = 0; j < NP; j += 1) {
      for (let i2 = 0; i2 < NP; i2 += 1) {
        const u = (i2 / NP - 0.5) * SIDE;
        const v = (j / NP - 0.5) * SIDE;
        const x = p[0] + u * e1[0] + v * e2[0];
        const y = p[1] + u * e1[1] + v * e2[1];
        const z = p[2] + u * e1[2] + v * e2[2];
        const l = Math.hypot(x, y, z);
        T.subriverAt(net, x / l, y / l, z / l, FPU, so);
        if (so.river > 0.5) cover += 1;
      }
    }
    out.push({ share: cover / (NP * NP), at: p });
  }
  return out.sort((x, y) => y.share - x.share);
}
const MIN_SAMPLES = 100;
const marks = T.fibonacci(20000);
/** Of today's sea at 20000 points the share still sea on `on`, and of today's land the share still land: [sea, land]. */
function staysOf(on, off) {
  let sea = 0, seaStay = 0, land = 0, landStay = 0;
  for (let n = 0; n < 20000; n += 1) {
    const [x, y, z] = [marks[n * 3], marks[n * 3 + 1], marks[n * 3 + 2]];
    const was = T.sample(off, x, y, z, 0.005, false) >= 0;
    const is = T.sample(on, x, y, z, 0.005, false) >= 0;
    if (was) {
      land += 1;
      if (is) landStay += 1;
    } else {
      sea += 1;
      if (!is) seaStay += 1;
    }
  }
  return [seaStay / Math.max(1, sea), landStay / Math.max(1, land)];
}
/** Of today's river cells (flow of 5 or more on the map) the share the world's own map also has as river cells. */
function keptOf(netOn, netOff) {
  let was = 0, both = 0;
  for (let c = 0; c < netOff.cells; c += 1) {
    if (netOff.flow[c] < 5) continue;
    was += 1;
    if (netOn.flow[c] >= 5) both += 1;
  }
  return both / Math.max(1, was);
}
// AIMED: every plant's text is where it is planted
{
  let found = 0;
  for (const p of PLANTS) {
    if (!p.file) continue;
    if (!sourceOf(p).includes(p.from)) throw new Error(`AIMED: plant ${p.n} finds nothing to plant on: ${p.from.slice(0, 60)}`);
    found += 1;
  }
  claim('AIMED', found === PLANTS.filter((p) => p.file).length, `${found} plants' target texts found in their files (plant 5 is a read against another world)`);
}
claim('SHIPPED', D.FIN.R8.rescale === true, `R8.rescale ships ${D.FIN.R8.rescale}: round eight's own scales (wanted true)`);
const rockAll = { n: 0, drawn: 0 };
const steepAll = { n: 0, drawn: 0 };
for (const kind of ['temperate', 'ice', 'desert']) {
  const on = D.worldsOf([kind], 1, true)[0];
  const off = D.worldsOf([kind], 1, false)[0];
  const net = T.makeRivers(on);
  T.bakeRiversSome(net, Infinity);
  const { streams, rivers } = spotsOf(net, 6);
  const group = [];
  for (const [label, spots, level] of [['rivers', rivers, 9], ['streams', streams, 12]]) {
    const g = tally(on, net, spots, level);
    group.push(g);
    const share = g.reading === 0 ? 0 : g.drawn / g.reading;
    claim('RIVERS', g.reading >= MIN_SAMPLES && share >= 0.99, `${kind} world, round eight on, ${label} close in: ${g.drawn} of ${g.reading} water samples the map says are drawn as water (${(100 * share).toFixed(1)}%; left out: ${g.rock} on bare rock, ${g.cold} on snow and ice of a world that is not an ice world, ${g.steep} on a frozen face over slope 80; wanted at least ${MIN_SAMPLES} and 99%)`);
  }
  rockAll.n += sum(group, 'rock');
  rockAll.drawn += sum(group, 'rockDrawn');
  if (kind === 'ice') {
    }
  {
    // the faces: where the map reads water on steep high land, bare rock and too-steep frozen ground are
    // (the three first worlds of the kind, so that there is rock to look at)
    const g = { reading: 0, drawn: 0, rock: 0, rockDrawn: 0, cold: 0, steep: 0, steepDrawn: 0 };
    let nSpots = 0;
    for (const fw of D.worldsOf([kind], 3, true)) {
      const fnet = fw === on ? net : T.makeRivers(fw);
      if (fnet !== net) T.bakeRiversSome(fnet, Infinity);
      const fs0 = faceSpots(fw, fnet, 16, 10);
      nSpots += fs0.length;
      for (const level of [12, 9]) for (const [key, v] of Object.entries(tally(fw, fnet, fs0, level))) g[key] += v;
    }
    rockAll.n += g.rock;
    rockAll.drawn += g.rockDrawn;
    if (kind === 'ice') {
      steepAll.n += g.steep;
      steepAll.drawn += g.steepDrawn;
    }
    if (MEASURE) console.log(`info FACES ${kind}: ${nSpots} spots, rock ${g.rock} (drawn ${g.rockDrawn}), steep frozen ${g.steep} (drawn ${g.steepDrawn})`);
  }
  const offNet = T.makeRivers(off);
  T.bakeRiversSome(offNet, Infinity);
  console.log(`info RIVERMOVE ${kind}: round eight's own map keeps ${(100 * keptOf(net, offNet)).toFixed(0)}% of today's river cells (cells carrying a flow of 5 or more on the map)`);
  if (kind !== 'desert') {
    const onC = coverOf(net, 40);
    const offC = coverOf(offNet, 40);
    const mean = onC.reduce((q, r) => q + r.share, 0) / Math.max(1, onC.length);
    const peak = onC[0]?.share ?? 0;
    const peakOff = offC[0]?.share ?? 0;
    if (process.env.R8LOOK_SPOTS) console.log(`SPOTS ${kind} off ${offC[0].at.join(',')} on ${onC[0].at.join(',')}`);
    claim('DENSITY', onC.length >= 20 && mean >= 0.01 && mean <= 0.1 && peak <= 0.3 && peak <= peakOff * 1.25, `${kind} world, round eight on: streams cover ${(100 * mean).toFixed(1)}% of ${onC.length} quiet-land patches on average, the densest ${(100 * peak).toFixed(1)}% (the noise ground's own densest ${(100 * peakOff).toFixed(1)}%; wanted mean 1-10%, none over 30%, none over a quarter above the noise ground's)`);
  }
  // COAST: round eight moves some of a world's ground (its planes and brushes), but not its continents
  const other = PLANT === 5 ? D.worldsOf([kind], 2, false)[1] : off;
  const [seaStay, landStay] = staysOf(on, other);
  claim('COAST', seaStay >= 0.8 && landStay >= 0.8, `${kind} world: ${(100 * seaStay).toFixed(1)}% of today's sea is still sea and ${(100 * landStay).toFixed(1)}% of today's land still land (wanted 80% each)`);
}
// ROCK: no claim. Scanning 400000 points of nine worlds (three of each kind) for places where the river map reads water on steep high land turns up no cell of bare rock
// at all (the rivers run in the valleys, the rock on the faces): nothing to test, so a claim could not turn red. Printed so a change that brings the two together shows.
console.log(`info ROCK: ${rockAll.n} river and stream samples on bare rock over nine worlds, ${rockAll.drawn} drawn as water (no place to claim on, see the header)`);
claim('STEEP', steepAll.n >= 10 && steepAll.drawn === 0, `ice world, round eight on: of ${steepAll.n} stream samples on a frozen face over slope 80 ${steepAll.drawn} drawn as water (wanted none, from at least 10)`);
// COAST on the other kinds that have seas (printed; coordinator-1218 asked after the ocean world's island sank in r8-kinds): today's sea that stays sea and today's land
// that stays land, on three worlds of each. Land is small on an ocean world, so land-stays-land is the figure to watch.
for (const kind of ['ocean', 'volcanic', 'metal', 'airless']) {
  const rows = [];
  for (let nth = 0; nth < 3; nth += 1) {
    const on = D.worldsOf([kind], nth + 1, true)[nth];
    const off = D.worldsOf([kind], nth + 1, false)[nth];
    if (!on.hasSea) continue;
    let land = 0;
    for (let n = 0; n < 20000; n += 1) if (T.sample(off, marks[n * 3], marks[n * 3 + 1], marks[n * 3 + 2], 0.005, false) >= 0) land += 1;
    const [seaStay, landStay] = staysOf(on, off);
    rows.push(`world ${nth}: ${(100 * seaStay).toFixed(1)}% of the sea stays sea, ${(100 * landStay).toFixed(1)}% of the land stays land (land is ${(land / 200).toFixed(1)}% of the points)`);
  }
  console.log(`info COAST ${kind}: ${rows.length === 0 ? 'no world with a sea' : rows.join('; ')}`);
}
// KEEPS: R8.rescale off, today's hills under round eight's planes: today's rivers and coasts come back
{
  D.FIN.R8.rescale = false;
  for (const kind of ['temperate', 'ice', 'desert']) {
    const on = D.worldsOf([kind], 1, true)[0];
    const off = D.worldsOf([kind], 1, false)[0];
    D.FIN.R8.rescale = true;
    const netOn = T.makeRivers(on);
    T.bakeRiversSome(netOn, Infinity);
    const netOff = T.makeRivers(off);
    T.bakeRiversSome(netOff, Infinity);
    const kept = keptOf(netOn, netOff);
    const [seaStay, landStay] = staysOf(on, off);
    claim('KEEPS', kept >= 0.9 && seaStay >= 0.97 && landStay >= 0.97, `${kind} world, R8.rescale off: ${(100 * kept).toFixed(0)}% of today's river cells kept, ${(100 * seaStay).toFixed(1)}% of the sea and ${(100 * landStay).toFixed(1)}% of the land (wanted 90% and 97%)`);
    D.FIN.R8.rescale = false;
  }
  D.FIN.R8.rescale = true;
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
