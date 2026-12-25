import { MASS_DUST } from './mass-dust-kernel';

/**
 * THE DRAWING OUT's dust by a small kernel (`mass-dust-kernel.ts`): `dustOf`'s count of grains and its dots (`mass-draw.ts`), the same to the last bit. Where there is none, or the picture is too large for it, the plain way does it.
 * What is counted stays in the kernel from picture to picture, as long as it is one map's (`mine`); another's is given back first.
 */
export const DUST_FAST = { on: true, last: false };
const ROOM = { grains: 102400, cells: 1 << 20, wide: 8192 };
type Kernel = { readonly memory: WebAssembly.Memory; where(k: number): number; dust(n: number, part: number, parts: number, rows: number, right: number, w: number, h: number, hole: number): void; dots(w: number, h: number): void };
type Room = { k: Kernel; x: Float32Array; y: Float32Array; falls: Float32Array; sum: Float32Array; in: Uint8Array; num: Float64Array; by: Uint8Array; steps: Float32Array; layer: Uint32Array; tones: Uint32Array };
/** A map's count: so much dust a cell. */
export type Counted = { sum: Float32Array };
let room: Room | null | undefined;
let mine: Counted | null = null;
let byWas: Uint8Array | null = null;
let fullWas = -1;
function roomNow(): Room | null {
  if (room !== undefined) return room;
  try {
    const k = new WebAssembly.Instance(new WebAssembly.Module(Uint8Array.from(atob(MASS_DUST), (c) => c.charCodeAt(0)))).exports as unknown as Kernel;
    const { buffer } = k.memory;
    const floats = (n: number, long: number): Float32Array => new Float32Array(buffer, k.where(n), long);
    room = {
      k, x: floats(0, ROOM.grains), y: floats(1, ROOM.grains), falls: floats(2, 2050), sum: floats(3, ROOM.cells), in: new Uint8Array(buffer, k.where(4), ROOM.grains), num: new Float64Array(buffer, k.where(5), 40),
      by: new Uint8Array(buffer, k.where(6), ROOM.grains), steps: floats(7, 64), layer: new Uint32Array(buffer, k.where(8), ROOM.cells), tones: new Uint32Array(buffer, k.where(9), ROOM.wide * 5),
    };
  } catch {
    // (No WebAssembly here: the plain way.)
    room = null;
  }
  return room;
}
/** What is asked: which grains (every `parts`th from `part`), where they are, which not to count (gone in, `in`, and by a hole: `by` is `hole`), the falls read at even steps, and the law's numbers in the kernel's own order (`dust.c`). */
export type DustAsk = { n: number; part: number; parts: number; rows: number; right: boolean; w: number; h: number; x: Float32Array; y: Float32Array; in: Uint8Array; by: Uint8Array; hole: number; falls: Float32Array; num: readonly number[] };
/** Counts them into `dust`; false: it could not, and `dust.sum` is as it was. */
export function dustBy(ask: DustAsk, dust: Counted): boolean {
  DUST_FAST.last = false;
  const cells = ask.w * ask.h;
  const k = DUST_FAST.on && ask.n <= ROOM.grains && cells <= ROOM.cells && ask.w <= ROOM.wide ? roomNow() : null;
  if (k === null) return false;
  if (mine !== dust) {
    mine?.sum.set(k.sum.subarray(0, mine.sum.length));
    k.sum.set(dust.sum);
    mine = dust;
  }
  if (ask.part === 0) k.sum.fill(0, 0, cells);
  k.x.set(ask.x.subarray(0, ask.n));
  k.y.set(ask.y.subarray(0, ask.n));
  k.in.set(ask.in.subarray(0, ask.n));
  if (byWas !== ask.by) k.by.set((byWas = ask.by).subarray(0, ask.n));
  k.falls.set(ask.falls);
  k.num.set(ask.num);
  k.k.dust(ask.n, ask.part, ask.parts, ask.rows, ask.right ? 1 : 0, ask.w, ask.h, ask.hole);
  DUST_FAST.last = true;
  return true;
}

const bits = new Uint32Array(1);
const float = new Float32Array(bits.buffer);
/** The least dust that is as much as `want` tones by the plain sum `toneOf` (which only ever goes up with it): found among all the short numbers there are. */
function leastFor(want: number, most: number, toneOf: (v: number) => number): number {
  float[0] = most;
  let [lo, hi] = [0, bits[0]];
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    bits[0] = mid;
    if (toneOf(float[0]) >= want) hi = mid;
    else lo = mid + 1;
  }
  bits[0] = lo;
  return float[0];
}
/** The dots of what was counted last for `dust`, into `layer`: `tones`, five to a column; `toneOf`: which of them so much dust makes on a dither step (`dither`, sixteen); `full`: so much is the most. False: not counted here. */
export function dotsBy(dust: Counted, w: number, h: number, full: number, tones: Uint32Array, dither: readonly number[], toneOf: (v: number, step: number) => number, layer: Uint32Array): boolean {
  if (mine !== dust || !DUST_FAST.last || !room) return false;
  if (fullWas !== full) {
    dither.forEach((step, n) => {
      for (let want = 1; want <= 4; want += 1) (room as Room).steps[n * 4 + want - 1] = leastFor(want, full * 1.01, (v) => toneOf(v, step));
    });
    fullWas = full;
  }
  room.tones.set(tones);
  room.k.dots(w, h);
  layer.set(room.layer.subarray(0, w * h));
  return true;
}
