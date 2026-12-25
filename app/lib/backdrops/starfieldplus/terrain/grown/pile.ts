/**
 * THE LAND'S BEDS (`docs/lanes/land-beds/REPORT.md`): walls in layers, tables, ledges.
 *
 * A world's rock lies in ONE PILE of beds, hard and soft, of unequal thickness: a few great ones that make the walls, many thin ones that only draw lines. The height of the land is drawn through a rising curve that
 * is steep where the bed is hard, lies back where it is soft, and stands at the foot of a wall as loose stone does. A curve of the height: so a wall runs level round every hill and turns no water round.
 *
 * IT IS THE LAST WORD ON A HEIGHT AND NOTHING GROWS FROM IT: a finer level is grown from the bare land (`Deep.bare`), and lays the same curve on its own. So no level lays beds on beds, and rivers keep their ways.
 * Three things go down from level to level, and all of them slowly change: how much the land falls round a place, how steep it is broadly, and the calm height that a wall follows. A wall that followed every gully was a row of windows.
 *
 * All in metres. By + - * / and the root alone.
 */
import { hash32, snoise } from '../noise';
import type { World } from '../planet';
import { facePoint } from '../tiles';
import { BAND, CORE, EDGE, FINEST, GROWS as N, KEEPS, PAD, WHO, pieceAt, whereIs, whoAt, type Where } from './ball';
import { calm as evened, clamp, read, smooth } from './grid';

export { GROWN } from './pile-switch';

const RADIUS = 6_371_000;
const P = new Float64Array(3);

/* ------------------------------------------------------------------ the pile */

/** One bed: from `z` so thick; its wall and the loose stone under it, as tall as they are where the bed is whole. A soft bed lies under both. */
type Bed = { z: number; thick: number; wall: number; stone: number };
export type Pile = { beds: readonly Bed[]; all: number };
const MANY = 40;
const deal = (seed: number, k: number, n: number, least: number, most: number): number => least + ((most - least) * (hash32(seed, k, n) >>> 0)) / 4294967296;
const piles = new WeakMap<World, Pile>();
/** A world's pile, from its seed: a great bed, then one to four thin ones, and so on. Over the last it begins again (some nine kilometres). */
export function pileOf(w: World): Pile {
  const had = piles.get(w);
  if (had !== undefined) return had;
  const seed = w.seed | 0;
  const beds: Bed[] = [];
  let z = 0;
  let thin = 0;
  for (let k = 0; k < MANY; k += 1) {
    const great = thin === 0;
    thin = great ? 1 + Math.floor(deal(seed, k, 901, 0, 4.999)) : thin - 1;
    const u = deal(seed, k, 902, 0, 1);
    const t = deal(seed, k, 904, 0, 1);
    const wall = great ? 100 + 240 * u * u : 5 + 40 * u * u * u;
    const stone = wall * deal(seed, k, 903, great ? 0.3 : 0.1, great ? 0.6 : 0.3);
    // (Between them soft rock: here hardly any, there hundreds of metres.)
    const thick = wall + stone + (great ? 120 + 760 * t * t : 14 + 260 * t * t * t);
    beds.push({ z, thick, wall, stone });
    z += thick;
  }
  const made = { beds, all: z };
  piles.set(w, made);
  return made;
}

/** The pile begins so far under the sea. */
const UNDER = 3000;
/** Which bed a height of the pile lies in, and the foot of the pile it belongs to. */
const IN = { k: 0, foot: 0 };
function find(p: Pile, z: number): void {
  IN.foot = Math.floor(z / p.all) * p.all;
  const r = z - IN.foot;
  let k = IN.k < MANY && p.beds[IN.k].z <= r ? IN.k : 0;
  while (k < MANY - 1 && r >= p.beds[k + 1].z) k += 1;
  IN.k = k;
}

/** How the rock stands at a place: how steep its walls and its loose stone are against the land there, and how much of its wall each bed has (`whole`, by the bed). */
type Stands = { wall: number; stone: number; /** So much of a wall lies under a cone of its own stone. */ buried: number; /** The least of the land's own climb that a wall takes up, as wide as two samples are (metres). */ least: number; whole: (k: number) => number };
/** What the last place asked for its beds: how tall each one's wall and stone are there, how much of the climb the wall takes up, and what its curve lies under the height itself, on the whole (that is given back, or the land would sink). Good while `MET` says so. */
const TALL = new Float64Array(MANY);
const LOOSE = new Float64Array(MANY);
const TAKEN = new Float64Array(MANY);
const LACKS = new Float64Array(MANY);
const MET = new Int32Array(MANY);
let place = 0;
function meet(b: Bed, s: Stands, k: number): void {
  if (MET[k] === place) return;
  MET[k] = place;
  const much = s.whole(k);
  const wall = b.wall * much * (1 - s.buried);
  const stone = b.stone * much + b.wall * much * s.buried;
  // (No wall is narrower than two samples of who draws it, or its edge would go in beads.)
  const aw = Math.min(Math.max(wall / s.wall, s.least), Math.max(wall / s.wall, 0.6 * b.thick - stone / s.stone));
  const as = stone / s.stone;
  // (From the bed's foot: so far the curve has fallen behind when the stone begins, and when the wall does.)
  const y = wall - aw;
  const x = stone - as + y;
  TALL[k] = wall;
  LOOSE[k] = stone;
  TAKEN[k] = aw;
  LACKS[k] = (((b.thick - as - aw) * x) / 2 + (as * (x + y)) / 2 + (aw * y) / 2) / b.thick;
}
/** A height of the pile drawn through its beds. Rising everywhere. */
function drawnUp(p: Pile, z: number, s: Stands): number {
  find(p, z);
  const { k, foot } = IN;
  const b = p.beds[k];
  const r = z - foot - b.z;
  meet(b, s, k);
  const wall = TALL[k];
  const stone = LOOSE[k];
  const aw = TAKEN[k];
  const as = stone / s.stone;
  const soft = b.thick - aw - as;
  let v = b.thick - wall - stone;
  if (r <= soft) v *= r / soft;
  else if (r <= soft + as) v += (r - soft) * s.stone;
  else v = b.thick - ((b.thick - r) * wall) / aw;
  // (Given back: evenly from the middle of one bed to the middle of the next.)
  const t = r / b.thick - 0.5;
  const o = t < 0 ? (k + MANY - 1) % MANY : (k + 1) % MANY;
  const far = (b.thick + p.beds[o].thick) / 2;
  meet(p.beds[o], s, o);
  const own = LACKS[k];
  const back = own + ((LACKS[o] - own) * Math.abs(t) * b.thick) / far;
  return foot + b.z + v + back;
}

/* ------------------------------------------------------------------ where */

/** What a piece hands down: every so many of its samples how much of its beds the land shows (0 to 1) and how dry it is; and on each sample how steep the calm land is, its height, and how high it stands over its great river. */
export type Shown = { much: Float32Array; /** What the beds take from the land over some 25 kilometres (metres): given back, so its mean stays. */ takes: Float32Array; steep: Float32Array; dry: Float32Array; calm: Float32Array; over: Float32Array; /** How far it is to the nearest great river's floor (metres). */ far: Float32Array };
export const FEW = 8;
export const FEWS = KEEPS / FEW + 1;
/** The first level that has beds. */
const FIRST = FINEST + 1;
/** How steep the land is is read off it down to this level (97 m a sample), and handed down from there; and it counts as so steep at the least. */
const SLOPES = FIRST + 2;
const LEAST = 0.035;
/** The land must rise and fall by so much within some five kilometres (metres): in wet country, and in dry, where nothing hides the rock. */
const FALLS = [260, 700];
const FALLS_DRY = [90, 330];
const ROUND = 3;
/** The steepest a wall stands (metres a metre), and at the most so many times as steep as the land: wet, dry. */
const WALL = [2.4, 2.9];
const TIMES = [3.2, 85];
const STONE = 0.64;
/** By a great river the beds move the land by no more than a wall so steep would, begun at its bank: wet, dry. A gorge has sides and is no slot, and its river lies where it lay. (By how far off it is: anything told by the height over the river brings each gully's niche into the wall.) */
const SIDE = [1.3, 2.4];
/** So many samples past its rim a piece sees all its rivers. */
const SEES = PAD - EDGE;
const FAR = 60_000;
/** The floor of a great river's valley, as high over it as this (metres): the river has planed and filled it, and no bed shows. A wall begins at its edge. */
const FLOOR = 14;
/** Half of what is given back broadly is taken from so many samples of the first level to either side, twice over (some 25 kilometres in all). */
const BROAD = 4;
/** So much of what each level finds, that the one above didn't know, goes into the line a wall takes (what is narrower than a wall is tall hardly does); and stays on it as ribs. */
const FOLLOWS = [1, 1, 1, 1, 1, 0.4, 0.15, 0.15];
/** ...and all of it by the floor of a great river's valley, up to so high over it (metres): there is no wall aside of its valley. */
const NEAR = [14, 90];
const RIBS = [0.5, 0.35];
/** Rivers with so much water (square metres of full rain) cut through the beds: the land beside them is never laid under them. */
export const GREAT = 1.2e7;
/** A wall is cut back unevenly: waves so long (metres), and how far each moves it (metres aside). */
const LONG = [5200, 2100, 870, 390];
const ASIDE = [420, 230, 110, 45];
const MEETS = 14;
/** So many samples wide a wall is at the least. */
const WIDE = 2;
/** So far to either side a sample takes the ground in (samples). */
const TAKES = 0.8;
/** So many samples long a wave is slow. */
const SLOW = 34;
/** ...and is asked for at every so many samples, evenly between. */
const HALF = 4;
const HALVES = KEEPS / HALF + 1;
/** Where a bed thins out: over such a length (metres). */
const THINS = 11000;

/**
 * THE PILE ISN'T FLAT: it leans, slowly, this way here and that way there, so beds dip under the ground and come up again, and one side of a ridge cuts through them where the other lies along them. And it is broken along a few long lines, on one side
 * of which it lies some hundred metres lower. Every so many samples: how far it lies under where it would (metres), and for the breaks where their lines run (nought) and how deep they go.
 */
const LEANS = [[420_000, 900], [95_000, 330], [31_000, 85]];
const BREAKS = 2;
const BREAK_LONG = 260_000;
const BREAK_DEEP = 620;
/** A break is so wide (of its noise, which runs over from line to line: some 700 metres). */
const BREAK_WIDE = 0.009;
/** At one place: into `PARTS`, first how far it lies under, then for each break its line and how deep it goes. */
const PARTS = new Float64Array(1 + 2 * BREAKS);
function leanParts(w: World, x: number, y: number, z: number): void {
  PARTS[0] = 0;
  for (let m = 0; m < LEANS.length; m += 1) {
    const [long, deep] = LEANS[m];
    PARTS[0] += deep * snoise(m === 1 ? w.warpNoise : w.contNoise, x / long + 13.7 * m, y / long - 5.1, z / long + 2.9 * m);
  }
  const s = 1 / BREAK_LONG;
  for (let m = 0; m < BREAKS; m += 1) {
    PARTS[1 + 2 * m] = snoise(w.ridgeNoise, x * s + 31.3 * m, y * s + 8.8, z * s - 17.9 * m) + 0.05 * snoise(w.hillNoise, x * s * 9, y * s * 9 + 4.4 * m, z * s * 9);
    // (Most of a line is no break at all: it begins, runs some tens of kilometres and dies out.)
    const d = snoise(w.warpNoise, x * s * 1.7 - 6.6 * m, y * s * 1.7, z * s * 1.7 + 21.5);
    PARTS[2 + 2 * m] = BREAK_DEEP * (d < 0 ? -1 : 1) * smooth(0.15, 0.75, d < 0 ? -d : d);
  }
}
type Lean = { by: Float32Array; line: Float32Array[]; deep: Float32Array[]; /** Which breaks run through the piece: of the others all of it lies on one side. */ runs: boolean[] };
function leanOf(w: World, at: Float64Array): Lean {
  const net = (): Float32Array => new Float32Array(FEWS * FEWS);
  const out: Lean = { by: net(), line: Array.from({ length: BREAKS }, net), deep: Array.from({ length: BREAKS }, net), runs: [] };
  for (let j = 0; j < FEWS; j += 1) for (let i = 0; i < FEWS; i += 1) {
    const k = j * FEWS + i;
    const c = Math.min(N - 1, j * FEW + PAD - EDGE) * N + Math.min(N - 1, i * FEW + PAD - EDGE);
    leanParts(w, at[c * 3] * RADIUS, at[c * 3 + 1] * RADIUS, at[c * 3 + 2] * RADIUS);
    out.by[k] = PARTS[0];
    for (let m = 0; m < BREAKS; m += 1) {
      out.line[m][k] = PARTS[1 + 2 * m];
      out.deep[m][k] = PARTS[2 + 2 * m];
    }
  }
  for (let m = 0; m < BREAKS; m += 1) {
    let [lo, hi] = [9, -9];
    for (const v of out.line[m]) {
      if (v < lo) lo = v;
      if (v > hi) hi = v;
    }
    out.runs[m] = lo < BREAK_WIDE && hi > -BREAK_WIDE;
    if (!out.runs[m] && lo > 0) for (let k = 0; k < out.by.length; k += 1) out.by[k] += out.deep[m][k];
  }
  return out;
}
function leansAt(l: Lean, u: number, v: number): number {
  let z = read(l.by, FEWS, u, v);
  for (let m = 0; m < BREAKS; m += 1) if (l.runs[m]) z += read(l.deep[m], FEWS, u, v) * smooth(-BREAK_WIDE, BREAK_WIDE, read(l.line[m], FEWS, u, v));
  return z;
}

/** How far the pile lies under where it would, at a unit point (metres). */
export function leanAt(w: World, x: number, y: number, z: number): number {
  leanParts(w, x * RADIUS, y * RADIUS, z * RADIUS);
  let v = PARTS[0];
  for (let m = 0; m < BREAKS; m += 1) v += PARTS[2 + 2 * m] * smooth(-BREAK_WIDE, BREAK_WIDE, PARTS[1 + 2 * m]);
  return v;
}
/** What rock lies at a place of the finished land (a unit point; `h` metres over the sea, with what the beds took there added: `Shown.takes`), for whoever draws it: its bed's number from below; 2 in its hard wall, 1 in the loose stone at that one's foot, 0 in the soft rock under both. */
export const ROCK = { bed: 0, kind: 0 };
export function rockAt(w: World, x: number, y: number, z: number, h: number): void {
  const v = h + UNDER + leanAt(w, x, y, z);
  const p = pileOf(w);
  find(p, v);
  const b = p.beds[IN.k];
  const up = b.z + b.thick - (v - IN.foot);
  const f = RADIUS / THINS;
  const much = wholeOf(w, b, IN.k, x * f, y * f, z * f);
  ROCK.bed = IN.k;
  ROCK.kind = up < b.wall * much * (1 - buriedAt(w, x, y, z)) ? 2 : up < (b.wall + b.stone) * much ? 1 : 0;
}
/** Loose stone lies in cones under a wall, here half way up it and there not at all: how much of the wall is under it. */
const CONES = 430;
/** ...on the whole, for who sees no cones. */
const BURIED = 0.11;
function buriedAt(w: World, x: number, y: number, z: number): number {
  const f = RADIUS / CONES;
  return 0.34 * smooth(-0.15, 0.75, snoise(w.hillNoise, x * f - 2.2, y * f + 6.1, z * f));
}
/** How whole a bed is at a place: a thin one is gone here and there, a great one never. */
function wholeOf(w: World, b: Bed, k: number, x: number, y: number, z: number): number {
  const n = snoise(w.contNoise, x + 7.7 * k, y - 3.1 * k, z);
  return b.wall < 100 ? smooth(-0.22, 0.1, n) : 0.4 + 0.6 * smooth(-0.8, 0, n);
}

/** What a piece's parents hand down, read at a place. */
type Over = { shown?: Shown; lifts?: Float32Array };

/** The three slow things on a net of every eighth sample. At the first level they are read off the land itself, else off the parents. Null: no beds here. */
function slowly(o: Where, h: Float32Array, drought: (x: number, y: number) => number, at: Float64Array, over: ReadonlyMap<number, Over>): Pick<Shown, 'much' | 'dry' | 'takes'> | null {
  const much = new Float32Array(FEWS * FEWS);
  const dry = new Float32Array(FEWS * FEWS);
  const takes = new Float32Array(FEWS * FEWS);
  const cut = PAD - EDGE;
  let any = false;
  for (let j = 0; j < FEWS; j += 1) for (let i = 0; i < FEWS; i += 1) {
    const k = j * FEWS + i;
    const [x, y] = [i * FEW + cut, j * FEW + cut];
    dry[k] = drought(x, y);
    if (o.l === FIRST) {
      let [lo, hi] = [1e9, 0];
      for (let b = -ROUND; b <= ROUND; b += 1) for (let a = -ROUND; a <= ROUND; a += 1) {
        const c = clamp(y + b, 1, N - 2) * N + clamp(x + a, 1, N - 2);
        const v = h[c] > 0 ? h[c] : 0;
        if (v < lo) lo = v;
        if (v > hi) hi = v;
      }
      const d = dry[k];
      much[k] = smooth(FALLS[0] + (FALLS_DRY[0] - FALLS[0]) * d, FALLS[1] + (FALLS_DRY[1] - FALLS[1]) * d, hi - lo);
    } else {
      const c = clamp(y, 0, N - 1) * N + clamp(x, 0, N - 1);
      const m = whoAt(o.l - 1, at[c * 3], at[c * 3 + 1], at[c * 3 + 2]);
      for (let q = 0; q < m; q += 1) {
        const s = over.get(WHO.name[q])?.shown;
        if (s === undefined) continue;
        takes[k] += WHO.k[q] * read(s.takes, FEWS, WHO.x[q] / FEW, WHO.y[q] / FEW);
        much[k] += WHO.k[q] * read(s.much, FEWS, WHO.x[q] / FEW, WHO.y[q] / FEW);
      }
    }
    if (much[k] > 0.002) any = true;
  }
  return any ? { much, dry, takes } : null;
}

/** How far each sample lies from the nearest great river's floor (metres): twice over the piece, the way back the other way round. */
function farFrom(great: (c: number) => boolean, cell: number): Float32Array {
  const d = new Float32Array(N * N);
  let some = false;
  for (let c = 0; c < N * N; c += 1) if (great(c)) some = true;
  else d[c] = FAR;
  if (!some) return d;
  const [one, two, three] = [cell, cell * 1.41421356, cell * 2.23606798];
  const near = (c: number, x: number, y: number, a: number, b: number, by: number): void => {
    if (x + a < 0 || y + b < 0 || x + a >= N || y + b >= N) return;
    const v = d[c + b * N + a] + by;
    if (v < d[c]) d[c] = v;
  };
  for (const s of [1, -1]) for (let q = 0; q < N * N; q += 1) {
    const c = s > 0 ? q : N * N - 1 - q;
    const x = c % N;
    const y = (c - x) / N;
    near(c, x, y, -s, 0, one);
    near(c, x, y, 0, -s, one);
    near(c, x, y, -s, -s, two);
    near(c, x, y, s, -s, two);
    near(c, x, y, -2 * s, -s, three);
    near(c, x, y, 2 * s, -s, three);
    near(c, x, y, -s, -2 * s, three);
    near(c, x, y, s, -2 * s, three);
  }
  return d;
}
/** Each sample the mean of those within `BROAD` of it. */
function broadly(g: Float32Array): Float32Array<ArrayBuffer> {
  const [a, b] = [new Float32Array(N * N), new Float32Array(N * N)];
  const many = 2 * BROAD + 1;
  const rows = (from: Float32Array, to: Float32Array, step: number, next: number): void => {
    for (let q = 0; q < N; q += 1) {
      const o = q * next;
      let sum = from[o] * (BROAD + 1);
      for (let k = 1; k <= BROAD; k += 1) sum += from[o + k * step];
      for (let k = 0; k < N; k += 1) {
        to[o + k * step] = sum / many;
        sum += from[o + Math.min(N - 1, k + BROAD + 1) * step] - from[o + Math.max(0, k - BROAD) * step];
      }
    }
  };
  rows(g, a, 1, N);
  rows(a, b, N, 1);
  return b;
}

/**
 * THE BEDS LAID on a grown piece: its height drawn through them, into `out` (N samples a side; where there are none, as it is). `h` the bare land and `from` the land above it was grown from (metres), `cell` a sample, `drought` how dry it is at a sample, 0 to 1, `at` each
 * sample's place, `still`: ground whose height is given (sea, lakes, ice, beds and floors of rivers). `base`: how high the great river lies that a sample's water runs to. `soft` reads a kept square along a curve. Null: no beds here.
 */
export function beddedIn(w: World, o: Where, h: Float32Array, from: Float32Array, cell: number, drought: (x: number, y: number) => number, at: Float64Array, still: (c: number) => boolean, great: (c: number) => boolean, base: Float32Array, over: ReadonlyMap<number, Over>, soft: (g: Float32Array, x: number, y: number) => number, out: Float32Array): Shown | null {
  const slow = slowly(o, h, drought, at, over);
  if (slow === null) return null;
  const pile = pileOf(w);
  const lean = leanOf(w, at);
  const cut = PAD - EDGE;
  const calm = new Float32Array(N * N);
  let corner = 0;
  let [k00, k10, k01, k11] = [0, 0, 0, 0];
  const stands: Stands = { wall: 1, stone: 1, buried: 0, least: 0, whole: (k) => wholeAt(corner, k) * k00 + wholeAt(corner + 1, k) * k10 + wholeAt(corner + nets, k) * k01 + wholeAt(corner + nets + 1, k) * k11 };
  // (How whole each bed is, asked for at every eighth sample: it changes over kilometres. Kept for the four corners about.)
  const step = FEW;
  const nets = Math.floor((N - 1) / step) + 2;
  /** Asked for only where a bed is met: at each corner of the net, for each bed, one more than it is (0: not asked yet). */
  const wholes = new Float32Array(nets * nets * MANY);
  const wholeAt = (corner: number, k: number): number => {
    const had = wholes[corner * MANY + k];
    if (had > 0) return had - 1;
    const i = corner % nets;
    const c = Math.min(N - 1, ((corner - i) / nets) * step) * N + Math.min(N - 1, i * step);
    const f = RADIUS / THINS;
    wholes[corner * MANY + k] = 1 + wholeOf(w, pile.beds[k], k, at[c * 3] * f, at[c * 3 + 1] * f, at[c * 3 + 2] * f);
    return wholes[corner * MANY + k] - 1;
  };
  const steeps = new Float32Array(N * N);
  const told = new Float32Array(N * N);
  /** What the first level's beds did there (for the second). */
  const before = new Float32Array(o.l === FIRST + 1 ? N * N : 0);
  // (The parent our middle lies in has the only say well inside it.)
  facePoint(o.f, o.a0 + o.side / 2, o.b0 + o.side / 2, P);
  const its = pieceAt(o.l - 1, P[0], P[1], P[2]);
  const main = whereIs(its);
  const [u0, v0, du] = [((o.a0 - (PAD / CORE) * o.side - main.a0) / main.side) * CORE + EDGE, ((o.b0 - (PAD / CORE) * o.side - main.b0) / main.side) * CORE + EDGE, o.side / main.side];
  for (let c = 0; c < N * N; c += 1) {
    calm[c] = h[c];
    if (o.l === FIRST) continue;
    const [pu, pv] = [u0 + (c % N) * du, v0 + Math.floor(c / N) * du];
    let m = 1;
    if (pu > EDGE + BAND && pv > EDGE + BAND && pu < EDGE + CORE - BAND && pv < EDGE + CORE - BAND) {
      WHO.name[0] = its;
      WHO.x[0] = pu;
      WHO.y[0] = pv;
      WHO.k[0] = 1;
    } else m = whoAt(o.l - 1, at[c * 3], at[c * 3 + 1], at[c * 3 + 2]);
    let sum = 0;
    let off = 0;
    if (o.l === FIRST + 1) for (let q = 0; q < m; q += 1) {
      const s = over.get(WHO.name[q])?.lifts;
      if (s !== undefined) before[c] += WHO.k[q] * read(s, KEEPS, WHO.x[q], WHO.y[q]);
    }
    for (let q = 0; q < m; q += 1) {
      const s = over.get(WHO.name[q])?.shown;
      off += WHO.k[q] * (s === undefined ? FAR : read(s.far, KEEPS, WHO.x[q], WHO.y[q]));
      if (o.l > FIRST + 1) sum += WHO.k[q] * (s === undefined ? from[c] : soft(s.calm, WHO.x[q], WHO.y[q]));
      if (o.l > SLOPES) steeps[c] += WHO.k[q] * (s === undefined ? LEAST : read(s.steep, KEEPS, WHO.x[q], WHO.y[q]));
    }
    if (o.l > FIRST + 1) calm[c] += (sum + FOLLOWS[o.l] * (h[c] - from[c]) - h[c]) * smooth(NEAR[0], NEAR[1], h[c] - base[c]);
    told[c] = off;
  }
  const far = farFrom((c) => great(c) || calm[c] - base[c] < FLOOR, cell);
  // (Past what a piece sees for itself: as its parents have it.)
  if (o.l > FIRST) for (let c = 0; c < N * N; c += 1) far[c] += (told[c] - far[c]) * smooth(SEES / 2, SEES, far[c] / cell);
  // (Evened a little: it runs in steps of a sample, and a gorge's wall would have them.)
  evened(far, told, out, N);
  far.set(told);
  // (How steep the calm land is over some 800 metres: as the last level tells that has samples enough for it.)
  if (o.l <= SLOPES) {
    const r = o.l === SLOPES ? 4 : 1;
    for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1) {
      const c = clamp(y, r, N - 1 - r) * N + clamp(x, r, N - 1 - r);
      const [gx, gy] = [calm[c + r] - calm[c - r], calm[c + r * N] - calm[c - r * N]];
      steeps[y * N + x] = Math.max(LEAST, Math.sqrt(gx * gx + gy * gy) / (2 * r * cell));
    }
  }
  const want = new Float32Array(N * N);
  const by = new Float32Array(N * N);
  const drys = new Float32Array(N * N);
  // (How low the beds may lay a place: a little over its great river. Across a watershed that is another river, hundreds of metres higher or lower: evened, or a step would run along every one.)
  const lowest = new Float32Array(N * N);
  const crisp = new Float32Array(N * N);
  for (let c = 0; c < N * N; c += 1) lowest[c] = h[c] > base[c] ? base[c] + 0.1 * (h[c] - base[c]) : h[c];
  crisp.set(lowest);
  for (let turn = 0; turn < 3; turn += 1) {
    evened(lowest, told, out, N);
    lowest.set(told);
  }
  // (But not by the river itself, or it would run in a trench.)
  for (let c = 0; c < N * N; c += 1) lowest[c] = Math.min(h[c], crisp[c] + (lowest[c] - crisp[c]) * smooth(4, 12, far[c] / cell));
  /** The great river cuts through all beds: by it the land is as it was, and nothing is laid under it. */
  const settle = (c: number, takes: number, dry: number): void => {
    const most = far[c] * (SIDE[0] + (SIDE[1] - SIDE[0]) * dry);
    const over = h[c] + clamp(by[c] * (want[c] - takes), -most, most) - lowest[c];
    // (The higher of the two, going over from one into the other within some metres.)
    const soft = Math.min(MEETS, h[c] - lowest[c]);
    out[c] = lowest[c] + (over >= soft ? over : over <= -soft ? 0 : ((over + soft) * (over + soft)) / (4 * soft));
  };
  // (Waves far longer than a sample are asked for on a net of every fourth.)
  const waveAt = (k: number, c: number): number => {
    const f = RADIUS / LONG[k];
    return ASIDE[k] * snoise(k % 2 === 0 ? w.hillNoise : w.warpNoise, at[c * 3] * f + 5.1 * k, at[c * 3 + 1] * f, at[c * 3 + 2] * f - 9.3 * k);
  };
  const ragAt = (c: number): number => 0.5 + 0.9 * snoise(w.contNoise, at[c * 3] * (RADIUS / 9000), at[c * 3 + 1] * (RADIUS / 9000) + 4.4, at[c * 3 + 2] * (RADIUS / 9000));
  const onNet = (g: (c: number) => number): Float32Array => {
    const k = new Float32Array(HALVES * HALVES);
    for (let j = 0; j < HALVES; j += 1) for (let i = 0; i < HALVES; i += 1) k[j * HALVES + i] = g((j * HALF + cut) * N + i * HALF + cut);
    return k;
  };
  const ragged = 9000 >= SLOW * cell ? onNet(ragAt) : null;
  const slowAside = LONG[0] >= SLOW * cell ? onNet((c) => {
    let a = 0;
    for (let k = 0; k < LONG.length; k += 1) if (LONG[k] >= SLOW * cell) a += waveAt(k, c);
    return a;
  }) : null;
  const cones = CONES >= 3 * cell;
  const buried = CONES >= SLOW * cell ? onNet((c) => buriedAt(w, at[c * 3], at[c * 3 + 1], at[c * 3 + 2])) : null;
  // (The two first levels are looked at broadly, the others only where they are kept.)
  const rim = o.l > FIRST + 1 ? cut : 0;
  out.set(h);
  for (let y = rim; y < N - rim; y += 1) for (let x = rim; x < N - rim; x += 1) {
    const c = y * N + x;
    const quiet = calm[c];
    const [u, v] = [(x - cut) / FEW, (y - cut) / FEW];
    const much = read(slow.much, FEWS, u, v);
    if (much <= 0.002 || still(c) || h[c] <= 0) continue;
    const steep = steeps[c];
    const dry = read(slow.dry, FEWS, u, v);
    const most = TIMES[0] + (TIMES[1] - TIMES[0]) * dry * dry;
    stands.wall = clamp((WALL[0] + (WALL[1] - WALL[0]) * dry) / steep, 1.25, most);
    stands.stone = clamp(STONE / steep, 1, stands.wall * 0.7);
    const [i, j] = [Math.floor(x / step), Math.floor(y / step)];
    const [s, t] = [x / step - i, y / step - j];
    corner = j * nets + i;
    k00 = (1 - s) * (1 - t);
    k10 = s * (1 - t);
    k01 = (1 - s) * t;
    k11 = s * t;
    stands.buried = !cones ? BURIED : buried !== null ? read(buried, HALVES, 2 * u, 2 * v) : buriedAt(w, at[c * 3], at[c * 3 + 1], at[c * 3 + 2]);
    place = (place + 1) | 0;
    // Cut back unevenly: here far, there hardly at all.
    let aside = slowAside === null ? 0 : read(slowAside, HALVES, 2 * u, 2 * v);
    for (let k = 0; k < LONG.length; k += 1) if (LONG[k] >= 3 * cell && LONG[k] < SLOW * cell) aside += waveAt(k, c);
    const rag = ragged === null ? ragAt(c) : read(ragged, HALVES, 2 * u, 2 * v);
    const under = UNDER + leansAt(lean, u, v);
    const z = quiet + under + aside * steep * clamp(rag, 0.08, 1.4);
    // A sample is the mean of the ground in it and a little about it, by how the land falls just there: or a wall narrower than a sample would run in steps from one to the next.
    const [a, b] = [x < 1 ? c : x > N - 2 ? c - 1 : c, y < 1 ? 0 : y > N - 2 ? -N : 0];
    const [gx, gy] = [calm[a + b + 1] - calm[a + b - (x < 1 ? 0 : 1)], calm[a + b + N] - calm[a + b - (y < 1 ? 0 : N)]];
    const there = Math.sqrt(gx * gx + gy * gy) / 2;
    const wide = TAKES * Math.max(steep * cell, there);
    stands.least = WIDE * Math.max(steep * cell, there);
    let up = 0;
    if (wide < 5) up = drawnUp(pile, z, stands);
    else {
      const parts = wide < 25 ? 1 : 2;
      for (let q = -parts; q <= parts; q += 1) up += drawnUp(pile, z + (q * wide) / parts, stands) / (2 * parts + 1);
    }
    const ribs = RIBS[0] + (RIBS[1] - RIBS[0]) * dry;
    const to = up - under + ribs * (h[c] - quiet);
    want[c] = to - h[c];
    by[c] = much;
    if (o.l > FIRST + 1) settle(c, read(slow.takes, FEWS, u, v), dry);
    else drys[c] = dry;
  }
  if (o.l === FIRST + 1) {
    // (The second level finds valleys the first didn't know, and its beds take other than that one thought: held to it, over some six kilometres.)
    let g = new Float32Array(N * N);
    for (let c = 0; c < N * N; c += 1) {
      const first = read(slow.takes, FEWS, ((c % N) - cut) / FEW, (Math.floor(c / N) - cut) / FEW);
      if (by[c] > 0) settle(c, first, drys[c]);
      g[c] = out[c] - h[c] - before[c];
    }
    g = broadly(broadly(g));
    for (let j = 0; j < FEWS; j += 1) for (let i = 0; i < FEWS; i += 1) slow.takes[j * FEWS + i] += g[clamp(j * FEW + cut, 0, N - 1) * N + clamp(i * FEW + cut, 0, N - 1)];
    for (let c = 0; c < N * N; c += 1) if (by[c] > 0) settle(c, read(slow.takes, FEWS, ((c % N) - cut) / FEW, (Math.floor(c / N) - cut) / FEW), drys[c]);
  }
  if (o.l === FIRST) {
    // (What all of it takes, broadly: worked out here, where a piece sees far enough, and handed down.)
    let g = new Float32Array(N * N);
    for (let c = 0; c < N * N; c += 1) if (by[c] > 0) {
      settle(c, 0, drys[c]);
      g[c] = out[c] - h[c];
    }
    // (Twice: what is given back is itself bounded by the rivers.)
    const all = broadly(broadly(g));
    for (let c = 0; c < N * N; c += 1) {
      g[c] = 0;
      if (by[c] <= 0) continue;
      settle(c, all[c], drys[c]);
      g[c] = out[c] - h[c];
    }
    g = broadly(broadly(g));
    for (let c = 0; c < N * N; c += 1) g[c] += all[c];
    for (let j = 0; j < FEWS; j += 1) for (let i = 0; i < FEWS; i += 1) slow.takes[j * FEWS + i] = g[clamp(j * FEW + cut, 0, N - 1) * N + clamp(i * FEW + cut, 0, N - 1)];
    for (let c = 0; c < N * N; c += 1) if (by[c] > 0) settle(c, read(slow.takes, FEWS, ((c % N) - cut) / FEW, (Math.floor(c / N) - cut) / FEW), drys[c]);
  }
  const keep = (g: Float32Array): Float32Array => {
    const k = new Float32Array(KEEPS * KEEPS);
    for (let y = 0; y < KEEPS; y += 1) for (let x = 0; x < KEEPS; x += 1) k[y * KEEPS + x] = g[(y + cut) * N + x + cut];
    return k;
  };
  const high = new Float32Array(N * N);
  for (let c = 0; c < N * N; c += 1) high[c] = h[c] - base[c];
  return { ...slow, steep: keep(steeps), calm: keep(calm), over: keep(high), far: keep(far) };
}
