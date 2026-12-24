import { DISC } from './disc-kernel';

/**
 * THE KERNEL OF A GREAT HOLE'S DISC (`drawGrand`, `grand.ts`): where the disc fills the screen its blocks of cells are the dearest thing drawn. `grand.ts` lays the lines of sight at their corners; what lies
 * between is worked out here, in the same doubles and the same order, so to the same cells (`disc-kernel.ts`; none to be had: `grand.ts` does all of it, as before).
 */

/** The switch: false leaves all of it to `grand.ts`; and which way the last disc was drawn (the checks). */
export const DISCS = { kernel: true, last: '' };

/** What stays as it is from picture to picture; the matter and the lanes are handed over again when they are others. */
export type DiscTables = { readonly noise: Float32Array; readonly grainRoof: Float32Array; readonly wave: Float32Array; readonly laneRoof: Float32Array; readonly fallen: Float32Array; readonly veiledAt: Float32Array; readonly veiledBy: Float32Array; readonly bandOfU: Uint8Array; readonly levels: readonly number[]; readonly asks: number };
/** What is another in each picture. */
export type DiscNow = { readonly turned: Float32Array; readonly shades: Uint32Array; readonly lights: Uint32Array; readonly veils: Uint32Array };
export type DiscWhere = { readonly w: number; readonly x0: number; readonly y0: number; readonly x1: number; readonly y1: number; readonly cols: number; readonly rows: number; readonly coarse: boolean; readonly wide: boolean; readonly veiled: boolean; readonly black: number };

type Kernel = { readonly memory: WebAssembly.Memory; table(n: number): number; make(cells: number, numbers: number, blocks: number): number; lay(...all: number[]): number };
/** The order `disc.c` names its tables in. */
const [NOISE, GRAIN_ROOF, WAVE, LANE_ROOF, FALLEN, TURNED, VEILED_AT, VEILED_BY, LEVELS, ASKS, BAND_OF_U, SHADES, LIGHTS, VEILS] = Array.from({ length: 14 }, (_, n) => n);

let kernel: Kernel | null | undefined;
const room = { cells: 0, numbers: 0, blocks: 0, px: new Uint32Array(0), nodes: new Float32Array(0), left: new Int32Array(0) };
let given: { noise: Float32Array | null; wave: Float32Array | null } = { noise: null, wave: null };

function kernelNow(): Kernel | null {
  if (kernel !== undefined) return kernel;
  try {
    kernel = new WebAssembly.Instance(new WebAssembly.Module(Uint8Array.from(atob(DISC), (c) => c.charCodeAt(0)))).exports as unknown as Kernel;
  } catch {
    kernel = null;
  }
  return kernel;
}

/** Where the lines of sight are to be laid for the kernel to find them: `numbers` of them, on a picture of so many cells and blocks; null: there is none. */
export function discNodes(cells: number, numbers: number, blocks: number): Float32Array | null {
  const k = DISCS.kernel ? kernelNow() : null;
  if (k === null) return null;
  if (cells !== room.cells || numbers > room.numbers || blocks > room.blocks) {
    // (Some to spare where there must be more: a hole come nearer to has more of them each picture. Another window alone takes no more: skies of two sizes by turns would eat up all there is.)
    const more = (wanted: number, has: number): number => (wanted > has ? Math.ceil(wanted * 1.25) : has);
    const [many, most] = [more(numbers, room.numbers), more(blocks, room.blocks)];
    const at = k.make(cells, many, most);
    room.cells = 0;
    if (at === 0) return null;
    const { buffer } = k.memory;
    Object.assign(room, { cells, numbers: many, blocks: most, px: new Uint32Array(buffer, at, cells), nodes: new Float32Array(buffer, at + cells * 4, many), left: new Int32Array(buffer, at + (cells + many) * 4, most) });
  }
  return room.nodes;
}

/** The blocks between them, over `pixels`; and the numbers of those left to `grand.ts`. */
export function discBlocks(pixels: Uint32Array, tables: DiscTables, now: DiscNow, at: DiscWhere): Int32Array {
  const k = kernelNow() as Kernel;
  const { buffer } = k.memory;
  const lay = (n: number, list: Float32Array | Uint32Array): void => (list instanceof Float32Array ? new Float32Array(buffer, k.table(n), list.length).set(list) : new Uint32Array(buffer, k.table(n), list.length).set(list));
  if (given.noise !== tables.noise) {
    lay(NOISE, tables.noise);
    lay(GRAIN_ROOF, tables.grainRoof);
    lay(FALLEN, tables.fallen);
    lay(VEILED_AT, tables.veiledAt);
    lay(VEILED_BY, tables.veiledBy);
    new Uint8Array(buffer, k.table(BAND_OF_U), tables.bandOfU.length).set(tables.bandOfU);
    new Float64Array(buffer, k.table(LEVELS), 16).set(tables.levels);
    new Float64Array(buffer, k.table(ASKS), 1)[0] = tables.asks;
  }
  if (given.wave !== tables.wave) {
    lay(WAVE, tables.wave);
    lay(LANE_ROOF, tables.laneRoof);
  }
  given = tables;
  lay(TURNED, now.turned);
  lay(SHADES, now.shades);
  lay(LIGHTS, now.lights);
  lay(VEILS, now.veils);
  const { w, x0, y0, x1, y1, cols, rows } = at;
  const [from, to] = [y0 * w, (y1 + 1) * w];
  room.px.set(pixels.subarray(from, to), from);
  const many = k.lay(w, x0, y0, x1, y1, cols, rows, at.coarse ? 1 : 0, at.wide ? 1 : 0, at.veiled ? 1 : 0, at.black);
  pixels.set(room.px.subarray(from, to), from);
  return room.left.subarray(0, many);
}
