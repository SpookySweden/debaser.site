import { MASS_DUST } from './mass-dust-kernel';

/** THE DRAWING OUT's dust by a small kernel (`mass-dust-kernel.ts`): `dustOf`'s count of grains (`mass-draw.ts`), the same to the last bit. Where there is none, or the picture is too large for it, the plain way does it. */
export const DUST_FAST = { on: true, last: false };
const ROOM = { grains: 102400, cells: 1 << 20 };
type Kernel = { readonly memory: WebAssembly.Memory; where(k: number): number; dust(n: number, part: number, parts: number, rows: number, right: number, w: number, h: number): void };
type Room = { dust: Kernel['dust']; x: Float32Array; y: Float32Array; falls: Float32Array; sum: Float32Array; no: Uint8Array; num: Float64Array };
let room: Room | null | undefined;
function roomNow(): Room | null {
  if (room !== undefined) return room;
  try {
    const kernel = new WebAssembly.Instance(new WebAssembly.Module(Uint8Array.from(atob(MASS_DUST), (c) => c.charCodeAt(0)))).exports as unknown as Kernel;
    const { buffer } = kernel.memory;
    const floats = (k: number, n: number): Float32Array => new Float32Array(buffer, kernel.where(k), n);
    room = { dust: kernel.dust, x: floats(0, ROOM.grains), y: floats(1, ROOM.grains), falls: floats(2, 2050), sum: floats(3, ROOM.cells), no: new Uint8Array(buffer, kernel.where(4), ROOM.grains), num: new Float64Array(buffer, kernel.where(5), 40) };
  } catch {
    // (No WebAssembly here: the plain way.)
    room = null;
  }
  return room;
}
/** What is asked: which grains (every `parts`th from `part`), where they are, which not to count (`no`), the falls read at even steps, and the law's numbers in the kernel's own order (`dust.c`). */
export type DustAsk = { n: number; part: number; parts: number; rows: number; right: boolean; w: number; h: number; x: Float32Array; y: Float32Array; no: (into: Uint8Array) => void; falls: Float32Array; num: readonly number[] };
/** Counts them into `sum`; false: it could not. */
export function dustBy(ask: DustAsk, sum: Float32Array): boolean {
  DUST_FAST.last = false;
  if (!DUST_FAST.on || ask.n > ROOM.grains || sum.length > ROOM.cells) return false;
  const k = roomNow();
  if (k === null) return false;
  k.x.set(ask.x.subarray(0, ask.n));
  k.y.set(ask.y.subarray(0, ask.n));
  ask.no(k.no);
  k.falls.set(ask.falls);
  k.num.set(ask.num);
  k.sum.set(sum);
  k.dust(ask.n, ask.part, ask.parts, ask.rows, ask.right ? 1 : 0, ask.w, ask.h);
  sum.set(k.sum.subarray(0, sum.length));
  DUST_FAST.last = true;
  return true;
}
