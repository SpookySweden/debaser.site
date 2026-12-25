/**
 * THE LAND'S BONES: BEDS (`docs/lanes/land-bones/REPORT.md`, 4 and 5). Rock lies in hard and soft beds, one pile through the whole world. Up a hard one the ground climbs steeply, up a soft one it lies back: so the height is drawn through one rising
 * curve, told by the height in the pile alone, and a cliff runs level round every hill, whoever asks. The pile leans, is bowed, and is broken along a few great steps (a place's own, slow), so the beds dip under and come up again.
 *
 * Every level adds only what it can show and the one above could not: the curve as a sample sees it, less the curve as a sample four times as wide sees it. So it is laid once, and the means stay.
 */
import { hash32, snoise } from '../noise';
import type { World } from '../planet';
import { clamp, smooth } from './grid';

/** Pairs of beds in the pile, soft below and hard above, before it begins again; each so thick (metres), the hard one such a share of it and so many times as steep as the ground on the whole. */
const PAIRS = 24;
type Pile = { at: Float64Array; hard: Float64Array; /** By how much the curve lies under the height at the foot of the hard bed: the most. */ dip: Float64Array; whole: number; lean: Float64Array };
const piles = new WeakMap<World, Pile>();
function pileOf(w: World): Pile {
  const had = piles.get(w);
  if (had !== undefined) return had;
  const r = (k: number, n: number): number => hash32(w.seed, 9100 + k, n) / 4294967296;
  const at = new Float64Array(PAIRS + 1);
  const hard = new Float64Array(PAIRS);
  const dip = new Float64Array(PAIRS);
  for (let k = 0; k < PAIRS; k += 1) {
    // (Most are low, a few great: the square of an even chance.)
    const u = r(k, 1);
    const thick = 45 + 190 * u * u;
    at[k + 1] = at[k] + thick;
    hard[k] = thick * (0.16 + 0.24 * r(k, 2));
    const climbs = 2.6 + 1.6 * r(k, 3);
    // (Up the soft one the ground gains less than it should, up the hard one it makes up for it: at each pair's top the curve is the height again.)
    dip[k] = hard[k] * (1 - 1 / climbs);
  }
  const lean = new Float64Array(3);
  for (let k = 0; k < 3; k += 1) lean[k] = 2 * r(99, k) - 1;
  const made = { at, hard, dip, whole: at[PAIRS], lean };
  piles.set(w, made);
  return made;
}
/** Which pair a height in the pile (0 to its whole) lies in. */
function pairAt(p: Pile, z: number): number {
  let a = 0;
  let b = PAIRS;
  while (b - a > 1) {
    const m = (a + b) >> 1;
    if (p.at[m] <= z) a = m;
    else b = m;
  }
  return a;
}
/** Up the rock by so much the hard bed starts: measured in heights BEFORE drawing, a hard bed takes only a part of its own thickness. */
const footOf = (p: Pile, k: number): number => p.at[k + 1] - (p.hard[k] - p.dip[k]);
/** The area under (drawn less height) within pair `k`, from its foot to `u` metres up it. */
function areaIn(p: Pile, k: number, u: number): number {
  const top = p.at[k + 1] - p.at[k];
  const d = p.dip[k];
  if (u <= 0) return 0;
  if (u >= top) return (-d * top) / 2;
  const foot = footOf(p, k) - p.at[k];
  if (u <= foot) return (-d * u * u) / foot / 2;
  const v = (u - foot) / (top - foot);
  return (-d * foot) / 2 - d * (u - foot) * (1 - v / 2);
}

/** How far the pile is bowed (metres) and over what length; how high its breaks are, and how far apart. */
const BOW = 420;
const BOW_LONG = 90e3;
const BREAKS = 3;
const BREAK = 230;
const BREAK_LONG = 210e3;
const R = 6_371_000;
/** How far up the pile the sea's level is at a place (metres), in two parts that change slowly: its lean and its bow into 0, how many breaks lie before it into 1. */
export const UNDER = new Float64Array(2);
export function pileParts(w: World, x: number, y: number, z: number): void {
  const { lean } = pileOf(w);
  const f = R / BOW_LONG;
  const g = R / BREAK_LONG;
  UNDER[0] = 20000 + 4000 * (lean[0] * x + lean[1] * y + lean[2] * z) + BOW * snoise(w.contNoise, x * f - 3.3, y * f + 7.7, z * f);
  UNDER[1] = snoise(w.ridgeNoise, x * g + 5.1, y * g - 2.7, z * g + 9.4) * BREAKS;
}
/** ...and of the two: a break is a step, there and nowhere else. */
export const pileOfParts = (slow: number, breaks: number): number => slow + BREAK * Math.floor(breaks);
export function pileUnder(w: World, x: number, y: number, z: number): number {
  pileParts(w, x, y, z);
  return pileOfParts(UNDER[0], UNDER[1]);
}
/** Beds are laid by levels whose samples are no wider than this (metres). */
export const BEDS_FROM = 200;
/** A bed thins out and comes again (every some kilometres, each bed for itself), or it would lie round every hill alike. */
const THIN_LONG = 7e3;

/** A sample whose ground takes up so many metres of height shows no beds. */
const NONE = 160;

/** Ground that falls less than this on the whole shows no bed; and from here all. */
const SHOWS = 0.07;
const SHOWS_ALL = 0.24;
/** How much of the beds a rainy land shows: soil and woods lie over the rest. */
const RAINY = 0.8;
/** So near over its water (metres) what falls from a cliff lies at its foot, and no bed shows. */
const WASHED = 40;
/**
 * What a level adds to the height `h` (metres) at a place: `under` from `pileUnder`; `steep` how the land above falls there; `cell` its samples' width; `over` how far it stands over its water (by the water nothing is moved); `dry` 0 to 1.
 */
export function bedIn(w: World, x: number, y: number, z: number, h: number, under: number, steep: number, cell: number, over: number, dry: number): number {
  const much = smooth(SHOWS, SHOWS_ALL, steep) * (RAINY + (1 - RAINY) * dry) * smooth(0, WASHED, over);
  if (much <= 0) return 0;
  const wide = Math.max(1, Math.min(steep, 1.2) * cell);
  const own = smooth(NONE, NONE / 2, wide);
  if (own <= 0) return 0;
  const p = pileOf(w);
  const above = smooth(NONE, NONE / 2, 4 * wide);
  // (The level above has moved this ground already, by what it saw of the beds: from where it was, not from where it is, one reads how it lies in them.)
  let at = h + under;
  if (above > 0) {
    const is = at;
    for (let turn = 0; turn < 2; turn += 1) at = is - much * above * seenAt(w, p, x, y, z, at, 4 * wide);
  }
  const far = above > 0 ? above * seenAt(w, p, x, y, z, at, 4 * wide) : 0;
  const near = seenAt(w, p, x, y, z, at, wide);
  return much * (own * near - far);
}
/** The curve (drawn less height) as a sample sees it whose ground takes up `wide` metres of height round `at` in the pile: pair by pair, each thinned for itself, so nothing jumps from one to the next. */
function seenAt(w: World, p: Pile, x: number, y: number, z: number, at: number, wide: number): number {
  const low = at - wide / 2;
  let n = Math.floor(low / p.whole);
  let k = pairAt(p, low - n * p.whole);
  let sum = 0;
  for (;;) {
    const foot = n * p.whole + p.at[k];
    if (foot >= at + wide / 2) break;
    const thin = thinAt(w, x, y, z, k, n);
    if (thin > 0) {
      const u = at - foot;
      sum += (thin * (areaIn(p, k, u + wide / 2) - areaIn(p, k, u - wide / 2))) / wide;
    }
    k += 1;
    if (k === PAIRS) {
      k = 0;
      n += 1;
    }
  }
  return sum;
}
const thinAt = (w: World, x: number, y: number, z: number, k: number, n: number): number => clamp(0.85 + 1.1 * snoise(w.hillNoise, (x * R) / THIN_LONG + 17.3 * k, (y * R) / THIN_LONG - 4.1 * k, (z * R) / THIN_LONG + 6.7 * n), 0, 1);

/** How much a wall may stand steeper at a height of the land for the hard bed there, 0 to 1. */
export function wallIn(w: World, x: number, y: number, z: number, h: number, under: number, steep: number): number {
  const much = smooth(SHOWS, SHOWS_ALL, steep);
  if (much <= 0) return 0;
  const p = pileOf(w);
  const at = h + under;
  const n = Math.floor(at / p.whole);
  const k = pairAt(p, at - n * p.whole);
  return at < n * p.whole + p.at[k + 1] - p.hard[k] ? 0 : much * thinAt(w, x, y, z, k, n);
}

/** What rock looks out at a height of the finished land, for whoever draws it: how hard (0 a soft bed, to 1 a hard one, thinned as it is there); `low` and `high` where its bed begins and ends (metres over the sea). */
export const ROCK = { hard: 0, low: 0, high: 0 };
export function rockIn(w: World, x: number, y: number, z: number, h: number): number {
  const p = pileOf(w);
  const under = pileUnder(w, x, y, z);
  const at = h + under;
  const n = Math.floor(at / p.whole);
  const k = pairAt(p, at - n * p.whole);
  const from = n * p.whole + p.at[k + 1] - p.hard[k];
  const is = at >= from;
  ROCK.low = (is ? from : n * p.whole + p.at[k]) - under;
  ROCK.high = (is ? n * p.whole + p.at[k + 1] : from) - under;
  ROCK.hard = is ? thinAt(w, x, y, z, k, n) : 0;
  return ROCK.hard;
}
