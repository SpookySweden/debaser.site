import { TWIN } from './twins-kernel';

/**
 * THE TWINS of the web's specks by a small kernel (`twins-kernel.ts`): which speck of the older set each of the newer is, eight looked at at a time. `threads-hand.ts` has the same sums one by one, for where there is none and for two sets on
 * different grids. The same twins, and the same count of what was looked at, by which the work is cut into pictures.
 */

/** A set as `threads-hand.ts` has it: its cells and inks. */
type Set = { readonly n: number; readonly wide: number; readonly tall: number; readonly x: Int16Array; readonly y: Int16Array; readonly ink: Uint8Array };
/** The switch: false finds them one by one; and which way the last were found (the checks). */
export const TWINNING = { kernel: true, last: '' };
/** Two sets in the kernel: `squares`: the older still free, by squares so wide; `find`: twins from speck `i` on till `bite` is gone, the one it got to (`bitten`: how much is gone; `left`: how many have none yet); `done`: the lists, and the kernel is free again. */
export type Finder = { squares(G: number): void; find(i: number, bite: number, spent: number): number; bitten(): number; left(): number; done(): { pair: Int32Array; taken: Uint8Array } };
type Kernel = { readonly memory: WebAssembly.Memory; make(n: number, m: number, wide: number, tall: number, least: number): number; squares(G: number): void; find(i: number, bite: number, spent: number): number; bitten(): number; left(): number };
/** The kernel's sums (null: none here), and those of it that nobody uses now: one pair of sets to each, for two skies may be at it by turns. (One given up half way goes with who gave it up.) */
let sums: WebAssembly.Module | null | undefined;
const free: Kernel[] = [];
function kernelNow(): Kernel | null {
  if (sums === null) return null;
  try {
    sums ??= new WebAssembly.Module(Uint8Array.from(atob(TWIN), (c) => c.charCodeAt(0)));
    return free.pop() ?? (new WebAssembly.Instance(sums).exports as unknown as Kernel);
  } catch {
    // (No WebAssembly, or none that takes eight at a time: one by one.)
    sums = null;
    return null;
  }
}
/** The finder of `now`'s twins in `was`, no square under `least` wide; null: not here, or not these two. */
export function twinsByKernel(now: Set, was: Set, least: number): Finder | null {
  TWINNING.last = 'plain';
  const { wide, tall } = now;
  // (On one grid every place is a whole number; and a distance across it must fit the kernel's small ones.)
  if (!TWINNING.kernel || was.wide !== wide || was.tall !== tall || wide > 12_000 || tall > 12_000) return null;
  const k = kernelNow();
  if (k === null) return null;
  const from = k.make(now.n, was.n, wide, tall, least);
  if (from === 0) return null;
  // (As `twins.c` has them.)
  const [a, b] = [(now.n + 31) & ~15, (was.n + 31) & ~15];
  const old = from + a * 5;
  const { buffer } = k.memory;
  new Int16Array(buffer, from, now.n).set(now.x.subarray(0, now.n));
  new Int16Array(buffer, from + a * 2, now.n).set(now.y.subarray(0, now.n));
  new Uint8Array(buffer, from + a * 4, now.n).set(now.ink.subarray(0, now.n));
  new Int16Array(buffer, old, was.n).set(was.x.subarray(0, was.n));
  new Int16Array(buffer, old + b * 2, was.n).set(was.y.subarray(0, was.n));
  new Uint8Array(buffer, old + b * 4, was.n).set(was.ink.subarray(0, was.n));
  TWINNING.last = 'kernel';
  return {
    squares: k.squares,
    find: k.find,
    bitten: k.bitten,
    left: k.left,
    done() {
      const made = { pair: new Int32Array(buffer, old + b * 6, now.n).slice(), taken: new Uint8Array(buffer, old + b * 5, was.n).slice() };
      free.push(k);
      return made;
    },
  };
}
