import { LEAF, leavesOf, rankOf, type Leaf, type V3 } from './web-leaves';
import { bentLeaf, type Level } from './under-bend';
import { unrolled } from './web-hairs';
import { tideGone } from './web-strands';
import { gathered, partsOf, threadRoom, type Ground, type Woven } from './web-weave';
import { bareOf, type Run } from './web-zoom';

/**
 * THE LOOMS: helpers that weave the leaves (`web-weave.ts`) of the patches there are, one after the other: the web's own while nobody asks it for a patch, and others beside it, each its share (`web-thread.ts`).
 * WHICH leaves there are is the web's own word and nobody else's (`web-leaves.ts`); only which come FIRST goes by what one looks at: those of the depth one sees, square to the eye; then the one before, from which they set out; then the next; then the ways one would turn to.
 */
export type Bend = { levels: readonly Level[]; to: V3 };
export type Warp = { /** The patch's own number. */ name: number; ground: Ground; /** The web under the map is bent to its galaxies (`under-bend.ts`): by these, and its middle lies there afterwards. */ bend?: Bend; /** The run whose dots say which leaves end here (`dotsFor`); null: that has been said. */ over: Over | null };
/**
 * A run, counted from another middle (`from`), and at the first depth unrolled about it (`reach`). PLAIN DATA AND NO FUNCTION: one written where a patch is made holds all that is in hand there, whole chains of runs, for as long as it lives itself (a hundred megabytes and more, found in a snapshot of the page); and one written beside it is put back there by whoever makes the code small.
 */
export type Over = { run: Run; from: V3 | null; reach: number };
function dotsFor(over: Over | null): Pick<Run, 'q' | 'r' | 'd' | 'dots'> {
  if (over === null) throw new Error('its leaves are listed already');
  const { run, from, reach } = over;
  if (from === null) return run;
  if (reach > 0) return unrolled({ ...run, on: run.dots }, from, reach);
  const by = run.middle.map((v, c) => v - from[c]);
  return { q: run.q, r: run.r, d: run.d, dots: run.dots.map((v, i) => (i % 4 === 3 ? v : v + by[i % 4])) };
}
export type Looked = { depth: number; ahead: readonly number[]; /** One rests: nobody will ask the web's own helper for a patch soon. */ rests: boolean; /** The eye never turns: only the leaves that face it are wanted. */ square?: boolean };
/** One leaf asked for: of which patch, square to which way, and which of its list. */
export type Asks = { name: number; way: number; at: number };
/** `many`: so many leaves that way of the patch has. `ranks`: and so many are there up to each rank (`rankOf`). `woven`: null where there is no such leaf (any more). */
export type Told = Asks & { woven: Woven | null; many: number; ranks: readonly number[]; ms: number; /** Those woven with it, each of the same way. */ more?: Told[] };
/** The finest depth one sees, by how deep one looks. */
export const seenAt = (depth: number): number => Math.max(0, Math.min(5, Math.ceil(depth - 0.5)));
/** The ways of the leaves, the one squarest to the eye first. */
const waysFor = (ahead: readonly number[]): number[] => [0, 1, 2].sort((a, b) => Math.abs(ahead[b]) - Math.abs(ahead[a]));
/** LEAVES ARE WOVEN A FEW AT A TIME: for each such few the patch's run is gone through once more beside them (`gathered`), and of its pushes only one step is ever there. First those that come first (`rankOf`), then so many as have no more dots than this together. */
export const TOGETHER = { dots: 2.4e6 };
/** So many of these leaves are woven together, from the first on. */
export function together(leaves: readonly Leaf[]): number {
  let [to, dots] = [0, 0];
  for (; to < leaves.length; to += 1) {
    dots += leaves[to].blocks.length * 0.5 * LEAF.side * LEAF.side;
    if (to > 0 && dots > TOGETHER.dots) break;
  }
  return to;
}
export function makeLoom(): { warp: (warp: Warp) => void; next: (asks: Asks) => Told } {
  const there = new Map<number, Warp & { ways: (Leaf[] | undefined)[] }>();
  return {
    // (Its runs' dots are asked for only while it is said which leaves end here.)
    warp: (warp) => void there.set(warp.ground.depth, { ...warp, over: warp.over === null ? null : { ...warp.over, run: { ...warp.over.run, on: warp.over.run.dots, go: null, beside: null } }, ground: { ...warp.ground, near: bareOf(warp.ground.near), far: warp.ground.far === warp.ground.near ? bareOf(warp.ground.near) : bareOf(warp.ground.far) }, ways: [] }),
    next: (asks) => {
      const t0 = performance.now();
      const it = [...there.values()].find(({ name }) => name === asks.name);
      if (it === undefined) return { ...asks, woven: null, many: 0, ranks: [], ms: 0 };
      const leaves = (it.ways[asks.way] ??= leavesOf(dotsFor(it.over), it.ground.depth, it.ground.wide, asks.way));
      // (Under the map one looks straight ahead: no other way of it is ever asked for.)
      if (it.bend !== undefined && it.ground.depth > 0) it.over = null;
      const many = leaves.length;
      const ranks = [0, 1, 2].map((r) => leaves.filter(({ number, stands }) => rankOf(number, stands) <= r).length);
      if (asks.at >= many) return { ...asks, woven: null, many, ranks, ms: 0 };
      const last = asks.at < ranks[0] ? ranks[0] : many;
      const to = asks.at + together(leaves.slice(asks.at, last));
      const all: Told[] = [];
      const room = threadRoom();
      gathered(room, it.ground, leaves.slice(asks.at, to), (sheet, i) => {
        if (it.bend !== undefined) {
          bentLeaf(it.bend.levels, sheet.at, sheet.middle, it.bend.to, sheet.wide);
          sheet.middle = it.bend.to;
        }
        all.push({ ...asks, at: asks.at + i, woven: partsOf(room, sheet, many, false, it), many, ranks, ms: 0 });
      });
      // (All of them are there. What was kept for them goes; should one have to be woven again, its runs are gone through once more.)
      if (to === many) {
        tideGone(it.ground);
        for (const low of it.ground.far.low) low.kept = null;
      }
      return { ...all[0], more: all.slice(1), ms: performance.now() - t0 };
    },
  };
}
const FEW = 3;
/** THE PAGE'S LIST: which leaf is woven next, whoever has a hand free, and which ways of which patches are whole. */
export function makeList(): { patch: (name: number, depth: number, /** It has leaves square to the third way alone. */ flat?: boolean) => void; next: (looked: Looked, /** Whether there is room for it (`web-hold.ts`). */ may?: (name: number, way: number, /** One of its first quarter. */ first?: boolean) => boolean) => Asks | null; /** One could not be woven: it is asked for again. */ again: (asks: Asks) => void; /** A way of a patch has been let go: it is woven again when it is wanted; `but`: but for its first quarter. */ forget: (name: number, way: number, but?: boolean) => void; told: (told: Told) => /** How far that way has come with it (the highest rank that is all there; -1: none). */ number } {
  type Way = { given: number; got: Set<number>; many: number | null; /** So many are its first quarter (every fourth). */ first: number | null };
  const there = new Map<number, { name: number; ways: Way[] }>();
  return {
    patch: (name, depth, flat = false) => void there.set(depth, { name, ways: [0, 1, 2].map((way) => ({ given: 0, got: new Set(), many: flat && way !== 2 ? 0 : null, first: null })) }),
    next: ({ depth, ahead, square }, may = () => true) => {
      const sees = seenAt(depth);
      /** The first quarter of a depth's way (`web-hold.ts`: the wider ones stand whole). */
      const quarter = (k: number, way: number): Asks | null => {
        const it = there.get(k);
        const its = it?.ways[way];
        return it === undefined || its === undefined || its.many === 0 || its.given >= (its.first ?? 1) || !may(it.name, way, true) ? null : { name: it.name, way, at: its.given++ };
      };
      const here = (k: number, way: number): boolean => {
        const its = there.get(k)?.ways[way];
        return its === undefined || its.many === 0 || (its.many !== null && its.given >= its.many);
      };
      // (Of a new chain first a quarter of each depth in the picture: then it can take the old one's place.)
      for (const k of [sees, sees - 1]) {
        const its = quarter(k, waysFor(ahead)[0]);
        if (its !== null) return its;
      }
      // (After the picture's own, before anything finer.)
      if (here(sees, waysFor(ahead)[0]) && here(sees - 1, waysFor(ahead)[0])) for (const k of [sees - 2, sees - 3, ...(sees <= 2 ? [0] : [])]) for (const way of k === 0 ? [0, 1, 2] : [waysFor(ahead)[0]]) {
        const its = quarter(k, way);
        if (its !== null) return its;
      }
      // (Under the map one rolls on from depth to depth without a rest: the first few leaves of each that is there, which make a cloth of it, before the many that make it rich.)
      if (square === true) for (const k of [sees, sees + 1, sees + 2]) {
        const its = there.get(k)?.ways[waysFor(ahead)[0]];
        if (its !== undefined && its.given < Math.min(FEW, its.many ?? FEW) && may((there.get(k) as { name: number }).name, waysFor(ahead)[0])) return { name: (there.get(k) as { name: number }).name, way: waysFor(ahead)[0], at: its.given++ };
      }
      for (const [i, way] of waysFor(ahead).slice(0, square === true ? 1 : 3).entries()) for (const k of i === 0 ? [sees, sees - 1, sees + 1] : [sees, sees - 1]) {
        const it = there.get(k);
        if (it === undefined || it.ways[way].given >= (it.ways[way].many ?? 3) || !may(it.name, way)) continue;
        return { name: it.name, way, at: it.ways[way].given++ };
      }
      // (What lies outside the map, from every side, before anybody rolls out to it.)
      const all = square === true ? there.get(0) : undefined;
      for (const way of all === undefined ? [] : waysFor(ahead)) {
        const its = (all as { ways: Way[] }).ways[way];
        if (its.given < (its.many ?? 3) && may((all as { name: number }).name, way)) return { name: (all as { name: number }).name, way, at: its.given++ };
      }
      // (And with nothing else to do, what one will come to.)
      if (square === true) for (let k = sees + 2; k <= Math.max(...there.keys()); k += 1) {
        const its = there.get(k)?.ways[waysFor(ahead)[0]];
        if (its !== undefined && its.given < (its.many ?? FEW) && may((there.get(k) as { name: number }).name, waysFor(ahead)[0])) return { name: (there.get(k) as { name: number }).name, way: waysFor(ahead)[0], at: its.given++ };
      }
      return null;
    },
    again: ({ name, way, at }) => {
      const its = [...there.values()].find((it) => it.name === name)?.ways[way];
      if (its !== undefined) its.given = Math.min(its.given, at);
    },
    forget: (name, way, but = false) => {
      const its = [...there.values()].find((it) => it.name === name);
      if (its !== undefined) {
        const { many, first } = its.ways[way];
        const stays = but ? (first ?? 0) : 0;
        its.ways[way] = { given: stays, got: new Set(Array.from({ length: stays }, (_, i) => i)), many, first };
      }
    },
    told: ({ name, way, at, woven, ranks, many }) => {
      const its = [...there.values()].find((it) => it.name === name)?.ways[way];
      if (its === undefined) return -1;
      its.many = many;
      its.first = ranks[0] ?? null;
      its.given = Math.max(its.given, at + 1);
      if (woven !== null) its.got.add(at);
      let first = 0;
      while (its.got.has(first)) first += 1;
      // (A leaf stands for its neighbours only where there are some: two at the least.)
      return [2, 1, 0].find((rank) => ranks[rank] > 0 && first >= ranks[rank] && (ranks[rank] > 1 || first === many)) ?? -1;
    },
  };
}
/** Where a ground is counted from, so that its leaves lie in the patch's own ball. */
export const middleOf = (run: Run, moved: readonly number[]): V3 => run.middle.map((v, c) => v + moved[c]) as unknown as V3;
