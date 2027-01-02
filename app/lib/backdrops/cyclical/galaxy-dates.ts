import { meetingsOfPatch, type Life } from './form';
import type { Meeting } from './great';
import { blazeAt } from './heart-life';
import { KIND_IDS, patchIndexOf, placesOf, type KindId } from './places';
import type { Cycle } from './rails';
import { SURROUND } from './surroundings';

/**
 * THE DATES OF A GALAXY'S LIFE: when its heart blazes and when it meets another, for its whole cycle at once. Whoever needs them (a people under that sky, a dark age nobody wrote) asks here and keeps nothing.
 * From the universe and the galaxy alone, by the laws that draw it (`heart-life.ts`, `form.ts`, `great.ts`): the same for everybody, in any order, whether GALAXIES THAT LIVE is switched on or not.
 * All moments are shares of the cycle, 0 to 1. PURE: no clock, no screen, no random.
 */
export type Outburst = { readonly from: number; readonly to: number; /** How hard at its height, 0.5 to 1, and when that is. */ readonly most: number; readonly at: number; /** The meeting that stirred it up (an index into `meets`), or null: it settled by itself. */ readonly by: number | null };
export type MeetingDate = { /** The other galaxy's patch and kind, and how heavy it is against this one. */ readonly patch: number; readonly kind: KindId; readonly weight: number; readonly from: number; readonly to: number };
export type GalaxyDates = { readonly kind: KindId; /** Its first suns. */ readonly lit: number; readonly outbursts: readonly Outburst[]; readonly meets: readonly MeetingDate[] };

/** It counts as an outburst while it blazes more than half. Looked for by so fine a step (a cycle of 10 minutes: an eighth of a second), its ends then found to a millionth. */
const HALF = 0.5;
const STEP = 1 / 5000;

/** The life of galaxy `i` as the laws ask for it. */
export function galaxyLife(cycle: Cycle, i: number, meetings: readonly Meeting[]): Life {
  const { kind } = placesOf(cycle);
  const patch = patchIndexOf(cycle.matter.qx[i], cycle.matter.qy[i]);
  return { kind: KIND_IDS[kind[patch]], patch, ignite: cycle.ignite[i], tau: cycle.tau[i], meetings: meetingsOfPatch(meetings, patch), kindOf: (p) => KIND_IDS[kind[p]] };
}

/** All of them, in order. (Some thousand steps of sums: ask once a galaxy.) */
export function galaxyDates(life: Life): GalaxyDates {
  const { kind, patch, ignite, meetings, kindOf } = life;
  const meets = meetings.map((m) => {
    const other = m.i === patch ? m.j : m.i;
    return { patch: other, kind: kindOf(other), weight: SURROUND.weights[kindOf(other)] / SURROUND.weights[kind], from: m.start, to: m.start + m.len };
  }).sort((a, b) => a.from - b.from || a.patch - b.patch);
  const outbursts: Outburst[] = [];
  const edge = (out: number, within: number): number => {
    for (let k = 0; k < 9; k += 1) {
      const half = (out + within) / 2;
      if (blazeAt(life, half) > HALF) within = half;
      else out = half;
    }
    return within;
  };
  let from = -1;
  let most = 0;
  let at = 0;
  // (In steps that stand still in the cycle.)
  for (let k = Math.floor(ignite / STEP); kind === 'spiral' && k * STEP <= 1 + STEP; k += 1) {
    const f = Math.min(1, k * STEP);
    const blaze = k * STEP > 1 ? 0 : blazeAt(life, f);
    if (blaze > HALF) {
      if (from < 0) [from, most, at] = [edge(f - STEP, f), 0, f];
      if (blaze > most) [most, at] = [blaze, f];
    } else if (from >= 0) {
      const by = meets.findIndex((m) => at > m.from && at < m.to);
      outbursts.push({ from, to: k * STEP > 1 ? 1 : edge(f, f - STEP), most, at, by: by < 0 ? null : by });
      from = -1;
    }
  }
  return { kind, lit: ignite, outbursts, meets };
}
