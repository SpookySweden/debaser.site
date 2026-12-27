import { GATHER_KERNEL } from './web-gather-kernel';
import { POINTS_KERNEL } from './web-points-kernel';

/**
 * THE WEB IN DEPTH, the two kernels of its helper IN ONE MEMORY: what gathers the cloth and what reads it into points. So the far lattice's 17 million places are written once and read where they lie. Made once, only grown.
 */
type Gathers = {
  together: (off: number, lies: number, nx: number, ny: number, nz: number, round: number, reach: number, part: number, far: number, from: number, over: number) => void;
  lies: (off: number, out: number, nx: number, ny: number, nz: number, round: number, wide: number) => void;
  /** The same in little room (`gather.c`): the ripples stay, the places come over the hull. */
  gather_lean: (T0: number, by: number, pull: number, hull: number, off: number, hot: number, nx: number, ny: number, nz: number, round: number, R: number, keep: number) => number;
  gather: (T: number, hull: number, off: number, hot: number, nx: number, ny: number, nz: number, round: number, R: number, keep: number) => number;
  __heap_base: WebAssembly.Global;
};
type Reads = { size_of: () => number; points: (at: number) => number; __heap_base: WebAssembly.Global };
export type Kernels = { gathers: Gathers; reads: Reads; memory: WebAssembly.Memory; /** Where room begins. */ from: number };
export const sixteenth = (v: number): number => Math.ceil(v / 16) * 16;

let had: Kernels | null | undefined;
/** Null where there can be none: then the sums as written do it. */
export function helperKernels(): Kernels | null {
  if (had !== undefined) return had;
  try {
    const memory = new WebAssembly.Memory({ initial: 64 });
    const made = (words: string): WebAssembly.Exports => new WebAssembly.Instance(new WebAssembly.Module(Uint8Array.from(atob(words), (c) => c.charCodeAt(0))), { env: { memory } }).exports;
    const gathers = made(GATHER_KERNEL) as unknown as Gathers;
    const reads = made(POINTS_KERNEL) as unknown as Reads;
    had = { gathers, reads, memory, from: sixteenth(Math.max(gathers.__heap_base.value as number, reads.__heap_base.value as number)) };
  } catch {
    had = null;
  }
  return had;
}
/** Room up to there. (What was looked at through an old list is looked at anew after this.) */
export function roomTo({ memory }: Kernels, end: number): void {
  const short = end - memory.buffer.byteLength;
  if (short > 0) memory.grow(Math.ceil(short / 65536));
}
