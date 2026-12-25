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
import { BIOME, BIOMES, BIOME_FOOTPRINT, biomeAt, frozenAt, isSea } from './biome';
import { DUNE, dunesAt, sandOf } from './dunes';
import { tidy } from './grown/life';
import { waterAt } from './grown/water';
import { hash32, makeNoise, snoise, type Noise } from './noise';
import { BRUSH_ROCK, RAW } from './finish';
import { OUT, RELIEF, sample, type World } from './planet';
import { CARVE_K, CARVE_MAX, DISP, bakeRiversSome, riverAt, riverSteps, type RiverNet, type RiverOut } from './rivers';
import type { Great } from './ground-great';
import type { List, Listing, Settled } from './ground-kinds';
import type { Net } from './ground-net';
import type { Sheet } from './paper-sheet';
import { streamAt, streamGround, streamsNear, type SubOut } from './subrivers';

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
export const FACES = [
  [1, 0, 0, 0, 0, -1, 0, 1, 0],
  [-1, 0, 0, 0, 0, 1, 0, 1, 0],
  [0, 1, 0, 1, 0, 0, 0, 0, -1],
  [0, -1, 0, 1, 0, 0, 0, 0, 1],
  [0, 0, 1, 1, 0, 0, 0, 1, 0],
  [0, 0, -1, -1, 0, 0, 0, 1, 0],
] as const;

/** A tile's shadows by one light (paper-shadow.ts). */
export type Casts = Pick<Tile, 'cast' | 'castAt' | 'castSun' | 'castRough' | 'castAny' | 'castTries' | 'castBorn'>;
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
  /** Round eight: the noise ground's own slope beside the planes' (empty on a world without it). */
  raw: Float32Array;
  biome: Uint8Array;
  biomeSlope: Float32Array;
  /** TERRAIN READABLE: the kinds between its samples worked out once, KINDS_FINE a step each way (globe.ts `fineOf`; null until they are asked for). */
  kinds: Uint8Array | null;
  /** PAPER LAND: the smooth ground its sheets are cut from (paper-sheet.ts; null until it is asked for). */
  sheet: Sheet | null;
  /** ...how steep its ground is at each (heights a radian). */
  rise: Float32Array | null;
  /** ...and how high the shadow of the land toward the sun stands at each sample (paper-shadow.ts), the sun it was worked out for, whether some of that land was not there in full yet, when it was first worked out and last. */
  cast: Float32Array | null;
  castSun: number[] | null;
  castRough: boolean;
  castAny: boolean;
  castTries: number;
  castBorn: number;
  /** ...and those of a second light on it (THE NEW GROUND, piece E: its world's other sun), kept as its first's are. */
  other?: Casts;
  castAt: number;
  /** THE NEW GROUND: where great steps stand on it, on the tiles that say so (ground-great.ts), once that is asked. */
  great?: Great;
  /** ...and what lies on it once the broader map's lakes are in it (ground-kinds.ts). */
  settled?: Settled;
  /** ...and what lies on it by its own asking (there too), for this `biome`. */
  lying?: { own: Uint8Array; kind: Uint8Array };
  /** ...what it was last drawn from, before its ground was baked again (ground-net.ts); and which helper has been given its ground. */
  before?: Net;
  given?: number;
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
  /**
   * T5: the world's rivers and lakes (rivers.ts), baked in slices of the tile budget from arrival; until then the tiles
   * are baked dry, and when the rivers are done every tile baked so far waits in `stale` to be baked again (coarsest
   * first, after the wanted ones), so the water comes in within a second or so of arriving, while the camera is far out
   * and the rivers barely show.
   */
  rivers: RiverNet;
  stale: Tile[];
  /** How many times all of it has been put down to be baked again (`bakeAgain`). */
  again?: number;
  /** ...and how many of those times only for its rivers. */
  watered?: number;
  /** THE NEW GROUND: the one list of what lies on it (ground-kinds.ts), once that is asked. */
  listing?: Listing;
  /** Helper threads that bake the wanted tiles (bake-thread.ts): undefined until asked for, null where there are none. */
  hand: BakeHand | null | undefined;
  /** SOFT LANDING: not a world's own tiles but the practice ground (`practiceTiles`): a tile asked for is there at once, made of these. */
  practice: { sets: Pick<Tile, 'height' | 'slope' | 'raw' | 'biome' | 'biomeSlope'>[]; /** When every other of its tiles was "baked" (so some are dissolving in). */ born: number } | undefined;
};

/**
 * BAKE2: the hand-off to helper threads (bake-thread.ts). A tile asked for stays in `wanted` while it is out with a helper
 * (so "something is still coming" reads the same everywhere); its answer is put into it at the start of a `bakeSome`.
 */
export type BakeHand = {
  /** False once a helper has failed: `bakeSome` then bakes on the page's thread as it always did. */
  alive(): boolean;
  /** Whether the helpers hold this world and its baked rivers and can be sent tiles (false while they start). */
  ready(wt: WorldTiles): boolean;
  /** Put every answer that has come back into its tile (and out of `wanted`). Returns how many tiles. */
  land(wt: WorldTiles): number;
  /** How many more tiles may be sent now. */
  room(wt: WorldTiles): number;
  /** Whether this tile is out with a helper. */
  out(t: Tile): boolean;
  /** Ask a helper to bake this world's river net (once; its answer comes through `land`, which makes the net baked). */
  rivers(wt: WorldTiles): void;
  /** THE NEW GROUND: have the world's list made (ground-kinds.ts) by a helper of its own, which ends with it; `then` is told it, or null: it failed, or was `left`. False: there is none to ask. */
  list(wt: WorldTiles, then: (list: List | null, left: boolean) => void): boolean;
  /** THE NEW GROUND: the helper that cuts this world's nets and makes its list (ground-net.ts), started when it is first asked for; null: there is none. */
  nets?(wt: WorldTiles): NetHand | null;
  /** Send a tile (its parent is baked) to a helper. */
  send(wt: WorldTiles, t: Tile, clock: number): void;
};
/** The page's end of it: say something to it (`give`: buffers handed over), what it has said since, and which helper it is (another number, another one, which knows nothing yet). */
export type NetHand = { id: number; say(msg: unknown, give?: Transferable[]): void; heard(): unknown[]; /** Make the world's list (again). */ list(): void };
/** Set by `registerBakeThreads` (bake-thread.ts): how a world gets its helpers. Null: none, the page bakes alone. */
export const bakeHand: { start: ((wt: WorldTiles) => BakeHand | null) | null } = { start: null };

/** What the last riverAt found (bakeTile's scratch; a literal, not makeRiverOut: rivers.ts imports this file, so its exports are not there yet when this runs). */
const RO: RiverOut = { river: 0, flow: 0, width: 0, lake: 0, level: 0, carve: 0, edge: 0 };
/** Water biomes: a river or lake reads as shallow water (its glint and haze for free), frozen where the land is ice. */
/** How steep (heights a radian) is too steep for a frozen stream to show on. */
const FROZEN_STEEP = 80;
/** The dry biomes a river's valley greens (TERRAIN T5, river nearness: the Nile's green strip): to grass, savanna to forest. */
const BANKS: ReadonlySet<number> = new Set([BIOME.HOT_DESERT, BIOME.COLD_DESERT, BIOME.DUNES, BIOME.SALT, BIOME.SAVANNA]);

/** The kinds of ground grown/life.ts settles. */
const LIVING: ReadonlySet<number> = new Set([BIOME.GRASS, BIOME.SAVANNA, BIOME.HOT_DESERT, BIOME.COLD_DESERT, BIOME.FOREST, BIOME.BOREAL, BIOME.JUNGLE, BIOME.WETLAND, BIOME.TUNDRA]);
/** (On a grown world only its dunes and pans, which life was never asked about: elsewhere grown/life.ts has said who lives by the water.) */
const banked = (w: World, biome: number): boolean => BANKS.has(biome) && (!w.grown || biome === BIOME.DUNES || biome === BIOME.SALT);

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

export function makeTile(face: number, level: number, i: number, j: number, parent: Tile | null, eight: boolean): Tile {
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
    raw: eight ? new Float32Array(n * 3) : NO_RAW,
    biome: new Uint8Array(n),
    biomeSlope: new Float32Array(n),
    kinds: null,
    sheet: null,
    rise: null,
    cast: null,
    castSun: null,
    castRough: false,
    castAny: false,
    castTries: 0,
    castBorn: 0,
    castAt: 0,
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

/** The small streams are looked for from this level (a coarser one's samples are wider apart than the widest of them). */
const STREAM_LEVEL = 10;
/** A tile's samples as the meander moves them, how much of a stream each may show (0: none), and how deep the river's own valley is there. */
const MOVES = new Float64Array(TILE * TILE * 5);
const SO: SubOut = { river: 0, flow: 0, width: 0, carve: 0, bank: 0 };

/** Land so far over a lake's level, or under it (heights), has its whole say in where the shore runs; and how much that is. */
const SHORE_RISE = 0.04;
const SHORE_SAYS = 0.42;
const P = new Float64Array(3);
const NO_RAW = new Float32Array(0);
/**
 * Round eight: the greens whose edges keep their mottle, and the ground no river or stream is drawn on: bare rock everywhere; snow and ice too on every
 * world but an ice world (a frozen stream across a snowfield drew as a dotted line, one down a rock wall as a pale icicle: the sheet Luke judged had none;
 * on an ice world the frozen channels are the rivers, and stay).
 */
const GREEN = new Set<number>([BIOME.GRASS, BIOME.SAVANNA, BIOME.FOREST, BIOME.BOREAL, BIOME.JUNGLE]);
const BARE = new Set<number>([BIOME.ROCK]);
const BARE_COLD = new Set<number>([BIOME.SNOW, BIOME.ICE]);
/** EYE WORLDS (eye.ts): the scorched middle's ground, whose lakes are dry white pans; no river reaches its burnt rock or its pans. */
const SCORCHED = new Set<number>([BIOME.DUNES, BIOME.HOT_DESERT, BIOME.BASALT, BIOME.SALT]);
const BURNT = new Set<number>([BIOME.BASALT, BIOME.SALT]);
const noWater = (w: World, biome: number): boolean => (w.kind === 'eye' && BURNT.has(biome)) || BARE.has(biome) || (w.kind !== 'ice' && BARE_COLD.has(biome));
/** The ground-tied dither (4 x 4 Bayer) by a sample's place on its level, 0 to 1: the biome edges' jitter. */
const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);

/** How far (radians of ground) an airless world's maria shores wander, how fine the wander is (T3b2). */
const SHORE_RAGGED = 0.012;
const SHORE_F = 40;
/** The dither's reach, in footprints (the scale the tile is baked at). */
const SHORE_DITHER = 3.5;
/** Only ground this near the shore's height is read again (the warp moves the line, not the heights far from it). */
const SHORE_GATE = 0.35;
/** The finest footprint the shore's height is read at (the maria are a plate's feature: their line needs no finer, and it is cheaper). */
const SHORE_FOOTPRINT = 0.002;
const shores = new WeakMap<World, Noise>();
const Q = new Float64Array(3);

/**
 * T3b2 (coordinator-1206: "a dithered, uneven edge between highland and mare", not "a hard posterised cut"): an airless
 * world's maria end at a cliff in its height (where plates meet), sharper than a sample, so the line drawn by the height
 * alone is a straight hard cut. Here the height is read a little to one side of the point instead (a domain warp): pushed
 * up to SHORE_RAGGED by two octaves of noise tied to the ground (the coast wanders: bays and capes), and by a fine noise
 * of SHORE_DITHER footprints (the coast dithers, at whatever scale the tile is drawn). Tied to the point on the sphere, so
 * a shared edge sample is the same in every tile, and the coast is the same from orbit to the ground. Only mare and
 * highland trade places; everything else biome.ts decides.
 */
/** One direction of the shore's shift: the ragged coast (fixed on the sphere) plus a dither a sample wide (o offsets it). */
function shoreShift(n: Noise, x: number, y: number, z: number, o: number, f: number, f2: number, fd: number, d: number): number {
  return SHORE_RAGGED * 0.9 * (snoise(n, x * f + o, y * f, z * f) + 0.5 * snoise(n, x * f2 + o, y * f2, z * f2)) + d * snoise(n, x * fd + o, y * fd, z * fd);
}

function shoreAt(w: World, fp: number, jitter: number): number {
  let n = shores.get(w);
  if (n === undefined) {
    n = makeNoise(hash32(w.seed, 91));
    shores.set(w, n);
  }
  const x = P[0];
  const y = P[1];
  const z = P[2];
  // A shift in all three directions, its part along the ground what moves the point (the part toward the middle goes when
  // Q is brought back to the sphere): no axes along the ground to pick, so no seam where a choice of axes would change.
  const f = SHORE_F;
  const f2 = f * 2.3;
  const fd = 0.5 / fp;
  const d = SHORE_DITHER * fp;
  Q[0] = x + shoreShift(n, x, y, z, 0, f, f2, fd, d);
  Q[1] = y + shoreShift(n, x, y, z, 31.7, f, f2, fd, d);
  Q[2] = z + shoreShift(n, x, y, z, -57.3, f, f2, fd, d);
  const ql = Math.sqrt(Q[0] * Q[0] + Q[1] * Q[1] + Q[2] * Q[2]);
  const there = sample(w, Q[0] / ql, Q[1] / ql, Q[2] / ql, fp > SHORE_FOOTPRINT ? fp : SHORE_FOOTPRINT, false);
  return there < 0.02 * (jitter - 0.5) ? BIOME.MARE : BIOME.REGOLITH;
}

/** Bake one tile: every sample's height, slope and biome (with its rivers and lakes once `net` is baked). */
export function bakeTile(w: World, t: Tile, clock: number, net: RiverNet | null = null): void {
  const wet = net !== null && net.baked && net.active;
  const fine = wet && t.level >= STREAM_LEVEL;
  for (let sj = 0; sj < TILE; sj += 1) {
    const b = t.b0 + (sj / STEPS) * t.side;
    for (let si = 0; si < TILE; si += 1) {
      const a = t.a0 + (si / STEPS) * t.side;
      facePoint(t.face, a, b, P);
      const fp = footprintAt(t.level, a, b);
      const h = sample(w, P[0], P[1], P[2], fp, true);
      const k = sj * TILE + si;
      if (fine) MOVES[k * 5 + 3] = 0;
      t.height[k] = h;
      t.slope[k * 3] = OUT[1];
      t.slope[k * 3 + 1] = OUT[2];
      t.slope[k * 3 + 2] = OUT[3];
      if (w.eight) {
        t.raw[k * 3] = RAW[0];
        t.raw[k * 3 + 1] = RAW[1];
        t.raw[k * 3 + 2] = RAW[2];
      }
      // The biome's slope at BIOME_FOOTPRINT, whatever this tile's: its own while it is that coarse, else its parent's (which
      // was, all the way up), so a point is the same biome from orbit to the ground.
      // (Round eight reads the slope three times as steep, so its wider ridges still show their rock ribs.)
      const own = Math.sqrt(OUT[1] * OUT[1] + OUT[2] * OUT[2] + OUT[3] * OUT[3]) * RELIEF * (w.eight ? 3 : 1);
      const bs = fp >= BIOME_FOOTPRINT || t.parent === null ? own : readTile(t.parent, t.parent.biomeSlope, a, b);
      t.biomeSlope[k] = bs;
      // `sample` left the plate's edge in OUT for the volcanic worlds' lava: biomeAt reads it straight after.
      const gi = t.i * STEPS + si;
      const gj = t.j * STEPS + sj;
      // (Round eight: a biome's edge a narrow seam, but the full dither again between one green and another.)
      const dither = BAYER4[(gi & 3) + ((gj & 3) << 2)];
      // (TERRAIN READABLE: no dither at all. Tied to the ground as it was, it drew each edge as a net of single dots that came and went as the picture's
      // own cells passed over them; globe.ts `kindIn` runs the edge smoothly between the samples instead.)
      const jitter = w.read ? 0.5 : w.eight ? 0.5 + (dither - 0.5) * 0.25 : dither;
      let biome = biomeAt(w, P[0], P[1], P[2], h, bs, jitter, waterAt(w, net, P[0], P[1], P[2], h, fp));
      if (w.eight && !w.read && !w.grown) {
        const full = biomeAt(w, P[0], P[1], P[2], h, bs, 0.5 + (dither - 0.5) * 1.6);
        if (GREEN.has(biome) && GREEN.has(full)) biome = full;
      }
      // T4b: the dunes over the sand seas, added after the biome (they do not change it), from biomeAt's climate.
      const sand = sandOf(w, h, bs);
      if (sand > 0) {
        dunesAt(w, P[0], P[1], P[2], fp, sand);
        t.height[k] = h + DUNE[0];
        t.slope[k * 3] += DUNE[1];
        t.slope[k * 3 + 1] += DUNE[2];
        t.slope[k * 3 + 2] += DUNE[3];
        // (Round eight lights a world 85% by the noise ground's own slope, `raw`: the dunes' lines and shadows go there too, or a sand sea is lit flat.)
        if (w.eight) {
          t.raw[k * 3] += DUNE[1];
          t.raw[k * 3 + 1] += DUNE[2];
          t.raw[k * 3 + 2] += DUNE[3];
        }
      }
      t.biome[k] =w.kind === 'airless' && (biome === BIOME.MARE || biome === BIOME.REGOLITH) && h < SHORE_GATE && h > -SHORE_GATE ? shoreAt(w, fp, jitter) : biome;
      // T5: the valleys carved, then water where a channel or a lake's surface is (its soft edge dithered by the cell's
      // own Bayer, as every biome edge is), flat and lying at the lake's level; frozen in ice and snow.
      if (wet && !isSea(t.biome[k]) && !(w.eight && BRUSH_ROCK[0] > 0.02)) {
        riverAt(net, P[0], P[1], P[2], fp, RO);
        if (fine) {
          // Kept for the small streams' pass (`streams`, below).
          const o = k * 5;
          MOVES[o] = P[0] + DISP[0];
          MOVES[o + 1] = P[1] + DISP[1];
          MOVES[o + 2] = P[2] + DISP[2];
          MOVES[o + 3] = RO.lake > 0.5 ? 0 : streamGround(net, P[0], P[1], P[2], fp);
          MOVES[o + 4] = RO.carve;
        }
        if (RO.carve > 0) t.height[k] -= RO.carve;
        const ground = t.height[k];
        // (THE NEW GROUND, piece E: A SHORE IS BROKEN BY WHAT COMES DOWN TO IT. Where a lake may end, the land about its level says where: low ground lets the water on into a side valley, a rise pushes out into it as a spit.
        // By the land's own height alone, so a finer map adds its smaller bays to the broader one's.)
        if (w.hollows === true && RO.edge !== undefined && RO.edge > 0 && RO.edge < 1) { const low = (RO.level - ground) / SHORE_RISE, e = RO.edge + SHORE_SAYS * (low > 1 ? 1 : low < -1 ? -1 : low) * 4 * RO.edge * (1 - RO.edge); RO.lake = e <= 0.35 ? 0 : e >= 0.65 ? 1 : ((e - 0.35) / 0.3) ** 2 * (3 - (2 * (e - 0.35)) / 0.3); }
        const water = RO.lake > 0.5 && ground < RO.level ? 1 : RO.river;
        // (A frozen stream on a face too steep to hold it lies under the snow: T7, it drew as white flecks on the rock.)
        const sunk = water > jitter && RO.lake <= 0.5 && frozenAt(w, t.biome[k], P[0], P[1], P[2], h) && Math.hypot(t.slope[k * 3], t.slope[k * 3 + 1], t.slope[k * 3 + 2]) > FROZEN_STEEP;
        // (Round eight: no river or stream drawn on bare rock, nor on snow and ice but on an ice world; lakes stay.)
        if (RO.lake > 0.5 && w.kind === 'eye' && SCORCHED.has(t.biome[k])) {
          if (ground < RO.level) t.biome[k] = BIOME.SALT;
        } else if (water > jitter && !sunk && !(w.eight && RO.lake <= 0.5 && noWater(w, t.biome[k]))) {
          t.biome[k] = frozenAt(w, t.biome[k], P[0], P[1], P[2], h) || w.kind === 'ice' ? BIOME.SEA_ICE : BIOME.SHELF;
          if (RO.lake > 0.5 && ground < RO.level) t.height[k] = RO.level;
          t.slope[k * 3] = 0;
          t.slope[k * 3 + 1] = 0;
          t.slope[k * 3 + 2] = 0;
        } else if (RO.carve > 0 && banked(w, t.biome[k])) {
          // Green banks: the valley's share of its deepest (1 at the channel, 0 at the valley's rim), dithered.
          const depth = Math.min(CARVE_MAX, CARVE_K * Math.sqrt(RO.flow));
          if (depth > 0 && RO.carve / depth > jitter) t.biome[k] = t.biome[k] === BIOME.SAVANNA ? BIOME.FOREST : BIOME.GRASS;
        }
      }
    }
  }
  if (fine) streams(t, net);
  if (w.grown) tidy(t.biome, TILE, LIVING);
  t.kinds = null;
  t.sheet = null;
  t.rise = null;
  t.castSun = null;
  t.castTries = 0;
  if (t.other !== undefined) Object.assign(t.other, { castSun: null, castTries: 0 });
  t.born = clock;
  t.given = undefined;
  t.asked = false;
}

/** Whether a stream over a baked sample is ice. */
function iced(t: Tile, a: number, b: number, k: number, w: World): boolean {
  facePoint(t.face, a, b, P);
  return frozenAt(w, t.biome[k], P[0], P[1], P[2], t.height[k]);
}

/**
 * The small streams (subrivers.ts) over a baked tile: those near the whole tile gathered once, then each sample of dry land
 * read against that handful. A bed a little deeper than the river's own valley where it is, water in it, green banks in dry
 * country; none on a face too steep to hold one.
 */
function streams(t: Tile, net: RiverNet): void {
  let x = 0;
  let y = 0;
  let z = 0;
  let n = 0;
  for (let o = 0; o < MOVES.length; o += 5) {
    if (MOVES[o + 3] <= 0) continue;
    x += MOVES[o];
    y += MOVES[o + 1];
    z += MOVES[o + 2];
    n += 1;
  }
  if (n === 0) return;
  x /= n;
  y /= n;
  z /= n;
  let far = 0;
  for (let o = 0; o < MOVES.length; o += 5) {
    if (MOVES[o + 3] <= 0) continue;
    const dx = MOVES[o] - x;
    const dy = MOVES[o + 1] - y;
    const dz = MOVES[o + 2] - z;
    const d = dx * dx + dy * dy + dz * dz;
    if (d > far) far = d;
  }
  const mid = t.side / 2;
  const fpMost = Math.max(footprintAt(t.level, t.a0, t.b0), footprintAt(t.level, t.a0 + mid, t.b0 + mid), footprintAt(t.level, t.a0 + t.side, t.b0 + t.side), footprintAt(t.level, t.a0 + t.side, t.b0), footprintAt(t.level, t.a0, t.b0 + t.side));
  if (streamsNear(net, x, y, z, Math.sqrt(far), fpMost * 0.9, fpMost) === 0) return;
  for (let k = 0; k < TILE * TILE; k += 1) {
    const o = k * 5;
    if (MOVES[o + 3] <= 0) continue;
    const sx = t.slope[k * 3];
    const sy = t.slope[k * 3 + 1];
    const sz = t.slope[k * 3 + 2];
    if (sx * sx + sy * sy + sz * sz > FROZEN_STEEP * FROZEN_STEEP) continue;
    const si = k % TILE;
    const sj = (k - si) / TILE;
    const a = t.a0 + (si / STEPS) * t.side;
    const b = t.b0 + (sj / STEPS) * t.side;
    streamAt(MOVES[o], MOVES[o + 1], MOVES[o + 2], footprintAt(t.level, a, b), MOVES[o + 3], SO);
    if (SO.river <= 0 && SO.carve <= 0) continue;
    const jitter = net.world.read ? 0.5 : BAYER4[((t.i * STEPS + si) & 3) + (((t.j * STEPS + sj) & 3) << 2)];
    const biome = t.biome[k];
    if (isSea(biome)) continue;
    // (The deeper of the two valleys, not both.)
    if (SO.carve > MOVES[o + 4]) t.height[k] -= SO.carve - MOVES[o + 4];
    if (SO.river > jitter && !(net.world.eight && noWater(net.world, biome))) {
      t.biome[k] = iced(t, a, b, k, net.world) || net.world.kind === 'ice' ? BIOME.SEA_ICE : BIOME.SHELF;
      t.slope[k * 3] = 0;
      t.slope[k * 3 + 1] = 0;
      t.slope[k * 3 + 2] = 0;
    } else if (SO.bank > jitter && banked(net.world, biome)) t.biome[k] = biome === BIOME.SAVANNA ? BIOME.FOREST : BIOME.GRASS;
  }
}

/**
 * A world's tiles, its six roots baked at once (so it is never drawn blank). `riversAtOnce` bakes its rivers first, in one
 * go (the checks and the print script, so a frame does not depend on the machine's speed); `riversOff` draws none (the
 * checks that hold the ground's sea and land to planet.ts's).
 */
export function makeWorldTiles(w: World, riversAtOnce = false, riversOff = false): WorldTiles {
  const steps = tilesSteps(w, riversAtOnce, riversOff);
  for (;;) {
    const step = steps.next();
    if (step.done === true) return step.value;
  }
}

/** T7 SPEED: `makeWorldTiles` in steps (its river net by faces, then a root tile each), for a world made a slice a frame. */
export function* tilesSteps(w: World, riversAtOnce = false, riversOff = false): Generator<undefined, WorldTiles> {
  const rivers = yield* riverSteps(w);
  if (riversOff) {
    rivers.active = false;
    rivers.baked = true;
  } else if (riversAtOnce) bakeRiversSome(rivers, Infinity);
  const roots: Tile[] = [];
  for (let face = 0; face < 6; face += 1) {
    const t = makeTile(face, 0, 0, 0, null, w.eight);
    yield;
    bakeTile(w, t, -Infinity, rivers);
    roots.push(t);
  }
  return { world: w, roots, wanted: [], count: 6, rivers, stale: [], hand: undefined, practice: undefined };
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
    if (child === null && wt.practice !== undefined) child = t.children[c] = practised(wt.practice, t, ci, cj);
    if (child === null) {
      child = makeTile(t.face, t.level + 1, t.i * 2 + ci, t.j * 2 + cj, t, wt.world.eight);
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

/**
 * SOFT LANDING: a ground nobody sees, for globe.ts `warmUp` to draw its small pictures of: in patches of a few samples every kind of land and
 * water there is, level to upright, down to the deepest level, so that a dozen pictures run what a whole fall over a real world will. Four sets of
 * samples made once and shared by all its tiles: no noise, nothing asked of the helpers.
 */
export function practiceTiles(w: World, born: number): WorldTiles {
  const n = TILE * TILE;
  const sets = [0, 1, 2, 3].map((set) => {
    const s = { height: new Float32Array(n), slope: new Float32Array(n * 3), raw: w.eight ? new Float32Array(n * 3) : NO_RAW, biome: new Uint8Array(n), biomeSlope: new Float32Array(n) };
    for (let k = 0; k < n; k += 1) {
      // (Patches of three samples: one in six water, the others the kinds of land in turn, each time round on another slope.)
      const patch = Math.floor((k % TILE) / 3) + Math.floor(k / TILE / 3) * 6 + set * 36;
      const land = patch - Math.floor(patch / 6) - 1;
      const kinds = BIOMES - 4;
      const biome = patch % 6 === 0 ? (patch / 6) % 4 : 4 + (land % kinds);
      const steep = biome < 4 ? 0 : PRACTICE_STEEP[(Math.floor(land / kinds) + biome) % PRACTICE_STEEP.length];
      s.biome[k] = biome;
      s.height[k] = biome < 4 ? -0.02 : 0.02 + 0.03 * ((patch * 5) % 7) + steep * 0.001;
      s.biomeSlope[k] = steep * RELIEF;
      for (let i = 0; i < 3; i += 1) {
        s.slope[k * 3 + i] = steep * Math.sin(patch * 2.1 + i * 2.4);
        if (w.eight) s.raw[k * 3 + i] = steep * Math.sin(patch * 1.7 + i * 2.1 + k);
      }
    }
    return s;
  });
  const wt: WorldTiles = { world: w, roots: [], wanted: [], count: 0, rivers: { baked: true } as RiverNet, stale: [], hand: null, practice: { sets, born } };
  for (let face = 0; face < 6; face += 1) wt.roots.push(Object.assign(makeTile(face, 0, 0, 0, null, w.eight), sets[face & 3]));
  return wt;
}
/** (Heights a radian. Near the ground `RELIEF` x 5 of it: 107 is where stones begin on snow, 150 bare rock.) */
const PRACTICE_STEEP = [0, 60, 8, 110, 25, 180];
function practised(practice: NonNullable<WorldTiles['practice']>, parent: Tile, ci: number, cj: number): Tile {
  const [i, j] = [parent.i * 2 + ci, parent.j * 2 + cj];
  // (Of the very shape a true tile has, or the quick code made for these is thrown away at the first true one.)
  const t = Object.assign(makeTile(parent.face, parent.level + 1, i, j, parent, false), practice.sets[(i + 2 * j + parent.level) & 3]);
  if ((i + j) % 2 === 1) t.born = practice.born;
  return t;
}

/**
 * Every tile baked so far waits in `stale` to be baked again, coarsest first, in `bakeSome`'s slices: when the rivers are
 * done (T5), and when the world's turning was edited and its climate made again (TURNS T5, globe.ts `retuned`).
 */
export function bakeAgain(wt: WorldTiles): void {
  const all: Tile[] = [];
  const walk = (t: Tile) => {
    if (!t.asked) all.push(t);
    for (const c of t.children) if (c !== null) walk(c);
  };
  for (const r of wt.roots) walk(r);
  all.sort((p, q) => p.level - q.level);
  wt.stale = all;
  wt.again = (wt.again ?? 0) + 1;
}

/** The helpers for this world, asked for the first time a tile is wanted once its rivers are baked (null: none, or one has failed). */
function handOf(wt: WorldTiles): BakeHand | null {
  if (wt.hand === undefined) {
    if ((wt.wanted.length === 0 && wt.stale.length === 0 && wt.rivers.baked) || bakeHand.start === null) return null;
    try {
      wt.hand = bakeHand.start(wt);
    } catch {
      wt.hand = null;
    }
  }
  if (wt.hand === null || wt.hand === undefined) return null;
  // Nothing wanted (a tile out with a helper stays in `wanted`), nothing stale, the rivers baked: the helpers are not asked, so their
  // idle stop can run (asking is what keeps them alive; found in a real browser: they stayed up for as long as the world was drawn).
  if (wt.wanted.length === 0 && wt.stale.length === 0 && wt.rivers.baked) return null;
  if (!wt.hand.alive()) {
    wt.hand = null;
    return null;
  }
  return wt.hand;
}

/** A wish whose parent has not been drawn for this many frames is dropped (the camera moved on). */
const STALE_FRAMES = 30;

/** Send the wanted tiles, then the stale ones, to the helpers with room (coarsest first: the caller sorted `wanted`). */
function sendWanted(wt: WorldTiles, hand: BakeHand, clock: number, frame: number): void {
  let room = hand.room(wt);
  for (let n = 0; n < wt.wanted.length && room > 0; ) {
    const t = wt.wanted[n];
    if (hand.out(t)) {
      n += 1;
      continue;
    }
    const parent = t.parent as Tile;
    if (parent.used < frame - STALE_FRAMES) {
      parent.children[parent.children.indexOf(t)] = null;
      wt.count -= 1;
      wt.wanted.splice(n, 1);
      continue;
    }
    hand.send(wt, t, clock);
    room -= 1;
    n += 1;
  }
  // (The tiles baked before the rivers were, again, keeping when they were born.)
  for (let n = 0; n < wt.stale.length && room > 0; ) {
    const t = wt.stale[n];
    if (t.parent !== null && t.parent.children.indexOf(t) < 0) {
      wt.stale.splice(n, 1);
      continue;
    }
    if (hand.out(t)) {
      n += 1;
      continue;
    }
    hand.send(wt, t, t.born);
    room -= 1;
    n += 1;
  }
}

/**
 * BAKE2: the same sending, once more at the end of a draw, after its wishes were made: a child asked for by the draw leaves in
 * the frame its parent landed in, not one frame later (a hop of the descent's chain was ~50 ms, one frame of it this). Nothing is
 * sent unless the helpers are up, hold the net and have room; it drops a wish whose parent was left, as `bakeSome`'s own sending does.
 */
export function sendMore(wt: WorldTiles, clock: number, frame: number): void {
  if (wt.hand === undefined || wt.hand === null || !wt.rivers.baked) return;
  const hand = handOf(wt);
  if (hand === null || !hand.ready(wt)) return;
  wt.wanted.sort((p, q) => p.level - q.level || (q.parent?.used ?? 0) - (p.parent?.used ?? 0));
  sendWanted(wt, hand, clock, frame);
}

/**
 * Bake wanted tiles, coarsest first, until `ms` milliseconds are spent (at least one, if any is wanted). Returns how many.
 * `frame` is the frame being drawn (for dropping stale wishes).
 */
export function bakeSome(wt: WorldTiles, clock: number, ms: number, now: () => number, frame: number): number {
  // BAKE2: with helper threads ready, they bake the world's rivers (in one go), then the wanted tiles and the stale ones
  // (coarsest first), and the page's thread only puts the answers in. Tiles wait for the rivers rather than being baked dry.
  const hand = handOf(wt);
  const helped = hand !== null && hand.ready(wt);
  let baked = 0;
  if (hand !== null && helped) {
    const dry = !wt.rivers.baked;
    baked += hand.land(wt);
    if (dry && wt.rivers.baked) { bakeAgain(wt); wt.watered = (wt.watered ?? 0) + 1; }
    if (!wt.rivers.baked) hand.rivers(wt);
  } else if (!wt.rivers.baked && ms > 0) {
    // T5: the rivers take half this budget until done (the tiles the rest); then every tile baked dry waits to be baked again.
    ms /= 2;
    if (bakeRiversSome(wt.rivers, ms)) { bakeAgain(wt); wt.watered = (wt.watered ?? 0) + 1; }
  }
  if (wt.wanted.length === 0 && wt.stale.length === 0) return baked;
  // Coarsest first (a coarse tile covers more of the screen), then the most recently used.
  wt.wanted.sort((p, q) => p.level - q.level || (q.parent?.used ?? 0) - (p.parent?.used ?? 0));
  const start = now();
  if (hand !== null && helped) {
    if (wt.rivers.baked) sendWanted(wt, hand, clock, frame);
  } else {
    while (wt.wanted.length > 0) {
      const t = wt.wanted.shift() as Tile;
      const parent = t.parent as Tile;
      if (parent.used < frame - STALE_FRAMES) {
        parent.children[parent.children.indexOf(t)] = null;
        wt.count -= 1;
        continue;
      }
      bakeTile(wt.world, t, clock, wt.rivers);
      baked += 1;
      if (now() - start >= ms) break;
    }
    // T5: then the tiles baked before the rivers were, again (keeping when they were born: the water just appears).
    while (wt.stale.length > 0 && (baked === 0 || now() - start < ms)) {
      const t = wt.stale.shift() as Tile;
      if (t.parent !== null && t.parent.children.indexOf(t) < 0) continue;
      bakeTile(wt.world, t, t.born, wt.rivers);
      baked += 1;
    }
  }
  if (wt.count > MOST_TILES) letGo(wt);
  return baked;
}

/** Let the least-used tiles with no children go, down to 3/4 of MOST_TILES. */
export function letGo(wt: WorldTiles): void {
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
