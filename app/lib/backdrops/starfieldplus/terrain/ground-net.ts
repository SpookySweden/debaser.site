/**
 * THE NEW GROUND, piece A (docs/lanes/new-ground/BRIEF.md and STEADY.md; from PAPER STEADY's bench): THE NET LIES ON THE LAND, NOT ON THE SCREEN.
 *
 * Paper asked the land on a net of samples pinned to the picture, and drew curves through them: when the view moved, the net met other places and every edge moved with it. Here the land's own
 * tiles (tiles.ts) are cut in sixteen patches a side. A patch with nothing in it is one flat piece of paper; one with a border in it is snipped straight through where the border crosses its sides
 * (`cutPatch`). The snips are kept with the tile (`Net`); a picture only sets them down (`piece`), the nearest first, each column of the picture filled upward once: what is nearer hides what is
 * behind it, and the gap a step leaves is a wall.
 *
 * - AN EDGE IS A PLACE. Height, shore, shadow and each kind's share are numbers that lie smoothly over the land, each with the value it is cut at. Nothing here asks how the picture's cells fall.
 * - NOTHING WALKS. Where the step between sheets halves, the new sheet rises where it belongs, out of the one under it (`rise`).
 * - ONE MAP GLIDES INTO THE NEXT, by how far off the land is and nothing else (`glide`): a tile keeps its parent's numbers at its own places, and goes evenly from those to its own.
 * - WHAT CAN'T BE DRAWN STEADILY TAKES THE INK ROUND IT, by degrees: a wall of a row is its sheet's ink, one of two rows half its own.
 *
 * Two traps, an hour each (STEADY.md): the patches go in order from the place the picture's COLUMNS run from (`standAll`), not from the place under us; and which side of a snip is the nearer is asked
 * of its line, carried on to that same place (`EF`), not of the slope.
 */
import { BIOMES, BIOME } from './biome';
import { FA, MOST_LEVEL, TILE, bakeHand, faceOf, facePoint, finest, letGo, makeTile, type Casts, type NetHand, type Tile, type WorldTiles } from './tiles';
import { BEDS_FROM, FAMILY, HUE, INK, LAKE, LIFT, LIKE, PARTS, STRATA, TINTS, cool, familiesOf, hueFor, inkOf, poolsOnly, reliefOf, risesOf, type PaperView } from './paper';
import { END, FAMILIES, FINE, PLACES, STAMP, WATER, roundIn, sheetOf, type Sheet } from './paper-sheet';
import { CAST_MS, castSome, shadeBy } from './paper-shadow';
import { DUNE_STOSS, RIDGE, ridgeAt } from './dunes';
import { hueOf, shareAt } from './hue';
import { FRESH_AT, inksOf } from './ground-inks';
import { DENSE, LISTED, SETTLE, kindsOf, listSome, type List } from './ground-kinds';
import { TONES } from './palette';
import type { World } from './planet';
import { BED, blockAt, GREAT, GREAT_LEVEL, ROCK, SAYS, WATERY, WIDE, bedsOf, cutOver, greatOf, pieceAt, standsOver, upWall, type Great } from './ground-great';
import { GROUND } from './ground-on';
import { D3, HOURS, MOON_ON, NOON, byDay, highOf, hourFrame, hourInk, mirrored, moonSides, stepOf, type HourFrame } from './ground-hour';

/** Patches along a tile's side, and the places its numbers are kept at: two steps to a patch. */
const S = 16;
const N = S * 2 + 1;
const NN = N * N;
const N2 = S * S;
/** Every how many of the smooth ground's places (paper-sheet.ts) one of ours lies. */
const EVERY = (PLACES - 1) / (N - 1);
/** The shadows' places a side (paper-shadow.ts): the same as ours. */
const CASTS = (TILE - 1) * 2 + 1;

/** `rows`: how tall a sheet's step is on the screen, about. `floor`: the least step (heights). `flat`, `cap`: how much coarser the land is read where it is seen flat, in levels. `fine`: how fine the patches are, in levels; `finer`: by how much finer far off, where few are cut and an edge that moves is seen at once. */
export const SET = { rows: 8, floor: 0.04, flat: 0.25, cap: 1.6, straight: 0.25, fine: -0.5, near: 0.2, finer: 0.45 };
/** The most of a picture spent on cutting new tiles' nets (milliseconds): what is late is drawn from its parent, whose land it lies on. */
const NET_MS = 1.5;
/** So many tiles keep their nets; past it those longest unseen let theirs go. */
const MOST_NETS = 400;
/** The tallest any ground stands (heights). */
const TALLEST = 1.35;
/** A shadow has to stand so far over a place to shade it (heights), or a sheet's own slope crumbles into it. */
const OVER = 0.03;
/** The sun's heights between which the light goes: from here up it is day (shadows are whole too), down there it is night; and in how many steps, none of them to be seen. */
const DAY = 0.07;
const NIGHT = -0.07;
const SUNS = 120;
/** The sun this low, a wall begins to lose what is lit and what is dark of it, and here it has (paper.ts `lowWall`). */
const SUN_GOES = 0.02;
const SUN_GONE = 0.06;
/** A wall's bed shows from this steep a land, and is whole at the second (heights a radian). */
const BARE_FROM = 7;
const BARE_FULL = 13;
const BEDS = 7;
/**
 * THE THREE LIGHTS (BRIEF.md, 2; FITS.md, 1): how much more light a place has than level ground there, by how the land lies BROADLY: at or over SUNNY it is sunlit, under SHADY it is in the shade, between them plain. Two
 * clean borders, cut from the land like every other. The relief is counted steeper for this alone, NEAR times near the ground and FAR times from orbit; the sun is never taken higher than 40 degrees, nor lower than 20.
 */
const SUNNY = 1.17;
const SHADY = 0.72;
/** NEAR THE GROUND TWO MORE (piece E), one to either side of plain: what leans a little to the sun, and what leans a little from it. Off the same number, cut at two more places; none on maps broader than BANDS_FROM. */
const HALF_LIT = 1.07;
const HALF_DARK = 0.93;
const BANDS_FROM = 7;
/** ...so much of the full sun's step up, and of the shade's down. */
const HALF_UP = 0.55;
const HALF_DOWN = 0.46;
const STEEP_NEAR = 2.5;
const STEEP_FAR = 6;
const SUN_MOST = 0.64;
const SUN_LEAST = 0.34;
/** Near the ground read off ONE map, its samples 0.002 radii apart (no finer than 0.0014: the coordinator's ruling, the one the great steps will use, so that a wall and its slope agree); higher up off a map broader than the tile's own. */
const LIGHT_FINEST = 6;
const LIGHT_UP = 1;
/** Maps this broad (from orbit) read half of it a map broader still. */
const LIGHT_BROAD = 4;
/** How much ground a cell covers (radians) where a map of this level is drawn, about; and the brief's bands by it. */
const cellOf = (level: number): number => 0.125 / 2 ** level / 4.5;
const COUNTRY = 0.0004;
const PLACE = 0.0001;
const steepOf = (level: number): number => STEEP_NEAR + (STEEP_FAR - STEEP_NEAR) * smooth(Math.log2(cellOf(level) / COUNTRY) / 3);
/** Thrown shadows are for the valley and nearer: on the way up each draws back to what throws it (heights a shadow has to stand higher over the land to be seen). */
const shadowGone = (level: number): number => 0.3 * smooth(Math.log2(cellOf(level) / PLACE) / 2);
/** A sheet's own tone, whatever its height: no tone changes because a height was passed. */
const PLAIN = 2;
/** A great step begins to stand from so many cells tall, and stands whole from the second. */
const GREAT_NONE = 8;
const GREAT_WHOLE = 12;
/** The sheets begin to stand where a cell covers less ground than this (radians), and stand whole from here: over it the land's shape is said by its light alone. */
const STANDS_NONE = 0.00008;
const STANDS_WHOLE = 0.000025;
const SEA_AT = [-0.62, -0.36, -0.18, -0.07];
const LAKE_AT = [0.66 * 255, 0.88 * 255];
const LAKE_TINT = 5;

/** What the engine's picture hands over beside `PaperView`: its camera (in the facing frame, and how that lies on the world), its night and its haze. */
export type NetView = {
  CE: Float64Array;
  M: Float64Array;
  /** Cells to a radian at the middle, and the middle. */
  focal: number;
  cx: number;
  cy: number;
  D: number;
  /** Heights to radii: as tall from everywhere. */
  lift: number;
  starIn: number;
  nightPal: Uint32Array;
  starPal: Uint32Array;
  stars: number;
  light: Float32Array | readonly number[];
  airLow: number;
  hazeK: number;
  hazeFrom: number;
  farHaze: number;
  skyline: number;
  thick: number;
  duskK: number;
  dusk: number;
  duskHalf: number;
  nightTo: number;
  nightSpan: number;
  blend: (from: number, to: number, t: number) => number;
  /** How many cells apart a tile's samples would stand for the readable ground. */
  apart: number;
  now: () => number;
  /** The most this picture may spend on nets (milliseconds; Infinity: all that is asked for). */
  ms: number;
  /** Piece E: the mean heat of this world's suns (null: the hour isn't asked for); and THE HOUR itself, inside the air: how much of it there is (0 from far above to 1 low down), what it is made of, and the sky a level water mirrors toward a way of the world's frame. */
  heat: number | null;
  hour: { in: number; of: HourFrame; mirror: (x: number, y: number, z: number) => number } | null;
};

/** What a tile keeps to be drawn from. */
export type Net = {
  t: Tile;
  sheet: Sheet;
  /** What it is on its way to (`Glide`); and when it was first cut (-1: long ago, or where all has to be there at once): from its parent's land to its own it goes no faster than COMES_IN. */
  born: number;
  to?: Glide | null;
  /** Per place: where it lies (the unit ball), its height and its parent's there, how wet it is round it (0 to 255) and its parent's, how far the shadow stands over it. */
  at: Float32Array;
  h: Float32Array;
  up: Float32Array;
  wet: Float32Array;
  upWet: Float32Array;
  over: Float32Array;
  upOver: Float32Array;
  /** ...how the land climbs there, broadly (x, y, z; heights a radian), how far into the shade it lies by that and how far into full sun; and its parent's. */
  lie: Float32Array;
  /** THE GREAT STEPS there (null: none stands on it): per place what the one map says (`SAYS` numbers), and the same as its parent's places have it; per patch 0 no step, 1 a step's ledge alone, 2 a wall in it; how its wall stands to the sun; and which map that was. */
  says: Float32Array | null;
  upSays: Float32Array | null;
  great: Uint8Array;
  lean: Float32Array;
  /** ...and the shore's own wall, which faces the water. */
  shoreLean: Float32Array;
  greatBy: (Great | null)[];
  /** THE FOLDS of a dune field on it (null: none): over nought on the steep side of a ridge, and on the upper half of its long one. */
  slip: Float32Array | null;
  rise: Float32Array | null;
  /** ...and how many waves of them there are from one place to the next: where too many, this map has none. */
  waves: Float32Array | null;
  dark: Float32Array;
  lit: Float32Array;
  /** ...and how steep it is by that same broad reading, and its parent's (heights a radian): by it shade is three. */
  steep: Float32Array;
  upSteep: Float32Array;
  /** ...and the shadow thrown on it alone, by which its water goes. */
  thrown: Float32Array;
  upThrown: Float32Array;
  upLit: Float32Array;
  /** ...how far out in a lake (0 to 255; null: no lake on it), and its parent's. */
  pond: Float32Array | null;
  /** (Which tiles' smooth ground that was read off: laid again, it is another's.) */
  pondBy: { w: Tile; s: Sheet }[];
  upPond: Float32Array | null;
  /** The kinds there are on it (at most eight), and each one's share of the ground at every place, and its parent's (null: one kind all over). */
  kinds: number[];
  share: Float32Array[] | null;
  upShare: Float32Array[] | null;
  /** Per patch: least and most height of both maps; 1 water, 2 land, 0 both; the kinds in it (a bit each); 1 all in shadow, 2 its edge in it; its lake's height and its parent's; how steep it lies about there, on both; how a wall stands to the sun (-1 dark to 1 lit); how far its land bends off straight. */
  low: Float32Array;
  top: Float32Array;
  /** The highest land of a patch and the eight round it, on its own map and on its parent's. */
  peak: Float32Array;
  upPeak: Float32Array;
  how: Uint8Array;
  mask: Uint8Array;
  edges: Uint8Array;
  lake: Float32Array;
  upLake: Float32Array;
  broad: Float32Array;
  upBroad: Float32Array;
  tone: Float32Array;
  upTone: Float32Array;
  bend: Float32Array;
  /** Four patches together that are one: least, most, whether; and sixteen together: most. */
  gLow: Float32Array;
  gTop: Float32Array;
  gOne: Uint8Array;
  /** ...and how far the land in them bends off one flat piece (heights): laid as one while that can't be seen. */
  gBend: Float32Array;
  bBend: Float32Array;
  bLow: Float32Array;
  bTop: Float32Array;
  bOne: Uint8Array;
  /** The snips: per patch what they were cut for, where they lie in `pool` and how much. */
  key: Int32Array;
  off: Int32Array;
  len: Int32Array;
  pool: Float32Array<ArrayBufferLike>;
  fill: number;
  /** From which side it is looked at, where that is one for all of it (-1: not one). */
  turn: number;
  /** Where we stand, in its patches, and for which picture that was worked out. */
  cu: number;
  cv: number;
  at0: number;
  /** Its sides and shadows are the night's strongest light's (1), not the sun's. */
  byMoon: number;
  /** The same net by the light of its world's other sun (its sides, its shadows, its walls' light; the rest is this one's own), where that stands over it. */
  two?: Net | null;
  /** Which shadows and which sun its own are of; the picture it was last drawn in. */
  cast: number;
  used: number;
};

/** What the last picture did (`missed`: columns whose open gap nothing came to fill; for the checks, and to be watched: about 12,000 pieces is where the time is gone). */
export const COUNT = { pieces: 0, behind: 0, flat: 0, snipped: 0, cut: 0, missed: 0, tiles: 0, baked: 0, bakeMs: 0, late: 0, ms: 0, /** Nets on their way from one cut to another. */ gliding: 0, /** How many pieces the list in hand has (0: laid here), and how many pictures old it is. */ laid: 0, old: 0 };
/** For the checks and for what is laid over the ground: what lies in each cell (a kind; 100 water, 200 a wall, 255 no ground) and how high (heights). Filled only where asked for. */
export const LAID: { on: boolean; what: Uint8Array; high: Float32Array } = { on: false, what: new Uint8Array(0), high: new Float32Array(0) };

const FACES = [
  [1, 0, 0, 0, 0, -1, 0, 1, 0],
  [-1, 0, 0, 0, 0, 1, 0, 1, 0],
  [0, 1, 0, 1, 0, 0, 0, 0, -1],
  [0, -1, 0, 1, 0, 0, 0, 0, 1],
  [0, 0, 1, 1, 0, 0, 0, 1, 0],
  [0, 0, -1, -1, 0, 0, 0, 1, 0],
] as const;
const smooth = (x: number): number => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
/** The order of n parts of a stretch for one who stands at `c` parts from its start: the nearest first, along every way of looking. */
const nth = (k: number, n: number, c: number): number => {
  const at = c < 0 ? 0 : c >= n ? n - 1 : c | 0;
  return k <= at ? at - k : k;
};

let V: PaperView;
let C: NetView;
/** The counts while they are taken, and whether what lies in each cell is wanted (`COUNT`, `LAID`: plain numbers here, for these are asked thousands of times a picture). */
let cPieces = 0;
let cBehind = 0;
let cFlat = 0;
let cSnipped = 0;
let cCut = 0;
let cMissed = 0;
let laid = false;
let laidWhat: Uint8Array = new Uint8Array(0);
let laidHigh: Float32Array = new Float32Array(0);

/* ------------------------------------------------------------------ a tile's net */

const along = new Float32Array(N * DENSE);
/** One kind's share of the ground (0 to 1) at each of our places, by the smooth ground's own weights: our first lies `i0`, `j0` of its places in, each `step` on. */
function shareOf(s: Sheet, kind: number, i0: number, j0: number, step: number): Float32Array {
  const out = new Float32Array(NN), { about, aboutFine: fine, aboutWide: wide } = s, most = wide - 3, on = (FINE / fine) * 4;
  const from = Math.min(most - 1, (j0 / fine) | 0), to = Math.min(wide, Math.min(most - 1, ((j0 + (N - 1) * step) / fine) | 0) + 4);
  for (let j = from; j < to; j += 1) for (let x = 0; x < N; x += 1) {
    const at = i0 + x * step, i = Math.min(most - 1, (at / fine) | 0), f = (at - i * fine) * on, k = j * wide + i;
    // (The last place of a tile lies on its last sample: the weights there are the next stretch's first.)
    along[j * N + x] = (about[k] === kind ? END[f] : 0) + (about[k + 1] === kind ? END[f + 1] : 0) + (about[k + 2] === kind ? END[f + 2] : 0) + (about[k + 3] === kind ? END[f + 3] : 0);
  }
  for (let y = 0; y < N; y += 1) {
    const at = j0 + y * step, j = Math.min(most - 1, (at / fine) | 0), f = (at - j * fine) * on, k = j * N;
    for (let x = 0; x < N; x += 1) out[y * N + x] = along[k + x] * END[f] + along[k + N + x] * END[f + 1] + along[k + 2 * N + x] * END[f + 2] + along[k + 3 * N + x] * END[f + 3];
  }
  return out;
}

const LIVE: Net[] = [];
const has = (t: Tile): boolean => t.sheet !== null && t.sheet.net !== undefined;
/** A tile's net: kept with its smooth ground, laid again when that is. */
function netOf(t: Tile): Net {
  // (Cut already, but the ground round it has changed since, and this picture has no time left: as it is, one picture more.)
  if (t.sheet !== null && t.sheet.net !== undefined && t.sheet.seen !== STAMP.is && !timeLeft()) return shown(t.sheet.net);
  // (Its smooth ground has been laid again already, and there is no time left for its net: as it was, one picture more.)
  if (t.before !== undefined && !has(t) && !timeLeft()) return shown(t.before);
  const old = t.sheet?.net ?? t.before;
  const s = sheetOf(V.wt, t, FAMILY, V.frame, V.clock);
  let b = s.net;
  if (b !== undefined) {
    const o = t.parent;
    if (sameMaps(t, b.greatBy) && b.pondBy.every(({ w, s: ws }) => sheetOf(V.wt, w, FAMILY, V.frame, V.clock) === ws)) {
      if (b.cast !== castOf(t, o)) shadeNet(b);
      t.before = undefined;
      return shown(b);
    }
    // (The one map of the great steps was laid again, with ground that wasn't there before: this net was cut by the old one.)
    s.net = undefined;
  }
  const from = C.now();
  if (cutting === cutting) cutting = Math.min(cutting, from);
  else cutting = from;
  const o = t.parent;
  const os = o === null ? s : sheetOf(V.wt, o, FAMILY, V.frame, V.clock);
  const H = s.height;
  const F = s.pool;
  const P = os.height;
  const G = os.pool;
  // (Where ours lie among the parent's own places: exactly on them.)
  const oi = o === null ? 0 : (t.i & 1) * (N - 1);
  const oj = o === null ? 0 : (t.j & 1) * (N - 1);
  const on = o === null ? EVERY : 1;
  b = {
    t, sheet: s, at: new Float32Array(NN * 3), h: new Float32Array(NN), up: new Float32Array(NN), wet: new Float32Array(NN), upWet: new Float32Array(NN), over: new Float32Array(NN), upOver: new Float32Array(NN), lie: NONE, steep: new Float32Array(NN), upSteep: new Float32Array(NN), says: null, upSays: null, great: new Uint8Array(N2), lean: NONE, shoreLean: NONE, greatBy: [], slip: null, rise: null, waves: null, dark: new Float32Array(NN), lit: new Float32Array(NN), upLit: new Float32Array(NN), thrown: new Float32Array(NN), upThrown: new Float32Array(NN),
    pond: null, pondBy: [], upPond: null, kinds: [], share: null, upShare: null, low: new Float32Array(N2), top: new Float32Array(N2), peak: new Float32Array(N2), upPeak: new Float32Array(N2), how: new Uint8Array(N2), mask: new Uint8Array(N2), edges: new Uint8Array(N2), lake: new Float32Array(N2), upLake: new Float32Array(N2),
    broad: new Float32Array(N2), upBroad: new Float32Array(N2), tone: new Float32Array(N2), upTone: new Float32Array(N2), bend: new Float32Array(N2), gLow: new Float32Array(N2 / 4), gTop: new Float32Array(N2 / 4), gOne: new Uint8Array(N2 / 4), gBend: new Float32Array(N2 / 4), bBend: new Float32Array(16), bLow: new Float32Array(16), bTop: new Float32Array(16), bOne: new Uint8Array(16),
    key: new Int32Array(N2).fill(-1), off: new Int32Array(N2), len: new Int32Array(N2), pool: NONE, fill: 0, turn: -1, cu: 0, cv: 0, at0: -1, byMoon: 0, cast: NaN, used: V.frame, born: C.ms < 1e5 && o !== null ? V.clock : -1,
  };
  const { at, h, up, wet, upWet, kinds } = b;
  const f = FACES[t.face];
  for (let j = 0, k = 0; j < N; j += 1) {
    const c = t.b0 + (j / (N - 1)) * t.side;
    for (let i = 0; i < N; i += 1, k += 1) {
      const a = t.a0 + (i / (N - 1)) * t.side;
      const l = 1 / Math.sqrt(1 + a * a + c * c);
      at[k * 3] = (f[0] + a * f[3] + c * f[6]) * l;
      at[k * 3 + 1] = (f[1] + a * f[4] + c * f[7]) * l;
      at[k * 3 + 2] = (f[2] + a * f[5] + c * f[8]) * l;
      const m = j * EVERY * PLACES + i * EVERY;
      const q = (oj + j * on) * PLACES + oi + i * on;
      h[k] = H[m];
      wet[k] = F[m];
      up[k] = P[q];
      upWet[k] = G[q];
    }
  }
  if (o !== null) {
    asDrawn(up);
    asDrawn(upWet);
  }
  // THE KINDS: which there are, on this map and on its parent's where it lies; and each one's share, where there is more than one.
  const K = s.kind;
  const Q = os.kind;
  const bits = BITS;
  bits.fill(0);
  if (s.single >= 0 && os.single === s.single) kinds.push(s.single);
  else {
    for (let j = 0; j < PLACES; j += 1) for (let k = j * PLACES, e = k + PLACES; k < e; k += 1) bits[K[k]] = 1;
    for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) bits[Q[(oj + j * on) * PLACES + oi + i * on]] = 1;
    let many = 0;
    for (let k = 0; k < 256; k += 1) many += bits[k];
    // (Eight at the most. From orbit a tile has more: the commonest stay, and each other goes with one of its own family, else with any land, or water, as it is. Left out, a ninth was taken for the first of them all: the sea, on a mountain.)
    if (many > 8) {
      KINDS_THERE.fill(0);
      for (const k of K) KINDS_THERE[k] += 1;
      const by = Array.from({ length: 256 }, (_, k) => k).filter((k) => bits[k] === 1).sort((p, c) => KINDS_THERE[c] - KINDS_THERE[p] || p - c);
      kinds.push(...by.slice(0, 8).sort((p, c) => p - c));
      for (const k of by.slice(8)) {
        const near = kinds.find((c) => familyOfKind(c) === familyOfKind(k)) ?? kinds.find((c) => WATER[c] === WATER[k]) ?? kinds[0];
        bits[k] = 1 << kinds.indexOf(near);
      }
    } else for (let k = 0; k < 256; k += 1) if (bits[k] === 1) kinds.push(k);
    for (let n = 0; n < kinds.length; n += 1) bits[kinds[n]] = 1 << n;
    if (kinds.length > 1) {
      b.share = kinds.map((kind) => shareOf(s, kind, 0, 0, EVERY));
      b.upShare = o === null ? b.share : kinds.map((kind) => asDrawn(shareOf(os, kind, oi, oj, 1)));
    }
  }
  const { low, top, how, mask, lake, upLake, bend, broad, upBroad, gBend, bBend } = b;
  const q = aboutOf(t);
  const R = q.rise ?? risesOf(q);
  // (And its parent's: what the step between sheets goes by glides from map to map as the heights do.)
  const q2 = o === null ? q : aboutOf(o);
  const R2 = q2.rise ?? risesOf(q2);
  let pond = false;
  // THE LAKES first: how high each patch's lies, on both maps; then the land about it comes to it (`toWater`).
  let lakes = false;
  LAKE_IN.fill(NaN);
  for (let j = 0, p = 0; j < S; j += 1) for (let i = 0; i < S; i += 1, p += 1) {
    let wh = -1, wettest = -1, lk = 0;
    const c0 = j * 2 * N + i * 2;
    for (let n = 0; n < 9; n += 1) {
      const k = c0 + ((n / 3) | 0) * N + (n % 3);
      if (wet[k] > wh) wh = wet[k];
      if (upWet[k] > wh) wh = upWet[k];
      if (wet[k] > wettest) { wettest = wet[k]; lk = h[k]; }
    }
    if (wh < WET) continue;
    // (One answer for the four patches together.)
    const g = (j >> 1) * 8 + (i >> 1);
    if (LAKE_IN[g] === LAKE_IN[g]) { lake[p] = LAKE_IN[g]; upLake[p] = LAKE_UP[g]; lakes ||= lake[p] > 0; continue; }
    const a = t.a0 + ((i | 1) / S) * t.side, c = t.b0 + ((j | 1) / S) * t.side;
    lk = levelAt(t, a, c, lk);
    LAKE_IN[g] = LAKE_UP[g] = 0;
    // (Water so little over the sea is the sea's: an inlet was half a lake and half not, in squares of two inks.)
    if (lk <= (inks !== null && !pools ? 0.03 : 0.005)) continue;
    // (Which of its two a patch of water is, a lake or the sea, is one answer for both maps.)
    lake[p] = lk;
    upLake[p] = o === null ? lk : Math.max(0.005, levelAt(o, a, c, lk));
    LAKE_IN[g] = lake[p];
    LAKE_UP[g] = upLake[p];
    lakes = true;
  }
  if (lakes) {
    toWater(h, wet, lake);
    toWater(up, upWet, upLake);
  }
  for (let j = 0, p = 0; j < S; j += 1) for (let i = 0; i < S; i += 1, p += 1) {
    let lo = 99, hi = -99, wl = 999, wh = -1, off = 0;
    const c0 = j * 2 * N + i * 2;
    for (let n = 0; n < 9; n += 1) {
      const k = c0 + ((n / 3) | 0) * N + (n % 3);
      const a = h[k], u = up[k];
      if (a < lo) lo = a;
      if (u < lo) lo = u;
      if (a > hi) hi = a;
      if (u > hi) hi = u;
      if (wet[k] < wl) wl = wet[k];
      if (upWet[k] < wl) wl = upWet[k];
      if (wet[k] > wh) wh = wet[k];
      if (upWet[k] > wh) wh = upWet[k];
    }
    for (const A of [h, up]) {
      const a = A[c0], c = A[c0 + 2], d = A[c0 + 2 * N], e = A[c0 + 2 * N + 2];
      off = Math.max(off, Math.abs(A[c0 + 1] - (a + c) / 2), Math.abs(A[c0 + N] - (a + d) / 2), Math.abs(A[c0 + N + 2] - (c + e) / 2), Math.abs(A[c0 + 2 * N + 1] - (d + e) / 2), Math.abs(A[c0 + N + 1] - (a + c + d + e) / 4));
    }
    low[p] = lo;
    top[p] = hi;
    how[p] = wl >= WET ? 1 : wh < WET ? 2 : 0;
    if (lake[p] > 0 && how[p] !== 2) pond = true;
    bend[p] = off;
    if (kinds.length === 1) mask[p] = 1;
    else {
      let m = 0;
      const e = 2 * EVERY;
      for (let y = 0; y <= e; y += 1) for (let x = 0, k = (j * e + y) * PLACES + i * e; x <= e; x += 1, k += 1) m |= bits[K[k]];
      const pu = 2 * on;
      for (let y = 0; y <= pu; y += 1) for (let x = 0, k = (oj + j * pu + y) * PLACES + oi + i * pu; x <= pu; x += 1, k += 1) m |= bits[Q[k]];
      mask[p] = m;
    }
    const am = t.a0 + ((i + 0.5) / S) * t.side, cm = t.b0 + ((j + 0.5) / S) * t.side;
    broad[p] = Math.max(1e-6, inTile(R, 1, 0, q, am, cm));
    upBroad[p] = q2 === q ? broad[p] : Math.max(1e-6, inTile(R2, 1, 0, q2, am, cm));
  }
  if (GROUND.great && GROUND.light && t.level >= GREAT_FROM) greatNet(b);
  if (GROUND.folds && GROUND.light && t.level >= FOLDS_FROM && kindsOf(V.wt, t, V.frame, V.clock).includes(BIOME.DUNES)) foldNet(b);
  for (let g = 0; g < N2 / 4; g += 1) gBend[g] = Math.max(bendOver(h, ((g / 8) | 0) * 4 * N + (g & 7) * 4, 1), bendOver(up, ((g / 8) | 0) * 4 * N + (g & 7) * 4, 1));
  for (let g = 0; g < 16; g += 1) bBend[g] = Math.max(bendOver(h, (g >> 2) * 8 * N + (g & 3) * 8, 2), bendOver(up, (g >> 2) * 8 * N + (g & 3) * 8, 2));
  // (Only sheets that stand ask how far the land comes over their cut.)
  if (stepped()) for (const [A, out] of [[h, b.peak], [up, b.upPeak]] as const) for (let j = 0, p = 0; j < S; j += 1) for (let i = 0; i < S; i += 1, p += 1) {
    let most = -9;
    for (let y = j > 0 ? j * 2 - 2 : 0, e = Math.min(N - 1, j * 2 + 4); y <= e; y += 1) for (let x = i > 0 ? i * 2 - 2 : 0, k = y * N + x, g = Math.min(N - 1, i * 2 + 4); x <= g; x += 1, k += 1) if (A[k] > most) most = A[k];
    out[p] = most;
  }
  if (pond) {
    // (How far out from its shore a lake's place lies: how much of the ground is water round it, read off a tile two up; near the ground off one map, or its tones came in dashes while one map glided into the next.)
    b.pond = new Float32Array(NN);
    b.upPond = new Float32Array(NN);
    for (const [A, own] of [[b.pond, t], [b.upPond, o ?? t]] as const) {
      let w = own;
      for (let n = 0; (n < 2 || w.level > POND_LEVEL) && w.parent !== null; n += 1) w = w.parent;
      const ws = sheetOf(V.wt, w, FAMILY, V.frame, V.clock), W1 = ws.pool;
      b.pondBy.push({ w, s: ws });
      for (let j = 0, k = 0; j < N; j += 1) for (let i = 0; i < N; i += 1, k += 1) {
        const x = Math.min(PLACES - 1.001, ((t.a0 + (i / (N - 1)) * t.side - w.a0) / w.side) * (PLACES - 1));
        const y = Math.min(PLACES - 1.001, ((t.b0 + (j / (N - 1)) * t.side - w.b0) / w.side) * (PLACES - 1));
        const z = (y | 0) * PLACES + (x | 0), fx = x - (x | 0), fy = y - (y | 0);
        A[k] = (W1[z] * (1 - fx) + W1[z + 1] * fx) * (1 - fy) + (W1[z + PLACES] * (1 - fx) + W1[z + PLACES + 1] * fx) * fy;
      }
    }
  }
  if (b.upPond !== null && o !== null) asDrawn(b.upPond);
  if (GROUND.light) {
    b.lie = lieOf(t, t.level);
    if (GROUND.great) {
      steepOn(b.lie, b.steep, 1);
      if (o === null) b.upSteep.set(b.steep);
      else if (has(o)) {
        const p = (o.sheet as Sheet).net as Net, x = (t.i & 1) * (N >> 1), y = (t.j & 1) * (N >> 1);
        for (let j = 0; j < N; j += 2) for (let i = 0, q = ((j >> 1) + y) * N + x; i < N; i += 2, q += 1) b.upSteep[j * N + i] = p.steep[q];
        asDrawn(b.upSteep);
      } else steepOn(lieOf(t, o.level), b.upSteep, 2);
    }
  }
  shadeNet(b);
  s.net = b;
  t.before = undefined;
  if (old !== undefined) { b.born = old.born; const at0 = LIVE.indexOf(old); if (at0 >= 0) LIVE.splice(at0, 1); }
  // (Cut anew while it is looked at: the picture goes over to it. Where all has to be there at once, it is.)
  if (old !== undefined && C.ms < 1e5 && old.used > V.frame - 15) goOver(b, old);
  LIVE.push(b);
  if (LIVE.length > MOST_NETS) letNetsGo();
  COUNT.baked += 1;
  COUNT.bakeMs += C.now() - from;
  cutting = NaN;
  return shown(b);
}
const NONE = new Float32Array(0);
/** How steep the land lies at a net's places by a broad reading of its climbs (`every` 2: its parent's, at every second one). */
function steepOn(lie: Float32Array, out: Float32Array, every: number): void {
  const many = (N - 1) / every + 1 + 2 * PAST;
  for (let j = 0; j < N; j += every) for (let i = 0, o = ((j / every + PAST) * many + PAST) * 3; i < N; i += every, o += 3) out[j * N + i] = Math.sqrt(lie[o] * lie[o] + lie[o + 1] * lie[o + 1] + lie[o + 2] * lie[o + 2]);
  if (every === 2) asDrawn(out);
}
/** SHADE HAS THREE STEPS near the ground (NEAR.md, 5): lit by the whole sky, level ground sees all of it, a slope less, a steep one least. From so steep a land on (heights a radian) it is a slope's, and a steep one's. */
const SHADE_SLOPE = 4.5;
const SHADE_STEEP = 9;
/** Steps are carried by tiles one level broader than the map that says where they stand, and by all finer ones: a cliff is long and few cells tall from so far, and a fourth of the pieces draws it. */
const GREAT_FROM = GREAT_LEVEL - 1;
/** The one map that says where great steps stand, for quarter `n` of a tile (all of it, where the tile is as fine as that map or finer); null: not baked yet (it is asked for). */
function mapOf(t: Tile, n: number): Great | null {
  let q: Tile | null = t;
  if (t.level < GREAT_LEVEL) {
    q = t.children[n];
    if (q === null) { finest(V.wt, t.face, t.a0 + ((n & 1) + 0.5) * t.side * 0.5, t.b0 + ((n >> 1) + 0.5) * t.side * 0.5, GREAT_LEVEL, V.frame); return null; }
    if (q.asked) return null;
    q.used = V.frame;
  } else while (q.parent !== null && q.level > GREAT_LEVEL) q = q.parent;
  // (No time to work it out: as it was, or not yet, one picture more. A broad tile's four at once cost 10 to 28 ms: the slowest pictures there were.)
  if (!timeLeft() && (q.great !== undefined || t.level < GREAT_LEVEL)) return q.great ?? null;
  const from = C.now(), g = greatOf(V.wt, q, FAMILY, V.frame, V.clock);
  // (Part of the net in hand; where none is, counted by itself.)
  if (cutting !== cutting) COUNT.bakeMs += C.now() - from;
  return g;
}
/** Whether a tile's net can be cut now: what the great steps ask of the one map is worked out first, a map at a time and within the picture's time for cutting, for it takes about as long as the net itself. */
function mapsReady(t: Tile): boolean {
  if (!GROUND.great || !GROUND.light || t.level < GREAT_FROM) return true;
  for (let n = 0; n < (t.level < GREAT_LEVEL ? 4 : 1); n += 1) {
    let q: Tile | null = t.level < GREAT_LEVEL ? t.children[n] : t;
    while (q !== null && q.parent !== null && q.level > GREAT_LEVEL) q = q.parent;
    if (q === null || q.asked || q.great !== undefined) continue;
    if (!timeLeft()) return false;
    mapOf(t, n);
  }
  return timeLeft();
}
function sameMaps(t: Tile, was: (Great | null)[]): boolean {
  let same = true, all = true;
  for (let n = 0; n < was.length; n += 1) {
    const m = mapOf(t, n);
    if (m !== was[n]) same = false;
    if (m === null) all = false;
  }
  // (Cut again once all four are there, not at each.)
  return same || !all;
}
const SAID = new Float64Array(WIDE * N * SAYS);
/** THE GREAT STEPS of a tile's net: the one map read at its places, by the smooth ground's own weights; and what each patch has of them. */
function greatNet(b: Net): void {
  const { t, wet, upWet, top, how } = b;
  const own = new Float32Array(NN * SAYS), R = N * SAYS, reach = (WIDE - TILE) / 2;
  const parts = t.level < GREAT_LEVEL ? 4 : 1, wide = parts === 4 ? (N - 1) / 2 : N - 1;
  let any = false;
  b.greatBy = [];
  for (let n = 0; n < parts; n += 1) b.greatBy.push(mapOf(t, n));
  for (let n = 0; n < parts; n += 1) {
    const g = b.greatBy[n];
    if (g === null || !g.any) continue;
    any = true;
    let q = t;
    if (parts === 4) q = t.children[n] as Tile;
    else while (q.parent !== null && q.level > GREAT_LEVEL) q = q.parent;
    const L = g.of, step = ((t.side / q.side) * (TILE - 1)) / (N - 1), x0 = parts === 4 ? (n & 1) * wide : 0, y0 = parts === 4 ? (n >> 1) * wide : 0;
    const at = (from: number, k: number): number => { const u = from + k * step + reach - 1, c = Math.floor(u + 1e-9), f = Math.max(0, u - c), e = 1 - f; WGT[0] = (e * e * e) / 6; WGT[1] = (3 * f * f * f - 6 * f * f + 4) / 6; WGT[2] = (3 * e * e * e - 6 * e * e + 4) / 6; WGT[3] = (f * f * f) / 6; return c; };
    const i0 = ((t.a0 - q.a0) / q.side) * (TILE - 1), j0 = ((t.b0 - q.b0) / q.side) * (TILE - 1);
    const from = Math.floor(j0 + y0 * step + reach - 1 + 1e-9), to = Math.min(WIDE - 1, Math.floor(j0 + (y0 + wide) * step + reach - 1 + 1e-9) + 3);
    for (let x = x0; x <= x0 + wide; x += 1) {
      const k = at(i0, x), w0 = WGT[0], w1 = WGT[1], w2 = WGT[2], w3 = WGT[3];
      for (let j = from; j <= to; j += 1) for (let c = 0, m = (j * WIDE + k) * SAYS, o = (j * N + x) * SAYS; c < SAYS; c += 1, m += 1, o += 1) SAID[o] = L[m] * w0 + L[m + SAYS] * w1 + L[m + 2 * SAYS] * w2 + L[m + 3 * SAYS] * w3;
    }
    for (let y = y0; y <= y0 + wide; y += 1) {
      const k = at(j0, y), w0 = WGT[0], w1 = WGT[1], w2 = WGT[2], w3 = WGT[3];
      for (let c = x0 * SAYS, m = k * R + c, o = y * R + c, e = (x0 + wide + 1) * SAYS; c < e; c += 1, m += 1, o += 1) own[o] = SAID[m] * w0 + SAID[m + R] * w1 + SAID[m + 2 * R] * w2 + SAID[m + 3 * R] * w3;
    }
  }
  if (!any) return;
  any = false;
  // (A brook or a pond too small for that map: the land about it lies as it lies. By each map's own water, or two tiles of different maps came apart along the side they share.)
  const up = own.slice();
  for (const [A, W1] of [[own, wet], [up, upWet]] as const) for (let k = 0, o = 0; k < NN; k += 1, o += SAYS) {
    if (W1[k] > 8) { const less = 1 - smooth((W1[k] - 8) / 90); A[o + 2] *= less; A[o + 1] *= less + (1 - less) * smooth(A[o + WATERY] * 4); }
    // (Whole or not at all: a wall that stands a fifth is a row of crumbs. It ends within a short way.)
    A[o + 1] = A[o + 1] < 0 ? 0 : A[o + 1] > 1 ? 1 : A[o + 1];
    A[o + 2] = A[o + 2] < 0 ? 0 : A[o + 2] > 1 ? 1 : A[o + 2];
    if (A[o + 1] > 0 || A[o + 2] > 0) any = true;
  }
  if (!any) return;
  for (let j = 0; j < N; j += 2) for (let i = 1; i < N; i += 2) for (let c = 0, o = (j * N + i) * SAYS; c < SAYS; c += 1, o += 1) up[o] = (up[o - SAYS] + up[o + SAYS]) / 2;
  for (let j = 1; j < N; j += 2) for (let n = 0, o = j * R; n < R; n += 1, o += 1) up[o] = (up[o - R] + up[o + R]) / 2;
  b.says = own;
  b.upSays = up;
  b.lean = new Float32Array(N2);
  b.shoreLean = new Float32Array(N2);
  for (let j = 0, p = 0; j < S; j += 1) for (let i = 0; i < S; i += 1, p += 1) {
    if (how[p] === 1) continue;
    let most = 0, lo = 99, hi = -99, wh = 0;
    const c0 = j * 2 * N + i * 2;
    for (let n = 0; n < 9; n += 1) {
      const k = c0 + ((n / 3) | 0) * N + (n % 3), o = k * SAYS;
      for (const A of [own, up]) {
        if (A[o + 1] > most) most = A[o + 1];
        if (A[o + 2] > most) most = A[o + 2];
        if (A[o] < lo) lo = A[o];
        if (A[o] > hi) hi = A[o];
      }
      if (wet[k] > wh) wh = wet[k];
      if (upWet[k] > wh) wh = upWet[k];
    }
    if (most <= 0) continue;
    b.great[p] = pieceAt(lo) !== pieceAt(hi) || wh >= BANK_WET ? 2 : 1;
    // (It stands so much higher at the most: what may hide it is asked of that.)
    top[p] += 0.5 * GREAT * most;
  }
}
const WGT = new Float64Array(4);
/** The ridges of a dune field are drawn from tiles this fine (their places 0.0005 apart, a ridge 0.005 long): none on the map over it, so they grow in as a line and then a band. */
const FOLDS_FROM = 7;
/** On a world of sand that map is read as soon as a cell covers less ground than this (radians): a ridge is 30 cells long then. (The map over it is too broad to cut a ridge from: they came out as rows of crumbs.) */
const FOLDS_AT = 0.00017;
/**
 * DUNES ARE TOLD BY THEIR LIGHT ALONE (NEAR.md, 9; FITS.md, 3): the land has the ridges already (dunes.ts); the map the light near the ground is read off is too broad for them. So the light of each side is cut along
 * the crest itself. (GROWN.dunes, once it is on, has its own crests: its law goes in here, in the place of `ridgeAt`.)
 */
function foldNet(b: Net): void {
  const { at, t } = b, K = kindsOf(V.wt, t, V.frame, V.clock), on = (N - 1) / (TILE - 1);
  const slip = new Float32Array(NN), rise = new Float32Array(NN), waves = new Float32Array(NN);
  let any = false;
  for (let k = 0; k < NN; k += 1) {
    // (Off the land's own kinds, for on some worlds dunes and gravel are drawn as one.)
    const x = (k % N) / on, y = ((k / N) | 0) / on, i = Math.min(TILE - 2, x | 0), j = Math.min(TILE - 2, y | 0), fx = x - i, fy = y - j, o = j * TILE + i;
    const is = (q: number): number => (K[q] === BIOME.DUNES ? 1 : 0);
    // (Sand lies on the gentle ground: none on a wall, nor close under it.)
    // (By how near in height the wall runs: how far a step stands goes on for 0.05 radii round it, and all the dunes about were gone.)
    let rock = 0;
    if (b.says !== null) {
      const o = k * SAYS, side = b.says[o];
      rock = Math.min(1, 2 * Math.max(b.says[o + 1], b.says[o + 2])) * (1 - smooth((Math.abs(side - (Math.floor(side / GREAT) + 0.5) * GREAT) - 0.03) / 0.05));
    }
    const sand = (1 - rock) * ((is(o) * (1 - fx) + is(o + 1) * fx) * (1 - fy) + (is(o + TILE) * (1 - fx) + is(o + TILE + 1) * fx) * fy);
    if (sand < 0.2) { slip[k] = rise[k] = -0.2; continue; }
    ridgeAt(V.wt.world, at[k * 3], at[k * 3 + 1], at[k * 3 + 2]);
    const s = (waves[k] = RIDGE[0]), half = 0.14;
    // (How far inside its band a place lies, in waves; no more than the field has room for, so a ridge runs out in a point.)
    const field = 0.4 * (Math.min(RIDGE[1], sand) - 0.4);
    const d = Math.abs(s - DUNE_STOSS - half), e = Math.abs(s - 0.56);
    slip[k] = Math.min(field, half - Math.min(d, 1 - d));
    rise[k] = Math.min(field, 0.2 - Math.min(e, 1 - e));
    if (slip[k] > 0) any = true;
  }
  if (!any) return;
  // (By the last places' own differences, a whole wave more or less being none.)
  const apart = (p: number, q: number): number => { const d = Math.abs(waves[p] - waves[q]); return d > 0.5 ? 1 - d : d; };
  for (let j = 0, k = 0; j < N; j += 1) for (let i = 0; i < N; i += 1, k += 1) { const r = k + (i < N - 1 ? 1 : -1), d = k + (j < N - 1 ? N : -N); FOLD[k] = slip[k] <= -0.19 || slip[r] <= -0.19 || slip[d] <= -0.19 ? 0 : Math.hypot(apart(k, r), apart(k, d)); }
  waves.set(FOLD);
  b.slip = slip;
  b.rise = rise;
  b.waves = waves;
}
const FOLD = new Float32Array(NN);
/** Ridges closer than this (waves to a place) begin to go, and so much closer they have: five places to a ridge is the least one can be cut from. */
const WAVES_FROM = 0.195;
const WAVES_GONE = 0.02;
/** The folds' light laid into a net's: `A` how far a place lies in the sun (or in the shade), `F` its band, `thin` how much narrower it is drawn on this map, `every` 2 for its parent's places. */
function foldIn(A: Float32Array, F: Float32Array, waves: Float32Array, thin: number, every: number): void {
  if (every === 1) { for (let k = 0; k < NN; k += 1) { const f = F[k] - thin - 0.4 * smooth((waves[k] - WAVES_FROM) / WAVES_GONE); if (f > A[k]) A[k] = f; } return; }
  for (let j = 0; j < N; j += 2) for (let i = 0, k = j * N; i < N; i += 2, k += 2) { const f = F[k] - thin - 0.4 * smooth((2 * waves[k] - WAVES_FROM) / WAVES_GONE); FOLD[k] = f > A[k] ? f : A[k]; }
  asDrawn(FOLD);
  A.set(FOLD);
}
/** The shore's own bank: from the water's edge to where the ground about is so wet (0 to 255), land that a step lifts stands down to the water as a wall. */
const BANK_WET = 62;
/** Whether sheets stand as steps anywhere (off with the three lights, until the great ones come). */
const stepped = (): boolean => !GROUND.light || GROUND.steps;
/** How much broader (levels). */
const DENSER = 0.15;
/** How far past a tile's edges its light is worked out (places), so that a crumb of it is judged whole on both sides of a joint; and for that, how far its climbs reach (samples). */
const PAST = 7;
const M2 = N + 2 * PAST;
const REACH = 4;
const WIDE2 = TILE + 2 * REACH;
/** How the ground of a tile climbs at its samples and REACH past its edges (x, y, z: heights a radian): there the next tiles', or the coarser one's where they aren't there yet. Kept with its smooth ground. */
function climbsOf(q: Tile): Float32Array {
  const s = sheetOf(V.wt, q, FAMILY, V.frame, V.clock);
  if (s.climbs !== undefined) return s.climbs;
  const out = new Float32Array(WIDE2 * WIDE2 * 3);
  const steps = TILE - 1;
  for (let j = 0, o = 0; j < WIDE2; j += 1) for (let i = 0; i < WIDE2; i += 1, o += 3) {
    const x0 = i - REACH, y0 = j - REACH;
    if (x0 >= 0 && y0 >= 0 && x0 < TILE && y0 < TILE) {
      const k = (y0 * TILE + x0) * 3;
      out[o] = q.slope[k];
      out[o + 1] = q.slope[k + 1];
      out[o + 2] = q.slope[k + 2];
      continue;
    }
    facePoint(q.face, q.a0 + (x0 / steps) * q.side, q.b0 + (y0 / steps) * q.side, SPOT);
    faceOf(SPOT[0], SPOT[1], SPOT[2]);
    const r = finest(V.wt, FA[0], FA[1], FA[2], q.level, V.frame), a = FA[1], c = FA[2];
    for (let n = 0; n < 3; n += 1) out[o + n] = inTile(r.slope, 3, n, r, a, c);
  }
  s.climbs = out;
  return out;
}
const SPOT = new Float64Array(3);
/**
 * How the land climbs, broadly, about tile `t`, as a map of `level` reads it (its own, or its parent's: then at every second of its places): off the climbs of a tile some levels over that, by the smooth ground's own weights. From PAST
 * of that map's places before its first to as many after its last.
 */
const RUN = new Float64Array(WIDE2 * M2 * 3);
const AT_I = new Int32Array(M2);
const AT_W = new Float64Array(M2 * 4);
function weigh(from: number, step: number, many: number): void {
  for (let x = 0; x < many; x += 1) {
    const u = from + (x - PAST) * step + REACH - 1, i = Math.min(WIDE2 - 4, Math.max(0, Math.floor(u))), f = u - i, g = 1 - f;
    AT_I[x] = i;
    AT_W[x * 4] = (g * g * g) / 6;
    AT_W[x * 4 + 1] = (3 * f * f * f - 6 * f * f + 4) / 6;
    AT_W[x * 4 + 2] = (3 * g * g * g - 6 * g * g + 4) / 6;
    AT_W[x * 4 + 3] = (f * f * f) / 6;
  }
}
function lieOf(t: Tile, level: number): Float32Array {
  const fine = lieIn(t, level, Math.min(LIGHT_FINEST, level - LIGHT_UP));
  if (level > LIGHT_BROAD) return fine;
  const broad = lieIn(t, level, level - LIGHT_UP - 1);
  // (Half of it a map broader still: by the one alone a range was full of crumbs, by the other alone it lost its ribs. Nearer than that a single peak is as wide as the broader map's samples stand apart, and lost its sunny side.)
  for (let k = 0; k < fine.length; k += 1) fine[k] = (fine[k] + broad[k]) / 2;
  return fine;
}
function lieIn(t: Tile, level: number, off: number): Float32Array {
  let q = t;
  while (q.parent !== null && q.level > off) q = q.parent;
  const L = climbsOf(q);
  const coarse = level < t.level ? 2 : 1;
  const many = (N - 1) / coarse + 1 + 2 * PAST;
  const out = new Float32Array(many * many * 3);
  const step = (((t.side / q.side) * (TILE - 1)) / (N - 1)) * coarse;
  weigh(((t.a0 - q.a0) / q.side) * (TILE - 1), step, many);
  const from = ((t.b0 - q.b0) / q.side) * (TILE - 1), R = many * 3;
  const j0 = Math.max(0, Math.floor(from - PAST * step + REACH - 1)), j1 = Math.min(WIDE2 - 1, Math.floor(from + (many - PAST) * step + REACH - 1) + 3);
  for (let j = j0; j <= j1; j += 1) for (let x = 0; x < many; x += 1) {
    const k = (j * WIDE2 + AT_I[x]) * 3, w = x * 4, a = AT_W[w], b = AT_W[w + 1], c = AT_W[w + 2], d = AT_W[w + 3], o = j * R + x * 3;
    RUN[o] = L[k] * a + L[k + 3] * b + L[k + 6] * c + L[k + 9] * d;
    RUN[o + 1] = L[k + 1] * a + L[k + 4] * b + L[k + 7] * c + L[k + 10] * d;
    RUN[o + 2] = L[k + 2] * a + L[k + 5] * b + L[k + 8] * c + L[k + 11] * d;
  }
  weigh(from, step, many);
  for (let y = 0; y < many; y += 1) {
    const w = y * 4, a = AT_W[w], b = AT_W[w + 1], c = AT_W[w + 2], d = AT_W[w + 3];
    for (let n = 0, k = AT_I[y] * R, o = y * R; n < R; n += 1, k += 1, o += 1) out[o] = RUN[k] * a + RUN[k + R] * b + RUN[k + 2 * R] * c + RUN[k + 3 * R] * d;
  }
  return out;
}
const GRID = new Float32Array(M2 * M2);
const IN_SUN = new Float32Array(M2 * M2);
const IN_SHADE = new Float32Array(M2 * M2);
const UP_DARK = new Float32Array(NN);
/** The land's light at each place of tile `t` as a map of `level` has it, without crumbs: from nought up it is sunlit (`sun`), or in the shade (`shade`). */
/** The land's light at each place of tile `t` as a map of `level` has it, without crumbs: from nought up it is sunlit (`sun`), or in the shade (`shade`). */
function lightOf(t: Tile, lie: Float32Array, level: number, sun: Float32Array, shade: Float32Array, from: { Px: number; Py: number; Pz: number }): void {
  const steep = lift * steepOf(level), coarse = level < t.level ? 2 : 1, many = (N - 1) / coarse + 1 + 2 * PAST;
  const { Px, Py, Pz } = from;
  const f = FACES[t.face], on = (t.side / (N - 1)) * coarse;
  for (let j = 0, k = 0, o = 0; j < many; j += 1) {
    const c = t.b0 + (j - PAST) * on;
    for (let i = 0; i < many; i += 1, k += 1, o += 3) {
      const a = t.a0 + (i - PAST) * on, l = 1 / Math.sqrt(1 + a * a + c * c);
      const X = (f[0] + a * f[3] + c * f[6]) * l, Y = (f[1] + a * f[4] + c * f[7]) * l, Z = (f[2] + a * f[5] + c * f[8]) * l;
      const mu = X * Px + Y * Py + Z * Pz, down = 1 - mu * mu;
      // (How it climbs away from the sun, along the ground. Under the sun itself there is no such way, and little shape.)
      const to = -(lie[o] * (Px - mu * X) + lie[o + 1] * (Py - mu * Y) + lie[o + 2] * (Pz - mu * Z)) / Math.sqrt(down > 0.01 ? down : 0.01);
      const s = mu > SUN_MOST ? SUN_MOST : mu < SUN_LEAST ? SUN_LEAST : mu;
      let e = to * steep;
      // (Straight light falls off again on a slope steeper than one: held there, or the sunniest wall wavers.)
      if (e > 1) e = 1;
      else if (e < -1) e = -1;
      GRID[k] = (1 + (e * Math.sqrt(1 - s * s)) / s) / Math.sqrt(1 + e * e);
    }
  }
  const most = Math.round(CRUMB_NEAR + (CRUMB_FAR - CRUMB_NEAR) * smooth(1 + Math.log2(cellOf(level) / COUNTRY) / 2));
  for (let k = 0, e = many * many; k < e; k += 1) {
    IN_SUN[k] = GRID[k] - SUNNY;
    IN_SHADE[k] = SHADY - GRID[k];
  }
  sweep(IN_SUN, many, 0, most);
  sweep(IN_SHADE, many, 0, most);
  for (let j = 0; j < N; j += coarse) for (let i = 0, k = (j / coarse + PAST) * many + PAST; i < N; i += coarse, k += 1) {
    sun[j * N + i] = IN_SUN[k];
    shade[j * N + i] = IN_SHADE[k] * 0.4;
  }
  if (coarse === 2) { asDrawn(sun); asDrawn(shade); }
}
/** A patch of light, or a hole in one, of no more places than this and no longer than CRUMB_LONG is none: 40 cells of the picture near the ground, 60 from COUNTRY up, about. */
const CRUMB_NEAR = 12;
const CRUMB_FAR = 26;
const CRUMB_LONG = 6;
const SEEN = new Uint8Array(M2 * M2);
const LIST = new Int32Array(64);
/**
 * THE CRUMBS OUT, on the land and not in the picture: wherever a number stands over `cut` (or under it) for only a few places together, they are taken to the other side. One that reaches the grid's end is larger than may go, or lies
 * outside the tile altogether, so both tiles at a joint say the same of it.
 */
function sweep(A: Float32Array, many: number, cut: number, most: number): void {
  SEEN.fill(0, 0, many * many);
  for (let from = 0, e = many * many; from < e; from += 1) {
    if (SEEN[from] === 1) continue;
    const high = A[from] >= cut;
    // (A crumb's first place, row by row, has the other side to its left and over it.)
    if (from % many === 0 || from < many || A[from - 1] >= cut === high || A[from - many] >= cut === high) continue;
    let n = 1, x0 = 99, x1 = -1, y0 = 99, y1 = -1, whole = true;
    LIST[0] = from;
    SEEN[from] = 1;
    for (let q = 0; q < n && whole; q += 1) {
      const k = LIST[q], x = k % many, y = (k / many) | 0;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
      if (x === 0 || y === 0 || x === many - 1 || y === many - 1 || x1 - x0 > CRUMB_LONG - 1 || y1 - y0 > CRUMB_LONG - 1) { whole = false; break; }
      for (let d = 0; d < 4; d += 1) {
        const r = d === 0 ? k + 1 : d === 1 ? k - 1 : d === 2 ? k + many : k - many;
        if (A[r] >= cut !== high) continue;
        if (SEEN[r] === 1) { let mine = false; for (let z = 0; z < n; z += 1) if (LIST[z] === r) { mine = true; break; } if (!mine) { whole = false; break; } continue; }
        if (n > most) { whole = false; break; }
        LIST[n++] = r;
        SEEN[r] = 1;
      }
    }
    if (whole && n <= most) for (let q = 0; q < n; q += 1) A[LIST[q]] = high ? cut - 0.01 : cut + 0.01;
  }
}
/**
 * A parent's numbers at its child's places, as the parent itself has them: at every second one its own, between those the middle. (Read off its smooth ground at all of them, a sharp summit was there for the
 * child and not for its parent, and where the two met it stood as a post.) (A tile begins at the middle or the side of its parent: its first place is one of the parent's own.)
 */
function asDrawn(A: Float32Array): Float32Array {
  for (let j = 0; j < N; j += 2) for (let i = 1; i < N; i += 2) A[j * N + i] = (A[j * N + i - 1] + A[j * N + i + 1]) / 2;
  for (let j = 1; j < N; j += 2) for (let i = 0; i < N; i += 1) A[j * N + i] = (A[(j - 1) * N + i] + A[(j + 1) * N + i]) / 2;
  return A;
}
/** How far the land over a square of 4 x 4 places (each `on` apart, from place k) lies off the straight piece between its four corners. */
function bendOver(A: Float32Array, k: number, on: number): number {
  const a = A[k], b = A[k + 4 * on], c = A[k + 4 * on * N], d = A[k + 4 * on * (N + 1)];
  let most = 0;
  for (let y = 0; y <= 4; y += 1) for (let x = 0; x <= 4; x += 1) {
    const at = ((a * (4 - x) + b * x) * (4 - y) + (c * (4 - x) + d * x) * y) / 16, off = Math.abs(A[k + (y * N + x) * on] - at);
    if (off > most) most = off;
  }
  return most;
}
/** What the engine leaves where there is ground, before the net is laid over it. */
export const HOLE = 0x00010203;
const BITS = new Uint8Array(256);
const KINDS_THERE = new Uint32Array(256);
/** Kinds that are near relations: woods, open land, bare, cold, water. */
const familyOfKind = (kind: number): number => {
  const b = kind % BIOMES;
  return WATER[b] === 1 && b !== BIOME.SEA_ICE ? 0 : b === BIOME.FOREST || b === BIOME.BOREAL || b === BIOME.JUNGLE ? 1 : b === BIOME.GRASS || b === BIOME.SAVANNA || b === BIOME.WETLAND || b === BIOME.TUNDRA ? 2 : b === BIOME.ICE || b === BIOME.SNOW || b === BIOME.SEA_ICE ? 4 : 3;
};
const POND_LEVEL = 5;
const LAKE_IN = new Float32Array(64);
const LAKE_UP = new Float32Array(64);
/** The share of water round a place from which it is water. */
const WET = 127.5;

function letNetsGo(): void {
  LIVE.sort((p, q) => q.used - p.used);
  while (LIVE.length > MOST_NETS * 0.75 && LIVE[LIVE.length - 1].used < V.frame - 30) {
    const b = LIVE.pop() as Net;
    if (b.sheet.net === b) b.sheet.net = undefined;
  }
}

/**
 * How high the water by a place lies (`or`, where none is found): the height at the lake's middle, for at its shore the smooth ground climbs already, and two patches of one lake lay a wall's height
 * apart. From the place up the way the ground is wetter; where that ends at the tile's side short of the middle, on the tile over it, and the one over that.
 */
function levelAt(t: Tile, a: number, c: number, or: number): number {
  let best = WET + 40, high = or;
  for (let up = 0; up < 3; up += 1) {
    let q = t;
    for (let n = 0; n < up && q.parent !== null; n += 1) q = q.parent;
    const { pool, height } = sheetOf(V.wt, q, FAMILY, V.frame, V.clock);
    let x = Math.min(PLACES - 1, (((a - q.a0) / q.side) * (PLACES - 1) + 0.5) | 0);
    let y = Math.min(PLACES - 1, (((c - q.b0) / q.side) * (PLACES - 1) + 0.5) | 0);
    for (let n = 0; n < 24; n += 1) {
      let bx = x, by = y;
      for (let d = 0; d < 9; d += 1) {
        const nx = x + (d % 3) - 1, ny = y + ((d / 3) | 0) - 1;
        if (nx < 0 || ny < 0 || nx >= PLACES || ny >= PLACES) continue;
        const k = ny * PLACES + nx, b = by * PLACES + bx;
        if (pool[k] > pool[b] || (pool[k] === pool[b] && height[k] < height[b] - 1e-4)) { bx = nx; by = ny; }
      }
      if (bx === x && by === y) break;
      x = bx;
      y = by;
    }
    const k = y * PLACES + x;
    if (pool[k] > best) { best = pool[k]; high = height[k]; }
    if (best >= 250) break;
  }
  return high;
}

/**
 * THE LAND COMES TO ITS LAKE: where the ground about a lake lies lower than its water (finer land does, here and there, that the lake was not made for), it is raised to it, whole at the shore and less and
 * less as far as the water is felt. Else the lake stood over its own bank, and what lay between was a fence of posts.
 */
const LEVEL = new Float32Array(NN);
function toWater(H: Float32Array, wet: Float32Array, lake: Float32Array): void {
  LEVEL.fill(0);
  for (let j = 0, p = 0; j < S; j += 1) for (let i = 0; i < S; i += 1, p += 1) {
    const l = lake[p];
    if (l <= 0) continue;
    for (let y = Math.max(0, j * 2 - 4), e = Math.min(N - 1, j * 2 + 6); y <= e; y += 1) for (let x = Math.max(0, i * 2 - 4), k = y * N + x, g = Math.min(N - 1, i * 2 + 6); x <= g; x += 1, k += 1) if (l > LEVEL[k]) LEVEL[k] = l;
  }
  // (Only where a lake is: else the sea's bed came up to nought in every tile that holds a lake, and the sea lay in lighter squares.)
  for (let k = 0; k < NN; k += 1) if (LEVEL[k] > 0 && LEVEL[k] > H[k] && wet[k] > 0) H[k] += (LEVEL[k] - H[k]) * smooth(wet[k] / 100);
}

/** A number kept at a tile's samples (`many` to each, this the `one`th), read between them. */
function inTile(A: Float32Array, many: number, one: number, q: Tile, a: number, c: number): number {
  const u = Math.min(TILE - 1.001, Math.max(0, ((a - q.a0) / q.side) * (TILE - 1)));
  const w = Math.min(TILE - 1.001, Math.max(0, ((c - q.b0) / q.side) * (TILE - 1)));
  const x = u - (u | 0);
  const y = w - (w | 0);
  const k = (w | 0) * TILE + (u | 0);
  return (A[k * many + one] * (1 - x) + A[(k + 1) * many + one] * x) * (1 - y) + (A[(k + TILE) * many + one] * (1 - x) + A[(k + TILE + 1) * many + one] * x) * y;
}

/**
 * The tile that says how steep the land lies about a place, and how it lies to the sun: never a finer one than ABOUT, whose samples stand 0.008 radii apart. So wherever a wall can be seen ONE map says it, for every height we look from:
 * read off each tile's own, a wall changed its light and its beds as one came nearer.
 */
const ABOUT = 4;
function aboutOf(t: Tile): Tile {
  let q = t;
  while (q.parent !== null && q.level > ABOUT) q = q.parent;
  return q;
}
/** How the land of a tile lies to the sun (along s, the way to it over the ground): 1 turned to it whole, -1 from it. */
function leanOf(q: Tile, a: number, c: number, sx: number, sy: number, sz: number): number {
  const x = inTile(q.slope, 3, 0, q, a, c), y = inTile(q.slope, 3, 1, q, a, c), z = inTile(q.slope, 3, 2, q, a, c);
  const to = (-(x * sx + y * sy + z * sz) / Math.sqrt(x * x + y * y + z * z + 1e-12)) * 1.7;
  return to < -1 ? -1 : to > 1 ? 1 : to;
}
/** A wall's light in five steps, from turned right away (-2) to turned right to the sun (2). */
const leanStep = (to: number): number => (to > 0.6 ? 2 : to > 0.2 ? 1 : to > -0.15 ? 0 : to > -0.5 ? -1 : -2);
/** Which shadows a tile has, and its parent's: one number. */
const castOf = (t: Tile, o: Tile | null): number => (C.hour === null ? 0 : (lampOver(t) === null ? 0 : 0.37) + (otherOver(t) === null ? 0 : 0.53 + (t.other?.castAt ?? 0) * 1.91 + (o?.other?.castAt ?? 0) * 2.23)) + (t.cast === null ? 0 : t.castAt) + (o === null || o.cast === null ? 0 : o.castAt) * 1.37;
/**
 * ONE MAP OF SIDES AND SHADOWS A TILE (piece E): the sun's; and once its sun is down over all of it the night's strongest light's, where there is one. Nobody sees them change places: a sun that low throws nothing any more, and a moon's
 * sides begin to show only a while after (`moonSides`). Asked of the tile's own broader one, so that a tile and its parent say the same.
 */
const LAMP_LEVEL = 5;
function lampOver(t: Tile): { x: number; y: number; z: number } | null {
  const lamp = C.hour?.of.lamp ?? null;
  if (lamp === null) return null;
  let q = t;
  while (q.level > LAMP_LEVEL && q.parent !== null) q = q.parent;
  const f = FACES[q.face], a = q.a0 + q.side / 2, c = q.b0 + q.side / 2, l = 1 / Math.sqrt(1 + a * a + c * c), wide = q.side * 0.75 * l;
  const x = (f[0] + a * f[3] + c * f[6]) * l, y = (f[1] + a * f[4] + c * f[7]) * l, z = (f[2] + a * f[5] + c * f[8]) * l;
  for (const s of (C.hour as NonNullable<NetView['hour']>).of.suns) if (x * s.x + y * s.y + z * s.z > -wide) return null;
  return lamp;
}
/** ...and its world's other sun, where it stands over any of a tile and gives more than a breath of light: the second map, and never a third. */
const OTHER_LEAST = 0.05;
function otherOver(t: Tile): { x: number; y: number; z: number } | null {
  const s = C.hour?.of.suns[1];
  if (s === undefined || s.lit < OTHER_LEAST) return null;
  let q = t;
  while (q.level > LAMP_LEVEL && q.parent !== null) q = q.parent;
  const f = FACES[q.face], a = q.a0 + q.side / 2, c = q.b0 + q.side / 2, l = 1 / Math.sqrt(1 + a * a + c * c);
  return ((f[0] + a * f[3] + c * f[6]) * s.x + (f[1] + a * f[4] + c * f[7]) * s.y + (f[2] + a * f[5] + c * f[8]) * s.z) * l > -q.side * 0.75 * l ? s : null;
}
const otherCasts = (t: Tile): Casts => (t.other ??= { cast: null, castAt: 0, castSun: null, castRough: false, castAny: false, castTries: 0, castBorn: 0 });
/** The shadows of what is in view, a share a picture: the first light's, and where there is one the other sun's. */
function castAll(wt: WorldTiles, seen: Tile[], ms: number, now: () => number): void {
  castSome(wt, seen, V.Px, V.Py, V.Pz, V.clock, ms, now, FAMILY, V.frame, C.hour === null ? null : lampOver);
  const s = C.hour?.of.suns[1];
  if (s !== undefined) castSome(wt, seen.filter((t) => otherOver(t) !== null), s.x, s.y, s.z, V.clock, ms, now, FAMILY, V.frame, null, otherCasts);
}
/** (Not on a sand world: dunes lay their own light into that number, a tile with them and one without, and the bands cut them apart in squares.) */
const banded = (t: Tile): boolean => GROUND.bands && t.level >= BANDS_FROM && V.world.kind !== 'desert';
const LEANS = new Int8Array(N2);
const AMONG = new Int8Array(49);
/** THE SUN'S PART of a net, again when its shadows have been worked out anew: how far the shadow stands over each place, and how a wall stands to the sun. What is cut by it is cut again. */
function shadeNet(b: Net): void {
  const { t } = b, o = t.parent, lamp = lampOver(t), other = otherOver(t);
  b.cast = castOf(t, o);
  b.byMoon = lamp === null ? 0 : 1;
  sidesBy(b, lamp === null ? V : { Px: lamp.x, Py: lamp.y, Pz: lamp.z }, false);
  if (other === null) { if (b.two != null) { b.two = null; b.key.fill(-1); } return; }
  // THE OTHER SUN's sides and shadows: the same, by where it stands; and a piece that is one by both lights is one.
  const f32 = (): Float32Array => new Float32Array(NN);
  if (b.two == null) { b.two = { ...b, two: null, over: f32(), upOver: f32(), lit: f32(), upLit: f32(), thrown: f32(), upThrown: f32(), dark: f32(), edges: new Uint8Array(N2), lean: new Float32Array(b.lean.length), shoreLean: new Float32Array(b.shoreLean.length), gOne: new Uint8Array(N2 / 4), bOne: new Uint8Array(16) }; b.key.fill(-1); }
  sidesBy(b.two, { Px: other.x, Py: other.y, Pz: other.z }, true);
  for (let g = 0; g < N2 / 4; g += 1) b.gOne[g] = Math.min(b.gOne[g], b.two.gOne[g]);
  for (let g = 0; g < 16; g += 1) b.bOne[g] = Math.min(b.bOne[g], b.two.bOne[g]);
}
/** ...by one light: `second`, the other sun's. */
function sidesBy(b: Net, L: { Px: number; Py: number; Pz: number }, second: boolean): void {
  const { t, h, up, over, upOver, lit, upLit, thrown, upThrown, edges, tone, upTone, at, key, how, mask, low, top, broad, upBroad, gLow, gTop, gOne, bLow, bTop, bOne } = b;
  const o = t.parent;
  const T = second ? otherCasts(t) : t, O = o === null ? null : second ? otherCasts(o) : o;
  const mine = T.cast !== null && T.castAny ? T.cast : null;
  const its = O !== null && O.cast !== null && O.castAny ? O.cast : null;
  const ci = o === null ? 0 : (t.i & 1) * (N - 1);
  const cj = o === null ? 0 : (t.j & 1) * (N - 1);
  const light = GROUND.light;
  if (light) {
    lightOf(t, b.lie, t.level, lit, b.dark, L);
    if (o === null) { upLit.set(lit); UP_DARK.set(b.dark); }
    else if (has(o) && (second ? otherOver(o) !== null : (lampOver(o) === null) === (lampOver(t) === null))) {
      // (Its parent's as the parent has it: nothing to work out twice.)
      const whole = (o.sheet as Sheet).net as Net;
      if (whole.cast !== castOf(o, o.parent)) shadeNet(whole);
      const p = second ? whole.two ?? whole : whole;
      const x = (t.i & 1) * (N >> 1), y = (t.j & 1) * (N >> 1);
      for (let j = 0; j < N; j += 2) for (let i = 0, q = ((j >> 1) + y) * N + x; i < N; i += 2, q += 1) { upLit[j * N + i] = p.lit[q]; UP_DARK[j * N + i] = p.dark[q]; }
      asDrawn(upLit);
      asDrawn(UP_DARK);
    } else lightOf(t, lieOf(t, o.level), o.level, upLit, UP_DARK, L);
  }
  if (light && b.slip !== null && b.rise !== null && b.waves !== null) {
    // (Which of its two sides is turned to the sun: the steep one falls to the east.)
    const c = (NN >> 1) * 3, X = at[c], Y = at[c + 1], Z = at[c + 2], mu = X * L.Px + Y * L.Py + Z * L.Pz, r = Math.sqrt(X * X + Z * Z + 1e-9);
    const east = (Z * (L.Px - mu * X) - X * (L.Pz - mu * Z)) / (r * Math.sqrt(Math.max(0.01, 1 - mu * mu)));
    const away = -east, weak = 0.06 * (1 - smooth(Math.abs(away) / 0.35));
    // (Straight over them there is no side to tell.)
    for (const [L1, D1, level, every] of [[lit, b.dark, t.level, 1], [upLit, UP_DARK, t.level - 1, 2]] as const) {
      const thin = weak + (level < FOLDS_FROM ? 0.4 : 0);
      foldIn(away > 0 ? D1 : L1, b.slip, b.waves, thin, every);
      foldIn(away > 0 ? L1 : D1, b.rise, b.waves, thin + 0.05, every);
    }
  }
  const DARK = b.dark;
  const gone = light ? shadowGone(t.level) : 0, upGone = light && o !== null ? shadowGone(o.level) : gone;
  for (let j = 0, k = 0; j < N; j += 1) for (let i = 0; i < N; i += 1, k += 1) {
    let u = -1;
    if (its !== null) {
      const x = (ci + i) >> 1, y = (cj + j) >> 1, q = y * CASTS + x;
      const r = q + ((ci + i) & 1), d = ((cj + j) & 1) * CASTS;
      u = (its[q] + its[r] + its[q + d] + its[r + d]) * 0.25;
    }
    const c = T.cast === null ? u : mine === null ? -1 : mine[k];
    if (o === null) u = c;
    let a = c - (h[k] > 0 ? h[k] : 0) - OVER - gone;
    let e = u - (up[k] > 0 ? up[k] : 0) - OVER - upGone;
    thrown[k] = a < -0.2 ? -0.2 : a > 0.2 ? 0.2 : a;
    upThrown[k] = e < -0.2 ? -0.2 : e > 0.2 ? 0.2 : e;
    if (light) {
      // (A slope turned from the sun and a shadow thrown on it are ONE shade, one shape: whichever is the more.)
      if (DARK[k] > a) a = DARK[k];
      if (UP_DARK[k] > e) e = UP_DARK[k];
    }
    over[k] = a < -0.2 ? -0.2 : a > 0.2 ? 0.2 : a;
    upOver[k] = e < -0.2 ? -0.2 : e > 0.2 ? 0.2 : e;
  }
  // (A thrown shadow is known inside its tile alone: its crumbs are swept where they lie wholly in it.)
  if (light && gone < 0.2) {
    if (mine !== null) { sweep(over, N, 0, CRUMB_FAR); sweep(thrown, N, 0, CRUMB_FAR); }
    if (its !== null) { sweep(upOver, N, 0, CRUMB_FAR); sweep(upThrown, N, 0, CRUMB_FAR); }
  }
  const q = aboutOf(t);
  const q2 = o === null ? q : aboutOf(o);
  for (let j = 0, p = 0; j < S; j += 1) for (let i = 0; i < S; i += 1, p += 1) {
    let ol = 9, oh = -9;
    const c0 = j * 2 * N + i * 2;
    // (Water lies level: only what is thrown on it shades it. Where there is both, by both.)
    for (let part = how[p] === 1 ? 1 : 0; part < (how[p] === 2 ? 1 : 2); part += 1) {
      const F = part === 1 ? thrown : over, G = part === 1 ? upThrown : upOver;
      for (let n = 0; n < 9; n += 1) {
        const k = c0 + ((n / 3) | 0) * N + (n % 3);
        const x = F[k], y = G[k];
        if (x < ol) ol = x;
        if (y < ol) ol = y;
        if (x > oh) oh = x;
        if (y > oh) oh = y;
      }
    }
    let is = ol >= 0 ? 1 : oh >= 0 ? 2 : 0;
    if (light && is === 0 && how[p] !== 1) {
      let ll = 9, lh = -9;
      for (let n = 0; n < 9; n += 1) {
        const k = c0 + ((n / 3) | 0) * N + (n % 3), x = lit[k], y = upLit[k];
        if (x < ll) ll = x;
        if (y < ll) ll = y;
        if (x > lh) lh = x;
        if (y > lh) lh = y;
      }
      is = ll >= 0 && how[p] === 2 ? 3 : lh >= 0 ? 2 : 0;
      if (is === 0 && banded(t)) is = ll >= HALF_LIT - SUNNY ? 6 : lh < HALF_DARK - SUNNY ? 7 : ll >= HALF_DARK - SUNNY && lh < HALF_LIT - SUNNY ? 0 : 2;
      if ((is === 6 || is === 7) && how[p] === 0) is = 2;
    }
    if (is === 1 && how[p] !== 1 && GROUND.great && light) {
      // (All in the shade: which of its three, or the border of two of them.)
      let sl = 999, sh = -1;
      for (let n = 0; n < 9; n += 1) { const k = c0 + ((n / 3) | 0) * N + (n % 3); for (const v of [b.steep[k], b.upSteep[k]]) { if (v < sl) sl = v; if (v > sh) sh = v; } }
      is = sl >= SHADE_STEEP ? 5 : sh < SHADE_SLOPE ? 4 : sl >= SHADE_SLOPE && sh < SHADE_STEEP ? 1 : 2;
    }
    if (is === 2 || edges[p] === 2 || edges[p] !== is) key[p] = -1;
    edges[p] = is;
    if (b.great[p] === 2) {
      // (A GREAT STEP's wall, and its shore's, by which way it faces: down the land, and to the water, both off the one map that says where it stands.)
      const e = (c0 + N + 1) * 3, X = at[e], Y = at[e + 1], Z = at[e + 2], mu = X * L.Px + Y * L.Py + Z * L.Pz, o = (c0 + N + 1) * SAYS;
      // (Over so much ground, whatever map this is: off a fine tile's own next places a wall's light jumped from patch to patch, and stood in it as spikes.)
      const wide1 = Math.min(8, 1 << Math.max(0, t.level - GREAT_LEVEL + 1)), x0 = Math.max(0, i * 2 + 1 - wide1), x1 = Math.min(N - 1, i * 2 + 1 + wide1), y0 = Math.max(0, j * 2 + 1 - wide1), y1 = Math.min(N - 1, j * 2 + 1 + wide1), q0 = (j * 2 + 1) * N + x0, q1 = (j * 2 + 1) * N + x1, r0 = y0 * N + i * 2 + 1, r1 = y1 * N + i * 2 + 1;
      const turned = (c: number, sign: number): number => {
        const A = b.says as Float32Array, wa = (sign * (A[q1 * SAYS + c] - A[q0 * SAYS + c])) / ((x1 - x0) * (x1 - x0)), wc = (sign * (A[r1 * SAYS + c] - A[r0 * SAYS + c])) / ((y1 - y0) * (y1 - y0));
        const dx = wa * (at[q1 * 3] - at[q0 * 3]) + wc * (at[r1 * 3] - at[r0 * 3]), dy = wa * (at[q1 * 3 + 1] - at[q0 * 3 + 1]) + wc * (at[r1 * 3 + 1] - at[r0 * 3 + 1]), dz = wa * (at[q1 * 3 + 2] - at[q0 * 3 + 2]) + wc * (at[r1 * 3 + 2] - at[r0 * 3 + 2]);
        const long = Math.sqrt((dx * dx + dy * dy + dz * dz) * Math.max(0.01, 1 - mu * mu));
        return long > 1e-12 ? (dx * (L.Px - mu * X) + dy * (L.Py - mu * Y) + dz * (L.Pz - mu * Z)) / long : NaN;
      };
      const id = (b.says as Float32Array)[o + 3] > IS_ROCK ? blockAt(X, Y, Z) : 0, lean = Math.max(-2, Math.min(2, leanStep(turned(0, -1)) + (id < -0.45 ? -1 : id > 0.45 ? 1 : 0))), wet = turned(WATERY, 1), shore = wet === wet ? leanStep(wet) : lean;
      LEANS[p] = lean;
      if (shore !== b.shoreLean[p]) { b.shoreLean[p] = shore; key[p] = -1; }
    }
    // (A wall's light: only where walls stand.)
    if (!stepped()) continue;
    const e = (c0 + N + 1) * 3;
    const X = at[e], Y = at[e + 1], Z = at[e + 2];
    const mu = X * V.Px + Y * V.Py + Z * V.Pz;
    const a = t.a0 + ((i + 0.5) / S) * t.side, c = t.b0 + ((j + 0.5) / S) * t.side;
    const down = 1 / Math.sqrt(Math.max(4e-4, 1 - mu * mu));
    const sx = (V.Px - mu * X) * down, sy = (V.Py - mu * Y) * down, sz = (V.Pz - mu * Z) * down;
    tone[p] = leanOf(q, a, c, sx, sy, sz);
    upTone[p] = q2 === q ? tone[p] : leanOf(q2, a, c, sx, sy, sz);
  }
  // (Which way a wall faces is said by the walls about it, the middle one of them: where it winds, single patches of it stood in it as dark spikes.)
  if (b.lean.length > 0) for (let j = 0, p = 0; j < S; j += 1) for (let i = 0; i < S; i += 1, p += 1) {
    if (b.great[p] !== 2) continue;
    let n = 0;
    for (let y = Math.max(0, j - 3); y <= Math.min(S - 1, j + 3); y += 1) for (let x = Math.max(0, i - 3); x <= Math.min(S - 1, i + 3); x += 1) if (b.great[y * S + x] === 2) AMONG[n++] = LEANS[y * S + x];
    const lean = AMONG.subarray(0, n).sort()[n >> 1];
    if (lean !== b.lean[p]) { b.lean[p] = lean; key[p] = -1; }
  }
  bTop.fill(-9);
  bLow.fill(99);
  bOne.fill(2);
  for (let j = 0; j < S / 2; j += 1) for (let i = 0; i < S / 2; i += 1) {
    const g = (j * S) / 2 + i;
    const p = j * 2 * S + i * 2;
    const x = p + 1, y = p + S, z = y + 1;
    gLow[g] = Math.min(low[p], low[x], low[y], low[z]);
    gTop[g] = Math.max(top[p], top[x], top[y], top[z]);
    gOne[g] = b.great[p] < 2 && b.great[x] < 2 && b.great[y] < 2 && b.great[z] < 2 && (b.great[p] > 0) === (b.great[x] > 0) && (b.great[p] > 0) === (b.great[y] > 0) && (b.great[p] > 0) === (b.great[z] > 0) && how[p] !== 0 && how[x] === how[p] && how[y] === how[p] && how[z] === how[p] && (mask[p] & (mask[p] - 1)) === 0 && mask[x] === mask[p] && mask[y] === mask[p] && mask[z] === mask[p] && edges[p] !== 2 && edges[x] === edges[p] && edges[y] === edges[p] && edges[z] === edges[p] ? (Math.max(broad[p], broad[x], broad[y], broad[z], upBroad[p]) < 3 ? 2 : 1) : 0;
    const e = (j >> 1) * 4 + (i >> 1);
    if (gTop[g] > bTop[e]) bTop[e] = gTop[g];
    if (gLow[g] < bLow[e]) bLow[e] = gLow[g];
    // (Sixteen that are one: not on the broadest tiles, where a piece so wide would cut the ball's own roundness off.)
    const q0 = (j >> 1) * 4 * S + (i >> 1) * 4;
    if (gOne[g] < bOne[e]) bOne[e] = gOne[g];
    if (t.level < 3 || b.great[p] !== b.great[q0] || how[p] !== how[q0] || mask[p] !== mask[q0] || edges[p] !== edges[q0]) bOne[e] = 0;
  }
}

/* ------------------------------------------------------------------ the helper that lays the ground */

/**
 * THE PIECES ARE LAID ONCE AND SHIFTED (D3). Which pieces of paper lie before us, how each is cut and how fine, took the page three quarters of its time on the way down, and it was worked out anew for every picture. Now a helper
 * thread does it, for the place where we will be when it is done: it has its own copy of the world's tiles (the page gives it each as it lands), runs the very same drawing on it (`netDraw`), only that each piece is noted down in
 * place of being painted, and hands over the list (`Laid`), a little wider than the picture. The pieces lie on the LAND: a picture projects them from where we are now, lays them down and drops what is hidden, until the next
 * list is there. What is not ready lies coarser, as ever. The nets, the great steps' maps, the shadows and the world's list are all the helper's.
 */
type See = {
  type: 'see'; frame: number; clock: number; again: number; whole: boolean; family: Uint8Array; id: number; inks: Uint32Array; pools: boolean; ground: Record<string, boolean>;
  v: Pick<PaperView, 'width' | 'height' | 'SN' | 'GW' | 'Px' | 'Py' | 'Pz'>; c: Pick<NetView, 'focal' | 'cx' | 'cy' | 'D' | 'lift' | 'airLow' | 'hazeK' | 'hazeFrom' | 'farHaze' | 'skyline' | 'thick' | 'apart'> & { light: number[] };
  hour: { in: number; of: HourFrame } | null;
  /** The camera in the world's frame: place, right, down, ahead. */
  cam: Float64Array; back: ArrayBuffer | null;
};
type Given = { at: Int32Array; height: Float32Array; slope: Float32Array; biome: Uint8Array; born: Float64Array };
type ToNets = See | ({ type: 'tiles' } & Given) | { type: 'list'; from: MessagePort };
/** What one laying gives: the pieces (`P`, so many numbers of it), from where it was laid, whether straight from above, and its counts. */
type Laid = { type: 'laid'; P: Float32Array; many: number; cam: Float64Array; above: boolean; frame: number; at: number; counts: number[]; /** Since when the world's whole list is in it. */ since: number | undefined };
type FromNets = Laid | { type: 'asks'; at: Int32Array };
const codeOf = (t: Tile, into: number[]): void => { into.push(t.face, t.level, t.i, t.j); };
const codes = (list: Iterable<Tile>): Int32Array => { const out: number[] = []; for (const t of list) codeOf(t, out); return Int32Array.from(out); };

/** Pieces noted down in place of being painted: a patch's own numbers (`HERE`, once for its pieces), then each piece: a head and its corners. */
const NOTE = { on: false, P: NONE as Float32Array<ArrayBufferLike>, at: 0, patch: true };
const HERE = 13;
const EACH = 8;
/** So many rows a hill may sink, and what it hid still be there. */
const SINKS = 5;
function note(A: Float32Array, at: number, count: number, rise: number, what: number, kind: number, tint: number, shaded: number, bed: number): void {
  const most = HERE + EACH + count * CORNER;
  if (NOTE.at + most > NOTE.P.length) { const more = new Float32Array(Math.max(1 << 17, NOTE.P.length * 2)); more.set(NOTE.P); NOTE.P = more; }
  const P = NOTE.P;
  let o = NOTE.at;
  if (NOTE.patch) {
    NOTE.patch = false;
    P[o] = -1; P[o + 1] = PATCH.sun; P[o + 2] = PATCH.tone; P[o + 3] = PATCH.bare; P[o + 4] = PATCH.haze; P[o + 5] = PATCH.gi; P[o + 6] = PATCH.tall; P[o + 7] = PATCH.thin; P[o + 8] = PATCH.stand; P[o + 9] = PATCH.great; P[o + 10] = PATCH.near; P[o + 11] = PATCH.whole ? 1 : 0; P[o + 12] = PATCH.moon;
    o += HERE;
  }
  P[o] = count; P[o + 1] = rise; P[o + 2] = what; P[o + 3] = kind; P[o + 4] = tint; P[o + 5] = shaded; P[o + 6] = bed; P[o + 7] = 0;
  o += EACH;
  for (let k = 0, e = count * CORNER; k < e; k += 1) P[o + k] = A[at + k];
  NOTE.at = o + count * CORNER;
}
/** The pieces of a list set down, from where we stand now; the sky's part each goes off into is counted from the list's own first column. */
function lay(l: Laid): void {
  const { P, many } = l;
  for (let o = 0; o < many;) {
    if (P[o] < 0) {
      PATCH.sun = P[o + 1]; PATCH.tone = P[o + 2]; PATCH.bare = P[o + 3]; PATCH.haze = P[o + 4]; PATCH.tall = P[o + 6]; PATCH.thin = P[o + 7]; PATCH.stand = P[o + 8]; PATCH.great = P[o + 9]; PATCH.near = P[o + 10]; PATCH.whole = P[o + 11] === 1; PATCH.moon = P[o + 12];
      const gi = P[o + 5] - WIDER;
      PATCH.gi = gi < 0 ? 0 : gi >= V.GW ? V.GW - 1 : gi;
      o += HERE;
      continue;
    }
    const count = P[o] | 0;
    piece(P, o + EACH, count, P[o + 1], P[o + 2] | 0, P[o + 3] | 0, P[o + 4] | 0, P[o + 5] | 0, P[o + 6]);
    o += EACH + count * CORNER;
  }
}
/** A list is laid so many of the engine's samples wider than the picture, to every side. */
const WIDER = 5;

/** The helper's half: what the page says comes in here; `post` answers; `failed`: it can't go on. */
export function makeNetHelper(world: World, post: (say: unknown, transfer: ArrayBuffer[]) => void, failed: () => void): (say: unknown) => void {
  const roots = FACES.map((_, face) => { const t = makeTile(face, 0, 0, 0, null, world.eight); t.asked = true; return t; });
  const wt: WorldTiles = { world, roots, wanted: [], count: 6, rivers: { baked: true } as WorldTiles['rivers'], stale: [], listing: { list: null, of: 0, steps: null, out: false } };
  let see: See | null = null, was: See | null = null, due = false, whole: number | undefined, pixels = new Uint32Array(0);
  const now = (): number => performance.now();
  const take = (g: Given): void => {
    const n = TILE * TILE;
    for (let k = 0, o = 0; o < g.at.length; k += 1, o += 4) {
      const [face, level, i, j] = [g.at[o], g.at[o + 1], g.at[o + 2], g.at[o + 3]];
      let t: Tile = roots[face], ok = true;
      for (let l = level - 1; l >= 0 && ok; l -= 1) {
        const c = ((i >> l) & 1) + ((j >> l) & 1) * 2;
        let q = t.children[c];
        if (q === null) {
          if (l > 0) { ok = false; break; }
          t.children[c] = q = makeTile(face, level, i, j, t, world.eight);
          q.asked = true;
          wt.count += 1;
        } else if (q.asked && l > 0) ok = false;
        t = q;
      }
      if (!ok) continue; // (Its parent isn't here: it is asked for again when it is wanted.)
      const height = g.height.slice(k * n, (k + 1) * n), slope = g.slope.slice(k * n * 3, (k + 1) * n * 3), biome = g.biome.slice(k * n, (k + 1) * n);
      t.used = see?.frame ?? 0;
      if (!t.asked && height.every((v, m) => v === t.height[m]) && biome.every((v, m) => v === t.biome[m])) continue;
      if (t.sheet?.net !== undefined) t.before = t.sheet.net;
      Object.assign(t, { height, slope, biome, sheet: null, rise: null, kinds: null, castSun: null, castTries: 0, born: g.born[k], asked: false });
      if (t.other !== undefined) Object.assign(t.other, { castSun: null, castTries: 0 });
    }
  };
  const work = (): void => {
    due = false;
    const s = see;
    if (s === null) return;
    see = null;
    for (const r of roots) if (r.asked) wt.wanted.push(r);
    if (wt.wanted.length === 0) {
      wt.again = s.again;
      wt.stale = s.whole ? [] : [roots[0]];
      Object.assign(GROUND, s.ground);
      SETTLE.on = GROUND.inks;
      FAMILY.set(s.family);
      FAMILIES.id = s.id;
      inks = s.inks;
      pools = s.pools;
      lift = s.c.lift;
      SETTLE.is = STAMP.is += 1;
      // WHERE WE WILL BE when this is drawn from: as far on as we have come since the last word, for so many pictures.
      const cam = s.cam.slice(), wide = WIDER * s.v.SN, dt = was === null ? 0 : s.frame - was.frame;
      if (was !== null && dt > 0 && dt < 12) {
        const by = AHEAD_BY / dt;
        for (let k = 0; k < 12; k += 1) cam[k] += (cam[k] - was.cam[k]) * by;
        // (Nearer the ground by the same part of its height each picture, never into it; and its three ways square to each other again.)
        const high = (C1: Float64Array): number => Math.hypot(C1[0], C1[1], C1[2]) - 1, h1 = high(s.cam), h0 = high(was.cam), want = 1 + h1 * Math.min(4, Math.max(0.25, h1 / h0)) ** by, r = want / (1 + high(cam));
        for (let k = 0; k < 3; k += 1) cam[k] *= r;
        square(cam);
      }
      was = s;
      const W1 = s.v.width + 2 * wide, H1 = s.v.height + 2 * wide;
      if (pixels.length < W1 * H1) pixels = new Uint32Array(W1 * H1);
      const v = { ...s.v, width: W1, height: H1, GW: s.v.GW + 2 * WIDER, wt, world, frame: s.frame, clock: s.clock, told: false, pixels } as unknown as PaperView;
      const c = { ...s.c, cx: s.c.cx + wide, cy: s.c.cy + wide, D: Math.hypot(cam[0], cam[1], cam[2]), CE: cam, M: ONE, now, ms: LAY_MS, heat: null, hour: s.hour, blend: (from: number) => from } as unknown as NetView;
      V = v;
      C = c;
      hueSun = NaN;
      hueByHeight = false;
      if (DRAWN.length > 0) {
        const seen = new Set<Tile>();
        for (const t of DRAWN) for (let q: Tile | null = t, n = 0; q !== null && n < 3; q = q.parent, n += 1) seen.add(q);
        castAll(wt, [...seen], CASTS_MS, now);
      }
      NOTE.on = true;
      NOTE.at = 0;
      NOTE.patch = true;
      if (s.back !== null) NOTE.P = new Float32Array(s.back);
      else if (NOTE.P.length === 0) NOTE.P = new Float32Array(1 << 18);
      netDraw(v, c);
      const P = NOTE.P;
      NOTE.P = NONE;
      post({ type: 'laid', P, many: NOTE.at, cam, above, frame: s.frame, at: s.clock, counts: [COUNT.pieces, COUNT.behind, COUNT.flat, COUNT.snipped, COUNT.cut, COUNT.tiles, COUNT.baked, COUNT.late, COUNT.gliding, COUNT.bakeMs, COUNT.ms], since: whole } satisfies Laid, [P.buffer as ArrayBuffer]);
    }
    if (wt.wanted.length > 0) {
      post({ type: 'asks', at: codes(wt.wanted) } satisfies FromNets, []);
      // (Not kept as wished for: asked again when it is wanted again.)
      for (const t of wt.wanted) if (t.parent !== null) { t.parent.children[t.parent.children.indexOf(t)] = null; wt.count -= 1; }
      wt.wanted.length = 0;
    }
    if (wt.count > MIRRORED) letGo(wt);
  };
  const later = (): void => { if (due) return; due = true; setTimeout(() => { try { work(); } catch { failed(); } }, 0); };
  return (say) => {
    const m = say as ToNets;
    if (m.type === 'tiles') take(m);
    else if (m.type === 'list') m.from.onmessage = (e: MessageEvent<List>) => { const l = wt.listing!; l.list = e.data; l.since ??= was?.clock; if (e.data.maps.length > LISTED) whole = was?.clock; };
    else { if (see !== null && see.back !== null && m.back === null) m.back = see.back; see = m; later(); }
  };
}
const ONE = Float64Array.of(1, 0, 0, 0, 1, 0, 0, 0, 1);
/** A camera's three ways made square to each other again: ahead as it is, right square to it, down to both. */
function square(C1: Float64Array): void {
  const unit = (o: number): void => { const l = 1 / Math.hypot(C1[o], C1[o + 1], C1[o + 2]); C1[o] *= l; C1[o + 1] *= l; C1[o + 2] *= l; }, off = (o: number, q: number): void => { const d = C1[o] * C1[q] + C1[o + 1] * C1[q + 1] + C1[o + 2] * C1[q + 2]; for (let k = 0; k < 3; k += 1) C1[o + k] -= d * C1[q + k]; };
  unit(9); off(3, 9); unit(3); off(6, 9); off(6, 3); unit(6);
}
/** So many pictures ahead a list is laid; what it may spend on cutting nets, and on shadows (milliseconds); and the helper keeps so many tiles. */
const AHEAD_BY = 2;
const LAY_MS = 9;
const CASTS_MS = 1.5;
const MIRRORED = 1500;

/** The page's half: whether this picture's ground is laid by the helper, and which; the list in hand; and one that is done with, to be written over. */
const HELP: { on: boolean; hand: NetHand | null; of: WorldTiles | null; laid: Laid | null; back: ArrayBuffer | null } = { on: false, hand: null, of: null, laid: null, back: null };
function helped(bakeMs: number): void {
  const wt = V.wt;
  // (The small pictures that warm the code up out of sight, and those that have to be whole at once, are laid here.)
  HELP.on = false;
  if (bakeMs <= 0 || bakeMs >= 1e5 || inks === null || !GROUND.light || GROUND.steps || !wt.rivers.baked) return;
  const hand = handFor(wt);
  if (hand !== HELP.hand || HELP.of !== wt) HELP.laid = null;
  HELP.hand = hand;
  HELP.of = wt;
  HELP.on = hand !== null;
}
function handFor(wt: WorldTiles): NetHand | null {
  if (wt.hand === undefined && bakeHand.start !== null) { try { wt.hand = bakeHand.start(wt); } catch { wt.hand = null; } }
  return wt.hand?.nets?.(wt) ?? null;
}
/** On the way to a world, before it is drawn: its list begun, so that it is there when the ground is. */
export function netsAhead(wt: WorldTiles): void {
  const h = handFor(wt);
  if (h !== null && GROUND.inks) listWanted(wt, h);
}
/** The list asked for, once for a world's ground as it is (its rivers are in it from the start). */
function listWanted(wt: WorldTiles, h: NetHand): void {
  const of = (wt.again ?? 0) - (wt.watered ?? 0) + h.id * 1000, l = (wt.listing ??= { list: null, of: -1, steps: null, out: false });
  if (l.of === of) return;
  l.of = of;
  h.list();
}
const GIVEN: Tile[] = [];
/** A picture's word with the helper: the newest list taken, what is new on the ground given, and where we are. */
function tellHelper(): void {
  const h = HELP.hand as NetHand, wt = V.wt;
  listWanted(wt, h);
  for (const said of h.heard() as FromNets[]) {
    if (said.type === 'laid') {
      if (HELP.laid !== null) HELP.back = HELP.laid.P.buffer as ArrayBuffer;
      HELP.laid = said;
      if (wt.listing !== undefined) wt.listing.since = said.since;
    } else for (let o = 0; o < said.at.length; o += 4) {
      const A = said.at, side = 2 / 2 ** A[o + 1], t = finest(wt, A[o], -1 + (A[o + 2] + 0.5) * side, -1 + (A[o + 3] + 0.5) * side, A[o + 1], V.frame);
      if (t.level === A[o + 1]) t.given = undefined; // (It is here: the helper has let its own go.)
    }
  }
  // What is new on the ground, the broader first.
  GIVEN.length = 0;
  const walk = (t: Tile): void => { if (t.asked) return; if (t.given !== h.id) GIVEN.push(t); for (const c of t.children) if (c !== null) walk(c); };
  for (const r of wt.roots) walk(r);
  if (GIVEN.length > 0) {
    GIVEN.sort((p, q) => p.level - q.level);
    const n = TILE * TILE, m = Math.min(GIVEN.length, GIVE_MOST), g: Given = { at: codes(GIVEN.slice(0, m)), height: new Float32Array(m * n), slope: new Float32Array(m * n * 3), biome: new Uint8Array(m * n), born: new Float64Array(m) };
    for (let k = 0; k < m; k += 1) { const t = GIVEN[k]; g.height.set(t.height, k * n); g.slope.set(t.slope, k * n * 3); g.biome.set(t.biome, k * n); g.born[k] = t.born; t.given = h.id; }
    h.say({ type: 'tiles', ...g }, [g.at.buffer, g.height.buffer, g.slope.buffer, g.biome.buffer, g.born.buffer] as ArrayBuffer[]);
  }
  const { night, net, water, light, steps, great, folds, hour, bands } = GROUND, { width, height, SN, GW, Px, Py, Pz } = V, { focal, cx, cy, D, airLow, hazeK, hazeFrom, farHaze, skyline, thick, apart } = C, back = HELP.back;
  HELP.back = null;
  camIn(CAM, C);
  h.say({ type: 'see', frame: V.frame, clock: V.clock, again: wt.again ?? 0, whole: wt.stale.length === 0, family: FAMILY, id: FAMILIES.id, inks: inks as Uint32Array, pools, ground: { night, net, water, light, steps, great, folds, inks: GROUND.inks, hour, bands }, hour: C.hour === null ? null : { in: C.hour.in, of: C.hour.of }, v: { width, height, SN, GW, Px, Py, Pz }, c: { focal, cx, cy, D, lift: C.lift, airLow, hazeK, hazeFrom, farHaze, skyline, thick, apart, light: Array.from(C.light) }, cam: CAM.slice(0, 12), back } satisfies See, back === null ? [] : [back]);
}
/** So many tiles handed over a picture. */
const GIVE_MOST = 48;
/** The list in hand, if it was laid from near enough to here to be drawn from (null: none is, and the ground is laid here, as it was before there were helpers). */
function laidFrom(): Laid | null {
  const l = HELP.on ? HELP.laid : null;
  if (l === null) return null;
  const A = l.cam, h1 = Math.hypot(A[0], A[1], A[2]) - 1, h0 = Math.hypot(CAM[0], CAM[1], CAM[2]) - 1, gone = Math.hypot(A[0] - CAM[0], A[1] - CAM[1], A[2] - CAM[2]), turned1 = A[9] * CAM[9] + A[10] * CAM[10] + A[11] * CAM[11], rolled = A[3] * CAM[3] + A[4] * CAM[4] + A[5] * CAM[5];
  return gone < 0.8 * Math.min(h0, h1) && turned1 > 0.97 && rolled > 0.97 ? l : null;
}

/* ------------------------------------------------------------------ from one net to another */

/** A net that took another's place, and is not what is drawn yet: what is (`now`, the two mixed), what was before, since when, how far it was last mixed, and which patches differ. */
type Glide = { now: Net; from: Net; at: number; step: number; moved: Uint8Array };
function goOver(b: Net, old: Net): void {
  // (On its way already: from what is seen now.)
  const from = old.to == null ? { ...old, to: null } : { ...old.to.now, to: null };
  const moved = movedOn(from, b), kept: Net = { ...from };
  if (moved.every((m) => m === 0)) { cutsOf(b, kept, moved); return; }
  b.key.fill(0);
  b.to = { now: kept, from, at: V.clock, step: -1, moved };
}
/** What didn't differ keeps its cuts. */
function cutsOf(b: Net, from: Net, moved: Uint8Array): void {
  b.pool = from.pool;
  b.fill = from.fill;
  for (let p = 0; p < N2; p += 1) if (moved[p] === 0) { b.key[p] = from.key[p]; b.off[p] = from.off[p]; b.len[p] = from.len[p]; } else b.key[p] = -1;
}
const shown = (b: Net): Net => { b.used = V.frame; return b.to == null ? b : gliding(b); };
/** So long it takes (seconds), in so many steps. */
const GLIDES = 1;
const GLIDE_STEPS = 10;
const LERPED = ['h', 'up', 'wet', 'upWet', 'over', 'upOver', 'steep', 'upSteep', 'thrown', 'upThrown', 'lit', 'upLit'] as const;
/** The patches in which two nets of a tile say different things. */
function movedOn(a: Net, b: Net): Uint8Array {
  const out = new Uint8Array(N2), kindsSame = a.kinds.length === b.kinds.length && a.kinds.every((k, n) => k === b.kinds[n]);
  const far1 = (A: Float32Array | null, B: Float32Array | null, k: number, by: number): boolean => (A === null || B === null ? A !== B : Math.abs(A[k] - B[k]) > by);
  for (let j = 0, p = 0; j < S; j += 1) for (let i = 0; i < S; i += 1, p += 1) {
    let is = a.how[p] !== b.how[p] || a.edges[p] !== b.edges[p] || a.great[p] !== b.great[p] || Math.abs(a.lake[p] - b.lake[p]) > 1e-3 || Math.abs(a.upLake[p] - b.upLake[p]) > 1e-3 || (kindsSame ? a.mask[p] !== b.mask[p] : listOf(a, p) !== listOf(b, p));
    for (let n = 0; n < 9 && !is; n += 1) {
      const k = (j * 2 + ((n / 3) | 0)) * N + i * 2 + (n % 3);
      is = far1(a.h, b.h, k, 0.002) || far1(a.up, b.up, k, 0.002) || (b.how[p] === 0 && (far1(a.wet, b.wet, k, 2) || far1(a.upWet, b.upWet, k, 2))) || (b.edges[p] === 2 && (far1(a.over, b.over, k, 0.004) || far1(a.upOver, b.upOver, k, 0.004) || far1(a.lit, b.lit, k, 0.01) || far1(a.upLit, b.upLit, k, 0.01)));
      if (!is && b.how[p] !== 2 && b.lake[p] > 0) is = far1(a.pond, b.pond, k, 0.5) || far1(a.upPond, b.upPond, k, 0.5);
      if (!is && b.great[p] > 0) for (let c = 0; c < 4 && !is; c += 1) is = far1(a.says, b.says, k * SAYS + c, 0.01) || far1(a.upSays, b.upSays, k * SAYS + c, 0.01);
      if (!is && b.share !== null && (b.mask[p] & (b.mask[p] - 1)) !== 0) for (let s = 0; s < b.kinds.length && !is; s += 1) { const o = a.kinds.indexOf(b.kinds[s]); is = a.share === null || o < 0 || Math.abs(a.share[o][k] - b.share[s][k]) > 0.02 || Math.abs((a.upShare as Float32Array[])[o][k] - (b.upShare as Float32Array[])[s][k]) > 0.02; }
    }
    if (is) out[p] = 1;
  }
  return out;
}
const listOf = (b: Net, p: number): string => b.kinds.filter((_, n) => (b.mask[p] >> n) & 1).join();
/** ...as it is in this picture. */
function gliding(net: Net): Net {
  const g = net.to as Glide, { now: b, from, moved } = g;
  const step = V.clock >= g.at ? Math.min(GLIDE_STEPS, Math.floor(((V.clock - g.at) / GLIDES) * GLIDE_STEPS)) : GLIDE_STEPS;
  // (Its light has changed on the way.)
  let again = false;
  for (let p = 0; p < N2; p += 1) if (net.key[p] === -1) { net.key[p] = 0; moved[p] = 1; again = true; }
  if (step >= GLIDE_STEPS) { cutsOf(net, b, moved); net.to = null; return net; }
  if (step === g.step && !again) return b;
  g.step = step;
  COUNT.gliding += 1;
  const t = smooth(step / GLIDE_STEPS), l = 1 - t;
  for (const f of LERPED) { const A = from[f], B = net[f], out = (b[f] = b[f] === A ? new Float32Array(NN) : b[f]); for (let k = 0; k < NN; k += 1) out[k] = A[k] * l + B[k] * t; }
  // The kinds of both, each by its share; the great steps of both; a lake that is on one of them only lies as high as it does there.
  const kinds = net.kinds.slice(), one = new Float32Array(NN).fill(1), none = new Float32Array(NN);
  for (const k of from.kinds) if (!kinds.includes(k) && kinds.length < 8) kinds.push(k);
  const shares = (n: Net, F: Float32Array[] | null, k: number): Float32Array => { const o = n.kinds.indexOf(k); return o < 0 ? none : F === null ? one : F[o]; };
  const mixed = (up: boolean): Float32Array[] => kinds.map((k) => { const A = shares(from, up ? from.upShare : from.share, k), B = shares(net, up ? net.upShare : net.share, k), out = new Float32Array(NN); for (let c = 0; c < NN; c += 1) out[c] = A[c] * l + B[c] * t; return out; });
  const said = (A: Float32Array | null, B: Float32Array | null): Float32Array | null => {
    if (A === null && B === null) return null;
    const out = new Float32Array(NN * SAYS);
    for (let o = 0; o < out.length; o += 1) { const c = o % SAYS, lifts = c === 1 || c === 2; out[o] = A !== null && B !== null ? A[o] * l + B[o] * t : A !== null ? A[o] * (lifts ? l : 1) : (B as Float32Array)[o] * (lifts ? t : 1); }
    return out;
  };
  const maskOf = (n: Net, p: number): number => { let m = 0; for (let k = 0; k < n.kinds.length; k += 1) if ((n.mask[p] >> k) & 1) { const o = kinds.indexOf(n.kinds[k]); if (o >= 0) m |= 1 << o; } return m; };
  const early = t < 0.5, some = (A: Float32Array, B: Float32Array, p: number): number => (A[p] > 0 && B[p] > 0 ? A[p] * l + B[p] * t : A[p] > 0 ? A[p] : B[p]);
  Object.assign(b, {
    two: net.two, byMoon: net.byMoon,
    kinds, share: kinds.length > 1 ? mixed(false) : null, upShare: kinds.length > 1 ? mixed(true) : null, says: said(from.says, net.says), upSays: said(from.upSays, net.upSays),
    pond: from.pond !== null && net.pond !== null ? from.pond.map((v, k) => v * l + (net.pond as Float32Array)[k] * t) : net.pond ?? from.pond, upPond: from.upPond !== null && net.upPond !== null ? from.upPond.map((v, k) => v * l + (net.upPond as Float32Array)[k] * t) : net.upPond ?? from.upPond,
    low: from.low.map((v, p) => Math.min(v, net.low[p])), top: from.top.map((v, p) => Math.max(v, net.top[p])), broad: net.broad, upBroad: net.upBroad, bend: from.bend.map((v, p) => Math.max(v, net.bend[p])),
    lake: from.lake.map((_, p) => some(from.lake, net.lake, p)), upLake: from.upLake.map((_, p) => some(from.upLake, net.upLake, p)),
    great: from.great.map((v, p) => Math.max(v, net.great[p])), lean: from.lean.length === 0 || (!early && net.lean.length > 0) ? net.lean : from.lean, shoreLean: from.shoreLean.length === 0 || (!early && net.shoreLean.length > 0) ? net.shoreLean : from.shoreLean,
    edges: from.edges.map((v, p) => (v === net.edges[p] ? v : 2)), mask: from.mask.map((_, p) => maskOf(from, p) | maskOf(net, p)), how: from.how.map((v, p) => (v === net.how[p] ? v : 0)),
    gLow: from.gLow.map((v, p) => Math.min(v, net.gLow[p])), gTop: from.gTop.map((v, p) => Math.max(v, net.gTop[p])), gBend: from.gBend.map((v, p) => Math.max(v, net.gBend[p])), bLow: from.bLow.map((v, p) => Math.min(v, net.bLow[p])), bTop: from.bTop.map((v, p) => Math.max(v, net.bTop[p])), bBend: from.bBend.map((v, p) => Math.max(v, net.bBend[p])),
    gOne: from.gOne.map((v, p) => Math.min(v, net.gOne[p])), bOne: from.bOne.map((v, p) => Math.min(v, net.bOne[p])),
  });
  for (let p = 0; p < N2; p += 1) if (moved[p] === 1) { b.key[p] = -1; b.gOne[((p >> 5) << 3) + ((p & 15) >> 1)] = 0; b.bOne[((p >> 6) << 2) + ((p & 15) >> 2)] = 0; }
  return b;
}

/* ------------------------------------------------------------------ the picture's numbers */

let W = 0;
let HH = 0;
let px: Uint32Array = new Uint32Array(0);
let lift = 0;
let near = 0;
let tk = 0;
let dMost = 0;
let horizon = 0;
let floor2 = 0;
/** Whether the place under us is in the picture: then no hill hides another, and the pieces are laid side by side. */
let above = false;
/** The camera in the world's frame: place, right, down, ahead, cells to a radian, the middle. */
const CAM = new Float64Array(15);
let rowOf = new Int32Array(0);
let foot = new Float32Array(0);
let TOP = new Float64Array(0);
let LOW = new Float64Array(0);
/** By how far off (evenly by the root of it): the level wanted there, how much ground a cell covers along the way we look, how many cells a height stands tall, how much haze there is. */
const TAB = 1024;
const tL = new Float32Array(TAB + 2);
/** ...and the level its samples' own size asks for, before what the great steps and the dunes ask. */
const tOwn = new Float32Array(TAB + 2);
const tLong = new Float32Array(TAB + 2);
const tTall = new Float32Array(TAB + 2);
const tPart = new Float32Array(TAB + 2);
const far = (d: number): number => {
  const n = (Math.sqrt(d > near ? d - near : 0) * tk) | 0;
  return n < TAB ? n : TAB;
};
const POWER = Float64Array.from({ length: 24 }, (_, n) => 2 ** (n - 20));
/** So long a new tile takes at the least from its parent's land to its own (seconds). */
const COMES_IN = 0.6;
/** How far a patch at that distance has gone from its parent's map (0) to its own (1), in eighths: an edge moves by a quarter of a cell at a time. */
const glide = (n: number, level: number): number => {
  const m = smooth((tL[n] - level - 0.2) / 0.6);
  return (8 * m + 0.5) | 0;
};
/** How far the sheets stand up as steps there (0: the land lies as it lies, and only its light says its shape; 1: whole). */
const tStand = new Float32Array(TAB + 2);
/** ...and how far the great steps do, by how tall one is in the picture: GREAT_NONE and GREAT_WHOLE. */
const tGreat = new Float32Array(TAB + 2);
/** ...and the near ground's own ways of drawing, by which map is read there. */
const tNear = new Float32Array(TAB + 2);

/* ------------------------------------------------------------------ inks */

/** The patch in hand: how a wall there stands to the sun, how much of its bed it shows, how much haze lies before it (in 80ths), whether all of it is in full day (1), and and which part of the sky it goes off into. */
const PATCH = { sun: 0, tone: 0, bare: 0, haze: 0, gi: 0, tall: 0, thin: 1, stand: 1, great: 0, near: 0, whole: false, /** Its sides are a moon's. */ moon: 0 };
/** The sun's height each step of the light stands for. */
const SUN_AT = Float64Array.from({ length: SUNS + 1 }, (_, n) => NIGHT + ((DAY - NIGHT) * n) / SUNS);
/** The height of the sun from which it is day all over, and the light's step at any: the hour's (ground-hour.ts) where there is one, else as they were. */
let dayFrom = DAY;
let hourly = false;
const lightStep = (mu: number): number => (hourly ? stepOf(mu) : mu <= NIGHT ? 0 : mu >= DAY ? SUNS : (((mu - NIGHT) / (DAY - NIGHT)) * SUNS + 0.5) | 0);
const highAt = (step: number): number => (hourly ? highOf(step) : SUN_AT[step]);
function hourIn(): void {
  hourly = C.hour !== null;
  dayFrom = hourly ? NOON : DAY;
  if (C.hour !== null && !NOTE.on) hourFrame(C.hour.of);
  wetStamp += 1;
}
const MEMO = new Int32Array(8192);
const MEMO1 = new Int32Array(8192);
const MEMO2 = new Int32Array(8192);
const MEMO3 = new Int32Array(8192);
/** THE INKS of this world (null: the palette's, as they were: another way of seeing has its own). */
let inks: Uint32Array | null = null;
const raw = (at: number): number => {
  if (inks !== null) {
    const kind = (at / PARTS / TINTS) | 0;
    // (The sea by its depth: a pale rim at the very shore, the sea, the deep. A lake is fresh water, a little deeper blue toward its middle.)
    if (WATER[kind] === 1 && kind % BIOMES !== BIOME.SEA_ICE) {
      const tint = ((at / PARTS) | 0) % TINTS;
      return tint >= LAKE_TINT ? (tint === FRESH_TINT ? inks[FRESH_AT] : C.blend(inks[FRESH_AT], inks[BIOME.DEEP], tint === LAKE_TINT ? 0.1 : 0.2)) : tint === 0 ? C.blend(inks[BIOME.SEA], inks[BIOME.SHELF], 0.4) : tint < 3 ? inks[BIOME.SEA] : tint === 3 ? C.blend(inks[BIOME.SEA], inks[BIOME.DEEP], 0.5) : inks[BIOME.DEEP];
    }
    if (kind < BIOMES * 2) return inks[kind];
  }
  return INK[at] !== 0 ? INK[at] : inkOf(V, at);
};
/** A lake's own water at its shore (the sea's first sheet is another ink). */
const FRESH_TINT = 7;
/** What goes by the sun (hue.ts): from this height of it up, and whether the world's own colour is on that side. NaN: nothing does. */
let hueSun = NaN;
let hueUp = true;
/** Where the sun of `mu` stands on a world whose colour goes by it: 1 in its own colour. */
const ownBySun = (mu: number): number => (mu >= hueSun === hueUp ? 1 : 0);

function intoNight(c: number, kind: number, tone: number, mu: number): number {
  const { nightTo, nightSpan, blend, stars, starIn, nightPal, starPal } = C;
  if (mu < nightTo + nightSpan) {
    const dark = starIn > 0 ? blend(nightPal[kind], starPal[kind * stars + (tone < stars ? tone : stars - 1)], starIn) : nightPal[kind];
    c = blend(dark, c, (mu - nightTo) / nightSpan);
  }
  return C.thick > 0 && mu > -C.duskHalf && mu < C.duskHalf ? blend(c, C.dusk, 0.32 * (1 - Math.abs(mu) / C.duskHalf) * C.duskK) : c;
}
/**
 * An ink of the patch in hand: `what` 0 a sheet, 1 its wall, 2 water; `at` a sheet's tint, or a wall's bed; `sun` the step of the light (SUNS: day). Each worked out once a picture.
 */
function inkFor(what: number, kind: number, at: number, shaded: number, sun: number): number {
  if (NOTE.on) return 1; // (Nobody sees it.)
  const two = hourly && STEP_2 >= 0, k3 = two ? (STEP_2 << 4) | (what === 3 ? shaded >> 4 : shaded >> 3) : -1, by2 = k3 & 15;
  shaded &= what === 3 ? 15 : 7;
  const { tone, bare, haze, gi } = PATCH;
  const wall = what === 1;
  const k1 = what | (at << 2) | ((what === 3 ? 0 : shaded & 3) << 6) | (kind << 8) | (wall ? ((tone + 8) << 14) | (((bare * 4) | 0) << 19) : what === 3 ? shaded << 14 : 0) | (haze << 22);
  const k2 = ((shaded >> 2) << 21) | (shaded > 3 ? Math.round(PATCH.near * 8) << 22 : 0) | (PATCH.moon << 26) | sun | ((haze > 3 ? gi >> 3 : 0) << 7) | (1 << 20);
  const slot = Math.imul(k1 ^ Math.imul(k2 ^ Math.imul(k3 + 1, 0x2c1b3c6d), 0x9e3779b1), 0x85ebca6b) >>> 19;
  if (MEMO1[slot] === k1 && MEMO2[slot] === k2 && MEMO3[slot] === k3) return MEMO[slot];
  const mu = highAt(sun);
  let c: number;
  if (what === 3) c = wallInk(kind, at, shaded);
  else if (!wall) c = inks !== null && kind % BIOMES === BIOME.ROCK ? stoneOf(at) : raw((kind * TINTS + at) * PARTS);
  else {
    const b1 = (kind * TINTS + 3) * PARTS;
    c = bare >= 1 ? 0 : toned(b1, tone);
    if (bare > 0) {
      const own = toned(BEDS_FROM + at * TINTS * PARTS, tone);
      c = bare >= 1 ? own : C.blend(c, own, ((bare * 4) | 0) / 4 + 0.125);
    }
  }
  const plain = c;
  if (what === 3) c = wallLit(c, shaded & 7, at, sun === SUNS ? 1 : shadeBy(mu));
  else if (shaded === 6) c = sunlit(c, HALF_UP * PATCH.near * (sun === SUNS ? 1 : shadeBy(mu)));
  else if (shaded === 1 || shaded > 3) c = cool(c, (GROUND.light && what !== 1 ? shadeOf(shaded) : 1) * (sun === SUNS ? 1 : shadeBy(mu)));
  else if (shaded === 2 && !wall) c = sunlit(c, sun === SUNS ? 1 : shadeBy(mu));
  if (sun < SUNS) {
    c = intoNight(c, kind, wall ? (tone > 0 ? 2 : 0) : 1, mu);
    if (wall && mu < SUN_GOES) c = C.blend(c, darker(intoNight(raw((kind * TINTS + 3) * PARTS), kind, 1, mu)), Math.min(1, (SUN_GOES - mu) / (SUN_GOES + SUN_GONE)));
  }
  if (hourly && what !== 1 && (sun < HOURS || two)) c = C.blend(c, inHour(plain, what, at, shaded, sun, by2), (C.hour as NonNullable<NetView['hour']>).in);
  const part = haze / 80;
  if (haze > 0) c = V.veil(c, V.hazeAt(gi, sun === SUNS ? 0.5 : mu, Math.max(0.04, part)), part);
  c |= 0;
  MEMO1[slot] = k1;
  MEMO2[slot] = k2;
  MEMO3[slot] = k3;
  MEMO[slot] = c;
  return c;
}
/** THE HOUR's own ink of a thing whose ink by day on level ground is `plain` (piece E): its sun's side and shadow as strong as that sun is, reddened by the air it comes through, going over to the light that is left. */
const LITS = [0, 0, 0];
const STEPS = [0, 0, 0];
function inHour(plain: number, what: number, at: number, shaded: number, sun: number, by2: number): number {
  const wall = what === 3, foot2 = wall && (at === 1 || at >= 6), mu = highOf(sun), lamp = (C.hour as NonNullable<NetView['hour']>).of.lamp;
  // (Which way a wall's foot faces makes it no lighter.)
  const level = foot2 ? darker2(plain) : plain;
  LITS[0] = PATCH.moon === 1 ? level : wall ? wallLit(plain, shaded & 7, at, 1) : sideInk(plain, shaded);
  STEPS[0] = sun;
  if (STEP_2 >= 0) { LITS[1] = PATCH.moon === 1 ? level : wall ? wallLit(plain, by2, at, 1) : sideInk(plain, by2); STEPS[1] = STEP_2; }
  let moon = MOON_ON[2] as number;
  if (PATCH.moon === 1 && lamp !== null) moon += ((wall ? MOON_ON[shaded & 7] : shaded === 0 ? MOON_ON[2] : shaded === 2 ? MOON_ON[4] : shaded === 6 ? MOON_ON[2] + (MOON_ON[3] - MOON_ON[2]) * PATCH.near : shaded === 7 ? MOON_ON[2] + (MOON_ON[1] - MOON_ON[2]) * PATCH.near : MOON_ON[0]) - moon) * moonSides(mu) * lamp.lead;
  return hourInk(level, LITS, STEPS, moon);
}
const sideInk = (plain: number, shaded: number): number => (shaded === 6 ? sunlit(plain, HALF_UP * PATCH.near) : shaded === 1 || shaded > 3 ? cool(plain, shadeOf(shaded)) : shaded === 2 ? sunlit(plain, 1) : plain);
const shadeOf = (shaded: number): number => (shaded === 7 ? HALF_DOWN * PATCH.near : GROUND.light ? SHADE_DEEP + (shaded === 4 ? -SHADE_LEVEL : shaded === 5 ? SHADE_MOST : 0) * PATCH.near : 1);
/**
 * WATER IN THE HOUR: what the suns make of it, and over that the sky it mirrors, each cell by its own way of looking: the sky is asked at the corners of blocks of WET_W x WET_H cells, and goes evenly between them. `wetBy` takes a water in
 * hand (false: it is day on it, and it is one ink), `wetInk` says a cell of it.
 */
const WET_W = 8;
const WET_H = 4;
const WET_TINTS = 9;
let wetStamp = 0;
let wetAt = new Int32Array(0);
let wetInks = new Float32Array(0);
/** ...and each water's cells in the dark, a block at a time as they are asked for. */
const wetCells: Uint32Array[] = [];
let wetBlock = new Int32Array(0);
/** Per corner: whether it is this picture's, the sky it shows and how steeply one looks at it. */
let wetSky = new Float64Array(0);
let wetWide = 0;
const WH = { key: -1, stamp: -1, wet: false, r: 0, g: 0, b: 0, gone: 0, haze: 0, hazeInk: 0, tint: 0, level: 0, two: -1, ink: 0, share: 0, cells: new Uint32Array(0) as Uint32Array<ArrayBufferLike> };
function wetBy(kind: number, tint: number, shaded: number, sun: number): boolean {
  const key = sun | (tint << 7) | (kind << 11) | (shaded << 18) | (PATCH.haze << 24), by2 = shaded >> 3;
  shaded &= 7;
  if (WH.key === key && WH.two === STEP_2 && WH.stamp === wetStamp && PATCH.gi === WH.level) return WH.wet;
  const hour = C.hour as NonNullable<NetView['hour']>, plain = raw((kind * TINTS + tint) * PARTS);
  WH.key = key; WH.two = STEP_2; WH.stamp = wetStamp; WH.level = PATCH.gi; WH.tint = tint;
  LITS[0] = PATCH.moon === 0 && (shaded === 1 || shaded > 3) ? cool(plain, shadeOf(shaded)) : plain;
  STEPS[0] = sun;
  if (STEP_2 >= 0) { LITS[1] = PATCH.moon === 0 ? sideInk(plain, by2) : plain; STEPS[1] = STEP_2; }
  WH.gone = (sun >= HOURS && STEP_2 < 0) || kind % BIOMES === BIOME.SEA_ICE ? 0 : byDay(plain, LITS, STEPS, true) * hour.in;
  if (!(WH.wet = WH.gone > 0)) return false;
  // (High up the hour is only partly in: what is not is the water as it was.)
  const was = inkHere(kind, tint, shaded, sun), l = 1 - hour.in;
  // (day x in + was x (1 - in), then the sky's part of it over that)
  const k = 1 - WH.gone, d = hour.in - WH.gone;
  WH.r = k <= 0 ? 0 : (D3[0] * d + (was & 255) * l) / k;
  WH.g = k <= 0 ? 0 : (D3[1] * d + ((was >>> 8) & 255) * l) / k;
  WH.b = k <= 0 ? 0 : (D3[2] * d + ((was >>> 16) & 255) * l) / k;
  WH.haze = PATCH.haze / 80;
  WH.hazeInk = PATCH.haze > 0 ? V.hazeAt(PATCH.gi, highOf(sun), Math.max(0.04, WH.haze)) : 0;
  WH.ink = 0xff000000 | (Math.min(255, WH.b + 0.5) << 16) | (Math.min(255, WH.g + 0.5) << 8) | Math.min(255, WH.r + 0.5);
  // (Its haze over both, what it is by day and the sky in it, at one go.)
  const h = Math.min(1, WH.haze), g1 = WH.gone;
  if (h > 0) {
    const d1 = V.veil(WH.ink >>> 0, WH.hazeInk, h), s = 1 - g1 * (1 - h), a = (1 - g1) / s, b = (g1 * h) / s, i = WH.hazeInk;
    WH.ink = 0xff000000 | (Math.min(255, ((d1 >>> 16) & 255) * a + ((i >>> 16) & 255) * b + 0.5) << 16) | (Math.min(255, ((d1 >>> 8) & 255) * a + ((i >>> 8) & 255) * b + 0.5) << 8) | Math.min(255, (d1 & 255) * a + (i & 255) * b + 0.5);
  }
  WH.share = Math.round(WH.gone * (1 - h) * 256);
  const many = (Math.floor(W / WET_W) + 2) * (Math.floor(HH / WET_H) + 2);
  wetWide = Math.floor(W / WET_W) + 2;
  if (wetBlock.length < many * WET_TINTS) wetBlock = new Int32Array(many * WET_TINTS).fill(-1);
  if ((wetCells[tint]?.length ?? 0) < W * HH) wetCells[tint] = new Uint32Array(W * HH);
  WH.cells = wetCells[tint];
  if (wetAt.length < many * (WET_TINTS + 1)) { wetAt = new Int32Array(many * (WET_TINTS + 1)).fill(-1); wetInks = new Float32Array(many * WET_TINTS * 3); wetSky = new Float64Array(many * 2); }
  return true;
}
/** Water as it was before there was an hour, without its haze. */
function inkHere(kind: number, tint: number, shaded: number, sun: number): number {
  const mu = highOf(sun), c = raw((kind * TINTS + tint) * PARTS);
  return intoNight(shaded === 1 || shaded > 3 ? cool(c, shadeOf(shaded) * shadeBy(mu)) : c, kind, 1, mu);
}
const WET_N = new Float64Array(3);
function wetCorner(gx: number, gy: number, tint: number): number {
  const g = gy * wetWide + gx, o = g * (WET_TINTS + 1), at = (g * WET_TINTS + tint) * 3;
  if (wetAt[o + 1 + tint] === wetStamp) return at;
  wetAt[o + 1 + tint] = wetStamp;
  const M = CAM;
  if (wetAt[o] !== wetStamp) {
    wetAt[o] = wetStamp;
    const u = (gx * WET_W - M[13]) / M[12], v = (gy * WET_H - M[14]) / M[12];
    let x = M[9] + u * M[3] + v * M[6], y = M[10] + u * M[4] + v * M[7], z = M[11] + u * M[5] + v * M[8];
    const l = 1 / Math.sqrt(x * x + y * y + z * z);
    x *= l; y *= l; z *= l;
    const b = x * M[0] + y * M[1] + z * M[2], disc = b * b - (M[0] * M[0] + M[1] * M[1] + M[2] * M[2] - 1), t = disc > 0 ? -b - Math.sqrt(disc) : -b;
    let X = M[0] + x * t, Y = M[1] + y * t, Z = M[2] + z * t;
    const n = 1 / Math.sqrt(X * X + Y * Y + Z * Z);
    X *= n; Y *= n; Z *= n;
    const into = Math.min(0, x * X + y * Y + z * Z);
    wetSky[g * 2] = (C.hour as NonNullable<NetView['hour']>).mirror(x - 2 * into * X, y - 2 * into * Y, z - 2 * into * Z);
    wetSky[g * 2 + 1] = -into;
  }
  const grass = inks !== null ? inks[BIOME.GRASS] : raw((BIOME.GRASS * TINTS + PLAIN) * PARTS);
  mirrored(raw((WET_KIND(tint) * TINTS + tint) * PARTS), wetSky[g * 2], wetSky[g * 2 + 1], grass, WET_N);
  wetInks[at] = WET_N[0];
  wetInks[at + 1] = WET_N[1];
  wetInks[at + 2] = WET_N[2];
  return at;
}
/** (A water's ink goes by its tint alone.) */
const WET_KIND = (_tint: number): number => BIOME.SHELF;
function wetInk(x: number, y: number): number {
  if (NOTE.on) return 1;
  const b = ((y / WET_H) | 0) * wetWide + ((x / WET_W) | 0);
  if (wetBlock[b * WET_TINTS + WH.tint] !== wetStamp) wetFill(b, WH.tint);
  const c = WH.cells[y * W + x], a = WH.ink, k = WH.share, l = 256 - k;
  return 0xff000000 | ((((a & 0xff00ff) * l + (c & 0xff00ff) * k) >>> 8) & 0xff00ff) | ((((a & 0xff00) * l + (c & 0xff00) * k) >>> 8) & 0xff00);
}
/** One block of a water in the dark, evenly between its four corners. */
function wetFill(b: number, tint: number): void {
  wetBlock[b * WET_TINTS + tint] = wetStamp;
  const gx = b % wetWide, gy = (b / wetWide) | 0, p = wetCorner(gx, gy, tint), q = wetCorner(gx + 1, gy, tint), r = wetCorner(gx, gy + 1, tint), s = wetCorner(gx + 1, gy + 1, tint), A = wetInks, out = wetCells[tint];
  const xe = Math.min(W, (gx + 1) * WET_W), ye = Math.min(HH, (gy + 1) * WET_H);
  for (let y = gy * WET_H, fy = 0; y < ye; y += 1, fy += 1 / WET_H) {
    let R = A[p] + (A[r] - A[p]) * fy + 0.5, G = A[p + 1] + (A[r + 1] - A[p + 1]) * fy + 0.5, B = A[p + 2] + (A[r + 2] - A[p + 2]) * fy + 0.5;
    const dr = (A[q] + (A[s] - A[q]) * fy + 0.5 - R) / WET_W, dg = (A[q + 1] + (A[s + 1] - A[q + 1]) * fy + 0.5 - G) / WET_W, db = (A[q + 2] + (A[s + 2] - A[q + 2]) * fy + 0.5 - B) / WET_W;
    for (let x = gx * WET_W, i = y * W + x; x < xe; x += 1, i += 1, R += dr, G += dg, B += db) out[i] = (B << 16) | (G << 8) | R;
  }
}
/** What ice goes toward, deep in it (red, green, blue 58 118 178: FITS.md's fresh water). */
const ICE_DEEP = 0xffb2763a | 0;
/** ONE STONE FOR A WORLD, open or in a wall: on a sand world half of it is the sand's own colour. */
function stoneOf(at: number): number {
  const c = raw((BIOME.ROCK * TINTS + at) * PARTS);
  return V.world.kind === 'desert' ? C.blend(c, raw((BIOME.SAND * TINTS + at) * PARTS), 0.5) : c;
}
/** The line of lighter ink along a shelf's edge: so much of it white. */
const LIP_LIGHT = 0.21;
/** What a wall is made of: `part` 0 its lip, 1 its foot, 2 between, 3 to 5 the rock's other beds, 6 to 8 the same at its foot; bare rock where `code` says so (8), else the ground's own soil under its grass. */
function wallInk(kind: number, part: number, code: number): number {
  const ground = raw((kind * TINTS + PLAIN) * PARTS), b = kind % BIOMES;
  if ((code & 8) === 0) return part === 0 ? C.blend(ground, V.white, GROUND.bands ? LIP_LIGHT : 0.12) : ground;
  if ((b === BIOME.ICE || b === BIOME.SEA_ICE) && V.world.kind === 'ice') return part === 0 ? C.blend(ground, V.white, 0.3) : C.blend(ground, inks !== null ? inks[FRESH_AT] : ICE_DEEP, part === 1 ? 0.5 : 0.3); // (Bluer downward.)
  // (One rock for a whole world, whatever lies on top of it.)
  if (part === 0) return C.blend(ground, V.white, GROUND.bands ? LIP_LIGHT : 0.12);
  const rock = stoneOf(PLAIN), bed = part < 3 ? BED.soft : part >= 6 ? part - 5 : part - 2;
  return bed === BED.soft ? rock : bed === BED.other ? C.blend(rock, 0xff000000, 0.08) : bed === BED.pale ? C.blend(rock, V.white, 0.13) : C.blend(rock, 0xff000000, 0.17);
}
/** ...and its light: by how it stands to the sun, in five; its foot a fifth darker. */
function wallLit(c: number, lean: number, part: number, day: number): number {
  const out = lean === 0 ? kept(c, cool(c, day)) : lean === 1 ? cool(c, 0.6 * day) : sunlit(c, (lean === 2 ? 0.3 : lean === 3 ? 0.6 : 1) * day);
  return part === 1 || part >= 6 ? darker2(out) : out;
}
/** In shade a wall keeps this much of its stone's light, or it is a black block in the picture's corner. */
const KEEPS = 0.6;
function kept(c: number, dark: number): number {
  const light = (v: number): number => 0.2126 * linear(v & 255) + 0.7152 * linear((v >>> 8) & 255) + 0.0722 * linear((v >>> 16) & 255);
  const least = KEEPS * light(c);
  let out = dark;
  for (let n = 1; n <= 8 && light(out) < least; n += 1) out = C.blend(dark, c, n / 8);
  return out;
}
const darker2 = (c: number): number => 0xff000000 | (((((c >>> 16) & 255) * 220) >>> 8) << 16) | (((((c >>> 8) & 255) * 216) >>> 8) << 8) | (((c & 255) * 212) >>> 8);
/** THE SHADE, one tone, and this its one place (piece C makes three of it): how deep it is (a share of `cool`), about twice as dark as plain. */
const SHADE_DEEP = 0.75;
/** ...level ground in it so much less, and steep ground so much more: only near, coming in as the great steps do. */
const SHADE_LEVEL = 0.27;
const SHADE_MOST = 0.3;
const LINEAR = Float64Array.from({ length: 256 }, (_, v) => (v / 255) ** 2.2);
const linear = (v: number): number => (v === (v | 0) ? LINEAR[v] : (v / 255) ** 2.2);
/** An ink in full sun: half as light again as it is, pale ground less, so that nothing glares; toward a warm white. */
function sunlit(c: number, by: number): number {
  const r = c & 255, g = (c >>> 8) & 255, b = (c >>> 16) & 255;
  const is = 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
  const more = 1 + (is < 0.25 ? 0.5 : is > 0.65 ? 0.12 : 0.5 - (0.38 * (is - 0.25)) / 0.4) * by;
  const want = Math.min(0.9, (is + 0.02) * more);
  // (Brighter first, in its own colour, then toward white for what a channel can't give.)
  const k = Math.min(255 / Math.max(r, g, b, 1), more ** (1 / 2.2));
  let R = r * k, G = g * k, B = b * k;
  const now = 0.2126 * linear(R) + 0.7152 * linear(G) + 0.0722 * linear(B);
  const t = now >= want ? 0 : Math.min(0.5, (want - now) / (0.95 - now));
  R += (255 - R) * t; G += (250 - G) * t; B += (232 - B) * t;
  return 0xff000000 | (Math.min(255, B | 0) << 16) | (Math.min(255, G | 0) << 8) | Math.min(255, R | 0);
}
const toned = (at: number, tone: number): number => (tone >= 0 ? C.blend(raw(at), raw(at + 1), tone / 8) : C.blend(raw(at), raw(at + 2), -tone / 8));
const darker = (c: number): number => 0xff000000 | (((((c >>> 16) & 255) * 184) >>> 8) << 16) | (((((c >>> 8) & 255) * 184) >>> 8) << 8) | (((c & 255) * 184) >>> 8);
/** A bed's number by how high it lies. */
const bedOf = (z: number): number => ((Math.round(z * 16) % BEDS) + BEDS) % BEDS;
/** The kind a sheet so high is drawn as: in the ground's common colour, or in its world's own. */
const drawnAs = (kind: number, own: number): number => DRAWN_AS[(kind << 1) | own];
/** Whether land so high is in its world's own colour, where that goes by height. */
const ownByHeight = (z: number): number => (hueByHeight && z + LIFT < HUE.at === HUE.below ? 1 : 0);
/** ...by the kind and whether it is in its world's own, worked out once a picture. */
const DRAWN_AS = new Uint8Array(512);
let hueByHeight = false;

/* ------------------------------------------------------------------ a piece of paper */

/** A corner of a piece: x y z on the ball, the land's height there, how much higher its sheet lies, and how much of that is still to rise (`rise`). */
const CORNER = 6;
/** What a kept piece says before its corners: how many, what it is (0 a sheet, 2 water), a water's tint or whether land is in its world's own colour, its light (0 plain, 1 the shade, 2 sunlit), its kind, its bed. */
const HEAD = 6;
/** A wall comes in by how tall it stands (cells): under the first its rows are its sheet's own ink, from the second they are a wall's. */
const WALL_FROM = 1.2;
const WALL_WHOLE = 2.6;
const XY = new Float64Array(2 * 16);
const PT = new Float32Array(CORNER * 4);
/** The colours of a piece over which the light goes: a sheet's and its wall's at each step of the sun, in the common colour and in the world's own (0: not yet asked for). */
const RAMP = new Int32Array((SUNS + 1) * 4);
/** The sun over a piece: its height at the picture's first cell, and what it gains a cell right and a cell down. */
const SUN = { at: 0, x: 0, y: 0 };
/** ...and of the other sun; its step of the hour in the piece in hand (-1: there is none). */
const OTHER = { at: 0, x: 0, y: 0 };
let STEP_2 = -1;

/** A gap no rise accounts for, more rows than this: some nearer patch missed the column, and it takes what lies beside it. */
const MISSED = 3;
/** A wall stands on what lies under it, a lake most of all: so many rows between them are its own foot. (They took what lay beside them, grass here and rock there: a row of little windows along the water.) */
const FOOTING = 12;
/**
 * THE OPEN GAP of a column. The pieces come in order of how far off they lie; but a column of the picture doesn't run straight away from us over the ground (least of all at its sides, or near the rim), so
 * now and then the piece laid first in a column isn't its lowest. Whatever order is chosen, some column somewhere has it wrong: that was a line through the sea, or a curtain over a quarter of the picture.
 * So a gap no rise accounts for is filled only for the time being, and stays open: what is laid later and belongs there is laid there still. `gapEnd` its lowest row, `gapTop` its highest, `gapFoot` how high the land lies under it.
 */
let gapEnd = new Int32Array(0);
let gapTop = new Int32Array(0);
let gapFoot = new Float32Array(0);
/**
 * The shorter of the gaps open in one column at once (coming up from a world whole swaths lie out of order, and the one kept was a third of the picture): forgotten, they hung from the lakes' edges as threads. So many wait here till
 * the other is shut; `waiting` how many a column has, the first of them in use.
 */
const WAITING = 6;
let waiting = new Uint8Array(0);
let nextEnd = new Int32Array(0);
let nextTop = new Int32Array(0);
let nextFoot = new Float32Array(0);
function waits(x: number, top: number, end: number, under: number): void {
  const o = x * WAITING;
  let k = o + waiting[x];
  if (waiting[x] < WAITING) waiting[x] += 1;
  else {
    // (All taken: the shortest goes.)
    k = o;
    for (let n = o + 1; n < o + WAITING; n += 1) if (nextEnd[n] - nextTop[n] < nextEnd[k] - nextTop[k]) k = n;
    if (nextEnd[k] - nextTop[k] >= end - top) return;
  }
  nextEnd[k] = end;
  nextTop[k] = top;
  nextFoot[k] = under;
}
/** One that waited is done with: the last takes its place. */
function waitsNoMore(x: number, k: number): void {
  waiting[x] -= 1;
  const l = x * WAITING + waiting[x];
  nextEnd[k] = nextEnd[l];
  nextTop[k] = nextTop[l];
  nextFoot[k] = nextFoot[l];
}
/** Whether a column misses anything of these rows. */
function misses(x: number, top: number, end: number): boolean {
  if (gapEnd[x] >= top && gapTop[x] <= end) return true;
  for (let k = x * WAITING, l = k + waiting[x]; k < l; k += 1) if (nextEnd[k] >= top && nextTop[k] <= end) return true;
  return false;
}
/** The lowest row a column still wants, of all its gaps. */
function lowest(x: number): number {
  let e = gapEnd[x];
  for (let k = x * WAITING, l = k + waiting[x]; k < l; k += 1) if (nextEnd[k] > e) e = nextEnd[k];
  return e;
}
/** Under a wall of more than one step: how high its top lies (only land between its foot and that belongs there), and which of the noted walls it is, from 1 on. */
let gapHigh = new Float32Array(0);
let gapWall = new Int32Array(0);
/** What stands over it: how high it lies, how many rows a height is there, the ink of its wall and its own: what of the gap is left in the end may be that wall. */
let gapOver = new Float32Array(0);
let gapTall = new Float32Array(0);
let gapInk = new Int32Array(0);
let gapStand = new Float32Array(0);
let gapSheet = new Int32Array(0);
/** Whether it is a wall's own foot for the time being. */
let gapFooting = new Uint8Array(0);
/** One step of the land is this many sheets at the most. */
const ONE_STEP = 2.2;
/** How tall a wall counts: what the land rises there; but where the sheets don't stand whole, no taller than the gap it fills (land that lies as it lies has no walls, only a row between two pieces now and then). */
const wallOf = (own: number, gap: number): number => (PATCH.stand >= 1 || own < gap ? own * (PATCH.stand > 0 ? 1 : 0) : PATCH.stand > 0 ? gap : 0);
/** How much of a wall's own ink one so tall has: under WALL_FROM its rows are its sheet's; and no more than the sheets stand there. */
const wallShare = (tall: number): number => (tall <= WALL_FROM ? 0 : tall >= WALL_WHOLE ? PATCH.stand : ((tall - WALL_FROM) / (WALL_WHOLE - WALL_FROM)) * PATCH.stand);
/** The lowest row of each column that is still to be had. */
let reach = new Int32Array(0);
function openGap(x: number, top: number, end: number, under: number, high: number, wall: number, z: number, ink: number, sheet: number): void {
  if (gapEnd[x] >= 0 && gapEnd[x] - gapTop[x] >= end - top) { if (wall === 0) waits(x, top, end, under); return; }
  if (gapEnd[x] >= 0 && gapWall[x] === 0) waits(x, gapTop[x], gapEnd[x], gapFoot[x]);
  gapEnd[x] = end;
  gapTop[x] = top;
  gapFoot[x] = under;
  gapHigh[x] = high;
  gapWall[x] = wall;
  gapOver[x] = z;
  gapTall[x] = PATCH.tall;
  gapInk[x] = ink;
  gapStand[x] = PATCH.stand;
  gapSheet[x] = sheet;
  gapFooting[x] = 0;
}
/** The piece in hand, laid into the column's open gap as far as it lies in it; true: it did. */
function intoGap(x: number, z: number, what: number, label: number, inkAt: (x: number, y: number, wall: number) => number): boolean {
  const end = gapEnd[x], top = gapTop[x];
  let e = Math.ceil(TOP[x]), r = Math.ceil(LOW[x]) - 1;
  if (e < top) e = top;
  if (r > end) r = end;
  if (waiting[x] > 0 && intoNext(x, z, label, inkAt) && r < e) return true;
  if (r < e) return false;
  if (gapWall[x] > 0) {
    if (z <= gapFoot[x] || z >= gapHigh[x]) return false;
    // (It wasn't one wall: land lies on the way up.)
    const o = (gapWall[x] - 1) * 4;
    for (let y = wallAt[o + 1], i = y * W + x; y <= wallAt[o + 2]; y += 1, i += W) wallMap[i] = 0;
    wallAt[o + 2] = wallAt[o + 1] - 1;
    gapWall[x] = 0;
  }
  const gap = end - r, under = gapFoot[x];
  if (gap > 0) {
    const own = (z - under) * PATCH.tall, rises = what !== 2 && own > 0.3 * (end + 1 - LOW[x]), tall = rises ? wallOf(own, end + 1 - LOW[x]) : 0;
    if ((!rises || PATCH.stand <= 0) && gap > MISSED && gap >= e - top) {
      // (Something nearer is still to come under it: of the two gaps left, the longer stays open; the other, a row or two over it, is this piece's.)
      if (e > top) for (let y = e - 1, i = y * W + x, c = inkAt(x, e, 0); y >= top; y -= 1, i -= W) {
        px[i] = c;
        if (laid) { laidWhat[i] = label; laidHigh[i] = z; }
      }
      if (e > top) waits(x, top, e - 1, z);
      gapTop[x] = r + 1;
      gapOver[x] = z;
      gapTall[x] = PATCH.tall;
      gapInk[x] = what === 2 ? 0 : inkAt(x, r, 1);
      gapStand[x] = PATCH.stand;
      gapSheet[x] = inkAt(x, r, 0);
      if ((what === 3 && gap <= FOOTING) || gapFooting[x] === 1) for (let y = end, i = y * W + x, c = gapSheet[x]; y > r; y -= 1, i -= W) {
        px[i] = c;
        if (laid) laidWhat[i] = label;
      }
      gapFooting[x] = what === 3 && gap <= FOOTING ? 1 : 0;
    } else {
      const ink = inkAt(x, r, 0), c = tall <= WALL_FROM ? ink : C.blend(ink, inkAt(x, r, 1), wallShare(tall));
      if (tall > WALL_FROM) noteWall(x, r + 1, end, ink);
      for (let y = end, i = y * W + x; y > r; y -= 1, i -= W) {
        px[i] = c;
        if (laid) { laidWhat[i] = tall > 2 ? 200 : label; laidHigh[i] = z; }
      }
      if (!rises || PATCH.stand <= 0) waits(x, r + 1, end, under);
      gapEnd[x] = e - 1;
      gapFoot[x] = z;
    }
  } else {
    gapEnd[x] = e - 1;
    gapFoot[x] = z;
  }
  if (WALL_ON.is !== 0) noteWall(x, e, r, WALL_ON.is);
  for (let y = r, i = y * W + x; y >= e; y -= 1, i -= W) {
    px[i] = inkAt(x, y, 0);
    if (laid) { laidWhat[i] = label; laidHigh[i] = z; }
  }
  if (gapEnd[x] < gapTop[x]) {
    // (Shut: the one that waited is the open one now.)
    let k = -1;
    for (let n = x * WAITING, l = n + waiting[x]; n < l; n += 1) if (k < 0 || nextEnd[n] - nextTop[n] > nextEnd[k] - nextTop[k]) k = n;
    gapEnd[x] = k < 0 ? -1 : nextEnd[k];
    gapTop[x] = k < 0 ? 0 : nextTop[k];
    gapFoot[x] = k < 0 ? 0 : nextFoot[k];
    if (k >= 0) waitsNoMore(x, k);
    gapWall[x] = 0;
    gapInk[x] = 0;
    gapFooting[x] = 0;
  }
  reach[x] = gapEnd[x] >= 0 ? lowest(x) : rowOf[x];
  return true;
}
/** The same for those that wait: only what lies in them, and what is left of one, over and under it, waits on. */
function intoNext(x: number, z: number, label: number, inkAt: (x: number, y: number, wall: number) => number): boolean {
  let any = false;
  const first = x * WAITING, from = Math.ceil(TOP[x]), to = Math.ceil(LOW[x]) - 1;
  for (let k = first + waiting[x] - 1; k >= first; k -= 1) {
    const end = nextEnd[k], top = nextTop[k], e = from > top ? from : top, r = to < end ? to : end;
    if (r < e) continue;
    any = true;
    for (let y = r, i = y * W + x; y >= e; y -= 1, i -= W) {
      px[i] = inkAt(x, y, 0);
      if (laid) { laidWhat[i] = label; laidHigh[i] = z; }
    }
    const under = nextFoot[k];
    // (What is left over it, and what is left under it.)
    if (e > top) {
      nextEnd[k] = e - 1;
      nextFoot[k] = z;
      if (r < end) waits(x, r + 1, end, under);
    } else if (r < end) nextTop[k] = r + 1;
    else waitsNoMore(x, k);
  }
  if (any) reach[x] = lowest(x);
  return any;
}
function beside(x: number, r: number, i: number, ink: number): number {
  if (x > 0 && rowOf[x - 1] < r) return px[i - 1];
  if (x < W - 1 && rowOf[x + 1] < r) return px[i + 1];
  return ink;
}
/** The picture's walls, a column of one each: where, its first and last row, and the ink of the sheet it carries; and by cell, whether one stands there. */
let wallAt = new Int32Array(4096 * 4);
let walls = 0;
let wallMap = new Uint8Array(0);
function noteWall(x: number, top: number, end: number, ink: number): void {
  if (walls * 4 + 4 > wallAt.length) {
    const more = new Int32Array(wallAt.length * 2);
    more.set(wallAt);
    wallAt = more;
  }
  const o = walls * 4;
  wallAt[o] = x;
  wallAt[o + 1] = top;
  wallAt[o + 2] = end;
  wallAt[o + 3] = ink;
  walls += 1;
  for (let r = top, i = top * W + x; r <= end; r += 1, i += W) wallMap[i] = 1;
}
/** A wall under this many columns long is a crumb, not a wall: it takes its sheet's ink. */
const WALL_LONG = 4;
/** Rows from which a wall one column wide is a post. */
const POST = 5;
function tidyWalls(): void {
  for (let n = 0; n < walls; n += 1) {
    const o = n * 4;
    const x = wallAt[o], ink = wallAt[o + 3];
    // (A POST: a wall neither side of it goes on with, for more than half its height. It takes what stands beside it.)
    const rowsHere = wallAt[o + 2] - wallAt[o + 1] + 1;
    if (rowsHere >= POST && x > 0 && x < W - 1) {
      let alone = 0;
      for (let r = wallAt[o + 1], i = r * W + x; r <= wallAt[o + 2]; r += 1, i += W) if (wallMap[i - 1] === 0 && wallMap[i + 1] === 0) alone += 1;
      if (alone * 2 > rowsHere) {
        for (let r = wallAt[o + 1], i = r * W + x; r <= wallAt[o + 2]; r += 1, i += W) px[i] = px[i - 1];
        continue;
      }
    }
    let long = 1;
    for (let side = -1; side <= 1; side += 2) {
      let top = wallAt[o + 1] - 1, end = wallAt[o + 2] + 1;
      for (let k = 1; k < WALL_LONG && long < WALL_LONG; k += 1) {
        const c = x + side * k;
        if (c < 0 || c >= W) { long = WALL_LONG; break; } // (It may go on past the picture.)
        let t = 9999, e = -1;
        for (let r = top < 0 ? 0 : top, m = end >= HH ? HH - 1 : end; r <= m; r += 1) if (wallMap[r * W + c] !== 0) { if (t === 9999) t = r; e = r; }
        if (e < 0) break;
        top = t - 1;
        end = e + 1;
        long += 1;
      }
    }
    if (long < WALL_LONG) for (let r = wallAt[o + 1], i = r * W + x; r <= wallAt[o + 2]; r += 1, i += W) px[i] = ink;
    else if (x > 0 && x < W - 1 && wallAt[o + 2] + 1 < HH) {
      // (A tooth: a column that goes lower than both beside it. It ends where they do.)
      const under = px[(wallAt[o + 2] + 1) * W + x];
      let r = wallAt[o + 2], i = r * W + x;
      while (r > wallAt[o + 1] && wallMap[i - 1] === 0 && wallMap[i + 1] === 0) { r -= 1; i -= W; }
      if (r > wallAt[o + 1]) for (r += 1, i += W; r <= wallAt[o + 2]; r += 1, i += W) px[i] = under;
    }
  }
  for (let n = 0; n < walls; n += 1) for (let o = n * 4, r = wallAt[o + 1], i = r * W + wallAt[o]; r <= wallAt[o + 2]; r += 1, i += W) wallMap[i] = 0;
  walls = 0;
}

/**
 * One piece set down: `count` corners from `at` in A. Its columns' rows are found along its sides; then each column is filled from where it has got to, upward: first the gap under the piece, which
 * is a wall if the land's own rise there accounts for half of it (else a column some nearer patch missed, in the piece's own ink: grass had dark posts on it), then the piece itself.
 */
/** The piece in hand, for the gaps it closes: its ink and what its wall's is made of. (One function for all: made anew at every column of every gap, they were most of what was thrown away.) */
const GAP_IN = { ink: 0, kind: 0, bed: 0, shaded: 0, sun: 0, wall: 0 };
const gapInkOf = (_x: number, _y: number, w: number): number => w === 0 ? GAP_IN.ink : GAP_IN.wall === 0 ? (GAP_IN.wall = inkFor(1, GAP_IN.kind, GAP_IN.bed, GAP_IN.shaded, GAP_IN.sun)) : GAP_IN.wall;
function piece(A: Float32Array, at: number, count: number, rise: number, what: number, kind: number, tint: number, shaded: number, bed: number): void {
  cPieces += 1;
  const M = CAM;
  const xy = XY;
  let z = 0, x0 = 1e9, x1 = -1e9, y0 = 1e9, sunLow = 9, sunHigh = -9;
  const m0 = M[0], m1 = M[1], m2 = M[2], focal = M[12];
  const sun2 = C.hour?.of.suns[1];
  const sx = V.Px, sy = V.Py, sz = V.Pz, day = PATCH.sun === 1 && sun2 === undefined, each = PATCH.great > 0 && !PATCH.whole;
  let stand = PATCH.great > 0 && PATCH.whole ? 1 : PATCH.stand;
  for (let n = 0, o = at; n < count; n += 1, o += CORNER) {
    const X = A[o], Y = A[o + 1], Z = A[o + 2];
    // (How far a great step stands goes by each corner's own distance: by the patch's, two that share a corner had it at two heights, and the far land showed through between.)
    if (each) stand = tGreat[far(Math.sqrt((X - m0) * (X - m0) + (Y - m1) * (Y - m1) + (Z - m2) * (Z - m2)))];
    const hz = A[o + 3] + (A[o + 4] + A[o + 5] * rise) * stand;
    const up = 1 + hz * lift;
    const x = X * up - m0, y = Y * up - m1, w = Z * up - m2;
    z += hz;
    let f = x * M[9] + y * M[10] + w * M[11];
    if (f < 1e-7) f = 1e-7;
    f = focal / f;
    const u = (x * M[3] + y * M[4] + w * M[5]) * f + M[13], v = (x * M[6] + y * M[7] + w * M[8]) * f + M[14];
    xy[n * 2] = u;
    xy[n * 2 + 1] = v;
    if (u < x0) x0 = u;
    if (u > x1) x1 = u;
    if (v < y0) y0 = v;
    if (!day) {
      const mu = X * sx + Y * sy + Z * sz;
      if (mu < sunLow) sunLow = mu;
      if (mu > sunHigh) sunHigh = mu;
    }
  }
  if (day) sunLow = sunHigh = 1;
  // (The other sun: how high it stands over the piece.)
  let wide2 = false;
  STEP_2 = -1;
  if (sun2 !== undefined) {
    let lo = 9, hi = -9;
    for (let n = 0, o = at; n < count; n += 1, o += CORNER) { const mu = A[o] * sun2.x + A[o + 1] * sun2.y + A[o + 2] * sun2.z; if (mu < lo) lo = mu; if (mu > hi) hi = mu; }
    // (By every second step: it is a part of the light, and half as many inks are worked out.)
    STEP_2 = stepOf((lo + hi) / 2) & 254;
    wide2 = stepOf(hi) - stepOf(lo) > 2;
  }
  z /= count;
  let from = Math.ceil(x0), to = Math.ceil(x1) - 1;
  if (from < 0) from = 0;
  if (to >= W) to = W - 1;
  if (from > to) return;
  const rows = rowOf, feet = foot;
  const noted = NOTE.on;
  // (Behind what is drawn already, all of it: only how high the land lies there is noted.)
  if (!above) {
    let hid = true;
    for (let n = from; n <= to; n += 1) if (reach[n] >= y0) { hid = false; break; }
    if (noted) {
      // (Laid for a picture from a little farther on: what a hill hides by a few rows may be seen there.)
      let far1 = hid;
      if (far1) for (let n = from; n <= to; n += 1) if (reach[n] + SINKS >= y0) { far1 = false; break; }
      if (!far1) note(A, at, count, rise, what, kind, tint, shaded, bed);
    }
    if (hid) {
      cBehind += 1;
      for (let n = from; n <= to; n += 1) feet[n] = z;
      return;
    }
  }
  if (noted && above) { note(A, at, count, rise, what, kind, tint, shaded, bed); return; }
  const tops = TOP, lows = LOW;
  for (let n = from; n <= to; n += 1) { tops[n] = 1e9; lows[n] = -1e9; }
  let ax = xy[count * 2 - 2], ay = xy[count * 2 - 1];
  for (let n = 0; n < count; n += 1) {
    const bx = xy[n * 2], by = xy[n * 2 + 1];
    if (ax !== bx) {
      const l = ax < bx ? ax : bx, ly = ax < bx ? ay : by, r = ax < bx ? bx : ax;
      let i = Math.ceil(l), e = Math.ceil(r) - 1;
      if (i < from) i = from;
      if (e > to) e = to;
      const g = (by - ay) / (bx - ax);
      for (let y = ly + (i - l) * g; i <= e; i += 1, y += g) {
        if (y < tops[i]) tops[i] = y;
        if (y > lows[i]) lows[i] = y;
      }
    }
    ax = bx;
    ay = by;
  }
  if (what === 3) {
    if (!above && facesAway(A, at, count)) return;
    wallPiece(A, at, count, z, from, to, kind, tint, shaded, bed, day ? 1 : (sunLow + sunHigh) / 2);
    return;
  }
  const bySun = hueSun === hueSun && what === 0;
  // (Two steps of the hour, side by side: nobody sees one from the other, so the piece has one.)
  if (hourly ? wide2 || stepOf(sunHigh) - stepOf(sunLow) > 1 : sunLow < DAY && sunHigh > NIGHT || (bySun && ownBySun(sunLow) !== ownBySun(sunHigh))) {
    dusk(A, at, count, z, from, to, what, kind, tint, shaded, bed);
    return;
  }
  const sun = hourly ? stepOf((sunLow + sunHigh) / 2) : sunLow >= DAY ? SUNS : 0;
  const k = drawnAs(kind, hueByHeight && what === 0 ? tint : bySun ? ownBySun(sunLow) : 0);
  const ink = inkFor(what, k, what === 0 ? PLAIN : tint, shaded, sun);
  const label = what === 2 ? 100 : kind;
  if (hourly && what === 2 && !noted && wetBy(k, tint, shaded, sun)) { cells(from, to, z, what, label, wetInk); return; }
  const out = px;
  if (above) {
    for (let x = from; x <= to; x += 1) {
      // (Half a cell over either way: two sheets a step apart leave a gap between them, seen from above.)
      let y = Math.ceil(tops[x] - 0.5), e = Math.ceil(lows[x] + 0.5) - 1;
      if (y < 0) y = 0;
      if (e >= HH) e = HH - 1;
      for (let i = y * W + x; y <= e; y += 1, i += W) {
        out[i] = ink;
        if (laid) { laidWhat[i] = label; laidHigh[i] = z; }
      }
    }
    return;
  }
  // (Its wall's ink is asked for only where it stands.)
  let wall = 0;
  GAP_IN.ink = ink; GAP_IN.kind = k; GAP_IN.bed = bed; GAP_IN.shaded = shaded; GAP_IN.sun = sun; GAP_IN.wall = 0;
  for (let x = from; x <= to; x += 1) {
    if (gapEnd[x] >= 0 && intoGap(x, z, what, label, gapInkOf) && rows[x] < tops[x]) continue;
    let r = rows[x], i = r * W + x;
    if (r - lows[x] > 0.02) {
      let e = Math.ceil(lows[x]);
      if (e < 0) e = 0;
      const gap = r + 1 - lows[x], under = feet[x], first = r;
      const own = (z - under) * PATCH.tall, rises = what !== 2 && own > 0.3 * gap, tall = rises ? wallOf(own, gap) : 0;
      if (tall > WALL_FROM && wall === 0) wall = inkFor(1, k, bed, shaded, sun);
      const c = tall <= WALL_FROM ? ink : C.blend(ink, wall, wallShare(tall));
      if (r >= e && tall > WALL_FROM) noteWall(x, e, r, ink);
      // (Land that lies as it lies has no cliff: any gap there is some nearer land still to come.)
      const miss = gap > MISSED && (!rises || PATCH.stand <= 0);
      if (miss) openGap(x, e, r, under, 99, 0, z, what === 2 ? 0 : wall === 0 ? (wall = inkFor(1, k, bed, shaded, sun)) : wall, ink);
      else if (tall > WALL_FROM && r - e >= MISSED && z - under > ONE_STEP * PATCH.thin) openGap(x, e, r, under, z, walls, z, wall, ink);
      for (; r >= e; r -= 1, i -= W) {
        out[i] = miss && (!rises || PATCH.stand <= 0) && what !== 2 ? beside(x, r, i, ink) : c;
        if (laid) { laidWhat[i] = tall > 2 ? 200 : label; laidHigh[i] = tall > 0 ? under + ((z - under) * (first - r + 0.5)) / Math.max(1, gap) : z; }
      }
    }
    feet[x] = z;
    let e = Math.ceil(tops[x]);
    if (e < 0) e = 0;
    for (; r >= e; r -= 1, i -= W) {
      out[i] = ink;
      if (laid) { laidWhat[i] = label; laidHigh[i] = z; }
    }
    rows[x] = r;
    reach[x] = gapEnd[x] >= 0 ? lowest(x) : r;
  }
}

/** The same where the light goes over it (into night, or from one colour of its world to the other): each cell by its own sun, in steps too small to see. The line into night was in squares, a patch each. */
function dusk(A: Float32Array, at: number, count: number, z: number, from: number, to: number, what: number, kind: number, tint: number, shaded: number, bed: number): void {
  // (The sun's height runs straight over a piece: through three of its corners, those that stand widest apart.)
  let best = -1, a = 0, b = 1, c = 2;
  for (let n = 1; n + 1 < count; n += 1) {
    const e = Math.abs((XY[n * 2] - XY[0]) * (XY[n * 2 + 3] - XY[1]) - (XY[n * 2 + 2] - XY[0]) * (XY[n * 2 + 1] - XY[1]));
    if (e > best) { best = e; a = 0; b = n; c = n + 1; }
  }
  const mu = (n: number): number => A[at + n * CORNER] * V.Px + A[at + n * CORNER + 1] * V.Py + A[at + n * CORNER + 2] * V.Pz;
  const m0 = mu(a), m1 = mu(b) - m0, m2 = mu(c) - m0;
  const ux = XY[b * 2] - XY[a * 2], uy = XY[b * 2 + 1] - XY[a * 2 + 1], wx = XY[c * 2] - XY[a * 2], wy = XY[c * 2 + 1] - XY[a * 2 + 1];
  const det = ux * wy - uy * wx;
  let least = m0, most = m0;
  for (let n = 1; n < count; n += 1) { const m = mu(n); if (m < least) least = m; if (m > most) most = m; }
  if (Math.abs(det) < 0.25) { SUN.x = 0; SUN.y = 0; SUN.at = (least + most) / 2; }
  else {
    SUN.x = (m1 * wy - m2 * uy) / det;
    SUN.y = (m2 * ux - m1 * wx) / det;
    SUN.at = m0 - SUN.x * XY[a * 2] - SUN.y * XY[a * 2 + 1];
  }
  const sun2 = C.hour?.of.suns[1];
  if (sun2 !== undefined) {
    const at2 = (n: number): number => A[at + n * CORNER] * sun2.x + A[at + n * CORNER + 1] * sun2.y + A[at + n * CORNER + 2] * sun2.z, p0 = at2(a), p1 = at2(b) - p0, p2 = at2(c) - p0;
    if (Math.abs(det) < 0.25) { OTHER.x = 0; OTHER.y = 0; OTHER.at = p0; }
    else { OTHER.x = (p1 * wy - p2 * uy) / det; OTHER.y = (p2 * ux - p1 * wx) / det; OTHER.at = p0 - OTHER.x * XY[a * 2] - OTHER.y * XY[a * 2 + 1]; }
  }
  RAMP.fill(0);
  const by = hueSun === hueSun && what === 0;
  const plain = drawnAs(kind, hueByHeight && what === 0 ? tint : 0), own = by ? drawnAs(kind, 1) : plain;
  const tone = what === 0 ? PLAIN : tint;
  const label = what === 2 ? 100 : kind;
  const inkAt = (x: number, y: number, wall: number): number => {
    let m = SUN.at + SUN.x * x + SUN.y * y;
    if (m < least) m = least;
    else if (m > most) m = most;
    const sun = lightStep(m);
    if (sun2 !== undefined) STEP_2 = stepOf(OTHER.at + OTHER.x * x + OTHER.y * y) & 254;
    if (hourly && what === 2 && !NOTE.on && wetBy(plain, tint, shaded, sun)) return wetInk(x, y);
    const mine = by ? ownBySun(m) : 0;
    if (sun2 !== undefined) return inkFor(wall === 1 && what !== 2 ? 1 : what, plain, wall === 1 && what !== 2 ? bed : tone, shaded, sun);
    const k = (sun * 2 + mine) * 2 + wall;
    let q = RAMP[k];
    if (q === 0) RAMP[k] = q = wall === 1 && what !== 2 ? inkFor(1, mine === 1 ? own : plain, bed, shaded, sun) : inkFor(what, mine === 1 ? own : plain, tone, shaded, sun);
    return q;
  };
  cells(from, to, z, what, label, inkAt);
}
/** A piece's cells, each by its own ink. */
function cells(from: number, to: number, z: number, what: number, label: number, inkAt: (x: number, y: number, wall: number) => number): void {
  for (let x = from; x <= to; x += 1) {
    if (above) {
      let y = Math.ceil(TOP[x] - 0.5), e = Math.ceil(LOW[x] + 0.5) - 1;
      if (y < 0) y = 0;
      if (e >= HH) e = HH - 1;
      for (let i = y * W + x; y <= e; y += 1, i += W) {
        px[i] = inkAt(x, y, 0);
        if (laid) { laidWhat[i] = label; laidHigh[i] = z; }
      }
      continue;
    }
    if (gapEnd[x] >= 0 && intoGap(x, z, what, label, inkAt) && rowOf[x] < TOP[x]) continue;
    let r = rowOf[x], i = r * W + x;
    if (r - LOW[x] > 0.02) {
      let e = Math.ceil(LOW[x]);
      if (e < 0) e = 0;
      const gap = r + 1 - LOW[x], under = foot[x], first = r;
      const own = (z - under) * PATCH.tall, rises = what !== 2 && own > 0.3 * gap, tall = rises ? wallOf(own, gap) : 0;
      const ink = inkAt(x, e, 0);
      const c1 = tall <= WALL_FROM ? ink : C.blend(ink, inkAt(x, e, 1), wallShare(tall));
      if (r >= e && tall > WALL_FROM) noteWall(x, e, r, ink);
      // (Land that lies as it lies has no cliff: any gap there is some nearer land still to come.)
      const miss = gap > MISSED && (!rises || PATCH.stand <= 0);
      if (miss) openGap(x, e, r, under, 99, 0, z, what === 2 ? 0 : inkAt(x, e, 1), ink);
      else if (tall > WALL_FROM && r - e >= MISSED && z - under > ONE_STEP * PATCH.thin) openGap(x, e, r, under, z, walls, z, inkAt(x, e, 1), ink);
      if (miss && what === 3 && gap <= FOOTING && gapEnd[x] === r) gapFooting[x] = 1;
      for (; r >= e; r -= 1, i -= W) {
        px[i] = miss && (!rises || PATCH.stand <= 0) && what !== 2 && (what !== 3 || gap > FOOTING) ? beside(x, r, i, ink) : c1;
        if (laid) { laidWhat[i] = tall > 2 ? 200 : label; laidHigh[i] = tall > 0 ? under + ((z - under) * (first - r + 0.5)) / Math.max(1, gap) : z; }
      }
    }
    foot[x] = z;
    let e = Math.ceil(TOP[x]);
    if (e < 0) e = 0;
    if (WALL_ON.is !== 0 && r >= e) noteWall(x, e, r, WALL_ON.is);
    for (; r >= e; r -= 1, i -= W) {
      px[i] = inkAt(x, r, 0);
      if (laid) { laidWhat[i] = label; laidHigh[i] = z; }
    }
    rowOf[x] = r;
    reach[x] = gapEnd[x] >= 0 ? lowest(x) : r;
  }
}

/**
 * A WALL set down: a strip of the land that climbs from one ledge to the next. How far up it a cell lies runs straight over the piece, so its lip, its foot and its beds are lines along the whole wall, whatever pieces
 * it is cut in. `tint`: in its world's own colour (1), rock (2), and how it stands to the sun (from 0, turned right away, to 4, turned right to it).
 */
/**
 * Whether a wall stands with its back to us: its corners go round the other way in the picture than on the ground. It is hidden by the ledge before it; but now and then it was laid before that ledge was, and a row of fins
 * stood along the ice.
 */
function facesAway(A: Float32Array, at: number, count: number): boolean {
  let seen = 0, nx = 0, ny = 0, nz = 0;
  for (let n = 0, m = count - 1; n < count; m = n, n += 1) {
    seen += XY[m * 2] * XY[n * 2 + 1] - XY[n * 2] * XY[m * 2 + 1];
    const p = at + m * CORNER, q = at + n * CORNER, ax = A[p] - A[at], ay = A[p + 1] - A[at + 1], az = A[p + 2] - A[at + 2], bx = A[q] - A[at], by = A[q + 1] - A[at + 1], bz = A[q + 2] - A[at + 2];
    nx += ay * bz - az * by;
    ny += az * bx - ax * bz;
    nz += ax * by - ay * bx;
  }
  return seen * (nx * A[at] + ny * A[at + 1] + nz * A[at + 2]) > 0 && Math.abs(seen) > 1;
}
const PARTS_OF = new Int32Array(12);
function wallPiece(A: Float32Array, at: number, count: number, z: number, from: number, to: number, kind: number, tint: number, shaded: number, tall: number, mu: number): void {
  const rows = tall * PATCH.great * PATCH.tall, rock = (tint & 2) !== 0, own1 = shaded & 7, own2 = shaded >> 3, two2 = tint >> 5, lean = own1 === 1 || own1 === 4 || own1 === 5 ? Math.max(0, ((tint >> 2) & 7) - 1) : (tint >> 2) & 7, lean2 = two2 === 0 ? 2 : own2 === 1 || own2 === 4 || own2 === 5 ? Math.max(0, two2 - 2) : two2 - 1; // (In a shadow one step darker, no more: which way it faces says the rest, or a shadow's end stood in a lit wall as a black block.)
  const sun = lightStep(mu);
  const own = drawnAs(kind, hueByHeight ? tint & 1 : hueSun === hueSun ? ownBySun(mu) : 0);
  const ground = inkFor(0, own, PLAIN, shaded, sun);
  if (rows <= WALL_FROM) { cells(from, to, z, 0, kind, () => ground); return; }
  let best = -1, a = 0, b = 1, c = 2;
  for (let n = 1; n + 1 < count; n += 1) {
    const e = Math.abs((XY[n * 2] - XY[0]) * (XY[n * 2 + 3] - XY[1]) - (XY[n * 2 + 2] - XY[0]) * (XY[n * 2 + 1] - XY[1]));
    if (e > best) { best = e; a = 0; b = n; c = n + 1; }
  }
  const up = (n: number): number => A[at + n * CORNER + 5];
  const u0 = up(a), u1 = up(b) - u0, u2 = up(c) - u0;
  const ux = XY[b * 2] - XY[a * 2], uy = XY[b * 2 + 1] - XY[a * 2 + 1], wx = XY[c * 2] - XY[a * 2], wy = XY[c * 2 + 1] - XY[a * 2 + 1];
  const det = ux * wy - uy * wx;
  let flat = Math.abs(det) < 0.6;
  let gx = flat ? 0 : (u1 * wy - u2 * uy) / det, gy = flat ? 0 : (u2 * ux - u1 * wx) / det;
  let g0 = u0 - gx * XY[a * 2] - gy * XY[a * 2 + 1];
  if (flat) {
    // (A sliver has no breadth to be measured across: by its highest and its lowest corner alone. Across it, one came out all lip, and stood as a pale tick in the middle of the wall.)
    let p = 0, q = 0;
    for (let n = 1; n < count; n += 1) { if (XY[n * 2 + 1] < XY[p * 2 + 1]) p = n; if (XY[n * 2 + 1] > XY[q * 2 + 1]) q = n; }
    const long = XY[q * 2 + 1] - XY[p * 2 + 1];
    // (...and one with no height either is not laid: it had the ground's ink, and the gap under it too.)
    if (long <= 0.7 && !above) return;
    if (long > 0.7) { flat = false; gx = 0; gy = (up(q) - up(p)) / long; g0 = up(p) - gy * XY[p * 2 + 1]; }
  }
  let least = 1, most = 0;
  for (let n = 0; n < count; n += 1) { const u = up(n); if (u < least) least = u; if (u > most) most = u; }
  const code = lean | (rock ? 8 : 0) | (STEP_2 >= 0 ? lean2 << 4 : 0);
  // (So many of its rows are seen: all of them where it faces us, a few where it falls away from us and only its breadth shows.)
  const seen = Math.min(rows, 1 / Math.max(1e-4, Math.abs(gy))), share = flat || seen <= WALL_FROM ? 0 : seen >= WALL_WHOLE ? 1 : (seen - WALL_FROM) / (WALL_WHOLE - WALL_FROM);
  if (share <= 0) { cells(from, to, z, 0, kind, () => ground); return; }
  WALL_ON.is = ground;
  const bedded = rock ? smooth((seen - 8) / 4) : 0, perHeight = seen / tall, { beds, all } = bedsOf(V.world.seed | 0);
  let low = 0;
  if (bedded > 0) {
    // (How high the wall's foot lies; all beds of a world tilt together, very slowly over the ground.)
    for (let n = 0, q = at; n < count; n += 1, q += CORNER) low += (A[q + 3] + A[q + 4] * PATCH.great - A[q + 5] * tall) / count;
    low += 0.035 * blockAt(A[at], A[at + 1], A[at + 2]) + 0.05 * Math.sin(3.7 * A[at] + 2.9 * A[at + 1] - 4.3 * A[at + 2] + (V.world.seed & 63)) + all;
  }
  // (Seen from its edge a wall runs up the picture, and its lip with it: a pale line one cell wide, no shelf.)
  const lips = seen > 4 && (!GROUND.bands || Math.abs(gx) < 1.6 * Math.abs(gy));
  PARTS_OF.fill(0);
  cells(from, to, z, 3, WALL_LABEL, (x, y) => {
    const w = g0 + gx * x + gy * y, u = w < least ? least : w > most ? most : w;
    const foot2 = u < 0.2 && seen > 7;
    let part = lips && (1 - u) * seen < LIP ? 0 : foot2 ? 1 : 2;
    // (THE BEDS, from nine cells tall: by how high in the rock a cell lies, so they run along a wall and through the next. One too thin to be drawn two cells tall is left out.)
    if (bedded > 0 && part !== 0) {
      const h = low + u * tall, z = h - all * Math.floor(h / all);
      if (ROCK.bedAt !== null) {
        const is = ROCK.bedAt(V.world, A[at], A[at + 1], A[at + 2], h - all);
        if (is >= 0) part = foot2 ? is + 5 : is + 2;
      } else for (let n = 0; n < beds.length; n += 1) if (z < beds[n].to) {
        const { ink: is, from: b0, to: b1 } = beds[n];
        if (is === BED.other || (is >= BED.pale && (b1 - b0) * perHeight >= 1.6)) part = foot2 ? is + 5 : is + 2;
        break;
      }
    }
    let q = PARTS_OF[part];
    if (q === 0) {
      q = inkFor(3, own, part, code, sun);
      if (bedded < 1 && part > 2) q = C.blend(inkFor(3, own, foot2 ? 1 : 2, code, sun), q, bedded);
      if (share < 1) q = C.blend(ground, q, share);
      PARTS_OF[part] = q;
    }
    return q;
  });
  WALL_ON.is = 0;
}
/** The ground's own ink under the wall in hand: what is left of it if it turns out a crumb (`tidyWalls`); 0: no wall is in hand. */
const WALL_ON = { is: 0 };
/** A wall's lip is so many rows. */
const LIP = 2.3;
const WALL_LABEL = 200;
/* ------------------------------------------------------------------ cutting a patch */

/** A corner while it is cut: x y z, height, how wet, how far the shadow stands over it, how far out in a lake, and up to three numbers that part one kind from the rest. */
const HEIGHT = 3;
const WETS = 4;
const SHADE = 5;
const POND = 6;
const LIGHT = 7;
const KIND = 8;
const STEEP = 11;
const SIDE_AT = 12;
const UP_BY = 13;
const DOWN_BY = 14;
const HARD = 15;
/** (The other sun's edges, where there is one.) */
const SHADE_2 = 16;
const LIGHT_2 = 17;
const VERT = 18;
const GREAT_FIELDS = 16;
/** How many of them the patch in hand asks for (those of the great steps only where they stand). */
let FIELDS = SIDE_AT;
/** The same numbers at the place the columns run from, carried on as straight as they lie over the bit in hand: over the cut there, the side at or over it is the nearer. */
const EF = new Float64Array(VERT);
const BIT = new Float64Array(VERT * 4);
/** Room for each cut's outcome, one deeper each time. */
const ROOM = Array.from({ length: 24 }, () => new Float64Array(VERT * 20));
let deep = 0;
/** The part of a piece where its number is at least `cut` (keep 1) or under it (0). */
function snip(A: Float64Array, count: number, field: number, cut: number, keep: number, out: Float64Array): number {
  let n = 0;
  let pa = (count - 1) * VERT;
  let va = A[pa + field] - cut;
  for (let k = 0; k < count; k += 1) {
    const pb = k * VERT;
    const vb = A[pb + field] - cut;
    if (va >= 0 !== vb >= 0) {
      const t = va / (va - vb);
      const o = n * VERT;
      for (let c = 0; c < FIELDS; c += 1) out[o + c] = A[pa + c] + (A[pb + c] - A[pa + c]) * t;
      out[o + field] = cut;
      n += 1;
    }
    if (vb >= 0 === (keep === 1)) {
      const o = n * VERT;
      for (let c = 0; c < FIELDS; c += 1) out[o + c] = A[pb + c];
      n += 1;
    }
    pa = pb;
    va = vb;
  }
  return n;
}
/** What the patch being cut is of, for the pieces it gives. */
const CUT: { flat: boolean; own: number; peak: number; thin: number; lake: number; lakeMore: number; level: number; isLake: boolean; bands: boolean; edges: number; edges2: number; lean2: number; shoreLean2: number; wallLean2: number; great: number; lean: number; shoreLean: number; wallLean: number; piece: number; shaded: number; kind: number; lands: number; waters: number; to: Float32Array; at: number; after: Next } = { flat: false, own: 0, peak: 0, thin: 0, lake: 0, lakeMore: 0, level: 0, isLake: false, bands: false, edges: 0, edges2: -1, lean2: 0, shoreLean2: 0, wallLean2: 0, great: 0, lean: 0, shoreLean: 0, wallLean: 0, piece: 0, shaded: 0, kind: 0, lands: 0, waters: 0, to: NONE, at: 0, after: () => {} };
const KINDS_CUT = 3;
const LANDS = new Uint8Array(8);
const WATERS = new Uint8Array(8);
type Next = (A: Float64Array, count: number) => void;

const lakeKind = (kind: number): number => (GROUND.water && kind !== FAMILY[BIOME.SEA_ICE] ? FAMILY[BIOME.SHELF] : kind);
function give(A: Float64Array, count: number, what: number, which: number): void {
  const { thin, lake, lakeMore, kind, shaded } = CUT;
  if (CUT.at + HEAD + count * CORNER > CUT.to.length) {
    const more = new Float32Array(Math.max(4096, CUT.to.length * 2));
    more.set(CUT.to);
    CUT.to = more;
  }
  const P = CUT.to;
  let o = CUT.at;
  const z = which * thin;
  P[o] = count;
  P[o + 1] = what;
  P[o + 2] = what === 2 ? which : CUT.own;
  P[o + 3] = shaded;
  // (A lake is one ink, whatever kinds of deep and shallow its samples have; ice on it is ice.)
  P[o + 4] = what === 2 && CUT.isLake ? lakeKind(kind) : kind;
  P[o + 5] = what === 2 ? 0 : bedOf(z);
  o += HEAD;
  const lying = CUT.flat;
  const by = CUT.flat || what === 2 || which === 0 ? 1 : standsBy(CUT.peak - z, thin);
  const base = what === 2 ? lake : (which & 1) === 0 ? z - (1 - by) * thin : z - thin;
  const more = CUT.flat ? 0 : what === 2 ? lakeMore : (which & 1) === 0 ? 0 : thin * by;
  for (let k = 0, a = 0; k < count; k += 1, a += VERT, o += CORNER) {
    P[o] = A[a];
    P[o + 1] = A[a + 1];
    P[o + 2] = A[a + 2];
    const land = what === 2 ? CUT.level : A[a + HEIGHT] > 0 ? A[a + HEIGHT] : 0;
    P[o + 3] = land;
    P[o + 4] = lying ? 0 : base - land;
    P[o + 5] = more;
  }
  CUT.at = o;
}
/**
 * How far a sheet stands (0 to 1) whose land hardly comes over its cut, `over` heights at the most round about: a top that only just reaches the next sheet grows out of the one under it. Whole at once,
 * a summit wore a post one cell wide, and a ridge along a cut a fence of them.
 */
const standsBy = (over: number, thin: number): number => smooth(over / (0.4 * thin));
/** Both sides of one cut, the nearer first. */
const inShade: Next = (B, n) => {
  if (!GROUND.great) { CUT.shaded = 1; CUT.after(B, n); return; }
  let lo = 999, hi = -1;
  for (let k = 0; k < n; k += 1) { const v = B[k * VERT + STEEP]; if (v < lo) lo = v; if (v > hi) hi = v; }
  if (lo < SHADE_STEEP && hi > SHADE_STEEP) both(B, n, STEEP, SHADE_STEEP, asSteep, underSteep);
  else if (lo >= SHADE_STEEP) asSteep(B, n);
  else underSteep(B, n);
};
const asSteep: Next = (B, n) => { CUT.shaded = 5; CUT.after(B, n); };
const asSlope: Next = (B, n) => { CUT.shaded = 1; CUT.after(B, n); };
const asLevel: Next = (B, n) => { CUT.shaded = 4; CUT.after(B, n); };
const underSteep: Next = (B, n) => {
  let lo = 999, hi = -1;
  for (let k = 0; k < n; k += 1) { const v = B[k * VERT + STEEP]; if (v < lo) lo = v; if (v > hi) hi = v; }
  if (lo < SHADE_SLOPE && hi > SHADE_SLOPE) both(B, n, STEEP, SHADE_SLOPE, asSlope, asLevel);
  else if (lo >= SHADE_SLOPE) asSlope(B, n);
  else asLevel(B, n);
};
const asPlain: Next = (B, n) => { CUT.shaded = 0; CUT.after(B, n); };
const asHalfLit: Next = (B, n) => { CUT.shaded = 6; CUT.after(B, n); };
const asHalfDark: Next = (B, n) => { CUT.shaded = 7; CUT.after(B, n); };
const underHalf: Next = (B, n) => both(B, n, second ? LIGHT_2 : LIGHT, HALF_DARK - SUNNY, asPlain, asHalfDark);
const inPlain: Next = (B, n) => { if (CUT.bands) both(B, n, second ? LIGHT_2 : LIGHT, HALF_LIT - SUNNY, asHalfLit, underHalf); else asPlain(B, n); };
const inSun: Next = (B, n) => { if (!GROUND.light) inPlain(B, n); else both(B, n, second ? LIGHT_2 : LIGHT, 0, inFull, inPlain); };
function both(A: Float64Array, count: number, field: number, cut: number, over: Next, under: Next): void {
  const high = EF[field] >= cut;
  for (let q = 0; q < 2; q += 1) {
    const is = q === 0 ? high : !high;
    const B = ROOM[deep];
    const n = snip(A, count, field, cut, is ? 1 : 0, B);
    if (n < 3) continue;
    deep += 1;
    if (is) over(B, n);
    else under(B, n);
    deep -= 1;
  }
}
const inFull: Next = (B, n) => { CUT.shaded = 2; CUT.after(B, n); };
/** By the edge of the shade, and what is not in it by the edge of the full sun. */
function shades(A: Float64Array, count: number, next: Next): void {
  if (CUT.edges2 >= 0) { THEN.next = next; next = byOther; }
  if (CUT.edges !== 2) {
    CUT.shaded = CUT.edges === 3 ? 2 : CUT.edges; // (4 and 5: shade on level ground, and on steep.)
    next(A, count);
    return;
  }
  CUT.after = next;
  both(A, count, SHADE, 0, inShade, inSun);
}
/** Each part of it again by the other sun, whose light is kept over the first's (eights). */
let second = false;
const THEN: { next: Next } = { next: () => {} };
const byOther: Next = (B, n) => {
  const first = CUT.shaded;
  const over: Next = (D, m) => { CUT.shaded = first | (CUT.shaded << 3); THEN.next(D, m); };
  if (CUT.edges2 !== 2) { CUT.shaded = CUT.edges2 === 3 ? 2 : CUT.edges2; over(B, n); }
  else { second = true; CUT.after = over; both(B, n, SHADE_2, 0, inShade, inSun); second = false; }
  CUT.after = byOther;
  CUT.shaded = first;
};
/** By its kinds, one parted from the rest at a time. */
function kindsFrom(A: Float64Array, count: number, list: Uint8Array, many: number, one: number, next: Next): void {
  if (one >= many - 1 || one >= KINDS_CUT) {
    CUT.kind = list[one];
    next(A, count);
    return;
  }
  both(A, count, KIND + one, 0, (B, n) => { CUT.kind = list[one]; next(B, n); }, (B, n) => kindsFrom(B, n, list, many, one + 1, next));
}
const stepped2: Next = (A, count) => {
  let wet = false;
  for (let k = 0; k < count; k += 1) if (A[k * VERT + WETS] > BANK_WET) { wet = true; break; }
  if (wet) both(A, count, WETS, BANK_WET, shoreBank, ledges);
  else ledges(A, count);
};
/** A stepped slope: its ledges and the walls between them, the nearer first. */
const ledges: Next = (A, count) => {
  let lo = 99, hi = -99;
  for (let k = 0; k < count; k += 1) {
    const s = A[k * VERT + SIDE_AT];
    if (s < lo) lo = s;
    if (s > hi) hi = s;
  }
  const s0 = pieceAt(lo + 1e-7), s1 = Math.max(s0, pieceAt(hi - 1e-7));
  if (s0 === s1) { giveStep(A, count, s0); return; }
  const many = s1 - s0 + 1, stand = pieceAt(EF[SIDE_AT]) - s0;
  for (let q = 0; q < many; q += 1) {
    const s = s0 + nth(q, many, stand);
    let B = A, n = count;
    if (s > s0) { n = snip(B, n, SIDE_AT, cutOver(s - 1), 1, ROOM[deep]); B = ROOM[deep]; }
    if (n > 2 && s < s1) { n = snip(B, n, SIDE_AT, cutOver(s), 0, ROOM[deep + 1]); B = ROOM[deep + 1]; }
    if (n > 2) giveStep(B, n, s);
  }
};
const RISES = new Float64Array(24);
const UPS = new Float64Array(24);
/** A ledge, or the wall over it. */
function giveStep(A: Float64Array, count: number, k: number): void {
  CUT.piece = k;
  if ((k & 1) === 1) giveWall(A, count, CUT.lean, stepPiece);
  else stepPiece(A, count);
}
const stepPiece: Next = (A, count) => {
  const k = CUT.piece;
  let tall = 0;
  const wall = (k & 1) === 1;
  for (let n = 0, a = 0; n < count; n += 1, a += VERT) {
    RISES[n] = standsOver(k, A[a + SIDE_AT], A[a + UP_BY], A[a + DOWN_BY]);
    if (wall) {
      UPS[n] = upWall(k, A[a + SIDE_AT]);
      tall += ((GREAT / 2) * (A[a + UP_BY] + A[a + DOWN_BY])) / count;
    }
  }
  // (On snow only one that is a cliff: what is left of a step where it runs out lay on the white mountains as brown scraps.)
  giveRisen(A, count, wall && tall > (CUT.kind % BIOMES === BIOME.SNOW ? LOW_ON_SNOW : 0.02) ? tall : 0, CUT.wallLean);
};
const LOW_ON_SNOW = 0.075;
/** The bank along water: what a step lifts there comes down to it in a wall. */
const shoreBank: Next = (A, count) => giveWall(A, count, CUT.shoreLean, shorePiece);
const shorePiece: Next = (A, count) => {
  let tall = 0;
  for (let n = 0, a = 0; n < count; n += 1, a += VERT) {
    const e = standsOver(pieceAt(A[a + SIDE_AT]), A[a + SIDE_AT], A[a + UP_BY], A[a + DOWN_BY]);
    const u = Math.min(1, Math.max(0, (WET - A[a + WETS]) / (WET - BANK_WET)));
    UPS[n] = u;
    RISES[n] = e * u;
    if (e > 0) tall += e / count;
  }
  giveRisen(A, count, tall > 0.02 ? tall : 0, CUT.wallLean);
};
/** A wall: rock and soil are parted by a cut across it, like every other border. */
function giveWall(A: Float64Array, count: number, lean: number, own: Next): void {
  let lo = 9, hi = -9;
  for (let k = 0; k < count; k += 1) { const h = A[k * VERT + HARD]; if (h < lo) lo = h; if (h > hi) hi = h; }
  CUT.wallLean = lean;
  CUT.wallLean2 = own === shorePiece ? CUT.shoreLean2 : CUT.lean2;
  if (lo < IS_ROCK && hi > IS_ROCK) both(A, count, HARD, IS_ROCK, own, own);
  else own(A, count);
}
/** A piece of land each of whose corners stands so much over it (`RISES`); `tall`: it is a wall so high (0: it is ground), and how far up it each corner lies (`UPS`). */
function giveRisen(A: Float64Array, count: number, tall: number, lean: number): void {
  if (CUT.at + HEAD + count * CORNER > CUT.to.length) {
    const more = new Float32Array(Math.max(4096, CUT.to.length * 2));
    more.set(CUT.to);
    CUT.to = more;
  }
  const P = CUT.to;
  let o = CUT.at, hard = 0;
  for (let k = 0, a = 0; k < count; k += 1, a += VERT) hard += A[a + HARD] / count;
  P[o] = count;
  P[o + 1] = tall > 0 ? 3 : 0;
  P[o + 2] = tall > 0 ? CUT.own + (hard > IS_ROCK ? 2 : 0) + (lean + 2) * 4 + CUT.wallLean2 * 32 : CUT.own;
  P[o + 3] = CUT.shaded;
  P[o + 4] = CUT.kind;
  P[o + 5] = tall;
  o += HEAD;
  for (let k = 0, a = 0; k < count; k += 1, a += VERT, o += CORNER) {
    P[o] = A[a];
    P[o + 1] = A[a + 1];
    P[o + 2] = A[a + 2];
    P[o + 3] = A[a + HEIGHT] > 0 ? A[a + HEIGHT] : 0;
    P[o + 4] = RISES[k];
    P[o + 5] = tall > 0 ? UPS[k] : 0;
  }
  CUT.at = o;
}
/** From so hard a ground on a wall is bare rock (or ice): beds, a clean lip; under it soil, a grassed bank. */
const IS_ROCK = 0.45;
/** A piece in bands: `step` apart along a number, or at the cuts of a list. `next` draws each. */
function sheets(A: Float64Array, count: number): void {
  const { thin } = CUT;
  if (CUT.great > 0) { stepped2(A, count); return; }
  if (CUT.flat) { give(A, count, 0, 0); return; }
  let lo = 99, hi = -99;
  for (let k = 0; k < count; k += 1) {
    const h = A[k * VERT + HEIGHT];
    if (h < lo) lo = h;
    if (h > hi) hi = h;
  }
  const s0 = Math.max(0, Math.floor(lo / thin)), s1 = Math.max(0, Math.floor((hi - 1e-7) / thin));
  if (s0 >= s1) { give(A, count, 0, s0); return; }
  if (s1 - s0 > 12) { give(A, count, 0, (s0 + s1) >> 1); return; }
  const stand = Math.floor(EF[HEIGHT] / thin) - s0;
  const many = s1 - s0 + 1;
  for (let q = 0; q < many; q += 1) {
    const s = s0 + nth(q, many, stand);
    let B = A, n = count;
    if (s > s0) { n = snip(B, n, HEIGHT, s * thin, 1, ROOM[deep]); B = ROOM[deep]; }
    if (n > 2 && s < s1) { n = snip(B, n, HEIGHT, (s + 1) * thin, 0, ROOM[deep + 1]); B = ROOM[deep + 1]; }
    if (n > 2) give(B, n, 0, s);
  }
}
/** Whether this world has no ocean: then its water has no depths (paper.ts `poolsOnly`). */
let pools = false;
/** Water by its depth: a sea's by how far down its bed lies, a lake's by how far out from its shore a place is. */
function depths(A: Float64Array, count: number): void {
  if (pools && !CUT.isLake) { give(A, count, 2, inks !== null ? FRESH_TINT : 0); return; }
  const field = CUT.isLake ? POND : HEIGHT;
  const cuts = CUT.isLake ? LAKE_AT : SEA_AT;
  let lo = 999, hi = -999;
  for (let k = 0; k < count; k += 1) {
    const h = A[k * VERT + field];
    if (h < lo) lo = h;
    if (h > hi) hi = h;
  }
  let s0 = 0, s1 = 0, stand = 0;
  for (const c of cuts) {
    if (lo >= c) s0 += 1;
    if (hi > c) s1 += 1;
    if (EF[field] >= c) stand += 1;
  }
  if (s1 < s0) s1 = s0;
  // (The sea's sheets go darker downward; a lake's outward, the first of them the shallow sea's.)
  const tint = (s: number): number => (CUT.isLake ? (s === 0 ? (inks !== null ? FRESH_TINT : 0) : LAKE_TINT + s - 1) : cuts.length - s);
  if (s0 === s1) { give(A, count, 2, tint(s0)); return; }
  const many = s1 - s0 + 1;
  for (let q = 0; q < many; q += 1) {
    const s = s0 + nth(q, many, stand - s0);
    let B = A, n = count;
    if (s > s0) { n = snip(B, n, field, cuts[s - 1], 1, ROOM[deep]); B = ROOM[deep]; }
    if (n > 2 && s < s1) { n = snip(B, n, field, cuts[s], 0, ROOM[deep + 1]); B = ROOM[deep + 1]; }
    if (n > 2) give(B, n, 2, tint(s));
  }
}
const inOwn: Next = (B, n) => { CUT.own = HUE.below ? 0 : 1; sheets(B, n); };
const inCommon: Next = (B, n) => { CUT.own = HUE.below ? 1 : 0; sheets(B, n); };
/** Where a world's own colour goes by height, that is an edge too (it went by whole sheets). */
const hues: Next = (A, count) => { if (hueByHeight) both(A, count, HEIGHT, HUE.at - LIFT, inOwn, inCommon); else { CUT.own = 0; sheets(A, count); } };
const landOf: Next = (A, count) => shades(A, count, hues);
const waterOf: Next = (A, count) => shades(A, count, depths);
const lands: Next = (A, count) => kindsFrom(A, count, LANDS, CUT.lands, 0, landOf);
const waters: Next = (A, count) => kindsFrom(A, count, WATERS, CUT.waters, 0, waterOf);

const SHARES = new Float64Array(8 * 4);
/** One four-cornered bit of a patch: its corners' numbers, `m` of the way from its parent's map to its own; (eu, ev) the place the columns run from, in its sides. */
function bit(b: Net, q: number, step: number, m: number, eu: number, ev: number, mask: number): void {
  const { at, h, up, wet, upWet, over, upOver, lit, upLit, thrown, upThrown, pond, upPond, share, upShare, kinds } = b;
  const Q = BIT;
  const l = 1 - m;
  for (let k = 0; k < 4; k += 1) {
    const c = q + (k === 1 || k === 2 ? step : 0) + (k > 1 ? step * N : 0);
    const o = k * VERT;
    Q[o] = at[c * 3];
    Q[o + 1] = at[c * 3 + 1];
    Q[o + 2] = at[c * 3 + 2];
    Q[o + HEIGHT] = h[c] * m + up[c] * l;
    Q[o + WETS] = wet[c] * m + upWet[c] * l;
    Q[o + SHADE] = over[c] * m + upOver[c] * l;
    Q[o + LIGHT] = lit[c] * m + upLit[c] * l;
    Q[o + STEEP] = b.steep[c] * m + b.upSteep[c] * l;
    Q[o + POND] = pond === null || upPond === null ? 0 : pond[c] * m + upPond[c] * l;
    if (b.two != null) { const { over: v, upOver: w, lit: x, upLit: y } = b.two; Q[o + SHADE_2] = v[c] * m + w[c] * l; Q[o + LIGHT_2] = x[c] * m + y[c] * l; }
    if (FIELDS > SIDE_AT && b.says !== null) for (let n = 0, g = c * SAYS; n < 4; n += 1, g += 1) Q[o + SIDE_AT + n] = (b.says as Float32Array)[g] * m + (b.upSays as Float32Array)[g] * l;
  }
  let wets = 0;
  for (let k = 0; k < 4; k += 1) if (Q[k * VERT + WETS] >= WET) wets += 1;
  // THE KINDS there are in the patch, those of the land and those of the water each by themselves.
  CUT.lands = CUT.waters = 0;
  for (let n = 0; n < kinds.length; n += 1) if ((mask >> n) & 1) {
    if (WATER[kinds[n]] === 1) WATERS[CUT.waters++] = kinds[n];
    else LANDS[CUT.lands++] = kinds[n];
  }
  if (CUT.lands === 0) { LANDS[0] = b.kinds.find((x) => WATER[x] === 0) ?? BIOME.GRASS; CUT.lands = 1; }
  if (CUT.waters === 0) { WATERS[0] = b.kinds.find((x) => WATER[x] === 1) ?? BIOME.SHELF; CUT.waters = 1; }
  const part = (list: Uint8Array, many: number): void => {
    if (many < 2 || share === null || upShare === null) return;
    for (let k = 0; k < 4; k += 1) {
      const c = q + (k === 1 || k === 2 ? step : 0) + (k > 1 ? step * N : 0);
      for (let n = 0; n < many; n += 1) { const s = kinds.indexOf(list[n]); SHARES[n * 4 + k] = share[s][c] * m + upShare[s][c] * l; }
      for (let n = 0; n < many - 1 && n < KINDS_CUT; n += 1) {
        let most = 0;
        for (let r = n + 1; r < many; r += 1) if (SHARES[r * 4 + k] > most) most = SHARES[r * 4 + k];
        Q[k * VERT + KIND + n] = SHARES[n * 4 + k] - most;
      }
    }
  };
  /** Water in the light it lies in. */
  const level = (): void => {
    for (let k = 0; k < 4; k += 1) {
      const c = q + (k === 1 || k === 2 ? step : 0) + (k > 1 ? step * N : 0);
      Q[k * VERT + SHADE] = thrown[c] * m + upThrown[c] * l;
      if (b.two != null) { Q[k * VERT + SHADE_2] = b.two.thrown[c] * m + b.two.upThrown[c] * l; Q[k * VERT + LIGHT_2] = 1 - SUNNY; }
      Q[k * VERT + STEEP] = SHADE_SLOPE + 1;
      Q[k * VERT + LIGHT] = 1 - SUNNY;
    }
  };
  /** ...and land again. */
  const lying = (): void => {
    for (let k = 0; k < 4; k += 1) {
      const c = q + (k === 1 || k === 2 ? step : 0) + (k > 1 ? step * N : 0);
      Q[k * VERT + STEEP] = b.steep[c] * m + b.upSteep[c] * l;
      Q[k * VERT + SHADE] = over[c] * m + upOver[c] * l;
      Q[k * VERT + LIGHT] = lit[c] * m + upLit[c] * l;
      if (b.two != null) { Q[k * VERT + SHADE_2] = b.two.over[c] * m + b.two.upOver[c] * l; Q[k * VERT + LIGHT_2] = b.two.lit[c] * m + b.two.upLit[c] * l; }
    }
  };
  const seen = (): void => {
    for (let c = 3; c < FIELDS; c += 1) EF[c] = Q[c] + (Q[VERT + c] - Q[c] + Q[2 * VERT + c] - Q[3 * VERT + c]) * 0.5 * eu + (Q[3 * VERT + c] - Q[c] + Q[2 * VERT + c] - Q[VERT + c]) * 0.5 * ev;
  };
  deep = 0;
  if (wets === 4) { part(WATERS, CUT.waters); level(); seen(); waters(Q, 4); return; }
  if (wets === 0) { part(LANDS, CUT.lands); seen(); lands(Q, 4); return; }
  for (let side = 0; side < 2; side += 1) {
    seen();
    const w = EF[WETS] >= WET === (side === 0);
    if (w) { part(WATERS, CUT.waters); level(); } else { part(LANDS, CUT.lands); lying(); }
    seen();
    const B = ROOM[23];
    const n = snip(Q, 4, WETS, WET, w ? 1 : 0, B);
    if (n < 3) continue;
    if (w) waters(B, n);
    else lands(B, n);
  }
}

/* ------------------------------------------------------------------ over the land */

/** Where we stand along each face's two axes, as its own places have it (a face turned away: far off on the side that is the nearer). */
const STAND = new Float64Array(12);
/** How many rows less than hidden still counts as seen (`SINKS`, for a list). */
let sinks = 0;
/** ...and how near to it each face lies. */
const FACE_NEAR = new Float64Array(6);
/**
 * The picture's columns all run over the land from ONE place: where a line from the eye straight down the SCREEN meets the land (under us when we look level, behind us when we look down). By that
 * place goes the order; by the place under us, columns at the sides crossed two patches the wrong way round, and walls had teeth.
 */
function standAll(): void {
  const M = CAM;
  const b = M[0] * M[6] + M[1] * M[7] + M[2] * M[8];
  const disc = b * b - (M[0] * M[0] + M[1] * M[1] + M[2] * M[2] - 1);
  const t = b >= 0 ? 0 : disc > 0 ? -b - Math.sqrt(disc) : -b; // (It passes the world by: from where it comes nearest.)
  const x = M[0] + t * M[6], y = M[1] + t * M[7], z = M[2] + t * M[8];
  for (let n = 0; n < 6; n += 1) {
    const f = FACES[n];
    const cn = x * f[0] + y * f[1] + z * f[2], cu = x * f[3] + y * f[4] + z * f[5], cv = x * f[6] + y * f[7] + z * f[8];
    FACE_NEAR[n] = cn;
    STAND[n * 2] = cn > 1e-3 ? cu / cn : cu > 0 ? 1e6 : -1e6;
    STAND[n * 2 + 1] = cn > 1e-3 ? cv / cn : cv > 0 ? 1e6 : -1e6;
  }
}
/**
 * WHICH WAY A COLUMN RUNS OVER A SQUARE OF STEEP LAND. The order by one place holds for land that lies low. A column is a plane through the eye and the way down the screen, and leans, to the picture's sides, when
 * we look down: up a steep hillside there it meets the land the other way round, for the hill rises across it, and by the one place alone whole hillsides were laid in boxes. So the square's own slope is asked:
 * `cu`, `cv` (where we stand, in patches from its middle) are turned round, each by itself, where the column runs over THIS land plainly against them. Off the four corners of its heights.
 */
const TURN = new Float64Array(2);
const NINE = new Float32Array(27);
const NINE_HIGH = new Float32Array(9);
function turned(A: Float32Array, H: Float32Array, N: number, wide: number, mid: number, half: number, cu: number, cv: number): void {
  TURN[0] = cu;
  TURN[1] = cv;
  const M = CAM;
  const k0 = mid - half * N - half, k1 = k0 + 2 * half, k2 = k0 + 2 * half * N, k3 = k2 + 2 * half;
  const hu = (H[k1] + H[k3] - H[k0] - H[k2]) / 2, hv = (H[k2] + H[k3] - H[k0] - H[k1]) / 2;
  const side = (wide * 2 * half) / (N - 1);
  // (Land that rises less than one in four hardly leans a column.)
  if ((hu * hu + hv * hv) * lift * lift < side * side * 0.06) return;
  const o = mid * 3, up = 1 + (H[mid] > 0 ? H[mid] : 0) * lift;
  const X = A[o], Y = A[o + 1], Z = A[o + 2];
  const q1 = k1 * 3, q0 = k0 * 3, q2 = k2 * 3;
  // (The land's two sides there, as it stands: a step along each, and what it rises.)
  const ux = A[q1] - A[q0] + X * hu * lift, uy = A[q1 + 1] - A[q0 + 1] + Y * hu * lift, uz = A[q1 + 2] - A[q0 + 2] + Z * hu * lift;
  const vx = A[q2] - A[q0] + X * hv * lift, vy = A[q2 + 1] - A[q0 + 1] + Y * hv * lift, vz = A[q2 + 2] - A[q0 + 2] + Z * hv * lift;
  const ex = X * up - M[0], ey = Y * up - M[1], ez = Z * up - M[2];
  const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
  const out = nx * X + ny * Y + nz * Z;
  // (Turned away from us: it isn't seen.)
  if ((nx * ex + ny * ey + nz * ez) * out >= 0) return;
  // (The column's plane: how much of it each side crosses; along the column the two cancel.)
  const px1 = M[7] * ez - M[8] * ey, py1 = M[8] * ex - M[6] * ez, pz1 = M[6] * ey - M[7] * ex;
  const cu1 = ux * px1 + uy * py1 + uz * pz1, cv1 = vx * px1 + vy * py1 + vz * pz1;
  let du = cv1, dv = -cu1;
  const tx = ux * du + vx * dv, ty = uy * du + vy * dv, tz = uz * du + vz * dv;
  const fw = ex * M[9] + ey * M[10] + ez * M[11], dn = ex * M[6] + ey * M[7] + ez * M[8];
  if ((tx * M[6] + ty * M[7] + tz * M[8]) * fw - dn * (tx * M[9] + ty * M[10] + tz * M[11]) > 0) { du = -du; dv = -dv; }
  const l = Math.sqrt(du * du + dv * dv);
  // (It comes from where it doesn't go.)
  if (Math.abs(du) > 0.12 * l && du * cu > 0) TURN[0] = -cu;
  if (Math.abs(dv) > 0.12 * l && dv * cv > 0) TURN[1] = -cv;
}
/** Whether a ball about a place can be in the picture at all. */
function inView(x: number, y: number, z: number, r: number): boolean {
  const M = CAM;
  const dx = x - M[0], dy = y - M[1], dz = z - M[2], f = dx * M[9] + dy * M[10] + dz * M[11];
  if (f < -r) return false;
  const a = dx * M[3] + dy * M[4] + dz * M[5], b = dx * M[6] + dy * M[7] + dz * M[8];
  const left = (M[13] + 1) / M[12], right = (W - M[13]) / M[12], upper = (M[14] + 1) / M[12], lower = (HH - M[14]) / M[12];
  // (As tall as land can stand, to every side but the top one: raised, a near hill leans well past where it lies on the ball.)
  const tall = r + TALLEST * lift;
  return a - right * f <= tall * Math.sqrt(1 + right * right) && -a - left * f <= tall * Math.sqrt(1 + left * left) && -b - upper * f <= r * Math.sqrt(1 + upper * upper) && b - lower * f <= tall * Math.sqrt(1 + lower * lower);
}

/** The tiles drawn in the last picture (whose shadows are wanted), and those whose nets will soon be. */
const DRAWN: Tile[] = [];
const SOON: Tile[] = [];
/** (Only the cutting counts: the drawing between two nets is no part of it.) */
const timeLeft = (): boolean => COUNT.bakeMs + (cutting === cutting ? C.now() - cutting : 0) < C.ms;
/** When the net in hand was begun (NaN: none is). */
let cutting = NaN;

/** How far off the nearest of a tile lies, or -1 where none of it can be in the picture. */
function offOf(t: Tile): number {
  const f = FACES[t.face];
  const a = t.a0 + t.side / 2, c = t.b0 + t.side / 2, l0 = 1 / Math.sqrt(1 + a * a + c * c);
  const x = (f[0] + a * f[3] + c * f[6]) * l0, y = (f[1] + a * f[4] + c * f[7]) * l0, z = (f[2] + a * f[5] + c * f[8]) * l0;
  const r = t.side * 0.78 * l0 + 1e-6;
  if (t.level > 0 && !inView(x, y, z, r)) return -1;
  const M = CAM;
  const d = Math.sqrt((x - M[0]) ** 2 + (y - M[1]) ** 2 + (z - M[2]) ** 2);
  return d - r > dMost ? -1 : d > r ? d - r : 0;
}
function visit(t: Tile): void {
  const off = offOf(t);
  if (off < 0) return;
  const a = t.a0 + t.side / 2, c = t.b0 + t.side / 2;
  t.used = V.frame;
  const want = tL[far(off)] - t.level;
  // (Where only the steps or the dunes ask for this map, no finer one is on its way: asked for ahead all the same, the four under each filled the world's store and drove out what was in use.)
  if (want < SOONER - MOVE.ahead || (want < 1 && tOwn[far(off)] - t.level < SOONER - MOVE.ahead) || t.level >= MOST_LEVEL - 1) {
    DRAWN.push(t);
    tile(netOf(t), -1);
    return;
  }
  for (let q = 0; q < 4; q += 1) {
    const k = t.children[q];
    // (All four are kept while one is looked at: let go, the one just out of view was missing when the view came back to it.)
    if (k !== null && !k.asked) k.used = V.frame;
    else finest(V.wt, t.face, t.a0 + (((q & 1) + 0.5) * t.side) / 2, t.b0 + (((q >> 1) + 0.5) * t.side) / 2, t.level + 1, V.frame);
  }
  if (want < 1) {
    for (const k of t.children) {
      if (k === null || k.asked) continue;
      // (Cut already, and soon to be drawn: kept.)
      if (has(k)) (k.sheet as Sheet).net!.used = V.frame;
      else if (offOf(k) >= 0) SOON.push(k);
    }
    DRAWN.push(t);
    tile(netOf(t), -1);
    return;
  }
  // Each quarter by its own tile; where that isn't there yet, or there is no time left to cut it, that quarter alone by this one's land, one picture more.
  let e0 = STAND[t.face * 2] - a > 0 ? 1 : 0, e1 = STAND[t.face * 2 + 1] - c > 0 ? 1 : 0;
  if (!above) {
    // (By the tile's own samples at its corners and its middle: it may have no net.)
    const f = FACES[t.face], H = t.height, e = TILE - 1;
    for (let k = 0; k < 9; k += 1) {
      const i = k % 3, j = (k / 3) | 0, p = t.a0 + (i / 2) * t.side, q = t.b0 + (j / 2) * t.side, l = 1 / Math.sqrt(1 + p * p + q * q);
      NINE[k * 3] = (f[0] + p * f[3] + q * f[6]) * l;
      NINE[k * 3 + 1] = (f[1] + p * f[4] + q * f[7]) * l;
      NINE[k * 3 + 2] = (f[2] + p * f[5] + q * f[8]) * l;
      NINE_HIGH[k] = H[((j * e) / 2) * TILE + (i * e) / 2];
    }
    turned(NINE, NINE_HIGH, 3, t.side, 4, 1, STAND[t.face * 2] - a, STAND[t.face * 2 + 1] - c);
    e0 = TURN[0] > 0 ? 1 : 0;
    e1 = TURN[1] > 0 ? 1 : 0;
  }
  let own = false;
  for (let n = 0; n < 4; n += 1) {
    const q = ((n & 1) ^ e0) + (((n >> 1) ^ e1) << 1);
    const k = t.children[q];
    if (k !== null && !k.asked && (has(k) || k.before !== undefined || offOf(k) < 0 || (timeLeft() && mapsReady(k)))) { visit(k); continue; }
    COUNT.late += 1;
    if (!own) { own = true; DRAWN.push(t); }
    tile(netOf(t), q);
  }
}
/** Finer tiles are asked for this much of a level before they are wanted. */
const SOONER = 0.55;

/** Whether a square of a tile (its middle place, half as wide as `rr`, its highest) can't be seen: aside, under the foot, or behind what is drawn. */
function hidden(A: Float32Array, mid: number, rr: number, high: number): boolean {
  const M = CAM;
  const X = A[mid], Y = A[mid + 1], Z = A[mid + 2], x = X - M[0], y = Y - M[1], z = Z - M[2];
  const fw = x * M[9] + y * M[10] + z * M[11];
  const e = (high > 0 ? high : 0) * lift;
  // (Where it lies on the ball and where it stands, raised: it is only aside if both are, and what may hide it is looked for from the one to the other.)
  const tf = fw + e * (X * M[9] + Y * M[10] + Z * M[11]);
  if (fw < -rr && tf < -rr) return true;
  const rt = x * M[3] + y * M[4] + z * M[5];
  const rr2 = rt + e * (X * M[3] + Y * M[4] + Z * M[5]);
  const left = (M[13] + 1) / M[12], right = (W - M[13]) / M[12];
  if ((rt > right * fw + rr * 1.5 && rr2 > right * tf + rr * 1.5) || (-rt > left * fw + rr * 1.5 && -rr2 > left * tf + rr * 1.5)) return true;
  // (Past the horizon: behind the ball itself. At the picture's foot nothing nearer is laid yet that would hide it.)
  const seen = horizon + rr + (above ? 0 : Math.sqrt(2 * e));
  if (x * x + y * y + z * z > seen * seen) return true;
  if (above) return false;
  if (tf <= rr * 1.01 || fw <= rr * 1.01) return false;
  const tw = x * M[6] + y * M[7] + z * M[8] + e * (X * M[6] + Y * M[7] + Z * M[8]) - rr;
  const n1 = tw / (tf - rr), n2 = tw / (tf + rr);
  const top = (n1 < n2 ? n1 : n2) * M[12] + M[14];
  if (top > HH) return true;
  const s1 = (rt / fw) * M[12] + M[13], s2 = (rr2 / tf) * M[12] + M[13], pad = ((rr * 1.2) / ((tf < fw ? tf : fw) - rr)) * M[12] + 1;
  const l0 = (s1 < s2 ? s1 : s2) - pad, q0 = (s1 < s2 ? s2 : s1) + pad;
  const l = l0 < 0 ? 0 : l0 | 0, q1 = q0 >= W ? W - 1 : q0 | 0;
  for (let q = l; q <= q1; q += 1) if (reach[q] + sinks >= top) return false;
  return true;
}
/** Where we stand on a tile, in its patches; and, far from it, from which side all of it is looked at. */
function standOn(b: Net): void {
  if (b.at0 === STAMP.is) return;
  b.at0 = STAMP.is;
  b.used = V.frame;
  const { t } = b;
  turned(b.at, b.h, N, t.side, NN >> 1, N >> 1, ((STAND[t.face * 2] - t.a0) / t.side) * S - S / 2, ((STAND[t.face * 2 + 1] - t.b0) / t.side) * S - S / 2);
  b.cu = TURN[0] + S / 2;
  b.cv = TURN[1] + S / 2;
  b.turn = Math.abs(b.cu - 8) + Math.abs(b.cv - 8) > 120 ? ((Math.atan2(b.cv - 8, b.cu - 8) + 3.2) * 10.18) | 0 : -1;
}
/** How far off a place of a net lies, in levels past its own: under nought, its parent's land is the finest wanted there. */
function past(b: Net, k: number): number {
  const M = CAM, A = b.at;
  const x = A[k * 3] - M[0], y = A[k * 3 + 1] - M[1], z = A[k * 3 + 2] - M[2];
  return tL[far(Math.sqrt(x * x + y * y + z * z))] - b.t.level;
}
/**
 * A tile's patches, sixteen at a time. A tile reaches from near to far: where its far side lies farther off than its own map is for, the parent's patches are laid there, and past those the parent's
 * parent's. `quarter`: only that one of its four. (Drawn from its own to its end, land that had been a part of the way between two coarser maps stood on the finer of them in one picture: a lake changed its tones along a tile's side.)
 */
function tile(b: Net, quarter: number): void {
  COUNT.tiles += 1;
  standOn(b);
  const { t, at, cu, cv } = b;
  const r = (t.side / S) * 0.75;
  for (let bj = 0; bj < 4; bj += 1) {
    const J = nth(bj, 4, cv / 4);
    for (let bi = 0; bi < 4; bi += 1) {
      const I = nth(bi, 4, cu / 4);
      if (quarter >= 0 && ((I >> 1) !== (quarter & 1) || (J >> 1) !== quarter >> 1)) continue;
      const mid = (J * 8 + 4) * N + I * 8 + 4;
      if (hidden(at, mid * 3, r * 4, b.bTop[J * 4 + I])) continue;
      if (t.parent !== null && past(b, mid) < 0) {
        const o = netOf(t.parent);
        standOn(o);
        const jj = (t.j & 1) * 4 + J, ii = (t.i & 1) * 4 + I;
        if (o.t.parent !== null && past(o, (jj * 4 + 2) * N + ii * 4 + 2) < 0) {
          const g = netOf(o.t.parent);
          standOn(g);
          const j = (o.t.j & 1) * 8 + jj, i = (o.t.i & 1) * 8 + ii, p = j * S + i;
          patch(g, p, j * 2 * N + i * 2, 2, g.low[p], g.top[p], (g.cu - i) * 2, (g.cv - j) * 2);
        } else {
          let cu1 = o.cu, cv1 = o.cv;
          if (!above) {
            turned(o.at, o.h, N, o.t.side, (jj * 4 + 2) * N + ii * 4 + 2, 2, cu1 - ii * 2 - 1, cv1 - jj * 2 - 1);
            cu1 = TURN[0] + ii * 2 + 1;
            cv1 = TURN[1] + jj * 2 + 1;
          }
          four(o, jj, ii, r * 2, cu1, cv1);
        }
        continue;
      }
      if (asOne(b.bOne[J * 4 + I], b.bBend[J * 4 + I], at, mid) && !rim(at, mid * 3, r * 4) && patch(b, J * 4 * S + I * 4, J * 8 * N + I * 8, 8, b.bLow[J * 4 + I], b.bTop[J * 4 + I], 0, 0)) continue;
      // (Sixteen patches by their own slope.)
      let cu1 = cu, cv1 = cv;
      if (!above) {
        turned(at, b.h, N, t.side, mid, 4, cu - I * 4 - 2, cv - J * 4 - 2);
        cu1 = TURN[0] + I * 4 + 2;
        cv1 = TURN[1] + J * 4 + 2;
      }
      for (let gj = 0; gj < 2; gj += 1) {
        const jj = J * 2 + nth(gj, 2, cv1 / 2 - J * 2);
        for (let gi = 0; gi < 2; gi += 1) four(b, jj, I * 2 + nth(gi, 2, cu1 / 2 - I * 2), r, cu1, cv1);
      }
    }
  }
}
/** Whether patches alike in kind and light are laid as one piece: seen from above always; where sheets stand only on level land; else as long as the land bends under a cell off it. */
function asOne(one: number, bend: number, A: Float32Array, mid: number): boolean {
  if (one === 0 || above) return one > 0;
  if (stepped()) return one > 1;
  const x = A[mid * 3] - CAM[0], y = A[mid * 3 + 1] - CAM[1], z = A[mid * 3 + 2] - CAM[2];
  return bend * tTall[far(Math.sqrt(x * x + y * y + z * z))] < FLAT_ENOUGH;
}
const FLAT_ENOUGH = 0.6;
/** Four patches of a net, `r` half a patch's width. */
/** Whether a square lies over the world's rim: laid as one flat piece there, its far half folded back over the near one, a black notch in the day side. */
function rim(A: Float32Array, mid: number, rr: number): boolean {
  const x = A[mid] - CAM[0], y = A[mid + 1] - CAM[1], z = A[mid + 2] - CAM[2], reach = horizon - rr;
  return reach < 0 || x * x + y * y + z * z > reach * reach;
}
/** Whether a patch's middle lies past the rim. */
function overRim(A: Float32Array, mid: number): boolean {
  const x = A[mid] - CAM[0], y = A[mid + 1] - CAM[1], z = A[mid + 2] - CAM[2];
  return x * x + y * y + z * z > horizon * horizon;
}
function four(b: Net, jj: number, ii: number, r: number, cu: number, cv: number): void {
  const { at } = b;
  const g = (jj * S) / 2 + ii;
  if (hidden(at, ((jj * 4 + 2) * N + ii * 4 + 2) * 3, r * 2, b.gTop[g])) return;
  if (asOne(b.gOne[g], b.gBend[g], at, (jj * 4 + 2) * N + ii * 4 + 2) && !rim(at, ((jj * 4 + 2) * N + ii * 4 + 2) * 3, r * 2) && patch(b, jj * 2 * S + ii * 2, jj * 4 * N + ii * 4, 4, b.gLow[g], b.gTop[g], 0, 0)) return;
  for (let pj = 0; pj < 2; pj += 1) {
    const j = jj * 2 + nth(pj, 2, cv - jj * 2);
    for (let pi = 0; pi < 2; pi += 1) {
      const i = ii * 2 + nth(pi, 2, cu - ii * 2);
      const p = j * S + i;
      // (From above nothing hides a patch, and one just past the picture's side is soon found to be.)
      if (above ? overRim(at, ((j * 2 + 1) * N + i * 2 + 1) * 3) : hidden(at, ((j * 2 + 1) * N + i * 2 + 1) * 3, r, b.top[p])) continue;
      patch(b, p, j * 2 * N + i * 2, 2, b.low[p], b.top[p], (cu - i) * 2, (cv - j) * 2);
    }
  }
}
/** One patch, or four or sixteen that are one (`wide` 4, 8: drawn if it is one flat piece, else false). cu, cv: where we stand, in its halves. */
function patch(b: Net, p: number, k: number, wide: number, low: number, top: number, cu: number, cv: number): boolean {
  NOTE.patch = true;
  const M = CAM;
  const A = b.at;
  const mid = (k + (wide >> 1) * N + (wide >> 1)) * 3;
  const X = A[mid], Y = A[mid + 1], Z = A[mid + 2], x = X - M[0], y = Y - M[1], z = Z - M[2];
  const off = Math.sqrt(x * x + y * y + z * z);
  const n = far(off);
  const { t } = b;
  // (Come late, it is its parent's land to begin with, and goes over to its own: a whole quarter of a tile was another in one picture.)
  let mq = glide(n, t.level);
  if (b.born >= 0 && mq > 0) { const been = (V.clock - b.born) / COMES_IN; if (been >= 1 || been < 0) b.born = -1; else mq = Math.min(mq, (8 * smooth(been) + 0.5) | 0); }
  const m = mq / 8;
  // THE STEP here: so many rows tall, or so far apart on the ground where a height can't be seen; the thinner of two, and how far its new sheets have risen.
  const how = b.how[p];
  const broad = b.broad[p] * m + b.upBroad[p] * (1 - m);
  // (Where no sheet stands the land is not cut by height at all.)
  const stand = above ? 0 : tStand[n], flat = stand <= 0;
  PATCH.stand = stand;
  let L = -2.01;
  if (!flat && (how !== 1 || b.lake[p] > 0)) {
    const st = SET.rows / (1 / (broad * tLong[n]) + tTall[n]);
    L = Math.min(-2.01, 0.5 * Math.log2(floor2 + st * st));
  }
  const whole = Math.floor(L);
  // (Seen from above no step stands: it is cut only where a tone changes, and lies as high as the land. Four times fewer pieces, and the same picture.)
  const thin = flat ? SMOOTH : POWER[whole + 20];
  const rise = flat ? 0 : smooth((0.9 - (L - whole)) * 1.25);
  const mask = b.mask[p];
  const mu = X * V.Px + Y * V.Py + Z * V.Pz;
  const bin = ((mu - C.airLow) / (1 - C.airLow)) * (C.light.length - 1);
  const part = tPart[n] < 0 ? -tPart[n] : tPart[n] * C.light[bin <= 0 ? 0 : bin >= C.light.length - 1 ? C.light.length - 1 : (bin + 0.5) | 0];
  PATCH.haze = part <= 0.004 ? 0 : (part * 80 + 0.5) | 0;
  const fw = x * M[9] + y * M[10] + z * M[11];
  if (PATCH.haze > 3) {
    const gi = ((((x * M[3] + y * M[4] + z * M[5]) / (fw > 1e-7 ? fw : 1e-7)) * M[12] + M[13]) / V.SN) | 0;
    PATCH.gi = gi < 0 ? 0 : gi >= V.GW ? V.GW - 1 : gi;
  } else PATCH.gi = 0;
  PATCH.sun = hueSun !== hueSun && mu - t.side * 0.5 * (wide / (N - 1)) * 1.5 > dayFrom ? 1 : 0;
  PATCH.moon = b.byMoon;
  PATCH.tone = Math.round((b.tone[p] * m + b.upTone[p] * (1 - m)) * 8);
  PATCH.bare = STRATA.on && !V.told ? smooth((broad - BARE_FROM) / (BARE_FULL - BARE_FROM)) : 0;
  // (By how deep in the picture it lies, not how far off: toward the corners a wall stands taller than in the middle.)
  PATCH.thin = thin;
  PATCH.tall = fw > off * 0.3 ? (tTall[n] * off) / fw : tTall[n] * 3.3;
  // (A LAKE lies as high as the sheet of land its shore is of, and rises with it: a hair higher or lower, and it stood over its own shore, or in a pit with a fence of posts.)
  const peak = b.peak[p] * m + b.upPeak[p] * (1 - m);
  const level = Math.round((b.lake[p] * m + b.upLake[p] * (1 - m)) * 64) / 64;
  // (...and where none stands, at its own height; between the two, some of each.)
  const pool = flat ? 0 : Math.floor(level / thin + 1e-4);
  const lake = flat ? level : (pool & 1) === 0 ? pool * thin : (pool - 1) * thin;
  const lakeMore = (pool & 1) === 0 ? 0 : thin;
  const great = b.great[p];
  PATCH.near = Math.round(tNear[n] * 8) / 8;
  PATCH.great = great > 0 ? Math.max(1e-6, tGreat[n]) : 0;
  // (Whole here and past its far side: no corner of it need ask how far off it lies.)
  PATCH.whole = PATCH.great === 1 && tGreat[Math.min(TAB, far(off + t.side * (wide / (N - 1))) + 1)] === 1;
  if (b.edges[p] !== 2 && (b.two == null || b.two.edges[p] !== 2) && how !== 0 && great < 2 && (mask & (mask - 1)) === 0) {
    // (Nothing in it: one piece.)
    const s0 = flat || low < 0 ? 0 : (low / thin) | 0;
    let tint = -1;
    if (how === 2) { if ((flat || s0 === (top < 0 ? 0 : (top / thin) | 0)) && ownByHeight(low) === ownByHeight(top)) tint = ownByHeight(low); }
    else if (b.lake[p] === 0) { if (pools || low >= SEA_AT[3]) tint = pools && inks !== null ? FRESH_TINT : 0; else for (let c = 0; c < 4; c += 1) if (low >= (c === 3 ? -99 : SEA_AT[2 - c]) && top < SEA_AT[3 - c]) tint = c + 1; }
    if (tint >= 0) {
      cFlat += 1;
      const odd = !flat && how === 2 && (s0 & 1) === 1;
      const by = flat || how === 1 || s0 === 0 ? 1 : standsBy(peak - s0 * thin, thin);
      const base = how === 1 ? lake : odd ? (s0 - 1) * thin : (s0 - 1 + by) * thin;
      for (let q = 0; q < 4; q += 1) {
        const c = (k + (q === 1 || q === 2 ? wide : 0) + (q > 1 ? wide * N : 0)) * 3;
        const o = q * CORNER;
        PT[o] = A[c];
        PT[o + 1] = A[c + 1];
        PT[o + 2] = A[c + 2];
        const land = how === 1 ? level : landAt(b, c / 3, m);
        PT[o + 3] = land;
        PT[o + 4] = great === 1 ? risenAt(b, c / 3, m) : flat ? 0 : base - land;
        PT[o + 5] = odd ? thin * by : how === 1 ? lakeMore : 0;
      }
      piece(PT, 0, 4, rise, how === 1 ? 2 : 0, how === 1 && b.lake[p] > 0 ? lakeKind(b.kinds[31 - Math.clz32(mask)]) : b.kinds[31 - Math.clz32(mask)], tint, sideAt(b.edges[p], how) | (b.two == null ? 0 : sideAt(b.two.edges[p], how) << 3), bedOf(s0 * thin));
      return true;
    }
  }
  if (wide > 2) return false;
  cSnipped += 1;
  // CUT, unless it is kept as it is wanted: by the map, the step, and from which side we look (its order).
  const turn = Math.abs(cu) < 6 && Math.abs(cv) < 6 ? (cu | 0) * 13 + (cv | 0) + 200 : b.turn >= 0 ? b.turn : ((Math.atan2(cv, cu) + 3.2) * 10.18) | 0;
  const key = mq | ((flat ? 0 : whole + 20) << 5) | (turn << 10);
  FIELDS = b.two != null ? VERT : great > 0 ? GREAT_FIELDS : SIDE_AT;
  if (b.key[p] !== key) {
    cCut += 1;
    if (b.fill > POOL_MOST) {
      // (Its store is full of cuts gone by: emptied.)
      b.key.fill(-1);
      b.fill = 0;
    }
    CUT.to = b.pool;
    CUT.at = b.fill;
    CUT.thin = thin;
    CUT.flat = flat;
    CUT.peak = peak;
    CUT.lake = lake;
    CUT.lakeMore = lakeMore;
    CUT.level = level;
    CUT.isLake = b.lake[p] > 0;
    CUT.edges = b.edges[p];
    CUT.bands = banded(b.t);
    CUT.edges2 = b.two == null ? -1 : b.two.edges[p];
    CUT.great = great;
    CUT.lean = great > 1 ? b.lean[p] : 0;
    CUT.lean2 = great > 1 && b.two != null ? b.two.lean[p] + 3 : 0;
    CUT.shoreLean2 = great > 1 && b.two != null ? b.two.shoreLean[p] + 3 : 0;
    CUT.shoreLean = great > 1 ? b.shoreLean[p] : 0;
    // (From above the patches are finer: each is cut whole.)
    if (above || (how !== 0 && b.bend[p] < (great > 1 ? 0.02 : SET.straight * thin))) bit(b, k, 2, m, cu / 2, cv / 2, mask);
    else for (let yn = 0; yn < 2; yn += 1) for (let xn = 0; xn < 2; xn += 1) {
      const y1 = nth(yn, 2, cv), x1 = nth(xn, 2, cu);
      bit(b, k + y1 * N + x1, 1, m, cu - x1, cv - y1, mask);
    }
    joinFour(b.fill);
    b.pool = CUT.to;
    b.key[p] = key;
    b.off[p] = b.fill;
    b.len[p] = CUT.at - b.fill;
    b.fill = CUT.at;
  }
  const P = b.pool;
  for (let o = b.off[p], end = o + b.len[p]; o < end;) {
    const count = P[o];
    piece(P, o + HEAD, count, rise, P[o + 1], P[o + 4], P[o + 2], P[o + 3], P[o + 5]);
    o += HEAD + count * CORNER;
  }
  return true;
}
const sideAt = (edge: number, how: number): number => (edge === 3 ? (how === 1 ? 0 : 2) : edge);
/** Four quarters of a patch that came out as four whole pieces alike are one: the edge that might have crossed it doesn't. */
function joinFour(from: number): void {
  const P = CUT.to;
  const each = HEAD + 4 * CORNER;
  if (CUT.at - from !== 4 * each) return;
  for (let n = 0; n < 4; n += 1) {
    if (P[from + n * each] !== 4) return;
    for (let k = 1; k < HEAD; k += 1) if (P[from + n * each + k] !== P[from + k]) return;
    if (!above && P[from + n * each + HEAD + 3] + P[from + n * each + HEAD + 4] !== P[from + HEAD + 3] + P[from + HEAD + 4]) return;
  }
  // (Each quarter's own outer corner: the one farthest from where all four meet, which they share.)
  const C1 = from + HEAD;
  let sx = 0, sy = 0, sz = 0;
  for (let n = 0; n < 4; n += 1) for (let k = 0; k < 4; k += 1) { const o = C1 + n * each + k * CORNER; sx += P[o] / 16; sy += P[o + 1] / 16; sz += P[o + 2] / 16; }
  const out = JOIN;
  for (let n = 0; n < 4; n += 1) {
    let best = -1, at = 0;
    for (let k = 0; k < 4; k += 1) { const o = C1 + n * each + k * CORNER; const d = (P[o] - sx) ** 2 + (P[o + 1] - sy) ** 2 + (P[o + 2] - sz) ** 2; if (d > best) { best = d; at = o; } }
    for (let c = 0; c < CORNER; c += 1) out[n * CORNER + c] = P[at + c];
  }
  // (They were given nearest first; round it they go one, its two neighbours, the last.)
  let across = 1, most = -1;
  for (let n = 1; n < 4; n += 1) { const d = (out[n * CORNER] - out[0]) ** 2 + (out[n * CORNER + 1] - out[1]) ** 2 + (out[n * CORNER + 2] - out[2]) ** 2; if (d > most) { most = d; across = n; } }
  const order = [0, across === 1 ? 2 : 1, across, across === 3 ? 2 : 3];
  for (let n = 0; n < 4; n += 1) for (let c = 0; c < CORNER; c += 1) P[C1 + n * CORNER + c] = out[order[n] * CORNER + c];
  CUT.at = from + each;
}
const JOIN = new Float32Array(CORNER * 4);
const POOL_MOST = 40000;
/** Land that is not cut in sheets is one piece to a patch if it bends no more than a sheet so thick would show (heights). */
const SMOOTH = 0.25;
const landAt = (b: Net, c: number, m: number): number => {
  const h = b.h[c] * m + b.up[c] * (1 - m);
  return h > 0 ? h : 0;
};
/** How much higher a step's ledge stands than its land at a place of a net. */
function risenAt(b: Net, c: number, m: number): number {
  const A = b.says as Float32Array, B = b.upSays as Float32Array, o = c * SAYS, l = 1 - m;
  const side = A[o] * m + B[o] * l;
  return standsOver(pieceAt(side), side, A[o + 1] * m + B[o + 1] * l, A[o + 2] * m + B[o + 2] * l);
}

/* ------------------------------------------------------------------ a picture */

/**
 * ON THE MOVE a coarser cut is enough: by how fast the ground goes by (how many times its own height over the land the eye goes in a second) the maps are read up to FAST of a level coarser, and as it slows they glide
 * back to the finer ones. It comes and goes over SETTLES seconds, never at once.
 */
const FAST = 0.5;
const FLOW_FROM = 0.35;
const FLOW_WHOLE = 1.3;
const SETTLES = 0.35;
/** Coming down, the finer tiles are asked for so much sooner (seconds ahead of when they are wanted), up to AHEAD_MOST of a level. */
const AHEAD = 0.3;
const AHEAD_MOST = 0.45;
const MOVE = { x: 0, y: 0, z: 0, high: 0, clock: NaN, by: 0, ahead: 0, wt: null as WorldTiles | null };
export const moving = (): number => MOVE.by;
function howFast(high: number): void {
  const dt = V.clock - MOVE.clock;
  const flow = Math.sqrt((CAM[0] - MOVE.x) ** 2 + (CAM[1] - MOVE.y) ** 2 + (CAM[2] - MOVE.z) ** 2) / (Math.max(1e-6, high) * dt);
  if (MOVE.wt !== V.wt || !(dt >= 0) || dt > 0.6) MOVE.by = MOVE.ahead = 0;
  else if (dt > 0) {
    MOVE.by += (FAST * smooth((flow - FLOW_FROM) / (FLOW_WHOLE - FLOW_FROM)) - MOVE.by) * (1 - Math.exp(-dt / SETTLES));
    if (MOVE.by < 0.004) MOVE.by = 0;
    const down = Math.log2(Math.max(1e-6, MOVE.high) / Math.max(1e-6, high)) / dt;
    MOVE.ahead = down <= 0 ? 0 : Math.min(AHEAD_MOST, down * AHEAD);
  }
  MOVE.x = CAM[0];
  MOVE.y = CAM[1];
  MOVE.z = CAM[2];
  MOVE.high = high;
  MOVE.clock = V.clock;
  MOVE.wt = V.wt;
}
/** Before a picture's samples are read for the ground: whose kinds are whose, the shadows of what was drawn last, and what lies just past the picture's edges asked for. */
export function netAhead(v: PaperView, c: NetView, bakeMs: number): void {
  V = v;
  C = c;
  inks = GROUND.inks && !v.told ? inksOf(v.world, v.pal, TONES, c.heat) : null;
  SETTLE.on = GROUND.inks;
  familiesOf(v.pal, v.world, v.told, GROUND.water, inks);
  pools = GROUND.water && poolsOnly(v.world);
  STAMP.is += 1;
  SETTLE.is = STAMP.is;
  hourIn();
  helped(bakeMs);
  if (SETTLE.on && bakeMs > 0 && !HELP.on) listSome(v.wt, bakeMs >= 1e5 ? Infinity : LIST_MS, c.now);
  INK.fill(0);
  hueFor(v.world);
  const hue = hueOf(v.world);
  hueSun = NaN;
  if (!HUE.by && hue.look !== 'not') {
    // (By its sun: where its share is a half; all over: from the lowest sun there is.)
    const one = shareAt(hue, 0, 1) > 0.5;
    let lo = -1, hi = 1;
    if (shareAt(hue, 0, -1) > 0.5 === one) hueSun = one ? -2 : NaN;
    else {
      for (let n = 0; n < 20; n += 1) { const m = (lo + hi) / 2; if (shareAt(hue, 0, m) > 0.5 === one) hi = m; else lo = m; }
      hueSun = hi;
    }
    hueUp = one;
  }
  // (With an ink to each thing no land is in its world's own colour: what lives goes by its sun, and stone leans to it.)
  if (inks !== null) hueSun = NaN;
  hueByHeight = HUE.by && inks === null;
  for (let k = 0; k < 256; k += 1) { DRAWN_AS[k << 1] = LIKE[k]; DRAWN_AS[(k << 1) | 1] = LIKE[k < BIOMES && WATER[k] === 0 ? k + BIOMES : k]; }
  if (HELP.on) { if (bakeMs > 0) tellHelper(); }
  else if (bakeMs > 0 && DRAWN.length > 0 && DRAWN_OF.wt === v.wt) {
    const seen = new Set<Tile>();
    for (const t of DRAWN) for (let q: Tile | null = t, n = 0; q !== null && n < 3; q = q.parent, n += 1) seen.add(q);
    castAll(v.wt, [...seen], CAST_MS, c.now);
  }
}
/** Where there is no helper thread the world's list is made here, so much of it a picture (milliseconds). */
const LIST_MS = 1.5;
const DRAWN_OF: { wt: WorldTiles | null } = { wt: null };

/** The camera, in the world's frame. */
function camIn(out: Float64Array, { CE, M, focal, cx, cy }: NetView): void {
  for (let o = 0; o < 12; o += 3) {
    out[o] = M[0] * CE[o] + M[1] * CE[o + 1] + M[2] * CE[o + 2];
    out[o + 1] = M[3] * CE[o] + M[4] * CE[o + 1] + M[5] * CE[o + 2];
    out[o + 2] = M[6] * CE[o] + M[7] * CE[o + 1] + M[8] * CE[o + 2];
  }
  out[12] = focal;
  out[13] = cx - 0.5;
  out[14] = cy - 0.5;
}

/** Draw the ground over the engine's sky. */
export function netDraw(v: PaperView, c: NetView): void {
  V = v;
  C = c;
  W = v.width;
  HH = v.height;
  px = v.pixels;
  lift = c.lift;
  const began = c.now();
  cPieces = cBehind = cFlat = cSnipped = cCut = cMissed = 0;
  COUNT.tiles = COUNT.baked = COUNT.bakeMs = COUNT.late = COUNT.gliding = COUNT.laid = COUNT.old = 0;
  if (rowOf.length < W) {
    rowOf = new Int32Array(W);
    foot = new Float32Array(W);
    gapEnd = new Int32Array(W);
    gapTop = new Int32Array(W);
    waiting = new Uint8Array(W);
    nextEnd = new Int32Array(W * WAITING);
    nextTop = new Int32Array(W * WAITING);
    nextFoot = new Float32Array(W * WAITING);
    gapFooting = new Uint8Array(W);
    gapFoot = new Float32Array(W);
    gapHigh = new Float32Array(W);
    gapWall = new Int32Array(W);
    gapOver = new Float32Array(W);
    gapTall = new Float32Array(W);
    gapInk = new Int32Array(W);
    gapStand = new Float32Array(W);
    gapSheet = new Int32Array(W);
    reach = new Int32Array(W);
    TOP = new Float64Array(W);
    LOW = new Float64Array(W);
  }
  if (wallMap.length < W * HH) wallMap = new Uint8Array(W * HH);
  walls = 0;
  if (LAID.on) {
    if (LAID.what.length < W * HH) {
      LAID.what = new Uint8Array(W * HH);
      LAID.high = new Float32Array(W * HH);
    }
    LAID.what.fill(255);
    laidWhat = LAID.what;
    laidHigh = LAID.high;
  }
  laid = LAID.on;
  const { D } = c;
  camIn(CAM, c);
  hourIn();
  const list = NOTE.on ? null : laidFrom();
  sinks = NOTE.on ? SINKS : 0;
  // (Not by the small pictures that warm the code up out of sight: they are nowhere near.)
  if (c.ms > 0) howFast(D - 1);
  MEMO2.fill(0);
  LAKE.by = smooth((0.1 - (D - 1)) / 0.07);
  floor2 = (SET.floor * reliefOf(v.world)) ** 2;
  near = Math.max(1e-6, D - 1 - 0.6 * lift);
  horizon = Math.sqrt(D * D - 1);
  dMost = horizon + Math.sqrt(2 * TALLEST * lift);
  tk = TAB / Math.sqrt(dMost - near);
  // (Land seen flat is read broader, to save pieces; from high up next to nothing: there it was the ball's own rim that was read so, and a lake on it was sand as soon as one came lower.)
  const slant = 1 - smooth((D - 1.02) / 0.1), flattest = 0.3 - 0.18 * slant, flatCap = SET.cap * slant;
  const at0 = v.wt.listing?.since, listed = !SETTLE.on || !v.wt.listing?.list ? 0 : at0 === undefined ? 1 : smooth((v.clock - at0) / GLIDES);
  for (let n = 0; n <= TAB + 1; n += 1) {
    const d = near + (n / tk) ** 2;
    const facing = Math.min(1, Math.max(0, (D * D - 1 - d * d) / (2 * d)));
    const wide = d / c.focal;
    const long = wide / Math.max(0.04, facing);
    tL[n] = Math.max(0, -MOVE.by + Math.log2(0.125 / (1.2 * c.apart * (wide / Math.sqrt(Math.max(flattest, facing))))) + SET.fine - SET.near * (1 - smooth((d - 0.02) / 0.1)) + SET.finer * smooth((d - 0.02) / 0.2) - Math.max(0, Math.min(flatCap, SET.flat * (Math.log2(long / wide) - 1.2))));
    // (From orbit a tile's kinds are the next finer map's, as they lie (ground-kinds.ts `denser`): there its land may be read broader, for the same borders and a third fewer pieces.)
    if (listed > 0) tL[n] = Math.max(0, tL[n] - listed * DENSER * (1 - smooth((tL[n] - LISTED + 0.9) / 1.2)));
    tLong[n] = long;
    tStand[n] = !GROUND.light ? 1 : !GROUND.steps ? 0 : smooth(Math.log2(STANDS_NONE / wide) / Math.log2(STANDS_NONE / STANDS_WHOLE));
    tTall[n] = (lift / wide) * Math.sqrt(Math.max(0, 1 - facing * facing));
    // THE GREAT STEPS go by nearness alone, never by an angle: how many cells tall one would be, seen squarely. (By how tall it is SEEN, or by a map that is read broader where the land lies flat to us, a cliff of thirty rows sank
    // into the plain as one came down toward it.) So where they stand the map that says where is read, or a finer one, however flat the land lies and however fast it goes by.
    const cells = (GREAT * lift) / wide;
    tOwn[n] = tL[n];
    tGreat[n] = GROUND.great && GROUND.light ? smooth((cells - GREAT_NONE) / (GREAT_WHOLE - GREAT_NONE)) : 0;
    if (GROUND.great && GROUND.light) tL[n] = Math.max(tL[n], GREAT_FROM + 0.85 - 3 * Math.max(0, Math.log2(GREAT_NONE / cells)));
    if (GROUND.folds && GROUND.light && v.wt.world.kind === 'desert') tL[n] = Math.max(tL[n], FOLDS_FROM + 0.85 - 3 * Math.max(0, Math.log2(wide / FOLDS_AT)));
    tNear[n] = GROUND.great ? smooth((cells - GREAT_WHOLE) / GREAT_WHOLE) : 0;
    let part = 0;
    if (c.thick > 0) {
      const zz = c.hazeK / (facing + 0.06);
      part = Math.min(0.6, zz / (1 + zz));
      if (c.farHaze > 0) {
        const way = (d / c.skyline - c.hazeFrom) / (1 - c.hazeFrom);
        const off = way <= 0 ? 0 : way >= 1 ? c.farHaze : way * c.farHaze;
        // (Under nought: the far ground's, which no sun has a say in.)
        if (off > part * 0.8) part = -off;
      }
    }
    tPart[n] = part;
  }
  const mx = CAM[0] / D, my = CAM[1] / D, mz = CAM[2] / D;
  const fw = -(mx * CAM[9] + my * CAM[10] + mz * CAM[11]), dn = -(mx * CAM[6] + my * CAM[7] + mz * CAM[8]);
  standAll();
  above = list !== null ? list.above : fw > 0 && (dn / fw) * CAM[12] + CAM[14] < HH + 2;
  rowOf.fill(HH - 1, 0, W);
  foot.fill(9, 0, W);
  reach.fill(HH - 1, 0, W);
  gapEnd.fill(-1, 0, W);
  waiting.fill(0, 0, W);
  gapTop.fill(0, 0, W);
  DRAWN.length = 0;
  DRAWN_OF.wt = v.wt;
  SOON.length = 0;
  // (The cube's faces too in order from where the columns run from: by the one under us, a face beyond an edge near by was laid before the one in front of it.)
  const order = FACES.map((f, n) => ({ n, seen: mx * f[0] + my * f[1] + mz * f[2], near: FACE_NEAR[n] })).sort((p, q) => q.near - p.near);
  if (list !== null) lay(list);
  else for (const { n, seen } of order) if (seen > -0.75) visit(v.wt.roots[n]);
  if (NOTE.on) { ahead(v, c, began); return; }
  // (What is left open under a piece that stands higher than the land below it: its wall.)
  if (!above) for (let x = 0; x < W; x += 1) {
    const top = gapTop[x], end = gapEnd[x];
    // (A wall's foot is a wall like another: noted, so that a tooth of it is seen and cut.)
    if (end >= top && end + 1 < HH && gapFooting[x] === 1) { noteWall(x, top, end, px[(end + 1) * W + x]); continue; }
    if (end < top || gapWall[x] > 0 || gapInk[x] === 0 || gapStand[x] <= 0) continue;
    const tall = (gapOver[x] - gapFoot[x]) * gapTall[x];
    if (tall <= WALL_FROM || tall <= 0.3 * (end + 1 - top)) continue;
    PATCH.stand = gapStand[x];
    const c = C.blend(gapSheet[x], gapInk[x], wallShare(tall));
    noteWall(x, top, end, gapSheet[x]);
    gapWall[x] = walls;
    for (let y = end, i = y * W + x; y >= top; y -= 1, i -= W) {
      px[i] = c;
      if (laid) laidWhat[i] = 200;
    }
  }
  tidyWalls();
  // (A gap nothing came to fill, one column of it alone: it takes what stands beside it. First those that wait: a crack between two tiles whose lakes lie a hair apart was a pale post in the water.)
  if (!above) for (let x = 1; x < W - 1; x += 1) for (let k = x * WAITING, l = k + waiting[x]; k < l; k += 1) {
    if (nextEnd[k] - nextTop[k] < MISSED || misses(x - 1, nextTop[k], nextEnd[k]) || misses(x + 1, nextTop[k], nextEnd[k])) continue;
    for (let r = nextTop[k], i = r * W + x; r <= nextEnd[k]; r += 1, i += W) px[i] = px[i - 1];
  }
  if (!above) for (let x = 0; x < W; x += 1) {
    if (gapEnd[x] - gapTop[x] < MISSED || gapWall[x] > 0) continue;
    cMissed += 1;
    const shut = (k: number): boolean => k >= 0 && k < W && gapEnd[k] - gapTop[k] < MISSED;
    if (shut(x - 1) && shut(x + 1)) for (let r = gapTop[x], i = r * W + x; r <= gapEnd[x]; r += 1, i += W) px[i] = px[i - 1];
  }
  // (A cell no piece has reached, at the world's rim or between two that are cut a little otherwise: it takes the ground beside it.)
  const cells = px;
  // (From the foot of the picture up: a whole column missed at the world's rim took the sky over it, and stood as a black post.)
  for (let e = W * HH, i = e - 1; i >= 0; i -= 1) if (cells[i] === 0x00010203) {
    const x = i % W;
    let k = i;
    if (i + W < e && px[i + W] !== HOLE) k = i + W;
    else if (x > 0 && px[i - 1] !== HOLE) k = i - 1;
    else if (x < W - 1 && px[i + 1] !== HOLE) k = i + 1;
    else if (i >= W) k = i - W;
    px[i] = px[k] === HOLE ? 0xff000000 : px[k];
    if (LAID.on) { laidWhat[i] = LAID.what[k]; laidHigh[i] = LAID.high[k]; }
  }
  if (list !== null) {
    const [pieces, , flat, snipped, cut, tiles, baked, late, gliding1] = list.counts;
    Object.assign(COUNT, { pieces: cPieces, behind: cBehind, flat, snipped, cut, missed: cMissed, tiles, baked, late, gliding: gliding1, bakeMs: 0, laid: pieces, old: v.frame - list.frame });
    COUNT.ms = c.now() - began;
    return;
  }
  ahead(v, c, began);
}
/** What will be wanted next, with what is left of the time; and the counts. */
function ahead(v: PaperView, c: NetView, began: number): void {
  // (Only once the ground round it is there too: cut before, it had to be cut again.)
  for (const t of SOON) {
    if (!timeLeft()) break;
    if (roundIn(v.wt, t, v.frame, null, v.clock) && mapsReady(t)) netOf(t);
  }
  askAhead();
  Object.assign(COUNT, { pieces: cPieces, behind: cBehind, flat: cFlat, snipped: cSnipped, cut: cCut, missed: cMissed });
  COUNT.ms = c.now() - began - COUNT.bakeMs;
}
export const NET_BUDGET = NET_MS;

/** Asked for before they are in view: the tiles just past the picture's four sides. */
function askAhead(): void {
  const M = CAM;
  if (above) return;
  for (let n = 0; n < 24; n += 1) {
    const u = n < 8 ? -0.12 : n < 16 ? 1.12 : (n - 15.5) / 8;
    const w = n < 16 ? 0.3 + ((n & 7) + 0.5) * 0.09 : 1.15;
    const a = (u * W - M[13]) / M[12], b = (w * HH - M[14]) / M[12];
    const dx = M[9] + a * M[3] + b * M[6], dy = M[10] + a * M[4] + b * M[7], dz = M[11] + a * M[5] + b * M[8];
    const aa = dx * dx + dy * dy + dz * dz, bb = dx * M[0] + dy * M[1] + dz * M[2], cc = M[0] * M[0] + M[1] * M[1] + M[2] * M[2] - 1;
    const disc = bb * bb - aa * cc;
    if (disc <= 0 || bb >= 0) continue;
    const t = (-bb - Math.sqrt(disc)) / aa;
    faceOf(M[0] + dx * t, M[1] + dy * t, M[2] + dz * t);
    finest(V.wt, FA[0], FA[1], FA[2], Math.min(MOST_LEVEL - 1, tL[far(t * Math.sqrt(aa))] | 0), V.frame);
  }
}

/** Where a cell of the last picture lies (LAID on): the place on the ball as tall as it stands, into `out`; false: no ground there. */
export function placeOf(i: number, out: Float64Array | number[]): boolean {
  if (laidWhat[i] === 255) return false;
  const M = CAM;
  const u = ((i % W) - M[13]) / M[12], w = (((i / W) | 0) - M[14]) / M[12];
  const x = M[9] + u * M[3] + w * M[6], y = M[10] + u * M[4] + w * M[7], z = M[11] + u * M[5] + w * M[8];
  const a = x * x + y * y + z * z, b = x * M[0] + y * M[1] + z * M[2], R = 1 + LAID.high[i] * lift;
  const disc = b * b - a * (M[0] * M[0] + M[1] * M[1] + M[2] * M[2] - R * R);
  if (disc < 0) return false;
  const d = (-b - Math.sqrt(disc)) / a;
  out[0] = M[0] + x * d;
  out[1] = M[1] + y * d;
  out[2] = M[2] + z * d;
  return true;
}
/** Where the sun stood in the last picture (the world's own frame; for the checks). */
export const sunNow = (): [number, number, number] => [V.Px, V.Py, V.Pz];
