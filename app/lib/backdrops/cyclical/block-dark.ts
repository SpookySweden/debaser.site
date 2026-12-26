import { apart, BY_EDGE, BY_HOLE, byClock, edgeDate, edgeDateAt, REACH_OUT, type Coast, type DrawnIn } from './drawing-in';

/**
 * CYCLICAL OMEGA's block (`block.ts`), THE DRAWING IN off the first cut: the same dark edge as the map's (`drawing-in.ts`), read with a
 * depth in the distances, so it is a ball about the map's heaviest hole and a cut turned anywhere shows the one dark.
 *
 * `darkWayAt` IS THE ONE PLACE THAT SAYS HOW THE DARK REACHES A PLACE OF THE BLOCK. At depth 0 it is the map's `edgeWay`. Only the map's own
 * holes shape it: the heaviest is one of those, and it reaches out to those alone. A hole off the first cut is only reached by it.
 */

/** How far the edge has to come before it is at a place of the block (`z`: how far off the first cut, the shorter way). */
export function darkWayAt(coast: Coast, x: number, y: number, z: number): number {
  const { heaviest, spacing } = coast;
  if (heaviest < 0) return Infinity;
  const from = (h: number): number => Math.sqrt(apart(x, y, coast.x[h], coast.y[h]) ** 2 + z * z);
  const d = from(heaviest);
  let near = Infinity;
  for (let h = 0; h < coast.x.length; h += 1) if (h !== heaviest) near = Math.min(near, from(h));
  const pull = (1 - Math.min(1, near / spacing)) ** 2;
  return d - Math.min(REACH_OUT.share * spacing * pull, 0.5 * d);
}

/** When the edge is at a place of the block. (THE DRAWING OUT: its edge is straight and comes from one side, so at every depth it is there when it is on the map.) */
export const darkDateAt = (coast: Coast, x: number, y: number, z: number): number => (coast.side !== undefined ? edgeDateAt(coast, x, y) : coast.heaviest < 0 ? Infinity : edgeDate(darkWayAt(coast, x, y, z)));

/**
 * A galaxy's date off the first cut, and what takes it: `drawing-in.ts` `byEdgeOrHole` with a depth. `distance` from its hole, at its end place (x, y, z);
 * `joins`: when the edge is at that hole; `share` of the way from `start` to the last swallow.
 */
export function darkOrHole({ coast }: Pick<DrawnIn, 'coast'>, joins: number, x: number, y: number, z: number, distance: number, start: number, share: number): [date: number, by: number] {
  const edge = darkDateAt(coast, x, y, z);
  const own = distance < coast.spacing ? byClock(start, share) : Infinity;
  return own > edge || own > joins ? [edge, BY_EDGE] : [own, BY_HOLE];
}
