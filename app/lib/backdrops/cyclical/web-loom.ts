import { leavesOf, rankOf, type Leaf, type V3 } from './web-leaves';
import { bentLeaf, type Level } from './under-bend';
import { gather, newWeaveRoom, partsOf, type Ground, type WeaveRoom, type Woven } from './web-weave';
import { LATTICES, SIDE } from './web-ripples';
import { boxLawOf, newRoom, type Law, type Low, type Run } from './web-zoom';

/**
 * THE LOOMS: helpers that weave the leaves (`web-weave.ts`) of the patches there are, one after the other: the web's own while nobody asks it for a patch, and others beside it, each its share (`web-thread.ts`).
 * WHICH leaves there are is the web's own word and nobody else's (`web-leaves.ts`); only which come FIRST goes by what one looks at: those of the depth one sees, square to the eye; then the one before, from which they set out; then the next; then the ways one would turn to.
 */
/** What the box's law is made of again (`boxLawOf`). */
export type BoxTold = { at: Float32Array; amp: number };
export type Bend = { levels: readonly Level[]; to: V3 };
export type Warp = { /** The patch's own number. */ name: number; ground: Ground; /** The web under the map is bent to its galaxies (`under-bend.ts`): by these, and its middle lies there afterwards. */ bend?: Bend; box?: BoxTold; /** The run whose dots say which leaves end here (at the first depth unrolled about the place). */ over: Pick<Run, 'q' | 'r' | 'd' | 'dots'> };
export type Looked = { depth: number; ahead: readonly number[]; /** One rests: nobody will ask the web's own helper for a patch soon. */ rests: boolean; /** The eye never turns: only the leaves that face it are wanted. */ square?: boolean };
/** One leaf asked for: of which patch, square to which way, and which of its list. */
export type Asks = { name: number; way: number; at: number };
/** `many`: so many leaves that way of the patch has. `ranks`: and so many are there up to each rank (`rankOf`). `woven`: null where there is no such leaf (any more). */
export type Told = Asks & { woven: Woven | null; many: number; ranks: readonly number[]; ms: number };
/** The finest depth one sees, by how deep one looks. */
const seenAt = (depth: number): number => Math.max(0, Math.min(5, Math.ceil(depth - 0.5)));
/** The ways of the leaves, the one squarest to the eye first. */
const waysFor = (ahead: readonly number[]): number[] => [0, 1, 2].sort((a, b) => Math.abs(ahead[b]) - Math.abs(ahead[a]));
export function makeLoom(): { warp: (warp: Warp) => void; next: (asks: Asks) => Told } {
  const there = new Map<number, Warp & { ways: (Leaf[] | undefined)[] }>();
  /** One kernel for each law there is: the block's, and the whole box's. (A new cycle has other ripples: the old ones go with theirs.) */
  let rooms: { law: Law; room: WeaveRoom }[] = [];
  return {
    warp: (warp) => void there.set(warp.ground.depth, { ...warp, ways: [] }),
    next: (asks) => {
      const t0 = performance.now();
      const it = [...there.values()].find(({ name }) => name === asks.name);
      if (it === undefined) return { ...asks, woven: null, many: 0, ranks: [], ms: 0 };
      const leaves = (it.ways[asks.way] ??= leavesOf(it.over, it.ground.depth, it.ground.wide, asks.way));
      const many = leaves.length;
      const ranks = [0, 1, 2].map((r) => leaves.filter(({ number, stands }) => rankOf(number, stands) <= r).length);
      if (asks.at >= many) return { ...asks, woven: null, many, ranks, ms: 0 };
      const { law, depth } = it.ground;
      let had = rooms.find((one) => one.law === law);
      if (had === undefined) {
        had = { law, room: newWeaveRoom(depth === 0 ? 256 : 512) };
        rooms = [...rooms.slice(-1), had];
      }
      const { room } = had;
      const sheet = gather(room, it.ground, leaves[asks.at]);
      if (it.bend !== undefined) {
        bentLeaf(it.bend.levels, sheet.at, sheet.middle, it.bend.to, sheet.wide);
        sheet.middle = it.bend.to;
      }
      const woven = partsOf(room, sheet, many, false, it);
      return { ...asks, woven, many, ranks, ms: performance.now() - t0 };
    },
  };
}
const FEW = 3;
/** THE PAGE'S LIST: which leaf is woven next, whoever has a hand free, and which ways of which patches are whole. */
export function makeList(): { patch: (name: number, depth: number) => void; next: (looked: Looked) => Asks | null; told: (told: Told) => /** How far that way has come with it (the highest rank that is all there; -1: none). */ number } {
  type Way = { given: number; got: Set<number>; many: number | null };
  const there = new Map<number, { name: number; ways: Way[] }>();
  return {
    patch: (name, depth) => void there.set(depth, { name, ways: [0, 1, 2].map(() => ({ given: 0, got: new Set(), many: null })) }),
    next: ({ depth, ahead, square }) => {
      const sees = seenAt(depth);
      // (Under the map one rolls on from depth to depth without a rest: the first few leaves of each that is there, which make a cloth of it, before the many that make it rich.)
      if (square === true) for (const k of [sees, sees + 1, sees + 2]) {
        const its = there.get(k)?.ways[waysFor(ahead)[0]];
        if (its !== undefined && its.given < Math.min(FEW, its.many ?? FEW)) return { name: (there.get(k) as { name: number }).name, way: waysFor(ahead)[0], at: its.given++ };
      }
      for (const [i, way] of waysFor(ahead).slice(0, square === true ? 1 : 3).entries()) for (const k of i === 0 ? [sees, sees - 1, sees + 1] : [sees, sees - 1]) {
        const it = there.get(k);
        if (it === undefined || it.ways[way].given >= (it.ways[way].many ?? 3)) continue;
        return { name: it.name, way, at: it.ways[way].given++ };
      }
      // (What lies outside the map, from every side, before anybody rolls out to it.)
      const all = square === true ? there.get(0) : undefined;
      for (const way of all === undefined ? [] : waysFor(ahead)) {
        const its = (all as { ways: Way[] }).ways[way];
        if (its.given < (its.many ?? 3)) return { name: (all as { name: number }).name, way, at: its.given++ };
      }
      // (And with nothing else to do, what one will come to.)
      if (square === true) for (let k = sees + 2; k <= Math.max(...there.keys()); k += 1) {
        const its = there.get(k)?.ways[waysFor(ahead)[0]];
        if (its !== undefined && its.given < (its.many ?? FEW)) return { name: (there.get(k) as { name: number }).name, way: waysFor(ahead)[0], at: its.given++ };
      }
      return null;
    },
    told: ({ name, way, at, woven, ranks, many }) => {
      const its = [...there.values()].find((it) => it.name === name)?.ways[way];
      if (its === undefined) return -1;
      its.many = many;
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

/** A warp as it is sent to another loom: what the runs push with at every step, and no more. The coarser run is the one sent with the patch before (`far` its number), or, at the first two depths, the block itself. */
type SentRun = { dim: Run['dim']; middle: V3; round: boolean; low: Low[] };
export type Sent = { name: number; far: number | null; near: SentRun; whole: SentRun | null; over: Warp['over']; bend?: Bend; /** Of the whole box: its ripples, for that has a law of its own. */ box?: BoxTold; gs: readonly number[]; middle: V3; wide: number; depth: number };
const sentRun = ({ dim, middle, above, low }: Run, steps: number): SentRun => ({ dim, middle, round: above === null, low: low.slice(0, steps).map((it) => ({ ...it, at: it.at.slice(), ...(it.flow === undefined ? {} : { flow: { bricks: it.flow.bricks.slice(), at: it.flow.at.slice() } }) })) });
/** (Copies: the web's helper goes on from its own.) `far`: the number of the patch that was made of the coarser run. */
export function sentOf({ name, ground: { near, far, gs, middle, wide, depth }, over, bend, box }: Warp, before: number | null): Sent {
  const steps = gs.length - 1;
  const { q, r, d, dots } = over;
  return { name, far: before, near: sentRun(near, steps), whole: before === null && far !== near ? sentRun(far, steps) : null, over: { q: q.slice(), r, d, dots: dots.slice() }, bend, box, gs, middle, wide, depth };
}
export const sentLists = ({ near, whole, over }: Sent): ArrayBuffer[] => [...[near, whole].flatMap((run) => (run === null ? [] : run.low.flatMap(({ at, flow }) => [at.buffer, ...(flow === undefined ? [] : [flow.bricks.buffer, flow.at.buffer])]))), over.q.buffer, over.dots.buffer] as ArrayBuffer[];
const BOXED = new Map<number, Law>();
/** (Another cycle has another strength: the last one's goes.) */
function boxed({ at, amp }: BoxTold): Law {
  BOXED.clear();
  const [{ from }] = LATTICES;
  const law = boxLawOf(at, Math.round(Math.cbrt(at.length)), SIDE, from, amp, () => 0, newRoom(256));
  BOXED.set(amp, law);
  return law;
}
/** And taken in there. */
export function takeSent(law: Law, had: Map<number, Run>, { name, far, near, whole, over, bend, box, gs, middle, wide, depth }: Sent): Warp | null {
  const runOf = ({ dim, middle: from, round, low }: SentRun): Run => ({ ...over, dim, middle: from, low, above: round ? null : true, count: 0, on: over.dots, go: null, steps: gs.length - 1, sure: 0, beside: null, ms: 0 });
  const own = runOf(near);
  const beyond = far !== null ? had.get(far) : whole !== null ? runOf(whole) : own;
  had.set(name, own);
  return beyond === undefined ? null : { name, over, bend, ground: { law: box === undefined ? law : (BOXED.get(box.amp) ?? boxed(box)), near: own, far: beyond, gs, middle, wide, depth } };
}
