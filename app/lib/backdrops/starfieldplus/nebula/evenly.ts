import { EVENLY } from './evenly-kernel';
import { MARKS, REDS, VEIL } from './kept';

/**
 * CLOUDS LAID EVENLY (GALAXY ARMS): the sheet over the picture as `kept.ts` `putSheet` lays it, but for a cloud seen from among a galaxy's arms, whose own lanes and glow are smooth: in dots of its own with black holes between them it
 * was of another stuff than they. What the cells round each hide and shine is that place's: so much of what is behind comes through, the red of it best, and the cloud's light is on it.
 * In whole numbers, by a kernel (`Temp/evenly/evenly.c`), and by the page itself where there is none: the same cells, bit for bit (`Temp/check-omega-evenly.cjs`).
 */
type Kernel = { readonly memory: WebAssembly.Memory; room(bytes: number): number; rows(sheet: number, has: number, w: number, h: number): number; evenly(picture: number, sheet: number, has: number, gone: number, across: number, w: number, h: number, y0: number, y1: number, part: number, page: number): void };
type Room = { readonly w: number; readonly h: number; readonly k: Kernel; readonly at: readonly [number, number, number, number]; readonly picture: Uint32Array; readonly sheet: Int32Array; readonly gone: Uint8Array };
/** The switch (the check): false leaves it to the page. */
export const EVEN = { kernel: true };
let room: Room | null = null, none = false;
const goneOf = (w: number, h: number): number => (Math.ceil(w / 4) + 1) * (Math.ceil(h / 4) + 1);
function roomFor(w: number, h: number): Room | null {
  if (!EVEN.kernel || none || w > 4096) return null;
  if (room !== null && room.w === w && room.h === h) return room;
  room = null;
  try {
    const k = new WebAssembly.Instance(new WebAssembly.Module(Uint8Array.from(atob(EVENLY), (c) => c.charCodeAt(0)))).exports as unknown as Kernel;
    const at = [k.room(w * h * 4), k.room(w * h * 4), k.room(h), k.room(goneOf(w, h))] as const;
    if (at.includes(0)) throw new Error('no room');
    const { buffer } = k.memory;
    room = { w, h, k, at, picture: new Uint32Array(buffer, at[0], w * h), sheet: new Int32Array(buffer, at[1], w * h), gone: new Uint8Array(buffer, at[3], goneOf(w, h)) };
  } catch {
    // (No WebAssembly, or none that takes several at a time, or no room for it.)
    none = true;
  }
  return room;
}
/** The kernel and its room, in a picture that has nothing to lay yet. */
export const readyEvenly = (w: number, h: number): void => void roomFor(w, h);
/** `much`: how far it goes from the dots to that, as the arms come and go. `gone`: as `putSheet` has it. */
export function putEvenly(picture: Uint32Array, sheet: Int32Array, w: number, much: number, ground: number, gone: Uint8Array | null = null): void {
  const h = (sheet.length / w) | 0, part = Math.round(much * 256), page = ground & 0xffffff, r = roomFor(w, h);
  if (r === null) { plainly(picture, sheet, w, h, part, page, gone); return; }
  r.sheet.set(sheet);
  if (gone !== null) gone.fill(0);
  const rows = r.k.rows(r.at[1], r.at[2], w, h);
  if (rows < 0) return;
  const y0 = Math.max(0, (rows & 0xffff) - WIDE), y1 = Math.min(h - 1, (rows >>> 16) + WIDE), [from, to] = [y0 * w, (y1 + 1) * w];
  r.picture.set(picture.subarray(from, to), from);
  if (gone !== null) r.gone.fill(0);
  r.k.evenly(r.at[0], r.at[1], r.at[2], gone === null ? 0 : r.at[3], Math.ceil(w / 4) + 1, w, h, y0, y1, part, page);
  picture.set(r.picture.subarray(from, to), from);
  if (gone !== null) gone.set(gone.length === r.gone.length ? r.gone : r.gone.subarray(0, gone.length));
}
/** So many cells to each side the dust is taken evenly over (its light over one): thin dust is a scatter without a pattern, and over the nine about a cell alone it was still powder. */
const WIDE = 3;
/** Of 256: what a cell that reddens takes of red, green and blue; and what it leaves of them where it is laid in dots (`putSheet`). */
const TAKES = [23, 74, 110] as const, LEAVES = [232, 182, 146] as const;
/** The page's own way: each cell by itself. (Slow, and only where there is no kernel.) */
function plainly(picture: Uint32Array, sheet: Int32Array, w: number, h: number, part: number, page: number, gone: Uint8Array | null): void {
  const within = (n: number, most: number): number => (n < 0 ? 0 : n >= most ? most - 1 : n), across = Math.ceil(w / 4) + 1;
  if (gone !== null) gone.fill(0);
  // (How many of the seven beside each other hide, and how many redden: by rows first, or it were forty-nine a cell.)
  const [hide, red] = [new Uint8Array(w * h), new Uint8Array(w * h)];
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) for (let i = -WIDE; i <= WIDE; i += 1) {
    const mine = sheet[y * w + within(x + i, w)] & MARKS;
    if ((mine & VEIL) !== 0) hide[y * w + x] += 1;
    else if (mine === REDS) red[y * w + x] += 1;
  }
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
    const at = y * w + x, mine = sheet[at], sum = [0, 0, 0];
    let [veil, reds] = [0, 0];
    for (let j = -WIDE; j <= WIDE; j += 1) {
      const there = within(y + j, h) * w + x;
      veil += hide[there];
      reds += red[there];
    }
    for (let j = -1; j <= 1; j += 1) for (let i = -1; i <= 1; i += 1) {
      const there = sheet[within(y + j, h) * w + within(x + i, w)];
      for (let c = 0; c < 3; c += 1) sum[c] += (there >>> (8 * c)) & 255;
    }
    if ((mine & VEIL) !== 0 && gone !== null) gone[(y >> 2) * across + (x >> 2)] += 1;
    if ((sum[0] | sum[1] | sum[2] | veil | reds) === 0) continue;
    const seen = picture[at], was = (seen === 0 ? page : seen) & 0xffffff, ink = mine & 0xffffff;
    const total = (v: number): number => (v & 255) + ((v >>> 8) & 255) + (v >>> 16);
    const over = (seen & 0xffffff) === 0 || (mine & VEIL) !== 0 || ((mine & REDS) === 0 && total(was) < total(ink));
    let out = 0;
    for (let c = 0; c < 3; c += 1) {
      const of = (v: number): number => (v >>> (8 * c)) & 255;
      const through = ((12544 - veil * 256 - reds * TAKES[c]) * 5349) >> 10;
      let v = Math.min(255, (of(was) * through + sum[c] * 7282 + 32768) >> 16);
      if (part < 256) {
        const dot = over ? of(ink === 0 ? page : ink) : (mine & REDS) !== 0 ? Math.max(of(ink), (of(was) * LEAVES[c]) >> 8) : of(was);
        v = (dot * (256 - part) + v * part + 128) >> 8;
      }
      out |= Math.max(v, of(page)) << (8 * c);
    }
    // (Never darker than the page is where nothing stands.)
    picture[at] = out === page ? 0 : out | 0xff000000;
  }
}
