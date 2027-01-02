import { STILL_FROM, timeOfGrowth } from './cycle';
import { KNOT_GROWTH, THREAD_GROWTH } from './places';
import { CYCLICAL_SEED, hash, IGNITE, LAG } from './rails';
import { BODY, MOMENTS, type Table } from './whole-points';

/**
 * THE WHOLE (`whole-words.ts`), ITS GALAXIES: every one is a grain of the one cloth. It begins at a place in a piece of it, between eight dots, and goes where they go; so it stands where matter is, at every hour and from every side.
 *
 * ITS ADDRESS says which it is: the universe, the piece it began in (`x`, `y`, `z` of the lattice), and which of that piece (`g`). How many a piece has, where in it each begins, its seed and its luck come from that alone, by whole numbers: so they are the same
 * for everybody, whatever browser, hour or view, and one can be asked for alone. (Of 3 million some pairs have one seed: a galaxy is known by its address, never by its seed.)
 *
 * The map's own galaxies are the grains of its sheet, and keep who they are: where the sheet began no others are dealt (`onSheet`).
 */
export type Address = { n: number; x: number; y: number; z: number; g: number };

/** `each`: how many galaxies a piece has where matter is even, in 65536ths: as many to a room as the map has on its sheet (18,050 on a cut a 24th of a map width thick), at 64 pieces to a map width. `sheet`: half that cut. */
export const GRAINS = { each: Math.round((18050 / (0.5 * (0.5 / 12)) / 64 ** 3) * 65536), sheet: 1 / 48 };
/** What is asked of an address's numbers. */
const ASKS = { many: 1, place: 2, seed: 3, lights: 4, burns: 5, void: 6 };
const numberOf = ({ n, x, y, z, g }: Address, which: number): number => hash(CYCLICAL_SEED, 0x3b01e, n, x, y, z, g, which);
/** How many galaxies began in a piece. */
export const grainsIn = (n: number, x: number, y: number, z: number): number => (GRAINS.each + (numberOf({ n, x, y, z, g: 0 }, ASKS.many) & 0xffff)) >>> 16;
export const seedOf = (at: Address): number => numberOf(at, ASKS.seed) || 1;
const luck = (at: Address, which: number): number => numberOf(at, which) / 4294967296;

/** Where a dot of the lattice began, from the body's middle (map widths). */
const began = (v: number, side: number): number => ((v + 0.25) * BODY.box) / side - 1;
/** Whether a piece began where the map's own sheet did. */
export function onSheet({ off, side }: Pick<Table, 'off' | 'side'>, x: number, y: number, z: number): boolean {
  return Math.abs(began(z + 0.5, side)) < GRAINS.sheet && Math.abs(began(x + 0.5, side) + off[0]) < 0.5 && Math.abs(began(y + 0.5, side) + off[1]) < 0.25;
}

/** A grain on its way: where it stands at each of the file's moments (x, y, z, map widths from the body's middle), and the growth at which the cloth folds there the first way and the second (the file's own count; Infinity: never). */
export type Grain = { at: Float64Array; first: number; second: number };
const S = new Float64Array(9);
/** How far each of the eight dots has gone, at every moment; false: one of them is not in the file. */
function cornersOf({ side, which }: Table, x: number, y: number, z: number, to: Int32Array): boolean {
  for (let c = 0; c < 8; c += 1) {
    const [X, Y, Z] = [x + (c & 1), y + ((c >> 1) & 1), z + (c >> 2)];
    if (X < 0 || Y < 0 || Z < 0 || X >= side || Y >= side || Z >= side) return false;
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
  const dealt = numberOf(address, ASKS.place);
  const by = [(dealt & 1023) + 0.5, ((dealt >>> 10) & 1023) + 0.5, ((dealt >>> 20) & 1023) + 0.5].map((v) => v / 1024);
  const at = new Float64Array(MOMENTS * 3);
  for (let k = 0; k < MOMENTS; k += 1) for (let q = 0; q < 3; q += 1) {
    let sum = 0;
    for (let c = 0; c < 8; c += 1) sum += gone[k][corners[c] * 3 + q] * (c & 1 ? by[0] : 1 - by[0]) * (c & 2 ? by[1] : 1 - by[1]) * (c & 4 ? by[2] : 1 - by[2]);
    at[k * 3 + q] = began([x, y, z][q] + by[q], side) + sum / unit;
  }
  return { at, ...foldsAt(table) };
}
/** When the cloth folds in the piece whose `corners` were read last: how unevenly it was drawn by the file's first moment says at which growth two of its faces meet. */
function foldsAt({ side, unit, gone, grow }: Table): { first: number; second: number } {
  const first = gone[0];
  const over = side / BODY.box / unit / 4 / grow[0];
  S.fill(0);
  for (let c = 0; c < 8; c += 1) for (let q = 0; q < 3; q += 1) {
    const v = first[corners[c] * 3 + q] * over;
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

/** What a galaxy is by its place: 2 a knot's, 1 a thread's, 0 a hollow's; when it lights and how long it burns (shares of the cycle; Infinity: it never lights). THE MAP'S OWN LAW (`rails.ts` `evenRailsOf`, `block-life.ts`), asked for one alone. `first`, `second`: in the map's own growths. */
export type Life = { kind: 0 | 1 | 2; ignite: number; tau: number };
export function lifeOf(address: Address, first: number, second: number, burn: number): Life {
  const [one, two] = [timeOfGrowth(first) + LAG, timeOfGrowth(second) + LAG];
  const [r, long] = [luck(address, ASKS.lights), luck(address, ASKS.burns)];
  const kind = second <= KNOT_GROWTH ? 2 : first <= THREAD_GROWTH ? 1 : 0;
  if (two <= STILL_FROM) return { kind, ignite: Math.max(IGNITE.from, two + 0.01) + IGNITE.knot * r, tau: (0.035 + 0.025 * long) / burn };
  if (one <= STILL_FROM) return { kind, ignite: Math.max(IGNITE.from, one + 0.02) + IGNITE.sheet * r, tau: (0.07 + 0.05 * long) / burn };
  return { kind, ignite: r < 0.3 ? Infinity : IGNITE.void + IGNITE.voidSpread * luck(address, ASKS.void), tau: (0.12 + 0.08 * long) / burn };
}
