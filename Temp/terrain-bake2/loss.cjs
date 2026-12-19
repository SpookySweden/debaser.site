// Where do rivers and streams go under round eight? (coordinator-1218, 2026-12-18)
// node Temp/terrain-bake2/loss.cjs <kind> [nth] [tiles]
// On `tiles` spots of a world's small streams (the STREAMS claim's way: level 12 tiles) and its greatest rivers (level 9), baked with R8 off
// and on: how many samples are in a stream / river (reading says so, not steep, not lake) and in water in each state, and for the ones
// R8 leaves dry, what ground R8 made there (snow, ice, rock: the design's "no river on bare ground" or something else), and for the
// ones R8 keeps, how many it draws that the noise ground does not (new water).
const D = require('./drive.cjs');
const { T } = D;
const kind = process.argv[2] ?? 'temperate';
const nth = Number(process.argv[3] ?? 0);
const TILES = Number(process.argv[4] ?? 12);
const off = D.worldsOf([kind], nth + 1, false)[nth];
const on = D.worldsOf([kind], nth + 1, true)[nth];
const NAME = Object.fromEntries(Object.entries(T.BIOME).map(([k, v]) => [v, k]));
const small = { cx: 40, cy: 40, r: 30, away: Infinity, spin: 0, tilt: 0, lx: 0, ly: 0, lz: 1, colour: D.palette['light-blue'], sun: D.palette.flavine, airHeight: 0.04, palette: D.palette, clock: 100, fovHalf: 0.5, camera: { px: 0, py: 0, pz: 3, rx: 1, ry: 0, rz: 0, dx: 0, dy: 1, dz: 0, fx: 0, fy: 0, fz: -1 }, bakeMs: 1e6, weather: { rows: 16, cols: 32, sunAt: 0, cloud: new Float32Array(512), storm: new Float32Array(512) }, frame: [1, 0, 0, 0, 1, 0, 0, 0, 1] };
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
const so = T.makeSubOut();
const ro = T.makeRiverOut();
const P = new Float64Array(3);
const pts = T.fibonacci(40000);
const netOff = T.makeRivers(off);
T.bakeRiversSome(netOff, Infinity);
const netOn = T.makeRivers(on);
T.bakeRiversSome(netOn, Infinity);
// does the map move? river cells of one net against the other's reading at the same place
{
  let same = 0;
  let diff = 0;
  let cellDiff = 0;
  for (let c = 0; c < netOff.cells; c += 1) {
    if (Math.abs(netOff.height[c] - netOn.height[c]) > 1e-9) cellDiff += 1;
    if (netOff.flow[c] < 5) continue;
    T.riverAt(netOff, netOff.P[c * 3], netOff.P[c * 3 + 1], netOff.P[c * 3 + 2], 1e-4, ro);
    const a = ro.river > 0.5;
    T.riverAt(netOn, netOff.P[c * 3], netOff.P[c * 3 + 1], netOff.P[c * 3 + 2], 1e-4, ro);
    if (a === (ro.river > 0.5)) same += 1;
    else diff += 1;
  }
  console.log(`${kind}${nth} river map: cells with a different height ${cellDiff} of ${netOff.cells}; river-or-not agrees at ${same}, differs at ${diff} cells of flow 5 or more`);
}
const stats = (label, level, spots, net, w) => {
  const g = { reading: 0, drawn: 0, lost: 0, lostBy: {} };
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
      const reads = level >= 12 ? (so.river > 0.97 && !inRiver) : ro.river > 0.97 && ro.lake <= 0.5;
      if (!reads) continue;
      const slope = Math.hypot(dry.slope[k * 3], dry.slope[k * 3 + 1], dry.slope[k * 3 + 2]);
      if (slope > 80) continue;
      g.reading += 1;
      if (T.isSea(a.biome[k])) g.drawn += 1;
      else {
        g.lost += 1;
        const nm = NAME[dry.biome[k]] ?? '?';
        g.lostBy[nm] = (g.lostBy[nm] ?? 0) + 1;
      }
    }
  }
  console.log(`${kind}${nth} ${w === on ? 'R8 ON ' : 'R8 OFF'} ${label}: ${spots.length} tiles; reading says water at ${g.reading}, drawn ${g.drawn}, dry ${g.lost} ${JSON.stringify(g.lostBy)}`);
};
const spotsOf = (net) => {
  const streamSpots = [];
  for (let n = 0; n < 40000 && streamSpots.length < TILES; n += 1) {
    const [x, y, z] = [pts[n * 3], pts[n * 3 + 1], pts[n * 3 + 2]];
    T.subriverAt(net, x, y, z, 3e-5, so);
    if (so.river >= 0.9) streamSpots.push([x, y, z]);
  }
  const cells = [];
  for (let c = 0; c < net.cells; c += 1) if (net.height[c] >= 0.02) cells.push(c);
  cells.sort((p, q) => net.flow[q] - net.flow[p]);
  const riverSpots = [];
  for (const c of cells) {
    T.riverAt(net, net.P[c * 3], net.P[c * 3 + 1], net.P[c * 3 + 2], 1e-4, ro);
    if (ro.river > 0.5 && riverSpots.every((s) => Math.hypot(s[0] - net.P[c * 3], s[1] - net.P[c * 3 + 1], s[2] - net.P[c * 3 + 2]) > 0.05)) riverSpots.push([net.P[c * 3], net.P[c * 3 + 1], net.P[c * 3 + 2]]);
    if (riverSpots.length >= TILES) break;
  }
  return { streamSpots, riverSpots };
};
for (const [w, net] of [[off, netOff], [on, netOn]]) {
  const s = spotsOf(net);
  stats('streams L12', 12, s.streamSpots, net, w);
  stats('rivers L9', 9, s.riverSpots, net, w);
}
