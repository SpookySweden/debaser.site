import { airInto, CLOSE, eatersOf, GRAIN, grainTable, LOOK, NEAR, SKYLIT, SLABS, STANDS, THINS, type Told } from './march';
import { LOOKING } from './looking-kernel';
import { CUBE, FRONT_BY, GAS_BY, LEAST_GAS, LEAST_TORN, type Volume } from './volume';

/**
 * LINES OF SIGHT LOOKED ALONG BY A KERNEL (`march.ts` `look`), four at a time, in WebAssembly: that is nine tenths of what a picture of a cloud costs the helper. The same sums as `march.ts` works out line by line, which it does wherever there is no kernel, but in numbers half as long: so not the same to
 * the last digit, though told apart by nobody (`Temp/check-omega-nebula-looking.cjs` holds the two together, line by line and in whole pictures). Not a number of the law is written there: all are told with every batch.
 * Not in it, and left to `march.ts`: a dying sun's shell and a blast's sheet.
 */

/** The switch: `today` false leaves every line to `march.ts`, and the page's pictures are what they were, cell for cell. And which way the last batch was looked along (the checks). */
export const LOOKS = { today: false, last: '' };
/** The most lines at once. */
export const LINES = 128;
/** So many bytes of blocks lie in its memory at the most, but for what one look needs: one of the finest, or some small ones: no more than the lists it spares the helper itself (`airOf`) for a few clouds. What is asked for beyond that is carried in anew, in a thousandth of a second or two. (More of them there would be as much more memory, for good: it never shrinks.) */
const ROOM = 9e6;
/** Numbers before a line's slabs, and in each; and as many lamps as the kernel has places for. */
const [HEAD, TELLS, LAMPS, STRONG] = [1, 10, 64, 8];
const APART = HEAD + SLABS * TELLS;

type Kernel = {
  readonly memory: WebAssembly.Memory; room(bytes: number): number; back(at: number): void; says(): number; many(): number; real(): number; thins(): number; stands(): number; fold(table: number): void;
  block(cells: number, air: number, ways: number, falls: number, bare: number, lent: number): void;
  look(lines: number, ways: number, told: number, apart: number, aside: number): void;
};
type Reals = Float32Array | Float64Array;
/** A block carried in: its gas once, its light whenever it is lit anew. */
type Held = { word: string; readonly cells: number; readonly air: number; readonly ways: number; readonly falls: number; readonly bare: number; readonly lent: number };
type Room = { readonly k: Kernel; readonly reals: Float32ArrayConstructor | Float64ArrayConstructor; readonly says: number; readonly ways: number; readonly told: number; /** Where the blocks begin, and how much they take. */ readonly first: number; used: number; blocks: WeakMap<Volume, Held> };

/** (Null: this browser has none.) */
let made: Room | null | undefined;
function roomNow(): Room | null {
  if (!LOOKS.today) return null;
  if (made !== undefined) return made;
  made = null;
  try {
    const k = new WebAssembly.Instance(new WebAssembly.Module(Uint8Array.from(atob(LOOKING), (c) => c.charCodeAt(0)))).exports as unknown as Kernel;
    const reals = k.real() === 8 ? Float64Array : Float32Array;
    const [ways, told] = [take(k, LINES * 6 * 8), take(k, LINES * APART * k.real())];
    // (Its table is made another there, and lies where the first block will.)
    const table = grainTable();
    const first = take(k, table.length);
    new Uint8Array(k.memory.buffer, first, table.length).set(table);
    k.fold(first);
    k.back(first);
    new Float32Array(k.memory.buffer, k.thins(), THINS.length).set(THINS);
    new Float32Array(k.memory.buffer, k.stands(), STANDS.length).set(STANDS);
    made = { k, reals, says: k.says(), ways, told, first, used: 0, blocks: new WeakMap() };
  } catch {
    // (No WebAssembly, or none that takes several at a time, or no room for it: line by line, as ever.)
    made = null;
  }
  return made;
}
/** Made ready now, before the first cloud is needed. */
export const readyLooking = (): boolean => roomNow() !== null;
/** How many bytes its memory has (the checks). */
export const held = (): number => made?.k.memory.buffer.byteLength ?? 0;
function take(k: Kernel, bytes: number): number {
  const at = k.room(bytes);
  if (at === 0) throw new Error('no room');
  return at;
}
const sizesOf = (v: Volume): number[] => {
  const each = v.m ** 3 * 4;
  return [v.cells.byteLength + 16, each * 6 + 16, each * 3, each * Math.max(1, v.strong.length), v.bare.length, v.lent == null ? 0 : each];
};
/** The block in the kernel's memory, as it is lit now. */
function heldIn(r: Room, v: Volume, on: readonly boolean[]): Held {
  const { k } = r;
  let mine = r.blocks.get(v);
  // (A guest came, and with it a list of whose light is whose: it has no place there yet.)
  if (mine !== undefined && v.lent != null && mine.lent === 0) mine = { ...mine, word: '', lent: take(k, v.m ** 3 * 4) };
  if (mine !== undefined) r.blocks.set(v, mine);
  if (mine === undefined) {
    const [cells, air, ways, falls, bare, lent] = sizesOf(v).map((s) => (s === 0 ? 0 : take(k, s)));
    r.used += sizesOf(v).reduce((a, b) => a + b, 0);
    mine = { word: '', cells, air, ways, falls, bare, lent };
    new Uint16Array(k.memory.buffer, cells, v.cells.length).set(v.cells);
    r.blocks.set(v, mine);
  }
  const word = `${v.age}/${on.join()}/${v.lightings ?? 0}`;
  if (mine.word !== word) {
    const put = (at: number, from: Float32Array): void => new Float32Array(k.memory.buffer, at, from.length).set(from);
    airInto(v, new Float32Array(k.memory.buffer, mine.air, v.m ** 3 * 6));
    put(mine.ways, v.ways);
    put(mine.falls, v.falls);
    if (v.lent != null) put(mine.lent, v.lent);
    new Uint8Array(k.memory.buffer, mine.bare, v.bare.length).set(v.bare);
    mine.word = word;
  }
  return mine;
}
/** Room for all the blocks of one look side by side: where they don't fit beside those of others, all of these go. */
export function gathered(all: readonly Volume[]): void {
  const r = made;
  if (r == null) return;
  const more = all.reduce((sum, v) => sum + (r.blocks.has(v) || !byKernel(v) ? 0 : sizesOf(v).reduce((a, b) => a + b, 0)), 0);
  if (more === 0 || r.used + more <= ROOM) return;
  r.k.back(r.first);
  r.used = 0;
  r.blocks = new WeakMap();
}
/** What the kernel is told of a batch, in the order `looking.c` has it (`Say`). */
function sayOf(v: Volume, long: number): number[] {
  const [L, S] = [LOOK, SKYLIT];
  return [
    v.n, v.m, v.age, v.dust, v.cubes, Number(v.kind === 'dark'), Number(v.kind === 'birth'), v.n > 40 ? 1 : 0, Number(v.sky !== undefined), ...(v.sky ?? [0, 0, 0, 0, 0]), eatersOf(v).length, v.strong.length, Number(v.lent != null), (2 / L.steps) * long, SLABS,
    L.glow, L.skin, L.hollow, L.folds, L.oxygen, L.great, L.close, L.far, L.fingers, L.haze, L.threads, L.smoke, L.swept, L.left, L.thrown, L.faces, L.warm, L.shade, L.light,
    S.heart, S.born, S.rim, S.thick, S.lumps, S.side, S.warm, S.blue, ...S.far, S.plain, S.sided, S.much,
    NEAR, GRAIN, CLOSE, GAS_BY, FRONT_BY, LEAST_GAS, LEAST_TORN, CUBE,
  ];
}

/** Whether such a cloud is looked at by the kernel. */
export const byKernel = (v: Volume): boolean => (v.kind === 'birth' || v.kind === 'dark' || v.kind === 'reflection') && v.lamps.length <= LAMPS && v.strong.length <= STRONG && roomNow() !== null;
/** Lines looked along `many` at a time (no more than `LINES`), six numbers of `lines` each: from where, and the unit way. Null: not by it, and nothing is touched. (`had`: numbers to write over, of a batch that is told.) */
export function lookedMany(v: Volume, on: readonly boolean[], lines: Float64Array, many: number, aside: number, long: number, had: Reals | null): Reals | null {
  const r = byKernel(v) ? roomNow() : null;
  LOOKS.last = r === null ? 'lines' : 'kernel';
  if (r === null) return null;
  const { k, reals } = r;
  let mine: Held;
  try {
    mine = heldIn(r, v, on);
  } catch {
    // (No room for this block: emptied, and this batch line by line.)
    r.k.back(r.first);
    r.used = 0;
    r.blocks = new WeakMap();
    LOOKS.last = 'lines';
    return null;
  }
  const { buffer } = k.memory;
  const say = sayOf(v, long);
  if (say.length !== k.many()) throw new Error(`the kernel is told ${say.length} numbers and reads ${k.many()}`);
  const all = new Float64Array(buffer, r.says, say.length + LAMPS * 4 + STRONG * 3);
  all.set(say);
  eatersOf(v).forEach((l, n) => all.set([l.x, l.y, l.z, l.power], say.length + n * 4));
  v.strong.forEach((q, n) => all.set([v.lamps[q].x, v.lamps[q].y, v.lamps[q].z], say.length + LAMPS * 4 + n * 3));
  new Float64Array(buffer, r.ways, many * 6).set(lines.subarray(0, many * 6));
  k.block(mine.cells, mine.air, mine.ways, mine.falls, mine.bare, mine.lent);
  k.look(many, r.ways, r.told, APART, aside);
  // (Out of its memory: the next cloud of the same lines is looked at before these are read.)
  const out = had ?? new reals(LINES * APART);
  out.set(new reals(buffer, r.told, many * APART));
  return out;
}
/** The `nth` of those lines, as `look` would have told it. */
export function tell(its: Reals, nth: number, out: Told): Told {
  let o = nth * APART;
  out.n = its[o];
  o += HEAD;
  for (let q = 0; q < out.n; q += 1, o += TELLS) {
    const s = out.slab[q];
    s.dust = its[o];
    s.glow = its[o + 1];
    s.hard = its[o + 2];
    s.lit = its[o + 3];
    s.by = its[o + 4];
    s.hot = s.rich = 0;
    out.at[q] = its[o + 5];
    out.own[q] = its[o + 6];
    out.stays[q] = its[o + 7];
    out.rest[q] = its[o + 8];
    out.warm[q] = its[o + 9];
  }
  return out;
}
