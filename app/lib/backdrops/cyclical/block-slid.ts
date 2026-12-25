import { BLOCK_KERNEL } from './block-kernel';

/**
 * CYCLICAL OMEGA's block (`block-room.ts`) WHILE THE MAP IS SLID: what was found to be seen, by sixths, and all of it placed where it is now, on the picture where the map has nothing. Some hundred thousand in
 * every picture. So it is done two at a time in a small kernel (`block-kernel.ts`), or one by one where there is none: the same cells, to the last one.
 */
export const SIXTHS = 6;
/** A sixth of what was found: how many, where each is across and down (cells, unmoved), how it is drawn together, its rank (which of two on a cell has it), its colour. */
export type Found = { count: number; readonly x: Float32Array; readonly y: Float32Array; readonly p: Float32Array; readonly rank: Float32Array; readonly ink: Uint32Array };
/** Room for `each` in a sixth, and for a picture of so many cells; `pixels`: the kernel's own (none: the plain way). */
export type Slid = { readonly each: number; readonly cells: number; readonly found: readonly Found[]; readonly first: Float32Array; readonly pixels: Uint32Array | null };
/** Where the first cut lies (`block-room.ts` `Seat`, `Chart`), as it is asked here: `(X - ax) * p + cx`, going round after `ws` and `hs`. */
export type Place = { readonly w: number; readonly h: number; readonly ws: number; readonly hs: number; readonly ax: number; readonly ay: number; readonly cx: number; readonly cy: number };
/** The switch: false places them one by one; and which way the last were placed (the checks). */
export const SLIDING = { kernel: true, last: '' };

type Kernel = { memory: WebAssembly.Memory; make: (each: number, cells: number) => number; slide: (...of: number[]) => void };
let kernel: Kernel | null | undefined;
function kernelNow(): Kernel | null {
  if (kernel !== undefined) return kernel;
  try {
    const bytes = Uint8Array.from(atob(BLOCK_KERNEL), (c) => c.charCodeAt(0));
    kernel = new WebAssembly.Instance(new WebAssembly.Module(bytes)).exports as unknown as Kernel;
  } catch {
    // (No WebAssembly, or none that takes two at a time: one by one.)
    kernel = null;
  }
  return kernel;
}
/** Whose the kernel's memory is: there is one of it, and another sky may have taken it. */
let owner: Slid | null = null;
export const stillMine = (slid: Slid): boolean => (SLIDING.kernel && kernelNow() !== null ? slid.pixels !== null && slid === owner : slid.pixels === null);

export function newSlid(each: number, cells: number): Slid {
  const k = SLIDING.kernel ? kernelNow() : null;
  const from = k === null ? 0 : k.make(each, cells);
  if (k === null || from === 0) {
    const list = (): Float32Array => new Float32Array(each);
    return { each, cells, found: Array.from({ length: SIXTHS }, () => ({ count: 0, x: list(), y: list(), p: list(), rank: list(), ink: new Uint32Array(each) })), first: new Float32Array(cells), pixels: null };
  }
  // (As `block.c` has them.)
  const { buffer } = k.memory;
  const [room, spots] = [(each + 3) & ~3, (cells + 3) & ~3];
  const at = (q: number): number => from + q * room * 4;
  const found = Array.from({ length: SIXTHS }, (_, s) => {
    const [x, y, p, rank] = [0, 1, 2, 3].map((q) => new Float32Array(buffer, at(s * 5 + q), each));
    return { count: 0, x, y, p, rank, ink: new Uint32Array(buffer, at(s * 5 + 4), each) };
  });
  owner = { each, cells, found, first: new Float32Array(buffer, at(SIXTHS * 5), cells), pixels: new Uint32Array(buffer, at(SIXTHS * 5) + spots * 4, cells) };
  return owner;
}

/** All that were found, on the picture where the map has nothing. */
export function placeFound(slid: Slid, pixels: Uint32Array, place: Place): void {
  const { found, first } = slid;
  const { w, h, ws, hs, ax, ay, cx, cy } = place;
  SLIDING.last = slid.pixels === null ? 'plain' : 'kernel';
  if (slid.pixels !== null) {
    slid.pixels.set(pixels);
    (kernelNow() as Kernel).slide(...found.map(({ count }) => count), w, h, ws, hs, ax, ay, cx, cy);
    pixels.set(slid.pixels);
    return;
  }
  first.fill(Infinity);
  for (const { count, x, y, p: ps, rank: ranks, ink } of found) {
    for (let i = 0; i < count; i += 1) {
      const p = ps[i];
      const wide = ws * p;
      const tall = hs * p;
      let fy = (y[i] - ay) * p + cy;
      fy -= Math.floor(fy / tall) * tall;
      if (fy >= h) continue;
      let from = (x[i] - ax) * p + cx;
      from -= Math.floor(from / wide) * wide;
      const rank = ranks[i];
      for (; fy < h; fy += tall) {
        const row = (fy | 0) * w;
        for (let fx = from; fx < w; fx += wide) {
          const at = row + (fx | 0);
          const had = first[at];
          // (Something that comes before it; or the map's own.)
          if (rank >= had || (had === Infinity && pixels[at] !== 0)) continue;
          first[at] = rank;
          pixels[at] = ink[i];
        }
      }
    }
  }
}
