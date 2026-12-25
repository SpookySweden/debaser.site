import { D, H, W } from './web-zoom-law';
import type { Run } from './web-zoom';

/**
 * THE LEAVES: which cloths the web is woven of (`web-weave.ts`). A leaf is a flat sheet of the even beginning, and the list of them is a plain count, the same for everybody, from every side and all through a cycle: at depth `k`, where a picture is
 * `4 ** (1 - k)` of a map wide, they lie a quarter of a picture apart, square to one of the box's own three ways. So they go round with the box; every fourth leaf of a depth IS a leaf of the depth before; and every dot has a name of whole numbers: depth, way, leaf, and where on it.
 * No rope is looked for, so a hollow has its leaves as a rope has. Each stands for the room half way to its neighbours, which is the same everywhere: the matter adds up by itself.
 */
export const LEAF = { /** Leaves to a picture's width, where matter was even. */ per: 4, /** Dots to a picture's width. */ dots: 384, /** A leaf is gathered in squares of so many dots a side. */ side: 32, /** Only what ends so near the middle is gathered (picture widths). */ reach: 0.72 };
export type V3 = readonly [number, number, number];
/** `way`: the box's way it is square to. `number`: how many leaves off the box's own begin. `blocks`: which squares of it, two whole numbers each (along, across). */
export type Leaf = { depth: number; way: number; number: number; blocks: Int32Array };
/** A leaf's own two ways: along it and across it. */
export const waysOf = (way: number): readonly [number, number] => (way === 0 ? [1, 2] : way === 1 ? [0, 2] : [0, 1]);
const BOX = [W, H, D];
/** So many leaves lie across the box, and so many squares along each way of a leaf, until it comes round. */
export const roundOf = (depth: number, way: number): { leaves: number; along: number; across: number } => {
  const [a, b] = waysOf(way);
  const per = 4 ** (depth - 1);
  return { leaves: BOX[way] * per * LEAF.per, along: (BOX[a] * per * LEAF.dots) / LEAF.side, across: (BOX[b] * per * LEAF.dots) / LEAF.side };
};
/** The leaves of a run that end in its ball, the ones with most to show first. `wide`: the run's picture (map widths). */
export function leavesOf(run: Pick<Run, 'q' | 'r' | 'd' | 'dots'>, depth: number, wide: number, way: number, reach = LEAF.reach): Leaf[] {
  const { q, r, d, dots } = run;
  const far = reach * wide * (reach * wide);
  const [a, b] = waysOf(way);
  const [every, side] = [wide / LEAF.per, (wide / LEAF.dots) * LEAF.side];
  const parent = r * d;
  const r3 = r * r * r;
  const found = new Map<number, Set<number>>();
  // (Piece by piece of the coarse web: which leaves pass through where it began, and which of their squares.)
  for (let i = 0; i < q.length / 3; i += 1) {
    let within = false;
    for (let j = i * r3 * 4; j < (i + 1) * r3 * 4 && !within; j += 4) within = dots[j] * dots[j] + dots[j + 1] * dots[j + 1] + dots[j + 2] * dots[j + 2] < far;
    if (!within) continue;
    const from = [q[i * 3] * parent, q[i * 3 + 1] * parent, q[i * 3 + 2] * parent];
    for (let m = Math.ceil(from[way] / every); m * every < from[way] + parent; m += 1) {
      let its = found.get(m);
      if (its === undefined) found.set(m, (its = new Set()));
      for (let v = Math.floor(from[b] / side); v * side < from[b] + parent; v += 1) for (let u = Math.floor(from[a] / side); u * side < from[a] + parent; u += 1) its.add((v + 65536) * 131072 + u + 65536);
    }
  }
  return [...found].map(([number, its]) => ({ depth, way, number, blocks: Int32Array.from([...its].sort((x, y) => x - y).flatMap((v) => [(v % 131072) - 65536, Math.floor(v / 131072) - 65536])) })).sort((x, y) => y.blocks.length - x.blocks.length || x.number - y.number);
}
