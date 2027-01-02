import type { Box } from './kept';
import { SHEETS_WASM } from './sheets-kernel';

/**
 * WHOLE SHEETS, GONE OVER BY A KERNEL, four cells at a time: one picture giving way to another (`kept.ts` `crossOver`), and the sheet over the picture (`putSheet`). The same cells to the last one as `kept.ts` works out itself, which it does where there is no kernel
 * (`Temp/check-omega-nebula-sheets.cjs` holds the two together).
 * The sheets may live in its memory (`sheetIn`): they are whole numbers like any other to who writes on them, and it finds them where they are. Any other sheet is carried in, and out again. All its room is taken at once, for one size of sheet, and it never grows: another size has another.
 */

/** The switch: `kernel` false leaves it all to `kept.ts`; and which way the last was done (the checks). */
export const SHEETS = { kernel: true, last: '' };
/** So many sheets live in it (one picture may give way within another, and that in one more, eight deep at the most), and there is room for two from elsewhere. */
const OWN = 9;
/** (No sheet is larger than so many cells, or all of them together would be more than a kernel may have.) */
const LARGEST = 1 << 22;
/** The picture is carried in and out by pieces of so many cells: small enough that each is still at hand when it goes back. */
const PIECE = 4096;
/** Cells left empty behind each: the kernel looks past its end. */
const PAST = 16;

type Kernel = {
  readonly memory: WebAssembly.Memory; room(bytes: number): number; bayer(): number;
  cross(sheet: number, other: number, w: number, t: number, from: number, j1: number, every: number, i0: number, i1: number, page: number, faint: number): void;
  any(sheet: number, size: number): number;
  put(picture: number, sheet: number, size: number): void;
};
type Room = { readonly size: number; readonly k: Kernel; readonly buffer: ArrayBuffer; readonly picture: Uint32Array; readonly own: readonly Int32Array[]; readonly guests: readonly [Int32Array, Int32Array]; told: boolean };

let made: WebAssembly.Module | null | undefined;
let room: Room | null = null;

function roomFor(size: number): Room | null {
  if (!SHEETS.kernel || made === null || size < 1 || size > LARGEST) return null;
  if (room !== null && room.size === size) return room;
  room = null;
  try {
    const k = new WebAssembly.Instance((made ??= new WebAssembly.Module(Uint8Array.from(atob(SHEETS_WASM), (c) => c.charCodeAt(0))))).exports as unknown as Kernel;
    const long = ((size + PAST) * 4 + 15) & ~15;
    const at = k.room(long * (OWN + 2) + (PIECE + PAST) * 4);
    if (at === 0) throw new Error('no room');
    // (From here on its memory stays where it is.)
    const buffer = k.memory.buffer as ArrayBuffer;
    const sheet = (n: number): Int32Array => new Int32Array(buffer, at + n * long, size);
    room = { size, k, buffer, own: Array.from({ length: OWN }, (_, n) => sheet(n)), guests: [sheet(OWN), sheet(OWN + 1)], picture: new Uint32Array(buffer, at + (OWN + 2) * long, PIECE), told: false };
  } catch {
    // (No WebAssembly, or none that takes several at a time, or no room for it.)
    made = null;
  }
  return room;
}
/** Is it one of those that live there? */
const lives = (r: Room, sheet: Int32Array): boolean => sheet.buffer === r.buffer && sheet.length === r.size;

/** Those of the page's own memory, where there is no kernel. */
const plain: Int32Array[] = [];
/** The `n`th sheet of so many cells, the same one each time it is asked for till another size is, with what was last on it. It lives in the kernel's memory where there is one, and there is room for it. */
export function sheetIn(n: number, size: number): Int32Array {
  const r = n < OWN ? roomFor(size) : null;
  if (r !== null) return r.own[n];
  return plain[n]?.length === size ? plain[n] : (plain[n] = new Int32Array(size));
}

/** `crossOver`, by the kernel: `t` 256ths of `other`; `from`: the first row; `faint`: how much brighter than the page is seen. False: not by it, and nothing is touched. */
export function crossedByKernel(sheet: Int32Array, other: Int32Array, w: number, t: number, from: number, every: number, page: number, [i0, i1, , j1]: Box, faint: number, bayer: Uint8Array): boolean {
  const r = sheet.length !== other.length || i0 < 0 || i1 > w || j1 * w > sheet.length || !(t > 0) ? null : roomFor(sheet.length);
  SHEETS.last = r === null ? 'cells' : 'kernel';
  if (r === null) return false;
  if (from >= j1 || i0 >= i1) return true;
  const { k, guests } = r;
  if (!r.told) {
    new Uint8Array(r.buffer, k.bayer(), 16).set(bayer);
    r.told = true;
  }
  const [a, b] = [sheet, other].map((s, n) => (lives(r, s) ? s : guests[n]));
  const rows = (to: Int32Array, was: Int32Array): void => {
    if (every === 1) to.set(was.subarray(from * w, j1 * w), from * w);
    else for (let j = from; j < j1; j += every) to.set(was.subarray(j * w + i0, j * w + i1), j * w + i0);
  };
  if (a !== sheet) rows(a, sheet);
  if (b !== other) rows(b, other);
  k.cross(a.byteOffset, b.byteOffset, w, t, from, j1, every, i0, i1, page, faint);
  if (a !== sheet) rows(sheet, a);
  return true;
}

/** `putSheet`, by the kernel; false: not by it, and nothing is touched. The picture is the page's own: only where the sheet has anything is it carried in, and out again. */
export function putByKernel(picture: Uint32Array, sheet: Int32Array): boolean {
  const r = picture.length < sheet.length ? null : roomFor(sheet.length);
  SHEETS.last = r === null ? 'cells' : 'kernel';
  if (r === null) return false;
  const { k, picture: piece } = r;
  const at = lives(r, sheet) ? sheet : r.guests[0];
  if (at !== sheet) at.set(sheet);
  for (let from = 0; from < sheet.length; from += PIECE) {
    const long = Math.min(PIECE, sheet.length - from);
    if (k.any(at.byteOffset + from * 4, long) === 0) continue;
    piece.set(picture.subarray(from, from + long));
    k.put(piece.byteOffset, at.byteOffset + from * 4, long);
    picture.set(long === PIECE ? piece : piece.subarray(0, long), from);
  }
  return true;
}
