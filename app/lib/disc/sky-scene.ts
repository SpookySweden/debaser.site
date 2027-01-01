import type { Palette } from '../backdrops/engine';
import type { Heard } from './sky-ear';

/** What a sky is given to draw one picture from. Lengths are CSS pixels; the record is where it is SEEN (sunk, when the sky is up). */
export type SkyView = {
  w: number;
  h: number;
  x: number;
  y: number;
  R: number;
  hub: number;
  /** The middle of every record in sight, as it is seen: nothing is painted over them. (`x`, `y` is the one that lies there, or for OMEGA the nearest.) */
  records: readonly { x: number; y: number }[];
  /** The record as it lies on the deck, whatever is done to it now: what a sky sizes its world by. */
  deckR: number;
  deckHub: number;
  /** 0 on the record, 1 up in the sky. */
  look: number;
  near: number;
  turn: number;
  speed: number;
  light: boolean;
  /** The place's own ink, and the site's dyes. */
  ink: number;
  palette: Palette;
  /**
   * Where words are to be read: the sky is thinner there; from `name` down it is the place's name, large, and from `small` down
   * small ones again. Null: nowhere.
   */
  words: { x0: number; y0: number; x1: number; y1: number; name: number; small: number } | null;
  /** How much of its detail it may draw: 1, or less on a phone that cannot follow. */
  share: number;
};

export type Scene = {
  /** CSS pixels a cell. */
  readonly cell: number;
  /** One picture, `seconds` after the last (0: the same moment again), into `w` x `h` cells. A cell left 0 lets what lies under it through. */
  draw(pixels: Uint32Array, w: number, h: number, view: SkyView, heard: Heard, seconds: number): void;
  /** How long it runs on unseen before the one still picture. */
  readonly settles: number;
};

/** The 8x8 order the record's own shader dithers by (`vinyl.ts`), 0 to 1. */
export const BAYER: readonly number[] = Array.from({ length: 64 }, (_, n) => {
  const [x, y] = [n & 7, n >> 3];
  let v = 0;
  for (let bit = 0; bit < 3; bit += 1) v = v * 4 + [0, 2, 3, 1][((x >> bit) & 1) + 2 * ((y >> bit) & 1)];
  return (v + 0.5) / 64;
});
export const grain = (x: number, y: number): number => BAYER[(x & 7) + ((y & 7) << 3)];
export const luma = (p: number): number => (0.3 * (p & 255) + 0.59 * ((p >>> 8) & 255) + 0.11 * ((p >>> 16) & 255)) / 255;
export const soft = (v: number): number => {
  const t = Math.min(1, Math.max(0, v));
  return t * t * (3 - 2 * t);
};
