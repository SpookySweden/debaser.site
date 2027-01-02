/**
 * EVERY SPECK A SUN, THE LAW: a galaxy's suns, none of them kept. Space is laid out in boxes, a size for each brightness; how thick suns lie in a box and its own number say how many it holds and where each
 * stands. So a sun is ONE WHOLE NUMBER, its address (which brightness, which box, which life there, its place in the box), and the same number makes the same sun for everybody, in any order, at any time.
 *
 * Step 1: the brightest seven kinds only (as bright as Vega or brighter), some tens of millions in a spiral, the next one some 36 light-years off.
 *
 * THE SAME FOR EVERYBODY: after `tablesOf` there are only whole numbers and + - * / and floor, which every browser does alike to the last digit (`exp`, `sin` and `pow` need not be: they are used only for the
 * table, which is rounded to whole numbers). The kernel (`suns-by-address-kernel.ts`, from `Temp/every-speck/crowd.c`) does the very same sums; the check holds it to that.
 *
 * WHERE suns lie is a map without time. WHETHER one shines is its own life: time is cut into lives (`lasts`), a box holds suns anew for each, and each is born somewhere in its life's stretch. A sun that dies
 * never comes back under its number: the next one there is another, elsewhere in the box.
 *
 * PURE: no clock, no random, no state. Lengths are light-years, the galaxy's middle at 0, its disc flat in x and z. `LAW_VERSION` goes into every address that is kept anywhere: change a number here and raise it,
 * for an old address then means another sun.
 */
import type { FieldAt } from './field';

export const LAW_VERSION = 4;

/** One brightness. `bright`: its absolute magnitude; `box`: how wide its boxes are; `each`: how many one holds where suns lie as thick as 26,000 light-years out (in 65,536ths); `high`: how far they lie out of the disc's middle; `lasts`: how long one shines, in steps of the book (`book.ts` STEPS, by its 'root' law: the one that leaves time to see them); `shines`: its light as the eye has it from one distance (the faintest kind: 1). */
export type Kind = { readonly bright: number; readonly box: number; readonly each: number; readonly high: number; readonly lasts: number; readonly shines: number };
/* (How many of each: Allen's table, so many a cubic parsec: 10 ^ -8, -7.2, -6.6, -5.9, -5.3, -4.7, -4. Lives: 40, 25, 15, 9.5, 6.8, 4.6 and 3 Suns by `sun-fate.ts` and `book.ts` shownOf.) */
export const KINDS: readonly Kind[] = [
  { bright: 0, box: 128, each: 396_107, high: 900, lasts: 90, shines: 1 },
  { bright: -1, box: 256, each: 632_272, high: 620, lasts: 53, shines: 1.585 },
  { bright: -2, box: 256, each: 158_822, high: 420, lasts: 35, shines: 2.512 },
  { bright: -3, box: 512, each: 319_154, high: 320, lasts: 63, shines: 3.981 },
  { bright: -4, box: 1024, each: 509_440, high: 280, lasts: 52, shines: 6.31 },
  { bright: -5, box: 1024, each: 127_978, high: 260, lasts: 45, shines: 10 },
  { bright: -6, box: 2048, each: 162_258, high: 260, lasts: 40, shines: 15.85 },
];
/** From this kind on they are young: they lie by the arms' gas. */
export const YOUNG_FROM = 2;
/** ...but the brightest that a small old sun can swell to (the tip of the red giants, about two magnitudes over Vega): the swollen ones of this kind are old suns, and go on coming when no more suns are made. */
export const TIP = 2;
/** The steps of a cycle (`book.ts` STEPS). */
export const STEPS = 1200;
/** When a galaxy's first suns light if nobody says otherwise (`rails.ts` IGNITE), and how many steps after its own it is an old one: then its disc has been stirred up, and it makes no more suns to speak of. */
export const LIT = 300, OLD = 330;

/** The map of how thick they lie: so many squares a side, each so wide; a number of `ONE` is as thick as 26,000 light-years out. Three grains of it, each the mean of four of the last: 512, 1,024 and 2,048 wide. */
export const SIDE = 256, SQUARE = 512, ONE = 4096;
const MIDDLE = (SIDE * SQUARE) / 2;
export type Tables = { /** The galaxy's own number, which all its boxes are dealt from. */ readonly seed: number; /** The step its first suns lit at (`book.ts` from): its age is counted from there. */ readonly lit: number; /** Old and young, three grains each, one after another (`GRAINS`). */ readonly lies: Uint16Array; /** How much dust lies in each square, 0 to 255. */ readonly dust: Uint8Array };
export const GRAINS = [0, SIDE * SIDE, SIDE * SIDE + (SIDE * SIDE) / 4] as const;
export const GRAINS_ALL = SIDE * SIDE + (SIDE * SIDE) / 4 + (SIDE * SIDE) / 16;

type Mapped = { readonly seed: number; readonly radius: number; readonly at: (x: number, y: number, z: number) => FieldAt };
/** A galaxy's tables, from its field as it is young (which has no time in it). `lyPerUnit`: light-years to one of the galaxy's own. Made some rows at a time, so that no picture waits for all of them: each call makes `rows` more, and gives the tables once all `SIDE` are there. */
export function tablesBy(field: Mapped, lyPerUnit: number, lit = LIT): (rows: number) => Tables | null {
  const lies = new Uint16Array(GRAINS_ALL * 2), dust = new Uint8Array(SIDE * SIDE);
  // (As thick as 26,000 light-years out, midway between an arm and a gap: `field.ts` starsScale, starsLift.)
  const thick = 1 / (0.75 * Math.exp(-26_000 / lyPerUnit / (0.3 * field.radius)));
  let row = 0;
  const made = (to: number): void => { for (; row < to; row += 1) for (let i = 0; i < SIDE; i += 1) {
    const at = field.at(((i + 0.5) * SQUARE - MIDDLE) / lyPerUnit, 0, ((row + 0.5) * SQUARE - MIDDLE) / lyPerUnit), n = row * SIDE + i, old = at.stars * thick;
    lies[n] = Math.min(65_535, Math.round(Math.min(15, old) * ONE));
    lies[GRAINS_ALL + n] = Math.min(65_535, Math.round(Math.min(15, old * (0.35 + 2.4 * at.young)) * ONE));
    dust[n] = Math.round(at.dust * 255);
  } };
  return (rows) => {
    made(Math.min(SIDE, row + rows));
    return row < SIDE ? null : { seed: field.seed >>> 0, lit: Math.round(lit), lies: coarser(lies), dust };
  };
}
/** All of them at once. */
export const tablesOf = (field: Mapped, lyPerUnit: number, lit?: number): Tables => tablesBy(field, lyPerUnit, lit)(SIDE) as Tables;
/** The two coarser grains of the map, each the mean of four of the last. */
function coarser(lies: Uint16Array): Uint16Array {
  for (const from of [0, GRAINS_ALL]) for (const g of [1, 2]) {
    const side = SIDE >> g, was = from + GRAINS[g - 1], to = from + GRAINS[g];
    for (let j = 0; j < side; j += 1) for (let i = 0; i < side; i += 1) {
      const row = was + 2 * j * (2 * side) + 2 * i;
      lies[to + j * side + i] = (lies[row] + lies[row + 1] + lies[row + 2 * side] + lies[row + 2 * side + 1]) >> 2;
    }
  }
  return lies;
}

/** The dice: whole numbers of 32 bits. */
export function mix(h: number): number {
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}
export const num = (a: number, b: number, c: number, s: number): number => mix(Math.imul(a, 0x9e3779b1) ^ mix(Math.imul(b, 0x85ebca6b) ^ mix(Math.imul(c, 0xc2b2ae35) ^ s)));
const PART = 1 / 4_294_967_296;

/** CLOUDS AND GAPS: suns are born in clouds, so they lie in them: a smooth number 0 to 1 over space, a hill every `wide` light-years. */
function hills(x: number, y: number, z: number, wide: number, s: number): number {
  const X = Math.floor(x / wide), Y = Math.floor(y / wide), Z = Math.floor(z / wide), u = x / wide - X, v = y / wide - Y, w = z / wide - Z;
  const a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), c = w * w * (3 - 2 * w);
  const row = (j: number, k: number): number => { const p = num(X, Y + j, Z + k, s) * PART, q = num(X + 1, Y + j, Z + k, s) * PART; return p + (q - p) * a; };
  const p = row(0, 0), q = row(1, 0), r = row(0, 1), t = row(1, 1), lo = p + (q - p) * b, hi = r + (t - r) * b;
  return lo + (hi - lo) * c;
}
/** How many times thicker than the mean they lie at a place: a quarter in a gap, some five times in a cloud. */
export function cloudAt(seed: number, x: number, y: number, z: number): number {
  const s = hills(x, y, z, 1400, seed ^ 0x51ed270b) * 0.56 + hills(x, y, z, 460, seed ^ 0x2c1b3c6d) * 0.44;
  const t = s < 0.3 ? 0 : s > 0.78 ? 1 : (s - 0.3) / 0.48;
  return 0.25 + 4.8 * t * t * t;
}
/** How thick they lie `up` light-years out of the disc's middle, for a kind that lies `high`. */
export const upOf = (up: number, high: number): number => { const v = up / high, q = 1 / (1 + 0.5 * v * v); return q * q; };

/**
 * STIRRED UP: an old disc is a thicker one. Passing clouds and arms stir its suns, and with the years they swing higher, in step with their age (so it is measured in ours: some 300 light-years high the young ones, 1,000 the old). The young
 * kinds don't live to see it. The two faintest are the old swollen ones: `high` is how they lie till the galaxy is `OLD`, from then on they lie higher as its age has grown since.
 */
const MOST_STIRRED = 2;
/** Of `TIP` only the old suns are left: they lie as the other old ones do, and all are swollen. */
const oldOnly = (e: number, lit: number): boolean => ((e + 0.5) * KINDS[TIP].lasts - lit - OLD) / FADES_OUT >= 1 - SWOLLEN[TIP] / 256;
export function highOf(k: number, e: number, lit: number): number {
  const { high, lasts } = KINDS[k], years = ((e + 0.5) * lasts - lit) / OLD;
  if (k === TIP && oldOnly(e, lit)) return KINDS[0].high * Math.min(MOST_STIRRED, years);
  return k >= YOUNG_FROM || years <= 1 ? high : high * Math.min(MOST_STIRRED, years);
}
/** How far out of the disc's middle a kind can ever be found. */
export const topOf = (k: number): number => (k === TIP ? KINDS[0] : KINDS[k]).high * FLAT * (k >= YOUNG_FROM && k !== TIP ? 1 : MOST_STIRRED);

/**
 * NO MORE ARE MADE: a galaxy that has used its gas makes hardly any new suns, and the bright short-lived ones are the first to be missed (`field.ts` YOUNG_LINE: none from six tenths of its life on). So of the young kinds fewer and fewer are born once it is `OLD`, and
 * after `FADES_OUT` steps only `STRAYS` of them, where a little gas was left. (Those that are still born are the same suns as ever.) Of the red giants at their brightest (`TIP`) as many as were old suns all along.
 */
const FADES_OUT = 120, STRAYS = 0.03;
export function bornOf(k: number, e: number, lit: number): number {
  const past = ((e + 0.5) * KINDS[k].lasts - lit - OLD) / FADES_OUT;
  const left = k === TIP ? SWOLLEN[k] / 256 : STRAYS;
  return k < YOUNG_FROM || past <= 0 ? 1 : past >= 1 - left ? left : 1 - past;
}

/** How many suns box (a, b, c) of a kind holds of life `e`. */
export function many(t: Tables, k: number, a: number, b: number, c: number, e: number): number {
  const { box, each } = KINDS[k], high = highOf(k, e, t.lit), x = (a + 0.5) * box, y = (b + 0.5) * box, z = (c + 0.5) * box;
  const g = box <= 512 ? 0 : box === 1024 ? 1 : 2, side = SIDE >> g, square = SQUARE << g, i = Math.floor((x + MIDDLE) / square), j = Math.floor((z + MIDDLE) / square);
  if (i < 0 || j < 0 || i >= side || j >= side || y > high * FLAT || y < -high * FLAT) return 0;
  const lies = t.lies[(k >= YOUNG_FROM ? GRAINS_ALL : 0) + GRAINS[g] + j * side + i];
  if (lies === 0) return 0;
  const all = (each * PARTS) * bornOf(k, e, t.lit) * (lies / ONE) * upOf(y, high) * (box <= 512 ? cloudAt(t.seed, x, y, z) : 1);
  return Math.min(MOST, Math.floor(all + (boxOf(t, k, a, b, c, e) & 65_535) * PARTS));
}
const PARTS = 1 / 65_536;
/** Farther out of the disc than so many times what it lies thick there are none of a kind (fewer than one in a hundred would). */
const FLAT = 4.5;
/** A box's own number, for one of its lives. */
const boxOf = (t: Tables, k: number, a: number, b: number, c: number, e: number): number => num(a, b, c, mix(t.seed ^ Math.imul(k + 1, 0x9e3779b1) ^ Math.imul(e + 1, 0x27d4eb2f)));

/** The address: kind (5 bits, room for the 22 there will be), box (12, 9, 12), life (6), place in it (8). 52 bits: a whole number is exact up to 53. */
const HALF = 2048, TALL = 256, LIVES = 64, MOST = 255;
export const addressOf = (k: number, a: number, b: number, c: number, e: number, i: number): number => ((((k * (2 * HALF) + (a + HALF)) * (2 * TALL) + (b + TALL)) * (2 * HALF) + (c + HALF)) * LIVES + e) * (MOST + 1) + i;
export function opened(address: number): { k: number; a: number; b: number; c: number; e: number; i: number } {
  let n = address;
  const take = (of: number): number => { const v = n % of; n = (n - v) / of; return v; };
  const i = take(MOST + 1), e = take(LIVES), c = take(2 * HALF) - HALF, b = take(2 * TALL) - TALL, a = take(2 * HALF) - HALF;
  return { k: n, a, b, c, e, i };
}

/** A sun, from its address alone. */
export type FarSun = {
  readonly address: number; readonly k: number;
  /** Where, in light-years from the galaxy's middle. */
  readonly x: number; readonly y: number; readonly z: number;
  /** Its light as the eye has it, from one distance (the faintest kind's middle one: 1). */
  readonly shines: number;
  /** Which of the 32 inks it has: 0 to 15 the blue and white ones, 16 to 31 the swollen gold and red. */
  readonly ink: number;
  /** When it lights and when it is over, in steps of a cycle. */
  readonly born: number; readonly dies: number;
  /** Its own two numbers, of 32 bits each: all that is ever made of it (its worlds) is dealt from both. */
  readonly seeds: readonly [number, number];
};
/** So many in 256 stand in knots, the crowds they were born in; and how many in 256 of each kind are swollen old ones. */
const KNOTTED = 110;
export const SWOLLEN = [150, 118, 90, 70, 60, 50, 40] as const;
/**
 * ...and how many of those that live their life `e`. In a galaxy that makes no more suns the white and blue ones are gone one life later, and only swollen ones carry its light: so of the two faintest kinds, once it is `OLD` (and of `TIP`, once only its old suns are left).
 * (Of the brighter kinds hardly any are left then: `bornOf`.)
 */
export function swollenOf(k: number, e: number, lit: number): number {
  const { lasts } = KINDS[k], past = ((e + 0.5) * lasts - lit - OLD) / lasts;
  if (k === TIP && oldOnly(e, lit)) return 256;
  return k >= YOUNG_FROM || past <= 0 ? SWOLLEN[k] : SWOLLEN[k] + Math.floor((256 - SWOLLEN[k]) * Math.min(1, past));
}
/** Sun `i` of a box whose own number is `h`. */
function sunIn(t: Tables, k: number, a: number, b: number, c: number, e: number, i: number): FarSun {
  const { box, shines, lasts } = KINDS[k], h = boxOf(t, k, a, b, c, e), dice = num(h, i, 4, 17), when = num(h, i, 5, 19);
  let u = num(h, i, 1, 7) * PART, v = num(h, i, 2, 11) * PART, w = num(h, i, 3, 13) * PART;
  if ((dice & 255) < KNOTTED) {
    // (Round its middle, thicker inward: never farther out than the box.)
    const m = mix(h ^ 0x5bd1e995), p = u + u - 1, q = v + v - 1, r = w + w - 1, in_ = 0.066 * (p * p + q * q + r * r);
    u = 0.2 + 0.6 * ((m & 1023) / 1024) + in_ * p;
    v = 0.2 + 0.6 * (((m >>> 10) & 1023) / 1024) + in_ * q;
    w = 0.2 + 0.6 * (((m >>> 20) & 1023) / 1024) + in_ * r;
  }
  const born = (e + when * PART) * lasts;
  return {
    address: addressOf(k, a, b, c, e, i), k, x: (a + u) * box, y: (b + v) * box, z: (c + w) * box,
    shines: shines * (0.8 + 0.45 * (((dice >>> 8) & 255) / 256)),
    ink: ((dice >>> 16) & 15) + (((dice >>> 20) & 255) < swollenOf(k, e, t.lit) ? 16 : 0),
    born, dies: born + lasts, seeds: [num(h, i, 6, 23), num(h, i, 7, 29)],
  };
}
/** The sun of an address; null where there is none (a number nobody was given). */
export function sunAt(t: Tables, address: number): FarSun | null {
  if (!Number.isSafeInteger(address) || address < 0) return null;
  const { k, a, b, c, e, i } = opened(address);
  return KINDS[k] === undefined || i >= many(t, k, a, b, c, e) ? null : sunIn(t, k, a, b, c, e, i);
}
/** All the suns of a box's life. */
export function sunsIn(t: Tables, k: number, a: number, b: number, c: number, e: number): FarSun[] {
  return Array.from({ length: many(t, k, a, b, c, e) }, (_, i) => sunIn(t, k, a, b, c, e, i));
}
/** How much of its light a sun gives at a moment (`step`, 0 to STEPS): it comes up and goes out over `FADES` of its life. */
export const FADES = 0.07;
export const shiningAt = (sun: Pick<FarSun, 'born' | 'dies'>, step: number): number => Math.max(0, Math.min(1, Math.min(step - sun.born, sun.dies - step) / (FADES * (sun.dies - sun.born))));
