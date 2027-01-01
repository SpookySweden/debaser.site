import { HOLE_BEND } from './one-hole-bend-kernel';

/**
 * ONE BLACK HOLE's bend by a small kernel (`one-hole-bend-kernel.ts`): what `wayAt` and the last loop of `bendAll` (`one-hole.ts`) do cell by cell, four cells at a time: the same to the last bit. Nothing is kept in it from one size of picture to the next, and there is one room for
 * all universes on show: whoever needs it and had it last finds its sums there, another begins anew (at rest nobody needs it: the list stands, `pairs`).
 */
export const FAST_BEND = { on: true };
type Kernel = {
  readonly memory: WebAssembly.Memory;
  where(k: number): number;
  room(bytes: number): number;
  ways(of: number, how: number, w: number, first: number, x0: number, x1: number, y0: number, y1: number, thins: number): void;
  look(sky: number, out: number, of: number, how: number, w: number, h: number, x0: number, x1: number, y0: number, y1: number, shapes: number): void;
};
/** `of`, `how`: the sums of whoever has the room (`owner`); `sky`: the picture as it was, with a row and more of nothing at either end; `out`: as it is seen. */
export type BendRoom = {
  w: number; h: number; owner: object | null; of: Int32Array; how: Uint8Array; sky: Uint32Array; out: Uint32Array;
  /** One hole's ways over the box from its middle (`x0` to `x1`, `y0` to `y1`, not included), whose first cell is `first`, by the numbers `num` (`wayOf`). */
  ways(num: Float32Array, first: number, x0: number, x1: number, y0: number, y1: number, thins: boolean): void;
  /** The box of the picture as it is seen, into `out`. */
  look(x0: number, x1: number, y0: number, y1: number, shapes: boolean): void;
};
/** (The widest box it can do.) */
export const WIDEST_BEND = 4000;

let kernel: Kernel | null | undefined;
let room: BendRoom | null = null;
/** The room for a picture `w` by `h`; null: there is none to be had here, and all goes the plain way. `behind`, `six`: the tables it works by. */
export function bendRoom(w: number, h: number, behind: Float32Array, six: Float32Array): BendRoom | null {
  if (!FAST_BEND.on || w > WIDEST_BEND) return null;
  if (room !== null && room.w === w && room.h === h) return room;
  if (kernel === undefined) {
    try {
      kernel = new WebAssembly.Instance(new WebAssembly.Module(Uint8Array.from(atob(HOLE_BEND), (c) => c.charCodeAt(0)))).exports as unknown as Kernel;
    } catch {
      // (No WebAssembly here, or not enough of it: the plain way.)
      kernel = null;
    }
  }
  if (kernel === null) return null;
  const k = kernel;
  const n = w * h;
  const pad = 4 * (w + 8);
  const from = k.room(13 * n + 2 * pad + 64);
  if (from === 0) return null;
  const { buffer } = k.memory;
  new Float32Array(buffer, k.where(0), behind.length).set(behind);
  new Float32Array(buffer, k.where(2), six.length).set(six);
  const sky = from + pad;
  const [out, of, how] = [sky + 4 * n + pad, sky + 8 * n + pad, sky + 12 * n + pad];
  new Uint8Array(buffer, from, pad).fill(0);
  new Uint8Array(buffer, sky + 4 * n, pad).fill(0);
  const num = new Float32Array(buffer, k.where(1), 24);
  room = {
    w, h, owner: null, of: new Int32Array(buffer, of, n), how: new Uint8Array(buffer, how, n), sky: new Uint32Array(buffer, sky, n), out: new Uint32Array(buffer, out, n),
    ways: (numbers, first, x0, x1, y0, y1, thins) => {
      num.set(numbers);
      k.ways(of, how, w, first, x0, x1, y0, y1, thins ? 1 : 0);
    },
    look: (x0, x1, y0, y1, shapes) => k.look(sky, out, of, how, w, h, x0, x1, y0, y1, shapes ? 1 : 0),
  };
  return room;
}
