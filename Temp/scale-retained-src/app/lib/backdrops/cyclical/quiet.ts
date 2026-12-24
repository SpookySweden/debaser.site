import { BY_PLACE, LY_PER_UNIT } from './layout';

/**
 * SCALE-STRETCH M2, the words (§8 "Its own words", §9 QUIET): how crowded or quiet the visited sun's place is, for the corner
 * label's distance line (`readout.ts` `whereLine`). `lonely` is the layout's own measure (`layout.ts`: the mean distance to the
 * three nearest, `BY_PLACE.lonelyNear` giving 0 and `lonelyFar` giving 1), taken here among the suns shown, for the sun visited.
 * Its first reader. Pure; kept for the one asked last (the label asks every frame).
 */
export type Quiet = { lonely: number; nearestLy: number; thirdLy: number };

const KEPT = { systems: null as readonly { x: number; y: number; z: number }[] | null, k: -1, shown: -1, quiet: null as Quiet | null };

/** The visited sun `k`'s three nearest among the first `shown`, and how lonely that makes it: null with fewer than two suns. */
export function quietOf(systems: readonly { x: number; y: number; z: number }[], k: number, shown: number): Quiet | null {
  if (KEPT.systems === systems && KEPT.k === k && KEPT.shown === shown) return KEPT.quiet;
  const at = systems[k];
  let quiet: Quiet | null = null;
  if (at !== undefined) {
    let a = Infinity;
    let b = Infinity;
    let c = Infinity;
    const n = Math.min(shown, systems.length);
    for (let j = 0; j < n; j += 1) {
      if (j === k) continue;
      const s = systems[j];
      const d = (s.x - at.x) ** 2 + (s.y - at.y) ** 2 + (s.z - at.z) ** 2;
      if (d < c) {
        c = d;
        if (c < b) [b, c] = [c, b];
        if (b < a) [a, b] = [b, a];
      }
    }
    if (Number.isFinite(a)) {
      // With fewer than three others it is as lonely as can be, as the layout counts it (layout.ts).
      const mean = Number.isFinite(c) ? (Math.sqrt(a) + Math.sqrt(b) + Math.sqrt(c)) / 3 : BY_PLACE.lonelyFar;
      const lonely = Math.max(0, Math.min(1, (mean - BY_PLACE.lonelyNear) / (BY_PLACE.lonelyFar - BY_PLACE.lonelyNear)));
      quiet = { lonely, nearestLy: Math.sqrt(a) * LY_PER_UNIT, thirdLy: Number.isFinite(c) ? Math.sqrt(c) * LY_PER_UNIT : Infinity };
    }
  }
  Object.assign(KEPT, { systems, k, shown, quiet });
  return quiet;
}

/** The quiet readings for the label: `lonely` and the third nearest's light-years (the nearest is structure.ts's `next-ly`). */
export function quietReadings(systems: readonly { x: number; y: number; z: number }[], visit: { system: number; heart?: unknown } | null, shown: number): { id: string; label: string; value: number; most: number; quiet: true }[] {
  if (visit === null || visit.heart !== undefined) return [];
  const q = quietOf(systems, visit.system, shown);
  if (q === null) return [];
  const out: { id: string; label: string; value: number; most: number; quiet: true }[] = [{ id: 'lonely', label: 'LONELY', value: q.lonely, most: 1, quiet: true }];
  if (Number.isFinite(q.thirdLy)) out.push({ id: 'near3-ly', label: 'THIRD SUN', value: q.thirdLy, most: Math.max(1, q.thirdLy), quiet: true });
  return out;
}
