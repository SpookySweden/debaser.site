import { SCALE } from './whole-ink';
import { thickOf } from './whole-points';
import type { Eye } from './whole-view';

/**
 * THE WHOLE ROAD, its laws: where a grain of the web lies, how much light it gives, and when it is a dot of its own. ONE file, with no page and no card in it, read by both who draw: the graphics card (`whole-card.ts`, whose code is written out
 * of these very numbers) and the processor (`whole-grains.ts`). Everything goes by a grain's OWN distance from the eye, never by the zoom: near ones are dots while far ones are still glow, in one picture.
 *
 * Matter is a cloth of pieces, each hung between eight dots that gravity has moved (`whole-matter.ts`), and all of it lies on THREADS: lines that began straight through the cloth, along each of its three ways, and run on from piece to piece where gravity
 * has taken them. Every thread has a number of its own and keeps it. From far they can't be told apart, and add up to a glow. Nearer, only so many of them show as can stand side by side ON THE PICTURE, by their numbers; where a rope opens the others come in,
 * and so it frays. Where nothing has folded yet there is no thread: there each point lies somewhere of its own in its piece, and they draw together as matter does. A thread's points are a fixed row, of which one sees more as one comes nearer, the last
 * one coming in by a fraction, so that nothing pops. The galaxies are the cloth's too, so many to a piece.
 */
export const LAW = {
  /** THE SAND OF FEW POINTS (`sifted` in `whole-grains.ts`): with so many points in a cell half of its light is sure; and where a line of cells holds so many times what the square about it does it is a thread, wholly so over so much more. */
  sure: 8, thread: 1.8, threads5: 1.6,
  /** Galaxies to a cubic map width, everywhere as many as the map has on its sheet: 18,050 on a cut as thick as the map's own block (a twelfth of half a map). A sum. */
  many: 18050 / (0.5 * (0.5 / 12)),
  /** A piece's points while its threads can't be told apart: `fine` x (its width in cells) ** `bend` x (its gap / its distance), for the farther it is the more of them lie behind one another; at least, at most. `fine` is for a small card: about a million of them in a picture of 480 x 258 (measured). */
  fine: 2.6, bend: 1.7, least: 1, most: 2500,
  /** Threads begin to be told apart where a piece is 2 ** `told` cells wide, and are wholly so over so many doublings more. */
  told: 3.6, telling: 2,
  /** So many cells they stand from one another then; at most so many of a column's, each of its three ways; a point every so many cells. */
  stand: 3, threads: 40, step: 0.8, row: 4000,
  /** One that is told apart is never brighter than this, whatever matter it stands for; more so where matter is thick (to this power), and by its own greatness. */
  bright: 5, steep: 0.65, ranks: 0.5,
  /** Doublings of even matter from which on threads show from near, and over how many; and from which on a point lies on its thread, and over how many. */
  folds: 0, folding: 2, loose: 0, drawing: 1.5,
  /** A piece drawn out wider than this has come round the box: none of it is laid. */
  torn: 0.5,
  /** Light is counted against so many cells to a map width, so it is the same in every window. */
  per: SCALE.per,
  /** By distance, against how far off what one looks at is: nearer than `passed` nothing; coming in from `near` over `soft`; behind it, fainter by a fall of `fades`. */
  passed: 0.2, near: 0.3, soft: 0.35, fades: 0.9, /** So many times as far, and no light comes any more (there it is under half a hundredth, and goes out over two more of them). */ ends: 8,
  /** So far apart on the screen (cells) galaxies begin to be told apart, and over so much more they are wholly so; and so much of a thread's glow is its galaxies', and goes over to the dots. */
  apart: 1.2, over: 2.2, theirs: 0.5,
  /** A galaxy's dot: how bright the least is, and how much by its greatness. */
  dot: 0.36, great: 0.2, /** So much older they look for each doubling of how thick matter lies: gold on the threads, pale blue in the hollows. */ aged: 0.11,
  /** So thick matter has to lie for a galaxy to have half its light: they stand out on the threads, and are faint in the hollows. */ hollow: 6,
  /** Light is added up in whole numbers (`whole-ink.ts`), so many to one: the same whatever order it comes in, on the card and off it. */
  whole: SCALE.unit, wholeDots: 256, /** How much of a cell the map's own dots cover: so many are all of it. */ covers: 4096,
  /** The map's own dots as one leaves it: so much more of them than of the map, as they run together; and so far in from its edge (map widths) they have their full light. */
  together: 1.15, rim: 0.15,
};
/** So many times its own light a slice is shown with (`layer`: how far it reaches before and behind the sheet, map widths): a thin one holds little matter, and out of the map the first step would be a step into the dark. All of it has its own. */
export const gainAt = (layer: number): number => Math.min(25, (1.4 / Math.min(1.4, Math.max(0.01, layer))) ** 0.85);
/** How much matter a piece of the cloth stands for: one, where the dots stand a 64th of a map apart. */
export const massOf = (gap: number): number => (gap * 64) ** 3;

/** A number by whole sums alone: the same on every card and in every browser. So is all that follows from it: who is where in its piece, and who is a galaxy. */
export function mixed(a: number, b: number): number {
  let v = Math.imul(a ^ Math.imul(b, 0x9e3779b1), 0x85ebca6b);
  v = Math.imul(v ^ (v >>> 13), 0xc2b2ae35);
  return (v ^ (v >>> 16)) >>> 0;
}
/** WHERE IN THE LATTICE a dot began, and a piece lies: one whole number, ten bits for each of its three ways, so that a cloth up to sixteen times as fine as the widest one has room in it. */
export const packed = (x: number, y: number, z: number): number => x | (y << 10) | (z << 20);
export const partOf = (place: number, c: number): number => (place >>> (c * 10)) & 1023;
/** A piece's own number: its place in the lattice, and its universe's. */
export const keyOf = (x: number, y: number, z: number, n: number): number => (Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791) ^ Math.imul(n, 0x5bd1e995)) >>> 0;
/**
 * WHERE A THREAD'S POINTS LIE ALONG IT, of 2 ** 24: evenly, 2 ** `level` of them, and as one comes nearer the next ones halfway between, all coming in together by a fraction. None ever moves: who is there at one level is there at every finer one. So they lie in order, and
 * the card can leave out the stretches nobody sees. `shift`: the whole row moved on by this share of a step, for a picture that is gathered from several (`GrainAsk.shift`). `begins`: the thread's own number in this piece; `i`: under 2 ** level those that are there, from there on the ones that come in.
 */
export const levelOfRow = (many: number): number => 31 - Math.clz32(Math.max(1, Math.floor(many)));
export function alongOf(begins: number, i: number, level: number, shift = 0): number {
  const step = 24 - level;
  const comes = i >>> level;
  return (((i & ((1 << level) - 1)) << step) | (((begins >>> 8) + (comes > 0 ? 1 << (step - 1) : 0) + Math.floor(shift * 2 ** step)) & ((1 << step) - 1))) >>> 0;
}
/** What is asked of `mixed`. For a piece: 3 whether a part of a galaxy is one; from 16 on, eight to a galaxy: three places, how great, how old, and three more (`whole-lives.ts`). For a column of them and a thread of it: its number, its two places in the column,
 * its greatness. For a piece and a way and a thread: where its row begins. And for a point of it, by its place along: where it lies while there is no thread; from `long` on, how far the dark draws it long. */
export const ASKS = { part: 3, /** (whether it is opened in this picture at all: `opensOf`) */ opens: 5, galaxies: 16, each: 8, rank: 100, across: 1000, along: 3000, like: 7000, luck: 500, /** (beyond every place along a thread) */ long: 0x1000000 } as const;
/** The number of a piece's column along one of the three ways: the same for every piece in it, so a thread runs on. (1023: no piece is there.) */
export const columnOf = (x: number, y: number, z: number, n: number, way: number): number => keyOf(way === 0 ? 1023 : x, way === 1 ? 1023 : y, way === 2 ? 1023 : z, n + way);
/** A PICTURE AT REST is gathered from several, each with other points of the same rows: how far they are moved on in the n-th, a share of their step. Evenly however many there are: 0, a half, a quarter, three quarters, an eighth ... */
export const SHIFTS = 64;
export function shiftOf(n: number): number {
  let shift = 0;
  for (let rest = n % SHIFTS, by = 0.5; rest > 0; rest >>= 1, by /= 2) shift += (rest & 1) * by;
  return shift;
}
/** Of 2 ** 32, a share that both can count with exactly. */
export const shareOf = (v: number): number => (v >>> 8) / 16777216;

/** How many galaxies a piece has: by whole numbers, so that nobody counts one more. `there`: how much of the piece there is, a byte; `mass`: `massOf`. */
export const EACH = Math.round((LAW.many / 64 ** 3) * 65536);
export const galaxiesIn = (key: number, there: number, mass: number): number => (Math.floor((Math.floor(EACH * mass) * there) / 255) + (mixed(key, ASKS.part) & 0xffff)) >>> 16;

const clamp = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
/** How far back a thing lies, as a byte of its ink's coldness. */
export const deepOf = (away: number, far: number): number => Math.floor(255 * clamp((Math.max(-1, Math.min(1, away / far - 1)) * 0.5 - SCALE.deepFrom) / SCALE.deepOver));
export const ease = (t: number): number => clamp(t) * clamp(t) * (3 - 2 * clamp(t));
/** How much there is of one of the map's own dots, `inside` from the map's nearest edge, where there is `maps` of the map: one leaves it, and it has no edge to be seen, and nothing of it shown again beside itself. */
export function sheetShare(inside: number, maps: number): number {
  const rim = Math.min(1, (1 - maps) * 5);
  return maps * Math.min(1, maps * LAW.together) * (1 - rim * (1 - ease(inside / LAW.rim)));
}
/** How much of its light comes to the eye from `away`, where what one looks at is `far` off. */
export function comesFrom(away: number, far: number): number {
  const t = away / far;
  if (t < LAW.passed) return 0;
  return ease((t - LAW.near) / LAW.soft) * (t > 1 ? Math.exp(-(t - 1) / LAW.fades) * ease((LAW.ends - t) / 2) : 1);
}
/** What is further than this before or behind the map's sheet is there too: all of it. */
export const ALL = 1.4;
/** How much of a thing there is while only a layer about the map's sheet is shown: `z` from the sheet, `layer` to either side (`ALL` and over: everything). */
export const inLayer = (z: number, layer: number): number => (layer >= ALL ? 1 : Math.max(0, 1 - Math.abs(z) / layer));
/** At least so many: fewer of them too where the machine carries few (a picture at rest is gathered from many). */
export const leastOf = (fine: number): number => LAW.least * Math.min(1, 2 * fine);
/** And a thread that is told apart has so many of its row. */
export const rowsOf = (fine: number): number => Math.min(1, Math.sqrt(fine));
/** How many points a piece gives: a broken number, the last of them so much fainter. `gap`: its dots' own; `fine`: more or fewer for a stronger or a weaker card. */
export const pointsOf = (long: number, per: number, gap: number, away: number, fine = 1): number => Math.max(leastOf(fine), Math.min(LAW.most, LAW.fine * fine * (long * per) ** LAW.bend * (gap / away)));

/** How far threads can be told apart where a map width is `g` cells: 0 to 1. */
export const toldAt = (g: number, gap: number): number => ease((Math.log2(g * gap) - LAW.told) / LAW.telling);
/** How many of a column's threads have room on the picture, a broken number: by who lies beside, before and behind them. `root`: TABLES.root of how thick matter lies; `drawn`: how far the thread is drawn out there, against its first length. */
export const roomFor = (root: number, g: number, away: number, drawn: number, gap: number): number => (g * gap * gap * Math.min(3, Math.max(0.3, drawn))) / (3 * LAW.stand * away * root);
/** How many points a thread has in one piece, a broken number. `few`: of the piece's points its share, while nothing is told apart; `run`: its length there in cells; `rows`: `rowsOf`. */
export const rowOf = (few: number, run: number, told: number, rows = 1): number => Math.max(0.02, Math.min(LAW.row, few + (Math.max(1, (run * rows) / LAW.step) - few) * told));
/** Where between the four dots along it a thread lies at `x`, and which way it goes: straight while nobody can tell, and a smooth bend as one comes nearer. */
export function bendOf(x: number, told: number): readonly [number, number, number, number, number, number, number, number] {
  const [x2, x3] = [x * x, x * x * x];
  const to = (flat: number, bent: number): number => flat + (bent - flat) * told;
  return [to(0, (-x3 + 2 * x2 - x) / 2), to(1 - x, (3 * x3 - 5 * x2 + 2) / 2), to(x, (-3 * x3 + 4 * x2 + x) / 2), to(0, (x3 - x2) / 2), to(0, (-3 * x2 + 4 * x - 1) / 2), to(-1, (9 * x2 - 10 * x) / 2), to(1, (-9 * x2 + 8 * x + 1) / 2), to(0, (3 * x2 - 2 * x) / 2)];
}

/**
 * The laws that go by a byte, as tables, so that no card's own rounding of a power comes in. By how thick matter lies: `LIGHT`, what it gives; `GAP`, how near its galaxies stand on the screen: as many as lie in the line of sight, and what is
 * thick is small, so that line goes through less of it (TAMED: by the root). `OLD`: how much older they look where it is thick. By a galaxy's own number: `GREAT`. By its age: `STAR`, its ink.
 */
/** And for the threads, by how thick matter lies: `ROOT`, its root; `GLOW`, how bright one may be; `FOLD`, how much they show from near; `TIGHT`, how far a point lies on its thread; `DIM`, a galaxy's light. By a thread's own number: `LIKE`, how unlike the others it is. */
export const TABLES = { light: 0, gap: 256, old: 512, great: 768, star: 1024, root: 1280, glow: 1536, fold: 1792, tight: 2048, dim: 2304, like: 2560, size: 2816 } as const;
/** Young, middling, old: the map's own inks. */
const STARS = [[126, 166, 255], [250, 248, 242], [255, 147, 104]] as const;
export function tablesOf(): Float32Array {
  const out = new Float32Array(TABLES.size);
  for (let b = 0; b < 256; b += 1) {
    const thick = thickOf(b);
    out[TABLES.light + b] = Math.min(SCALE.cap, thick) ** SCALE.power;
    out[TABLES.gap + b] = 1 / Math.sqrt(LAW.many * Math.sqrt(thick));
    out[TABLES.old + b] = LAW.aged * Math.log2(1 + thick);
    const doublings = Math.log2(thick);
    out[TABLES.root + b] = Math.sqrt(thick);
    out[TABLES.glow + b] = thick ** LAW.steep;
    out[TABLES.fold + b] = ease((doublings - LAW.folds) / LAW.folding);
    out[TABLES.tight + b] = ease((doublings - LAW.loose) / LAW.drawing);
    out[TABLES.dim + b] = thick / (thick + LAW.hollow);
    out[TABLES.like + b] = ((b + 0.5) / 256) ** -0.5 - 2;
    out[TABLES.great + b] = ((b + 0.5) / 256) ** -0.8;
    const old = b / 255;
    const [from, to, t] = old < 0.35 ? [STARS[0], STARS[1], old / 0.35] : [STARS[1], STARS[2], (old - 0.35) / 0.65];
    const [r, g, bl] = [0, 1, 2].map((c) => Math.round(from[c] + (to[c] - from[c]) * t));
    out[TABLES.star + b] = r + g * 256 + bl * 65536;
  }
  return out;
}

/** Where one looks from: as the page's own eye, but `at` is counted from the body's own middle and not from the map's. */
export type GrainEye = Eye;
/** How far off one stands, against the window's height where one looks (`VIEW.lens`). */
export const LENS = 2.4;
/** The eye for a window `wide` map widths across at `at`. */
export function eyeAt(at: readonly [number, number, number], wide: number, turn: number, tip: number, w: number, h: number): GrainEye {
  const per = w / wide;
  return { at, cosTurn: Math.cos(turn), sinTurn: Math.sin(turn), cosTip: Math.cos(tip), sinTip: Math.sin(tip), far: (LENS * h) / per, per };
}
