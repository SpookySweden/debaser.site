import { grainTable, airOf, BALL_ROUND, CLOSE, eatersOf, glowAt, GRAIN, leftOf, litAt, LOOK, NEAR, NEARER, SKYLIT, SLABS, SLABS_NEAR, STANDS, thinly, THINS, type Phase, type Told } from './march';
import { LOOKING } from './looking-kernel';
import { CUBE, FRONT_BY, GAS_BY, LEAST_GAS, LEAST_TORN, type Volume } from './volume';

/**
 * LINES OF SIGHT LOOKED ALONG BY A KERNEL (`march.ts` `look`), four at a time, in WebAssembly: it is nine tenths of what a picture of a cloud costs the helper. The same sums as `march.ts` works out line by line, which it does where there is no kernel, in numbers half as long: so not the same to
 * the last digit, but told apart by nobody (`Temp/check-omega-nebula-looking.cjs` holds the two together, line by line, and the same text in whole-length numbers to the ninth digit). Not a number of the law is written there twice: they are told with every batch.
 * Not in it, and left to `march.ts`: a dying sun's shell and a blast's sheet.
 */

/** The switches: `kernel` false leaves it all to `march.ts`; `today`: for the clouds of a page that meets none by the law too (OFF: those pictures stay as they are, cell for cell). And which way the last batch was looked along (the checks). */
export const LOOKS = { kernel: true, today: false, last: '' };
/** Room for blocks: some ten of the finest. Once it is full it is emptied, and what is still looked at is carried in anew. */
const ROOM = 96e6;
/** The most lines at once. */
export const LINES = 128;
/** Numbers before a line's slabs, and in each. */
const [HEAD, TELLS] = [4, 10];
/** (As many as the kernel has places for.) */
const [LAMPS, STRONG] = [64, 8];

type Kernel = {
  readonly memory: WebAssembly.Memory; room(bytes: number): number; says(): number; many(): number; real(): number; thins(): number; stands(): number; fold(table: number): void;
  block(cells: number, air: number, ways: number, falls: number, bare: number, lent: number): void;
  look(lines: number, ways: number, told: number, apart: number): void;
};
type Reals = Float32Array | Float64Array;
/** A block carried in: its gas once, its light whenever it is lit anew. */
type Held = { word: string; readonly cells: number; readonly air: number; readonly ways: number; readonly falls: number; readonly bare: number; readonly lent: number };
type Room = { readonly k: Kernel; readonly reals: Float32ArrayConstructor | Float64ArrayConstructor; readonly says: number; readonly ways: number; readonly told: number; used: number; blocks: WeakMap<Volume, Held> };

let made: WebAssembly.Module | null | undefined;
let room: Room | null = null;
let rooms = 0;
/** How many times its memory was begun (the check). */
export const roomMade = (): number => rooms;
function roomNow(): Room | null {
  if (!LOOKS.kernel || made === null) return null;
  if (room !== null && room.used <= ROOM) return room;
  room = null;
  try {
    const k = new WebAssembly.Instance((made ??= new WebAssembly.Module(Uint8Array.from(atob(LOOKING), (c) => c.charCodeAt(0))))).exports as unknown as Kernel;
    const reals = k.real() === 8 ? Float64Array : Float32Array;
    const table = grainTable();
    const [folds, ways, told] = [take(k, table.length), take(k, LINES * 6 * k.real()), take(k, LINES * (HEAD + SLABS_NEAR * TELLS) * k.real())];
    new Uint8Array(k.memory.buffer, folds, table.length).set(table);
    k.fold(folds);
    new Float32Array(k.memory.buffer, k.thins(), THINS.length).set(THINS);
    new Float32Array(k.memory.buffer, k.stands(), STANDS.length).set(STANDS);
    rooms += 1;
    room = { k, reals, says: k.says(), ways, told, used: 0, blocks: new WeakMap() };
  } catch {
    // (No WebAssembly, or none that takes several at a time, or no room for it.)
    made = null;
  }
  return room;
}
function take(k: Kernel, bytes: number): number {
  const at = k.room(bytes);
  if (at === 0) throw new Error('no room');
  return at;
}
/** The block in the kernel's memory, as it is lit now. */
function heldIn(r: Room, v: Volume, on: readonly boolean[]): Held {
  const { k } = r;
  let mine = r.blocks.get(v);
  const [each, falls] = [v.m ** 3 * 4, Math.max(1, v.strong.length)];
  if (mine === undefined) {
    const sizes = [v.cells.byteLength + 16, each * 6 + 16, each * 3, each * falls, v.bare.length, each];
    const [cells, air, ways, fall, bare, lent] = sizes.map((s) => take(k, s));
    r.used += sizes.reduce((a, b) => a + b, 0);
    mine = { word: '', cells, air, ways, falls: fall, bare, lent };
    new Uint16Array(k.memory.buffer, cells, v.cells.length).set(v.cells);
    r.blocks.set(v, mine);
  }
  const word = `${v.age}/${on.join()}/${v.lightings ?? 0}`;
  if (mine.word !== word) {
    const put = (at: number, from: Float32Array): void => new Float32Array(k.memory.buffer, at, from.length).set(from);
    put(mine.air, airOf(v, on));
    put(mine.ways, v.ways);
    put(mine.falls, v.falls);
    if (v.lent != null) put(mine.lent, v.lent);
    new Uint8Array(k.memory.buffer, mine.bare, v.bare.length).set(v.bare);
    mine.word = word;
  }
  return mine;
}
/** What the kernel is told of a batch, in the order `looking.c` has it (`Say`). */
function told(v: Volume, on: readonly boolean[], long: number, how: Phase, aside: number, slabs: number): number[] {
  const [L, S, Q, dark] = [LOOK, SKYLIT, NEARER, v.kind === 'dark'];
  return [
    v.n, v.m, v.age, v.dust, v.cubes, Number(dark), Number(v.kind === 'birth'), how.near, how.inside, how.open ?? 0, Number(how.whole === true), how.pixel, how.cell ?? how.pixel, Math.min(1e6, how.to), long, aside, slabs, v.n > 40 ? 1 : 0,
    Number(v.sky !== undefined), ...(v.sky ?? [0, 0, 0, 0, 0]), v.lamps.length, eatersOf(v).length, v.strong.length, Number(v.lent != null),
    L.steps, glowAt(how.inside), L.skin, L.hollow, L.folds, L.oxygen, L.great, L.close, L.far, L.fingers, L.haze, L.threads, L.smoke, L.swept, leftOf(how), L.thrown, L.faces, L.warm, L.shade, litAt(how.inside),
    S.on, S.core, S.sooner, S.aside, S.much, S.heart, S.born, S.rim, S.thick, S.lumps, S.side, S.warm, S.blue, ...S.far, S.plain, S.sided,
    ...Q.towers, ...Q.drawn, Q.close, Q.between, Q.least, Q.drifts, Q.sheets, Q.even, ...Q.wall, Q.relief, Q.turned, Q.sinks, Q.lifts, Q.thins, Q.clears, Q.calm, Q.spent, Q.rims, Q.rim, Q.share, ...Q.behind, Q.lets, Q.frays, Q.warmer, Q.skins, Q.round, Q.far, Q.strands, Q.dims, Q.dust, Q.veils, Q.forward, Q.shine, Q.blue, Q.skin, Q.edge,
    NEAR, GRAIN, CLOSE, BALL_ROUND.from, BALL_ROUND.to, GAS_BY, FRONT_BY, LEAST_GAS, LEAST_TORN, CUBE,
  ];
}

/** Whether such a cloud is looked at by the kernel. */
export const byKernel = (v: Volume): boolean => (v.kind === 'birth' || v.kind === 'dark' || v.kind === 'reflection') && v.lamps.length <= LAMPS && v.strong.length <= STRONG && roomNow() !== null;
/** Lines looked along, as they were told: read one by one (`tell`). */
export type Looked = { apart: number; told: Reals };
/** `look` along `many` lines (no more than `LINES`), six numbers of `lines` each: from where, and the unit way. Null: not by it, and nothing is touched. */
export function lookedMany(v: Volume, on: readonly boolean[], lines: Float64Array, many: number, aside: number, long: number, how: Phase, had: Looked | null): Looked | null {
  const r = byKernel(v) ? roomNow() : null;
  LOOKS.last = r === null ? 'lines' : 'kernel';
  if (r === null) return null;
  const { k, reals } = r;
  let mine: Held;
  try {
    mine = heldIn(r, v, on);
  } catch {
    // (No room for this block beside the others: emptied, and once more by itself the next time.)
    room = null;
    LOOKS.last = 'lines';
    return null;
  }
  const slabs = SLABS + Math.round((SLABS_NEAR - SLABS) * how.near);
  const apart = HEAD + slabs * TELLS;
  const { buffer } = k.memory;
  const says = told(v, on, long, how, aside, slabs);
  if (says.length !== k.many()) throw new Error(`the kernel is told ${says.length} numbers and reads ${k.many()}`);
  const all = new reals(buffer, r.says, says.length + LAMPS * 5 + LAMPS * 4 + STRONG * 3);
  all.set(says);
  let at = says.length;
  v.lamps.forEach((l, n) => all.set([l.x, l.y, l.z, l.power, Number(on[n])], at + n * 5));
  at += LAMPS * 5;
  eatersOf(v).forEach((l, n) => all.set([l.x, l.y, l.z, l.power], at + n * 4));
  at += LAMPS * 4;
  v.strong.forEach((q, n) => all.set([v.lamps[q].x, v.lamps[q].y, v.lamps[q].z], at + n * 3));
  new reals(buffer, r.ways, many * 6).set(lines.subarray(0, many * 6));
  k.block(mine.cells, mine.air, mine.ways, mine.falls, mine.bare, mine.lent);
  k.look(many, r.ways, r.told, apart);
  // (Out of its memory: the next cloud of the same lines is looked at before these are read.)
  const out = had !== null && had.told.length >= many * apart && had.told instanceof reals ? had : { apart, told: new reals(LINES * apart) };
  out.apart = apart;
  out.told.set(new reals(buffer, r.told, many * apart));
  return out;
}
/** The `nth` of those lines, as `look` would have told it. */
export function tell({ apart, told: its }: Looked, nth: number, out: Told): Told {
  let o = nth * apart;
  out.n = its[o];
  thinly[0] = its[o + 1];
  thinly[1] = its[o + 2];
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
