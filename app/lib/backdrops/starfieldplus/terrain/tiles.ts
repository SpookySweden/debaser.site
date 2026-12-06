/**
 * TERRAIN T2 (R1206-09, SPEC-starfield-terrain.md, "Tiles"): a world's ground, baked in pieces as the camera needs them.
 *
 * The sphere is a cube blown up round (6 faces, each a square from -1 to 1 on two axes; a point of a face is pushed out to
 * the sphere). Each face is a quadtree: its root tile covers the face, each tile's four children its quarters, and so on.
 * A tile holds TILE x TILE samples of `planet.ts` (height, the slope across the ground in 3D, the biome), with its edges
 * shared with its neighbours': a sample on an edge is the same point of the sphere whichever tile (or face) holds it, at the
 * same footprint, so the same value: no seam anywhere.
 *
 * Baked in slices (`bakeSome`: at most BAKE_MS a frame), biggest need first. A child is only asked for once its parent is
 * baked, and the six roots are baked the first time a world is drawn, so the ground is never blank: the finest tile ready
 * is drawn, and a finer one dissolves in from its middle when it arrives (`born`). Least-used tiles are let go past
 * MOST_TILES.
 */
import { BIOME_FOOTPRINT, biomeAt } from './biome';
import { OUT, RELIEF, sample, type World } from './planet';

/** Samples along a tile's side (16 steps; edges shared with the neighbours). */
export const TILE = 17;
const STEPS = TILE - 1;
/** The deepest level (a level-L tile spans 2 / 2^L of a face: level 14 is about 6 m on an Earth-sized world). */
export const MOST_LEVEL = 14;
/** Tiles kept per world at most (about 6 KB each). */
const MOST_TILES = 900;
/** How long a new tile takes to dissolve in over its parent (seconds of the clock). */
export const DISSOLVE = 0.45;

/** The faces: each one's outward axis (N) and its two across (U, V), x y z each. */
const FACES = [
  [1, 0, 0, 0, 0, -1, 0, 1, 0],
  [-1, 0, 0, 0, 0, 1, 0, 1, 0],
  [0, 1, 0, 1, 0, 0, 0, 0, -1],
  [0, -1, 0, 1, 0, 0, 0, 0, 1],
  [0, 0, 1, 1, 0, 0, 0, 1, 0],
  [0, 0, -1, -1, 0, 0, 0, 1, 0],
] as const;

export type Tile = {
  face: number;
  level: number;
  i: number;
  j: number;
  /** Its corner on the face (a0, b0) and its side (2 / 2^level). */
  a0: number;
  b0: number;
  side: number;
  /** Per sample: height; slope across the ground (x, y, z, heights per radian); biome; the slope the biome was read with. */
  height: Float32Array;
  slope: Float32Array;
  biome: Uint8Array;
  biomeSlope: Float32Array;
  parent: Tile | null;
  children: (Tile | null)[];
  /** The clock when it was baked (it dissolves in over DISSOLVE), and the frame it was last drawn. */
  born: number;
  used: number;
  /** Asked for and not yet baked. */
  asked: boolean;
};

export type WorldTiles = {
  world: World;
  roots: Tile[];
  /** Tiles asked for, waiting to be baked (each with the need it was last asked with). */
  wanted: Tile[];
  count: number;
};

/** A point of a face (a, b in -1..1) on the unit sphere, into P. */
export function facePoint(face: number, a: number, b: number, P: Float64Array): void {
  const f = FACES[face];
  const x = f[0] + a * f[3] + b * f[6];
  const y = f[1] + a * f[4] + b * f[7];
  const z = f[2] + a * f[5] + b * f[8];
  const l = Math.sqrt(x * x + y * y + z * z);
  P[0] = x / l;
  P[1] = y / l;
  P[2] = z / l;
}

/** Which face a point of the sphere is on, and where on it: into FA (face, a, b). */
export const FA = new Float64Array(3);
export function faceOf(x: number, y: number, z: number): void {
  const ax = x < 0 ? -x : x;
  const ay = y < 0 ? -y : y;
  const az = z < 0 ? -z : z;
  let face: number;
  let n: number;
  if (ax >= ay && ax >= az) {
    face = x >= 0 ? 0 : 1;
    n = ax;
  } else if (ay >= az) {
    face = y >= 0 ? 2 : 3;
    n = ay;
  } else {
    face = z >= 0 ? 4 : 5;
    n = az;
  }
  const f = FACES[face];
  FA[0] = face;
  FA[1] = (x * f[3] + y * f[4] + z * f[5]) / n;
  FA[2] = (x * f[6] + y * f[7] + z * f[8]) / n;
}

/**
 * The footprint of a level's samples at (a, b) of a face, in radians. A function of the point and the level only, so a
 * sample shared by two tiles (or two faces: the formula is the same either side of a face's edge) is the same sample.
 */
export const footprintAt = (level: number, a: number, b: number): number => (2 / (1 << level) / STEPS) / Math.sqrt(1 + a * a + b * b);

function makeTile(face: number, level: number, i: number, j: number, parent: Tile | null): Tile {
  const side = 2 / (1 << level);
  const n = TILE * TILE;
  return {
    face,
    level,
    i,
    j,
    a0: -1 + i * side,
    b0: -1 + j * side,
    side,
    height: new Float32Array(n),
    slope: new Float32Array(n * 3),
    biome: new Uint8Array(n),
    biomeSlope: new Float32Array(n),
    parent,
    children: [null, null, null, null],
    born: -Infinity,
    used: 0,
    asked: false,
  };
}

/** Bilinear read of a tile's field (stride 1) at (a, b) on its face. */
export function readTile(t: Tile, field: Float32Array, a: number, b: number): number {
  let u = ((a - t.a0) / t.side) * STEPS;
  let v = ((b - t.b0) / t.side) * STEPS;
  u = u < 0 ? 0 : u > STEPS ? STEPS : u;
  v = v < 0 ? 0 : v > STEPS ? STEPS : v;
  const i0 = u >= STEPS ? STEPS - 1 : u | 0;
  const j0 = v >= STEPS ? STEPS - 1 : v | 0;
  const fu = u - i0;
  const fv = v - j0;
  const k = j0 * TILE + i0;
  const top = field[k] * (1 - fu) + field[k + 1] * fu;
  const bottom = field[k + TILE] * (1 - fu) + field[k + TILE + 1] * fu;
  return top * (1 - fv) + bottom * fv;
}

const P = new Float64Array(3);
/** The ground-tied dither (4 x 4 Bayer) by a sample's place on its level, 0 to 1: the biome edges' jitter. */
const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);

/** Bake one tile: every sample's height, slope and biome. */
export function bakeTile(w: World, t: Tile, clock: number): void {
  for (let sj = 0; sj < TILE; sj += 1) {
    const b = t.b0 + (sj / STEPS) * t.side;
    for (let si = 0; si < TILE; si += 1) {
      const a = t.a0 + (si / STEPS) * t.side;
      facePoint(t.face, a, b, P);
      const fp = footprintAt(t.level, a, b);
      const h = sample(w, P[0], P[1], P[2], fp, true);
      const k = sj * TILE + si;
      t.height[k] = h;
      t.slope[k * 3] = OUT[1];
      t.slope[k * 3 + 1] = OUT[2];
      t.slope[k * 3 + 2] = OUT[3];
      // The biome's slope at BIOME_FOOTPRINT, whatever this tile's: its own while it is that coarse, else its parent's (which
      // was, all the way up), so a point is the same biome from orbit to the ground.
      const own = Math.sqrt(OUT[1] * OUT[1] + OUT[2] * OUT[2] + OUT[3] * OUT[3]) * RELIEF;
      const bs = fp >= BIOME_FOOTPRINT || t.parent === null ? own : readTile(t.parent, t.parent.biomeSlope, a, b);
      t.biomeSlope[k] = bs;
      // `sample` left the plate's edge in OUT for the volcanic worlds' lava: biomeAt reads it straight after.
      const gi = t.i * STEPS + si;
      const gj = t.j * STEPS + sj;
      t.biome[k] = biomeAt(w, P[0], P[1], P[2], h, bs, BAYER4[(gi & 3) + ((gj & 3) << 2)]);
    }
  }
  t.born = clock;
  t.asked = false;
}

/** A world's tiles, its six roots baked at once (so it is never drawn blank). */
export function makeWorldTiles(w: World): WorldTiles {
  const roots: Tile[] = [];
  for (let face = 0; face < 6; face += 1) {
    const t = makeTile(face, 0, 0, 0, null);
    bakeTile(w, t, -Infinity);
    roots.push(t);
  }
  return { world: w, roots, wanted: [], count: 6 };
}

/**
 * The finest baked tile holding (face, a, b), down to `level`; asks for the next one down when it is missing (its parent is
 * there, so it can be baked). `frame` marks the tiles used, for letting the least used go.
 */
export function finest(wt: WorldTiles, face: number, a: number, b: number, level: number, frame: number): Tile {
  let t = wt.roots[face];
  t.used = frame;
  while (t.level < level) {
    const half = t.side / 2;
    const ci = a >= t.a0 + half ? 1 : 0;
    const cj = b >= t.b0 + half ? 1 : 0;
    const c = ci + cj * 2;
    let child = t.children[c];
    if (child === null) {
      child = makeTile(t.face, t.level + 1, t.i * 2 + ci, t.j * 2 + cj, t);
      child.asked = true;
      t.children[c] = child;
      wt.wanted.push(child);
      wt.count += 1;
      return t;
    }
    if (child.asked) return t;
    t = child;
    t.used = frame;
  }
  return t;
}

/** A wish whose parent has not been drawn for this many frames is dropped (the camera moved on). */
const STALE_FRAMES = 30;

/**
 * Bake wanted tiles, coarsest first, until `ms` milliseconds are spent (at least one, if any is wanted). Returns how many.
 * `frame` is the frame being drawn (for dropping stale wishes).
 */
export function bakeSome(wt: WorldTiles, clock: number, ms: number, now: () => number, frame: number): number {
  if (wt.wanted.length === 0) return 0;
  // Coarsest first (a coarse tile covers more of the screen), then the most recently used.
  wt.wanted.sort((p, q) => p.level - q.level || (q.parent?.used ?? 0) - (p.parent?.used ?? 0));
  const start = now();
  let baked = 0;
  while (wt.wanted.length > 0) {
    const t = wt.wanted.shift() as Tile;
    const parent = t.parent as Tile;
    if (parent.used < frame - STALE_FRAMES) {
      parent.children[parent.children.indexOf(t)] = null;
      wt.count -= 1;
      continue;
    }
    bakeTile(wt.world, t, clock);
    baked += 1;
    if (now() - start >= ms) break;
  }
  if (wt.count > MOST_TILES) letGo(wt);
  return baked;
}

/** Let the least-used tiles with no children go, down to 3/4 of MOST_TILES. */
function letGo(wt: WorldTiles): void {
  const leaves: Tile[] = [];
  const walk = (t: Tile) => {
    let any = false;
    for (const c of t.children) {
      if (c !== null) {
        any = true;
        walk(c);
      }
    }
    if (!any && t.level > 0 && !t.asked) leaves.push(t);
  };
  for (const r of wt.roots) walk(r);
  leaves.sort((p, q) => p.used - q.used);
  const drop = Math.min(leaves.length, wt.count - Math.floor((MOST_TILES * 3) / 4));
  for (let n = 0; n < drop; n += 1) {
    const t = leaves[n];
    const parent = t.parent as Tile;
    parent.children[parent.children.indexOf(t)] = null;
    wt.count -= 1;
  }
}
