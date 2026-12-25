import { GLOW } from './packed-kernel';

/**
 * THE AFTERGLOW'S KERNEL: `layPacked` (`draw-glow.ts`) goes over every cell of the screen in every picture. Here it is done four cells at a time in a small kernel (`packed-kernel.ts`), in whole
 * numbers: the same cells to the last one. The two pictures the glow keeps lie in the kernel's own memory (one kernel to a sky), so only the picture itself is carried in and out.
 */

/** The switch: false lays it cell by cell; and which way the last was laid (the checks). */
export const PACKED = { kernel: true, last: '' };
/** Skies smaller than this are laid cell by cell: a kernel of their own is not worth making. */
const LEAST = 4096;

type Kernel = { readonly memory: WebAssembly.Memory; make(cells: number): number; lay(from: number, into: number, fh: number, fl: number, ch: number, cl: number, ground: number): number };
type Room = { readonly k: Kernel; readonly px: Uint32Array; readonly kept: readonly [Uint32Array, Uint32Array] };
const rooms = new WeakMap<ArrayBufferLike, Room>();
let made: WebAssembly.Module | null | undefined;

/** A place to keep a picture of so many cells: in a kernel's memory, or (none to be had, or a small sky) a plain list. */
export function placeFor(cells: number): Uint32Array {
  if (!PACKED.kernel || cells < LEAST || made === null) return new Uint32Array(cells);
  try {
    made ??= new WebAssembly.Module(Uint8Array.from(atob(GLOW), (c) => c.charCodeAt(0)));
    const k = new WebAssembly.Instance(made).exports as unknown as Kernel;
    const at = k.make(cells);
    if (at === 0) return new Uint32Array(cells);
    const { buffer } = k.memory;
    const long = ((cells + 3) & ~3) * 4;
    const [px, a, b] = [0, 1, 2].map((n) => new Uint32Array(buffer, at + n * long, cells));
    rooms.set(buffer, { k, px, kept: [a, b] });
    return a;
  } catch {
    // (No WebAssembly, or none that takes four at a time: cell by cell.)
    made = null;
    return new Uint32Array(cells);
  }
}
/** The place for the picture after the one kept in `kept`: the other of its two. */
export function placeBeside(kept: Uint32Array): Uint32Array {
  const room = rooms.get(kept.buffer);
  return room === undefined ? new Uint32Array(kept.length) : room.kept[room.kept[0] === kept ? 1 : 0];
}

const HALF = 1 << 15;
/** Lays the glow by the kernel; false: not laid (nothing is touched). `faded`: what each of the 1,024 lights fades to, floor(v * `fade` + `more`) and never below 0. */
export function layByKernel(from: Uint32Array, into: Uint32Array, pixels: Uint32Array, faded: Uint16Array, fade: number, more: number, ground: number): boolean {
  const room = PACKED.kernel && fade < 1 ? rooms.get(from.buffer) : undefined;
  if (room === undefined || into.buffer !== from.buffer || pixels.length !== from.length) return false;
  const f = Math.floor(fade * HALF * HALF);
  const c = Math.floor(more * HALF * HALF);
  const [fh, ch] = [Math.floor(f / HALF), Math.floor(c / HALF)];
  const [fl, cl] = [f - fh * HALF, c - ch * HALF];
  // (Once in some thousands of pictures one light of the 1,024 falls just on the other side of a whole number: that picture is laid cell by cell.)
  for (let v = 0; v < 1024; v += 1) if (Math.max(0, (v * fh + ch + ((v * fl + cl) >> 15)) >> 15) !== faded[v]) return false;
  room.px.set(pixels);
  if (room.k.lay(from.byteOffset, into.byteOffset, fh, fl, ch, cl, ground) !== 0) pixels.set(room.px);
  return true;
}
