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
import { isFrozen } from './by-cause';
import { BELTS, BIOME, BIOME_FOOTPRINT, biomeAt, frozenAt, isSea } from './biome';
import { DUNE, dunesAt, sandOf } from './dunes';
import { GROWN as BEDS } from './grown/bedded';
import { RELIEF_LAID } from './grown/dry';
import { COVER, combedAt, groundUnder } from './grown/dunes';
import { LEFT } from './grown/floor';
import { BEFORE, FAN, NOWHERE, landed, liesOn, muddy } from './grown/deltas';
import { smooth, sweep, tidy, type Water } from './grown/life';
import { DRY, FALLEN, LIP, fallAt } from './grown/seas';
import { waterAt } from './grown/water';
import { hash32, makeNoise, snoise, type Noise } from './noise';
import { BRUSH_ROCK, RAW } from './finish';
import { LAID, nearIsle, onIsle } from './grown/reefs';
import { OUT, RELIEF, sample, sampleBare, type World } from './planet';
import { CARVE_K, CARVE_MAX, DISP, bakeRiversSome, riverAt, riverSteps, type RiverNet, type RiverOut } from './rivers';
import { streamAt, streamGround, streamsNear, type SubOut } from './subrivers';
import { UNDER, landUnder } from './under';

// (Where the grown land and the tiles meet: by itself in under.ts, which asks nothing of this file, so that the laws of sand and life may read it too.)
export { UNDER, landUnder };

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
  /** Round eight: the noise ground's own slope beside the planes' (empty on a world without it). */
  raw: Float32Array;
  biome: Uint8Array;
  /** (Under 0: a wall the beds in the rock have made, `grown/strata.ts`: less so much is what the land falls there without them, and no rock's ink is laid on it.) */
  biomeSlope: Float32Array;
  /** TERRAIN READABLE: the kinds between its samples worked out once, KINDS_FINE a step each way (globe.ts `fineOf`; null until they are asked for). */
  kinds: Uint8Array | null;
  /** THE CLEAN ICE: how far aside its tone is asked for by the finer patches this tile can hold (globe.ts `iceTorn`; null until somebody asks). */
  tear: Float32Array | null;
  parent: Tile | null;
  children: (Tile | null)[];
  /** The clock when it was baked (it dissolves in over DISSOLVE), and the frame it was last drawn. */
  born: number;
  used: number;
  /** Asked for and not yet baked. */
  asked: boolean;
  /** LAND GROWN BY RAIN: being baked again for land that came (its answer waits here till all of its batch are in); and its own old ground giving way to the new, which goes on meanwhile. */
  again?: { got: Baked | null } | null;
  turn?: Turn | null;
};
/** What a bake gives. */
export type Baked = { height: Float32Array; slope: Float32Array; raw: Float32Array; biome: Uint8Array; biomeSlope: Float32Array };
export type Turn = { next: Baked; from: Baked; since: number; /** How many of its samples have changed their kind. */ kinds: number };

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
  /** LAND GROWN BY RAIN: the grown land that came lately, one after another (`landCame`); the batch of tiles now being baked again for it; those easing over; and which of it is in a batch already. */
  came?: { tick: number; touches: (t: Tile) => boolean }[];
  tick?: number;
  batch?: Tile[];
  easing?: Tile[];
  taken?: number;
  late?: Set<Tile>;
  /** How many of its roots are baked anew before it is first shown (`bakeUnseen`). */
  unseen?: number;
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
  /** Send a tile (its parent is baked) to a helper. */
  send(wt: WorldTiles, t: Tile, clock: number): void;
};
/** Set by `registerBakeThreads` (bake-thread.ts): how a world gets its helpers. Null: none, the page bakes alone. */
export const bakeHand: { start: ((wt: WorldTiles) => BakeHand | null) | null } = { start: null };

/** The samples of the finest grown land (radians): what is finer is the world's own. */
export const GROWN_FINE = 2 / 16 / 128;
/** A river is drawn at the least so wide to either side (the tile's samples), and none on ground seen so coarsely that it would be a smear. */
export const RIVER_LEAST = 0.62;
const RIVER_COARSE = 0.03;
/** From this far in a lake is deep. */
const LAKE_DEEP = 0.35;
/** Its banks are green in dry country so many of its half widths off, and at the least so far (radians). */
const RIVER_GREEN = 5;
const RIVER_GREEN_LEAST = 0.0022;

/** The world's own fine noise on the grown land, from its samples down: `UNDER`'s height and slope take it up. Whole at the water's edge (the coast is the world's own), and elsewhere by how steep the land is: rough mountains, quiet plains. */
function fineOver(w: World, x: number, y: number, z: number, fp: number): void {
  const h = sampleBare(w, x, y, z, fp, true);
  const [gx, gy, gz] = [OUT[1], OUT[2], OUT[3]];
  const rock = BRUSH_ROCK[0];
  const less = sample(w, x, y, z, GROWN_FINE, true);
  // (By the land without the beds in its rock: a cliff they made is clean, not rough.)
  const steep = BEDS.beds ? UNDER[17] : Math.sqrt(UNDER[1] * UNDER[1] + UNDER[2] * UNDER[2] + UNDER[3] * UNDER[3]);
  const near = UNDER[0] < 0 ? -UNDER[0] : UNDER[0];
  const shore = near >= 0.02 ? 0 : 1 - near / 0.02;
  const much = Math.max(shore, Math.min(0.75, 0.12 + steep / 24)) * (UNDER[6] > 1 ? UNDER[6] - 1 : 0) * (UNDER[10] === 0 ? 1 : (UNDER[8] > 0 ? 0.4 : 1) / (1 + UNDER[7] * 250));
  UNDER[0] += (h - less) * much;
  UNDER[1] += (gx - OUT[1]) * much;
  UNDER[2] += (gy - OUT[2]) * much;
  UNDER[3] += (gz - OUT[3]) * much;
  BRUSH_ROCK[0] = rock;
}

/** Whether the grown land at `P`, just read into `UNDER`, is the floor of a shrunken sea or its last water (grown/seas.ts). */
const onFloor = (w: World): boolean => w.seas !== undefined && UNDER[0] < LIP && fallAt(w.seas, P[0], P[1], P[2], false) && FALLEN[1] > 0.5 && FALLEN[0] > 0;
/** (The world's fine noise is pressed as flat as the floor is: by the last water it draws the shore, higher up nobody can see it.) */
const plainFloor = (w: World): boolean => w.seas !== undefined && UNDER[0] > LIP * 0.7 && UNDER[0] < LIP * 0.97 && onFloor(w);

/** Its ribs and gullies are finer than `BIOME_FOOTPRINT`: rock on the one and scree or snow in the other are told by the slope seen so finely (radians). */
const GROWN_KINDS = 0.0014;

/** The slope a kind of ground is told by, on grown land (`bakeTile`): the land's as `GROWN_KINDS` sees it. `UNDER`'s river is kept. */
function biomeSlopeOn(w: World, fp: number, own: number): number {
  const tall = RELIEF * (w.eight ? 3 : 1);
  // (Beds in the rock change no kind of ground: their cliffs show by their light alone. And what lies on a dried floor hangs on no slope.)
  if (fp >= GROWN_KINDS || landUnder.read === null || onFloor(w)) return BEDS.beds ? UNDER[17] * tall : own;
  const [, , , , off, half, , ice, bal, pool] = UNDER;
  const lake = UNDER[16];
  // (The land read again may ask the world's own ground, which says anew whether a reef lies there.)
  const laid = LAID[0];
  landUnder.read(w, P[0], P[1], P[2], GROWN_KINDS);
  LAID[0] = laid;
  const steep = BEDS.beds ? UNDER[17] : Math.sqrt(UNDER[1] * UNDER[1] + UNDER[2] * UNDER[2] + UNDER[3] * UNDER[3]);
  UNDER[4] = off;
  UNDER[5] = half;
  UNDER[7] = ice;
  UNDER[8] = bal;
  UNDER[9] = pool;
  UNDER[16] = lake;
  return steep * tall;
}

/** What the last riverAt found (bakeTile's scratch; a literal, not makeRiverOut: rivers.ts imports this file, so its exports are not there yet when this runs). */
const RO: RiverOut = { river: 0, flow: 0, width: 0, lake: 0, level: 0, carve: 0 };
/** Water biomes: a river or lake reads as shallow water (its glint and haze for free), frozen where the land is ice. */
/** How steep (heights a radian) is too steep for a frozen stream to show on. */
const FROZEN_STEEP = 80;
/** The dry biomes a river's valley greens (TERRAIN T5, river nearness: the Nile's green strip): to grass, savanna to forest. */
const BANKS: ReadonlySet<number> = new Set([BIOME.HOT_DESERT, BIOME.COLD_DESERT, BIOME.DUNES, BIOME.SALT, BIOME.SAVANNA, BIOME.BARE, BIOME.THIN_SAND, BIOME.HALF_SAND, BIOME.SALT_SAND, BIOME.LOOSE_SAND]);

/** THE SEAS THAT SHRINK: beside a river the mud of a dried floor is green too. Its salt never is. */
const MUDS: ReadonlySet<number> = new Set([BIOME.MUD, BIOME.SILT]);
/** The kinds of ground grown/life.ts settles. */
const LIVING: ReadonlySet<number> = new Set([BIOME.GRASS, BIOME.SAVANNA, BIOME.HOT_DESERT, BIOME.COLD_DESERT, BIOME.FOREST, BIOME.BOREAL, BIOME.JUNGLE, BIOME.WETLAND, BIOME.TUNDRA, ...BELTS.map(([kind]) => kind)]);
/** What a crumb of reef may be given to (grown/reefs.ts). */
const REEFY: ReadonlySet<number> = new Set([BIOME.DEEP, BIOME.SEA, BIOME.SHELF, BIOME.SAND, BIOME.REEF]);
/** (On a grown world only its dunes and pans, which life was never asked about: elsewhere grown/life.ts has said who lives by the water.) */
const banked = (w: World, biome: number): boolean => BANKS.has(biome) && (!w.grown || biome === BIOME.DUNES || biome === BIOME.SALT || biome >= BIOME.BARE);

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
    tear: null,
    parent,
    children: [null, null, null, null],
    born: -Infinity,
    used: 0,
    asked: false,
    // (Given from the first: a tile that got them only when land came was another sort of thing to the engine, which threw away its compiled sampling for it, a picture of 40 ms.)
    again: null,
    turn: null,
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
const SCORCHED = new Set<number>([BIOME.DUNES, BIOME.HOT_DESERT, BIOME.BASALT, BIOME.SALT, BIOME.BARE, BIOME.THIN_SAND, BIOME.HALF_SAND, BIOME.SALT_SAND, BIOME.LOOSE_SAND]);
const BURNT = new Set<number>([BIOME.BASALT, BIOME.SALT, BIOME.SALT_SAND]);
const noWater = (w: World, biome: number): boolean => (w.kind === 'eye' && BURNT.has(biome)) || BARE.has(biome) || (!isFrozen(w) && BARE_COLD.has(biome));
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

/** The grown land's river at a sample (`UNDER`, read just before): water as wide as it is, a sample at the least, lying flat; in dry country its banks are green (on a world where life settles by its own needs, `biomeAt` has said so already). It runs on over bare rock (a river that stopped there would end in nothing) and begins under the snow. */
function grownRiver(w: World, t: Tile, k: number, fp: number): void {
  const [, , , , off, half] = UNDER;
  if (half <= 0 || fp > RIVER_COARSE) return;
  // (ICE has one word for all lakes: the snow's edge runs over none of them.)
  const frozen = UNDER[16] > 0 && UNDER[10] > 0 && landUnder.ice !== null ? landUnder.ice.frozen(w, P[0], P[1], P[2], t.height[k]) : frozenAt(w, t.biome[k], P[0], P[1], P[2], t.height[k]);
  if (frozen) {
    // (A river lies under the snow. A lake is ice, as wide as it is: or the snow's edge cut it off along a line.)
    if (UNDER[16] <= 0) return;
    t.biome[k] = BIOME.SEA_ICE;
    t.slope[k * 3] = t.slope[k * 3 + 1] = t.slope[k * 3 + 2] = 0;
    if (w.eight) t.raw[k * 3] = t.raw[k * 3 + 1] = t.raw[k * 3 + 2] = 0;
    return;
  }
  if (off < Math.max(half, fp * RIVER_LEAST)) {
    t.biome[k] = UNDER[16] > LAKE_DEEP ? BIOME.SEA : BIOME.SHELF;
    t.slope[k * 3] = t.slope[k * 3 + 1] = t.slope[k * 3 + 2] = 0;
    if (w.eight) t.raw[k * 3] = t.raw[k * 3 + 1] = t.raw[k * 3 + 2] = 0;
  } else if (off < Math.max(half * RIVER_GREEN, RIVER_GREEN_LEAST) && ((!w.grown && BANKS.has(t.biome[k])) || MUDS.has(t.biome[k])) && !(w.seas !== undefined && t.biome[k] === BIOME.SALT)) t.biome[k] = t.biome[k] === BIOME.SAVANNA ? BIOME.FOREST : BIOME.GRASS;
}

/** For a sample past a tile's edge (`beside`): `slopeBeside` there, asked before it, as it reads other places. */
const SLOPE_BESIDE = new Float64Array(1);
/**
 * One sample of a tile's ground, `k` where it lies in `t`: its height, slope and biome (its rivers and lakes among them, but not the small streams: `streams`), at (a, b) of the face, (gi, gj) counted over the whole face. `net` its rivers, once they are there.
 * `of`: `t` itself; or, for a sample past that tile's edge (`beside`), the tile it is asked for.
 */
function bakeSample(w: World, t: Tile, of: Tile, k: number, a: number, b: number, gi: number, gj: number, net: RiverNet | null, fine: boolean): void {
  facePoint(t.face, a, b, P);
  placeIn(w, t, of, k, footprintAt(t.level, a, b), a, b, gi, gj, net, fine);
}
/** The same at the unit point in `P`, looked at `fp` radians fine: the one place where all the lands meet. */
function placeIn(w: World, t: Tile, of: Tile, k: number, fp: number, a: number, b: number, gi: number, gj: number, net: RiverNet | null, fine: boolean): void {
  let grown = landUnder.read !== null && landUnder.read(w, P[0], P[1], P[2], fp);
  if (grown && w.reefs !== undefined) {
    // (REEFS AND RINGS, grown/reefs.ts: a string's island keeps its own shape, whose rim and lagoon are finer than the grown land's net; along a coast the reef lies on the grown floor.)
    LAID[0] = 0;
    if (nearIsle(w.reefs, P[0], P[1], P[2]) || (UNDER[0] < 0 && UNDER[0] > -0.2)) sample(w, P[0], P[1], P[2], fp, true);
    if (onIsle(w)) grown = false;
    // (No coral in a river's mud.)
    else if (w.deltas !== undefined && LAID[0] !== 0 && muddy(w.deltas, P[0], P[1], P[2])) LAID[0] = 0;
  }
  landUnder.on = grown;
  let h: number;
  /** DELTAS: what lies here of what a river built (0: nothing). */
  let lies = 0;
  // (CANYONS IN BEDS: where the beds have made the land steeper, how steep it is without them.)
  const wall = grown && BEDS.beds && Math.sqrt(UNDER[1] * UNDER[1] + UNDER[2] * UNDER[2] + UNDER[3] * UNDER[3]) > UNDER[17] * 1.2 + 2 ? UNDER[17] * RELIEF * (w.eight ? 3 : 1) : -1;
  if (grown) {
    if (fp < GROWN_FINE && UNDER[16] <= 0 && !plainFloor(w)) {
      // (DELTAS: the fine noise is the old ground's. What the river built lies over it.)
      const built = w.deltas !== undefined && FAN[0] > NOWHERE;
      if (built) for (let n = 0; n < 4; n += 1) UNDER[n] = BEFORE[n];
      fineOver(w, P[0], P[1], P[2], fp);
      if (built) UNDER[0] = landed(UNDER[0], UNDER, 1, true);
    }
    h = UNDER[0];
    if (w.deltas !== undefined) lies = liesOn(w, h, P[0], P[1], P[2]);
    // (ICE: a lake's face is level, whatever its bed.)
    if (UNDER[9] > 0 && h < UNDER[9]) {
      h = UNDER[9];
      UNDER[1] = UNDER[2] = UNDER[3] = 0;
    } else UNDER[9] = 0;
    for (let n = 0; n < 3; n += 1) RAW[n] = OUT[n + 1] = UNDER[n + 1];
  } else h = sample(w, P[0], P[1], P[2], fp, true);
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
  // (On grown land it is asked of the land itself: of no parent, which may still have the ground of before.)
  const bs = grown ? biomeSlopeOn(w, fp, own) : fp >= BIOME_FOOTPRINT || of.parent === null ? own : of === t ? readTile(of.parent, of.parent.biomeSlope, a, b) : SLOPE_BESIDE[0];
  t.biomeSlope[k] = wall < 0 ? bs : -wall;
  // `sample` left the plate's edge in OUT for the volcanic worlds' lava: biomeAt reads it straight after.
  // (Round eight: a biome's edge a narrow seam, but the full dither again between one green and another.)
  const dither = BAYER4[(gi & 3) + ((gj & 3) << 2)];
  // (TERRAIN READABLE: no dither at all. Tied to the ground as it was, it drew each edge as a net of single dots that came and went as the picture's
  // own cells passed over them; globe.ts `kindIn` runs the edge smoothly between the samples instead.)
  const jitter = w.read ? 0.5 : w.eight ? 0.5 + (dither - 0.5) * 0.25 : dither;
  // (`waterAt` knows today's rivers, which do not run on grown land: that has its own, read with it.)
  const water = grown ? (w.grown && landUnder.water !== null ? landUnder.water(w, P[0], P[1], P[2], h, fp) : null) : waterAt(w, net, P[0], P[1], P[2], h, fp);
  let biome = biomeAt(w, P[0], P[1], P[2], h, bs, jitter, water, fp);
  if (w.eight && !w.read && !w.grown) {
    const full = biomeAt(w, P[0], P[1], P[2], h, bs, 0.5 + (dither - 0.5) * 1.6, null, fp);
    if (GREEN.has(biome) && GREEN.has(full)) biome = full;
  }
  // (ICE has its own word on where snow lies, and on what its lakes are.)
  const lake = grown && UNDER[9] > 0;
  // (DELTAS: what lies on the land a river built, over a dried floor too: the river washes it.)
  if (lies > 0 && !isSea(biome) && !frozenAt(w, biome, P[0], P[1], P[2], h)) biome = lies === 1 ? BIOME.SAND : lies === 2 ? BIOME.WETLAND : BIOME.GRASS;
  else lies = 0;
  const floor = w.seas !== undefined && LEFT.floor && lies === 0;
  // (Not on the floor a sea left, nor in a lake that is paid for: `grownRiver` says whether that is frozen.)
  if (grown && UNDER[10] > 0 && landUnder.ice !== null && !floor && lies === 0 && UNDER[16] <= 0) biome = lake ? (landUnder.ice.frozen(w, P[0], P[1], P[2], h) ? BIOME.SEA_ICE : BIOME.SHELF) : landUnder.ice.kind(w, P[0], P[1], P[2], h, bs, fp, biome);
  // T4b: the dunes over the sand seas, added after the biome (they do not change it), from biomeAt's climate.
  // (THE SEAS THAT SHRINK: a dried floor has its own relief, its cracks and ridges, and stays over the water; no dune blows over it.)
  if (floor) {
    t.height[k] = Math.max(DRY, h + RELIEF_LAID[0]);
    for (let n = 0; n < 3; n += 1) {
      t.slope[k * 3 + n] += RELIEF_LAID[n + 1];
      if (w.eight) t.raw[k * 3 + n] += RELIEF_LAID[n + 1];
    }
  }
  const sand = floor || lake || lies > 0 ? 0 : sandOf(w, h, wall < 0 ? bs : own);
  if (sand > 0) {
    if (w.dunes) {
      // (GROWN.dunes: combed by the world's own wind, and what lies there goes with it.)
      const stays = drySand(grown, sand, water);
      combedAt(w, P[0], P[1], P[2], fp, sand);
      if (stays < 1) for (let n = 0; n < 4; n += 1) DUNE[n] *= stays;
      COVER[0] *= stays;
      biome = groundUnder(w, biome, h, sand);
      // (Where the sand's country thins out its tint is of the ground, not of a dune: by a river it is the thinner one.)
      if (stays < 0.5 && biome === BIOME.HALF_SAND) biome = BIOME.THIN_SAND;
    } else dunesAt(w, P[0], P[1], P[2], fp, sand);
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
  t.biome[k] =w.kind === 'airless' && w.past === undefined && (biome === BIOME.MARE || biome === BIOME.REGOLITH) && h < SHORE_GATE && h > -SHORE_GATE ? shoreAt(w, fp, jitter) : biome;
  // T5: the valleys carved, then water where a channel or a lake's surface is (its soft edge dithered by the cell's
  // own Bayer, as every biome edge is), flat and lying at the lake's level; frozen in ice and snow.
  if (grown) {
    if (!isSea(t.biome[k])) grownRiver(w, t, k, fp);
  } else if (net !== null && !onIsle(w) && !isSea(t.biome[k]) && !(w.eight && BRUSH_ROCK[0] > 0.02)) {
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
    if (w.dunes && sand > 0 && (RO.carve > 0 || RO.lake > 0.5)) sink(w, t, k, RO.lake > 0.5 ? 1 : RO.carve / Math.min(CARVE_MAX, CARVE_K * Math.sqrt(RO.flow)));
    if (RO.carve > 0) t.height[k] -= RO.carve;
    const ground = t.height[k];
    const water = RO.lake > 0.5 && ground < RO.level ? 1 : RO.river;
    // (A frozen stream on a face too steep to hold it lies under the snow: T7, it drew as white flecks on the rock.)
    const sunk = water > jitter && RO.lake <= 0.5 && frozenAt(w, t.biome[k], P[0], P[1], P[2], h) && Math.hypot(t.slope[k * 3], t.slope[k * 3 + 1], t.slope[k * 3 + 2]) > FROZEN_STEEP;
    // (Round eight: no river or stream drawn on bare rock, nor on snow and ice but on an ice world; lakes stay.)
    if (RO.lake > 0.5 && w.kind === 'eye' && SCORCHED.has(t.biome[k])) {
      if (ground < RO.level) t.biome[k] = BIOME.SALT;
    } else if (water > jitter && !sunk && !(w.eight && RO.lake <= 0.5 && noWater(w, t.biome[k]))) {
      t.biome[k] = frozenAt(w, t.biome[k], P[0], P[1], P[2], h) || isFrozen(w) ? BIOME.SEA_ICE : BIOME.SHELF;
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

/** The slope a kind of ground is told by at a place past a tile's edge: what the tile beside it reads there off its own parent (`bakeSample`), worked out from the samples of that. */
function slopeBeside(w: World, t: Tile, a: number, b: number): number {
  const p = t.parent;
  if (p === null) return 0;
  if (a >= p.a0 && b >= p.b0 && a <= p.a0 + p.side && b <= p.b0 + p.side) return readTile(p, p.biomeSlope, a, b);
  const n = (1 << p.level) * STEPS;
  const u = ((a + 1) / 2) * n;
  const v = ((b + 1) / 2) * n;
  const i = Math.min(n - 1, Math.floor(u));
  const j = Math.min(n - 1, Math.floor(v));
  let sum = 0;
  for (let c = 0; c < 4; c += 1) {
    const share = ((c & 1) === 1 ? u - i : 1 - u + i) * (c >> 1 === 1 ? v - j : 1 - v + j);
    if (share <= 0) continue;
    const x = ((i + (c & 1)) / n) * 2 - 1;
    const y = ((j + (c >> 1)) / n) * 2 - 1;
    const fp = footprintAt(p.level, x, y);
    if (fp < BIOME_FOOTPRINT && p.parent !== null) sum += share * slopeBeside(w, p, x, y);
    else {
      facePoint(p.face, x, y, P);
      sample(w, P[0], P[1], P[2], fp, true);
      sum += share * Math.sqrt(OUT[1] * OUT[1] + OUT[2] * OUT[2] + OUT[3] * OUT[3]) * RELIEF * (w.eight ? 3 : 1);
    }
  }
  return sum;
}
/** The kind of ground at a sample past a tile's edge, (i, j) from its first one: what the tile beside it has there before it is tidied; -1 past the face. */
let aside: Tile | null = null;
function beside(w: World, t: Tile, i: number, j: number, net: RiverNet | null): number {
  const [gi, gj, n] = [t.i * STEPS + i, t.j * STEPS + j, (1 << t.level) * STEPS];
  if (gi < 0 || gj < 0 || gi > n || gj > n) return -1;
  aside ??= makeTile(0, 0, 0, 0, null, true);
  aside.face = t.face;
  aside.level = t.level;
  const [a, b] = [t.a0 + (i / STEPS) * t.side, t.b0 + (j / STEPS) * t.side];
  if (footprintAt(t.level, a, b) < BIOME_FOOTPRINT && t.parent !== null && !(landUnder.read !== null && landUnder.read(w, 0, 1, 0, 1))) SLOPE_BESIDE[0] = slopeBeside(w, t, a, b);
  bakeSample(w, aside, t, 0, a, b, gi, gj, net, false);
  return aside.biome[0];
}

/**
 * What a tile `level` deep would have at (a, b) of a face, for whoever goes by the ground without baking it (fire-land.ts): its kind; its height in `THERE`. `slope`: the slope its kind is told by, where that is not
 * grown land's own. Its river is there (no small stream).
 */
export const THERE = { h: 0 };
let there: Tile | null = null;
export function bakedAt(w: World, face: number, level: number, a: number, b: number, slope: number, net: RiverNet | null): number {
  there ??= makeTile(0, 0, 0, 0, null, true);
  there.face = face;
  there.level = level;
  aside ??= makeTile(0, 0, 0, 0, null, true);
  // (`aside` stands for its parent: it only says that there is one.)
  aside.parent = there;
  SLOPE_BESIDE[0] = slope;
  bakeSample(w, there, aside, 0, a, b, 0, 0, net, false);
  THERE.h = there.height[0];
  return there.biome[0];
}

/**
 * What a tile would have at a unit point, looked at `fp` radians fine, whichever tile that were: into the tile given back (its first sample), and what the grown land said there into `UNDER`. For the one door to it all, `land-at.ts`; nobody else asks here.
 */
export function readPlace(w: World, x: number, y: number, z: number, fp: number, net: RiverNet | null): Tile {
  there ??= makeTile(0, 0, 0, 0, null, true);
  aside ??= makeTile(0, 0, 0, 0, null, true);
  aside.parent = there;
  // (The world's own land tells its kinds by a broader slope than a near look has: grown land says so itself.)
  if (fp < BIOME_FOOTPRINT && !(landUnder.read !== null && landUnder.read(w, x, y, z, 1))) {
    sample(w, x, y, z, BIOME_FOOTPRINT, true);
    SLOPE_BESIDE[0] = Math.sqrt(OUT[1] * OUT[1] + OUT[2] * OUT[2] + OUT[3] * OUT[3]) * RELIEF * (w.eight ? 3 : 1);
  }
  P[0] = x;
  P[1] = y;
  P[2] = z;
  UNDER.fill(0);
  UNDER[4] = 9;
  placeIn(w, there, aside, 0, fp, 0, 0, 0, 0, net !== null && net.baked && net.active ? net : null, false);
  return there;
}
/** The river or lake of today's kind at the place last read (`readPlace`, where no land is grown). */
export { RO as RIVER_THERE };

/** Bake one tile: every sample's height, slope and biome (with its rivers and lakes once `net` is baked). */
export function bakeTile(w: World, t: Tile, clock: number, net: RiverNet | null = null): void {
  const wet = net !== null && net.baked && net.active ? net : null;
  // (The small streams belong to today's rivers: none where the land is grown.)
  const fine = wet !== null && t.level >= STREAM_LEVEL && !(landUnder.read !== null && landUnder.read(w, 0, 1, 0, 1));
  for (let sj = 0; sj < TILE; sj += 1) {
    const b = t.b0 + (sj / STEPS) * t.side;
    for (let si = 0; si < TILE; si += 1) bakeSample(w, t, t, sj * TILE + si, t.a0 + (si / STEPS) * t.side, b, t.i * STEPS + si, t.j * STEPS + sj, wet, fine);
  }
  if (fine) streams(t, wet);
  // (With small streams in it a tile is tidied by itself: what lies past its edge is asked without them.)
  if (w.grown) tidy(t.biome, TILE, LIVING, fine ? null : (i, j) => beside(w, t, i, j, wet));
  if (w.reefs !== undefined) sweep(t.biome, TILE, REEFY, BIOME.REEF, 2);
  t.kinds = null;
  t.born = clock;
  t.asked = false;
}

/** No sand lies in a river that is grown, nor blows onto its bank: it is swept away for so far beside it (radians). And where a hill of the grown land is all but too steep or too high for sand, no dune runs up it. */
const SWEPT = 0.0035;
const THINS = 0.12;
/** Water holds the ground it wets: so much of a stream's or a lake's own green, and no sand is loose there. */
const DAMP_FROM = 0.03;
const DAMP = 0.22;
/** LANDS TOGETHER, the order at a place: water, then what a dried sea left, then loose sand, then who lives there. How much of its sand stays loose (0 to 1): water comes first, and what it wets. */
function drySand(grown: boolean, sand: number, water: Water | null): number {
  let stays = water === null ? 1 : 1 - smooth(DAMP_FROM, DAMP, Math.max(water.stream, water.lake));
  if (grown) {
    stays *= smooth(0, THINS, sand);
    if (UNDER[5] > 0) stays *= smooth(0, SWEPT, UNDER[4] - UNDER[5]);
  }
  return stays;
}

/** GROWN.dunes: no dune stands in a lake or a river's bed: those of the last `combedAt` sink into the valley, `deep` its share of its deepest (gone from half way down). */
function sink(w: World, t: Tile, k: number, deep: number): void {
  const gone = deep >= 0.5 ? 1 : deep > 0 ? deep * 2 : 0;
  t.height[k] -= DUNE[0] * gone;
  for (let n = 0; n < 3; n += 1) {
    t.slope[k * 3 + n] -= DUNE[1 + n] * gone;
    if (w.eight) t.raw[k * 3 + n] -= DUNE[1 + n] * gone;
  }
  if (gone > 0.5 && (t.biome[k] === BIOME.LOOSE_SAND || t.biome[k] === BIOME.HALF_SAND)) t.biome[k] = BIOME.THIN_SAND;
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
      t.biome[k] = iced(t, a, b, k, net.world) || isFrozen(net.world) ? BIOME.SEA_ICE : BIOME.SHELF;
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
      const kinds = PRACTISED - 4;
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
/** The kinds of ground worlds have today (up to SALT). Those after it are the new lands', each behind a switch that is off: dealt in as well (2026-12-25, for an afternoon) they took the turns of the true ones, which were then practised at one or two slopes for five. Whoever switches one on widens this: `check-terrain-soft-landing` asks for it by itself. */
const PRACTISED = BIOME.SALT + 1;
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
  // (Where the ground may be grown land it eases over, as when land comes: never at a stroke.)
  if (landUnder.read !== null) return landCame(wt, () => true);
  const all: Tile[] = [];
  const walk = (t: Tile) => {
    if (!t.asked) all.push(t);
    for (const c of t.children) if (c !== null) walk(c);
  };
  for (const r of wt.roots) walk(r);
  all.sort((p, q) => p.level - q.level);
  wt.stale = all;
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
  // (Land that came is taken in first: the tiles it makes stale are the helpers' work, who are not asked where nothing is wanted.)
  if (landUnder.read !== null) turnLand(wt, clock, frame);
  const hand = handOf(wt);
  const helped = hand !== null && hand.ready(wt);
  let baked = 0;
  if (hand !== null && helped) {
    const dry = !wt.rivers.baked;
    baked += hand.land(wt);
    if (dry && wt.rivers.baked) bakeAgain(wt);
    if (!wt.rivers.baked) hand.rivers(wt);
  } else if (!wt.rivers.baked && ms > 0) {
    // T5: the rivers take half this budget until done (the tiles the rest); then every tile baked dry waits to be baked again.
    ms /= 2;
    if (bakeRiversSome(wt.rivers, ms)) bakeAgain(wt);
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
      if (t.again != null) {
        const again = makeTile(t.face, t.level, t.i, t.j, t.parent, wt.world.eight);
        bakeTile(wt.world, again, t.born, wt.rivers);
        putIn(wt, t, { height: again.height, slope: again.slope, raw: again.raw, biome: again.biome, biomeSlope: again.biomeSlope }, t.born, wt.tick ?? 0);
      } else bakeTile(wt.world, t, t.born, wt.rivers);
      baked += 1;
    }
  }
  if (wt.count > MOST_TILES) letGo(wt);
  return baked;
}

/* ------------------------------------------------------------------ land that comes after its tiles were baked */

/** Tiles no picture has drawn yet, baked anew at once where grown land came in meanwhile (true: there was some to do; a tile a call): nothing of the old ground is there to ease out. */
export function bakeUnseen(wt: WorldTiles): boolean {
  const next = wt.roots.findIndex((_, n) => n >= (wt.unseen ?? 0));
  if (next < 0) {
    wt.taken = wt.tick;
    return false;
  }
  wt.unseen = next + 1;
  bakeTile(wt.world, wt.roots[next], wt.roots[next].born, wt.rivers);
  return true;
}

/** How long a tile's old ground takes to give way to the new (seconds of the clock). */
const TURNS = 0.8;
/** Its kinds of ground change in so many steps, a share of its samples at each, so that their fine map (globe.ts `fineOf`) is not made anew for every picture. */
const KIND_STEPS = 5;
/** So many arrivals are remembered, for tiles that were out with a helper when they came. */
const CAME_MOST = 80;

/** Grown land came (or went): the tiles that `touches` says it changes are baked again, coarsest first, and ease over, all together. Called after every helper was told of it. */
export function landCame(wt: WorldTiles, touches: (t: Tile) => boolean): void {
  wt.tick = (wt.tick ?? 0) + 1;
  (wt.came ??= []).push({ tick: wt.tick, touches });
  if (wt.came.length > CAME_MOST) wt.came.shift();
}
/** A tile's answer: put in at once, or kept until its batch is whole; false where it is to be asked for again. `tick`: what land had come when it was sent. */
export function putIn(wt: WorldTiles, t: Tile, got: Baked, clock: number, tick: number): boolean {
  // (Land that came while it was out: a new tile is asked for once more, not shown with the ground of before; one there already is in the next batch.)
  const old = wt.came?.some((c) => c.tick > tick && c.touches(t)) === true;
  if (old && t.asked) return false;
  if (t.again != null && !t.asked) t.again.got = got;
  else {
    Object.assign(t, got);
    t.kinds = null;
    t.born = clock;
    t.asked = false;
    t.turn = null;
    t.again = null;
  }
  if (old) (wt.late ??= new Set()).add(t);
  return true;
}
/** One picture's share of it: a new batch begun once the one before is in, a whole batch set easing, and what eases taken on. */
function turnLand(wt: WorldTiles, clock: number, frame: number): void {
  if (wt.batch !== undefined && wt.batch.length > 0) {
    const batch = wt.batch.filter((t) => t.parent === null || t.parent.children.includes(t));
    // (Those not looked at any more are not waited for.)
    if (batch.every((t) => t.again?.got != null || (t.parent !== null && t.used < frame - STALE_FRAMES))) {
      wt.easing ??= [];
      for (const t of batch) {
        const next = t.again?.got;
        if (next == null) continue;
        t.turn = { next, from: { height: t.height.slice(), slope: t.slope.slice(), raw: t.raw.slice(), biome: t.biome.slice(), biomeSlope: t.biomeSlope }, since: clock, kinds: 0 };
        t.biomeSlope = next.biomeSlope;
        if (!wt.easing.includes(t)) wt.easing.push(t);
      }
      // (What was not waited for goes: it is asked for anew when it is seen again.)
      for (const t of batch) if (t.again?.got == null) drop(wt, t);
      for (const t of batch) t.again = null;
      wt.batch = [];
    } else wt.batch = batch;
  }
  if ((wt.batch?.length ?? 0) === 0 && ((wt.tick ?? 0) > (wt.taken ?? 0) || (wt.late?.size ?? 0) > 0)) {
    const news = (wt.came ?? []).filter((c) => c.tick > (wt.taken ?? 0));
    wt.taken = wt.tick;
    const batch: Tile[] = [];
    const walk = (t: Tile): boolean => {
      let kept = false;
      for (const c of t.children) if (c !== null && walk(c)) kept = true;
      if (t.asked) return true;
      if (wt.late?.has(t) !== true && !news.some((c) => c.touches(t))) return true;
      if (!kept && t.parent !== null && t.used < frame - STALE_FRAMES) {
        drop(wt, t);
        return false;
      }
      batch.push(t);
      return true;
    };
    for (const r of wt.roots) walk(r);
    wt.late?.clear();
    batch.sort((p, q) => p.level - q.level);
    for (const t of batch) {
      t.again = { got: null };
      if (!wt.stale.includes(t)) wt.stale.push(t);
    }
    wt.batch = batch;
  }
  if (wt.easing === undefined || wt.easing.length === 0) return;
  wt.easing = wt.easing.filter((t) => ease(t, clock));
}
/** A tile and all under it let go. */
function drop(wt: WorldTiles, t: Tile): void {
  if (t.parent === null) return;
  const at = t.parent.children.indexOf(t);
  if (at < 0) return;
  t.parent.children[at] = null;
  const count = (q: Tile): void => {
    wt.count -= 1;
    for (const c of q.children) if (c !== null) count(c);
  };
  count(t);
  wt.wanted = wt.wanted.filter((q) => {
    for (let p: Tile | null = q; p !== null; p = p.parent) if (p === t) return false;
    return true;
  });
}
/** Whether land that came is not all in the tiles yet. */
export const landTurns = (wt: WorldTiles): boolean => (wt.tick ?? 0) > (wt.taken ?? 0) || (wt.batch?.length ?? 0) > 0 || (wt.easing?.length ?? 0) > 0 || (wt.late?.size ?? 0) > 0;
const between = (a: Float32Array, b: Float32Array, to: Float32Array, k: number): void => {
  for (let i = 0; i < to.length; i += 1) to[i] = a[i] + (b[i] - a[i]) * k;
};
/** One tile's ground on its way at `clock`; false once it is there. Its samples on an edge go as its neighbour's do. */
function ease(t: Tile, clock: number): boolean {
  const turn = t.turn;
  if (turn == null) return false;
  const { from, next } = turn;
  // (No time to speak of, as for a picture that stands alone: there at once.)
  const done = !(clock - turn.since < TURNS && clock >= turn.since);
  if (done) {
    Object.assign(t, next);
    t.kinds = null;
    t.turn = null;
    return false;
  }
  const s = (clock - turn.since) / TURNS;
  const k = s * s * (3 - 2 * s);
  between(from.height, next.height, t.height, k);
  between(from.slope, next.slope, t.slope, k);
  between(from.raw, next.raw, t.raw, k);
  // (Not all tiles in the same picture.)
  const step = Math.floor(s * KIND_STEPS + ((t.i * 5 + t.j * 3) & 7) / 8) + 1;
  if (step === turn.kinds) return true;
  turn.kinds = step;
  let other = false;
  for (let i = 0; i < from.biome.length; i += 1) {
    if (from.biome[i] === next.biome[i]) continue;
    // (Which goes when, by where it lies on the ground: a sample two tiles share goes in both.)
    const x = t.i * STEPS + (i % TILE);
    const y = t.j * STEPS + Math.floor(i / TILE);
    const to = (hash32(x, y, t.level) >>> 0) / 4294967296 < step / (KIND_STEPS + 2) ? next.biome[i] : from.biome[i];
    if (t.biome[i] !== to) {
      t.biome[i] = to;
      other = true;
    }
  }
  if (other) t.kinds = null;
  return true;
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
