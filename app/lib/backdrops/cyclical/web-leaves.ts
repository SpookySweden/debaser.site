import { D, H, W } from './web-zoom-law';
import type { Run } from './web-zoom';

/**
 * THE LEAVES: which cloths the web is woven of (`web-weave.ts`). A leaf is a flat sheet of the even beginning, and the list of them is a plain count, the same for everybody, from every side and all through a cycle: at depth `k`, where a picture is
 * `4 ** (1 - k)` of a map wide, they lie a quarter of a picture apart, square to one of the box's own three ways. So they go round with the box; every fourth leaf of a depth IS a leaf of the depth before; and every dot has a name of whole numbers: depth, way, leaf, and where on it.
 * No rope is looked for, so a hollow has its leaves as a rope has. Each stands for the room half way to its neighbours, which is the same everywhere: the matter adds up by itself.
 */
export const LEAF = { /** Leaves to a picture's width, where matter was even. */ per: 4, /** Dots to a picture's width. */ dots: 384, /** A leaf is gathered in squares of so many dots a side. */ side: 32, /** Only what ends so near the middle is gathered (picture widths). */ reach: 0.72 };
/** So many leaves lie to a picture's width: the whole box, seen from outside through all of its depth, has twice as many. */
export const perOf = (depth: number): number => (depth === 0 ? 2 * LEAF.per : LEAF.per);
export type V3 = readonly [number, number, number];
/** `way`: the box's way it is square to. `number`: how many leaves off the box's own begin. `blocks`: which squares of it, two whole numbers each (along, across). `step`: its dots lie so many of the depth's own apart (1, 2, 4, 8). `stands`: for so many leaves it stands. */
export type Leaf = { step: number; stands: number; depth: number; way: number; number: number; blocks: Int32Array; /** Only the first so many of its squares are seen; the rest are there for their pull (`boxLeaves`). */ seen?: number };
/** A leaf's own two ways: along it and across it. */
export const waysOf = (way: number): readonly [number, number] => (way === 0 ? [1, 2] : way === 1 ? [0, 2] : [0, 1]);
const BOX = [W, H, D];
/** So many leaves lie across the box, and so many squares along each way of a leaf, until it comes round. */
export const roundOf = (depth: number, way: number): { leaves: number; along: number; across: number } => {
  const [a, b] = waysOf(way);
  const per = 4 ** (depth - 1);
  return { leaves: BOX[way] * per * LEAF.per, along: (BOX[a] * per * LEAF.dots) / LEAF.side, across: (BOX[b] * per * LEAF.dots) / LEAF.side };
};
/** Every fourth leaf (of those there are: every `stands`th) comes first and stands for four till the others are there, then every second, then the rest: so a picture is whole after a quarter of the work, and gets finer. */
export const rankOf = (number: number, stands: number): number => (number % (4 * stands) === 0 ? 0 : number % (2 * stands) === 0 ? 1 : 2);
/** WHERE MANY FALL INTO ONE PLACE, a great rope, every second is enough, or every fourth, and so on: one behind the other they are a wash, and nobody can tell them apart. And there each is pressed together so much that it needs fewer dots. No more than so many leaves, of so many squares each. */
export const CROWD = { leaves: 10, blocks: 500 };
/**
 * THE LEAVES OF THE WHOLE BOX, once round: thrown again beside itself (`web-throw.ts`) it has no end. A sheet that ends draws its own edge together into a straight cord, so each is gathered with a rim of its neighbours about it, and the
 * rim isn't shown: there the next one goes on, square by square.
 */
function boxLeaves(q: Int32Array, parent: number, wide: number, way: number): Leaf[] {
  const [a, b] = waysOf(way);
  const side = (wide / LEAF.dots) * LEAF.side;
  const many = Math.round(wide / side);
  const per = perOf(0);
  // (Where the box begins, by its first pieces.)
  const from = [0, 1, 2].map((c) => {
    let least = Infinity;
    for (let i = c; i < q.length; i += 3) least = Math.min(least, q[i]);
    return least * parent;
  });
  const [u0, v0, m0] = [Math.floor(from[a] / side), Math.floor(from[b] / side), Math.round((from[way] / wide) * per)];
  const [seen, rim]: [number[], number[]] = [[], []];
  for (let v = -1; v <= many; v += 1) for (let u = -1; u <= many; u += 1) (u < 0 || v < 0 || u === many || v === many ? rim : seen).push(u0 + u, v0 + v);
  return Array.from({ length: per }, (_, i) => ({ step: 1, stands: 1, depth: 0, way, number: m0 + i, blocks: Int32Array.from([...seen, ...rim]), seen: seen.length / 2 })).sort((x, y) => rankOf(x.number, 1) - rankOf(y.number, 1) || x.number - y.number);
}
/** The leaves of a run that end in its ball, by their rank and in that the ones with most to show first. `wide`: the run's picture (map widths). */
export function leavesOf(run: Pick<Run, 'q' | 'r' | 'd' | 'dots'>, depth: number, wide: number, way: number, reach = LEAF.reach): Leaf[] {
  if (depth === 0) return boxLeaves(run.q, run.r * run.d, wide, way);
  const { q, r, d, dots } = run;
  const far = reach * wide * (reach * wide);
  const [a, b] = waysOf(way);
  const [every, side] = [wide / perOf(depth), (wide / LEAF.dots) * LEAF.side];
  const parent = r * d;
  const r3 = r * r * r;
  /** The parents that end within. */
  const ends: number[] = [];
  for (let i = 0; i < q.length / 3; i += 1) for (let j = i * r3 * 4; j < (i + 1) * r3 * 4; j += 4) if (dots[j] * dots[j] + dots[j + 1] * dots[j + 1] + dots[j + 2] * dots[j + 2] < far) {
    ends.push(i);
    break;
  }
  // (Piece by piece of the coarse web: which leaves pass through where it began, and which of their squares.)
  const sewn = (stands: number, step: number): Map<number, Set<number>> => {
    const found = new Map<number, Set<number>>();
    for (const i of ends) {
      const from = [q[i * 3] * parent, q[i * 3 + 1] * parent, q[i * 3 + 2] * parent];
      for (let m = Math.ceil(from[way] / every / stands) * stands; m * every < from[way] + parent; m += stands) {
        let its = found.get(m);
        if (its === undefined) found.set(m, (its = new Set()));
        const wide1 = side * step;
        for (let v = Math.floor(from[b] / wide1); v * wide1 < from[b] + parent; v += 1) for (let u = Math.floor(from[a] / wide1); u * wide1 < from[a] + parent; u += 1) its.add((v + 65536) * 131072 + u + 65536);
      }
    }
    return found;
  };
  let [stands, step] = [1, 1];
  let found = sewn(1, 1);
  while (found.size > CROWD.leaves) found = sewn((stands *= 2), step);
  const mean = (): number => [...found.values()].reduce((sum, its) => sum + its.size, 0) / Math.max(1, found.size);
  while (step < 8 && mean() > CROWD.blocks) found = sewn(stands, (step *= 2));
  return [...found].map(([number, its]) => ({ step, stands, depth, way, number, blocks: Int32Array.from([...its].sort((x, y) => x - y).flatMap((v) => [(v % 131072) - 65536, Math.floor(v / 131072) - 65536])) })).sort((x, y) => rankOf(x.number, stands) - rankOf(y.number, stands) || y.blocks.length - x.blocks.length || x.number - y.number);
}
