/**
 * PAPER LAND (Luke, 2026-12-23: "for the terrain, paper is in a great direction, since its readable and from afar it even feels map like, its
 * just missing something so can you expand on it, and implement the best ideas"; docs/lanes/paper-land/): the ground as stacked cut sheets. The
 * land's own heights are cut in level sheets with sheer edges: one tone on a sheet, a wall at its edge, lit or dark by the sun, and its shadow below.
 *
 * A finish beside the readable one (read.ts), over the same samples, clouds, haze and night: globe.ts takes the samples as it does, then this file
 * works out every cell's height from the tiles (`paperHeights`) and paints the sheets (`paperBlock`) where the readable ground would be painted.
 *
 * - NOTHING IS DRAWN THAT IS NOT AT LEAST TWO CELLS WIDE (the coordinator's law, from what Luke saw in the first film: "i can see a lot of visual
 *   artificts"). So the step between sheets goes by how large it is on the screen at that place: `sStep`, from how coarse the picture is there and
 *   how steep the land lies about it. Toward the horizon, and on a steep mountain, the sheets are fewer and thicker.
 * - THE STEP HALVES AND DOUBLES WITHOUT A BREAK. The edges of the thicker sheets are always edges of the thinner ones too. Between them a new edge
 *   leaves the old one, and climbs to the middle of the sheet as the step goes from one to the half of it (`split`). So over the land one edge
 *   forks into two, and coming down a sheet splits in two; no edge ever ends in the open.
 * - AN EDGE LIES WHERE THE WORLD HAS IT. The ground the sheets are cut from is a smooth one of its own, kept with each tile (paper-sheet.ts) and one level coarser than the
 *   readable ground's (`sheetTile`), so no shape in it is smaller than the picture's samples can tell. Its height is read at each sample, and a cell between them has its height
 *   and its slope from the one smooth curve through the four samples each way (`Patch`): the outlines are cut with a calm hand, without crumbs, and stay put on the land.
 */
import { mix, shade } from '../../engine';
import { BIOME, BIOMES, isSea } from './biome';
import { DISSOLVE, FA, MOST_LEVEL, TILE, faceOf, finest, type Tile, type WorldTiles } from './tiles';
import { TONES } from './palette';
import { sample, type World } from './planet';
import { changesAt, hueOf } from './hue';
import { kindsOn } from './read';
import { FAMILIES, PLACES, STAMP, WATER, sheetOf } from './paper-sheet';
import { castAt, castSome, CAST_MS, fallOf, shadeBy } from './paper-shadow';

/** STRATA C's own switch: off, every wall is the colour of its sheet. */
export const STRATA = { on: true };
/** The one switch. Off, the ground is the readable one, to the bit. (A drawing switch only: no world and no tile differs by it.) */
export const PAPER = { on: false };
/** How much taller than the readable ground this one stands up close in (raycast.ts): a land of sheets has to have height. */
export const PAPER_TALL = 1.6;
/** How much of that stands up from so high over the world (radii): from much farther up than the readable ground, and little by little, for a wall that grows quickly is a jump. */
export function paperRise(high: number): number {
  const t = (RISES_FROM - high) / (RISES_FROM - RISES_FULL);
  return t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
}
const RISES_FROM = 0.1;
const RISES_FULL = 0.015;
/** How far apart its samples stand on the screen (cells; a whole share of 60: CURVE): its surface runs in a smooth curve between them. */
export const PAPER_STRIDE = 6;

const STEPS = TILE - 1;
/** How wide a sheet is on the screen where the land lies as it does about there (cells). */
const SHEET_CELLS = 11;
/** ...and near the ground, where its walls stand and are known by their faces. */
const SHEET_CELLS_NEAR = 4;
/** The least step from one radius up (heights), and how slowly it falls with the camera's height: what a plain is cut by. */
const STEP_AT_ONE = 0.035;
const STEP_FALLS = 0.28;
/** Every fifth edge is the heavy one. */
const HEAVY = 5;
/** An edge's width and a heavy one's where its wall is too low to be seen; the tallest a wall is drawn (cells). */
const WIDE = 2;
const WIDE_HEAVY = 3;
/** Near the ground (whole at NEAR_WHOLE radii over it, gone by NEAR_FROM) a sheet is at least this thick (heights), and its wall about this tall on the screen (cells). */
const SHEET_NEAR = 0.05;
const NEAR_WHOLE = 0.03;
// (Not before the land begins to stand up, RISES_FROM: from 0.2 it came in all in one picture there, and half the edges went at once.)
const NEAR_FROM = RISES_FROM;
const WALL_LEAST = 2.6;
const WALL_ENOUGH = 3.5;
/** A wall stands (`paperStand`) from this tall up, whole from the second on (cells); under it its edge is a painted one. */
const STANDS_FROM = 1.5;
const STANDS_WHOLE = 3;
/** STRATA C (Luke, 2026-12-23: "C"): where the land about lies steeper than this (heights a radian) a wall shows its bed's own colour, by its height and its world. A wall this tall (cells) shows two. */
const CUT_FROM = 9;
/** ...and as the walls begin to stand only on the steepest, spreading from them. */
const CUT_FIRST = 40;
const CUT = { at: CUT_FROM };
const BEDS = 7;
const BED = 1 / 16;
const TWO_BEDS = 12;
/** A shadow's soft edge (a share of a sheet's step). */
const SOFT = 0.1;
/** How far a sheet's own edge shades it, for the sun that is there. */
const SHADES = 1.12;
/** No shadow (paper-shadow.ts). */
const NONE = -1;
/** Heights are counted from this far down, so that none is under nought (a whole number of the thickest step). */
export const LIFT = 8;

/** What one picture hands over: globe.ts's samples, its camera's numbers, and its own ways of finding a kind and laying haze, dusk and night. */
export type PaperView = {
  GW: number;
  GH: number;
  SN: number;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  width: number;
  height: number;
  /** The camera's height over the ground (radii), and how tall the ground stands up there (heights to radii; 0 from high up). */
  high: number;
  world: World;
  wt: WorldTiles;
  frame: number;
  lift: number;
  /** Where the camera is (the planet's frame; null: the world is seen as a disc from straight out), and how many cells a radian is at the picture's middle. */
  camera: { px: number; py: number; pz: number } | null;
  focal: number;
  /** How upright the camera is held (1: the ground's up is the screen's; 0: on its side): how far down the screen a sheet's drop goes. */
  upright: number;
  clock: number;
  Px: number;
  Py: number;
  Pz: number;
  pixels: Uint32Array;
  pal: Uint32Array;
  /** Its inks are a layer's own (HEAT: each kind by how warm it is, `seeing/looking.ts`): none is taken for another, nor lightened toward white. */
  told: boolean;
  white: number;
  sA: Float32Array;
  sB: Float32Array;
  sTile: (Tile | null)[];
  sFine: Float32Array;
  sBiome: Uint8Array;
  sQx: Float32Array;
  sQy: Float32Array;
  sQz: Float32Array;
  sMu: Float32Array;
  sPart: Float32Array;
  /** The clouds over the samples (null: none), and the cover that hides the ground whole. */
  sCloud: Float32Array | null;
  solid: number;
  /** How much of its world's own hue each sample has (over a half: that hue). */
  sHued: Float32Array;
  hazeAt: (s00: number, mu: number, part: number) => number;
  veil: (from: number, sky: number, part: number) => number;
  /** The colour `c` of a cell of a kind with the sun this low: into night, life's lights and the warm band. */
  lowSun: (c: number, biome: number, tone: number, mu: number, s00: number, fu: number, fv: number) => number;
  /** The night's one colour of each kind of ground, where it has but one (null: starlight or lights are on it). */
  darkInks: Uint32Array | null;
  /** The sun's height under which `lowSun` is asked. */
  lowFrom: number;
};

/** Every cell's kind of ground (255: none). */
let cB = new Uint8Array(0);
/** The blocks that are water all through (1; 3, of more than one kind), or land by day (2); those a shadow's edge may cross (1; 2, all in the shade); those that go from one hue of their world to the other (1). */
let cWet = new Uint8Array(0);
let cShade = new Uint8Array(0);
let cTurns = new Uint8Array(0);
/** ...what is in each: water (1), land (2). */
let cAny = new Uint8Array(0);
/** At each sample: the ground's height (LIFT up), the one kind of ground about it (-1: there are more), the step between sheets there (its logarithm: 2 to this many heights), how many cells tall a wall of one height stands, how the ground rises toward the sun (as a share of how a sunray does: over 1, it stands in its own shade; under 0, it faces the sun), how high the shadow stands, and over a water's level. */
let sHigh = new Float32Array(0);
let sKind = new Int8Array(0);
let sStep = new Float32Array(0);
let sWall = new Float32Array(0);
let sLean = new Float32Array(0);
let sCast = new Float32Array(0);
let sOver = new Float32Array(0);
/** ...how steep the land lies about there (heights a radian). */
let sBroad = new Float32Array(0);
/** ...how much of the ground about there is water, where a lake can lie (0: none, or from high up). */
let sPool = new Float32Array(0);
/** Each cell's own sheet, how high it lies (LIFT up; 0: no ground), and how many rows under the smooth ground it is seen there: what `paperStand` goes by; and which cells are painted as an edge. */
let cBase = new Float32Array(0);
let cDrop = new Float32Array(0);
let cEdge = new Uint8Array(0);
/** ...how far apart two samples stand on the land where it is level, one behind the other (squared). */
let sApart = new Float32Array(0);

/** 2 to the power n, for a step's n from -20 up. */
const POWER = Float64Array.from({ length: 41 }, (_, n) => 2 ** (n - 20));
/** How far a new edge has come from the old one to the middle of its sheet (0 to 1), `part` of the way from the thinner step (0) to the thicker (1): it stands still at both ends for a while. */
export function split(part: number): number {
  const x = (0.8 - part) / 0.6;
  return x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
}

const reliefs = new WeakMap<World, number>();
/** How much a world's land rises and falls beside a middling one's (its lowest twentieth to its highest, by places of its own; once a world, a millisecond or so): a world of tall ranges has thicker sheets, not more. */
export function reliefOf(w: World): number {
  let r = reliefs.get(w);
  if (r === undefined) {
    const h: number[] = [];
    for (let n = 0; n < 400; n += 1) {
      const y = 1 - (2 * (n + 0.5)) / 400;
      const out = Math.sqrt(1 - y * y);
      const at = sample(w, Math.cos(n * 2.399963) * out, y, Math.sin(n * 2.399963) * out, 0.02, false);
      if (!w.hasSea || at > 0) h.push(at);
    }
    h.sort((p, q) => p - q);
    r = h.length < 20 ? 1 : Math.min(2.2, Math.max(0.6, (h[Math.floor(h.length * 0.95)] - h[Math.floor(h.length * 0.05)]) / 0.55));
    reliefs.set(w, r);
  }
  return r;
}


/** The least step for a camera this high over a world of such relief (heights). */
export const leastStep = (high: number, relief: number): number => STEP_AT_ONE * relief * Math.max(1e-6, high) ** STEP_FALLS;

/** Kinds that are land (what a cell's slope is taken over). */
const LAND = Uint8Array.from({ length: 256 }, (_, b) => (b < BIOMES * 2 && !isSea(b % BIOMES) ? 1 : 0));
const holds = (t: Tile, a: number, b: number): boolean => a >= t.a0 && a <= t.a0 + t.side && b >= t.b0 && b <= t.b0 + t.side;
/** The tile the sheets are cut from where the readable ground has `t`: the one above it. */
const sheetTile = (t: Tile): Tile => t.parent ?? t;

/** How steep a tile's ground is at each of its samples (heights a radian; kept with it), and between them. */
export function risesOf(t: Tile): Float32Array {
  const out = new Float32Array(TILE * TILE);
  const S = t.slope;
  for (let k = 0; k < out.length; k += 1) out[k] = Math.sqrt(S[k * 3] * S[k * 3] + S[k * 3 + 1] * S[k * 3 + 1] + S[k * 3 + 2] * S[k * 3 + 2]);
  t.rise = out;
  return out;
}
function riseIn(t: Tile, a: number, b: number): number {
  const R = t.rise ?? risesOf(t);
  const u = Math.min(STEPS, Math.max(0, ((a - t.a0) / t.side) * STEPS));
  const v = Math.min(STEPS, Math.max(0, ((b - t.b0) / t.side) * STEPS));
  const i = u >= STEPS ? STEPS - 1 : u | 0;
  const j = v >= STEPS ? STEPS - 1 : v | 0;
  const x = u - i;
  const k = j * TILE + i;
  return (R[k] * (1 - x) + R[k + 1] * x) * (1 - v + j) + (R[k + TILE] * (1 - x) + R[k + TILE + 1] * x) * (v - j);
}
/** How steep the land lies about a place (heights a radian), without its small shapes: off the tiles some levels up, going evenly from one to the next (`own`: globe.ts). */
const ABOUT = 3;
function riseAbout(t: Tile, a: number, b: number, own: number): number {
  let q = t;
  for (let n = 0; n < ABOUT && q.parent !== null; n += 1) q = q.parent;
  const mine = riseIn(q, a, b);
  return q.parent === null || t.level - q.level < ABOUT ? mine : riseIn(q.parent, a, b) * (1 - own) + mine * own;
}

/**
 * WHAT COVERS THE GROUND goes in here, and nowhere else (Luke, 2026-12-23: "i want a way of terrain gen that accounts for natural structures and biology and ecosytems"; another
 * piece works that map out). `COVER.at(world, tile, kinds)`, when one is set, may put other kinds into a tile's smooth ground (`kinds`: PLACES by PLACES, paper-sheet.ts) before it is
 * drawn from: a kind of its own has its own tone (`inkOf`) and its own edge, smooth and fixed to the land like every other. Null: the kinds of the land itself.
 */
export { COVER } from './paper-sheet';

/** The inks of this picture: per kind, by height (TINTS steps), a sheet, its edge toward the sun, its edge from it. Mixed when first asked for. */
export const TINTS = 10;
/** ...and each of those in the sun, at a shadow's soft edge and in the shade (by day: `dark` 1). */
export const PARTS = 9;
export const INK = new Int32Array((BIOMES * 2 + BEDS) * TINTS * PARTS);
/** From here on in INK: the beds. */
export const BEDS_FROM = BIOMES * 2 * TINTS * PARTS;
const SHEET = 0;
const LIT = 1;
const DARK = 2;
/** From this light up (of 255) a ground is pale: on it an edge toward the sun is drawn darker than the sheet, or it is white on white. */
const PALE = 165;
/** A bed's colour: from the world's own rock, sand and iron, by its number and the world's seed (the bench's numbers: docs/lanes/paper-land/NUMBERS.md). */
function bedOf(v: PaperView, bed: number): number {
  const ink = (b: number, tone: number): number => v.pal[b * TONES + tone];
  let h = Math.imul((v.world.seed | 0) ^ (bed * 0x9e3779b1), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  const roll = ((h ^ (h >>> 16)) >>> 0) / 2 ** 32;
  if (roll < 0.28) return mix(ink(BIOME.ROCK, 2), ink(BIOME.RUST, 2), 0.72);
  if (roll < 0.52) return mix(ink(BIOME.SAND, 2), v.white, 0.34);
  if (roll < 0.76) return mix(ink(BIOME.ROCK, 1), ink(BIOME.SEA, 1), 0.25);
  return mix(ink(BIOME.SAND, 2), ink(BIOME.RUST, 2), 0.36);
}
/** The bed (as a kind of its own, after the land's) whose edge lies `low` high. */
const bedAt = (low: number): number => BIOMES * 2 + (Math.round((low - LIFT) / BED) + BEDS * 64) % BEDS;
export function inkOf(v: PaperView, at: number): number {
  const part = at % 3;
  const shaded = ((at % PARTS) / 3) | 0;
  const tint = ((at / PARTS) | 0) % TINTS;
  const b = (at / PARTS / TINTS) | 0;
  const base = b >= BIOMES * 2 ? bedOf(v, b - BIOMES * 2) : v.pal[b * TONES + 2];
  if (WATER[b] === 1) {
    // (The sea is sheets too, each darker than the one over it; the coast's line darker than them all.)
    // (Ice on it is one tone, and under white: as the snow is.)
    let c = b % BIOMES === BIOME.SEA_ICE ? shade(base, 0.96) : shade(base, tint < LAKE_TINT ? SEA_TONES[tint] : 1 - (1 - LAKE_TONES[Math.min(1, tint - LAKE_TINT)]) * LAKE.by);
    if (part === DARK) c = cool(shade(base, 0.66), 1);
    if (shaded > 0) c = cool(c, shaded === 1 ? 0.5 : 1);
    INK[at] = c;
    return c | 0;
  }
  // (Higher is paler, as on a map: a tone of its own to a sheet, close to its neighbours'.)
  // (On pale ground, snow and ice, the steps are smaller: it is kept under white for his eyes, palette.ts SOFT.)
  const pale = 0.3 * (base & 255) + 0.59 * ((base >>> 8) & 255) + 0.11 * ((base >>> 16) & 255) > PALE;
  if (v.told) {
    let c = part === SHEET ? base : shade(base, part === LIT ? 1.25 : 0.62);
    if (shaded > 0) c = shade(c, shaded === 1 ? 0.8 : 0.62);
    INK[at] = c;
    return c | 0;
  }
  const sheet = b >= BIOMES * 2 ? base : pale ? shade(base, Math.min(1.04, 0.88 + 0.035 * tint)) : mix(shade(base, Math.min(1.05, 0.78 + 0.075 * tint)), v.white, Math.min(0.4, 0.05 * Math.max(0, tint - 2)));
  const light = 0.3 * (sheet & 255) + 0.59 * ((sheet >>> 8) & 255) + 0.11 * ((sheet >>> 16) & 255);
  let c = part === SHEET ? sheet : part === LIT ? (b >= BIOMES * 2 ? mix(sheet, v.white, 0.3) : light > PALE ? cool(sheet, 0.42) : mix(sheet, v.white, 0.5)) : cool(shade(sheet, light > PALE ? 0.6 : 0.66), 1);
  if (shaded > 0) c = cool(c, shaded === 1 ? 0.5 : 1);
  INK[at] = c;
  return c | 0;
}

/** Per kind as the tiles have it, the kind it is drawn as: the first with its ink; and per one of those in its world's own hue. */
export const LIKE = new Uint8Array(256);
export const FAMILY = new Uint8Array(256);
/** Whose they are: worked out again only for another world or other colours (the snow's own softening as you come down leaves them be). */
const OF: { pal: Uint32Array | null; world: World | null; pools: boolean; inks: Uint32Array | null } = { pal: null, world: null, pools: false, inks: null };
/** A world with less open water than this (of its places) has no ocean: only lakes and basins. */
const OCEAN = 0.25;
/** Whether all the water of a world is pools: one ink to each, whatever its depth (THE NEW GROUND: a basin of a few cells was cut into three blues). */
export function poolsOnly(w: World): boolean {
  const count = kindsOn(w);
  let all = 0;
  for (let b = 0; b < BIOMES; b += 1) all += count[b];
  return count[BIOME.DEEP] + count[BIOME.SEA] + count[BIOME.SHELF] < all * OCEAN;
}
/** `pools`: where all the water is pools, its depths are one kind (`poolsOnly`). */
export function familiesOf(pal: Uint32Array, w: World, told: boolean, pools = false, inks: Uint32Array | null = null): void {
  if (OF.pal === pal && OF.world === w && OF.pools === pools && OF.inks === inks) return;
  OF.inks = inks;
  OF.pools = pools;
  OF.pal = pal;
  OF.world = w;
  for (let b = 0; b < BIOMES * 2; b += 1) {
    LIKE[b] = b;
    for (let a = 0; a < b && LIKE[b] === b; a += 1) if (LIKE[a] === a && LAND[a] === LAND[b] && (inks === null ? pal[a * TONES + 2] === pal[b * TONES + 2] : inks[a] === inks[b])) LIKE[b] = a;
  }
  for (let b = 0; b < BIOMES * 2; b += 1) FAMILY[b] = b;
  // (A green world's beaches are its shore's own edge, not a kind of ground: a cell or two wide, they lay as red and brown crumbs along every coast.)
  const count = kindsOn(w);
  const greens = [BIOME.GRASS, BIOME.FOREST, BIOME.BOREAL, BIOME.JUNGLE, BIOME.WETLAND];
  const dries = [BIOME.SAVANNA, BIOME.HOT_DESERT, BIOME.COLD_DESERT, BIOME.TUNDRA, BIOME.DUNES, BIOME.SALT];
  let dry = 0;
  for (const b of dries) dry += count[b];
  let green: number = BIOME.GRASS;
  let all = 0;
  for (const b of greens) {
    all += count[b];
    if (count[b] > count[green]) green = b;
  }
  if (!told && all > count[BIOME.SAND]) FAMILY[BIOME.SAND] = green;
  // (Few colours, and strong: dry ground that is only a patch here and there is not a province of its own.)
  if (!told && inks === null && dry * 5 < all) for (const b of dries) FAMILY[b] = green;
  if (pools && !told && poolsOnly(w)) FAMILY[BIOME.DEEP] = FAMILY[BIOME.SEA] = BIOME.SHELF;
  // (And kinds drawn alike, in both of their world's hues, are one.)
  for (let b = 0; b < BIOMES; b += 1) for (let a = 0; a < FAMILY[b]; a += 1) if (LIKE[a] === LIKE[FAMILY[b]] && LIKE[a + BIOMES] === LIKE[FAMILY[b] + BIOMES]) { FAMILY[b] = a; break; }
  // (The smooth ground keeps the kinds it was laid with: laid again where these are others.)
  let sum = 7;
  for (let b = 0; b < BIOMES; b += 1) sum = (Math.imul(sum, 31) + FAMILY[b]) | 0;
  FAMILIES.id = sum;
}

/** Steps along a tile's smooth ground. */
const SIDE = PLACES - 1;
/** The smooth ground's height at a place of tile `t`, its own detail coming in over its parent's (`own`). */
function smoothAt(v: PaperView, t: Tile, a: number, b: number, own: number): number {
  const mine = own > 0 || t.parent === null ? readSheet(sheetOf(v.wt, t, FAMILY, v.frame, v.clock).height, t, a, b) : 0;
  return own >= 1 || t.parent === null ? mine : readSheet(sheetOf(v.wt, t.parent, FAMILY, v.frame, v.clock).height, t.parent, a, b) * (1 - own) + mine * own;
}
function readSheet(H: Float32Array, t: Tile, a: number, b: number): number {
  let u = ((a - t.a0) / t.side) * SIDE;
  let w = ((b - t.b0) / t.side) * SIDE;
  u = u < 0 ? 0 : u > SIDE ? SIDE : u;
  w = w < 0 ? 0 : w > SIDE ? SIDE : w;
  const i = u >= SIDE ? SIDE - 1 : u | 0;
  const j = w >= SIDE ? SIDE - 1 : w | 0;
  return between(H, j * PLACES + i, u - i, w - j);
}
/** A field at a tile's place k and (X, Y) on from it. */
const between = (F: Float32Array, k: number, X: number, Y: number): number => (F[k] * (1 - X) + F[k + 1] * X) * (1 - Y) + (F[k + PLACES] * (1 - X) + F[k + PLACES + 1] * X) * Y;
/** The kind of ground at a place among a tile's samples: the one with most of the four round it, so an edge runs smoothly between them. */
function kindIn(B: Uint8Array, k: number, x: number, y: number): number {
  const a = B[k];
  const b = B[k + 1];
  const c = B[k + PLACES];
  const d = B[k + PLACES + 1];
  if (a === b && a === c && a === d) return a;
  const w00 = (1 - x) * (1 - y), w10 = x * (1 - y), w01 = (1 - x) * y, w11 = x * y;
  const wa = w00 + (b === a ? w10 : 0) + (c === a ? w01 : 0) + (d === a ? w11 : 0);
  const wb = w10 + (a === b ? w00 : 0) + (c === b ? w01 : 0) + (d === b ? w11 : 0);
  const wc = w01 + (a === c ? w00 : 0) + (b === c ? w10 : 0) + (d === c ? w11 : 0);
  if (wa >= wb && wa >= wc && wa >= w11) return a;
  if (wb >= wc && wb >= w11) return b;
  return wc >= w11 ? c : d;
}

/** How many levels over the sheets' own ground (from high up; two fewer where walls stand, for there the small bends are what one sees) the way it lies to the sun is read: a wall's light is its hillside's, one tone along it, not each small bend's. */
const LEAN_UP = 3;
/** The thickest step there is (heights). */
const STEP_MOST = 2 ** -2.01;
/** How the smooth ground of tile t climbs along (x, y, z) from the place (qx, qy, qz) of the world, at (a, b) of its face: over three of its places (heights a radian). */
function climbIn(v: PaperView, t: Tile, a: number, b: number, qx: number, qy: number, qz: number, x: number, y: number, z: number): number {
  let on = (t.side / SIDE) * 3;
  faceOf(qx + x * on, qy + y * on, qz + z * on);
  if (FA[0] !== t.face) {
    // (Past the edge of the cube's face: a little way back, then.)
    on = -on;
    faceOf(qx + x * on, qy + y * on, qz + z * on);
    if (FA[0] !== t.face) return 0;
  }
  const a1 = FA[1];
  const b1 = FA[2];
  // (Both off one tile: past its edge, off the one above it.)
  let q = t;
  while (q.parent !== null && !holds(q, a1, b1)) q = q.parent;
  const H = sheetOf(v.wt, q, FAMILY, v.frame, v.clock).height;
  return (readSheet(H, q, a1, b1) - readSheet(H, q, a, b)) / on;
}

/** How many levels coarser the ground is read for each doubling of how much longer than wide the ground under a cell is. */
const FLAT_COARSER = 0.8;
/** How much of the ground about a place is water: broadly, off tiles so many levels up (a small lake is shallow all over). */
const POOL_UP = 2;
function poolIn(v: PaperView, sheet: Tile, a: number, b: number, own: number): number {
  let t = sheet;
  for (let n = 0; n < POOL_UP && t.parent !== null; n += 1) t = t.parent;
  const mine = readPool(sheetOf(v.wt, t, FAMILY, v.frame, v.clock).pool, t, a, b);
  return own >= 1 || t.parent === null ? mine : readPool(sheetOf(v.wt, t.parent, FAMILY, v.frame, v.clock).pool, t.parent, a, b) * (1 - own) + mine * own;
}
function readPool(F: Uint8Array, t: Tile, a: number, b: number): number {
  const u = Math.min(SIDE, Math.max(0, ((a - t.a0) / t.side) * SIDE));
  const w = Math.min(SIDE, Math.max(0, ((b - t.b0) / t.side) * SIDE));
  const i = u >= SIDE ? SIDE - 1 : u | 0;
  const j = w >= SIDE ? SIDE - 1 : w | 0;
  const k = j * PLACES + i;
  const x = u - i;
  const y = w - j;
  return ((F[k] * (1 - x) + F[k + 1] * x) * (1 - y) + (F[k + PLACES] * (1 - x) + F[k + PLACES + 1] * x) * y) / 255;
}
/** What the sheets go by at each sample. */
function samplesOf(v: PaperView): void {
  const { GW, GH, SN, sA, sB, sTile, sFine, sBiome, sQx, sQy, sQz, sMu } = v;
  const least = leastStep(v.high, reliefOf(v.world));
  const least2 = least * least;
  const wall = v.lift * v.upright;
  const nearly = (NEAR_FROM - v.high) / (NEAR_FROM - NEAR_WHOLE);
  const near = v.lift <= 0 || nearly <= 0 ? 0 : nearly >= 1 ? 1 : nearly * nearly * (3 - 2 * nearly);
  const across = SHEET_CELLS + (SHEET_CELLS_NEAR - SHEET_CELLS) * near;
  LAKE.by = near;
  const plain2 = Math.max(least2, (SHEET_NEAR * near) ** 2);
  for (let gj = 0; gj < GH; gj += 1) {
    for (let gi = 0; gi < GW; gi += 1) {
      const s = gj * GW + gi;
      const t = sTile[s];
      if (sBiome[s] === 255 || t === null) continue;
      const own = t.parent === null ? 1 : Math.min(1, Math.max(0, Math.min((sFine[s] / (1 << t.level) - 1) * 2, (v.clock - t.born) / DISSOLVE)));
      // How much ground a cell covers here, along the way it covers most and across it: by how far off the place is and how flat it is seen, never by the land's own bumps, so that it changes evenly.
      let long: number;
      let wide: number;
      if (v.camera !== null) {
        const ex = sQx[s] - v.camera.px, ey = sQy[s] - v.camera.py, ez = sQz[s] - v.camera.pz;
        const far = Math.sqrt(ex * ex + ey * ey + ez * ez);
        wide = far / v.focal;
        long = wide / Math.max(0.04, -(ex * sQx[s] + ey * sQy[s] + ez * sQz[s]) / far);
      } else {
        wide = 2 / STEPS / (Math.sqrt(1 + sA[s] * sA[s] + sB[s] * sB[s]) * 2.2 * sFine[s]);
        long = wide * 1.3;
      }
      sApart[s] = (long * SN) ** 2;
      // THE GROUND'S HEIGHT. Seen flat, toward the horizon, a cell covers far more of it one way than the other: it is read off coarser tiles by as much, going evenly from one to the next, so that only broad shapes are left to stand there.
      const sheet = sheetTile(t);
      let coarse = long < 2.2 * wide ? 0 : FLAT_COARSER * (Math.log2(long / wide) - 1.2);
      coarse = coarse < 0 ? 0 : coarse > 3 ? 3 : coarse;
      const lit = sMu[s] > 0;
      let high = coarse >= 1 ? 0 : smoothAt(v, sheet, sA[s], sB[s], own);
      let cast = !lit ? NONE : coarse >= 1 ? 0 : castAt(sheet, sA[s], sB[s], own, v.clock);
      if (coarse > 0) {
        const n = coarse >= 3 ? 2 : coarse | 0;
        const f = coarse - n;
        let q = sheet;
        for (let c = 0; c < n && q.parent !== null; c += 1) q = q.parent;
        const nearer = n === 0 ? high : smoothAt(v, q, sA[s], sB[s], own);
        high = nearer * (1 - f) + smoothAt(v, q.parent ?? q, sA[s], sB[s], own) * f;
        // (And the shadow over it, by the same measure.)
        if (lit) cast = (n === 0 ? cast : castAt(q, sA[s], sB[s], own, v.clock)) * (1 - f) + castAt(q.parent ?? q, sA[s], sB[s], own, v.clock) * f;
      }
      sHigh[s] = high + LIFT;
      sKind[s] = oneAt(v, sheet, s);
      sPool[s] = near <= 0 || high < 0.01 || (sKind[s] >= 0 && WATER[sKind[s]] === 0) ? 0 : poolIn(v, sheet, sA[s], sB[s], own);
      sCast[s] = cast;
      sOver[s] = cast - Math.max(0, high);
      const between = ((gi | gj) & 1) === 1 && gi + 1 < GW && gj + 1 < GH;
      if (near > 0 || !between) {
        // HOW IT RISES TOWARD THE SUN: off the same ground as its height, going evenly from a tile's to its parent's. So a wall's light is the land's: the view moving changes none. (Low down at every sample: a dune's shaded side is narrower than two.)
        const mu = sMu[s];
        const flat = 1 / Math.sqrt(Math.max(0.0004, 1 - mu * mu));
        const tx = (v.Px - mu * sQx[s]) * flat, ty = (v.Py - mu * sQy[s]) * flat, tz = (v.Pz - mu * sQz[s]) * flat;
        let q = sheet;
        let share = coarse + LEAN_UP - 2 * near - own;
        while (share >= 1 && q.parent !== null) {
          q = q.parent;
          share -= 1;
        }
        const mine = climbIn(v, q, sA[s], sB[s], sQx[s], sQy[s], sQz[s], tx, ty, tz);
        sLean[s] = (q.parent === null || share <= 0 ? mine : mine * (1 - share) + climbIn(v, q.parent, sA[s], sB[s], sQx[s], sQy[s], sQz[s], tx, ty, tz) * share) / fallOf(mu);
      }
      // (The rest at every other sample each way: it changes slowly over the ground.)
      if (between) continue;
      // THE STEP: what makes a sheet SHEET_CELLS wide where the land lies as steep as it does about here; at least the plain's.
      const broad = riseAbout(t, sA[s], sB[s], own);
      // (How many rows a height is seen as there: none from straight over it.)
      const flatly = wide / long;
      const tall = (wall / wide) * Math.sqrt(Math.max(0, 1 - flatly * flatly));
      // (Where walls stand, one sheet is told from the next by five rows of wall, or by the ground between them.)
      const apart = broad * long * across;
      const step = near <= 0 || tall <= 0 ? apart : apart + (Math.max(broad * wide * SHEET_CELLS_NEAR, Math.min(apart, WALL_ENOUGH / tall)) - apart) * near;
      const seen = tall > 0 ? (near * WALL_LEAST * 0.5) / tall : 0;
      sStep[s] = Math.min(-2.01, 0.5 * Math.log2(plain2 + step * step + Math.min(0.02 * near, seen * seen)));
      const rows = tall <= 0 ? 0 : Math.min(STEP_MOST, Math.sqrt(plain2 + step * step + Math.min(0.02 * near, seen * seen))) * tall;
      const stands = rows <= STANDS_FROM ? 0 : rows >= STANDS_WHOLE ? 1 : (rows - STANDS_FROM) / (STANDS_WHOLE - STANDS_FROM);
      sWall[s] = tall * stands;
      sBroad[s] = broad;
    }
  }
  // (The samples between: the middle of the ones either side, or of the four round them; at the land's edge, those that are there.)
  for (let gj = 0; gj < GH - 1; gj += 1) {
    const down = gj & 1;
    for (let gi = 1 - down; gi < GW - 1; gi += 2 - down) {
      const s = gj * GW + gi;
      if (sBiome[s] === 255) continue;
      const across = gi & 1;
      let step = 0;
      let wall1 = 0;
      let lean = 0;
      let broad = 0;
      let n = 0;
      for (let c = 0; c < 4; c += 1) {
        const o = s + ((c & 1) === 0 ? -across : across) + (c < 2 ? -down : down) * GW;
        if (sBiome[o] === 255) continue;
        step += sStep[o];
        wall1 += sWall[o];
        lean += sLean[o];
        broad += sBroad[o];
        n += 1;
      }
      sStep[s] = n === 0 ? -3 : step / n;
      sWall[s] = n === 0 ? 0 : wall1 / n;
      if (near <= 0) sLean[s] = n === 0 ? 0 : lean / n;
      sBroad[s] = n === 0 ? 0 : broad / n;
    }
  }
}

/** How far apart each sample and its neighbours lie on the land (`gone`): the one to its right, the one under it, the one under that to the right, and from the right one to the one under. */
let gRight = new Float32Array(0);
let gDown = new Float32Array(0);
let gFall = new Float32Array(0);
let gRise = new Float32Array(0);
function apartAll(v: PaperView): void {
  const { GW, GH } = v;
  const n = GW * GH;
  if (gRight.length < n) {
    gRight = new Float32Array(n);
    gDown = new Float32Array(n);
    gFall = new Float32Array(n);
    gRise = new Float32Array(n);
  }
  for (let gj = 0, s = 0; gj < GH; gj += 1) for (let gi = 0; gi < GW; gi += 1, s += 1) {
    const right = gi + 1 < GW;
    const down = gj + 1 < GH;
    gRight[s] = right ? gone(v, s, s + 1) : 0;
    gDown[s] = down ? gone(v, s, s + GW) : 0;
    gFall[s] = right && down ? gone(v, s, s + GW + 1) : 0;
    gRise[s] = right && down ? gone(v, s + 1, s + GW) : 0;
  }
}
/** How far apart two samples lie on the land (squared; nought where one is none). */
const gone = (v: PaperView, m: number, n: number): number => {
  if (v.sBiome[m] === 255 || v.sBiome[n] === 255) return 0;
  const x = v.sQx[m] - v.sQx[n];
  const y = v.sQy[m] - v.sQy[n];
  const z = v.sQz[m] - v.sQz[n];
  return x * x + y * y + z * z;
};
/** Whether the land leaps between samples b and c, neighbours in a line of four: several times (`leap`) as far as from the one before to b, and from c to the one after, and as two samples stand apart there at all. (Along a ridge's top a sample may stand where its neighbour does: no way between them.) */
const leaps = (b: number, c: number, before: number, leap: number, after: number): boolean => leap > 5 * before && leap > 5 * after && leap > 2 * sApart[b] && leap > 2 * sApart[c];
/** ...or, from a block's own two samples (`within` apart, squared), to the next one, `far` from s. */
const past = (s: number, far: number, within: number): boolean => far > 9 * within && far > 2 * sApart[s];
/** A block that is water all through: its shadows are read off its samples, over its own level; they fall on level water, so their edges are smooth. */
function wetAt(s00: number, s10: number, s01: number, s11: number): void {
  cWet[s00] = 1;
  if (sOver[s00] > 0 || sOver[s10] > 0 || sOver[s01] > 0 || sOver[s11] > 0) cShade[s00] = Math.min(sOver[s00], sOver[s10], sOver[s01], sOver[s11]) > 0.02 ? 2 : 1;
}

/** The place of a tile's smooth ground at or before (u, v) of it; and whether the four round it are all of one kind. */
const placeAt = (u: number, v: number): number => (v <= 0 ? 0 : v >= SIDE ? SIDE - 1 : v | 0) * PLACES + (u <= 0 ? 0 : u >= SIDE ? SIDE - 1 : u | 0);
const allOf = (K1: Uint8Array, k: number, kind: number): boolean => K1[k] === kind && K1[k + 1] === kind && K1[k + PLACES] === kind && K1[k + PLACES + 1] === kind;
/** The one kind of ground there is about a sample on its tile (-1: there are more). */
function oneAt(v: PaperView, t: Tile, s: number): number {
  const sheet = sheetOf(v.wt, t, FAMILY, v.frame, v.clock);
  if (sheet.single >= 0) return sheet.single;
  const scale = SIDE / t.side;
  const k = placeAt((v.sA[s] - t.a0) * scale, (v.sB[s] - t.b0) * scale);
  const kind = sheet.kind[k];
  return allOf(sheet.kind, k, kind) ? kind : -1;
}
/** In its world's own colour or not: by the height of the ground (`by`), along a sheet's own edge, or by its sun, as the samples have it. */
export const HUE = { by: false, at: 0, below: false };
export function hueFor(w: World): void {
  const change = changesAt(hueOf(w));
  HUE.by = change !== null;
  if (change === null) return;
  HUE.at = Math.max(0.25, Math.round(change.at * 4) / 4) + LIFT;
  HUE.below = change.below;
}
/** The kind a cell is drawn as, `h` high (LIFT up), `share` how far its samples say its world's own colour. */
const hued = (kind: number, h: number, share: number): number => LIKE[WATER[kind] === 0 && (HUE.by ? h < HUE.at === HUE.below : share > 0.5) ? kind + BIOMES : kind];

/** What a kind says of its block: water (1), land (2). */
const SAYS = Uint8Array.from({ length: 256 }, (_, b) => (WATER[b] === 1 ? 1 : 2));
/** The kinds as they are drawn, for this picture: in the ground's common colour, and in its world's own. */
const PLAIN_AS = new Uint8Array(256);
const HUED_AS = new Uint8Array(256);
/**
 * The kinds of `count` cells in a row from cell i, the first at (gu, gv) of a tile's smooth ground and each so far on; `as`: what each is drawn as (null: by `own`, how far its samples say
 * its world's own colour). What they say of the block.
 */
function kindRun(F: Uint8Array, K0: Uint8Array, i: number, count: number, gu: number, gv: number, du: number, dv: number, as: Uint8Array | null, own: number, dw: number): number {
  const out = cB;
  let any = 0;
  for (let n = 0; n < count; n += 1) {
    const u = gu + du * n;
    const w = gv + dv * n;
    const p = u >= SIDE ? SIDE - 1 : u <= 0 ? 0 : u | 0;
    const q = w >= SIDE ? SIDE - 1 : w <= 0 ? 0 : w | 0;
    const k = q * PLACES + p;
    let kind = F[k];
    if (kind === 255) kind = kindIn(K0, k, u < 0 ? 0 : u > SIDE ? 1 : u - p, w < 0 ? 0 : w > SIDE ? 1 : w - q);
    any |= SAYS[kind];
    out[i + n] = as !== null ? as[kind] : own + dw * n > 0.5 ? HUED_AS[kind] : PLAIN_AS[kind];
  }
  return any;
}
/** What a run's kinds are drawn as, `h` its ground's height, its share going from `own` to `end`. */
const asOf = (turns: boolean, h: number, own: number, end: number): Uint8Array | null =>
  turns ? SELF : HUE.by ? (h < HUE.at === HUE.below ? HUED_AS : PLAIN_AS) : own > 0.5 !== end > 0.5 ? null : own > 0.5 ? HUED_AS : PLAIN_AS;
const SELF = Uint8Array.from({ length: 256 }, (_, b) => b);

/** The kinds of a block's cells where they are not all one: each cell finds its own place on its tile. Returns 1 for water in it, 2 for land, 3 for both. */
function kindsOf(v: PaperView, s00: number, xs: number, xe: number, ys: number, ye: number, folded: boolean, turns: boolean): number {
  const { GW, SN, width, sA, sB, sTile, sQx, sQy, sQz, sHued, wt, frame } = v;
  const s10 = s00 + 1;
  const s01 = s00 + GW;
  const s11 = s01 + 1;
  const per = 1 / SN;
  let any = 0;
  const o00 = sHued[s00], o10 = sHued[s10], o01 = sHued[s01], o11 = sHued[s11];
  const t0 = sheetTile(sTile[s00] as Tile);
  const t1 = sheetTile(sTile[s10] as Tile);
  const t2 = sheetTile(sTile[s01] as Tile);
  const t3 = sheetTile(sTile[s11] as Tile);
  if (!folded) {
    const all = t1 === t0 && t2 === t0 && t3 === t0;
    // (Else each cell is of its nearest sample's tile: the left ones of the left, the right ones of the right.)
    const half = all ? SN : (SN >> 1) + 1;
    const whole = all ? sheetOf(wt, t0, FAMILY, frame, v.clock) : null;
    // (Of one hue all over, and of one height as far as that asks: drawn as the same all through.)
    const same = all && (turns || HUE.by || (o00 > 0.5 === o10 > 0.5 && o00 > 0.5 === o01 > 0.5 && o00 > 0.5 === o11 > 0.5)) ? asOf(turns, sHigh[s00], o00, o00) : null;
    const scale0 = SIDE / t0.side;
    const a00 = sA[s00], a10 = sA[s10], a01 = sA[s01], a11 = sA[s11];
    const b00 = sB[s00], b10 = sB[s10], b01 = sB[s01], b11 = sB[s11];
    for (let y = ys; y <= ye; y += 1) {
      const fv = (y - ys) * per;
      const a = a00 + (a01 - a00) * fv;
      const da = (a10 + (a11 - a10) * fv - a) * per;
      const b = b00 + (b01 - b00) * fv;
      const db = (b10 + (b11 - b10) * fv - b) * per;
      const own = o00 + (o01 - o00) * fv;
      const dw = (o10 + (o11 - o10) * fv - own) * per;
      if (whole !== null && same !== null) {
        any |= kindRun(whole.flat, whole.kind, y * width + xs, xe - xs + 1, (a - t0.a0) * scale0, (b - t0.b0) * scale0, da * scale0, db * scale0, same, 0, 0);
        continue;
      }
      for (let from = 0; from <= xe - xs; from += half) {
        const end = Math.min(from + half - 1, xe - xs);
        const s = s00 + (from > 0 ? 1 : 0) + (!all && fv > 0.5 ? GW : 0);
        const t = sheetTile(sTile[s] as Tile);
        const as = asOf(turns, sHigh[s], own + dw * from, own + dw * end);
        if (all || (holds(t, a + da * from, b + db * from) && holds(t, a + da * end, b + db * end))) {
          const sheet = sheetOf(wt, t, FAMILY, frame, v.clock);
          const scale = SIDE / t.side;
          any |= kindRun(sheet.flat, sheet.kind, y * width + xs + from, end - from + 1, (a + da * from - t.a0) * scale, (b + db * from - t.b0) * scale, da * scale, db * scale, as, own + dw * from, dw);
          continue;
        }
        // (Past its tile's edge: on one of the others'.)
        for (let x = from; x <= end; x += 1) {
          const ax = a + da * x;
          const bx = b + db * x;
          let on = t;
          if (!holds(on, ax, bx)) for (const c of holds(t0, ax, bx) ? [t0] : holds(t1, ax, bx) ? [t1] : holds(t2, ax, bx) ? [t2] : holds(t3, ax, bx) ? [t3] : NO_TILES) on = c;
          const sheet = sheetOf(wt, on, FAMILY, frame, v.clock);
          const scale = SIDE / on.side;
          any |= kindRun(sheet.flat, sheet.kind, y * width + xs + x, 1, (ax - on.a0) * scale, (bx - on.b0) * scale, 0, 0, as, own + dw * x, 0);
        }
      }
    }
    return any;
  }
  for (let y = ys; y <= ye; y += 1) {
    const fv = (y - ys) * per;
    for (let x = xs; x <= xe; x += 1) {
      const fu = (x - xs) * per;
      const w00 = (1 - fu) * (1 - fv), w10 = fu * (1 - fv), w01 = (1 - fu) * fv, w11 = fu * fv;
      const s = fu > 0.5 ? (fv > 0.5 ? s11 : s10) : fv > 0.5 ? s01 : s00;
      let t = sheetTile(sTile[s] as Tile);
      // (Over an edge between two of the cube's faces, whose places do not run on: the cell's own place on the world.)
      faceOf(sQx[s00] * w00 + sQx[s10] * w10 + sQx[s01] * w01 + sQx[s11] * w11, sQy[s00] * w00 + sQy[s10] * w10 + sQy[s01] * w01 + sQy[s11] * w11, sQz[s00] * w00 + sQz[s10] * w10 + sQz[s01] * w01 + sQz[s11] * w11);
      const a = FA[1];
      const b = FA[2];
      if (t.face !== FA[0]) for (const c of [t0, t1, t2, t3]) if (c.face === FA[0]) t = c;
      if (!holds(t, a, b)) for (const c of [t0, t1, t2, t3]) if (c.face === t.face && holds(c, a, b)) t = c;
      const sheet = sheetOf(wt, t, FAMILY, frame, v.clock);
      const scale = SIDE / t.side;
      const own = o00 * w00 + o10 * w10 + o01 * w01 + o11 * w11;
      any |= kindRun(sheet.flat, sheet.kind, y * width + x, 1, (a - t.a0) * scale, (b - t.b0) * scale, 0, 0, asOf(turns, sHigh[s], own, own), own, 0);
    }
  }
  return any;
}
const NO_TILES: Tile[] = [];

/** The first of a picture: every cell's kind of ground, and what the sheets go by. */
export function paperHeights(v: PaperView): void {
  const { GW, GH, SN, x0, y0, x1, y1, width, height, sTile, sBiome, sMu, sHued } = v;
  if (cB.length < width * height) {
    cB = new Uint8Array(width * height);
    cBase = new Float32Array(width * height);
    cDrop = new Float32Array(width * height);
    cEdge = new Uint8Array(width * height);
  }
  if (v.lift > 0) cBase.fill(0, 0, width * height);
  if (sStep.length < GW * GH) {
    const n = GW * GH;
    cWet = new Uint8Array(n);
    cShade = new Uint8Array(n);
    cTurns = new Uint8Array(n);
    cAny = new Uint8Array(n);
    sHigh = new Float32Array(n);
    sKind = new Int8Array(n);
    sStep = new Float32Array(n);
    sWall = new Float32Array(n);
    sLean = new Float32Array(n);
    sCast = new Float32Array(n);
    sOver = new Float32Array(n);
    sBroad = new Float32Array(n);
    sPool = new Float32Array(n);
    sApart = new Float32Array(n);
  }
  INK.fill(0);
  cB.fill(255, 0, width * height);
  cWet.fill(0, 0, GW * GH);
  cShade.fill(0, 0, GW * GH);
  cTurns.fill(0, 0, GW * GH);
  cAny.fill(0, 0, GW * GH);
  FOR.s00 = -1;
  STAMP.is += 1;
  samplesOf(v);
  if (v.lift > 0) apartAll(v);
  const risen = Math.min(1, Math.max(0, (RISES_FROM - v.high) / 0.05));
  CUT.at = CUT_FROM + (CUT_FIRST - CUT_FROM) * (1 - risen) * (1 - risen);
  hueFor(v.world);
  for (let b = 0; b < 256; b += 1) {
    PLAIN_AS[b] = LIKE[b];
    HUED_AS[b] = LIKE[WATER[b] === 1 || b >= BIOMES ? b : b + BIOMES];
  }
  const B1 = cB;
  const cloud = v.sCloud;
  const solid = v.solid;
  for (let bj = 0; bj < GH - 1; bj += 1) {
    const ys = y0 + bj * SN;
    const ye = Math.min(ys + SN - 1, y1);
    for (let bi = 0; bi < GW - 1; bi += 1) {
      const s00 = bj * GW + bi;
      const s10 = s00 + 1;
      const s01 = s00 + GW;
      const s11 = s01 + 1;
      if (sBiome[s00] === 255 || sBiome[s10] === 255 || sBiome[s01] === 255 || sBiome[s11] === 255) continue;
      // (Under whole cloud there is no ground to work out.)
      if (cloud !== null && cloud[s00] > solid && cloud[s10] > solid && cloud[s01] > solid && cloud[s11] > solid) {
        if (v.lift > 0) for (let y = y0 + bj * SN, e = Math.min(y + SN - 1, y1); y <= e; y += 1) cBase.fill(HIDDEN, y * width + x0 + bi * SN, y * width + Math.min(x0 + bi * SN + SN - 1, x1) + 1);
        continue;
      }
      const t0 = sTile[s00];
      const t1 = sTile[s10];
      const t2 = sTile[s01];
      const t3 = sTile[s11];
      if (t0 === null || t1 === null || t2 === null || t3 === null) continue;
      const xs = x0 + bi * SN;
      const xe = Math.min(xs + SN - 1, x1);
      const h00 = sHigh[s00], h10 = sHigh[s10], h01 = sHigh[s01], h11 = sHigh[s11];
      const least = Math.min(h00, h10, h01, h11);
      const most = Math.max(h00, h10, h01, h11);
      const hue = sHued[s00] > 0.5;
      const turns = HUE.by && least - (most - least) < HUE.at && most + (most - least) >= HUE.at;
      // Its kinds: all of one where every place of the smooth ground round it is.
      let kind: number = sKind[s00];
      if (sKind[s10] !== kind || sKind[s01] !== kind || sKind[s11] !== kind) kind = -1;
      let any: number;
      if (kind >= 0 && (WATER[kind] === 1 || HUE.by || (hue === sHued[s10] > 0.5 && hue === sHued[s01] > 0.5 && hue === sHued[s11] > 0.5))) {
        const b = turns ? kind : hued(kind, least, hue ? 1 : 0);
        any = WATER[kind] === 1 ? 1 : 2;
        for (let y = ys; y <= ye; y += 1) for (let i = y * width + xs, k = i + xe - xs; i <= k; i += 1) B1[i] = b;
      } else {
        kind = -1;
        any = kindsOf(v, s00, xs, xe, ys, ye, t0.face !== t1.face || t0.face !== t2.face || t0.face !== t3.face, turns);
      }
      if (turns) cTurns[s00] = 1;
      // (4: all of one, and drawn as one.)
      cAny[s00] = kind >= 0 && !turns ? any | 4 : any;
      if (any === 1) {
        wetAt(s00, s10, s01, s11);
        // (3: water of more than one kind.)
        if (kind < 0) cWet[s00] = 3;
        continue;
      }
      if (Math.max(sCast[s00], sCast[s10], sCast[s01], sCast[s11]) + LIFT > least) {
        // (2: the shadow stands well over all of it.)
        cShade[s00] = Math.min(sCast[s00], sCast[s10], sCast[s01], sCast[s11]) + LIFT > most + 2.3 * POWER[Math.ceil(Math.max(sStep[s00], sStep[s10], sStep[s01], sStep[s11])) + 20] ? 2 : 1;
      }
      if (any === 2 && sMu[s00] >= v.lowFrom && sMu[s10] >= v.lowFrom && sMu[s01] >= v.lowFrom && sMu[s11] >= v.lowFrom) cWet[s00] = 2;
    }
  }
}

/** The weights of the four samples in a line for a cell so far on from the second (the cubic through them all: Catmull and Rom's), and for the slope there. */
const CURVE = Float64Array.from({ length: 61 * 8 }, (_, n) => {
  const x = ((n / 8) | 0) / 60;
  const y = x * x;
  const z = y * x;
  return [(-z + 2 * y - x) / 2, (3 * z - 5 * y + 2) / 2, (-3 * z + 4 * y + x) / 2, (z - y) / 2, (-3 * y + 4 * x - 1) / 2, (9 * y - 10 * x) / 2, (-9 * y + 8 * x + 1) / 2, (3 * y - 2 * x) / 2][n % 8];
});
/** The sixteen heights round a block (its own four samples in the middle), and what they come to along one row of cells: the height at each of the four columns, and how fast it goes down the screen. */
const PATCH = new Float64Array(16);
const ROW = new Float64Array(8);
/** False: a ridge crosses the block, with farther ground behind it, and there is no one surface in it (`crestBlock`). */
function patchOf(v: PaperView, s00: number): boolean {
  const { GW, GH, sBiome } = v;
  const gi = s00 % GW;
  const gj = (s00 / GW) | 0;
  const H = sHigh;
  const P = PATCH;
  P[5] = H[s00];
  P[6] = H[s00 + 1];
  P[9] = H[s00 + GW];
  P[10] = H[s00 + GW + 1];
  const left = gi > 0;
  const right = gi + 2 < GW;
  const up = gj > 0;
  const down = gj + 2 < GH;
  // (A sample that is not there, off the picture or in the sky: as the two next to it go on.)
  P[4] = left && sBiome[s00 - 1] !== 255 ? H[s00 - 1] : 2 * P[5] - P[6];
  P[7] = right && sBiome[s00 + 2] !== 255 ? H[s00 + 2] : 2 * P[6] - P[5];
  P[8] = left && sBiome[s00 + GW - 1] !== 255 ? H[s00 + GW - 1] : 2 * P[9] - P[10];
  P[11] = right && sBiome[s00 + GW + 2] !== 255 ? H[s00 + GW + 2] : 2 * P[10] - P[9];
  for (let c = 0; c < 4; c += 1) {
    const there = c === 0 ? left : c === 3 ? right : true;
    const s = s00 + c - 1;
    P[c] = up && there && sBiome[s - GW] !== 255 ? H[s - GW] : 2 * P[c + 4] - P[c + 8];
    P[c + 12] = down && there && sBiome[s + 2 * GW] !== 255 ? H[s + 2 * GW] : 2 * P[c + 8] - P[c + 4];
  }
  if (v.lift <= 0 || !left || !right || !up || !down) return true;
  // (The samples either side of a ridge lie far apart on the land; along its top two may stand on the very same place.)
  const s01 = s00 + GW;
  const tiny = 1e-7 * sApart[s00];
  const s10 = s00 + 1;
  const s11 = s01 + 1;
  const top = gRight[s00], foot = gRight[s01], near = gDown[s00], far = gDown[s10];
  if (top < tiny || foot < tiny || near < tiny || far < tiny) return false;
  const u0 = gDown[s00 - GW], u1 = gDown[s10 - GW], d0 = gDown[s01], d1 = gDown[s11];
  const l0 = gRight[s00 - 1], l1 = gRight[s01 - 1], r0 = gRight[s10], r1 = gRight[s11];
  if (leaps(s00, s01, u0, near, d0) || leaps(s10, s11, u1, far, d1) || leaps(s00, s10, l0, top, r0) || leaps(s01, s11, l1, foot, r1)) return false;
  // (And beside one: a sample past it is no neighbour. There the block's own two go on; a corner as the two beside it.)
  const across = top > foot ? top : foot;
  const along = near > far ? near : far;
  let any = false;
  if (past(s00, u0, along)) { P[1] = 2 * P[5] - P[9]; any = true; }
  if (past(s10, u1, along)) { P[2] = 2 * P[6] - P[10]; any = true; }
  if (past(s01, d0, along)) { P[13] = 2 * P[9] - P[5]; any = true; }
  if (past(s11, d1, along)) { P[14] = 2 * P[10] - P[6]; any = true; }
  if (past(s00, l0, across)) { P[4] = 2 * P[5] - P[6]; any = true; }
  if (past(s01, l1, across)) { P[8] = 2 * P[9] - P[10]; any = true; }
  if (past(s10, r0, across)) { P[7] = 2 * P[6] - P[5]; any = true; }
  if (past(s11, r1, across)) { P[11] = 2 * P[10] - P[9]; any = true; }
  const wide = 4 * (across > along ? across : along);
  if (any || past(s00, gFall[s00 - GW - 1], wide)) P[0] = P[1] + P[4] - P[5];
  if (any || past(s10, gRise[s10 - GW], wide)) P[3] = P[2] + P[7] - P[6];
  if (any || past(s01, gRise[s01 - 1], wide)) P[12] = P[13] + P[8] - P[9];
  if (any || past(s11, gFall[s11], wide)) P[15] = P[14] + P[11] - P[10];
  return true;
}
/** One row of cells of a block, `at` of 60 down it (a whole number of them to a cell, for samples up to six cells apart): ROW. */
function rowOf(P: Float64Array, at: number, per: number): void {
  const w = at * 8;
  const a = CURVE[w], b = CURVE[w + 1], c = CURVE[w + 2], d = CURVE[w + 3];
  const e = CURVE[w + 4] * per, f = CURVE[w + 5] * per, g = CURVE[w + 6] * per, h = CURVE[w + 7] * per;
  for (let n = 0; n < 4; n += 1) {
    ROW[n] = P[n] * a + P[n + 4] * b + P[n + 8] * c + P[n + 12] * d;
    ROW[n + 4] = P[n] * e + P[n + 4] * f + P[n + 8] * g + P[n + 12] * h;
  }
}

const SEEN = new Set<Tile>();
/** How far past the picture's sides and foot its ground is asked for ahead of time (samples). */
const AHEAD = [5, 12];
/**
 * The ground about to come into view, asked for before it does: a tile asked for only once it was seen came in, over half a second, beside others
 * that were whole, and the edges broke along the line between them.
 */
export function paperAhead(v: PaperView, wt: WorldTiles, frame: number, bakeMs: number, now: () => number): void {
  const { GW, GH, sBiome, sQx, sQy, sQz, sFine } = v;
  // (And the shadows of what is in view, a few tiles' a picture. Each one's parent's too: its own come in over those.)
  familiesOf(v.pal, v.world, v.told);
  STAMP.is += 1;
  SEEN.clear();
  let last: Tile | null = null;
  for (let s = 0; s < GW * GH; s += 1) {
    const t = v.sTile[s];
    if (t === last || t === null || sBiome[s] === 255) continue;
    last = t;
    const sheet = sheetTile(t);
    SEEN.add(sheet);
    for (let q = sheet.parent, n = 0; q !== null && n < 4; q = q.parent, n += 1) SEEN.add(q);
  }
  if (bakeMs > 0) castSome(wt, [...SEEN], v.Px, v.Py, v.Pz, v.clock, CAST_MS, now, FAMILY, frame);
  const ask = (s: number, inner: number, far: number): void => {
    if (sBiome[s] === 255 || sBiome[inner] === 255) return;
    const k = far / 2;
    const x = sQx[s] + (sQx[s] - sQx[inner]) * k;
    const y = sQy[s] + (sQy[s] - sQy[inner]) * k;
    const z = sQz[s] + (sQz[s] - sQz[inner]) * k;
    faceOf(x, y, z);
    const fine = sFine[s];
    finest(wt, FA[0], FA[1], FA[2], fine <= 1 ? 0 : Math.min(MOST_LEVEL, 31 - Math.clz32(fine)), frame);
  };
  if (GH < 6 || GW < 6) return;
  for (const far of AHEAD) {
    for (let gi = 0; gi < GW; gi += 2) ask((GH - 1) * GW + gi, (GH - 3) * GW + gi, far);
    for (let gj = 0; gj < GH; gj += 2) {
      ask(gj * GW, gj * GW + 2, far);
      ask(gj * GW + GW - 1, gj * GW + GW - 3, far);
    }
  }
}

/** A colour in the shade, `by` of the way: one clear cool tone, never black. */
export function cool(c: number, by: number): number {
  const r = 256 - ((by * 118) | 0);
  const g = 256 - ((by * 100) | 0);
  const b = 256 - ((by * 62) | 0);
  return 0xff000000 | (((((c >>> 16) & 255) * b) >>> 8) << 16) | (((((c >>> 8) & 255) * g) >>> 8) << 8) | (((c & 255) * r) >>> 8);
}

/** The sea's sheets: the depths where one gives way to the next (heights under its face, as on a chart), and how light each is. */
const SEA_AT = [0.07, 0.18, 0.36, 0.62];
const SEA_TONES = [1, 0.95, 0.87, 0.77, 0.67];
/** A lake's are two more, by how far out from its shore they lie (the share of water in the ground about: `Sheet.pool`), for its water stands level and has no depth of its own. Told apart little by little as one comes down (`LAKE`). */
const LAKE_AT = [0.72, 0.95];
const LAKE_TONES = [0.93, 0.85];
const LAKE_TINT = SEA_TONES.length;
/** How strongly this picture has them. */
export const LAKE = { by: 0 };
/** Which sheet of water a place `h` high lies on, `pool` of the ground about it water. */
const deepAt = (h: number, pool: number): number => (h < LIFT + 0.01 || pool < LAKE_AT[0] ? deepOf(h) : pool < LAKE_AT[1] ? LAKE_TINT : LAKE_TINT + 1);
/** Which of the sea's a place `h` high (LIFT up) lies on. */
const deepOf = (h: number): number => {
  const d = LIFT - h;
  return d < SEA_AT[1] ? (d < SEA_AT[0] ? 0 : 1) : d < SEA_AT[2] ? 2 : d < SEA_AT[3] ? 3 : 4;
};

/**
 * A sheet's tint, by how high it lies: in broad bands of BAND, whose edges are edges of the sheets themselves at every step there is (each is a whole number of the
 * thickest). So a sheet is one tone all over, and no tone changes but at an edge.
 */
const BAND = 0.25;
function tintOf(low: number): number {
  const tint = ((low - LIFT) / BAND + 1) | 0;
  return tint < 0 ? 0 : tint >= TINTS ? TINTS - 1 : tint;
}
/** A block's inks once hazed and shaded, each worked out once: by its place in INK and the block's number (sixteen at a time; a block has a handful). */
const MEMO_AT = new Int32Array(16);
const MEMO = new Int32Array(16);
let block = 0;
const nextBlock = (): number => {
  block = (block + 1) & 0x7fff;
  if (block === 0) {
    MEMO_AT.fill(0);
    block = 1;
  }
  return block << 16;
};
/** A block's numbers for its cells' loops: the four samples', each a value at its first cell and what it gains a cell right, a cell down and both. */
const K = { s0: 0, sx: 0, sy: 0, sxy: 0, l0: 0, lx: 0, ly: 0, lxy: 0, c0: 0, cx: 0, cy: 0, cxy: 0, w0: 0, wx: 0, wy: 0, wxy: 0, b0: 0, bx: 0, by: 0, cut: false, part: 0, sky: 0, shade: 0, dark: 1, hazed: false };

/** A new edge that is to be a fifth one: heavier by and by as it nears its place. */
const heavier = (turn: number): number => (turn <= 0.5 ? WIDE : WIDE + (turn - 0.5) * 2 * (WIDE_HEAVY - WIDE));

/** Whether an edge turned away from us keeps its line (1) or not (0) where its wall would stand so many rows tall. */
const lineOf = (rows: number): number => (rows < WIDE ? 1 : 0);
/** Whether a slope is seen in profile: a cell to the side it stands rows higher or lower, and there is no face of it to see. */
const inProfile = (ax: number, gy: number, stands: number): boolean => ax * stands > PROFILE && ax > 1.5 * (gy < 0 ? -gy : gy);
const PROFILE = 1.6;
/** The sheet `cellAt` or `baseOf` found last: how high it lies, and the thinner step there. */
const BASE = { at: 0, thin: 0, aside: false };
/** How high the sheet lies that ground `h` high is part of, the step there `l`. */
function baseOf(h: number, l: number): number {
  const whole = Math.floor(l);
  const thin = POWER[whole + 20];
  const thick = thin * 2;
  const turn = split(l - whole);
  const low = ((h / thick) | 0) * thick;
  BASE.thin = thin;
  return turn > 0 && h >= low + turn * thin ? low + turn * thin : low;
}
/** The sheets of a block whose cells are painted without them (open water, night, a ridge): off its four samples, straight between them (`crest`: each cell its nearest sample's). */
function layBlock(v: PaperView, xs: number, xe: number, ys: number, ye: number, s00: number, crest: boolean): void {
  const { GW, SN, x0, y0, width } = v;
  const bx = x0 + (s00 % GW) * SN;
  const by = y0 + ((s00 / GW) | 0) * SN;
  const per = 1 / SN;
  const s10 = s00 + 1;
  const s01 = s00 + GW;
  const s11 = s01 + 1;
  const h00 = sHigh[s00], h10 = sHigh[s10], h01 = sHigh[s01], h11 = sHigh[s11];
  const l00 = sStep[s00], l10 = sStep[s10], l01 = sStep[s01], l11 = sStep[s11];
  const w00 = sWall[s00], w10 = sWall[s10], w01 = sWall[s01], w11 = sWall[s11];
  const step = Math.floor(l00);
  if (!crest && cWet[s00] === 1 && Math.max(h00, h10, h01, h11) < LIFT + 2 * BED && step === Math.floor(l10) && step === Math.floor(l01) && step === Math.floor(l11)) {
    // (Within two beds of its own face all over (`poolAt`): one level, half a sheet down.)
    const half = 0.5 * POWER[step + 20];
    for (let y = ys; y <= ye; y += 1) {
      const fv = (y - by) * per;
      const wl = w00 + (w01 - w00) * fv, wd = (w10 + (w11 - w10) * fv - wl) * per;
      const hl = h00 + (h01 - h00) * fv - LIFT, hd = (h10 + (h11 - h10) * fv - LIFT - hl) * per;
      const i = y * width;
      cBase.fill(LIFT - half, i + xs, i + xe + 1);
      cEdge.fill(NEVER, i + xs, i + xe + 1);
      for (let x = xs - bx; x <= xe - bx; x += 1) cDrop[i + bx + x] = (half + Math.max(0, hl + hd * x)) * (wl + wd * x);
    }
    return;
  }
  let was = -1;
  let wasWet = false;
  let base = 0;
  let drop = 0;
  for (let y = ys; y <= ye; y += 1) {
    const fv = (y - by) * per;
    const hl = h00 + (h01 - h00) * fv, hr = h10 + (h11 - h10) * fv;
    const ll = l00 + (l01 - l00) * fv, lr = l10 + (l11 - l10) * fv;
    const wl = w00 + (w01 - w00) * fv, wr = w10 + (w11 - w10) * fv;
    for (let x = xs; x <= xe; x += 1) {
      const i = y * width + x;
      const biome = cB[i];
      if (biome === 255) continue;
      const wet = WATER[biome] === 1;
      const fu = (x - bx) * per;
      const s = s00 + (fu >= 0.5 ? 1 : 0) + (fv >= 0.5 ? GW : 0);
      if (crest) {
        if (s !== was || wet !== wasWet) {
          was = s;
          wasWet = wet;
          layCell(i, wet, sHigh[s], baseOf(wet ? poolAt(sHigh[s]) : sHigh[s], sStep[s]), sWall[s]);
          base = cBase[i];
          drop = cDrop[i];
        }
        cBase[i] = base;
        cDrop[i] = drop;
        cEdge[i] = NEVER;
        continue;
      }
      const h = hl + (hr - hl) * fu;
      layCell(i, wet, h, baseOf(wet ? poolAt(h) : h, ll + (lr - ll) * fu), wl + (wr - wl) * fu);
      cEdge[i] = wet ? NEVER : 0;
    }
  }
}
/** What `cEdge` says of a cell no wall stands under: water, and ground past a ridge (it lies behind, not over, what is below it). */
const NEVER = 2;
/** ...of an edge in its bed's own colour (1: in its sheet's). */
const BEDDED = 3;
/** What `cBase` says of a cell under whole cloud: nothing is painted there yet. */
const HIDDEN = -1;
/** Water lies level up to its shore, though the ground read for it climbs a little there: its sheets step so much farther up. */
const poolAt = (h: number): number => (h < LIFT + 2 * BED ? LIFT : h - 2 * BED);
/** One cell's: water lies half a sheet lower than the land round it. */
function layCell(i: number, wet: boolean, h: number, base: number, stands: number): void {
  const level = h < LIFT ? LIFT : h;
  const b = wet ? base - 0.5 * BASE.thin : base;
  cBase[i] = b;
  cDrop[i] = (level - b) * stands;
}

/**
 * WHAT A CELL IS, in one number: its place in INK (its sheet's tint, SHEET, LIT or DARK, in the sun, at a shadow's soft edge or in the shade).
 * `h` its height, `gx`, `gy` how that rises a cell right and a cell down, `l` the step there, `stood` how high the shadow stands (LIFT up), `toSun` how the ground rises toward the sun.
 */
function cellAt(biome: number, h: number, gx: number, gy: number, l: number, stood: number, toSun: number, stands: number, cut: boolean, shade: number, lx: number, ly: number): number {
  const whole = Math.floor(l);
  const thin = POWER[whole + 20];
  const thick = thin * 2;
  const turn = split(l - whole);
  const n = (h / thick) | 0;
  // The thicker sheet it lies in, and the edge that has left its lower one: which side of that.
  const low = n * thick;
  const middle = low + turn * thin;
  const upper = h >= middle && turn > 0;
  const base = upper ? middle : low;
  const roof = upper || turn <= 0 ? low + thick : middle;
  BASE.at = base;
  BASE.thin = thin;
  const ax = gx < 0 ? -gx : gx;
  const ay = gy < 0 ? -gy : gy;
  const steep = ax > ay ? ax + 0.4 * ay : ay + 0.4 * ax;
  // (How fast the ground climbs from the edge itself: the new one slants a little as the step changes over the land.)
  let climb = steep;
  if (upper && turn < 1) {
    const x = (0.8 - (l - whole)) / 0.6;
    const slant = (thin * 6 * x * (1 - x)) / 0.6;
    const ex = Math.abs(gx + slant * lx);
    const ey = Math.abs(gy + slant * ly);
    climb = ex > ey ? ex + 0.4 * ey : ey + 0.4 * ex;
  }
  let kind = SHEET;
  let shaded = 0;
  const heavy = (upper ? (n * 2 + 1) % HEAVY : (n * 2) % HEAVY) === 0 ? (upper ? heavier(turn) : WIDE_HEAVY) : WIDE;
  // (Where walls stand, one turned away from us hides what is behind it and needs no line.)
  const aside = inProfile(ax, gy, stands);
  BASE.aside = aside;
  const face = aside ? 0 : (gy < 0 ? (stands > 0 ? WIDE : heavy) : heavy * lineOf(stands * thin)) * climb;
  if (h - base < face) kind = toSun < 0 ? LIT : DARK;
  else if (roof - h < (toSun > 0.9 ? 1.01 : toSun * SHADES) * (roof - base)) shaded = 2;
  if (shade !== 0 && shaded === 0) {
    // THE LONG SHADOWS: a sheet lies in the shade where the shadow stands as high as the next sheet up would.
    const over = stood - roof;
    if (over > 0) shaded = over < SOFT * thin ? 1 : 2;
  }
  return (cut && kind !== SHEET ? bedAt(upper ? low + thin : low) * TINTS : biome * TINTS + tintOf(low)) * PARTS + shaded * 3 + kind;
}

/** How far from flat a block's surface bends (its corners' second differences). */
const bent = (P: Float64Array): number => Math.max(Math.abs(P[4] - 2 * P[5] + P[6]), Math.abs(P[7] - 2 * P[6] + P[5]), Math.abs(P[1] - 2 * P[5] + P[9]), Math.abs(P[14] - 2 * P[10] + P[6]));
/**
 * Clear land by day, land all round it: every cell's sheet, wall and shade. What `cellAt` says, its sums that are the block's own done once: its sheets are of one pair of steps
 * (nearly always; else false, and nothing is drawn), and the new edge's height is carried straight between them.
 */
function landBlock(v: PaperView, xs: number, xe: number, ys: number, ye: number, width: number, pixels: Uint32Array, l00: number, l10: number, l01: number, l11: number, turns: boolean, shoreToo: boolean, single: boolean): boolean {
  // (Where the step changes by more than a whole one across it, along the world's edge and on a sheer side, the thinner corners go by the thickest's: every edge of a thicker step is one of the thinner.)
  const lMost = Math.max(l00, l10, l01, l11);
  const whole = Math.floor(Math.max(Math.min(l00, l10, l01, l11), lMost - 1.2));
  const B = cB;
  const ink = INK;
  const P = PATCH;
  const { part, sky, shade, dark, hazed } = K;
  const thin = POWER[whole + 20];
  const thick = thin * 2;
  const per1 = 1 / thick;
  const t00 = split(l00 - whole) * thin, t10 = split(l10 - whole) * thin, t01 = split(l01 - whole) * thin, t11 = split(l11 - whole) * thin;
  const forks = t00 > 0 || t10 > 0 || t01 > 0 || t11 > 0;
  const per = 1 / v.SN;
  const least = Math.min(P[5], P[6], P[9], P[10]);
  const highest = Math.max(P[5], P[6], P[9], P[10]);
  // (The most the ground can climb in a cell of this block, by its four sides and how far it bends, a little over: a cell farther from its edges than that is plain sheet.)
  const tMost = Math.max(t00, t10, t01, t11);
  const tLeast = Math.min(t00, t10, t01, t11);
  const across1 = Math.max(Math.abs(P[6] - P[5]), Math.abs(P[10] - P[9]));
  const down1 = Math.max(Math.abs(P[9] - P[5]), Math.abs(P[10] - P[6]));
  const climb1 = ((across1 > down1 ? across1 + 0.4 * down1 : down1 + 0.4 * across1) + bent(P) + (tMost - tLeast) * 1.5 + thin * 0.02) * per * 1.02;
  const standing = v.lift > 0;
  const line = lineOf(K.w0 * thin);
  const share = Math.min(1.01, SHADES * Math.max(0, K.s0, K.s0 + K.sx * v.SN, K.s0 + K.sy * v.SN, K.s0 + (K.sx + K.sy + K.sxy * v.SN) * v.SN));
  if (shade !== 1 && !turns) {
    // (Well inside one sheet, no wall near and no shadow's edge: one colour.)
    const n = (least * per1) | 0;
    const low = n * thick;
    const upper = forks && least > low + tMost;
    if (upper || !forks || highest < low + tLeast) {
      const base = upper ? low + tMost : low;
      const roof = upper || !forks ? low + thick : low + tLeast;
      const reach = climb1 * ((upper ? n * 2 + 1 : n * 2) % HEAVY === 0 ? WIDE_HEAVY : WIDE);
      if (least - base > reach && (shade === 2 || roof - highest > share * thick) && highest < roof && single) {
        const at = (B[ys * width + xs] * TINTS + tintOf(low)) * PARTS;
        let c = ink[dark < 1 ? at : at + shade * 3];
        if (c === 0) c = inkOf(v, dark < 1 ? at : at + shade * 3);
        if (dark < 1 && shade !== 0) c = cool(c, dark);
        if (hazed) c = v.veil(c, sky, part) | 0;
        fill(pixels, c, xs, xe, ys, ye, width);
        if (standing) for (let y = ys; y <= ye; y += 1) {
          const n = y - ys;
          rowOf(P, n * Math.round(60 * per), per);
          const w0 = (ROW[0] * 0 + ROW[1]);
          const wd = (ROW[2] - ROW[1]) * per;
          let stands = K.w0 + K.wy * n;
          const dw = K.wx + K.wxy * n;
          for (let i = y * width + xs, k = i + xe - xs, h = w0; i <= k; i += 1, h += wd, stands += dw) {
            // (The new edge's own height at each cell, as the cells one by one have it.)
            const dx = i - y * width - xs;
            const at = upper ? low + t00 + (t10 - t00) * per * dx + (t01 - t00) * per * n + (t11 - t10 - t01 + t00) * per * per * dx * n : low;
            cBase[i] = at;
            cDrop[i] = (h - at) * stands;
            cEdge[i] = 0;
          }
        }
        return true;
      }
    }
  }
  // Its sheets, the lowest first (nearly always a handful): then a cell only asks whether it is still on the last one's.
  const bends = bent(P) * 0.25;
  let count = 0;
  for (let n = Math.max(0, Math.floor((least - bends) * per1) - 1); n * thick <= highest + bends; n += 1) {
    if (count > SHEETS_MOST - 4) return false;
    FOOT[count] = n * thick;
    FORKED[count] = 0;
    NUMBER[count] = n * 2;
    count += 1;
    if (!forks) continue;
    FOOT[count] = n * thick;
    FORKED[count] = 1;
    NUMBER[count] = n * 2 + 1;
    count += 1;
  }
  if (count === 0) return false;
  // (And the foot of the one over them all.)
  FOOT[count] = ((NUMBER[count - 1] >> 1) + 1) * thick;
  FORKED[count] = 0;
  sheetsBlock(v, xs, xe, ys, ye, nextBlock(), count, thin, t00, (t10 - t00) * per, (t01 - t00) * per, (t11 - t10 - t01 + t00) * per * per, line, turns, shoreToo, single);
  return true;
}
/** A block's sheets: how high each one's foot lies, whether that is a new edge's (1: so much and the gap), its number; and its cells' colours: the sheet, its lit face, its dark one, each in the sun, at a shadow's soft edge, in the shade. */
const SHEETS_MOST = 64;
/** The four columns of a block's PATCH as curves down it, by the powers of how many cells down. */
const FALLS = new Float64Array(16);
function fallsOf(P: Float64Array, per: number): void {
  for (let n = 0; n < 4; n += 1) {
    const a = P[n], b = P[n + 4], c = P[n + 8], d = P[n + 12];
    FALLS[n * 4] = b;
    FALLS[n * 4 + 1] = (c - a) * 0.5 * per;
    FALLS[n * 4 + 2] = (2 * a - 5 * b + 4 * c - d) * 0.5 * per * per;
    FALLS[n * 4 + 3] = (3 * (b - c) + d - a) * 0.5 * per * per * per;
  }
}
const FOOT = new Float64Array(SHEETS_MOST);
const FORKED = new Uint8Array(SHEETS_MOST);
const NUMBER = new Int32Array(SHEETS_MOST);
const SHEET_INK = new Int32Array(SHEETS_MOST * PARTS);
/**
 * A block of land by its sheets (FOOT, FORKED, NUMBER: `count` of them, the foot of one more over them). A new edge is `g0` over its sheet's foot at the block's first cell, and so much more a
 * cell right, down and both. The same as the cells of `landBlock` one by one, but that nothing is asked twice.
 */
function sheetsBlock(v: PaperView, xs: number, xe: number, ys: number, ye: number, mine: number, count: number, thin: number, g0: number, gx1: number, gy1: number, gxy: number, line: number, turns: boolean, shoreToo: boolean, single: boolean): void {
  const { SN, width, pixels } = v;
  const B = cB;
  const A = FALLS;
  const ink = SHEET_INK;
  const bases = cBase;
  const drops = cDrop;
  const edges = cEdge;
  const per = 1 / SN;
  const { shade, cut } = K;
  const standing = v.lift > 0;
  const soft = SOFT * thin;
  const slantX = gx1 + gxy * 0.5 * SN;
  const slantY = gy1 + gxy * 0.5 * SN;
  const slant = Math.abs(slantX) + Math.abs(slantY);
  fallsOf(PATCH, per);
  const most = xe - xs;
  const all = count * PARTS;
  const quick = !turns;
  // (Its colours are mixed as they are asked for: none yet.)
  for (let k = 0; k < all; k += 1) ink[k] = 0;
  let last = single ? B[ys * width + xs] : -1;
  // (The sheet the last cell lay on.)
  let j = 0;
  let foot0 = FOOT[0];
  let footG = FORKED[0];
  let top0 = FOOT[1];
  let topG = FORKED[1];
  let heavyOne = NUMBER[0] % HEAVY === 0;
  let wide = heavyOne ? WIDE_HEAVY : WIDE;
  for (let y = ys; y <= ye; y += 1) {
    const m = y - ys;
    // (The row's own curve: the four columns' heights along it, and how fast each goes down the screen there.)
    const r0 = A[0] + m * (A[1] + m * (A[2] + m * A[3]));
    const r1 = A[4] + m * (A[5] + m * (A[6] + m * A[7]));
    const r2 = A[8] + m * (A[9] + m * (A[10] + m * A[11]));
    const r3 = A[12] + m * (A[13] + m * (A[14] + m * A[15]));
    const q0 = A[1] + m * (2 * A[2] + m * 3 * A[3]);
    const q1 = A[5] + m * (2 * A[6] + m * 3 * A[7]);
    const q2 = A[9] + m * (2 * A[10] + m * 3 * A[11]);
    const q3 = A[13] + m * (2 * A[14] + m * 3 * A[15]);
    const v1 = (q2 - q0) * 0.5 * per;
    const v2 = (2 * q0 - 5 * q1 + 4 * q2 - q3) * 0.5 * per * per;
    const v3 = (3 * (q1 - q2) + q3 - q0) * 0.5 * per * per * per;
    const h1 = (r2 - r0) * 0.5 * per;
    const h2 = (2 * r0 - 5 * r1 + 4 * r2 - r3) * 0.5 * per * per;
    const h3 = (3 * (r1 - r2) + r3 - r0) * 0.5 * per * per * per;
    // (The most the ground climbs in a cell anywhere along the row: a cell farther than that from its sheet's edge needs no slope of its own.)
    const slope1 = h1 + most * (2 * h2 + most * 3 * h3);
    const ax1 = Math.max(Math.abs(h1), Math.abs(slope1)) + Math.abs(h3) * most * most * 0.75;
    const ay1 = Math.max(Math.abs(q1), Math.abs(q2)) + (Math.abs(q0 - 2 * q1 + q2) + Math.abs(q1 - 2 * q2 + q3)) * 0.125;
    const climb1 = 0.6 * Math.max(ax1, ay1) + 0.4 * (ax1 + ay1) + 1e-9;
    let reach = (climb1 + slant * footG) * wide;
    const gap0 = g0 + gy1 * m;
    const gd = gx1 + gxy * m;
    const sun0 = K.s0 + K.sy * m;
    const sd = K.sx + K.sxy * m;
    const stood0 = K.c0 + K.cy * m;
    const cd = K.cx + K.cxy * m;
    const stands0 = K.w0 + K.wy * m;
    const wd = K.wx + K.wxy * m;
    const row = y * width + xs;
    // PLAIN between these two heights a cell is its sheet and nothing else, wherever in the row it is (none by a shadow's edge). A row whose two ends lie well between them is it all along, by how far it can bend.
    let plainFrom = 1;
    let plainTo = 0;
    let plainPart = 0;
    const gn = gap0 + gd * most;
    const gl = gap0 < gn ? gap0 : gn;
    const gh = gap0 < gn ? gn : gap0;
    const sun1 = sun0 + sd * most;
    const back = sun0 > 0.9 && sun1 > 0.9;
    const stood1 = stood0 + cd * most;
    const stoodLeast = stood0 < stood1 ? stood0 : stood1;
    const stoodMost = stood0 < stood1 ? stood1 : stood0;
    const share = back ? 0 : Math.min(1.01, SHADES * Math.max(0, sun0, sun1));
    if (quick) {
      if (r1 < foot0 + footG * gap0 || r1 >= top0 + topG * gap0) {
        // (It begins on another sheet than the last one ended on.)
        while (j > 0 && r1 < FOOT[j] + FORKED[j] * gap0) j -= 1;
        while (j < count - 1 && r1 >= FOOT[j + 1] + FORKED[j + 1] * gap0) j += 1;
        foot0 = FOOT[j];
        footG = FORKED[j];
        top0 = FOOT[j + 1];
        topG = FORKED[j + 1];
        heavyOne = NUMBER[j] % HEAVY === 0;
        wide = heavyOne ? WIDE_HEAVY : WIDE;
        reach = (climb1 + slant * footG) * wide;
      }
      plainFrom = foot0 + footG * gh + reach;
      plainTo = top0 + topG * gl - share * (top0 + topG * gh - foot0 - footG * gl);
      plainPart = (back ? 2 : shade) * 3;
      if (shade === 1 && !back) {
        // (By a shadow's edge: where the shadow stands clear over the next sheet up all along the row, or clear under it.)
        if (stoodMost <= top0 + topG * gl) plainPart = 0;
        else if (stoodLeast >= top0 + topG * gh + soft) plainPart = 6;
        else plainTo = plainFrom;
      }
      const hn = r1 + most * (h1 + most * (h2 + most * h3));
      const slack = (Math.abs(h2) + Math.abs(h3) * most * 1.5) * most * most * 0.25;
      if ((r1 < hn ? r1 : hn) - slack > plainFrom && (r1 < hn ? hn : r1) + slack < plainTo) {
        const k = j * PARTS + plainPart;
        for (let x = 0; x <= most; x += 1) {
          const i = row + x;
          const kind = B[i];
          if (kind !== last) {
            if (shoreToo && WATER[kind] === 1) continue;
            last = kind;
            for (let n = 0; n < all; n += 1) ink[n] = 0;
          }
          let c = ink[k];
          if (c === 0) ink[k] = c = landInk(v, (kind * TINTS + tintOf(foot0)) * PARTS + plainPart, mine);
          pixels[i] = c;
          if (standing) {
            const foot = foot0 + footG * (gap0 + gd * x);
            bases[i] = foot;
            drops[i] = (r1 + x * (h1 + x * (h2 + x * h3)) - foot) * (stands0 + wd * x);
            edges[i] = 0;
          }
        }
        continue;
      }
    }
    for (let x = 0; x <= most; x += 1) {
      const i = row + x;
      let kind = B[i];
      const h = r1 + x * (h1 + x * (h2 + x * h3));
      if (turns) kind = hued(kind, h, 0);
      if (kind !== last) {
        if (shoreToo && WATER[kind] === 1) continue;
        last = kind;
        for (let k = 0; k < all; k += 1) ink[k] = 0;
      }
      if (h > plainFrom && h < plainTo) {
        let c = ink[j * PARTS + plainPart];
        if (c === 0) ink[j * PARTS + plainPart] = c = landInk(v, (kind * TINTS + tintOf(foot0)) * PARTS + plainPart, mine);
        pixels[i] = c;
        if (standing) {
          const foot = foot0 + footG * (gap0 + gd * x);
          bases[i] = foot;
          drops[i] = (h - foot) * (stands0 + wd * x);
          edges[i] = 0;
        }
        continue;
      }
      const gap = gap0 + gd * x;
      let foot = foot0 + footG * gap;
      let top = top0 + topG * gap;
      if (h < foot || h >= top) {
        while (j > 0 && h < FOOT[j] + FORKED[j] * gap) j -= 1;
        while (j < count - 1 && h >= FOOT[j + 1] + FORKED[j + 1] * gap) j += 1;
        foot0 = FOOT[j];
        footG = FORKED[j];
        top0 = FOOT[j + 1];
        topG = FORKED[j + 1];
        foot = foot0 + footG * gap;
        top = top0 + topG * gap;
        heavyOne = NUMBER[j] % HEAVY === 0;
        wide = heavyOne ? WIDE_HEAVY : WIDE;
        reach = (climb1 + slant * footG) * wide;
        if (quick) {
          plainFrom = foot0 + footG * gh + reach;
          plainTo = top0 + topG * gl - share * (top0 + topG * gh - foot0 - footG * gl);
          if (shade === 1 && !back) {
            if (stoodMost <= top0 + topG * gl) plainPart = 0;
            else if (stoodLeast >= top0 + topG * gh + soft) plainPart = 6;
            else plainTo = plainFrom;
          }
        }
      }
      const d = h - foot;
      if (standing) {
        bases[i] = foot;
        drops[i] = d * (stands0 + wd * x);
        edges[i] = 0;
      }
      let k = SHEET;
      const toSun = sun0 + sd * x;
      if (d < reach) {
        const gx = h1 + x * (2 * h2 + x * 3 * h3);
        const gy = q1 + x * (v1 + x * (v2 + x * v3));
        const ax = Math.abs(gx - slantX * footG);
        const ay = Math.abs(gy - slantY * footG);
        const climb = 0.6 * Math.max(ax, ay) + 0.4 * (ax + ay);
        const heavy = !heavyOne ? WIDE : footG === 1 ? heavier(gap / thin) : WIDE_HEAVY;
        if (!standing) {
          if (d < heavy * climb) k = toSun < 0 ? LIT : DARK;
        } else if (inProfile(Math.abs(gx), gy, stands0 + wd * x)) edges[i] = NEVER;
        else {
          if (d < (gy < 0 ? (stands0 + wd * x > 0 ? WIDE : heavy) : heavy * line) * climb) {
            k = toSun < 0 ? LIT : DARK;
            edges[i] = 1;
          }
        }
      }
      let shaded = 0;
      if (k === SHEET && top - h < Math.min(1.01, toSun * SHADES) * (top - foot)) shaded = 2;
      else if (shade !== 0) {
        const above = stood0 + cd * x - top;
        if (above > 0) shaded = above < soft ? 1 : 2;
      }
      if (cut && k !== SHEET && K.b0 + K.bx * x + K.by * m > CUT.at) {
        const bed = bedAt(foot0 + (footG === 1 ? thin : 0)) * TINTS * PARTS + k + shaded * 3;
        if (standing) edges[i] = BEDDED;
        pixels[i] = MEMO_AT[bed & 15] === (mine | bed) ? MEMO[bed & 15] : landInk(v, bed, mine);
        continue;
      }
      k += j * PARTS + shaded * 3;
      let c = ink[k];
      if (c === 0) ink[k] = c = landInk(v, (kind * TINTS + tintOf(foot0)) * PARTS + (k % PARTS), mine);
      pixels[i] = c;
    }
  }
}
/** A cell of land's colour, hazed and shaded, kept for the rest of its block. */
function landInk(v: PaperView, at: number, mine: number): number {
  const { dark, hazed } = K;
  const shaded = ((at % PARTS) / 3) | 0;
  // (Toward evening the shade is weaker: mixed as it is wanted.)
  const plain = dark < 1 ? at - shaded * 3 : at;
  let c = INK[plain];
  if (c === 0) c = inkOf(v, plain);
  if (dark < 1 && shaded !== 0) c = cool(c, shaded === 1 ? dark * 0.5 : dark);
  if (hazed) c = v.veil(c, K.sky, K.part) | 0;
  MEMO_AT[at & 15] = mine | at;
  MEMO[at & 15] = c;
  return c;
}

/**
 * Water by day: its sheets by its depth (`level`: all of it that one; -1: each cell its own), the coast's line and the shadows on it. `shore`: only the cells of water in a block
 * of land and water.
 */
function waterBlock(v: PaperView, xs: number, xe: number, ys: number, ye: number, s00: number, level: number, shore: boolean): void {
  const { GW, SN, width, height, pixels } = v;
  const B = cB;
  const L = LAND;
  const { shade } = K;
  const per = 1 / SN;
  const standing = v.lift > 0;
  const mine = nextBlock();
  const coast = shore || coastBy(xs, xe, ys, ye, s00, GW, width, height);
  // (Where every corner's step is of one size the level it lies on is one: `poolAt` and `baseOf`, for water under two beds deep on its shore.)
  const step = Math.floor(K.l0);
  const flat = standing && step === Math.floor(sStep[s00 + 1]) && step === Math.floor(sStep[s00 + GW]) && step === Math.floor(sStep[s00 + GW + 1]);
  const thin1 = POWER[step + 20];
  // (A lake's sheets by the water about, straight between the samples.)
  const p0 = sPool[s00], px = (sPool[s00 + 1] - p0) * per, py = (sPool[s00 + GW] - p0) * per, pxy = (sPool[s00 + GW + 1] - sPool[s00 + 1] - sPool[s00 + GW] + p0) * per * per;
  const lake = Math.max(p0, sPool[s00 + 1], sPool[s00 + GW], sPool[s00 + GW + 1]) >= LAKE_AT[0];
  const quick = !coast && (level >= 0 || !lake) && (!standing || flat) && shade !== 1 && (cAny[s00] & 4) !== 0;
  const o00 = sOver[s00], o10 = sOver[s00 + 1], o01 = sOver[s00 + GW], o11 = sOver[s00 + GW + 1];
  for (let y = ys; y <= ye; y += 1) {
    const n = y - ys;
    rowOf(PATCH, n * Math.round(60 * per), per);
    const r0 = ROW[0], r1 = ROW[1], r2 = ROW[2], r3 = ROW[3];
    const h1 = (r2 - r0) * 0.5 * per;
    const h2 = (2 * r0 - 5 * r1 + 4 * r2 - r3) * 0.5 * per * per;
    const h3 = (3 * (r1 - r2) + r3 - r0) * 0.5 * per * per * per;
    const over0 = o00 + (o01 - o00) * n * per;
    const overD = (o10 + (o11 - o10) * n * per - over0) * per;
    let i = y * width + xs;
    if (quick) {
      // (Of one depth all along the row, by its ends.)
      const n1 = xe - xs;
      const hn = r1 + n1 * (h1 + n1 * (h2 + n1 * h3));
      const slack = (Math.abs(h2) + Math.abs(h3) * n1 * 1.5) * n1 * n1 * 0.25;
      const deep = level >= 0 ? level : deepOf((r1 < hn ? r1 : hn) - slack);
      if (level >= 0 || deep === deepOf((r1 < hn ? hn : r1) + slack)) {
        let at = (B[i] * TINTS + deep) * PARTS + shade * 3;
        const c = MEMO_AT[at & 15] === (mine | at) ? MEMO[at & 15] : landInk(v, at, mine);
        if (standing) {
          if ((r1 < hn ? hn : r1) + slack >= LIFT + 2 * BED) at = -1;
          else for (let x = 0; x <= n1; x += 1) {
            cBase[i + x] = LIFT - 0.5 * thin1;
            cDrop[i + x] = (Math.max(0, r1 - LIFT + x * (h1 + x * (h2 + x * h3))) + 0.5 * thin1) * (K.w0 + K.wx * x + K.wy * n + K.wxy * x * n);
            cEdge[i + x] = NEVER;
          }
        }
        if (at >= 0) {
          for (const end = i + n1; i <= end; i += 1) pixels[i] = c;
          continue;
        }
      }
    }
    for (let x = 0; x <= xe - xs; x += 1, i += 1) {
      const kind = B[i];
      if (WATER[kind] === 0) continue;
      const h = r1 + x * (h1 + x * (h2 + x * h3));
      let at = (kind * TINTS + (level >= 0 ? level : lake ? deepAt(h, p0 + px * x + py * n + pxy * x * n) : deepOf(h))) * PARTS;
      let line = coast;
      if (standing) {
        const stands = K.w0 + K.wx * x + K.wy * n + K.wxy * x * n;
        if (flat && h < LIFT + 2 * BED) {
          BASE.thin = thin1;
          cBase[i] = LIFT - 0.5 * thin1;
          cDrop[i] = ((h < LIFT ? LIFT : h) - LIFT + 0.5 * thin1) * stands;
        } else layCell(i, true, h, baseOf(poolAt(h), K.l0 + K.lx * x + K.ly * n + K.lxy * x * n), stands);
        cEdge[i] = NEVER;
        line = coast && stands * BASE.thin < STANDS_FROM;
      }
      // THE COAST: the heaviest line of all, two cells of it, drawn on the water's side.
      // (None where walls stand: there the shore is one.)
      if (line) {
        const q = xs + x;
        line = (q > 0 && L[B[i - 1]] === 1) || (q + 1 < width && L[B[i + 1]] === 1) || (y > 0 && L[B[i - width]] === 1) || (y + 1 < height && L[B[i + width]] === 1) || (q > 1 && L[B[i - 2]] === 1) || (q + 2 < width && L[B[i + 2]] === 1) || (y > 1 && L[B[i - 2 * width]] === 1) || (y + 2 < height && L[B[i + 2 * width]] === 1);
      }
      if (line) at += DARK;
      else if (shade !== 0) {
        const over = shore ? K.c0 + K.cx * x + K.cy * n + K.cxy * x * n - (h < LIFT ? LIFT : h) : over0 + overD * x;
        if (over > 0) at += over < 0.001 ? 3 : 6;
      }
      const m = at & 15;
      pixels[i] = MEMO_AT[m] === (mine | at) ? MEMO[m] : landInk(v, at, mine);
    }
  }
}

/** A sheet's wall with no light of its own on it. */
const darker = (c: number): number => shade(c, 0.72);
/** A wall's colour `c` with the sun low. Down, no wall is lit by it nor stands in its own shade: little by little they are all one tone, a little darker than their sheets. */
function lowWall(v: PaperView, c: number, biome: number, tone: number, mu: number, s00: number, fu: number, fv: number, own: number): number {
  const lit = v.lowSun(c, biome, tone === LIT ? 2 : 0, mu, s00, fu, fv) | 0;
  if (mu >= SUN_GOES) return lit;
  const sheet = (own * TINTS + 3) * PARTS;
  const flat = darker(v.lowSun(INK[sheet] === 0 ? inkOf(v, sheet) : INK[sheet], biome, 1, mu, s00, fu, fv));
  return mix(lit, flat, Math.min(1, (SUN_GOES - mu) / (SUN_GOES + SUN_GONE))) | 0;
}
/** A block with a coast in it or beside it, or the line into night over it, or some of its cells alone: every cell asks what lies round it. */
function mixedBlock(v: PaperView, xs: number, xe: number, ys: number, ye: number, s00: number, lowSun: boolean): void {
  const { GW, SN, x0, y0, width, height, sMu, pixels } = v;
  const turns = cTurns[s00] === 1;
  const unit = Math.round(60 / SN);
  const C = CURVE;
  const B = cB;
  const { part, sky, shade, dark, hazed } = K;
  const standing = v.lift > 0;
  const s10 = s00 + 1;
  const s01 = s00 + GW;
  const s11 = s01 + 1;
  const m00 = sMu[s00], m10 = sMu[s10], m01 = sMu[s01], m11 = sMu[s11];
  const wet = (cWet[s00] & 1) === 1;
  const per = 1 / SN;
  const bx = x0 + (s00 % GW) * SN;
  const by = y0 + ((s00 / GW) | 0) * SN;
  const mine = nextBlock();
  // (Water with no land in two cells of it has no coast to look for.)
  const coast = !wet || coastBy(xs, xe, ys, ye, s00, GW, width, height);
  for (let y = ys; y <= ye; y += 1) {
    const fv = (y - by) * per;
    let i = y * width + xs;
    rowOf(PATCH, (y - by) * unit, per);
    for (let x = xs; x <= xe; x += 1, i += 1) {
      let biome = B[i];
      if (biome === 255) continue;
      const fu = (x - bx) * per;
      const w = (x - bx) * unit * 8;
      const h = ROW[0] * C[w] + ROW[1] * C[w + 1] + ROW[2] * C[w + 2] + ROW[3] * C[w + 3];
      const l = K.l0 + K.lx * (x - bx) + K.ly * (y - by) + K.lxy * (x - bx) * (y - by);
      const stood = K.c0 + K.cx * (x - bx) + K.cy * (y - by) + K.cxy * (x - bx) * (y - by);
      const stands = standing ? K.w0 + K.wx * (x - bx) + K.wy * (y - by) + K.wxy * (x - bx) * (y - by) : 0;
      let at: number;
      if (WATER[biome] === 1) {
        at = (biome * TINTS + deepAt(h, inBlock(sPool, s00, GW, fu, fv))) * PARTS;
        // THE COAST: the heaviest line of all, two cells of it, drawn on the water's side.
        // (None where walls stand: there the shore is one.)
        if (standing) layCell(i, true, h, baseOf(poolAt(h), l), stands);
        if (coast && (!standing || stands * BASE.thin < STANDS_FROM) && ((x > 0 && LAND[B[i - 1]] === 1) || (x + 1 < width && LAND[B[i + 1]] === 1) || (y > 0 && LAND[B[i - width]] === 1) || (y + 1 < height && LAND[B[i + width]] === 1) || (x > 1 && LAND[B[i - 2]] === 1) || (x + 2 < width && LAND[B[i + 2]] === 1) || (y > 1 && LAND[B[i - 2 * width]] === 1) || (y + 2 < height && LAND[B[i + 2 * width]] === 1))) at += DARK;
        else if (shade !== 0) {
          const over = (wet ? (sOver[s00] * (1 - fu) + sOver[s10] * fu) * (1 - fv) + (sOver[s01] * (1 - fu) + sOver[s11] * fu) * fv : stood - Math.max(h, LIFT));
          if (over > 0) at += over < 0.001 ? 3 : 6;
        }
      } else {
        const gx = (ROW[0] * C[w + 4] + ROW[1] * C[w + 5] + ROW[2] * C[w + 6] + ROW[3] * C[w + 7]) * per;
        const gy = ROW[4] * C[w] + ROW[5] * C[w + 1] + ROW[6] * C[w + 2] + ROW[7] * C[w + 3];
        if (turns) biome = hued(biome, h, 0);
        at = cellAt(biome, h, gx, gy, l, stood, K.s0 + K.sx * (x - bx) + K.sy * (y - by) + K.sxy * (x - bx) * (y - by), stands, K.cut && K.b0 + K.bx * (x - bx) + K.by * (y - by) > CUT.at, shade, K.lx, K.ly);
        if (standing) {
          layCell(i, false, h, BASE.at, stands);
          // (The land over a near shore is that shore's wall.)
          const shore = stands * BASE.thin >= STANDS_FROM && ((y + 1 < height && WATER[B[i + width]] === 1) || (y + 2 < height && WATER[B[i + 2 * width]] === 1));
          if (shore && at % 3 === SHEET) {
            if (K.cut && K.b0 + K.bx * (x - bx) + K.by * (y - by) > CUT.at) at = (bedAt(BASE.at) * TINTS) * PARTS + (((at % PARTS) / 3) | 0) * 3;
            at += K.s0 < 0 ? LIT : DARK;
          }
        }
      }
      const mu = lowSun ? (m00 + (m10 - m00) * fu) * (1 - fv) + (m01 + (m11 - m01) * fu) * fv : 1;
      const m = at & 15;
      const key = mine | at;
      let c = MEMO[m];
      if (mu < v.lowFrom || MEMO_AT[m] !== key) {
        const kind = at % 3;
        const shaded = ((at % PARTS) / 3) | 0;
        const from = dark < 1 ? at - shaded * 3 : at;
        c = INK[from];
        if (c === 0) c = inkOf(v, from);
        if (dark < 1 && shaded !== 0) c = cool(c, shaded === 1 ? dark * 0.5 : dark);
        if (mu < v.lowFrom) {
          c = kind !== SHEET && standing ? lowWall(v, c, biome, kind, mu, s00, fu, fv, cB[i]) : v.lowSun(c, biome, kind === LIT ? 2 : kind === DARK ? 0 : 1, mu, s00, fu, fv) | 0;
        }
        if (hazed) c = v.veil(c, sky, part) | 0;
        MEMO_AT[m] = mu < v.lowFrom ? 0 : key;
        MEMO[m] = c;
      }
      pixels[i] = c;
      if (standing) cEdge[i] = WATER[biome] === 1 || BASE.aside ? NEVER : at % 3 === SHEET ? 0 : at >= BEDS_FROM ? BEDDED : 1;
    }
  }
}

/** The land over a near shore is that shore's wall: its last two rows over the water. */
function shoreWall(v: PaperView, xs: number, xe: number, ys: number, ye: number, s00: number): void {
  const { GW, width, height, pixels } = v;
  const B = cB;
  const thin = POWER[stepOf(s00, GW) + 20];
  const tone = K.s0 < 0 ? LIT : DARK;
  const mine = nextBlock();
  for (let y = ys; y <= ye; y += 1) for (let x = xs; x <= xe; x += 1) {
    const i = y * width + x;
    if (WATER[B[i]] === 1 || cEdge[i] !== 0 || !((y + 1 < height && WATER[B[i + width]] === 1) || (y + 2 < height && WATER[B[i + 2 * width]] === 1))) continue;
    const m = x - xs;
    const n = y - ys;
    if ((K.w0 + K.wx * m + K.wy * n + K.wxy * m * n) * thin < STANDS_FROM) continue;
    const base = cBase[i];
    const low = ((base / (2 * thin)) | 0) * 2 * thin;
    const bedded = K.cut && K.b0 + K.bx * m + K.by * n > CUT.at;
    const shaded = K.shade !== 0 && K.c0 + K.cx * m + K.cy * n + K.cxy * m * n > base + thin ? 6 : 0;
    const at = (bedded ? bedAt(base) * TINTS : (cTurns[s00] === 1 ? hued(B[i], base, 0) : B[i]) * TINTS + tintOf(low)) * PARTS + tone + shaded;
    pixels[i] = MEMO_AT[at & 15] === (mine | at) ? MEMO[at & 15] : landInk(v, at, mine);
    cEdge[i] = bedded ? BEDDED : 1;
  }
}

const CREST = new Float64Array(4);
/** A block with a ridge across it: no edge is drawn where near ground gives way to far; each cell takes the sheet its nearest sample lies on. */
function crestBlock(v: PaperView, xs: number, xe: number, ys: number, ye: number, s00: number, lowSun: boolean): void {
  const { GW, SN, x0, y0, width, sMu, pixels } = v;
  const { part, sky, dark, hazed } = K;
  const bx = x0 + (s00 % GW) * SN;
  const by = y0 + ((s00 / GW) | 0) * SN;
  // (How far the shadow stands over the sheet at each of its samples: between them the shade's edge runs straight.)
  for (let n = 0; n < 4; n += 1) {
    const s = s00 + (n & 1) + (n >> 1) * GW;
    const thick = 2 * POWER[Math.floor(sStep[s]) + 20];
    CREST[n] = Math.max(-0.1, Math.min(0.1, sLean[s] > 0.5 ? 0.1 : sCast[s] + LIFT - (((sHigh[s] / thick) | 0) + 1) * thick));
  }
  for (let y = ys; y <= ye; y += 1) for (let x = xs; x <= xe; x += 1) {
    const i = y * width + x;
    if (cB[i] === 255) continue;
    const s = s00 + ((x - bx) * 2 >= SN ? 1 : 0) + ((y - by) * 2 >= SN ? GW : 0);
    const h = sHigh[s];
    const biome = cTurns[s00] === 1 ? hued(cB[i], h, 0) : cB[i];
    const wet = WATER[biome] === 1;
    const thick = 2 * POWER[Math.floor(sStep[s]) + 20];
    const low = ((h / thick) | 0) * thick;
    let c = INK[(biome * TINTS + (wet ? deepAt(h, sPool[s]) : tintOf(low))) * PARTS];
    if (c === 0) c = inkOf(v, (biome * TINTS + (wet ? deepAt(h, sPool[s]) : tintOf(low))) * PARTS);
    const fu = (x - bx) / SN;
    const fv = (y - by) / SN;
    if ((CREST[0] * (1 - fu) + CREST[1] * fu) * (1 - fv) + (CREST[2] * (1 - fu) + CREST[3] * fu) * fv > 0) c = cool(c, dark);
    if (lowSun && sMu[s] < v.lowFrom) c = v.lowSun(c, biome, 1, sMu[s], s00, 0, 0) | 0;
    if (hazed) c = v.veil(c, sky, part) | 0;
    pixels[i] = c;
  }
}

/** Whether a block or one of the eight round it has land in it (`cAny`). */
function landBy(s00: number, GW: number): boolean {
  const A = cAny;
  const from = s00 % GW === 0 ? 0 : -1;
  for (let at = s00 >= GW ? s00 - GW : s00, end = s00 + GW < A.length ? s00 + GW : s00; at <= end; at += GW) for (let d = from; d <= 1; d += 1) if ((A[at + d] & 2) !== 0) return true;
  return false;
}
/** Whether there is land within two cells of a block. */
const coastBy = (xs: number, xe: number, ys: number, ye: number, s00: number, GW: number, width: number, height: number): boolean => landBy(s00, GW) && landRound(xs, xe, ys, ye, width, height) + landRound(xs - 1, xe + 1, ys - 1, ye + 1, width, height) > 0;
/** How many of the cells right round a block are land (a cell off the picture is none). */
function landRound(xs: number, xe: number, ys: number, ye: number, width: number, height: number): number {
  const B = cB;
  const L = LAND;
  const x0 = xs < 0 ? 0 : xs;
  const x1 = xe < width ? xe : width - 1;
  let n = 0;
  if (ys > 0) for (let i = (ys - 1) * width + x0, k = i + x1 - x0; i <= k; i += 1) n += L[B[i]];
  if (ye + 1 < height) for (let i = (ye + 1) * width + x0, k = i + x1 - x0; i <= k; i += 1) n += L[B[i]];
  const y0 = ys < 0 ? 0 : ys;
  const y1 = ye < height ? ye : height - 1;
  if (xs > 0) for (let y = y0; y <= y1; y += 1) n += L[B[y * width + xs - 1]];
  if (xe + 1 < width) for (let y = y0; y <= y1; y += 1) n += L[B[y * width + xe + 1]];
  return n;
}
/** All of a block in one colour. */
function fill(pixels: Uint32Array, c: number, xs: number, xe: number, ys: number, ye: number, width: number): void {
  for (let y = ys; y <= ye; y += 1) for (let i = y * width + xs, k = i + xe - xs; i <= k; i += 1) pixels[i] = c;
}

/** The block whose numbers `K` and `PATCH` hold (-1: none), and whether a ridge crosses it: along the world's rim the cells come one by one. */
const FOR = { s00: -1, crest: false };
/** Paint the ground of the cells (xs..xe, ys..ye) of the block whose first sample is `s00`. */
export function paperBlock(v: PaperView, xs: number, xe: number, ys: number, ye: number, s00: number): void {
  const { GW, SN, width, height, sMu, sPart, pixels } = v;
  const B = cB;
  const s10 = s00 + 1;
  const s01 = s00 + GW;
  const s11 = s01 + 1;
  const m00 = sMu[s00], m10 = sMu[s10], m01 = sMu[s01], m11 = sMu[s11];
  const lowSun = m00 < v.lowFrom || m10 < v.lowFrom || m01 < v.lowFrom || m11 < v.lowFrom;
  if (xe === xs && ye === ys && FOR.s00 === s00) {
    if (FOR.crest) {
      crestBlock(v, xs, xe, ys, ye, s00, lowSun);
      if (v.lift > 0) layBlock(v, xs, xe, ys, ye, s00, true);
    } else mixedBlock(v, xs, xe, ys, ye, s00, lowSun);
    return;
  }
  const middle = (m00 + m10 + m01 + m11) * 0.25;
  const part = (sPart[s00] + sPart[s10] + sPart[s01] + sPart[s11]) * 0.25;
  const hazed = part >= 0.04;
  const sky = hazed ? v.hazeAt(s00, middle, part) : 0;
  // The shade: a share of the light gone, the warm of it first, so it is cool; less as the sun goes down, and none by night.
  const dark = shadeBy(middle);
  const shade = cShade[s00];
  const wet = cWet[s00] === 1;
  const day = !lowSun && xe > xs;
  const quick = day && dark >= 1;
  const night = m00 < -0.05 && m10 < -0.05 && m01 < -0.05 && m11 < -0.05;
  const deep = (cWet[s00] & 1) === 1 ? deepAt(sHigh[s00], sPool[s00]) : 0;
  const level = deep === deepAt(sHigh[s10], sPool[s10]) && deep === deepAt(sHigh[s01], sPool[s01]) && deep === deepAt(sHigh[s11], sPool[s11]);
  if (wet && level && xe > xs && ((quick && shade !== 1) || night) && !coastBy(xs, xe, ys, ye, s00, GW, width, height)) {
    // (Open water, no coast beside it.)
    const b = B[ys * width + xs];
    const at = (b * TINTS + (night ? 0 : deep)) * PARTS + (night ? 0 : shade * 3);
    let c = INK[at] !== 0 ? INK[at] : inkOf(v, at);
    if (night) c = v.lowSun(c, b, 1, middle, s00, 0, 0) | 0;
    if (hazed) c = v.veil(c, sky, part) | 0;
    fill(pixels, c, xs, xe, ys, ye, width);
    if (v.lift > 0) layBlock(v, xs, xe, ys, ye, s00, false);
    return;
  }
  if (night && v.darkInks !== null && xe > xs) {
    let was = -1;
    let c = 0;
    for (let y = ys; y <= ye; y += 1) for (let i = y * width + xs, k = i + xe - xs; i <= k; i += 1) {
      const b = B[i];
      if (b !== was) {
        was = b;
        c = hazed ? v.veil(v.darkInks[b], sky, part) | 0 : v.darkInks[b];
      }
      if (b !== 255) pixels[i] = c;
    }
    if (v.lift > 0) layBlock(v, xs, xe, ys, ye, s00, false);
    return;
  }
  const per = 1 / SN;
  const l00 = sStep[s00], l10 = sStep[s10], l01 = sStep[s01], l11 = sStep[s11];
  K.s0 = sLean[s00];
  K.sx = (sLean[s10] - sLean[s00]) * per;
  K.sy = (sLean[s01] - sLean[s00]) * per;
  K.sxy = (sLean[s11] - sLean[s10] - sLean[s01] + sLean[s00]) * per * per;
  K.l0 = l00;
  K.lx = (l10 - l00) * per;
  K.ly = (l01 - l00) * per;
  K.lxy = (l11 - l10 - l01 + l00) * per * per;
  K.c0 = sCast[s00] + LIFT;
  K.cx = (sCast[s10] - sCast[s00]) * per;
  K.cy = (sCast[s01] - sCast[s00]) * per;
  K.cxy = (sCast[s11] - sCast[s10] - sCast[s01] + sCast[s00]) * per * per;
  K.w0 = sWall[s00];
  K.wx = (sWall[s10] - sWall[s00]) * per;
  K.wy = (sWall[s01] - sWall[s00]) * per;
  K.wxy = (sWall[s11] - sWall[s10] - sWall[s01] + sWall[s00]) * per * per;
  K.b0 = sBroad[s00];
  K.bx = (sBroad[s10] - sBroad[s00]) * per;
  K.by = (sBroad[s01] - sBroad[s00]) * per;
  K.cut = STRATA.on && !v.told && v.lift > 0 && Math.max(sBroad[s00], sBroad[s10], sBroad[s01], sBroad[s11]) > CUT.at;
  K.part = part;
  K.sky = sky;
  K.shade = shade;
  K.dark = dark;
  K.hazed = hazed;
  FOR.s00 = s00;
  FOR.crest = !patchOf(v, s00);
  if (FOR.crest) {
    crestBlock(v, xs, xe, ys, ye, s00, lowSun);
    if (v.lift > 0) layBlock(v, xs, xe, ys, ye, s00, true);
    return;
  }
  if (day && (cWet[s00] & 1) === 1) {
    waterBlock(v, xs, xe, ys, ye, s00, level ? deep : -1, false);
    return;
  }
  // (A coast: the land of it as land, then the water as water, and where walls stand the land over the water is a wall.)
  const shore = cWet[s00] === 0;
  if (day && landBlock(v, xs, xe, ys, ye, width, pixels, l00, l10, l01, l11, cTurns[s00] === 1, shore, (cAny[s00] & 4) !== 0)) {
    if (shore) {
      waterBlock(v, xs, xe, ys, ye, s00, -1, true);
      if (v.lift > 0) shoreWall(v, xs, xe, ys, ye, s00);
    }
    return;
  }
  mixedBlock(v, xs, xe, ys, ye, s00, lowSun);
}

let xBottom = new Int32Array(0);
let xBase = new Float32Array(0);
/**
 * The picture's walls, a column of one each: the cell its edge lies on, the rows it fills (after the first, before the second), how many it would were nothing in front of it, the one that goes
 * on from it to the right (0: none), whether one goes on to it from the left; and by cell, which it is.
 */
let WALLS = 0;
let wCell = new Int32Array(4096);
let wTop = new Int32Array(4096);
let wEnd = new Int32Array(4096);
let wFull = new Float32Array(4096);
let wNext = new Int32Array(4096);
let wLed = new Uint8Array(4096);
/** The columns that stand beyond both of their neighbours somewhere. */
let wAlone = new Int32Array(4096);
/** ...and what the land is at its edge: how it rises toward the sun, how far the shadow stands over it, how steep it lies about there. */
let wLean = new Float32Array(4096);
let wOver = new Float32Array(4096);
let wSteep = new Float32Array(4096);
let wBase = new Float32Array(4096);
/** ...and what it is made of: its place in INK, in the sun and without a tone. */
let wOf = new Int32Array(4096);
let cWall = new Int32Array(0);
/** A wall's light is that of so many columns of it either side: the land's, not one cell's. */
const ALONG = 5;
/** The sun this far under the horizon (the sine), the walls have nothing of it left. */
const SUN_GONE = 0.06;
/** ...from here on (it is still up). */
const SUN_GOES = 0.02;
/** Two sheets nearer in height than this (heights) are one: the new edge rises a little over the land as the step changes. */
const SAME = 0.012;
function moreWalls(): void {
  const more = <T extends Int32Array | Float32Array>(from: T, to: T): T => { to.set(from); return to; };
  const n = wCell.length * 2;
  wCell = more(wCell, new Int32Array(n));
  wTop = more(wTop, new Int32Array(n));
  wEnd = more(wEnd, new Int32Array(n));
  wFull = more(wFull, new Float32Array(n));
  wLean = more(wLean, new Float32Array(n));
  wOver = more(wOver, new Float32Array(n));
  wSteep = more(wSteep, new Float32Array(n));
  wBase = more(wBase, new Float32Array(n));
  wOf = new Int32Array(n);
  wNext = new Int32Array(n);
  wLed = new Uint8Array(n);
  wAlone = new Int32Array(n);
}
const RUN: number[] = [];
/** A cell a wall is drawn on. */
const STOOD = -1;
/** The step a block's sheets go by (`landBlock`): the logarithm of the thinner one, a whole number. */
const stepOf = (s00: number, GW: number): number => {
  const a = sStep[s00], b = sStep[s00 + 1], c = sStep[s00 + GW], d = sStep[s00 + GW + 1];
  return Math.floor(Math.max(Math.min(a, b, c, d), Math.max(a, b, c, d) - 1.2));
};
/** A field at a cell of the block whose first sample is s, (fu, fv) across it. */
const inBlock = (F: Float32Array, s: number, GW: number, fu: number, fv: number): number => (F[s] * (1 - fu) + F[s + 1] * fu) * (1 - fv) + (F[s + GW] * (1 - fu) + F[s + GW + 1] * fu) * fv;
/** What the land is where wall n stands, `drop` over the sheet below it: once, from the samples round it. */
function wallAt(v: PaperView, n: number, base: number, drop: number): void {
  const { GW, SN, x0, y0, width } = v;
  const x = (wCell[n] % width) - x0;
  const y = ((wCell[n] / width) | 0) - y0;
  const s = ((y / SN) | 0) * GW + ((x / SN) | 0);
  const fu = (x % SN) / SN;
  const fv = (y % SN) / SN;
  wBase[n] = base;
  wFull[n] = drop * inBlock(sWall, s, GW, fu, fv);
  wLean[n] = inBlock(sLean, s, GW, fu, fv);
  wOver[n] = inBlock(sCast, s, GW, fu, fv) + LIFT - base - POWER[stepOf(s, GW) + 20];
  wSteep[n] = inBlock(sBroad, s, GW, fu, fv);
}
/** What wall n is made of, the land lying so steep about there: a bed of its own, or its sheet. */
function wallOf(v: PaperView, n: number, steep: number): number {
  const { GW, SN, x0, y0, width } = v;
  const i = wCell[n];
  const s = ((((i / width) | 0) - y0) / SN | 0) * GW + ((((i % width) - x0) / SN) | 0);
  const base = cBase[i];
  const thin = POWER[stepOf(s, GW) + 20];
  const low = ((base / (2 * thin)) | 0) * 2 * thin;
  if (STRATA.on && !v.told && steep > CUT.at) return bedAt(base - low > thin * 0.05 ? low + thin : low) * TINTS * PARTS;
  return ((cTurns[s] === 1 ? hued(cB[i], base, 0) : cB[i]) * TINTS + tintOf(low)) * PARTS;
}
/** Wall n's ink, by what it is made of and the light its run has there. */
function wallInk(v: PaperView, n: number, lean: number, over: number): number {
  const { GW, SN, x0, y0, width, sMu, sPart } = v;
  const i = wCell[n];
  const x = (i % width) - x0;
  const y = ((i / width) | 0) - y0;
  const s = ((y / SN) | 0) * GW + ((x / SN) | 0);
  const fu = (x % SN) / SN;
  const fv = (y % SN) / SN;
  const mu = inBlock(sMu, s, GW, fu, fv);
  // (By night the ground is one dark tone a kind, and a wall a little darker.)
  if (mu < -0.05) return darker(v.pixels[wTop[n] * width + x + x0]);
  const tone = lean < 0 ? LIT : DARK;
  const at = wOf[n] + tone;
  // (The next column along is nearly always of the same block and the same stuff: its ink is the last one's.)
  if (KEPT.s === s && KEPT.at === at && KEPT.over === over > 0) return KEPT.ink;
  let c = INK[at];
  if (c === 0) c = inkOf(v, at);
  const middle = (sMu[s] + sMu[s + 1] + sMu[s + GW] + sMu[s + GW + 1]) * 0.25;
  if (over > 0) c = cool(c, shadeBy(middle));
  if (mu < v.lowFrom) c = lowWall(v, c, cB[i], tone, mu, s, fu, fv, cB[i]);
  const part = (sPart[s] + sPart[s + 1] + sPart[s + GW] + sPart[s + GW + 1]) * 0.25;
  if (part >= 0.04) c = v.veil(c, v.hazeAt(s, middle, part), part) | 0;
  KEPT.s = mu < v.lowFrom ? -1 : s;
  KEPT.at = at;
  KEPT.over = over > 0;
  KEPT.ink = c;
  return c;
}
const KEPT = { s: -1, at: 0, over: false, ink: 0 };
const SORTED = new Int32Array(ALONG * 2 + 1);
/** The wall of the run from place `from` up to `to` whose edge lies in the middle of them by height: where two edges meet the columns have now one, now the other, and the wall was striped. */
function middleOf(from: number, to: number): number {
  let n = 0;
  for (let q = from; q < to; q += 1) {
    const w = RUN[q];
    const high = wBase[w];
    let k = n;
    for (; k > 0 && wBase[SORTED[k - 1]] > high; k -= 1) SORTED[k] = SORTED[k - 1];
    SORTED[k] = w;
    n += 1;
  }
  return SORTED[n >> 1];
}
/** The walls' inks, each decided along its run from what the land is there and nothing the view changes; then they are drawn. */
function drawWalls(v: PaperView): void {
  const { pixels, width, height } = v;
  const heads = wNext;
  heads.fill(0, 0, WALLS);
  const led = wLed;
  led.fill(0, 0, WALLS);
  KEPT.s = -1;
  let ends = 0;
  for (let n = 0; n < WALLS; n += 1) {
    const i = wCell[n];
    if ((i + 1) % width === 0) continue;
    for (let d = 0; d < 7; d += 1) {
      const j = i + 1 + ((d & 1) === 0 ? d >> 1 : -((d + 1) >> 1)) * width;
      if (j < 0 || j >= width * height || cWall[j] === 0 || led[cWall[j] - 1] === 1) continue;
      wNext[n] = cWall[j];
      led[cWall[j] - 1] = 1;
      break;
    }
  }
  for (let n = 0; n < WALLS; n += 1) {
    if (led[n] === 1) continue;
    RUN.length = 0;
    for (let k = n + 1; k > 0; k = wNext[k - 1]) RUN.push(k - 1);
    // (What each column's share of the run comes to, as the window goes along it.)
    let steep = 0;
    let from = 0;
    let to = 0;
    // (Where the columns' sheet last changed: a window all of one needs no sorting.)
    let turned = 0;
    for (let a = 0; a < RUN.length; a += 1) {
      for (; to < RUN.length && to <= a + ALONG; to += 1) {
        steep += wSteep[RUN[to]];
        if (to > 0 && wBase[RUN[to]] !== wBase[RUN[to - 1]]) turned = to;
      }
      for (; from < a - ALONG; from += 1) steep -= wSteep[RUN[from]];
      wOf[RUN[a]] = wallOf(v, turned <= from ? RUN[a] : middleOf(from, to), steep / (to - from));
    }
    let lean = 0;
    let over = 0;
    from = 0;
    to = 0;
    for (let a = 0; a < RUN.length; a += 1) {
      for (; to < RUN.length && to <= a + ALONG; to += 1) { lean += wLean[RUN[to]]; over += wOver[RUN[to]]; }
      for (; from < a - ALONG; from += 1) { lean -= wLean[RUN[from]]; over -= wOver[RUN[from]]; }
      const n1 = RUN[a];
      drawWall(v, n1, wallInk(v, n1, lean, over));
      // (Whether some of its rows stand beyond both of its neighbours'.)
      if (!(a > 0 && wTop[RUN[a - 1]] <= wTop[n1] && wEnd[RUN[a - 1]] >= wEnd[n1]) && !(a + 1 < RUN.length && wTop[RUN[a + 1]] <= wTop[n1] && wEnd[RUN[a + 1]] >= wEnd[n1])) wAlone[ends++] = n1;
    }
  }
  // (A sheet's top one row deep between two walls is no sheet to see: it is of the wall over it.)
  for (let n = 0; n < WALLS; n += 1) {
    const k = wEnd[n] * width + (wCell[n] % width);
    if (wEnd[n] + 1 < height && cWall[k] !== STOOD && cWall[k + width] === STOOD) pixels[k] = pixels[k - width];
  }
  // (Nor is one cell of wall across a wall: at the end of one, where it stands taller than what is beside it, it takes what is there.)
  for (let q = 0; q < ends; q += 1) {
    const n = wAlone[q];
    const x = wCell[n] % width;
    if (x === 0 || x === width - 1) continue;
    for (let k = wTop[n] * width + x, e = wEnd[n] * width + x; k < e; k += width) if (cWall[k] === STOOD && cWall[k - 1] !== STOOD && cWall[k + 1] !== STOOD) pixels[k] = pixels[k + (led[n] === 1 ? 1 : -1)];
  }
  for (let n = 0; n < WALLS; n += 1) {
    const x = wCell[n] % width;
    cWall[wCell[n]] = 0;
    for (let k = wTop[n] * width + x, e = wEnd[n] * width + x; k < e; k += width) cWall[k] = 0;
  }
}
/** One column of wall. A tall one is in two tones, the lower darker: it comes up from the foot as the wall grows past TWO_BEDS, to half way at twice that; by the wall's own height, whatever stands before it. */
function drawWall(v: PaperView, n: number, ink: number): void {
  const { pixels, width } = v;
  const i = wCell[n];
  const to = wTop[n];
  const end = wEnd[n];
  const x = i % width;
  const full = wFull[n];
  const foot = Math.min(full * 0.5, full - TWO_BEDS);
  const beds = foot < 2 ? end : to + Math.round(full - foot);
  const low = beds < end ? shade(ink, 0.86) : ink;
  for (let r = to + 1, k = r * width + x; r < end; r += 1, k += width) {
    pixels[k] = r < beds ? ink : low;
    cWall[k] = STOOD;
  }
  // (Its edge's own rows over it are of it.)
  if ((cEdge[i] & 1) === 1) {
    pixels[to * width + x] = ink;
    cWall[to * width + x] = STOOD;
  }
}

/**
 * THE WALLS STAND (the coordinator, 2026-12-23: "the HEIGHT ITSELF steps, before anything is drawn"). The picture is painted on the smooth ground the samples met; here every cell is set
 * down to its own sheet's height, so many rows lower, column by column from the nearest to the farthest, and nothing is drawn over what is nearer. What that leaves between two sheets
 * is the wall between them, as tall as it is; a sheet's edge that falls away from us hides what is under it; and the skyline is cut in steps. No ray is cast for it and no height read.
 */
export function paperStand(v: PaperView): void {
  const { width, height, x0, x1, y0, y1, pixels } = v;
  if (v.lift <= 0) return;
  if (xBottom.length < width) {
    xBottom = new Int32Array(width);
    xBase = new Float32Array(width);

  }
  const bottom = xBottom;
  const from = xBase;
  bottom.fill(Math.min(height, y1 + 1));
  from.fill(0);
  if (cWall.length < width * height) cWall = new Int32Array(width * height);
  WALLS = 0;
  const bases = cBase;
  const drops = cDrop;
  const edges = cEdge;
  const { GW, GH, SN } = v;
  // (Down from the first row of blocks with ground in it, and one row of the sky over that: over it nothing is set down.)
  let first = 0;
  while (first < (GH - 1) * GW && cAny[first] === 0 && !(v.sCloud !== null && v.sCloud[first] > v.solid)) first += 1;
  const top = Math.max(y0, y0 + ((first / GW) | 0) * SN - 1);
  for (let y = Math.min(height - 1, y1); y >= top; y -= 1) {
    for (let x = x0, i = y * width + x0; x <= x1; x += 1, i += 1) {
      const base = bases[i];
      const end = bottom[x];
      if (base === HIDDEN) {
        // (Ground under whole cloud, which is laid over it later: the nearer ground goes on up to it.)
        if (end > y + 1 && end < height) for (let r = y + 1; r < end; r += 1) pixels[r * width + x] = pixels[end * width + x];
        bottom[x] = y;
        from[x] = 0;
        continue;
      }
      if (base === 0) {
        // The sky, or a cloud: over ground set down lower than this, what is above it goes on down (four rows at a time, so its dots stay in their places).
        if (end > y + 1) for (let r = y + 1; r < end; r += 1) {
          const back = r - 4 * Math.ceil((r - y) / 4);
          pixels[r * width + x] = pixels[(back < 0 ? y : back) * width + x];
        }
        bottom[x] = y;
        from[x] = 0;
        continue;
      }
      const to = y + (drops[i] | 0);
      const was = from[x];
      from[x] = base;
      if (to >= end) continue;
      const c = pixels[i];
      if (to + 1 < end) {
        // (A wall under two rows tall is none.)
        if (was > 0 && base > was + SAME && end - to > 2 && edges[i] !== NEVER) {
          if (WALLS === wCell.length) moreWalls();
          wCell[WALLS] = i;
          wTop[WALLS] = to;
          wEnd[WALLS] = end;
          wallAt(v, WALLS, base, base - was);
          WALLS += 1;
          cWall[i] = WALLS;
        } else for (let r = to + 1, k = r * width + x; r < end; r += 1, k += width) pixels[k] = c;
      }
      pixels[to * width + x] = c;
      bottom[x] = to;
    }
  }
  drawWalls(v);
}
