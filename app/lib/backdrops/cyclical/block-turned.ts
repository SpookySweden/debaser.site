import { BLOCK_KERNEL } from './block-kernel';

/**
 * CYCLICAL OMEGA's block (`block-room.ts`) WHILE IT TURNS, in the kernel (`block-kernel.ts`): the block's galaxies and the grains of its threads, some three hundred thousand looked at and a hundred thousand painted
 * in every picture. The plain way is `showMany` and `paintFound`; this is the same sums, in singles and four at a time (a dot at the very edge of its cell may come to
 * the next one, one in some thousands). Here is only its memory: the tables, the two last answers of the helper (one in use, one that waits for its
 * moment and is brought in a part a picture), what was found, and the room itself.
 */
/** The switch: false takes the plain way; and which way the last was painted (the checks). */
export const TURNING = { kernel: true, last: '' };
export const FALLS = 1024;
const PACK = 9;
/** A kind of thing in an answer: how many, everything of each side by side (`block-bins.ts`), each one's ink, and of grains their tint. */
export type Kind = { readonly count: number; readonly pack: Float32Array; readonly inks: Uint32Array; readonly tint: Uint8Array | null };
export type Tables = { readonly behind: Float32Array; readonly before: Float32Array; readonly lets: Float32Array; readonly back: Float32Array; readonly fore: Float32Array };
/** What a picture is looked at through, in the order the kernel has it (`block.c`, `Lens`). */
export type Through = readonly number[];
type Kernel = { memory: WebAssembly.Memory; room: (bytes: number) => number; find: (...of: number[]) => number; paint: (...of: number[]) => void };
type Held = { of: object; at: number; pack: number; inks: number; tint: number; inksOf: Uint32Array | null; part: number };
type Memory = { cells: number; each: number; lens: Float64Array; runs: Float64Array; runEnds: Int32Array; at: Record<'lens' | 'tables' | 'strong' | 'runs' | 'who' | 'cell' | 'force' | 'best' | 'ink', number>; tables: Float32Array; best: Float32Array; ink: Uint32Array; slots: number; held: (Held | null)[]; most: number };

let kernel: Kernel | null | undefined;
let memory: Memory | null = null;
function kernelNow(): Kernel | null {
  if (kernel !== undefined) return kernel;
  try {
    const bytes = Uint8Array.from(atob(BLOCK_KERNEL), (c) => c.charCodeAt(0));
    kernel = new WebAssembly.Instance(new WebAssembly.Module(bytes)).exports as unknown as Kernel;
  } catch {
    kernel = null;
  }
  return kernel;
}

/** At most so many boxes are looked into in a picture, and so many of a kind are found: beyond it the plain way is taken. */
const RUNS = 65_536;
/** What a box is told by: seven numbers, and in the room of an eighth its first and its last. */
const RUN = 8;
const MOST = 700_000;
const SLOTS = 4;
/** The kernel's memory, for pictures of so many cells and kinds of so many things. */
function memoryFor(cells: number, each: number, strong: Float64Array): Memory | null {
  if (memory !== null && memory.cells >= cells && memory.each >= each) return memory;
  const k = kernelNow();
  if (k === null) return null;
  const room = Math.ceil((each * 1.15) / 16) * 16;
  const spots = Math.ceil(Math.max(cells, memory?.cells ?? 0) / 16) * 16;
  const sizes = { lens: 256, tables: (3 * (FALLS + 1) + 512) * 4, strong: 2048, runs: RUNS * RUN * 8, who: MOST * 4, cell: MOST * 4, force: MOST * 4, best: spots * 4, ink: spots * 4 };
  const at = {} as Memory['at'];
  let end = 0;
  for (const [name, bytes] of Object.entries(sizes)) {
    at[name as keyof typeof sizes] = end;
    end += (bytes + 15) & ~15;
  }
  const slots = end;
  end += SLOTS * room * (PACK * 4 + 4 + 1);
  const from = k.room(end + 64);
  if (from === 0) return (memory = null);
  // (Doubles stand on eights.)
  const base = (from + 15) & ~15;
  for (const name of Object.keys(sizes) as (keyof typeof sizes)[]) at[name] += base;
  const { buffer } = k.memory;
  new Float64Array(buffer, at.strong, 256).set(strong);
  memory = {
    cells: spots, each: room, at, lens: new Float64Array(buffer, at.lens, 24), runs: new Float64Array(buffer, at.runs, RUNS * RUN), runEnds: new Int32Array(buffer, at.runs, RUNS * RUN * 2), tables: new Float32Array(buffer, at.tables, 3 * (FALLS + 1) + 512),
    best: new Float32Array(buffer, at.best, spots), ink: new Uint32Array(buffer, at.ink, spots), slots: slots + base, held: Array.from({ length: SLOTS }, () => null), most: MOST,
  };
  return memory;
}
/** Where a kind of an answer stands in the kernel's memory; `part` of `parts` more of it brought there (all of it: 1 of 1). */
function bring(m: Memory, of: object, { count, pack, inks, tint }: Kind, parts: number): Held | null {
  const { buffer } = (kernelNow() as Kernel).memory;
  let held = m.held.find((one) => one !== null && one.of === of) ?? null;
  if (held === null) {
    // (In the place of the one that was used longest ago.)
    const slot = m.held.findIndex((one) => one === null);
    const at = slot >= 0 ? slot : m.held.reduce((old, one, k) => ((one as Held).at < (m.held[old] as Held).at ? k : old), 0);
    const from = m.slots + at * m.each * (PACK * 4 + 4 + 1);
    held = { of, at: 0, pack: from, inks: from + m.each * PACK * 4, tint: from + m.each * (PACK + 1) * 4, inksOf: null, part: 0 };
    m.held[at] = held;
  }
  held.at = uses += 1;
  if (held.part < 1) {
    const [a, b] = [Math.floor(count * held.part), Math.floor(count * Math.min(1, held.part + 1 / parts))];
    new Float32Array(buffer, held.pack + a * PACK * 4, (b - a) * PACK).set(pack.subarray(a * PACK, b * PACK));
    new Uint32Array(buffer, held.inks + a * 4, b - a).set(inks.subarray(a, b));
    if (tint !== null) new Uint8Array(buffer, held.tint + a, b - a).set(tint.subarray(a, b));
    held.part = parts === 1 || b >= count ? 1 : held.part + 1 / parts;
    held.inksOf = inks;
  }
  if (held.inksOf !== inks && held.part === 1) {
    new Uint32Array(buffer, held.inks, count).set(inks.subarray(0, count));
    held.inksOf = inks;
  }
  return held;
}
let uses = 0;

/** The next answer brought in, one part of so many; its inks must be mixed as far. */
export function bringPart(of: object, kind: Kind, parts: number): void {
  if (TURNING.kernel && memory !== null && kind.count <= memory.each) bring(memory, of, kind, parts);
}

/** The room for a picture of so many cells, wiped: its own best and ink are the kernel's; null where there is none. */
export function roomTurned(cells: number, each: number, strong: Float64Array, { behind, before, lets, back, fore }: Tables): { best: Float32Array; ink: Uint32Array } | null {
  const m = TURNING.kernel ? memoryFor(cells, each, strong) : null;
  TURNING.last = m === null ? 'plain' : 'kernel';
  if (m === null) return null;
  [behind, before, lets].forEach((table, k) => m.tables.set(table, k * (FALLS + 1)));
  m.tables.set(back, 3 * (FALLS + 1));
  m.tables.set(fore, 3 * (FALLS + 1) + 256);
  m.best.fill(0, 0, cells);
  m.ink.fill(0, 0, cells);
  return { best: m.best.subarray(0, cells), ink: m.ink.subarray(0, cells) };
}
/** The boxes to look into: for each, what is taken off a place and added to it, down, deep and across; the last luck that shows; the first and the last in it. */
let many = 0;
export const startRuns = (): void => void (many = 0);
export function addRun(oy: number, py: number, oz: number, pz: number, until: number, first: number, last: number, ox: number, px: number): void {
  const m = memory as Memory;
  if (many < RUNS) {
    const k = many * RUN;
    m.runs[k] = oy;
    m.runs[k + 1] = py;
    m.runs[k + 2] = oz;
    m.runs[k + 3] = pz;
    m.runs[k + 4] = until;
    m.runs[k + 5] = ox;
    m.runs[k + 6] = px;
    m.runEnds[k * 2 + 14] = first;
    m.runEnds[k * 2 + 15] = last;
  }
  many += 1;
}
/** Everything in those boxes found and painted; false: too much for its memory. */
export function turnRuns(of: object, kind: Kind, through: Through, by: number, floor: number): boolean {
  const [m, k] = [memory as Memory, kernelNow() as Kernel];
  if (many > RUNS || kind.count > m.each) return false;
  const held = bring(m, of, kind, 1) as Held;
  m.lens.set(through);
  const { at } = m;
  const n = k.find(at.lens, at.tables, at.runs, many, held.pack, at.who, at.cell, at.force, m.most);
  if (n < 0) return false;
  k.paint(n, at.who, at.cell, at.force, held.inks, kind.tint === null ? 0 : held.tint, at.strong, by, floor, at.best, at.ink);
  return true;
}
