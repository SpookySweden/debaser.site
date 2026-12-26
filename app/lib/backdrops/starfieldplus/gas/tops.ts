/**
 * THE FAR TOPS' KERNEL: most of a picture from the whole ball to the streets, and between the clouds, is blocks of nothing but the tops far off.
 * `draw.ts` lists them and works out the net as ever; here they are painted four cells at a time in a small kernel (`tops-kernel.ts`), a fifth of the time. It keeps its own copy of the levels,
 * a word a square, brought up to date by the rows that were made or lit anew (`Level.fresh`). No WebAssembly to be had: `draw.ts` paints them block by block.
 */
import { LEVELS, WINDOW, type Skin } from './skin';
import { TOPS } from './tops-kernel';

/** The switch (the checks: off, all is painted block by block). */
export const KERNEL = { on: true };
type Kernel = { readonly memory: WebAssembly.Memory; heap(): number; asks(): number; rungs(): number; grow(end: number): number; lies(px: number, nets: number, each: number, blocks: number, inks: number, ringlets: number, sums: number): void; tops(many: number): void; skylies(blocks: number, root: number, tone: number, bayer: number, airy: number): void; skies(many: number, black: number, ground: number): void };
export type Room = {
  readonly k: Kernel; readonly cells: number; readonly nodes: number; /** How large a map it has room for. */ readonly map: number;
  /** The picture; the net's twelve lists one behind the other, `nodes` each; the blocks (`sky`: those of nothing but the sky); the inks, four numbers each; the ringlets and their sums; what is asked; the levels' own table. */
  readonly px: Uint32Array; readonly nets: Float32Array; readonly list: Int32Array; readonly sky: Int32Array; readonly inks: Float32Array; readonly ringlets: Float32Array; readonly sums: Float32Array; readonly asks: Float64Array; readonly rungs: Int32Array;
  /** Each level's squares, a word each, and what stands where. */
  readonly all: Uint32Array[]; readonly stands: Uint8Array[]; readonly at: readonly number[];
  /** Whose inks and whose ringlets are laid. */
  ink: Float32Array | null; ring: number;
};
/** The drawer's own tables, for the sky's blocks (`draw.ts`): the kernel does the very same sums. */
export type SkyTables = { readonly root: Float32Array; readonly tone: Float64Array; readonly bayer: Float32Array; readonly airy: Float32Array };
const rooms = new WeakMap<Skin, Room>();
let made: WebAssembly.Module | null | undefined;
const SQUARES = WINDOW * WINDOW, TILES = (WINDOW >> 2) ** 2;

/**
 * The room that was practised in (`ahead.ts`), left for the next world: asked for anew as a world's air came, its fifteen megabytes, and the clearing up they set off, were the dearest thing in that picture;
 * and it has been written to and its code is quick.
 */
export const SPARE = { room: null as Room | null };
/** What was done of it in all, for the checks: rooms made, and maps laid (in parts of one). */
export const LAID = { made: 0, maps: 0 };
/** This world is done with: its room goes to the next (`keep`), or with it. */
export function leaveRoom(skin: Skin, keep: boolean): void { if (keep) SPARE.room = rooms.get(skin) ?? SPARE.room; rooms.delete(skin); }
/** The room a world is getting, and how much of its map is laid. */
let laying: { readonly skin: Skin; readonly room: Room; at: number } | null = null;
const fits = (room: Room | null, map: number, cells: number, nodes: number): room is Room => room !== null && room.map >= map && room.cells >= cells && room.nodes >= nodes;
/** One piece of laying out a world's room: found or made, then a third of its map at a time. True: it is laid (or there will be none). `most`: room for a map so large, for the world after it. */
export function roomPiece(skin: Skin, cells: number, nodes: number, tables: SkyTables, most = 0): boolean {
  if (!KERNEL.on || made === null || (rooms.get(skin)?.cells ?? 0) >= cells) return true;
  const map = skin.air.w * skin.air.h;
  if (laying === null || laying.skin !== skin) {
    const room = fits(SPARE.room, map, cells, nodes) ? SPARE.room : roomOf(Math.max(map, most), cells, nodes, tables);
    SPARE.room = null;
    if (room === null) return true;
    laying = { skin, room, at: 0 };
    return false;
  }
  const to = Math.min(map, laying.at + Math.ceil(map / 3));
  fillRoom(laying.room, skin, laying.at, to);
  laying.at = to;
  if (to < map) return false;
  own(laying.room, skin); laying = null;
  return true;
}
/** The room of a world's kernel for a picture of so many cells and a net of so many points; null: none to be had. */
export function roomFor(skin: Skin, cells: number, nodes: number, tables: SkyTables): Room | null {
  if (!KERNEL.on || made === null) return null;
  const has = rooms.get(skin);
  if (has !== undefined && has.cells >= cells && has.nodes >= nodes) return has;
  const map = skin.air.w * skin.air.h, room = roomOf(map, cells, nodes, tables);
  if (room !== null) { fillRoom(room, skin, 0, map); own(room, skin); }
  return room;
}
/** The whole ball's squares `from` to `to`: its tone and dust as they are read from afar, lit evenly, with nothing standing on it. */
function fillRoom(room: Room, skin: Skin, from: number, to: number): void {
  const { cells: whole } = skin.levels[0], all = room.all[0];
  LAID.maps += (to - from) / (skin.air.w * skin.air.h);
  for (let q = from, o = from * 4; q < to; q += 1, o += 4) { const ice = whole[o] + whole[o + 3] * 0.35; all[q] = ((whole[o + 1] >> 4) << 6) | (ice > 255 ? 63 : ice >> 2) | (128 << 10); }
}
/** The room is this world's: nothing in it is taken for laid but its map. */
function own(room: Room, skin: Skin): void {
  room.rungs.set([room.at[0], 0, 0, 0, 0, 1]);
  room.ink = null; room.ring = -1;
  for (const level of skin.levels) level?.fresh.fill(1);
  rooms.set(skin, room);
}
function roomOf(map: number, cells: number, nodes: number, tables: SkyTables): Room | null {
  try {
    made ??= new WebAssembly.Module(Uint8Array.from(atob(TOPS), (c) => c.charCodeAt(0)));
    const k = new WebAssembly.Instance(made).exports as unknown as Kernel;
    // (All its places at once: memory not written to yet costs nothing.)
    LAID.made += 1;
    let end = k.heap();
    const place = (bytes: number): number => { const at = end; end = (end + bytes + 31) & ~15; return at; };
    const px = place(cells * 4 + 16), nets = place(nodes * 48), list = place(nodes * 4), sky = place(nodes * 4), root = place(1026 * 4), tone = place(64 * 8), bayer = place(64), airy = place(256), inks = place(1024 * 16), ringlets = place(341 * 4), sums = place(341 * 4), at = Array.from({ length: LEVELS + 1 }, (_, l) => place((l === 0 ? map : SQUARES) * 4)), stands = at.map(() => place(TILES));
    if (k.grow(end) === 0) return null;
    k.lies(px, nets, nodes * 4, list, inks, ringlets, sums);
    k.skylies(sky, root, tone, bayer, airy);
    const { buffer } = k.memory;
    for (const [at, table] of [[root, tables.root], [bayer, tables.bayer], [airy, tables.airy]] as const) new Float32Array(buffer, at, table.length).set(table);
    new Float64Array(buffer, tone, tables.tone.length).set(tables.tone);
    return {
      k, cells, nodes, map, px: new Uint32Array(buffer, px, cells), nets: new Float32Array(buffer, nets, nodes * 12), list: new Int32Array(buffer, list, nodes), sky: new Int32Array(buffer, sky, nodes), inks: new Float32Array(buffer, inks, 4096), ringlets: new Float32Array(buffer, ringlets, 341), sums: new Float32Array(buffer, sums, 341),
      asks: new Float64Array(buffer, k.asks(), 48), rungs: new Int32Array(buffer, k.rungs(), (LEVELS + 1) * 6), all: at.map((a, l) => new Uint32Array(buffer, a, l === 0 ? map : SQUARES)), stands: stands.map((a) => new Uint8Array(buffer, a, TILES)), at: [...at, ...stands], ink: null, ring: -1,
    };
  } catch {
    // (No WebAssembly, or none that takes four at a time.)
    made = null;
    return null;
  }
}
/** The levels up to `most` as they are now: only the rows that changed are laid anew. */
export function levelsTo(room: Room, skin: Skin, most: number): void {
  for (let l = 1; l <= LEVELS; l += 1) {
    const level = skin.levels[l], o = l * 6;
    if (level === undefined || l > most) { room.rungs[o + 5] = 0; continue; }
    const { fresh, cells, tops, high, lit } = level, all = room.all[l];
    let any = false;
    for (let r = 0; r < WINDOW; r += 1) {
      if (fresh[r] === 0) continue;
      fresh[r] = 0; any = true;
      for (let q = r * WINDOW, end = q + WINDOW; q < end; q += 1) { const z = high[q]; all[q] = (((cells[(q << 2) + 1] >> 4) >> (z >= 100 ? 1 : 0)) << 6) | (tops[q] >> 2) | (lit[q] << 10) | (z << 18); }
    }
    if (any) room.stands[l].set(level.stands);
    const { rungs } = room;
    rungs[o] = room.at[l]; rungs[o + 1] = room.at[LEVELS + 1 + l]; rungs[o + 2] = level.x; rungs[o + 3] = level.y; rungs[o + 4] = level.tile; rungs[o + 5] = 1;
  }
}
