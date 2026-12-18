// BAKE2's driver: one world seen from one near view, baked the single-thread way or through a pool of helpers, and what came
// of it (every tile's arrays hashed, the frame hashed). Used by Temp/check-terrain-bake2.cjs and time.cjs.
const crypto = require('node:crypto');
const path = require('node:path');
const { makeLoader, TERRAIN, ROOT } = require('./loader.cjs');

const SF = path.join(ROOT, 'app', 'lib', 'backdrops', 'starfieldplus');
const load = makeLoader();
const T = load(path.join(TERRAIN, 'index.ts'));
const TL = load(path.join(TERRAIN, 'tiles.ts'));
const FIN = load(path.join(TERRAIN, 'finish.ts'));
const B = load(path.join(TERRAIN, 'bake-thread.ts'));
const Bo = load(path.join(SF, 'bodies.ts'));
const U = load(path.join(SF, 'universe.ts'));
const E = load(path.join(ROOT, 'app', 'lib', 'backdrops', 'engine.ts'));
const themes = load(path.join(ROOT, 'app', 'lib', 'ui', 'themes.ts'));
const SPOTS = require('./r6-spots.json');

const W = 456;
const H = 256;
const FOV = 0.5;
const IDENTITY = [1, 0, 0, 0, 1, 0, 0, 0, 1];
const HALF = [-0.62, -0.72, -0.12];
const TINTS = { temperate: 'light-blue', desert: 'coral', airless: 'orchid', ice: 'mint', volcanic: 'tangerine', ocean: 'light-blue' };
const CALM = { rows: 16, cols: 32, sunAt: 0, cloud: new Float32Array(512), storm: new Float32Array(512) };
const palette = {};
for (const [name, hex] of Object.entries(themes.DYES)) palette[name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)] = E.pixelFromHex(hex);

/** A world made again from its body (cold caches keyed by the world object), by the world it was first made as. */
const AGAIN = new WeakMap();
const freshOf = (w) => {
  const make = AGAIN.get(w);
  return make === undefined ? w : make();
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const sha = (a) => crypto.createHash('sha1').update(Buffer.from(a.buffer, a.byteOffset, a.byteLength)).digest('hex');

/** Worlds of the kinds, `per` of each (the universe's own order), made with round eight ON (the look being judged). */
function worldsOf(kinds, per, eight = true) {
  FIN.R8.on = eight;
  const left = Object.fromEntries(kinds.map((k) => [k, per]));
  const out = [];
  for (const e of Bo.makeBodies(U.makeUniverse())) {
    for (const b of e.bodies) {
      if (b.kind === 'gas' || b.kind === 'anomaly') continue;
      // (Cheap test of the kind first would need the world; making it is the way, as render.cjs does.)
      const w = T.makeWorld(b, e.suns[0]);
      w.sunHeat = e.suns[0].heat;
      w.locked = !!b.locked;
      if (left[w.kind] > 0) {
        left[w.kind] -= 1;
        const remake = () => {
          FIN.R8.on = eight;
          const n = T.makeWorld(b, e.suns[0]);
          n.sunHeat = e.suns[0].heat;
          n.locked = !!b.locked;
          AGAIN.set(n, remake);
          return n;
        };
        AGAIN.set(w, remake);
        out.push(w);
      }
    }
    if (kinds.every((k) => left[k] === 0)) break;
  }
  return out;
}

/** The three near views: [spot, away]. */
const VIEWS = [['range', 1.01], ['range', 1.004], ['valley', 1.004]];

function cameraOf(spot, away) {
  const g = SPOTS[spot].p;
  const n = SPOTS[spot].heading;
  const nl = Math.hypot(...n);
  const back = 2 * (away - 1);
  const q = g.map((v, i) => v - (n[i] / nl) * back);
  const ql = Math.hypot(...q);
  const cam = T.makeCamera(q[0] / ql, q[1] / ql, q[2] / ql, n[0] / nl, n[1] / nl, n[2] / nl, away, 0.00005);
  cam.user = 0;
  for (let f = 0; f < 240; f += 1) T.cameraStep(cam, 1 / 60, FOV);
  cam.user = 0;
  return T.cameraBasis(cam, { px: 0, py: 0, pz: 0, rx: 0, ry: 0, rz: 0, dx: 0, dy: 0, dz: 0, fx: 0, fy: 0, fz: 0 });
}

/** The tiles of a world's tree: key -> the hashes of its five arrays and its birth. */
function tileHashes(wt) {
  const out = new Map();
  const walk = (t) => {
    out.set(`${t.face}/${t.level}/${t.i}/${t.j}`, [sha(t.height), sha(t.slope), sha(t.raw), sha(t.biome), sha(t.biomeSlope), String(t.born)].join(' '));
    for (const c of t.children) if (c !== null) walk(c);
  };
  for (const r of wt.roots) walk(r);
  return out;
}

/**
 * One world from one view, baked until nothing is wanted. `pool` null: the single-thread way (bakeSome with no limit, as the
 * checks and the print scripts do). `pool` given: its helpers take the tiles; `waitReady` false leaves the start to the frames
 * (a pool that refuses to start or dies). The clock holds still while it bakes, so every tile is born at the same time either way.
 */
async function runView(w, spot, away, pool, { waitReady = true, riversByHelper = true } = {}) {
  // (A World made again each run: baking the same World object twice is NOT always the same bake, see the report: caches keyed by the world.)
  w = freshOf(w);
  TL.bakeHand.start = pool === null ? null : () => pool;
  const basis = cameraOf(spot, away);
  const l = [HALF[0] * basis.rx + HALF[1] * basis.dx + HALF[2] * basis.fx, HALF[0] * basis.ry + HALF[1] * basis.dy + HALF[2] * basis.fy, HALF[0] * basis.rz + HALF[1] * basis.dz + HALF[2] * basis.fz];
  const ll = Math.hypot(...l);
  const ts = Object.assign(T.makeTerrainState(), { riversAtOnce: pool === null || !riversByHelper });
  const px = new Uint32Array(W * H);
  let clock = 100;
  const v = (bakeMs) => ({ cx: W / 2, cy: H / 2, r: H / 2, away: Infinity, lx: l[0] / ll, ly: l[1] / ll, lz: l[2] / ll, spin: 0.9, tilt: 0.2, colour: palette[TINTS[w.kind] ?? 'light-blue'], sun: palette.flavine, airHeight: 0.04, palette, clock, fovHalf: FOV, camera: basis, bakeMs, weather: CALM, frame: IDENTITY });
  const t0 = performance.now();
  let frames = 0;
  if (pool === null) {
    for (let k = 0; k < 120; k += 1) {
      const s = T.terrainDraw(ts, w, px, W, H, v(1e6));
      frames += 1;
      if (s.wanted === 0 && s.baked === 0) break;
    }
  } else {
    // One frame to make the world's tiles and ask for the first; the helpers up (and holding the world) before the next.
    T.terrainDraw(ts, w, px, W, H, v(0));
    const wt = [...ts.seen.values()][0].tiles;
    if (waitReady) {
      pool.ready(wt);
      for (let n = 0; n < 4000 && !pool.ready(wt); n += 1) await sleep(5);
      if (!pool.ready(wt)) throw new Error('the helpers never became ready');
    }
    for (let k = 0; k < 120; k += 1) {
      const s = T.terrainDraw(ts, w, px, W, H, v(1e6));
      frames += 1;
      // Drain: the page does nothing but put answers in (a real page would draw meanwhile).
      let spins = 0;
      while (wt.wanted.length > 0 || wt.stale.length > 0 || !wt.rivers.baked) {
        TL.bakeSome(wt, clock, 1e6, () => 0, ts.frame);
        if (wt.wanted.length === 0 && wt.stale.length === 0 && wt.rivers.baked) break;
        await sleep(1);
        spins += 1;
        if (spins > 3000) throw new Error(`stuck: ${wt.wanted.length} tiles still wanted, ${wt.stale.length} stale, rivers ${wt.rivers.baked ? 'in' : 'not in'} after ${spins} turns`);
      }
      if (s.wanted === 0 && s.baked === 0) break;
    }
  }
  const took = performance.now() - t0;
  const wt = [...ts.seen.values()][0].tiles;
  px.fill(0);
  clock += 5;
  T.terrainDraw(ts, w, px, W, H, v(1e6));
  return { tiles: tileHashes(wt), frame: sha(px), took, frames, wt, ts, v, px, basis, setClock: (c) => (clock = c) };
}

/** A fresh terrain state and the view for a frame (rivers baked in slices as a page does, not at once): for time.cjs. */
function freshView(w, spot, away) {
  const basis = cameraOf(spot, away);
  const l = [HALF[0] * basis.rx + HALF[1] * basis.dx + HALF[2] * basis.fx, HALF[0] * basis.ry + HALF[1] * basis.dy + HALF[2] * basis.fy, HALF[0] * basis.rz + HALF[1] * basis.dz + HALF[2] * basis.fz];
  const ll = Math.hypot(...l);
  const ts = T.makeTerrainState();
  const px = new Uint32Array(W * H);
  let clock = 100;
  const v = (bakeMs) => ({ cx: W / 2, cy: H / 2, r: H / 2, away: Infinity, lx: l[0] / ll, ly: l[1] / ll, lz: l[2] / ll, spin: 0.9, tilt: 0.2, colour: palette[TINTS[w.kind] ?? 'light-blue'], sun: palette.flavine, airHeight: 0.04, palette, clock: (clock += 1 / 60), fovHalf: FOV, camera: basis, bakeMs, weather: CALM, frame: IDENTITY });
  return { v, ts, px };
}

/** What differs between two runs: [] when they are the same to the bit. */
function diff(a, b) {
  const out = [];
  if (a.frame !== b.frame) out.push('the frame differs');
  if (a.tiles.size !== b.tiles.size) out.push(`${a.tiles.size} tiles against ${b.tiles.size}`);
  for (const [k, h] of a.tiles) {
    const o = b.tiles.get(k);
    if (o === undefined) out.push(`tile ${k} missing`);
    else if (o !== h) {
      const [p, q] = [h.split(' '), o.split(' ')];
      const names = ['height', 'slope', 'raw', 'biome', 'biomeSlope', 'born'];
      out.push(`tile ${k}: ${names.filter((_, n) => p[n] !== q[n]).join(', ')} differ`);
    }
  }
  return out;
}

module.exports = { T, TL, FIN, B, E, palette, SPOTS, VIEWS, W, H, worldsOf, freshOf, runView, freshView, diff, tileHashes, sleep, sha, load };
