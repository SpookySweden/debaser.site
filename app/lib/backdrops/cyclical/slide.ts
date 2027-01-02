import { SLIDE } from './slide-kernel';

/**
 * THE SLIDE of the web's specks (`darkmatter.ts`): from a set laid to the next one every speck goes from where its twin was to where it is. On a wide window that is some 270,000 of them in every picture, and one in
 * twenty finds a cell with nothing on it. So it is done in whole numbers from one tidy list, four at a time in a small kernel (`slide-kernel.ts`), or one by one where there is none: the same cells, to the last one.
 */

/** A set as `darkmatter.ts` has it: its cells, inks and lucks; `pair`: which of the older set's each is the same speck as (-1: none), `taken`: which of those are somebody's. */
type Set = { readonly n: number; readonly wide: number; readonly tall: number; readonly x: Int16Array; readonly y: Int16Array; readonly luck: Uint8Array; readonly ink: Uint8Array; readonly pair: Int32Array | null; readonly taken: Uint8Array | null };
/** How each speck slides: from `x`, `y`, and how far (`dx`, `dy`); `late`: its luck if it has no twin (-1: it has one). `gone`: those of the older set with no twin. `fine`: in how many parts of a cell all this is said (1: in cells). */
export type Ways = { readonly x: Int16Array; readonly dx: Int16Array; readonly y: Int16Array; readonly dy: Int16Array; readonly late: Int16Array; readonly gone: Int32Array; readonly fine: number };
/**
 * For two sets on one grid (nearly always) in whole cells. Between two grids (the web goes from one rung of its ladder to the next) a speck starts somewhere between two cells of the new one: there all is said in parts of a cell, a power of two of
 * them, as many as a list of small numbers holds. Null: the grid is too wide for any.
 */
export function waysOf(now: Set, was: Set): Ways | null {
  if (now.pair === null || now.taken === null) return null;
  const { n, pair, taken } = now;
  const same = was.wide === now.wide && was.tall === now.tall;
  let fine = same ? 1 : 16;
  while (fine > 1 && Math.max(now.wide, now.tall) * fine > 0x7fff) fine /= 2;
  if (!same && fine === 1) return null;
  const [wide, tall] = [now.wide * fine, now.tall * fine];
  const [rx, ry] = [now.wide / was.wide, now.tall / was.tall];
  const [x, dx, y, dy, late] = [0, 1, 2, 3, 4].map(() => new Int16Array(n));
  for (let i = 0; i < n; i += 1) {
    const j = pair[i];
    if (j < 0) {
      x[i] = now.x[i] * fine;
      y[i] = now.y[i] * fine;
      late[i] = now.luck[i];
      continue;
    }
    late[i] = -1;
    x[i] = same ? was.x[j] : Math.round(((was.x[j] + 0.5) * rx - 0.5) * fine);
    y[i] = same ? was.y[j] : Math.round(((was.y[j] + 0.5) * ry - 0.5) * fine);
    const across = now.x[i] * fine - x[i];
    const down = now.y[i] * fine - y[i];
    dx[i] = across > wide / 2 ? across - wide : across < -wide / 2 ? across + wide : across;
    dy[i] = down > tall / 2 ? down - tall : down < -tall / 2 ? down + tall : down;
  }
  let many = 0;
  for (let j = 0; j < was.n; j += 1) many += 1 - taken[j];
  const gone = new Int32Array(many);
  for (let j = 0, k = 0; j < was.n; j += 1) if (taken[j] === 0) gone[k++] = j;
  return { x, dx, y, dy, late, gone, fine };
}

/** The ways of a set with none before it (the first of a sky, which may stand for many seconds): every speck where it is. */
export function standing(now: Set): Ways {
  const { n } = now;
  return { x: now.x.slice(0, n), dx: new Int16Array(n), y: now.y.slice(0, n), dy: new Int16Array(n), late: new Int16Array(n).fill(-1), gone: new Int32Array(0), fine: 1 };
}

/** The screen a set is seen on: `by` cells of it to one of the set's, from (`ox`, `oy`), the whole of it `ws` by `hs` round. */
export type Seen = { readonly w: number; readonly h: number; readonly by: number; readonly ox: number; readonly oy: number; readonly ws: number; readonly hs: number };
/** The switch: false draws them one by one; and which way the last were drawn (the checks). */
export const SLIDING = { kernel: true, last: '' };

/**
 * Every speck of the set, `part` 256ths of its way, on the cell it is over if none is there: `no` says where one may not be (a spare row above and below), `lit` its ink's look. How many were drawn.
 * Of two that come to one cell the first in the set has it.
 */
export function slideAll(pixels: Uint32Array, mark: Uint8Array, no: Uint8Array, lit: Uint32Array, set: Set, ways: Ways, part: number, share: number, screen: Seen): number {
  const { fine } = ways;
  // (Said in parts of a cell: the same screen, to a grid of that many more, each of its cells so much smaller; a speck still lies in the middle of its own.)
  const laid = fine === 1 ? set : { ...set, wide: set.wide * fine, tall: set.tall * fine };
  const off = 0.5 * screen.by * (1 - 1 / fine);
  const seen = fine === 1 ? screen : { ...screen, by: screen.by / fine, ox: screen.ox - off, oy: screen.oy - off };
  if (SLIDING.kernel) {
    const drawn = byKernel(pixels, mark, no, lit, laid, ways, part, share, seen);
    SLIDING.last = 'kernel';
    if (drawn >= 0) return drawn;
  }
  SLIDING.last = 'plain';
  const { n, ink, luck, wide, tall } = laid;
  const { x, dx, y, dy, late } = ways;
  const { w, h, by, ox, oy, ws, hs } = seen;
  const [W256, H256] = [wide * 256, tall * 256];
  let drawn = 0;
  for (let i = 0; i < n; i += 1) {
    if (late[i] >= part || luck[i] >= share) continue;
    let Y = y[i] * 256 + dy[i] * part;
    if (Y < 0) Y += H256;
    else if (Y >= H256) Y -= H256;
    let cy = Math.floor((Y / 256 + 0.5) * by - oy);
    if (cy < 0) cy += hs;
    if (cy < 1 || cy >= h - 1) continue;
    let X = x[i] * 256 + dx[i] * part;
    if (X < 0) X += W256;
    else if (X >= W256) X -= W256;
    let cx = Math.floor((X / 256 + 0.5) * by - ox);
    if (cx < 0) cx += ws;
    if (cx < 1 || cx >= w - 1) continue;
    const at = (cy + 1) * w + cx;
    if (no[at] !== 0) continue;
    no[at] = 1;
    mark[at - w] = 1;
    pixels[at - w] = lit[ink[i]];
    drawn += 1;
  }
  return drawn;
}

/** `make`: room for so many specks and cells, and where it is (0: none to be had). `slide`: how many cells were come to. */
type Kernel = { readonly memory: WebAssembly.Memory; make(n: number, cells: number): number; slide(n: number, part: number, share: number, wide: number, tall: number, w: number, h: number, by: number, ox: number, oy: number, ws: number, hs: number): number };
/** The kernel (null: none here), whose ways lie in it, for how many cells, and its lists there. */
let kernel: Kernel | null | undefined;
const holds = { ways: null as Ways | null, cells: 0, no: new Uint8Array(0), found: new Int32Array(0) };
function kernelNow(): Kernel | null {
  if (kernel !== undefined) return kernel;
  try {
    const bytes = Uint8Array.from(atob(SLIDE), (c) => c.charCodeAt(0));
    kernel = new WebAssembly.Instance(new WebAssembly.Module(bytes)).exports as unknown as Kernel;
  } catch {
    // (No WebAssembly, or none that takes four at a time: one by one.)
    kernel = null;
  }
  return kernel;
}
function byKernel(pixels: Uint32Array, mark: Uint8Array, no: Uint8Array, lit: Uint32Array, laid: Set, ways: Ways, part: number, share: number, { w, h, by, ox, oy, ws, hs }: Seen): number {
  const k = kernelNow();
  if (k === null) return -1;
  const { n, ink, wide, tall } = laid;
  if (holds.ways !== ways || holds.cells !== no.length) {
    const from = k.make(n, no.length);
    if (from === 0) return -1;
    // (As `slide.c` has them.)
    const [room, spots] = [(n + 15) & ~15, (no.length + 15) & ~15];
    const { buffer } = k.memory;
    [ways.x, ways.dx, ways.y, ways.dy, ways.late].forEach((list, q) => new Int16Array(buffer, from + q * room * 2, n).set(list));
    // (What is past the end of the last four is late for good.)
    new Int16Array(buffer, from + 4 * room * 2, room).fill(0x7fff, n);
    new Uint8Array(buffer, from + 10 * room, n).set(laid.luck.subarray(0, n));
    Object.assign(holds, { ways, cells: no.length, no: new Uint8Array(buffer, from + 11 * room, no.length), found: new Int32Array(buffer, from + 11 * room + spots, spots * 2) });
  }
  const { found } = holds;
  holds.no.set(no);
  const many = k.slide(n, part, share, wide, tall, w, h, by, ox, oy, ws, hs);
  for (let q = 0; q < many; q += 1) {
    const at = found[q * 2];
    no[at] = 1;
    mark[at - w] = 1;
    pixels[at - w] = lit[ink[found[q * 2 + 1]]];
  }
  return many;
}
