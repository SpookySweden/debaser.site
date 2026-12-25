import type { Cloth } from './web-cloth';
import { helperKernels, roomTo, sixteenth } from './web-helper-kernels';
import { workRoom } from './web-gather';
import { FINE } from './web-hull';
import { boundsOf, FOLD, FOLD_MOST, frameOf, LOOSE, PIECE, pointsPlain, RANKS, READINGS, wallAt, type Grains, type Reading } from './web-points';
import { LATTICES, sizeOf } from './web-ripples';

/**
 * THE WEB IN DEPTH, its points as the helper makes them: `web-points.ts`'s own sums done by a kernel (`scripts/web-kernel/points.c`), many times quicker, and alike in every browser
 * to the last digit. Where there is no kernel to be had, the sums as written there.
 */
export const pointsKernelHere = (): boolean => helperKernels() !== null;
/** Numbers to a point as the kernel hands it. */
const EACH = 4;
export function pointsOf(cloth: Cloth, reading: Reading): Grains {
  const got = helperKernels();
  if (got === null) return pointsPlain(cloth, reading);
  const { reads, memory } = got;
  const { of, stroke, most, thin, brick, even } = reading;
  const l = LATTICES[of];
  const { off, lit } = cloth.at[of];
  const n = sizeOf(l);
  const [from, [bx, by, bz]] = boundsOf(cloth, reading);
  const boxes = bx * by * bz;
  // The kernel's few numbers, how many there are in each box, each dot's light, and room for its points: all of it where the gathering has worked (`workRoom`). Then, where they aren't lent (`gathered`), the places themselves.
  const HEAD = got.from;
  const next = HEAD + sixteenth(reads.size_of());
  const lits = next + sixteenth(boxes * RANKS * 4);
  const to = lits + (lit === undefined ? 0 : sixteenth(n));
  const work = got.from + workRoom();
  const room = Math.floor((work - to) / (EACH * 4));
  const here = off.buffer === memory.buffer;
  const offs = here ? off.byteOffset : work;
  if (!here) roomTo(got, offs + n * 6 + 32);
  if (!here) new Int16Array(memory.buffer, offs, n * 3).set(off);
  if (lit !== undefined) new Uint8Array(memory.buffer, lits, n).set(lit);
  const coarse = l.cell / PIECE;
  let o = HEAD / 4;
  const ints = new Int32Array(memory.buffer);
  for (const v of [offs, lit === undefined ? 0 : lits, next, to, room, ...l.dim, of === 0 ? 1 : 0, bx, by, bz, most, thin, reading.some, reading.over, reading.lines === true ? 1 : 0]) ints[o++] = v;
  const reals = new Float32Array(memory.buffer);
  for (const v of [l.cell / brick, l.cell / FINE / brick, ...[0, 1, 2].map((q) => l.from[q] / brick - from[q]), stroke / brick, even * coarse * coarse * coarse, l.edge / l.cell, wallAt(cloth.minute), FOLD.thin, FOLD_MOST / 255, LOOSE.along, LOOSE.about * reading.loose, LOOSE.knot * reading.loose, FOLD.bright, FOLD.knot, FOLD.wall, FOLD.from, FOLD.soft]) reals[o++] = v;
  const many = new Uint32Array(memory.buffer, next, boxes * RANKS);
  many.fill(0);
  const count = reads.points(HEAD);
  if (count < 0) throw new Error('more points than there is room for');
  // Where each box's points begin; the boxes with none are left out.
  const some: number[] = [];
  const begin = new Uint32Array(boxes * RANKS + 1);
  for (let i = 0; i < boxes; i += 1) {
    const b = i * RANKS;
    for (let k = 0; k < RANKS; k += 1) begin[b + k + 1] = begin[b + k] + many[b + k];
    if (begin[b + RANKS] > begin[b]) some.push(i);
  }
  const out: Grains = { brick, count, at: new Uint32Array(count), much: new Uint8Array(count), fold: new Uint8Array(count), box: new Float32Array(some.length * 3), first: new Uint32Array(some.length * RANKS + 1), held: new Float32Array(some.length) };
  const way = reading.lines === true ? new Uint32Array(count) : null;
  if (way !== null) out.way = way;
  // Each into its box.
  const upTo = begin.slice();
  const list = new Uint32Array(memory.buffer, to, count * EACH);
  const { at, much, fold } = out;
  for (let i = 0; i < list.length; i += EACH) {
    const j = upTo[list[i]]++;
    at[j] = list[i + 1];
    much[j] = list[i + 2] & 255;
    fold[j] = list[i + 2] >>> 8;
    if (way !== null) way[j] = list[i + 3];
  }
  some.forEach((i, j) => {
    for (let k = 1; k <= RANKS; k += 1) out.first[j * RANKS + k] = begin[i * RANKS + k];
    frameOf(out, j, i, from, [bx, by], of);
  });
  return out;
}
export const pointsAll = (cloth: Cloth, readings = READINGS as readonly Reading[]): [Grains, Grains] => readings.map((reading) => pointsOf(cloth, reading)) as [Grains, Grains];
