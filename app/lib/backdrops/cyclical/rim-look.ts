import { ease, STILL_FROM } from './cycle';
import { WIDTH } from './cosmology';
import { apart, BY_EDGE, centreFrom, coastWay, drawnIn, massFrom, shownAt } from './drawing-in';
import { KIND_IDS, patchIndexOf, placesOf } from './places';
import { LAST_SWALLOW, patchRailsOf, type Cycle, type HolePlaces } from './rails';

/**
 * THE DRAWING IN, how its edge looks (docs/lanes/drawing-in-fates/BRIEF.md, 2; the law: `drawing-in.ts`). The dark has no drawn rim: no ring,
 * no glow, no line. What the edge is coming for goes before it: a galaxy dims, cools a little, turns along the coast and is drawn out,
 * and for a moment past its date is a dotted stroke; the dust thins away. A hole the edge has reached goes with its ring, the heaviest last
 * of all, and from POINT B nothing is left to see (`blackAt`; Luke, 2026-12-23: the holes stay gone). The crunch's own lights come up out of
 * that black (`ENDS.rise`), and from there on every hole of the cycle is there as it always was: the crunch and the opening are the same.
 *
 * Pure: no clock, no random, nothing drawn. Everything here is nothing at all in a cycle that is not drawn in.
 */

/** Shares of the cycle: how long before its date a thing begins to go, how long after it a stroke is left; and each kind's lead against that. */
export const BAND = { lead: 0.06, /** THE ONE CENTRE's (`ending.ts`): what it takes comes to it, so it goes in little time. */ centre: 0.016, after: 0.005, kind: { dwarf: 0.75, spiral: 1, giant: 1.25 } };
/** At its date a galaxy has this much of its light, is this many of the ramp's 32 steps cooler, and this many times as long. */
export const GOING = { light: 0.25, cooler: 3, long: 3 };
/** How long a hole's disc and ring take to go once the edge is there. */
export const JOINED = { fade: 0.01 };
/**
 * THE BLACK ENDING: `rise`, where the crunch's lights start to come up out of the black (55:48 of the hour; Luke, 2026-12-23: "the lights should
 * start earlier at the start"). They stand as the universe is laid when the crunch begins, so none is a ring of the shrink. `slow`: how slowly
 * they begin (the power of how far the rise has come: a fifth of them by its middle). `still`: where the small universe's still picture is
 * back when it is calm (reduced motion, SANDBOX's fast time), which has no rise: before it the holes would be small rings.
 */
export const ENDS = { rise: 0.93, slow: 2.32, still: 0.968 };
/** The share of the crunch's lights that is up at `f`, 0 to 1, when the crunch begins at `full`. */
export const risenAt = (f: number, full: number): number => Math.min(1, Math.max(0, (f - ENDS.rise) / (full - ENDS.rise))) ** ENDS.slow;

/** A thing's lead: never from before the turn, so nothing dims while the universe still spreads. */
const leadOf = (date: number, lead: number): number => Math.min(lead, date - WIDTH.turn);

/** When each galaxy the edge takes begins to go, and when nothing of it is left (what a hole takes: Infinity and -Infinity). */
export type Band = { from: Float32Array; until: Float32Array };
const BANDS = new WeakMap<Cycle, Band | null>();
/** A cut of THE BLOCK filled anew (`block-cut.ts`): its band is worked out again. */
export const forgetBand = (cycle: Cycle): void => void BANDS.delete(cycle);
/** The band of a cycle's galaxies at `f`, or null: there is none now. */
export function bandAt(cycle: Cycle, f: number): Band | null {
  if (!(f > WIDTH.turn) || f >= STILL_FROM) return null;
  let band = BANDS.get(cycle);
  if (band !== undefined) return band;
  band = null;
  const { by, swallow, matter } = cycle;
  // (THE DRAWING OUT has a band of its own: `mass-draw.ts`.)
  if (!massFrom(cycle.n) && by.includes(BY_EDGE)) {
    const { kind } = placesOf(cycle);
    band = { from: new Float32Array(matter.n).fill(Infinity), until: new Float32Array(matter.n).fill(-Infinity) };
    for (let i = 0; i < matter.n; i += 1) if (by[i] === BY_EDGE) {
      band.from[i] = swallow[i] - leadOf(swallow[i], (centreFrom(cycle.n) ? BAND.centre : BAND.lead) * BAND.kind[KIND_IDS[kind[patchIndexOf(matter.qx[i], matter.qy[i])]]]);
      band.until[i] = swallow[i] + BAND.after;
    }
  }
  BANDS.set(cycle, band);
  return band;
}

/** How a galaxy in the band stands: `shown` 1 to 0 over its lead; `light`, of its own; `left`, of the grains it is drawn with (1 to its date, then down to none). */
export type Going = { shown: number; light: number; left: number };
const WHOLE: Going = { shown: 1, light: 1, left: 1 };
export function goingOf(cycle: Cycle, band: Band | null, i: number, f: number): Going {
  if (band === null || !(f > band.from[i])) return WHOLE;
  const date = cycle.swallow[i];
  const shown = shownAt(date, date - band.from[i], f);
  const left = shownAt(band.until[i], band.until[i] - date, f);
  return { shown, light: (GOING.light + (1 - GOING.light) * shown) * left, left };
}

/** How far a galaxy has turned to the coast and been drawn out, 0 to 1; how many times as long it is; the coast's lean there (0 to a half turn, as an oval's); and its light, for what is mixed with white. */
export type Stroke = { out: number; long: number; lean: number; light: number };
export function strokeOf(cycle: Cycle & HolePlaces, x: number, y: number, { shown, light }: Going): Stroke {
  const out = ease(1 - shown);
  const [cx, cy] = coastWay(drawnIn(cycle).coast, x, y);
  const lean = Math.atan2(cy, cx);
  return { out, long: 1 + (GOING.long - 1) * out, lean: lean < 0 ? lean + Math.PI : lean, light };
}

/** How much of dust dot `i` counts at `f`: less and less as the edge comes, so the dust has no cut along it. */
export const dustShown = (cycle: Cycle, i: number, f: number): number =>
  !massFrom(cycle.n) && cycle.gooBy[i] === BY_EDGE && f > WIDTH.turn ? shownAt(cycle.gooSwallow[i], leadOf(cycle.gooSwallow[i], centreFrom(cycle.n) ? BAND.centre : BAND.lead), f) : 1;

/** A hole's disc across the map, half of it, by its mass, while space is at its first width. */
export const discAcross = (mass: number): number => (0.8 + 1.1 * Math.sqrt(mass)) / 512; /* REAL A6 A7 */

/** The most a disc may take of the screen's height (DEPTH: a black screen is a dead end), reached slowly from `DISC.from`. */
export const DISC = { from: 0.25, most: 0.36, soft: 0.2 };

/**
 * A black hole's disc, in cells, from its mass, at this view (the same size on any screen). With the screen's height `h`, past
 * a quarter of it the disc keeps growing but eases toward 0.36 of it and never passes: it is the drawn disc, and what is
 * pointed at and what the dive reaches for follow it.
 */
export function discOf(mass: number, s: number, h = 0): number {
  const raw = discAcross(mass) * s;
  if (!(h > 0)) return raw;
  const top = DISC.from * h;
  if (raw <= top) return raw;
  return top + (DISC.most - DISC.from) * h * (1 - Math.exp(-(raw - top) / (DISC.soft * h)));
}

/**
 * When each hole of a cycle goes from the picture: as the edge reaches it. Never the heaviest, whose dark it is; nor its twin, a hole that
 * ends within their two discs of it: that is drawn with it. Null: none goes. (By patches, so the same at every DETAIL: the galaxies are
 * 15 in 100 of what a hole takes.)
 */
const GOES = new WeakMap<Cycle, Float32Array | null>();
export function goesOf(cycle: Cycle & HolePlaces): Float32Array | null {
  let goes = GOES.get(cycle);
  if (goes !== undefined) return goes;
  goes = null;
  const { drawn, owner, unit } = patchRailsOf(cycle);
  if (drawn !== null) {
    const { coast, heaviest } = drawn;
    const mass = Float64Array.from(cycle.holes, (hole) => hole.mass0);
    for (const h of owner) mass[h] += unit / 0.15;
    // (THE DRAWING OUT: every hole goes into the edge; none is its own.)
    goes = heaviest < 0 ? drawn.joins.slice() : drawn.joins.map((at, h) => {
      const away = apart(coast.x[h], coast.y[h], coast.x[heaviest], coast.y[heaviest]);
      return away <= discAcross(mass[h]) + discAcross(mass[heaviest]) ? Infinity : at;
    });
  }
  GOES.set(cycle, goes);
  return goes;
}

/** How much of what is left is still to be seen at `f`, 1 to 0: it goes between the last galaxy's end and POINT B, and is back at `ENDS.rise`, for the crunch's picture. Always 1 in a cycle that is not drawn in. */
export function leftAt(cycle: Cycle & HolePlaces, f: number): number {
  if (f < LAST_SWALLOW || f >= ENDS.rise || goesOf(cycle) === null) return 1;
  return 1 - ease((f - LAST_SWALLOW) / (STILL_FROM - LAST_SWALLOW));
}
/** Whether nothing at all is to be seen: from POINT B until the lights rise. */
export const blackAt = (cycle: Cycle & HolePlaces, f: number): boolean => leftAt(cycle, f) === 0;

/** How much of hole `k` is drawn at `f`, 1 to 0: all of it until the edge is there; the heaviest and its twins go last, with `leftAt`. */
export function holeThere(cycle: Cycle & HolePlaces, f: number, k: number): number {
  if (!(f > WIDTH.turn) || f >= ENDS.rise) return 1;
  const goes = goesOf(cycle);
  if (goes === null) return 1;
  // (One the edge reached at the very last is let go by the same end.)
  const left = leftAt(cycle, f);
  return f < goes[k] ? left : Math.min(left, Math.max(0, 1 - (f - goes[k]) / JOINED.fade));
}
