import type { Air, AirLaid, Ball, Mixed } from './air';
import { fireNow, type Box, type Deep, type Fire, type From, type Laid, type Tile } from './kept';
import { LAYING } from './laying-kernel';

/**
 * A PICTURE KEPT IN DEPTHS, LAID BY A KERNEL (`kept.ts` `layBetween`): two and four cells at a time, in WebAssembly, for it is most of what a cloud before you or round you costs the page: three depths, six while one picture gives way to another, each cell of the screen
 * looked up softly in every one. The same cells to the last one as `kept.ts` works out itself, which it does where there is no kernel (but for `between`; `Temp/check-omega-nebula-laying.cjs` holds the two together).
 * And soft gas looked through (`air.ts` `mixedAir`, `walk`, `layAir`), by the same kernel in a memory of its own: likewise the same cells, and with no jolt the first time, or after a while without it.
 * What it reads lies in its own memory: a tile is carried in when it is first laid, a sheet as it is laid on. All its room is taken at once, for one size of screen, and it never grows.
 */

/** The switches: `kernel` false leaves it all to `kept.ts`, `between` false looks up every row; and which way the last was laid (the checks). */
export const LAYS = { kernel: true, between: true, last: '', air: '' };
/** Room for tiles: some twenty of the pictures made ahead, or one from outside at its finest and half as much again. Once it is full it is emptied, and what is still laid is carried in anew. */
const ROOM = 12 << 20;
/** So many nets are kept: one for each depth of the two pictures there may be. */
const NETS = 6;
/** Dots so many cells wide (for each row that is passed over), and rows may lie between others. (2.5 till pictures made ahead had finer dots, 2026-12-26: then none of them counted, and rolling in cost a quarter more.) */
const WIDE = 1.2;
const [RUN, BAND] = [16, 8];

type Kernel = {
  readonly memory: WebAssembly.Memory; room(bytes: number): number; begin(): void; edges(by: number): void; says(): number; which(): number; asideX(): number; asideY(): number; bayer(): number;
  wipe(stack: number, w: number, h: number, first: number, every: number): void;
  depth(w: number, h: number, first: number, every: number, big: number, full: number, n0: number, n1: number, j0: number, j1: number, stack: number, clears: number, dots: number, hows: number, near: number, tw: number, th: number, kw: number, kh: number, have: number, on: number, x: number, y: number, some: number, lits: number): number;
  blocks(dots: number, w: number, h: number, out: number): void;
  fires(index: number, dots: number, hows: number, k: number, there: number, come: number): void;
  between(stack: number, clears: number, w: number, h: number, first: number, every: number): void;
  mix(a: number, b: number, w: number, i0: number, i1: number, from: number, j1: number, every: number, mine: number): void;
  airs(which: number): number;
  blend(a: number, b: number, to: number, knots: number): void;
  only(on: number): number; walk(w: number, h: number, gap: number, across: number, down: number, steps: number, n: number, dark: number, two: number, part: number, cells: number, lamps: number, cells2: number, lamps2: number, lines: number): void;
  air(sheet: number, stack: number, lines: number, across: number, gap: number, w: number, h: number, first: number, every: number, big: number, least: number, most: number, ground: number, levels: number, light: number, hides: number, to: number, from: number, many: number, unit: number): void;
  tones(sheet: number, stack: number, clears: number, w: number, i0: number, i1: number, from: number, j1: number, every: number, big: number, scattered: number, least: number, most: number, page: number, light: number, dust: number): void;
};
/** Where every `RUN`th cell of every `BAND`th row reads a tile, each row worked out when it is first asked for, for one place of the camera: after a flight the rows of one picture are gone over in eight goes, and each went through all of it again. */
type Net = { tile: Tile | null; readonly key: Float64Array; readonly have: Uint8Array; readonly on: number; readonly x: number; readonly y: number };
/** A tile carried in: its dots (light, and what they hide), and how clear its tones are. */
type Held = { readonly at: number; readonly dots: Int32Array; readonly hows: Uint8Array; /** Where it has anything at all; and whether some of its dots were made others since that was looked up (`turnInto`). */ readonly some: number; turned: boolean };
type Room = { readonly w: number; readonly h: number; readonly k: Kernel; readonly says: Float64Array; readonly stacks: readonly [number, number]; readonly clears: number; readonly sheet: Int32Array; readonly nets: readonly Net[]; next: number; readonly pool: number; used: number; tiles: WeakMap<Tile, Held>; /** ...and the fine fire of a picture: which dot has a patch, and each depth's own dots. */ fires: WeakMap<Fire, { readonly at: number; readonly dots: readonly number[]; readonly many: number; readonly some: number }> };
/** What `kept.ts` scatters its cells by. */
export type Scatter = { readonly which: Uint8Array; readonly asideX: Int8Array; readonly asideY: Int8Array; readonly bayer: Uint8Array };

let made: WebAssembly.Module | null | undefined;
let room: Room | null = null;
const kernelNow = (): Kernel => new WebAssembly.Instance((made ??= new WebAssembly.Module(Uint8Array.from(atob(LAYING), (c) => c.charCodeAt(0))))).exports as unknown as Kernel;
/** So many bytes of a kernel's memory; it throws where there are none. */
function take(k: Kernel, bytes: number): number {
  const at = k.room(bytes);
  if (at === 0) throw new Error('no room');
  return at;
}
/** Some rows of one sheet put into another: of a few only those. */
function carry(to: Int32Array, was: Int32Array, w: number, from: number, end: number, every: number): void {
  if (every < 3) to.set(was.subarray(from * w, end * w), from * w);
  else for (let j = from; j < end; j += every) to.set(was.subarray(j * w, j * w + w), j * w);
}

function roomFor(w: number, h: number, scatter: Scatter): Room | null {
  if (!LAYS.kernel || made === null) return null;
  if (room !== null && room.w === w && room.h === h) return room;
  room = null;
  try {
    const k = kernelNow();
    const [across, down] = [Math.ceil(w / RUN) + 1, Math.ceil(h / BAND) + 2];
    const [one, two, clears, sheet] = [take(k, w * h * 4), take(k, w * h * 4), take(k, w * h), take(k, w * h * 4)];
    const places = Array.from({ length: NETS }, () => [take(k, down), take(k, across * down), take(k, across * down * 8), take(k, across * down * 8)] as const);
    const pool = take(k, ROOM);
    // (From here on its memory stays where it is.)
    const { buffer } = k.memory;
    new Uint8Array(buffer, k.which(), 4096).set(scatter.which);
    new Int8Array(buffer, k.asideX(), 4096).set(scatter.asideX);
    new Int8Array(buffer, k.asideY(), 4096).set(scatter.asideY);
    new Uint8Array(buffer, k.bayer(), 16).set(scatter.bayer);
    k.begin();
    const nets = places.map(([have, on, x, y]) => ({ tile: null, key: new Float64Array(KEY), have: new Uint8Array(buffer, have, down), on, x, y }));
    room = { w, h, k, says: new Float64Array(buffer, k.says(), 40), stacks: [one, two], clears, sheet: new Int32Array(buffer, sheet, w * h), nets, next: 0, pool, used: 0, tiles: new WeakMap(), fires: new WeakMap() };
  } catch {
    // (No WebAssembly, or none that takes several at a time, or no room for it.)
    made = null;
  }
  return room;
}
/** The kernel and its room, before the first picture needs them: getting them took that one some ten milliseconds. One thing a call, so no picture has both; false: there is nothing left to do. */
export function readyLaying(w: number, h: number, scatter: Scatter): boolean {
  if (!LAYS.kernel || made === null || (room !== null && room.w === w && room.h === h)) return false;
  if (made !== undefined) return roomFor(w, h, scatter) !== null;
  try {
    made = new WebAssembly.Module(Uint8Array.from(atob(LAYING), (c) => c.charCodeAt(0)));
  } catch {
    made = null;
  }
  return true;
}
/** Lets go of the kernels and all their memory (which never grows less by itself): no cloud is near. They are made again before they are needed, `readyLaying`. */
export function restLaying(): void {
  room = null;
  airy = null;
}
/** (A byte for every four by four dots: where there is anything.) */
const blocksOf = (w: number, h: number): number => (((w + 3) >> 2) * ((h + 3) >> 2) + 15) & ~15;
const longOf = (t: Tile): number => ((t.w * t.h * 5 + 15) & ~15) + ((t.near.byteLength + 15) & ~15) + blocksOf(t.w, t.h);
/** A place in the pool. */
function placeOf(r: Room, long: number): number {
  if (r.used + long > ROOM) {
    r.used = 0;
    r.tiles = new WeakMap();
    r.fires = new WeakMap();
  }
  r.used += long;
  return r.pool + r.used - long;
}
const longOfFire = (f: Fire): number => ((f.index.byteLength + 15) & ~15) + f.depths.reduce((sum, d) => sum + ((d.under.length * 5 + 15) & ~15), 0) + blocksOf(4 * f.index.length, 4);
function burning(r: Room, f: Fire, t: Tile): { readonly at: number; readonly dots: readonly number[]; readonly many: number; readonly some: number } {
  const had = r.fires.get(f);
  if (had !== undefined) return had;
  const at = placeOf(r, longOfFire(f));
  const { buffer } = r.k.memory;
  new Int32Array(buffer, at, f.index.length).set(f.index);
  let next = at + ((f.index.byteLength + 15) & ~15);
  const dots = f.depths.map(({ under, over }) => {
    const mine = next;
    const all = under.length;
    const [ink, hows] = [new Int32Array(buffer, mine, all), new Uint8Array(buffer, mine + all * 4, all)];
    for (let o = 0; o < all; o += 1) {
      ink[o] = under[o] | (over[o] & 0xff000000);
      hows[o] = over[o];
    }
    next += (all * 5 + 15) & ~15;
    return mine;
  });
  r.k.blocks(at, t.w, t.h, next);
  const its = { at, dots, many: f.depths[0].under.length, some: next };
  r.fires.set(f, its);
  return its;
}
function carried(r: Room, t: Tile): Held {
  const had = r.tiles.get(t);
  if (had !== undefined) return had;
  const long = longOf(t);
  const at = placeOf(r, long);
  const { buffer } = r.k.memory;
  const { under, over } = t;
  const all = under.length;
  const [dots, hows] = [new Int32Array(buffer, at, all), new Uint8Array(buffer, at + all * 4, all)];
  for (let o = 0; o < all; o += 1) {
    dots[o] = under[o] | (over[o] & 0xff000000);
    hows[o] = over[o];
  }
  new Float32Array(buffer, at + ((all * 5 + 15) & ~15), t.near.length).set(t.near);
  const some = at + long - blocksOf(t.w, t.h);
  r.k.blocks(at, t.w, t.h, some);
  const mine = { at, dots, hows, some, turned: false };
  r.tiles.set(t, mine);
  return mine;
}
/** (`kept.ts` `turnInto`: this dot of a tile is another now.) */
export function turning(t: Tile): Held | undefined {
  const mine = room?.tiles.get(t);
  if (mine !== undefined) mine.turned = true;
  return mine;
}

const KEY = 17;
const asked = new Float64Array(KEY);
function netOf(r: Room, t: Tile, c: From, d: Deep, full: boolean): Net {
  asked.set([c.x, c.y, c.z, c.fx, c.fy, c.fz, c.rx, c.ry, c.rz, c.ux, c.uy, c.uz, c.focal, d.x, d.y, d.z, full ? 1 : 0]);
  for (const net of r.nets) if (net.tile === t && net.key.every((v, n) => v === asked[n])) return net;
  const net = r.nets[(r.next = (r.next + 1) % NETS)];
  net.tile = t;
  net.key.set(asked);
  net.have.fill(0);
  return net;
}

/** What `kept.ts` has worked out before: which part of the screen, and (in runs across, in rows down) the circle of the cloud; `much` 256ths of the second; and how much of what is behind it dust hides. */
export type Asked = { readonly box: Box; readonly circle: readonly [number, number, number, number] | null; readonly much: number; readonly dust: number; readonly least: number; readonly most: number; readonly first: number; readonly every: number };
/** `layBetween`, by the kernel; null: not by it, and nothing is touched. Says how many cells it looked up. */
export function laidByKernel(sheet: Int32Array, w: number, h: number, c: From, one: Deep, two: Deep | null, how: Laid, q: Asked, scatter: Scatter): number | null {
  const both = two === null || q.much <= 0 ? [one] : [one, two];
  const r = both.some((d) => d.tiles.some((t) => longOf(t) > ROOM || t.plane === 0)) ? null : roomFor(w, h, scatter);
  LAYS.last = r === null ? 'cells' : 'kernel';
  if (r === null) return null;
  const { k, says } = r;
  const { first, every } = q;
  k.edges(how.edge ?? 1);
  const [i0, i1, j0, j1] = q.box;
  const full = how.full === true;
  // (Every row at once of two pictures, one giving way to the other, their dots so much wider than the cells: every other row is looked up, and the one under it lies between the two beside it. Not the same to the last cell: 2 to 4 in 100 are more than 4 of 255 other than they
  // were, against 10 to 20 from one such picture to the next; all of it is as bright.)
  // (And of one alone too where every second row is due, its dots twice as wide: as you roll.)
  // (While one gives way to the other with every row due you are on the move, and nobody follows a thread: so there however fine their dots are, and with their fine fire. Both with all of that in full was three to five times what any other picture costs, six in a row as one rolled out from the star: a stutter of a quarter of a second, 2026-12-25.)
  const gives = both.length > 1 && every === 1 && how.big === 0;
  // (Not where rows come in pairs already and the borders are frayed: four rows alike were a comb of upright teeth, 2026-12-26.)
  const between = LAYS.between && full && (gives || (every === 2 && how.edge !== 0 && both.every((d) => fireNow(d, how) === null && d.tiles.every((t) => t.wide * c.focal > WIDE * every * t.w))));
  const step = between ? every * 2 : every;
  let looked = 0;
  both.forEach((d, n) => {
    k.wipe(r.stacks[n], w, h, first, every);
    if (q.circle === null) return;
    const [n0, n1, top, foot] = q.circle;
    const fire = fireNow(d, how);
    d.tiles.forEach((t, depth) => {
      carried(r, t);
      // (The pool may have been emptied for either: the tile, its fire, and the tile once more if that is gone.)
      const lit = fire === null ? null : burning(r, fire, t);
      const held = carried(r, t);
      if (held.turned) {
        k.blocks(held.at, t.w, t.h, held.some);
        held.turned = false;
      }
      if (fire === null || lit === null) k.fires(0, 0, 0, 0, 0, 0);
      else k.fires(lit.at, lit.dots[depth], lit.dots[depth] + lit.many * 4, fire.k, fire.there, Math.ceil(fire.come));
      const net = netOf(r, t, c, d, full);
      // (In the order `laying.c` names them.)
      says.set([c.x, c.y, c.z, c.fx, c.fy, c.fz, c.rx, c.ry, c.rz, c.ux, c.uy, c.uz, c.focal, c.x - d.x, c.y - d.y, c.z - d.z, t.nx, t.ny, t.nz, t.rx, t.ry, t.rz, t.ux, t.uy, t.uz, t.plane, t.left, t.low, t.wide, t.high]);
      looked += k.depth(w, h, first, step, how.big, full ? 1 : 0, n0, n1, top, foot, r.stacks[n], r.clears, held.at, held.at + t.w * t.h * 4, held.at + ((t.w * t.h * 5 + 15) & ~15), t.w, t.h, t.kw, t.kh, net.have.byteOffset, net.on, net.x, net.y, held.some, lit === null ? 0 : lit.some);
    });
    if (between) k.between(r.stacks[n], r.clears, w, h, first, every);
  });
  const from = first + Math.max(0, Math.ceil((j0 - first) / every)) * every;
  if (from >= j1 || i1 <= i0) return looked;
  if (both.length > 1) k.mix(r.stacks[0], r.stacks[1], w, i0, i1, from, j1, every, q.much);
  carry(r.sheet, sheet, w, from, j1, every);
  k.tones(r.sheet.byteOffset, r.stacks[0], r.clears, w, i0, i1, from, j1, every, how.big, how.scattered === true ? 1 : 0, q.least, q.most, how.ground & 0xffffff, how.light, q.dust);
  carry(sheet, r.sheet, w, from, j1, every);
  return looked;
}

/* ---- soft gas looked through (`air.ts`) ---- */

/** An air carried in, or two of them as one, mixed right here (`its`: whose place it is, `Air.mixed`'s own `place` or the air itself). */
type Carried = { its: object; air: Air; readonly at: number; readonly long: number; used: number };
type AirRoom = { readonly k: Kernel; readonly cells: number; readonly sheet: number; readonly stack: number; readonly lines: number; readonly long: number; readonly to: number; readonly from: number; tones: AirLaid['tones'] | null; readonly airs: Carried[]; now: number };
let airy: AirRoom | null = null;
/** Two airs of one size at the most: the one there is and the next age's; and of those that are mixed twice two and what each comes to, where so many were asked for within the last `LATELY` walks. */
const AIRS = 2;
const MIXES = 6;
const LATELY = 8;
const LAMPS = 16;
/** What a knot of an air has. */
const HAS = 5;
/** (Room for a screen this large from the first, or the tiny one it warms up on would be all there is.) */
const SCREEN = 1 << 18;

function airRoom(cells: number, long: number): AirRoom | null {
  if (!LAYS.kernel || made === null) return null;
  if (airy !== null && airy.cells >= cells && airy.long >= long) return airy;
  airy = null;
  try {
    const k = kernelNow();
    const all = Math.max(SCREEN, cells);
    const most = Math.max(SCREEN >> 3, long);
    airy = { k, cells: all, sheet: take(k, all * 4), stack: take(k, all * 4), lines: take(k, most * 4), long: most, to: take(k, 4097 * 4), from: take(k, 256 * 4), tones: null, airs: [], now: 0 };
  } catch {
    made = null;
  }
  return airy;
}
/** A place for an air of so many bytes: its own, or one nobody asked for lately, or a new one. */
function placeFor(r: AirRoom, its: object, long: number, most: number): Carried {
  let mine = r.airs.find((q) => q.its === its && q.long === long);
  if (mine === undefined) {
    const like = r.airs.filter((q) => q.long === long);
    const oldest = like.reduce<Carried | null>((a, b) => (a !== null && a.used <= b.used ? a : b), null);
    if (oldest === null || (like.length < most && (most === AIRS || oldest.used > r.now - LATELY))) r.airs.push((mine = { its, air: NONE, at: take(r.k, long), long, used: 0 }));
    else mine = oldest;
    mine.its = its;
    mine.air = NONE;
  }
  mine.used = r.now;
  return mine;
}
const NONE: Air = { n: 0, cells: new Uint16Array(0), by: new Float32Array(0), lamps: [] };
function airIn(r: AirRoom, air: Air, most = AIRS): number {
  const { mixed } = air;
  // (Its two first: neither can have the other's place, nor it one of theirs, for all three are of this very walk.)
  const from = mixed === undefined ? null : [airIn(r, mixed.a, MIXES), airIn(r, mixed.b, MIXES)];
  const mine = placeFor(r, mixed?.place ?? air, air.n ** 3 * HAS * 2, from === null ? most : MIXES);
  if (mine.air !== air) {
    if (mixed === undefined || from === null) new Uint16Array(r.k.memory.buffer, mine.at, air.cells.length).set(air.cells);
    else blended(r.k, mixed, from, mine.at, air.n ** 3);
    mine.air = air;
  }
  return mine.at;
}
function blended(k: Kernel, { p, q }: Mixed, from: readonly number[], to: number, knots: number): void {
  new Float64Array(k.memory.buffer, k.says(), 2 * HAS).set([...p, ...q]);
  k.blend(from[0], from[1], to, knots);
}
/** `air.ts` `walk` by the kernel: the lines, in its memory; null: not by it. `says`: the eye and the ball, in the order `laying.c` names them. */
/** As many lines as `laying.c` can be told one by one whether they are wanted. */
const ONLY = 32768;
export function walkedByKernel(ball: Ball, w: number, h: number, gap: number, across: number, down: number, steps: number, says: readonly number[]): Float32Array | null {
  const { air, other, part } = ball;
  const long = (across * (down + 1) + 2) * 4;
  const both = other === null ? [air] : [air, other];
  const r = both.some((q) => q.lamps.length > LAMPS || q.n !== air.n) ? null : airRoom(w * h, long);
  LAYS.air = r === null ? 'cells' : 'kernel';
  if (r === null) return null;
  const { k } = r;
  let at: number[];
  r.now += 1;
  try {
    at = both.map((q) => airIn(r, q));
  } catch {
    // (No more memory to be had.)
    made = airy = null;
    return null;
  }
  const { buffer } = k.memory;
  both.forEach((q, n) => new Float64Array(buffer, k.airs(n), 5 + LAMPS * 4).set([...q.by.subarray(0, 5), ...q.lamps.flatMap((l) => [l.x, l.y, l.z, l.power])]));
  new Float64Array(buffer, k.says(), 40).set(says);
  // (The lines nobody looks at are left out.)
  const some = ball.only !== undefined && across * down <= ONLY && ball.only.length === across * down ? ball.only : null;
  const only = k.only(some === null ? 0 : 1);
  if (some !== null) new Uint8Array(buffer, only, some.length).set(some);
  k.walk(w, h, gap, across, down, steps, air.n, air.dark === true ? 1 : 0, other === null ? 0 : 1, part, at[0], air.lamps.length, at[1] ?? 0, other?.lamps.length ?? 0, r.lines);
  return new Float32Array(buffer, r.lines, long);
}
/** `layAir` by the kernel, of lines it walked itself (null: no ball), over what is on the stack (null: nothing); false: not by it, and nothing is touched. */
export function airByKernel(sheet: Int32Array, stack: Int32Array | null, w: number, h: number, lines: Float32Array | null, across: number, gap: number, first: number, every: number, how: AirLaid, unit: number): boolean {
  if (first >= h) return true;
  const r = airRoom(w * h, 0);
  if (r === null || (lines !== null && lines.buffer !== r.k.memory.buffer) || how.tones.to.length !== 4097) return false;
  const { k } = r;
  const { buffer } = k.memory;
  if (r.tones === null) new Uint8Array(buffer, k.which(), 4096).set(how.scatter);
  if (r.tones !== how.tones) {
    r.tones = how.tones;
    new Float32Array(buffer, r.to, 4097).set(how.tones.to);
    new Float32Array(buffer, r.from, 256).set(how.tones.from);
  }
  const mine = new Int32Array(buffer, r.sheet, w * h);
  carry(mine, sheet, w, first, h, every);
  if (stack !== null) carry(new Int32Array(buffer, r.stack, w * h), stack, w, first, h, every);
  k.air(r.sheet, stack === null ? 0 : r.stack, lines === null ? 0 : r.lines, across, gap, w, h, first, every, how.big, how.least, how.most, how.ground, how.levels, how.light, how.hides, r.to, r.from, 4096, unit);
  carry(sheet, mine, w, first, h, every);
  return true;
}
