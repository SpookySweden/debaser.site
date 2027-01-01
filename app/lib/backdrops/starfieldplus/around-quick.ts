import { ROUND } from './around-kernel';
import { BENT, type Grand, GRAND_PLANE } from './grand';
import type { Camera } from './universe';
import { allOf, type Steps } from '../shared/slices';

/**
 * WHAT IS ROUND A GREAT HOLE, by a kernel (`around.ts`: the streams, the crowd, the disc's streaks, the smeared sky), four grains at a time. In short numbers and with its own sines, so the same in every browser, and
 * within a hair of what `around.ts` draws: under four cells in a thousand are others, the light is the same (`Temp/check-omega-around.cjs` holds it to that). It gives back lists (which cell, which ink, behind or in front), which `around.ts` lays by its own rules.
 * Only for OMEGA (STARFIELDPLUS stays as it was to the last cell); where there is no kernel, or a list of it is full, `around.ts` does it all.
 */

/** The switch: false leaves it all to `around.ts`; and which way it was drawn last (the checks). */
export const ROUNDS = { kernel: true, last: '' };

type Grain = { readonly at: number; readonly aside: number; readonly over: number; readonly light: number; readonly long: number };
type Star = { readonly off: number; readonly at: number; readonly pace: number; readonly a: readonly number[]; readonly b: readonly number[]; readonly light: number; readonly warm: number };
type Streak = { readonly off: number; readonly at: number; readonly pace: number; readonly long: number; readonly over: number; readonly light: number; readonly warm: number };
type SkyStar = { readonly x: number; readonly y: number; readonly z: number; readonly light: number; readonly ink: number };
/** The lists `around.ts` deals once. */
export type Dealt = { readonly grain: readonly Grain[]; readonly star: readonly Star[]; readonly streak: readonly Streak[]; readonly sky: readonly SkyStar[]; readonly suns: number; readonly way: number };
/** One picture of it: how many of each, and what is asked before a thing is placed. */
export type Round = { readonly camera: Camera; readonly w: number; readonly h: number; readonly clock: number; readonly aside: number; readonly beside: boolean; readonly clear: number; readonly dark: number; readonly unseen: boolean; readonly smear: number; readonly ways: readonly Float64Array[]; readonly streams: readonly number[]; readonly most: number; readonly crowd: number; readonly streaks: number };
/** What came out: `at` the cell and `ink` (its table x 32 and its tone; `FRONT`: before the hole), `cells` of them; and `arcs` drawn-out stars, four numbers each: where, how far drawn out, ink. The inks' tables: hot, gold, pale, the three streams', the sky's. */
export type Laid = { cells: number; at: Int32Array; ink: Int32Array; arcs: number; arc: Float32Array };
export const FRONT = 1 << 30;

type Kernel = {
  readonly memory: WebAssembly.Memory; room(bytes: number): number; says(): number; table(n: number): number; out(n: number): void; outAts(): number; outInks(): number; begin(): void; count(): number; arcList(): number; arcCount(): number; arcBegin(): void;
  smear(list: number, long: number, many: number): void; stream(way: number, list: number, long: number, many: number, clock: number, table: number, most: number): void; crowd(list: number, long: number, many: number, clock: number): void; streaks(list: number, long: number, many: number, clock: number): void;
};
/** Room for so many cells a picture; the kernel itself has room for so many arcs. */
const CELLS = 400_000;
const ARCS = 4096;
type List = { readonly at: number; readonly long: number };
type Ready = { readonly k: Kernel; readonly says: Float32Array; readonly bent: readonly Float32Array[]; readonly sky: List; readonly grains: readonly List[]; readonly star: List; readonly streak: List; readonly ways: readonly { at: number; to: Float32Array; is: Float64Array | null }[]; readonly laid: Laid };
let ready: Ready | null | undefined;

/** Made once: all its room is taken at once: it never grows after, so what is looked at here stays. */
function* makeReady(dealt: Dealt): Steps<Ready | null> {
  try {
    const k = new WebAssembly.Instance(new WebAssembly.Module(Uint8Array.from(atob(ROUND), (c) => c.charCodeAt(0)))).exports as unknown as Kernel;
    k.out(CELLS);
    yield;
    const put: [number, Float32Array][] = [];
    /** Column after column, each a whole number of fours long. */
    const list = (columns: readonly (readonly number[])[]): List => {
      const long = (columns[0].length + 3) & ~3;
      const all = new Float32Array(long * columns.length);
      columns.forEach((column, n) => all.set(column, n * long));
      const at = k.room(all.byteLength);
      put.push([at, all]);
      return { at, long };
    };
    const { grain, star, streak, sky } = dealt;
    const skies = list([sky.map((s) => s.x), sky.map((s) => s.y), sky.map((s) => s.z), sky.map((s) => s.light), sky.map((s) => (s.ink < dealt.suns ? 6 + s.ink : 2))]);
    yield;
    const grains: List[] = [];
    for (const g of [0, 1, 2].map((n) => grain.filter((_, i) => i % 3 === n))) {
      grains.push(list([g.map((s) => s.at), g.map((s) => s.aside), g.map((s) => s.over), g.map((s) => s.light), g.map((s) => s.long)]));
      yield;
    }
    const stars = list([star.map((s) => s.off), star.map((s) => s.at), star.map((s) => s.pace), star.map((s) => s.a[0]), star.map((s) => s.a[1]), star.map((s) => s.b[0]), star.map((s) => s.b[1]), star.map((s) => s.b[2]), star.map((s) => s.light), star.map((s) => (s.warm < 0.6 ? 1 : s.warm < 0.85 ? 0 : 2))]);
    yield;
    const streaks = list([streak.map((s) => s.off), streak.map((s) => s.at), streak.map((s) => s.pace), streak.map((s) => s.long), streak.map((s) => s.over), streak.map((s) => s.light), streak.map((s, j) => (s.warm < 0.75 ? 0 : s.warm < 0.9 ? 1 : 3 + (j % 3)))]);
    yield;
    const lists = { sky: skies, grains, star: stars, streak: streaks };
    const long = (dealt.way + 1) * 5;
    const places = [0, 1, 2].map(() => k.room(long * 4));
    const { buffer } = k.memory;
    // (Room refused is room past the end: this throws then, and `around.ts` does it.)
    for (const [at, all] of put) new Float32Array(buffer, at, all.length).set(all);
    return {
      k, ...lists, says: new Float32Array(buffer, k.says(), 64), bent: [BENT.imageA, BENT.imageC, BENT.imageS, BENT.twinC, BENT.twinS].map((table, n) => new Float32Array(buffer, k.table(n), table.length)),
      ways: places.map((at) => ({ at, to: new Float32Array(buffer, at, long), is: null })),
      laid: { cells: 0, at: new Int32Array(buffer, k.outAts(), CELLS), ink: new Int32Array(buffer, k.outInks(), CELLS), arcs: 0, arc: new Float32Array(buffer, k.arcList(), ARCS * 4) },
    };
  } catch {
    return null;
  }
}
const readyNow = (dealt: Dealt): Ready | null => (ready === undefined ? (ready = allOf(makeReady(dealt))) : ready);
/** The same, a piece at a time, ahead of the first hole seen (NO HITCH); whoever needs it meanwhile makes it himself. */
export function* roundsSteps(dealt: Dealt): Steps<void> {
  if (ready !== undefined) return;
  const made = yield* makeReady(dealt);
  if (ready === undefined) ready = made;
}

/** One picture of what is round the hole `grand` has now; null: not by the kernel (nothing is laid yet). */
export function roundBy(dealt: Dealt, grand: Grand, r: Round): Laid | null {
  const now = ROUNDS.kernel ? readyNow(dealt) : null;
  if (now === null) return null;
  const { k, says, laid } = now;
  const { camera: c } = r;
  const { PX, PZ, QX, QY, QZ, NX, NY, NZ } = GRAND_PLANE;
  // (In the order `around.c` names them.)
  says.set([grand.ex, grand.ey, grand.ez, grand.far, grand.ring, grand.hx, grand.hy, grand.front ? 1 : 0, c.rx, c.ry, c.rz, c.ux, c.uy, c.uz, c.fx, c.fy, c.fz, c.focal, r.w, r.h, PX, PZ, QX, QY, QZ, NX, NY, NZ, r.aside, r.beside ? 1 : 0, r.clear, r.dark, r.unseen ? 1 : 0, grand.edge]);
  now.bent[0].set(BENT.imageA);
  now.bent[1].set(BENT.imageC);
  now.bent[2].set(BENT.imageS);
  now.bent[3].set(BENT.twinC);
  now.bent[4].set(BENT.twinS);
  k.begin();
  k.arcBegin();
  if (r.smear > 0) k.smear(now.sky.at, now.sky.long, r.smear);
  for (let n = 0; n < 3; n += 1) {
    const way = now.ways[n];
    if (way.is !== r.ways[n]) {
      way.is = r.ways[n];
      way.to.set(r.ways[n]);
    }
    k.stream(way.at, now.grains[n].at, now.grains[n].long, r.streams[n], r.clock, 3 + n, r.most);
  }
  k.crowd(now.star.at, now.star.long, r.crowd, r.clock);
  k.streaks(now.streak.at, now.streak.long, r.streaks, r.clock);
  laid.cells = k.count();
  laid.arcs = k.arcCount();
  // (Full: what did not go in would be missing.)
  return laid.cells >= CELLS || laid.arcs >= ARCS ? null : laid;
}
