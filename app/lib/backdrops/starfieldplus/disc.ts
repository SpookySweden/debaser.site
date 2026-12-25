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
/** The kernel's tables, in the order `disc.c` names them; looked at anew only when its memory has grown (nothing is made in a picture). */
function viewsOf(k: Kernel) {
  const { buffer } = k.memory;
  const f = (n: number, long: number): Float32Array => new Float32Array(buffer, k.table(n), long);
  const u = (n: number): Uint32Array => new Uint32Array(buffer, k.table(n), 49);
  return { buffer, noise: f(0, 128 * 1024), grainRoof: f(1, 128 * 1024), wave: f(2, 128 * 256), laneRoof: f(3, 128 * 256), fallen: f(4, 128), turned: f(5, 128), veiledAt: f(6, 64 * 64), veiledBy: f(7, 64 * 64), levels: new Float64Array(buffer, k.table(8), 16), asks: new Float64Array(buffer, k.table(9), 1), bandOfU: new Uint8Array(buffer, k.table(10), 1025), shades: u(11), lights: u(12), veils: u(13) };
}
let views: ReturnType<typeof viewsOf> | null = null;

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
  if (views === null || views.buffer !== k.memory.buffer) views = viewsOf(k);
  const to = views;
  if (given.noise !== tables.noise) {
    to.noise.set(tables.noise);
    to.grainRoof.set(tables.grainRoof);
    to.fallen.set(tables.fallen);
    to.veiledAt.set(tables.veiledAt);
    to.veiledBy.set(tables.veiledBy);
    to.bandOfU.set(tables.bandOfU);
    to.levels.set(tables.levels);
    to.asks[0] = tables.asks;
  }
  if (given.wave !== tables.wave) {
    to.wave.set(tables.wave);
    to.laneRoof.set(tables.laneRoof);
  }
  given = tables;
  to.turned.set(now.turned);
  to.shades.set(now.shades);
  to.lights.set(now.lights);
  to.veils.set(now.veils);
  const { w, x0, y0, x1, y1, cols, rows } = at;
  const [from, end] = [y0 * w, (y1 + 1) * w];
  room.px.set(pixels.subarray(from, end), from);
  const many = k.lay(w, x0, y0, x1, y1, cols, rows, at.coarse ? 1 : 0, at.wide ? 1 : 0, at.veiled ? 1 : 0, at.black);
  pixels.set(room.px.subarray(from, end), from);
  return room.left.subarray(0, many);
}
