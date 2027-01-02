import { STILL_FROM, timeOfGrowth } from './cycle';
import { KNOT_GROWTH, THREAD_GROWTH } from './places';
import { CYCLICAL_SEED, hash, IGNITE, LAG } from './rails';
import { ASKS, keyOf, mixed, shareOf } from './whole-laws';
import { BODY, MOMENTS, type Table } from './whole-points';
import { wanderAt } from './whole-wander';

/**
 * THE WHOLE (`whole-words.ts`), ITS GALAXIES, one at a time: every one is a grain of the one cloth. It begins at a place in a piece of it, between eight dots, and goes where they go; so it stands where matter is, at every hour and from every side.
 *
 * ITS ADDRESS says which it is: the universe, the piece it began in (`x`, `y`, `z` of the lattice), and which of that piece (`g`). How many a piece has, where in it each begins, its seed and its luck come from that alone, by whole numbers: so they are the same
 * for everybody, whatever browser, hour or view, and one can be asked for alone. (Of 3 million some pairs have one seed: a galaxy is known by its address, never by its seed.)
 *
 * The map's own galaxies are the grains of its sheet, and keep who they are: where the sheet began no others are dealt (`onSheet`).
 */
export type Address = { n: number; x: number; y: number; z: number; g: number };

/** Half as thick as the cut the map's galaxies lie on (map widths). */
const SHEET = 1 / 48;
/** A share of its own, by the law the drawers place it by (`whole-laws.ts`): 0 to 2 where in its piece it began, 3 how great, 4 how old it looks; here 5 when it lights, 6 how long it burns, 7 a hollow's. */
const shareAt = ({ n, x, y, z, g }: Address, which: number): number => shareOf(mixed(keyOf(x, y, z, n), ASKS.galaxies + g * ASKS.each + which));
/** What it is made from (`structure.ts`). */
export const seedOf = ({ n, x, y, z, g }: Address): number => hash(CYCLICAL_SEED, 0x3b01e, n, x, y, z, g) || 1;

/** Where a dot of the lattice began, from the body's middle (map widths). */
const began = (v: number, side: number): number => ((v + 0.25) * BODY.box) / side - 1;
/** Whether a piece began where the map's own sheet did. */
export function onSheet({ off, side }: Pick<Table, 'off' | 'side'>, x: number, y: number, z: number): boolean {
  return Math.abs(began(z + 0.5, side)) < SHEET && Math.abs(began(x + 0.5, side) + off[0]) < 0.5 && Math.abs(began(y + 0.5, side) + off[1]) < 0.25;
}

/** A grain on its way: where it stands at each of the file's moments (x, y, z, map widths from the body's middle), and the growth at which the cloth folds there the first way and the second (the file's own count; Infinity: never). */
export type Grain = { at: Float64Array; first: number; second: number };
const S = new Float64Array(9);
/** How far each of the eight dots has gone, at every moment; false: one of them is not in the file. */
function cornersOf({ side, which }: Table, x: number, y: number, z: number, to: Int32Array): boolean {
  for (let c = 0; c < 8; c += 1) {
    const [X, Y, Z] = [(x + (c & 1)) % side, (y + ((c >> 1) & 1)) % side, (z + (c >> 2)) % side];
    to[c] = which[(Z * side + Y) * side + X];
    if (to[c] < 0) return false;
  }
  return true;
}
const corners = new Int32Array(8);
export function grainAt(table: Table, address: Address): Grain | null {
  const { x, y, z } = address;
  const { side, unit, gone } = table;
  if (!cornersOf(table, x, y, z, corners)) return null;
  const by = [0, 1, 2].map((c) => shareAt(address, c));
  const at = new Float64Array(MOMENTS * 3);
  for (let k = 0; k < MOMENTS; k += 1) for (let q = 0; q < 3; q += 1) {
    let sum = 0;
    for (let c = 0; c < 8; c += 1) sum += gone[k][corners[c] * 3 + q] * (c & 1 ? by[0] : 1 - by[0]) * (c & 2 ? by[1] : 1 - by[1]) * (c & 4 ? by[2] : 1 - by[2]);
    at[k * 3 + q] = began([x, y, z][q] + by[q], side) + sum / unit;
  }
  for (let c = 0; c < 8; c += 1) for (let q = 0; q < 3; q += 1) EIGHT[c * 3 + q] = gone[0][corners[c] * 3 + q];
  ownWay(EIGHT, x, y, z, side, unit);
  return { at, ...foldsOf(EIGHT, side, unit, table.grow[0]) };
}
const EIGHT = new Float64Array(24);
const CARRIED = new Float64Array(3);
/** Of how far the eight dots of a piece have gone (`unit`s): without what they were carried before anything began (`whole-wander.ts`), for that is none of matter's own doing. */
export function ownWay(eight: Float64Array, x: number, y: number, z: number, side: number, unit: number): void {
  for (let c = 0; c < 8; c += 1) {
    wanderAt(began((x + (c & 1)) % side, side), began((y + ((c >> 1) & 1)) % side, side), began((z + (c >> 2)) % side, side), CARRIED);
    for (let q = 0; q < 3; q += 1) eight[c * 3 + q] -= CARRIED[q] * unit;
  }
}
/** When the cloth folds in a piece (`eight`: how far each of its dots had gone by the file's first moment, x, y, z, in `unit`s): how unevenly it was drawn by then says at which growth two of its faces meet. */
export function foldsOf(eight: ArrayLike<number>, side: number, unit: number, grown: number): { first: number; second: number } {
  const over = side / BODY.box / unit / 4 / grown;
  S.fill(0);
  for (let c = 0; c < 8; c += 1) for (let q = 0; q < 3; q += 1) {
    const v = eight[c * 3 + q] * over;
    for (let a = 0; a < 3; a += 1) S[q * 3 + a] += (c >> a) & 1 ? v : -v;
  }
  for (const [a, b] of [[0, 1], [0, 2], [1, 2]]) S[a * 3 + b] = S[b * 3 + a] = (S[a * 3 + b] + S[b * 3 + a]) / 2;
  // (Turned until it stands along its own three ways: with roots alone, which are the same everywhere.)
  for (let sweep = 0; sweep < 5; sweep += 1) for (const [p, q, r] of [[0, 1, 2], [0, 2, 1], [1, 2, 0]]) {
    const [pp, qq, pq] = [S[p * 4], S[q * 4], S[p * 3 + q]];
    if (pq === 0) continue;
    const half = (qq - pp) / (2 * pq);
    const t = (half < 0 ? -1 : 1) / (Math.abs(half) + Math.sqrt(half * half + 1));
    const c = 1 / Math.sqrt(t * t + 1);
    const s = t * c;
    [S[p * 4], S[q * 4], S[p * 3 + q], S[q * 3 + p]] = [pp - t * pq, qq + t * pq, 0, 0];
    const [pr, qr] = [S[p * 3 + r], S[q * 3 + r]];
    S[p * 3 + r] = S[r * 3 + p] = c * pr - s * qr;
    S[q * 3 + r] = S[r * 3 + q] = s * pr + c * qr;
  }
  const folds = [S[0], S[4], S[8]].map((v) => (v < 0 ? -1 / v : Infinity)).sort((a, b) => a - b);
  return { first: folds[0], second: folds[1] };
}

/**
 * The cloth's own growths in the map's: so many times the one is the other, for the first fold and for the second. Set (TAMED) so that among all galaxies there are as many of the knots, of the threads and of the hollows as the map has (11, 40 and 49 in 100 of universe
 * 674): nobody can tell by their kinds where its sheet ends. One by one they need not agree, and don't: the map folds flat and the cloth in space. Where a galaxy is one of the map's own, the map's word holds and nobody asks here.
 */
export const FOLDS = { first: 1.18, second: 2.35 };
/** What a galaxy is by its place: 2 a knot's, 1 a thread's, 0 a hollow's; when it lights and how long it burns (shares of the cycle; Infinity: it never lights). THE MAP'S OWN LAW (`rails.ts` `evenRailsOf`, `block-life.ts`), asked for one alone. `first`, `second`: as its `Grain` has them. */
export type Life = { kind: 0 | 1 | 2; ignite: number; tau: number };
export function lifeOf(address: Address, first: number, second: number, burn: number): Life {
  const [one, two] = [timeOfGrowth(first * FOLDS.first) + LAG, timeOfGrowth(second * FOLDS.second) + LAG];
  const [r, long] = [shareAt(address, 5), shareAt(address, 6)];
  const kind = second * FOLDS.second <= KNOT_GROWTH ? 2 : first * FOLDS.first <= THREAD_GROWTH ? 1 : 0;
  if (two <= STILL_FROM) return { kind, ignite: Math.max(IGNITE.from, two + 0.01) + IGNITE.knot * r, tau: (0.035 + 0.025 * long) / burn };
  if (one <= STILL_FROM) return { kind, ignite: Math.max(IGNITE.from, one + 0.02) + IGNITE.sheet * r, tau: (0.07 + 0.05 * long) / burn };
  return { kind, ignite: r < 0.3 ? Infinity : IGNITE.void + IGNITE.voidSpread * shareAt(address, 7), tau: (0.12 + 0.08 * long) / burn };
}
