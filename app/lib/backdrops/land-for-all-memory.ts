/**
 * LAND FOR EVERYBODY, WHAT IT MAY HOLD: ONE number over all of it together, the page's thread, the threads that grow the land and the card, and how it is shared out. No holder has a number of its own: whoever is to hold less, or all of them, is
 * told so here. What is over goes, the longest unseen first; what is in the picture has just been seen, so it stays.
 *
 * `most` IS A STAND-IN. The figure is found on the line and stands in `docs/lanes/round-ground/TIMES.md`; when it is there it is put here, and nothing else need be touched. Until then it is what one fall to the bank needs here without a wait more
 * (`Temp/land-for-all/memory.cjs`).
 */
import type { Square } from './starfieldplus/terrain/round/squares';

const MB = 1048576;
export const MEMORY = {
  /** All of it, in MB. */
  most: 900,
  /** What the drawer's sheets are on the card, once they are begun (all of one size, whatever lies in them), and what the page has before any of this (today's sky, its worlds and their helpers): counted, not chosen. */
  card: 370,
  page: 130,
};
/** Of what is left: for each of the two that grow the land, for each of the two that make its finer squares; the rest is the page's own. */
const SHARES = { grows: 0.13, finer: 0.13 };
/** One piece of land and one of METRE's in a growing thread; a finer square and a grown one where they are made finer (MB). */
const PIECE = 0.4, METRE = 0.5, FINER = 0.65, GROWN = 0.6;
export type Room = {
  /** For a thread that grows the land (`record-helper.ts`): so many pieces, so many of METRE's. */
  grows: { pieces: number; metres: number };
  /** For one that makes it finer (`land-helper.ts`): so many finer squares, so many grown. */
  finer: { made: number; grown: number };
  /** The page's own, in bytes: squares out of files and grown ones together, and what stands there. */
  own: number;
};
export function roomOf(m: typeof MEMORY = MEMORY): Room {
  const left = Math.max(120, m.most - m.card - m.page), grows = left * SHARES.grows, finer = left * SHARES.finer;
  return { grows: { pieces: Math.max(50, Math.floor((grows * 0.8) / PIECE)), metres: Math.max(12, Math.floor((grows * 0.2) / METRE)) }, finer: { made: Math.max(24, Math.floor((finer * 0.5) / FINER)), grown: Math.max(24, Math.floor((finer * 0.5) / GROWN)) }, own: Math.max(60, left - 2 * grows - 2 * finer) * MB };
}
/** What a square is, in bytes: every list of numbers in it. */
export function bytesOf(S: Square): number {
  let n = 0; for (const v of [...Object.values(S), ...Object.values(S.layers ?? {})]) if (ArrayBuffer.isView(v)) n += v.byteLength; return n;
}
