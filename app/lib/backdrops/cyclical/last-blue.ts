import { gasAt } from './fate';
import type { Meeting } from './great';
import { patchIndexOf } from './places';
import { patchRailsOf, type Cycle, type HolePlaces } from './rails';

/**
 * THE LAST BLUE ONES (Luke, 2026-12-22: "a meeting lights blue ones"): two galaxies that meet squeeze the gas they still have, and big
 * blue suns light all at once, then burn out. How bright follows from that gas (`fate.ts`'s `gasAt`), so young ones blaze and two old
 * red ones meet and nothing lights. A galaxy may meet twice in an hour, and each has its burst. Pure, the same for everyone at one moment.
 */
export const LAST_BLUE = {
  /** How long after they meet the blue comes up, and how long it takes to fall to a third (shares of the cycle: 15 and 60 seconds of an hour). */
  rise: 15 / 3600,
  fall: 60 / 3600,
  /** The gas (of the richer of the two, a share of what it began with) that makes the brightest burst; less makes less. */
  full: 0.2,
  /** Under this brightness nothing is seen. */
  least: 0.15,
};

/** Every burst, dot by dot: dot `i`'s are entries `from[i]` to `from[i + 1]`, in order of time. */
export type LastBlue = { from: Uint32Array; start: Float32Array; bright: Float32Array };
const KEPT = new WeakMap<Float64Array, LastBlue>();
/** A cycle's bursts, or null until `makeLastBlue` has been given its meetings. */
export const lastBlueOf = (cycle: Cycle): LastBlue | null => KEPT.get(cycle.ripples) ?? null;

export function makeLastBlue(cycle: Cycle & HolePlaces, meetings: readonly Meeting[]): LastBlue {
  const m0 = cycle.matter;
  // The dot drawn for each patch (at LOW and MEDIUM most patches have none: their meetings light nothing there).
  const dots = new Map<number, number>();
  for (let i = 0; i < m0.n; i += 1) dots.set(patchIndexOf(m0.qx[i], m0.qy[i]), i);
  // (The gas by the galaxy's own life, dot or no dot: a burst is as bright at every DETAIL.)
  const { ignite, tau } = patchRailsOf(cycle);
  const gasOf = (patch: number, f: number): number => (f < ignite[patch] ? 0 : gasAt((f - ignite[patch]) / tau[patch]));
  const found: { dot: number; start: number; bright: number }[] = [];
  for (const m of meetings) {
    const pair = [dots.get(m.i), dots.get(m.j)];
    const bright = Math.min(1, Math.sqrt(Math.max(gasOf(m.i, m.start), gasOf(m.j, m.start)) / LAST_BLUE.full));
    if (bright < LAST_BLUE.least) continue;
    for (const dot of pair) if (dot !== undefined) found.push({ dot, start: m.start, bright });
  }
  found.sort((a, b) => a.dot - b.dot || a.start - b.start);
  const out: LastBlue = { from: new Uint32Array(m0.n + 1), start: Float32Array.from(found, (b) => b.start), bright: Float32Array.from(found, (b) => b.bright) };
  for (const b of found) out.from[b.dot + 1] += 1;
  for (let i = 0; i < m0.n; i += 1) out.from[i + 1] += out.from[i];
  KEPT.set(cycle.ripples, out);
  return out;
}

/** How blue dot `dot` shines at `f`, 0 to 1: the brightest of its bursts begun by then (so a second one rises out of the first, with no dip). */
export function blueAt(of: LastBlue, dot: number, f: number): number {
  let most = 0;
  for (let k = of.from[dot]; k < of.from[dot + 1]; k += 1) {
    const since = f - of.start[k];
    if (!(since > 0)) break;
    if (since > 6 * LAST_BLUE.fall) continue;
    most = Math.max(most, of.bright[k] * Math.min(1, since / LAST_BLUE.rise) * Math.exp(-Math.max(0, since - LAST_BLUE.rise) / LAST_BLUE.fall));
  }
  return most;
}
