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
import { EDGE, FINEST, GROWS as N, KEEPS, PAD, WHO, whoAt, type Where } from './ball';
import { clamp, read, smooth } from './grid';

export { GROWN } from './pile-switch';

const RADIUS = 6_371_000;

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
type Stands = { wall: number; stone: number; whole: Float64Array };
/** What a bed's curve lies under the height itself, on the whole: given back, or the land would sink. */
function lackOf(b: Bed, s: Stands, k: number): number {
  const wall = b.wall * s.whole[k];
  const stone = b.stone * s.whole[k];
  const [aw, as] = [wall / s.wall, stone / s.stone];
  // (From the bed's foot: so far the curve has fallen behind when the stone begins, and when the wall does.)
  const x = stone - as + wall - aw;
  const y = wall - aw;
  return (((b.thick - as - aw) * x) / 2 + (as * (x + y)) / 2 + (aw * y) / 2) / b.thick;
}
/** A height of the pile drawn through its beds. Rising everywhere. */
function drawnUp(p: Pile, z: number, s: Stands): number {
  find(p, z);
  const { k, foot } = IN;
  const b = p.beds[k];
  const r = z - foot - b.z;
  const wall = b.wall * s.whole[k];
  const stone = b.stone * s.whole[k];
  const [aw, as] = [wall / s.wall, stone / s.stone];
  const soft = b.thick - aw - as;
  let v = b.thick - wall - stone;
  if (r <= soft) v *= r / soft;
  else if (r <= soft + as) v += (r - soft) * s.stone;
  else v = b.thick - (b.thick - r) * s.wall;
  // (Given back: evenly from the middle of one bed to the middle of the next.)
  const t = r / b.thick - 0.5;
  const o = t < 0 ? (k + MANY - 1) % MANY : (k + 1) % MANY;
  const far = (b.thick + p.beds[o].thick) / 2;
  const own = lackOf(b, s, k);
  const back = own + ((lackOf(p.beds[o], s, o) - own) * Math.abs(t) * b.thick) / far;
  return foot + b.z + v + back;
}

/* ------------------------------------------------------------------ where */

/** What a piece hands down: every so many of its samples how much of its beds the land shows (0 to 1) and how dry it is; and on each sample how steep the calm land is, its height, and how high it stands over its great river. */
export type Shown = { much: Float32Array; /** What the beds take from the land over some 25 kilometres (metres): given back, so its mean stays. */ takes: Float32Array; steep: Float32Array; dry: Float32Array; calm: Float32Array; over: Float32Array };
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
/** How much rain is dry (0 to 1). */
const DRY = [0.42, 0.2];
/** The steepest a wall stands (metres a metre), and at the most so many times as steep as the land: wet, dry. */
const WALL = [2.4, 2.9];
const TIMES = [3.2, 85];
const STONE = 0.64;
/** By a great river the land stands at the most so many times as high over it as it did: wet, dry. A gorge has sides, and is no slot. */
const OVER = [4, 24];
/** Half of what is given back broadly is taken from so many samples of the first level to either side, twice over (some 25 kilometres in all). */
const BROAD = 4;
/** So much of what is narrower than a wall is tall goes into the line it takes; and stays on it as ribs. */
const FOLLOWS = 0.15;
const RIBS = [0.5, 0.35];
/** Rivers with so much water (square metres of full rain) cut through the beds: the land beside them is never laid under them. */
export const GREAT = 1.2e7;
/** A wall is cut back unevenly: waves so long (metres), and how far each moves it (metres aside). */
const LONG = [5200, 2100, 870, 390];
const ASIDE = [420, 230, 110, 45];
/** Where a bed thins out: over such a length (metres). */
const THINS = 11000;

/** What a piece's parents hand down, read at a place. */
type Over = { shown?: Shown };

/** The three slow things on a net of every eighth sample. At the first level they are read off the land itself, else off the parents. Null: no beds here. */
function slowly(o: Where, h: Float32Array, rain: (x: number, y: number) => number, at: Float64Array, over: ReadonlyMap<number, Over>): Pick<Shown, 'much' | 'dry' | 'takes'> | null {
  const much = new Float32Array(FEWS * FEWS);
  const dry = new Float32Array(FEWS * FEWS);
  const takes = new Float32Array(FEWS * FEWS);
  const cut = PAD - EDGE;
  let any = false;
  for (let j = 0; j < FEWS; j += 1) for (let i = 0; i < FEWS; i += 1) {
    const k = j * FEWS + i;
    const [x, y] = [i * FEW + cut, j * FEW + cut];
    dry[k] = smooth(DRY[0], DRY[1], rain(x, y));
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

/** Each sample the mean of those within `BROAD` of it. */
function broadly(g: Float32Array): Float32Array<ArrayBuffer> {
  const [a, b] = [new Float32Array(N * N), new Float32Array(N * N)];
  for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1) for (let q = -BROAD; q <= BROAD; q += 1) a[y * N + x] += g[y * N + clamp(x + q, 0, N - 1)] / (2 * BROAD + 1);
  for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1) for (let q = -BROAD; q <= BROAD; q += 1) b[y * N + x] += a[clamp(y + q, 0, N - 1) * N + x] / (2 * BROAD + 1);
  return b;
}

/**
 * THE BEDS LAID on a grown piece: its height drawn through them, into `out` (N samples a side; where there are none, as it is). `h` the bare land and `from` the land above it was grown from (metres), `cell` a sample, `rain` 0 to 1 at a sample, `at` each
 * sample's place, `still`: ground whose height is given (sea, lakes, ice, beds and floors of rivers). `base`: how high the great river lies that a sample's water runs to. `soft` reads a kept square along a curve. Null: no beds here.
 */
export function beddedIn(w: World, o: Where, h: Float32Array, from: Float32Array, cell: number, rain: (x: number, y: number) => number, at: Float64Array, still: (c: number) => boolean, base: Float32Array, over: ReadonlyMap<number, Over>, soft: (g: Float32Array, x: number, y: number) => number, out: Float32Array): Shown | null {
  const slow = slowly(o, h, rain, at, over);
  if (slow === null) return null;
  const pile = pileOf(w);
  const cut = PAD - EDGE;
  const calm = new Float32Array(N * N);
  const stands: Stands = { wall: 1, stone: 1, whole: new Float64Array(MANY) };
  // (How whole each bed is, asked for at every sixteenth sample or so: it changes over kilometres. Kept for the four corners about.)
  const step = FEW;
  const nets = Math.floor((N - 1) / step) + 2;
  const wholes = new Map<number, Float64Array>();
  const wholeAt = (i: number, j: number): Float64Array => {
    const key = j * nets + i;
    let v = wholes.get(key);
    if (v === undefined) {
      v = new Float64Array(MANY);
      const c = Math.min(N - 1, j * step) * N + Math.min(N - 1, i * step);
      const f = RADIUS / THINS;
      for (let k = 0; k < MANY; k += 1) v[k] = smooth(-0.62 + 0.4 * (pile.beds[k].wall < 100 ? 1 : 0), 0.1, snoise(w.contNoise, at[c * 3] * f + 7.7 * k, at[c * 3 + 1] * f - 3.1 * k, at[c * 3 + 2] * f)) * (pile.beds[k].wall < 100 ? 1 : 0.75) + (pile.beds[k].wall < 100 ? 0 : 0.25);
      wholes.set(key, v);
    }
    return v;
  };
  const steeps = new Float32Array(N * N);
  for (let c = 0; c < N * N; c += 1) {
    calm[c] = h[c];
    if (o.l <= FIRST + 1) continue;
    const m = whoAt(o.l - 1, at[c * 3], at[c * 3 + 1], at[c * 3 + 2]);
    let sum = 0;
    for (let q = 0; q < m; q += 1) {
      const s = over.get(WHO.name[q])?.shown;
      sum += WHO.k[q] * (s === undefined ? from[c] : soft(s.calm, WHO.x[q], WHO.y[q]));
      if (o.l > SLOPES) steeps[c] += WHO.k[q] * (s === undefined ? LEAST : read(s.steep, KEEPS, WHO.x[q], WHO.y[q]));
    }
    calm[c] = sum + FOLLOWS * (h[c] - from[c]);
  }
  // (How steep the calm land is over some 400 metres: as the last level tells that has samples enough for it.)
  if (o.l <= SLOPES) {
    const r = o.l === SLOPES ? 2 : 1;
    for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1) {
      const c = clamp(y, r, N - 1 - r) * N + clamp(x, r, N - 1 - r);
      const [gx, gy] = [calm[c + r] - calm[c - r], calm[c + r * N] - calm[c - r * N]];
      steeps[y * N + x] = Math.max(LEAST, Math.sqrt(gx * gx + gy * gy) / (2 * r * cell));
    }
  }
  const want = new Float32Array(N * N);
  const by = new Float32Array(N * N);
  const drys = new Float32Array(N * N);
  /** The great river cuts through all beds: by it the land is as it was, and nothing is laid under it. */
  const settle = (c: number, takes: number, dry: number): void => {
    const high = Math.max(0, h[c] - base[c]);
    const v = h[c] + by[c] * smooth(0, 20, high) * (want[c] - takes);
    out[c] = base[c] + clamp(v - base[c], 0.1 * high, (OVER[0] + (OVER[1] - OVER[0]) * dry) * high);
  };
  for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1) {
    const c = y * N + x;
    const quiet = calm[c];
    out[c] = h[c];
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
    const [w00, w10, w01, w11] = [wholeAt(i, j), wholeAt(i + 1, j), wholeAt(i, j + 1), wholeAt(i + 1, j + 1)];
    for (let k = 0; k < MANY; k += 1) stands.whole[k] = (w00[k] * (1 - s) + w10[k] * s) * (1 - t) + (w01[k] * (1 - s) + w11[k] * s) * t;
    // Cut back unevenly: here far, there hardly at all.
    let aside = 0;
    for (let k = 0; k < LONG.length; k += 1) {
      if (LONG[k] < 3 * cell) break;
      const f = RADIUS / LONG[k];
      aside += ASIDE[k] * snoise(k % 2 === 0 ? w.hillNoise : w.warpNoise, at[c * 3] * f + 5.1 * k, at[c * 3 + 1] * f, at[c * 3 + 2] * f - 9.3 * k);
    }
    const rag = 0.5 + 0.9 * snoise(w.contNoise, (at[c * 3] * RADIUS) / 9000, (at[c * 3 + 1] * RADIUS) / 9000 + 4.4, (at[c * 3 + 2] * RADIUS) / 9000);
    const z = quiet + UNDER + aside * steep * clamp(rag, 0.08, 1.4);
    // A sample is the mean of the ground in it.
    const wide = (steep * cell) / 2;
    let up = 0;
    if (wide < 5) up = drawnUp(pile, z, stands);
    else for (let q = -2; q <= 2; q += 1) up += drawnUp(pile, z + (q * wide) / 2, stands) / 5;
    const ribs = RIBS[0] + (RIBS[1] - RIBS[0]) * dry;
    const to = up - UNDER + ribs * (h[c] - quiet);
    want[c] = to - h[c];
    by[c] = much;
    if (o.l !== FIRST) settle(c, read(slow.takes, FEWS, u, v), dry);
    else drys[c] = dry;
  }
  if (o.l === FIRST) {
    // (What all of it takes, broadly: worked out here, where a piece sees far enough, and handed down.)
    let g = new Float32Array(N * N);
    for (let c = 0; c < N * N; c += 1) if (by[c] > 0) {
      settle(c, 0, drys[c]);
      g[c] = out[c] - h[c];
    }
    g = broadly(broadly(g));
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
  return { ...slow, steep: keep(steeps), calm: keep(calm), over: keep(high) };
}
