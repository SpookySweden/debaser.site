import { SCALE } from './whole-ink';
import { thickOf } from './whole-points';
import type { Eye } from './whole-view';

/**
 * THE WHOLE ROAD, its laws: where a grain of the web lies, how much light it gives, and when it is a dot of its own. ONE file, with no page and no card in it, read by both who draw: the graphics card (`whole-card.ts`, whose code is written out
 * of these very numbers) and the processor (`whole-grains.ts`). Everything goes by a grain's OWN distance from the eye, never by the zoom: near ones are dots while far ones are still glow, in one picture.
 *
 * Matter is a cloth of pieces, each hung between eight dots that gravity has moved (`whole-matter.ts`). A piece deals its points itself, as many as it is wide on the screen: a fixed row of them, of which one only sees more as one comes
 * nearer, the last one coming in by a fraction, so that nothing pops. The first few things of a piece are its galaxies.
 */
export const LAW = {
  /** Galaxies to a cubic map width, everywhere as many as the map has on its sheet: 18,050 on a cut as thick as the map's own block (a twelfth of half a map). A sum. */
  many: 18050 / (0.5 * (0.5 / 12)),
  /** A piece's points: `fine` x (its width in cells) ** `bend` x (its gap / its distance), for the farther it is the more of them lie behind one another; at least, at most. `fine` is for a small card: about a million of them in a picture of 480 x 258, which it lays at an even sixty (measured). */
  fine: 2.6, bend: 1.7, least: 1, most: 2500,
  /** A piece drawn out wider than this has come round the box: none of it is laid. */
  torn: 0.5,
  /** Light is counted against so many cells to a map width, so it is the same in every window. */
  per: SCALE.per,
  /** By distance, against how far off what one looks at is: nearer than `passed` nothing; coming in from `near` over `soft`; behind it, fainter by a fall of `fades`. */
  passed: 0.2, near: 0.3, soft: 0.35, fades: 0.9,
  /** So far apart on the screen (cells) galaxies begin to be told apart, and over so much more they are wholly so; and so much of a thread's glow is its galaxies', and goes over to the dots. */
  apart: 1.6, over: 2.6, theirs: 0.6,
  /** A galaxy's dot: how bright the least is, and how much by its greatness. */
  dot: 0.16, great: 0.13, /** So much older they look for each doubling of how thick matter lies: gold on the threads, pale blue in the hollows. */ aged: 0.11,
  /** ON TRIAL, all off: how much a thing's light goes by how far its OWN piece of cloth is drawn together (a fold is sharp however near one comes), and not by all that lies about it; and how thick matter has to lie for a galaxy to have half its light; and 1: each point of a row by its own number, not by an even step (the even ones show as fringes where matter lies thin). */
  own: 0, hollow: 0, loose: 0,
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
/** A piece's own number: its place in the lattice, and its universe's. */
export const keyOf = (x: number, y: number, z: number, n: number): number => (Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791) ^ Math.imul(n, 0x5bd1e995)) >>> 0;
/** How far each next point of a piece's row steps along its three ways, of 2 ** 32: the three that fill a room most evenly. */
export const STRIDE = [0xd1b54a33, 0xabc98388, 0x8cb92ba7] as const;
/** What is asked of `mixed` for a piece: 0 to 2 where its row begins; 3 whether a part of a galaxy is one; from 16 on, eight to a galaxy: three places, how great, how old. */
export const ASKS = { row: 0, part: 3, galaxies: 16, each: 8 } as const;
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
  return ease((t - LAW.near) / LAW.soft) * (t > 1 ? Math.exp(-(t - 1) / LAW.fades) : 1);
}
/** What is further than this before or behind the map's sheet is there too: all of it. */
export const ALL = 1.4;
/** How much of a thing there is while only a layer about the map's sheet is shown: `z` from the sheet, `layer` to either side (`ALL` and over: everything). */
export const inLayer = (z: number, layer: number): number => (layer >= ALL ? 1 : Math.max(0, 1 - Math.abs(z) / layer));
/** How many points a piece gives: a broken number, the last of them so much fainter. `gap`: its dots' own; `fine`: more or fewer for a stronger or a weaker card. */
export const pointsOf = (long: number, per: number, gap: number, away: number, fine = 1): number => Math.max(LAW.least, Math.min(LAW.most, LAW.fine * fine * (long * per) ** LAW.bend * (gap / away)));

/**
 * The laws that go by a byte, as tables, so that no card's own rounding of a power comes in. By how thick matter lies: `LIGHT`, what it gives; `GAP`, how near its galaxies stand on the screen: as many as lie in the line of sight, and what is
 * thick is small, so that line goes through less of it (TAMED: by the root). `OLD`: how much older they look where it is thick. By a galaxy's own number: `GREAT`. By its age: `STAR`, its ink.
 */
export const TABLES = { light: 0, gap: 256, old: 512, great: 768, star: 1024, size: 1280 } as const;
/** Young, middling, old: the map's own inks. */
const STARS = [[126, 166, 255], [250, 248, 242], [255, 147, 104]] as const;
export function tablesOf(): Float32Array {
  const out = new Float32Array(TABLES.size);
  for (let b = 0; b < 256; b += 1) {
    const thick = thickOf(b);
    out[TABLES.light + b] = Math.min(SCALE.cap, thick) ** SCALE.power;
    out[TABLES.gap + b] = 1 / Math.sqrt(LAW.many * Math.sqrt(thick));
    out[TABLES.old + b] = LAW.aged * Math.log2(1 + thick);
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
