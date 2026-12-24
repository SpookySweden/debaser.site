import { GRAINS_KERNEL } from './web-grains-kernel';
import type { Cloth } from './web-cloth';
import { FAR_LEAST, farOf, FOLD, grainsPlain, MUCH, READINGS, STRETCH, THIN, type Grains, type Reading } from './web-grains';
import { FINE } from './web-hull';
import { heldOf } from './web-cloth';
import { LATTICES, SIDE, sizeOf } from './web-ripples';

/**
 * THE WEB IN DEPTH, its grains as the helper makes them: `web-grains.ts`'s own sums done by a kernel (`scripts/web-kernel/grains.c`), many times quicker, and alike in every browser
 * to the last digit. Where there is no kernel to be had, the sums as written there.
 */
type Kernel = { size_of: () => number; spans: (at: number, stretch: number) => number; folds: (at: number, wall: number, knot: number, from: number, soft: number) => void; slice: (at: number, from: number) => void; emit: (at: number, box: number, boxes: number) => number; __heap_base: WebAssembly.Global };
const PAGE = 65536;
/** Room for so many grains at a time, on their way out. */
const OUT = 200_000;
let had: { its: Kernel; memory: WebAssembly.Memory } | null | undefined;
function kernel(): { its: Kernel; memory: WebAssembly.Memory } | null {
  if (had !== undefined) return had;
  try {
    const code = Uint8Array.from(atob(GRAINS_KERNEL), (c) => c.charCodeAt(0));
    const memory = new WebAssembly.Memory({ initial: 16 });
    had = { memory, its: new WebAssembly.Instance(new WebAssembly.Module(code), { env: { memory } }).exports as unknown as Kernel };
  } catch {
    had = null;
  }
  return had;
}
export const grainsKernelHere = (): boolean => kernel() !== null;

/** Which boxes a lattice's cloth lies in, each way: the first, and how many. */
function boundsOf(cloth: Cloth, { of, brick }: Reading): [number[], number[]] {
  const l = LATTICES[of];
  if (of === 0) return [l.from.map((v) => Math.floor(v / brick + 1e-6)), [0, 1, 2].map(() => Math.round(SIDE / brick))];
  const { off } = cloth.at[of];
  const [nx, ny, nz] = l.dim;
  const low = [1e9, 1e9, 1e9];
  const high = [-1e9, -1e9, -1e9];
  for (let z = 0, i = 0; z < nz; z += 1) for (let y = 0; y < ny; y += 1) for (let x = 0; x < nx; x += 1, i += 3) {
    const [a, b, c] = [x * FINE + off[i], y * FINE + off[i + 1], z * FINE + off[i + 2]];
    if (a < low[0]) low[0] = a;
    if (a > high[0]) high[0] = a;
    if (b < low[1]) low[1] = b;
    if (b > high[1]) high[1] = b;
    if (c < low[2]) low[2] = c;
    if (c > high[2]) high[2] = c;
  }
  const from = low.map((v, q) => Math.floor((l.from[q] + (v / FINE) * l.cell) / brick + 1e-6));
  return [from, high.map((v, q) => Math.floor((l.from[q] + (v / FINE) * l.cell) / brick + 1e-6) + 1 - from[q])];
}

export function grainsOf(cloth: Cloth, reading: Reading): Grains {
  const got = kernel();
  if (got === null) return grainsPlain(cloth, reading);
  const { its, memory } = got;
  const { of, per, cube, brick, tall, wide, least, thread } = reading;
  const l = LATTICES[of];
  const { off, hot, lit } = cloth.at[of];
  const n = sizeOf(l);
  const side = Math.round(brick / cube);
  const [from, many] = boundsOf(cloth, reading);
  const [bx, by, bz] = many;
  const deep = side * tall;
  const [cx, cy] = [bx * side, by * side];
  let top = Math.ceil((its.__heap_base.value as number) / 16) * 16;
  const place = (bytes: number): number => {
    const at = top;
    top += Math.ceil(bytes / 16) * 16;
    return at;
  };
  const HEAD = place(its.size_of());
  const [offs, hots, foldsAt, lits, more, span] = [place(n * 6 + 32), place(n * 2), place(n), lit === undefined ? 0 : place(n), place(n * 2), place((n / 16) * 4)];
  const [cubes, extra] = [place(cx * cy * deep * 16), place(cx * cy * deep * 8)];
  const [at, much, warm, fold, boxes] = [place(OUT * 4), place(OUT), place(OUT), place(OUT), place(bx * by * tall * 12)];
  if (top > memory.buffer.byteLength) memory.grow(Math.ceil((top - memory.buffer.byteLength) / PAGE));
  const { buffer } = memory;
  new Int16Array(buffer, offs, n * 3).set(off);
  new Uint16Array(buffer, hots, n).set(hot);
  if (lit !== undefined) new Uint8Array(buffer, lits, n).set(lit);
  const each = l.cell / cube;
  const turn = l.cell / FINE / cube;
  const ints = new Int32Array(buffer);
  const reals = new Float32Array(buffer);
  let o = HEAD / 4;
  for (const v of [offs, hots, foldsAt, lits, more, span, cubes, extra, at, much, warm, fold, boxes, ...l.dim, of === 0 ? 1 : 0, per, side, cx, cy, deep, bz * side, tall, wide, bx, by, OUT]) ints[o++] = v;
  for (const v of [each, turn, ...[0, 1, 2].map((q) => (l.from[q] - from[q] * brick) / cube), each * each * each, l.edge / l.cell, least, thread, THIN, l.cell / FINE, MUCH.steps * (FAR_LEAST - MUCH.from)]) reals[o++] = v;
  reals.set(farOf(cube, cloth.minute), o);
  its.folds(HEAD, FOLD.wall, FOLD.knot, FOLD.from, FOLD.soft);
  its.spans(HEAD, STRETCH);
  // (What comes out, slice by slice; joined at the end.)
  const parts: { at: Uint32Array; much: Uint8Array; warm: Uint8Array; fold: Uint8Array }[] = [];
  const [box, first, dense, seen, held]: number[][] = [[], [0], [], [], []];
  const finer = of < 2 ? LATTICES[of + 1] : null;
  let count = 0;
  for (let slice = 0; slice < bz; slice += tall) {
    its.slice(HEAD, slice * side);
    const all = bx * by * Math.min(tall, bz - slice);
    const said = new Uint32Array(buffer, boxes, all * 3);
    for (let b = 0; b < all; ) {
      const to = its.emit(HEAD, b, all);
      let made = 0;
      for (; b < to; b += 1) {
        const its1 = said[b * 3 + 2];
        if (its1 === 0) continue;
        made += its1;
        count += its1;
        const corner = [(from[0] + (b % bx)) * brick, (from[1] + (Math.floor(b / bx) % by)) * brick, (from[2] + slice + Math.floor(b / (bx * by))) * brick];
        box.push(corner[0], corner[1], corner[2]);
        first.push(count);
        seen.push(said[b * 3]);
        dense.push(said[b * 3 + 1]);
        held.push(finer === null ? 0 : heldOf(finer, corner[0] + brick / 2, corner[1] + brick / 2, corner[2] + brick / 2));
      }
      if (made > 0) parts.push({ at: new Uint32Array(buffer, at, made).slice(), much: new Uint8Array(buffer, much, made).slice(), warm: new Uint8Array(buffer, warm, made).slice(), fold: new Uint8Array(buffer, fold, made).slice() });
    }
  }
  const out: Grains = { cube, brick, haze: cube * wide, count, at: new Uint32Array(count), much: new Uint8Array(count), warm: new Uint8Array(count), fold: new Uint8Array(count), box: Float32Array.from(box), first: Uint32Array.from(first), dense: Uint32Array.from(dense), seen: Uint32Array.from(seen), held: Float32Array.from(held) };
  let to = 0;
  for (const part of parts) {
    out.at.set(part.at, to);
    out.much.set(part.much, to);
    out.warm.set(part.warm, to);
    out.fold.set(part.fold, to);
    to += part.at.length;
  }
  return out;
}
export const grainsAll = (cloth: Cloth): [Grains, Grains, Grains] => READINGS.map((reading) => grainsOf(cloth, reading)) as [Grains, Grains, Grains];
