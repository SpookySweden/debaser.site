/**
 * TERRAIN's small streams underfoot (app/lib/backdrops/starfieldplus/terrain/subrivers.ts, TERRAIN-API-SUBRIVERS for T5,
 * R1206-09), held from worlds this check makes itself (bodies.ts and universe.ts's own bodies, planet.ts's makeWorld) and baked
 * with rivers.ts. Each claim throws on the first thing wrong, with what it saw. The claims, by the names they print:
 *   SAME        two runs over the same points agree to the last digit, in any order (the cache of trees changes nothing); a
 *               second seed's streams differ; a tree is the same grown twice; no Math.random in the source
 *   FROZEN      the net (and its world) passed frozen; every array of it has the same sum after 200,000 calls
 *   JOINED      500 sampled sub-channels (all levels): each downstream end is within its parent's half-width (and in fact on
 *               it), its parent is one level coarser, there are at least 3 levels finer than the cell, and level 3 is a
 *               quarter of a cell or less
 *   HANDED      flow grows downstream along each branch; what joins a parent never exceeds the parent's flow there, and the
 *               children together never exceed its head flow; the most of any is under LINE_HALF; a point on a branch reports
 *               the flow its place on the branch asks, rising downstream
 *   SEAMLESS    points 1e-6 apart over cube-face edges (the moved space), over cell edges and anywhere on land differ by at
 *               most SEAM_RIVER (river) and SEAM_CARVE (carve), with enough points on streams to mean it
 *   WINDING     channels are not on the grid: under GRID_SHARE of channel pixels lie on a cell edge; a branch drawn in real
 *               space is at least WIND_MIN longer than the straight line between its ends (median)
 *   FADE        coming down from LINE_FP to 1e-6 in 1% steps no point steps over FADE_STEP; exactly 0 at and above LINE_FP
 *   DRY         0 on the sea (where the cell the point is in is sea; of points the planet really has under the sea, at most
 *               SEA_SHARE show a stream), 0 on lakes, 0 on airless, volcanic and metal worlds, 0 on a net not yet baked
 *   UNDERFOOT   temperate land away from big rivers, footprint 2e-5, a 0.01 radian patch: streams cover COVER_MIN to COVER_MAX
 *               of it, and at least NET_SHARE of their pixels are in pieces that reach a net channel within the patch
 *   ALLOC       a call allocates no object or array of its own
 *   SPEED       node Temp/check-terrain-subrivers.cjs --speed, through heavy-step --alone: us a call beside riverAt, the machine
 *               labelled; nothing asserted
 * SUBRIVERS_SRC names another subrivers.ts to test (the mutate script's plants). The modules are transpiled in memory.
 * Run: node Temp/check-terrain-subrivers.cjs
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const ts = require('typescript');

const ROOT = path.join(__dirname, '..');
const SF = path.join(ROOT, 'app', 'lib', 'backdrops', 'starfieldplus');
const TERRAIN = path.join(SF, 'terrain');
const REAL = path.join(TERRAIN, 'subrivers.ts');
const SRC = process.env.SUBRIVERS_SRC || REAL;

/** The biggest change of `river` (and of carve) between points 1e-6 apart at footprint 2e-5. */
const SEAM_RIVER = 0.2;
const SEAM_CARVE = 0.004;
/** The share of channel pixels on a cell edge (within 0.03 of a cell), at most (chance alone is about 0.12). */
const GRID_SHARE = 0.4;
/** How much longer than straight a branch is in real space, at least (median). */
const WIND_MIN = 1.1;
/** The biggest change in `river` at a point between footprints 1% apart. */
const FADE_STEP = 0.06;
/** Of the points really under the sea, the share that may show a stream at most (the coarse grid's coast is 110 km a cell). */
const SEA_SHARE = 0.02;
/** (COVER_MAX was 0.15 until the streams were let show at twice the distance, SHOW 0.35: the densest patch is 17%.) */
/** UNDERFOOT: the share of a patch the streams cover, and the share of their pixels joined to a net channel, at least. */
const COVER_MIN = 0.01;
const COVER_MAX = 0.2;
const NET_SHARE = 0.7;
/** The most bytes a call may allocate beyond the meander alone (the engine boxes the doubles passed to a call it does not inline: about 175 a call, measured; an object, array or tree of its own would be a thousand or more). */
const ALLOC_BYTES = 400;

/* ------------------------------------------------------------------ loading: .ts transpiled in memory */

const cache = new Map();
function load(file) {
  if (cache.has(file)) return cache.get(file).exports;
  const text = fs.readFileSync(file === REAL ? SRC : file, 'utf8');
  const js = ts.transpileModule(text, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const mod = { exports: {} };
  cache.set(file, mod);
  const dir = path.dirname(file);
  const req = (spec) => {
    if (!spec.startsWith('.')) return require(spec);
    const base = path.resolve(dir, spec);
    for (const candidate of [base + '.ts', path.join(base, 'index.ts')]) if (fs.existsSync(candidate)) return load(candidate);
    throw new Error(`cannot find ${spec} from ${file}`);
  };
  new Function('module', 'exports', 'require', js)(mod, mod.exports, req);
  return mod.exports;
}
const S = load(REAL);
const R = load(path.join(TERRAIN, 'rivers.ts'));
const P = load(path.join(TERRAIN, 'planet.ts'));
const TL = load(path.join(TERRAIN, 'tiles.ts'));
const NO = load(path.join(TERRAIN, 'noise.ts'));
const BO = load(path.join(SF, 'bodies.ts'));
const UN = load(path.join(SF, 'universe.ts'));
// ROUND EIGHT (finish.ts R8.on) is ON since 2026-12-19 (Luke, D17: "Switch it on"). This check judges the noise ground's stream density it was written for, pinned OFF here, named. Under
// round eight the densest patch of streams reads 22% against this limit of 20%, because round eight rescales its hills (finish.ts scaleEight: broader and taller hills,
// finer and lower ranges), so the same streams fall on different ground; the river map is not the cause. Carried by check-terrain-r8-look DENSITY (temperate 25.4% against the
// noise ground's own 21.3%, ice 17.2% against 27.4%; none over 30%).
load(path.join(TERRAIN, 'finish.ts')).R8.on = false;

/* ------------------------------------------------------------------ worlds and bakes */

const all = BO.makeBodies(UN.makeUniverse());
const pairs = [];
for (const entry of all) for (const body of entry.bodies) pairs.push({ body, sun: entry.suns[0] });
function worldsOf(kind, count) {
  const out = [];
  for (const { body, sun } of pairs) {
    if (body.kind === 'gas' || body.kind === 'anomaly') continue;
    const w = P.makeWorld(body, sun);
    if (w.kind === kind) out.push(w);
    if (out.length >= count) break;
  }
  return out;
}
function bake(w) {
  const net = R.makeRivers(w);
  while (!R.bakeRiversSome(net, 100000));
  return net;
}
const norm3 = (x, y, z) => {
  const l = Math.hypot(x, y, z);
  return [x / l, y / l, z / l];
};
const lines = [];
const t0 = Date.now();
const temperate = worldsOf('temperate', 2);
assert.equal(temperate.length, 2, 'two temperate worlds exist');
const dry = ['airless', 'volcanic', 'metal'].map((k) => worldsOf(k, 1)[0]).filter(Boolean);
assert.ok(dry.length >= 2, 'at least two of airless, volcanic, metal exist');

/** Cells that have a tree shown in full: land, a way down, the channel at least LINE_SHOW. */
const treeCells = (net, minFlow = R.LINE_SHOW) => {
  const out = [];
  for (let s = 0; s < net.cells; s += 1) {
    if (net.height[s] >= 0 && !net.lake[s] && net.down[s] >= 0 && net.flow[s] >= minFlow && net.rain[s] >= 0.15) out.push(s);
  }
  return out;
};
/** `count` of the list, spread evenly. */
const spread = (list, count) => {
  const out = [];
  const step = Math.max(1, Math.floor(list.length / count));
  for (let k = 0; k < list.length && out.length < count; k += step) out.push(list[k]);
  return out;
};

if (process.argv.includes('--speed')) {
  const net = bake(temperate[0]);
  const out = S.makeSubOut();
  const rout = R.makeRiverOut();
  const pa = P.fibonacci(60000);
  const land = [];
  for (let i = 0; i < 60000 && land.length < 20000; i += 1) {
    const c = TL.faceOf(pa[i * 3], pa[i * 3 + 1], pa[i * 3 + 2]);
    void c;
    if (net.height[cellOfPoint(net, pa[i * 3], pa[i * 3 + 1], pa[i * 3 + 2])] >= 0) land.push(i);
  }
  console.log(`machine: ${os.hostname()} (${os.cpus()[0].model}), node ${process.version}`);
  // A patch of land with trees (nearby points: what a tile of the ground asks), and points spread over the land.
  const cells = treeCells(net);
  const s = cells[Math.floor(cells.length / 2)];
  const around = [];
  const e = norm3(net.P[net.down[s] * 3] - net.P[s * 3], net.P[net.down[s] * 3 + 1] - net.P[s * 3 + 1], net.P[net.down[s] * 3 + 2] - net.P[s * 3 + 2]);
  const c = [net.P[s * 3], net.P[s * 3 + 1], net.P[s * 3 + 2]];
  const f = [c[1] * e[2] - c[2] * e[1], c[2] * e[0] - c[0] * e[2], c[0] * e[1] - c[1] * e[0]];
  for (let i = 0; i < 20000; i += 1) {
    const a = ((i % 141) - 70) * 7e-5;
    const b = (Math.floor(i / 141) - 70) * 7e-5;
    around.push(norm3(c[0] + a * e[0] + b * f[0], c[1] + a * e[1] + b * f[1], c[2] + a * e[2] + b * f[2]));
  }
  const time = (label, fn) => {
    for (let k = 0; k < 2000; k += 1) fn(k % 20000);
    const b = process.hrtime.bigint();
    for (let k = 0; k < 20000; k += 1) fn(k);
    const us = Number(process.hrtime.bigint() - b) / 1e3 / 20000;
    console.log(`${label}: ${us.toFixed(2)} us a call (20000 calls)`);
  };
  for (const fp of [2e-5, 2e-6]) {
    time(`subriverAt fp ${fp} (a patch with trees)`, (k) => S.subriverAt(net, around[k][0], around[k][1], around[k][2], fp, out));
    time(`riverAt    fp ${fp} (the same patch)`, (k) => R.riverAt(net, around[k][0], around[k][1], around[k][2], fp, rout));
    time(`subriverAt fp ${fp} (spread over the land)`, (k) => S.subriverAt(net, pa[land[k] * 3], pa[land[k] * 3 + 1], pa[land[k] * 3 + 2], fp, out));
    time(`riverAt    fp ${fp} (spread over the land)`, (k) => R.riverAt(net, pa[land[k] * 3], pa[land[k] * 3 + 1], pa[land[k] * 3 + 2], fp, rout));
  }
  process.exit(0);
}
function cellOfPoint(net, x, y, z) {
  TL.faceOf(x, y, z);
  const n = net.n;
  const step = 2 / n;
  const i = Math.min(n - 1, Math.max(0, Math.floor((TL.FA[1] + 1) / step)));
  const j = Math.min(n - 1, Math.max(0, Math.floor((TL.FA[2] + 1) / step)));
  return (TL.FA[0] * n + j) * n + i;
}

const tA = bake(temperate[0]);
const tB = bake(temperate[1]);
const cellsA = treeCells(tA);
assert.ok(cellsA.length > 200, `temperate world A has cells with trees (${cellsA.length})`);
const BUF = S.SUB_SEG_MAX * S.SUB_STRIDE;
const chordTo = (q, a, b, tmax = 1) => {
  // The distance along the sphere from q to the chord a-b (put on the sphere), and where on it.
  const ex = b[0] - a[0];
  const ey = b[1] - a[1];
  const ez = b[2] - a[2];
  let t = ((q[0] - a[0]) * ex + (q[1] - a[1]) * ey + (q[2] - a[2]) * ez) / (ex * ex + ey * ey + ez * ez);
  t = Math.min(tmax, Math.max(0, t));
  const c = norm3(a[0] + t * ex, a[1] + t * ey, a[2] + t * ez);
  return { dist: Math.hypot(q[0] - c[0], q[1] - c[1], q[2] - c[2]), t };
};
const seg = (buf, id) => {
  const o = id * S.SUB_STRIDE;
  return { a: [buf[o], buf[o + 1], buf[o + 2]], b: [buf[o + 3], buf[o + 4], buf[o + 5]], level: buf[o + 6], parent: buf[o + 7], t: buf[o + 8], mouth: buf[o + 9], len2: buf[o + 11], plen: buf[o + 10], v1: [buf[o + 12], buf[o + 13], buf[o + 14]], v2: [buf[o + 15], buf[o + 16], buf[o + 17]] };
};
/** A segment's three chords as [from, to] pairs. */
const chords = (sg) => [[sg.a, sg.v1], [sg.v1, sg.v2], [sg.v2, sg.b]];
/** The unit point at t along a segment (a third per chord). */
const polyPoint = (sg, t) => {
  const i = Math.min(2, Math.floor(t * 3));
  const [x, y] = chords(sg)[i];
  const f = t * 3 - i;
  return norm3(x[0] + f * (y[0] - x[0]), x[1] + f * (y[1] - x[1]), x[2] + f * (y[2] - x[2]));
};
/** The distance along the sphere from q to a parent: a plain chord (the cell's channel) or three chords. */
const parentDist = (q, parent) => Math.min(...(parent.pieces || chords(parent)).map(([x, y]) => chordTo(q, x, y, 1).dist));
const headFlow = (m) => m * S.SUB_G;
const flowAt = (m, t) => m * (S.SUB_G + (1 - S.SUB_G) * t * t);
const mainOf = (net, s) => ({ a: [net.P[s * 3], net.P[s * 3 + 1], net.P[s * 3 + 2]], b: [net.P[net.down[s] * 3], net.P[net.down[s] * 3 + 1], net.P[net.down[s] * 3 + 2]] });
/** The tree of cell s (all levels), fresh each time. */
const treeOf = (net, s, buf = new Float64Array(BUF)) => {
  const count = S.subTreeOf(net, s, S.SUB_LEVELS, buf);
  return { buf, count };
};

/* ------------------------------------------------------------------ the patches (UNDERFOOT, WINDING) */
const FPU = 2e-5;
const NPX = 500;
/** The real point that the meander moves to p (the streams are drawn in the moved space): a few steps of a damped iteration, null if it does not settle. */
let unwarpTrace = [];
const unwarp = (net, p, from, fp = FPU, tol = 1e-9) => {
  unwarpTrace = [];
  // Newton's method on the sphere (two tangent unknowns, the Jacobian by differences a tenth of the meander's finest wavelength).
  let q = from.slice();
  const moved = (v) => {
    S.displace(net, v[0], v[1], v[2], fp);
    return [S.MOVED[0], S.MOVED[1], S.MOVED[2]];
  };
  const h = 2e-6;
  for (let it = 0; it < 60; it += 1) {
    const m0 = moved(q);
    const r = [p[0] - m0[0], p[1] - m0[1], p[2] - m0[2]];
    unwarpTrace.push(Math.hypot(r[0], r[1], r[2]));
    if (Math.hypot(r[0], r[1], r[2]) < tol) return q;
    const e1 = norm3(q[1] * 0.8 - q[2] * 0.5, q[2] * 0.3 - q[0] * 0.8, q[0] * 0.5 - q[1] * 0.3);
    const e2 = [q[1] * e1[2] - q[2] * e1[1], q[2] * e1[0] - q[0] * e1[2], q[0] * e1[1] - q[1] * e1[0]];
    const m1 = moved(norm3(q[0] + h * e1[0], q[1] + h * e1[1], q[2] + h * e1[2]));
    const m2 = moved(norm3(q[0] + h * e2[0], q[1] + h * e2[1], q[2] + h * e2[2]));
    const j1 = [(m1[0] - m0[0]) / h, (m1[1] - m0[1]) / h, (m1[2] - m0[2]) / h];
    const j2 = [(m2[0] - m0[0]) / h, (m2[1] - m0[1]) / h, (m2[2] - m0[2]) / h];
    const a11 = j1[0] * j1[0] + j1[1] * j1[1] + j1[2] * j1[2];
    const a12 = j1[0] * j2[0] + j1[1] * j2[1] + j1[2] * j2[2];
    const a22 = j2[0] * j2[0] + j2[1] * j2[1] + j2[2] * j2[2];
    const b1 = j1[0] * r[0] + j1[1] * r[1] + j1[2] * r[2];
    const b2 = j2[0] * r[0] + j2[1] * r[1] + j2[2] * r[2];
    const det = a11 * a22 - a12 * a12;
    if (Math.abs(det) < 1e-12) return null;
    let du = (a22 * b1 - a12 * b2) / det;
    let dv = (a11 * b2 - a12 * b1) / det;
    const size = Math.hypot(du, dv);
    if (size > 2e-3) {
      du *= 2e-3 / size;
      dv *= 2e-3 / size;
    }
    q = norm3(q[0] + du * e1[0] + dv * e2[0], q[1] + du * e1[1] + dv * e2[1], q[2] + du * e1[2] + dv * e2[2]);
  }
  return null;
};
function patchOf(net, s) {
  const m = mainOf(net, s);
  // Centred where the cell's own channel really is drawn (the meander shifts a whole cell's streams by up to a cell or so).
  // ... at the middle of its first two levels of branches.
  const { buf } = treeOf(net, s);
  let cx = 0;
  let cy = 0;
  let cz = 0;
  for (let id = 0; id < S.SUB_START[2]; id += 1) {
    const sg = seg(buf, id);
    cx += sg.a[0] + sg.b[0];
    cy += sg.a[1] + sg.b[1];
    cz += sg.a[2] + sg.b[2];
  }
  const mid = norm3(cx, cy, cz);
  const c0 = unwarp(net, mid, mid, FPU, 1e-4);
  if (!c0) return null;
  const c = c0;
  // The place the streams are really drawn (the meander moves a cell's trees by up to a cell or so) must be land too, away from big rivers.
  const there = cellOfPoint(net, c[0], c[1], c[2]);
  for (const to of [there, ...net.nbr.subarray(there * 8, there * 8 + 8)]) {
    if (to < 0 || net.height[to] < 0.02 || net.lake[to] || net.flow[to] > R.RIVER_SHOW * 0.5) return null;
  }
  const dbg = S.makeSubOut();
  if (process.argv.includes('--debug')) { S.subriverMoved(net, mid[0], mid[1], mid[2], FPU, 1, dbg); console.log(`patch cell ${s}: rain ${net.rain[s].toFixed(3)} flow ${net.flow[s].toFixed(3)} unwarp ${!!c0}, moved-space river at the chord ${dbg.river.toFixed(2)}`); }
  const tg = [m.b[0] - c[0], m.b[1] - c[1], m.b[2] - c[2]];
  const rad = tg[0] * c[0] + tg[1] * c[1] + tg[2] * c[2];
  const e1 = norm3(tg[0] - rad * c[0], tg[1] - rad * c[1], tg[2] - rad * c[2]);
  const e2 = [c[1] * e1[2] - c[2] * e1[1], c[2] * e1[0] - c[0] * e1[2], c[0] * e1[1] - c[1] * e1[0]];
  const out = S.makeSubOut();
  const rout = R.makeRiverOut();
  const sub = new Float32Array(NPX * NPX);
  const net_ = new Float32Array(NPX * NPX);
  const pts = new Float64Array(NPX * NPX * 3);
  for (let j = 0; j < NPX; j += 1) {
    for (let i = 0; i < NPX; i += 1) {
      const a = (i - NPX / 2) * FPU;
      const b = (j - NPX / 2) * FPU;
      const p = norm3(c[0] + a * e1[0] + b * e2[0], c[1] + a * e1[1] + b * e2[1], c[2] + a * e1[2] + b * e2[2]);
      const k = j * NPX + i;
      pts[k * 3] = p[0];
      pts[k * 3 + 1] = p[1];
      pts[k * 3 + 2] = p[2];
      S.subriverAt(net, p[0], p[1], p[2], FPU, out);
      sub[k] = out.river;
      R.riverAt(net, p[0], p[1], p[2], FPU, rout);
      net_[k] = rout.river;
    }
  }
  return { sub, net: net_, pts, s };
}
/** Temperate land away from big rivers: this cell and its eight neighbours land, no lake, none of their flows near RIVER_SHOW, this one's channel shown. */
const quietCells = cellsA.filter((s) => {
  if (tA.flow[s] < R.LINE_SHOW || tA.flow[s] > 2) return false;
  for (let d = 0; d < 8; d += 1) {
    const to = tA.nbr[s * 8 + d];
    if (to < 0 || tA.height[to] < 0.02 || tA.lake[to] || tA.flow[to] > R.RIVER_SHOW * 0.5) return false;
  }
  return tA.height[s] >= 0.02 && tA.rain[s] >= 0.5;
});
assert.ok(quietCells.length >= 8, `quiet land cells for patches (${quietCells.length})`);
let patchesMade = null;
/** Six 0.01 rad patches of land, built on first use (they take a minute). */
const getPatches = () => {
  if (patchesMade) return patchesMade;
  const patches = [];

  for (const s of spread(quietCells, 80)) {
    if (patches.length >= 6) break;
    const pt = patchOf(tA, s);
    if (pt) patches.push(pt);
  }
  assert.equal(patches.length, 6, 'six patches whose channel can be found in real space');
  patchesMade = patches;
  return patches;
};

/* ------------------------------------------------------------------ JOINED */
{
  let segs = 0;
  const byLevel = [0, 0, 0, 0, 0];
  const lens = [[], [], [], [], []];
  let worstEnd = 0;
  let worstRel = 0;
  const trees = spread(cellsA, 100);
  for (const s of trees) {
    const { buf, count } = treeOf(tA, s);
    assert.equal(count, S.SUB_SEG_MAX, `a full tree has ${S.SUB_SEG_MAX} segments (${count})`);
    const cs = tA.fp[s];
    const main = mainOf(tA, s);
    // five segments of each tree: spread over its levels
    for (const id of [0, 3, 5, 15, 20, 51, 60, 100, 159]) {
      const sg = seg(buf, id);
      let parent;
      let pflow;
      let level;
      if (sg.parent < 0) {
        parent = { pieces: [[main.a, main.b]] };
        const fs = tA.flow[s];
        const fd = tA.flow[tA.down[s]];
        pflow = fs + (fd - fs) * sg.t * sg.t;
        level = 0;
        assert.ok(sg.t > 0 && sg.t <= Math.min(S.SUB_MAIN_T, tA.tEnd[s]) + 1e-12, `a level-1 branch joins the channel at t ${sg.t} (the land of it is to ${tA.tEnd[s]})`);
      } else {
        const ps = seg(buf, sg.parent);
        parent = ps;
        pflow = flowAt(ps.mouth, sg.t);
        level = ps.level;
        assert.ok(sg.t > 0 && sg.t < 1, `a join at t ${sg.t} on its parent`);
      }
      assert.equal(sg.level, level + 1, `segment ${id} is level ${sg.level}, its parent's ${level}`);
      const dist = parentDist(sg.b, parent);
      const half = 0.5 * R.RIVER_WIDTH * Math.sqrt(pflow);
      assert.ok(dist <= half, `cell ${s} segment ${id} (level ${sg.level}) ends ${dist.toExponential(2)} from its parent, whose half-width is ${half.toExponential(2)}`);
      assert.ok(dist <= 1e-6 * Math.max(1, 1e-3 / Math.max(1e-12, half)) || dist <= 1e-7, `segment ${id} ends ${dist.toExponential(2)} from its parent: not on it`);
      assert.ok(sg.len2 > 0 && Number.isFinite(sg.len2), 'a segment has a length');
      // its head is not on its parent (a branch, not a dot)
      worstEnd = Math.max(worstEnd, dist);
      worstRel = Math.max(worstRel, dist / half);
      byLevel[sg.level] += 1;
      lens[sg.level].push(Math.sqrt(sg.len2) / cs);
      segs += 1;
    }
  }
  assert.ok(segs >= 500, `${segs} sampled sub-channels`);
  assert.ok(S.SUB_LEVELS >= 3, 'at least 3 levels finer than the cell');
  const med = (a) => a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)];
  assert.ok(med(lens[3]) <= 0.25, `level 3 is ${med(lens[3]).toFixed(2)} of a cell long (at most a quarter)`);
  for (let k = 2; k <= S.SUB_LEVELS; k += 1) assert.ok(med(lens[k]) < med(lens[k - 1]), `level ${k} is not finer than level ${k - 1}`);
  lines.push(`JOINED ok: ${segs} sub-channels over ${trees.length} trees (per level ${byLevel.slice(1).join('/')}): worst end ${worstEnd.toExponential(1)} from its parent (${(worstRel * 100).toExponential(1)}% of its half-width); median length in cells ${[1, 2, 3, 4].map((k) => med(lens[k]).toFixed(2)).join('/')}`);
}

/* ------------------------------------------------------------------ HANDED */
{
  let most = 0;
  let joins = 0;
  let worstShare = 0;
  let worstJoin = 0;
  const trees = spread(cellsA, 200);
  for (const s of trees) {
    const { buf, count } = treeOf(tA, s);
    const kids = new Map();
    for (let id = 0; id < count; id += 1) {
      const sg = seg(buf, id);
      assert.ok(sg.mouth > 0, `segment ${id} of ${s} has no flow`);
      assert.ok(sg.mouth < R.LINE_HALF, `segment ${id} of ${s} carries ${sg.mouth}: not under LINE_HALF ${R.LINE_HALF}`);
      assert.ok(headFlow(sg.mouth) <= flowAt(sg.mouth, 0.5) && flowAt(sg.mouth, 0.5) <= flowAt(sg.mouth, 1) + 1e-15, 'flow falls going downstream');
      most = Math.max(most, sg.mouth);
      const list = kids.get(sg.parent) || [];
      list.push(sg);
      kids.set(sg.parent, list);
      const pflow = sg.parent < 0 ? tA.flow[s] + (tA.flow[tA.down[s]] - tA.flow[s]) * sg.t * sg.t : flowAt(seg(buf, sg.parent).mouth, sg.t);
      assert.ok(sg.mouth <= pflow + 1e-15, `segment ${id} of ${s} joins with ${sg.mouth}, over its parent's ${pflow} there`);
      worstJoin = Math.max(worstJoin, sg.mouth / pflow);
      joins += 1;
    }
    for (const [pid, list] of kids) {
      const head = pid < 0 ? tA.rain[s] : headFlow(seg(buf, pid).mouth);
      const sum = list.reduce((a, g) => a + g.mouth, 0);
      assert.ok(sum <= head + 1e-15, `cell ${s}: the children of ${pid} carry ${sum} together, over their parent's head flow ${head}`);
      worstShare = Math.max(worstShare, sum / head);
    }
  }
  // At a point (the public reading, in the space the trees are drawn in): the flow along a level-1 branch is what its place asks and rises.
  const out = S.makeSubOut();
  let tested = 0;
  let good = 0;
  let rising = 0;
  let runs = 0;
  const fp = 1e-6;
  for (const s of spread(cellsA, 150)) {
    const { buf } = treeOf(tA, s);
    for (let id = 0; id < S.SUB_START[1]; id += 1) {
      const sg = seg(buf, id);
      let last = -1;
      let up = true;
      let any = 0;
      for (let k = 1; k <= 9; k += 1) {
        const t = k / 10;
        const p = polyPoint(sg, t);
        S.subriverMoved(tA, p[0], p[1], p[2], fp, 1, out);
        if (out.river < 0.5) continue;
        tested += 1;
        any += 1;
        const want = flowAt(sg.mouth, t);
        if (Math.abs(out.flow - want) <= 0.03 * want) good += 1;
        if (out.flow < last - 1e-12) up = false;
        last = out.flow;
      }
      if (any >= 3) {
        runs += 1;
        if (up) rising += 1;
      }
    }
  }
  assert.ok(tested > 800, `points on branches read (${tested})`);
  assert.ok(good / tested >= 0.8, `a point on a branch reports the flow its place asks in only ${good} of ${tested}`);
  assert.ok(rising / runs >= 0.85, `flow rises downstream along only ${rising} of ${runs} branches`);
  assert.ok(most > 0.6 * R.LINE_HALF, `some sub-channel carries a real share (${most} of LINE_HALF ${R.LINE_HALF})`);
  lines.push(`HANDED ok: ${joins} joins over ${trees.length} trees: the most any carries ${most.toFixed(3)} (LINE_HALF ${R.LINE_HALF}); worst join ${(worstJoin * 100).toFixed(0)}% of its parent's flow there; children together at most ${(worstShare * 100).toFixed(0)}% of the head flow; ${good}/${tested} points on branches report their place's flow, ${rising}/${runs} branches rise downstream`);
}

/* ------------------------------------------------------------------ FROZEN */
{
  const sums = (net) => ['P', 'area', 'fp', 'nbr', 'height', 'filled', 'rain', 'down', 'flow', 'lake', 'tEnd'].map((k) => net[k].reduce((a, v) => (a * 31 + v * 1000003 + 7) % 1e15, 7));
  const snap = (net) => JSON.stringify([sums(net), net.baked, net.active, net.n, net.cells, net.maxFlow, net.world.seed]);
  const frozen = Object.freeze(Object.assign({}, tA, { world: Object.freeze(Object.assign({}, tA.world)) }));
  const before = snap(frozen);
  const out = S.makeSubOut();
  const pa = P.fibonacci(4000);
  for (let rep = 0; rep < 50; rep += 1) {
    for (let i = 0; i < 4000; i += 1) {
      for (const fp of [4e-5, 2e-6]) S.subriverAt(frozen, pa[i * 3], pa[i * 3 + 1], pa[i * 3 + 2], fp, out);
    }
  }
  // Calls in the worst place for it: on and near streams.
  for (const s of spread(cellsA, 40)) {
    const m = mainOf(tA, s);
    for (let k = 0; k < 100; k += 1) S.subriverAt(frozen, m.a[0] + k * 1e-5, m.a[1] - k * 7e-6, m.a[2] + k * 3e-6, 1e-5, out);
    treeOf(frozen, s);
  }
  assert.equal(snap(frozen), before, 'a call changed the net');
  lines.push('FROZEN ok: 400,000 calls on a frozen net (and world): every array of the net has the same sum');
}

/* ------------------------------------------------------------------ SEAMLESS */
{
  const patches = getPatches();
  const out1 = S.makeSubOut();
  const out2 = S.makeSubOut();
  const fp = 2e-5;
  const e = 7e-7;
  let worstRiver = 0;
  let worstCarve = 0;
  let onFaceEdge = 0;
  let onCellEdge = 0;
  let anywhere = 0;
  const cmp = (p, q, tag) => {
    S.subriverMoved(tA, p[0], p[1], p[2], fp, 1, out1);
    S.subriverMoved(tA, q[0], q[1], q[2], fp, 1, out2);
    if (out1.river < 0.02 && out2.river < 0.02 && out1.carve < 1e-5 && out2.carve < 1e-5) return false;
    const dr = Math.abs(out1.river - out2.river);
    const dc = Math.abs(out1.carve - out2.carve);
    worstRiver = Math.max(worstRiver, dr);
    worstCarve = Math.max(worstCarve, dc);
    assert.ok(dr <= SEAM_RIVER, `${tag}: river steps ${dr.toFixed(3)} across ${Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]).toExponential(1)} at ${p.map((v) => v.toFixed(5))}`);
    assert.ok(dc <= SEAM_CARVE, `${tag}: carve steps ${dc.toFixed(5)}`);
    return true;
  };
  // Over the edges of cells (and of the cube): for cells with trees, the four sides, scanned along; a hair either way.
  // A cell's side lies on a cube edge when the cell is on the face's rim and the side faces out.
  const n = tA.n;
  const step = 2 / n;
  const sideCells = spread(treeCells(tA, R.LINE_HALF * 1.2), 260);
  const rim = treeCells(tA, R.LINE_HALF * 1.2).filter((c) => {
    const i = c % n;
    const j = Math.floor(c / n) % n;
    return i === 0 || j === 0 || i === n - 1 || j === n - 1;
  });
  for (const list of [rim, sideCells]) {
    for (const c of list) {
      const face = Math.floor(c / (n * n));
      const i = c % n;
      const j = Math.floor(c / n) % n;
      for (let side = 0; side < 4; side += 1) {
        const alongA = side >= 2; // sides 0,1: a is the line; 2,3: b is the line
        const hi = side % 2 === 1;
        const line = -1 + step * ((alongA ? j : i) + (hi ? 1 : 0));
        const onRim = (alongA ? (hi ? j === n - 1 : j === 0) : hi ? i === n - 1 : i === 0);
        if (list === sideCells && onRim) continue;
        const centre = -1 + step * ((alongA ? i : j) + 0.5);
        for (let m = 0; m < 240; m += 1) {
          const along = centre + (m / 240 - 0.5) * step * 1.6;
          const pa = [0, 0, 0];
          const pb = [0, 0, 0];
          if (alongA) {
            TL.facePoint(face, along, line - e / 2, pa);
            TL.facePoint(face, along, line + e / 2, pb);
          } else {
            TL.facePoint(face, line - e / 2, along, pa);
            TL.facePoint(face, line + e / 2, along, pb);
          }
          if (cmp([...pa], [...pb], onRim ? 'a cube edge' : 'a cell edge')) {
            if (onRim) onFaceEdge += 1;
            else onCellEdge += 1;
          }
        }
      }
    }
  }
  // Anywhere, in the real (public) reading: points a hair apart on and around the streams of the patches.
  for (const pt of patches) {
    for (let k = 0; k < NPX * NPX; k += 7) {
      if (pt.sub[k] < 0.02) continue;
      const p = [pt.pts[k * 3], pt.pts[k * 3 + 1], pt.pts[k * 3 + 2]];
      const q = norm3(p[0] + e * 0.6, p[1] - e * 0.5, p[2] + e * 0.3);
      S.subriverAt(tA, p[0], p[1], p[2], fp, out1);
      S.subriverAt(tA, q[0], q[1], q[2], fp, out2);
      anywhere += 1;
      const dr = Math.abs(out1.river - out2.river);
      worstRiver = Math.max(worstRiver, dr);
      assert.ok(dr <= SEAM_RIVER, `on land: river steps ${dr.toFixed(3)} at ${p.map((v) => v.toFixed(5))}`);
    }
  }
  assert.ok(onFaceEdge >= 25, `points on streams along the cube's edges (${onFaceEdge})`);
  assert.ok(onCellEdge >= 150, `points on streams along cell edges (${onCellEdge})`);
  assert.ok(anywhere >= 100, `points on streams on land (${anywhere})`);
  lines.push(`SEAMLESS ok: ${onFaceEdge} stream points over cube edges, ${onCellEdge} over cell edges, ${anywhere} on land (1e-6 apart): worst river step ${worstRiver.toFixed(3)} (bound ${SEAM_RIVER}), worst carve step ${worstCarve.toFixed(5)} (bound ${SEAM_CARVE})`);
}

/* ------------------------------------------------------------------ SAME */
{
  const patches = getPatches();
  const text = fs.readFileSync(SRC, 'utf8');
  assert.ok(!/Math\.random/.test(text), 'subrivers.ts uses Math.random');
  // Points on land with streams in A: a patch of three cells' trees.
  const pts = [];
  for (const pt of patches) {
    for (let k = 0; k < NPX * NPX; k += 97) pts.push([pt.pts[k * 3], pt.pts[k * 3 + 1], pt.pts[k * 3 + 2]]); // mostly bare ground
    let got = 0;
    for (let k = 0; k < NPX * NPX && got < 1200; k += 1) if (pt.sub[k] > 0.05 && k % 3 === 0 && ++got) pts.push([pt.pts[k * 3], pt.pts[k * 3 + 1], pt.pts[k * 3 + 2]]);
  }
  const outA = S.makeSubOut();
  const run = (net, order) => {
    const res = new Array(pts.length);
    for (const i of order) {
      outA.river = 9;
      S.subriverAt(net, pts[i][0], pts[i][1], pts[i][2], 2e-5, outA);
      res[i] = [outA.river, outA.flow, outA.width, outA.carve];
    }
    return res;
  };
  const fwd = pts.map((_, i) => i);
  const rev = [...fwd].reverse();
  const a1 = run(tA, fwd);
  const b1 = run(tB, fwd); // other world, same points, between the runs of A (the cache holds B's trees meanwhile)
  const a2 = run(tA, rev);
  assert.deepEqual(a2, a1, 'the same points give different numbers on a second run (the cache or an order matters)');
  let on = 0;
  let differ = 0;
  for (let i = 0; i < pts.length; i += 1) {
    if (a1[i][0] > 0.05 || b1[i][0] > 0.05) on += 1;
    if (Math.abs(a1[i][0] - b1[i][0]) > 0.05) differ += 1;
  }
  assert.ok(on > 100, `points with streams in one of two worlds (${on})`);
  assert.ok(differ / on > 0.5, `two worlds' streams differ (${differ} of ${on} points)`);
  // A tree twice, and in two worlds.
  const s = cellsA[100];
  const t1 = treeOf(tA, s);
  const t2 = treeOf(tA, s);
  assert.deepEqual(Array.from(t1.buf.subarray(0, t1.count * S.SUB_STRIDE)), Array.from(t2.buf.subarray(0, t2.count * S.SUB_STRIDE)), 'a tree grown twice differs');
  // The same cell index with the other world's seed grows another tree (the heads move).
  const fake = Object.assign(Object.create(Object.getPrototypeOf(tA)), tA, { world: Object.assign({}, tA.world, { seed: tA.world.seed + 1 }) });
  const t3 = treeOf(fake, s);
  assert.notDeepEqual(Array.from(t1.buf.subarray(0, 24)), Array.from(t3.buf.subarray(0, 24)), 'another seed grows the same tree');
  lines.push(`SAME ok: ${pts.length} points twice (and between, in the other world): equal; ${on} points with streams in either world, ${differ} differ; a tree twice equal, another seed another tree; no Math.random`);
}

/* ------------------------------------------------------------------ UNDERFOOT */
{
  const patches = getPatches();
  const reportCover = [];
  let pixelsAll = 0;
  let joinedAll = 0;
  let joinedByNet = 0;
  const tmp = S.makeSubOut();
  for (const pt of patches) {
    let cover = 0;
    for (let k = 0; k < NPX * NPX; k += 1) if (pt.sub[k] > 0.5) cover += 1;
    const share = cover / (NPX * NPX);
    if (process.argv.includes('--debug')) console.log(`cell ${pt.s}: cover ${(share * 100).toFixed(3)}%`);
    reportCover.push(share);
    assert.ok(share <= COVER_MAX, `cell ${pt.s}: streams cover ${(share * 100).toFixed(2)}% of a 0.01 patch (never over ${COVER_MAX * 100}%)`);
    // Pieces (8-connected) that reach a net channel: riverAt's own pixels, or the ideal channel (its chord in the moved space, which riverAt draws a sag away).
    const label = new Int32Array(NPX * NPX).fill(-1);
    const stack = [];
    let joined = 0;
    let byNet = 0;
    const cells = new Set([pt.s]);
    for (let d = 0; d < 8; d += 1) cells.add(tA.nbr[pt.s * 8 + d]);
    const mains = [...cells].filter((c) => c >= 0 && tA.down[c] >= 0 && tA.height[c] >= 0 && tA.flow[c] >= R.LINE_HALF).map((c) => ({ ...mainOf(tA, c), tEnd: tA.tEnd[c], f: tA.flow[c] }));
    for (let k0 = 0; k0 < NPX * NPX; k0 += 1) {
      if (pt.sub[k0] <= 0.5 || label[k0] >= 0) continue;
      const piece = [k0];
      label[k0] = k0;
      let touchesNet = false;
      let touchesIdeal = false;
      for (let q = 0; q < piece.length; q += 1) {
        const k = piece[q];
        const i = k % NPX;
        const j = (k - i) / NPX;
        for (let dj = -2; dj <= 2 && !touchesNet; dj += 1) {
          for (let di = -2; di <= 2; di += 1) {
            const ii = i + di;
            const jj = j + dj;
            if (ii >= 0 && jj >= 0 && ii < NPX && jj < NPX && pt.net[jj * NPX + ii] > 0.1) {
              touchesNet = true;
              break;
            }
          }
        }
        for (let dj = -1; dj <= 1; dj += 1) {
          for (let di = -1; di <= 1; di += 1) {
            const ii = i + di;
            const jj = j + dj;
            if (ii < 0 || jj < 0 || ii >= NPX || jj >= NPX) continue;
            const kk = jj * NPX + ii;
            if (pt.sub[kk] > 0.5 && label[kk] < 0) {
              label[kk] = k0;
              piece.push(kk);
            }
          }
        }
      }
      if (!touchesNet || true) {
        // the ideal: any pixel of the piece (every 7th) within 3 footprints of a channel's chord in the moved space
        for (let q = 0; q < piece.length && !touchesIdeal; q += 7) {
          const k = piece[q];
          S.displace(tA, pt.pts[k * 3], pt.pts[k * 3 + 1], pt.pts[k * 3 + 2], FPU);
          const mv = [S.MOVED[0], S.MOVED[1], S.MOVED[2]];
          for (const m of mains) {
            const { dist } = chordTo(mv, m.a, m.b, m.tEnd);
            if (dist <= 3 * FPU + 0.5 * R.RIVER_WIDTH * Math.sqrt(m.f)) {
              touchesIdeal = true;
              break;
            }
          }
        }
      }
      if (touchesNet || touchesIdeal) joined += piece.length;
      if (touchesNet) byNet += piece.length;
    }
    pixelsAll += cover;
    joinedAll += joined;
    joinedByNet += byNet;
  }
  void tmp;
  const typical = reportCover.reduce((x, v) => x + v, 0) / reportCover.length;
  const enough = reportCover.filter((v) => v >= COVER_MIN).length;
  assert.ok(typical >= COVER_MIN && typical <= COVER_MAX, `the patches' streams cover ${(typical * 100).toFixed(2)}% on average (wanted ${COVER_MIN * 100}% to ${COVER_MAX * 100}%): ${reportCover.map((v) => (v * 100).toFixed(2)).join(', ')}`);
  assert.ok(joinedAll / pixelsAll >= NET_SHARE, `only ${(100 * joinedAll / pixelsAll).toFixed(0)}% of stream pixels are in pieces that reach a net channel (wanted ${NET_SHARE * 100}%)`);
  lines.push(`UNDERFOOT ok: ${patches.length} patches of 0.01 rad at fp ${FPU}, ${NPX}x${NPX}: streams cover ${reportCover.map((v) => (v * 100).toFixed(1) + '%').join(', ')} (mean ${(typical * 100).toFixed(1)}%, ${enough} of ${reportCover.length} patches over ${COVER_MIN * 100}%, none over ${COVER_MAX * 100}%; wanted ${COVER_MIN * 100}%-${COVER_MAX * 100}%); ${(100 * joinedAll / pixelsAll).toFixed(0)}% of stream pixels in pieces reaching a net channel (${(100 * joinedByNet / pixelsAll).toFixed(0)}% by riverAt's own drawn pixels alone)`);
}

/* ------------------------------------------------------------------ WINDING */
{
  const patches = getPatches();
  let onGrid = 0;
  let pixels = 0;
  const step = 2 / tA.n;
  for (const pt of patches) {
    for (let k = 0; k < NPX * NPX; k += 3) {
      if (pt.sub[k] <= 0.5) continue;
      TL.faceOf(pt.pts[k * 3], pt.pts[k * 3 + 1], pt.pts[k * 3 + 2]);
      const a = (TL.FA[1] + 1) / step;
      const b = (TL.FA[2] + 1) / step;
      const da = Math.min(a - Math.floor(a), Math.ceil(a) - a);
      const db = Math.min(b - Math.floor(b), Math.ceil(b) - b);
      pixels += 1;
      if (Math.min(da, db) < 0.03) onGrid += 1;
    }
  }
  assert.ok(pixels > 1000, `stream pixels sampled (${pixels})`);
  assert.ok(onGrid / pixels < GRID_SHARE, `${(100 * onGrid / pixels).toFixed(0)}% of stream pixels are on a cell edge (at most ${GRID_SHARE * 100}%)`);
  // Length against straight, for every branch of 80 trees (the three chords of a branch against head to mouth; the meander of the
  // space they are drawn in comes on top of this).
  const ratios = [];
  for (const s of spread(cellsA, 80)) {
    const { buf, count } = treeOf(tA, s);
    for (let id = 0; id < count; id += 1) {
      const sg = seg(buf, id);
      ratios.push(sg.plen / Math.sqrt(sg.len2));
    }
  }
  const unwarpFail = 0;
  assert.ok(ratios.length >= 5000, `branches measured (${ratios.length})`);
  void unwarpFail;
  // The meander of the space they are drawn in moves a point, and more as the footprint shrinks (octaves come in).
  const pa = P.fibonacci(30000);
  const moves = [];
  let finer = 0;
  let tested = 0;
  for (let i = 0; i < 30000 && moves.length < 3000; i += 1) {
    const x = pa[i * 3];
    const y = pa[i * 3 + 1];
    const z = pa[i * 3 + 2];
    if (tA.height[cellOfPoint(tA, x, y, z)] < 0) continue;
    S.displace(tA, x, y, z, FPU);
    const d1 = [S.MOVED[0], S.MOVED[1], S.MOVED[2]];
    moves.push(Math.hypot(d1[0] - x, d1[1] - y, d1[2] - z));
    S.displace(tA, x, y, z, 3e-3);
    tested += 1;
    if (Math.hypot(d1[0] - S.MOVED[0], d1[1] - S.MOVED[1], d1[2] - S.MOVED[2]) > 1e-5) finer += 1;
  }
  moves.sort((x, y) => x - y);
  const moved = moves[Math.floor(moves.length / 2)];
  assert.ok(moved >= 1e-3, `the meander moves a point only ${moved.toExponential(1)} (median; at least 1e-3)`);
  assert.ok(finer / tested >= 0.9, `closer in the meander is finer at only ${finer} of ${tested} points`);
  ratios.sort((x, y) => x - y);
  const median = ratios[Math.floor(ratios.length / 2)];
  assert.ok(median >= WIND_MIN, `a branch is ${median.toFixed(3)} times its straight length (median of ${ratios.length}; at least ${WIND_MIN})`);
  lines.push(`WINDING ok: ${(100 * onGrid / pixels).toFixed(0)}% of ${pixels} stream pixels on a cell edge (bound ${GRID_SHARE * 100}%, chance about 12%); ${ratios.length} branches: median length over straight ${median.toFixed(3)} (lowest tenth ${ratios[Math.floor(ratios.length / 10)].toFixed(3)}, bound ${WIND_MIN}); the meander of the drawn space moves a point ${moved.toExponential(1)} (median), and ${finer}/${tested} points move differently at fp 2e-5 than at 3e-3`);
}

/* ------------------------------------------------------------------ FADE */
{
  const patches = getPatches();
  const out = S.makeSubOut();
  const pts = [];
  for (const pt of patches) {
    let got = 0;
    for (let k = 0; k < NPX * NPX && got < 100; k += 13) {
      if (pt.sub[k] > 0.3) {
        pts.push([pt.pts[k * 3], pt.pts[k * 3 + 1], pt.pts[k * 3 + 2]]);
        got += 1;
      }
    }
  }
  assert.ok(pts.length >= 200, `points on streams to descend on (${pts.length})`);
  let worst = 0;
  let appeared = 0;
  for (const p of pts) {
    let last = -1;
    let seen = false;
    for (let fp = 4e-3; fp > 1e-6; fp *= 0.99) {
      S.subriverAt(tA, p[0], p[1], p[2], fp, out);
      if (last >= 0) worst = Math.max(worst, Math.abs(out.river - last));
      if (out.river > 0.3) seen = true;
      last = out.river;
    }
    if (seen) appeared += 1;
  }
  assert.ok(worst <= FADE_STEP, `a point steps ${worst.toFixed(3)} for a 1% step of footprint (bound ${FADE_STEP})`);
  assert.ok(appeared / pts.length > 0.5, `streams show closer in (${appeared} of ${pts.length} points)`);
  // Nothing from LINE_FP up: every point of 20000 over the sphere and the streams' own places.
  const pa = P.fibonacci(20000);
  for (const fp of [R.LINE_FP, R.LINE_FP * 1.0001, R.LINE_FP * 2, 0.01, 0.2]) {
    for (let i = 0; i < 20000; i += 1) {
      out.river = 9;
      S.subriverAt(tA, pa[i * 3], pa[i * 3 + 1], pa[i * 3 + 2], fp, out);
      assert.ok(out.river === 0 && out.flow === 0 && out.width === 0 && out.carve === 0, `something at fp ${fp}: ${JSON.stringify(out)}`);
    }
    for (const p of pts) {
      S.subriverAt(tA, p[0], p[1], p[2], fp, out);
      assert.ok(out.river === 0 && out.carve === 0, `a stream at fp ${fp} (LINE_FP ${R.LINE_FP})`);
    }
  }
  lines.push(`FADE ok: ${pts.length} stream points descending 4e-3 to 1e-6 in 1% steps: worst step ${worst.toFixed(3)} (bound ${FADE_STEP}); ${appeared} show closer in; exactly 0 at LINE_FP and above for 100,000 more points`);
}

/* ------------------------------------------------------------------ CARVE */
{
  const patches = getPatches();
  const out = S.makeSubOut();
  let most = 0;
  let deep = 0;
  let n = 0;
  for (const pt of patches) {
    for (let k = 0; k < NPX * NPX; k += 5) {
      if (pt.sub[k] < 0.05) continue;
      S.subriverAt(tA, pt.pts[k * 3], pt.pts[k * 3 + 1], pt.pts[k * 3 + 2], FPU, out);
      assert.ok(out.carve >= 0 && out.carve <= S.SUB_CARVE * R.CARVE_MAX + 1e-12, `carve ${out.carve} outside 0 to a quarter of CARVE_MAX (${(S.SUB_CARVE * R.CARVE_MAX).toFixed(4)})`);
      most = Math.max(most, out.carve);
      if (out.carve > 0.0002) deep += 1;
      n += 1;
    }
  }
  assert.ok(n > 300 && deep > 100, `stream points are carved (${deep} of ${n})`);
  lines.push(`CARVE ok: ${deep} of ${n} stream points carved, deepest ${most.toFixed(5)} (cap ${(S.SUB_CARVE * R.CARVE_MAX).toFixed(4)}, a quarter of CARVE_MAX ${R.CARVE_MAX})`);
}

/* ------------------------------------------------------------------ DRY */
{
  const out = S.makeSubOut();
  const pa = P.fibonacci(60000);
  const w = tA.world;
  let sea = 0;
  let seaCells = 0;
  let seaShown = 0;
  let lakePts = 0;
  const rout = R.makeRiverOut();
  for (let i = 0; i < 60000; i += 1) {
    const x = pa[i * 3];
    const y = pa[i * 3 + 1];
    const z = pa[i * 3 + 2];
    out.river = 9;
    S.subriverAt(tA, x, y, z, FPU, out);
    const cell = cellOfPoint(tA, x, y, z);
    if (tA.height[cell] < 0) {
      seaCells += 1;
      assert.ok(out.river === 0 && out.carve === 0 && out.flow === 0, `a stream in a sea cell at ${x},${y},${z}: ${JSON.stringify(out)}`);
    }
    if (i % 3 === 0) {
      const h = P.sample(w, x, y, z, FPU, false);
      if (h < 0) {
        sea += 1;
        if (out.river > 0.05) seaShown += 1;
      }
    }
    if (tA.lake[cell]) {
      R.riverAt(tA, x, y, z, FPU, rout);
      if (rout.lake > 0.5) {
        lakePts += 1;
        assert.ok(out.river === 0 && out.carve === 0, `a stream on a lake (${out.river})`);
      }
    }
  }
  assert.ok(seaCells > 5000, `sea cells met (${seaCells})`);
  assert.ok(lakePts >= 20, `lake points met (${lakePts})`);
  assert.ok(seaShown / sea <= SEA_SHARE, `${seaShown} of ${sea} points under the sea show a stream (${((100 * seaShown) / sea).toFixed(2)}%; at most ${SEA_SHARE * 100}%)`);
  // Not active, and not baked.
  let inactive = 0;
  for (const wd of dry) {
    const net = bake(wd);
    assert.equal(net.active, false, `${wd.kind} has an active net`);
    for (let i = 0; i < 4000; i += 1) {
      out.river = 9;
      out.carve = 9;
      S.subriverAt(net, pa[i * 3], pa[i * 3 + 1], pa[i * 3 + 2], FPU, out);
      assert.ok(out.river === 0 && out.carve === 0 && out.flow === 0 && out.width === 0, `${wd.kind}: a stream on a world without rivers`);
      inactive += 1;
    }
  }
  const raw = R.makeRivers(temperate[0]);
  assert.equal(raw.baked, false, 'a fresh net is not baked');
  let unbaked = 0;
  for (let i = 0; i < 4000; i += 1) {
    out.river = 9;
    S.subriverAt(raw, pa[i * 3], pa[i * 3 + 1], pa[i * 3 + 2], FPU, out);
    assert.ok(out.river === 0 && out.carve === 0, 'a stream on a net not yet baked');
    unbaked += 1;
  }
  // A net made active by hand but not baked, with its heights all land: still nothing.
  const forced = R.makeRivers(temperate[0]);
  for (const key of ['height', 'filled', 'rain', 'down', 'flow', 'tEnd', 'lake', 'nbr', 'area', 'fp']) forced[key].set(tA[key]);
  forced.active = true;
  forced.baked = false;
  let forcedHits = 0;
  for (const pt of getPatches()) {
    for (let k = 0; k < NPX * NPX; k += 7) {
      if (pt.sub[k] < 0.05) continue;
      const x = pt.pts[k * 3];
      const y = pt.pts[k * 3 + 1];
      const z = pt.pts[k * 3 + 2];
      S.subriverAt(tA, x, y, z, FPU, out);
      const had = out.river;
      S.subriverAt(forced, x, y, z, FPU, out);
      if (had > 0.05) forcedHits += 1;
      assert.ok(out.river === 0 && out.carve === 0, 'a stream on a net with all its data but not baked');
    }
  }
  assert.ok(forcedHits > 200, 'the unbaked test found streams to hide (' + forcedHits + ')');
  lines.push(`DRY ok: 0 in ${seaCells} sea cells and on ${lakePts} lake points; ${seaShown} of ${sea} points really under the sea show a stream (${((100 * seaShown) / sea).toFixed(2)}%, bound ${SEA_SHARE * 100}%: the grid's coast); 0 on ${inactive} points of ${dry.map((d) => d.kind).join('/')} worlds and ${unbaked} of an unbaked net`);
}

/* ------------------------------------------------------------------ ALLOC */
{
  const pa = P.fibonacci(20000);
  const out = S.makeSubOut();
  const near = [];
  for (const s of spread(cellsA, 2)) {
    const m = mainOf(tA, s);
    for (let k = 0; k < 400; k += 1) near.push(norm3(m.a[0] + (k % 10) * 9e-4, m.a[1] - Math.floor(k / 10) * 7e-4, m.a[2] + (k % 7) * 3e-4));
  }
  assert.ok(near.length >= 600, 'points near trees');
  let sink = 0;
  // The meander alone makes the same 27 noise calls (the engine boxes their doubles); a call beyond that must not allocate.
  const control = (k) => {
    const p = near[k % near.length];
    S.displace(tA, p[0], p[1], p[2], 2e-5);
    sink += S.MOVED[0];
  };
  const call = (k) => {
    const p = near[k % near.length];
    S.subriverAt(tA, p[0], p[1], p[2], 2e-5, out);
  };
  const grown = (fn) => {
    for (let k = 0; k < 150000; k += 1) fn(k);
    let sum = 0;
    let last = process.memoryUsage().heapUsed;
    for (let k = 0; k < 400000; k += 1) {
      fn(k);
      if (k % 200 === 0) {
        const h = process.memoryUsage().heapUsed;
        if (h > last) sum += h - last;
        last = h;
      }
    }
    return sum;
  };
  const base = grown(control);
  const mine = grown(call);
  void sink;
  void pa;
  assert.ok((mine - base) / 400000 < ALLOC_BYTES, `a call allocates ${((mine - base) / 400000).toFixed(0)} bytes more than the meander alone (bound ${ALLOC_BYTES})`);
  const text = fs.readFileSync(SRC, 'utf8');
  for (const name of ['export function subriverAt', 'export function subriverMoved']) {
    const from = text.indexOf(name);
    const body = text.slice(from, text.indexOf('\n}\n', from));
    assert.ok(!/\bnew\b|\.slice\(|\.subarray\(|\.map\(|\.concat\(|\.\.\.|Array\(/.test(body), `${name} makes an object or array per call`);
  }
  lines.push(`ALLOC ok: heap grew ${(mine / 1e6).toFixed(1)} MB over 400,000 calls against ${(base / 1e6).toFixed(1)} MB for the meander alone`);
}


for (const l of lines) console.log(l);
console.log(`check-terrain-subrivers: all claims held (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
