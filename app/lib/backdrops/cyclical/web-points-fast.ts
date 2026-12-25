import type { Cloth } from './web-cloth';
import { FINE } from './web-hull';
import { boundsOf, FOLD, FOLD_MOST, frameOf, LOOSE, pointsPlain, RANKS, READINGS, wallAt, type Grains, type Reading } from './web-points';
import { POINTS_KERNEL } from './web-points-kernel';
import { LATTICES, sizeOf } from './web-ripples';

/**
 * THE WEB IN DEPTH, its points as the helper makes them: `web-points.ts`'s own sums done by a kernel (`scripts/web-kernel/points.c`), many times quicker, and alike in every browser
 * to the last digit. Where there is no kernel to be had, the sums as written there.
 */
type Kernel = { size_of: () => number; folds: (at: number, knot: number, wall: number, from: number, soft: number, over: number) => void; points: (at: number, write: number) => number; __heap_base: WebAssembly.Global };
const PAGE = 65536;
let had: { its: Kernel; memory: WebAssembly.Memory } | null | undefined;
function kernel(): { its: Kernel; memory: WebAssembly.Memory } | null {
  if (had !== undefined) return had;
  try {
    const code = Uint8Array.from(atob(POINTS_KERNEL), (c) => c.charCodeAt(0));
    const memory = new WebAssembly.Memory({ initial: 16 });
    had = { memory, its: new WebAssembly.Instance(new WebAssembly.Module(code), { env: { memory } }).exports as unknown as Kernel };
  } catch {
    had = null;
  }
  return had;
}
export const pointsKernelHere = (): boolean => kernel() !== null;

export function pointsOf(cloth: Cloth, reading: Reading): Grains {
  const got = kernel();
  if (got === null) return pointsPlain(cloth, reading);
  const { its, memory } = got;
  const { of, stroke, most, thin, brick, even } = reading;
  const l = LATTICES[of];
  const { off, lit } = cloth.at[of];
  const n = sizeOf(l);
  const [from, [bx, by, bz]] = boundsOf(cloth, reading);
  const boxes = bx * by * bz;
  let top = Math.ceil((its.__heap_base.value as number) / 16) * 16;
  const place = (bytes: number): number => {
    const at = top;
    top += Math.ceil(bytes / 16) * 16;
    if (top > memory.buffer.byteLength) memory.grow(Math.ceil((top - memory.buffer.byteLength) / PAGE));
    return at;
  };
  const HEAD = place(its.size_of());
  const [offs, folds, ways, lits, next] = [place(n * 6 + 32), place(n), place(n * 4), lit === undefined ? 0 : place(n), place(boxes * RANKS * 4)];
  new Int16Array(memory.buffer, offs, n * 3).set(off);
  if (lit !== undefined) new Uint8Array(memory.buffer, lits, n).set(lit);
  const coarse = l.cell / LATTICES[0].cell;
  const say = (at: number, much: number, fold: number, along = 0): void => {
    let o = HEAD / 4;
    const ints = new Int32Array(memory.buffer);
    for (const v of [offs, folds, ways, lits, next, at, much, fold, ...l.dim, of === 0 ? 1 : 0, bx, by, bz, most, thin]) ints[o++] = v;
    const reals = new Float32Array(memory.buffer);
    for (const v of [l.cell / brick, l.cell / FINE / brick, ...[0, 1, 2].map((q) => l.from[q] / brick - from[q]), stroke / brick, even * coarse * coarse * coarse, l.edge / l.cell, wallAt(cloth.minute), FOLD.thin, FOLD_MOST / 255, LOOSE.along, LOOSE.about * reading.loose, LOOSE.knot * reading.loose, FOLD.bright]) reals[o++] = v;
    ints[o] = along;
  };
  say(0, 0, 0);
  its.folds(HEAD, FOLD.knot, FOLD.wall, FOLD.from, reading.soft ?? FOLD.soft, reading.over);
  new Uint32Array(memory.buffer, next, boxes * RANKS).fill(0);
  const count = its.points(HEAD, 0);
  // Where each box's points begin; the boxes with none are left out.
  const many = new Uint32Array(memory.buffer, next, boxes * RANKS).slice();
  const some: number[] = [];
  const begin = new Uint32Array(boxes * RANKS + 1);
  for (let i = 0; i < boxes; i += 1) {
    const o = i * RANKS;
    for (let k = 0; k < RANKS; k += 1) begin[o + k + 1] = begin[o + k] + many[o + k];
    if (begin[o + RANKS] > begin[o]) some.push(i);
  }
  const [at, much, fold] = [place(count * 4), place(count), place(count)];
  new Uint32Array(memory.buffer, next, boxes * RANKS).set(begin.subarray(0, boxes * RANKS));
  const along = reading.lines === true ? place(count * 4) : 0;
  say(at, much, fold, along);
  its.points(HEAD, 1);
  const out: Grains = {
    brick, count, at: new Uint32Array(memory.buffer, at, count).slice(), much: new Uint8Array(memory.buffer, much, count).slice(), fold: new Uint8Array(memory.buffer, fold, count).slice(),
    box: new Float32Array(some.length * 3), first: new Uint32Array(some.length * RANKS + 1), held: new Float32Array(some.length),
  };
  if (along !== 0) out.way = new Uint32Array(memory.buffer, along, count).slice();
  some.forEach((i, j) => {
    for (let k = 1; k <= RANKS; k += 1) out.first[j * RANKS + k] = begin[i * RANKS + k];
    frameOf(out, j, i, from, [bx, by], of);
  });
  return out;
}
export const pointsAll = (cloth: Cloth, readings = READINGS as readonly Reading[]): [Grains, Grains, Grains] => readings.map((reading) => pointsOf(cloth, reading)) as [Grains, Grains, Grains];
