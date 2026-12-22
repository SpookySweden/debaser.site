import { STILL_FROM } from './cycle';
import { WIDTH, widthAt } from './cosmology';
import { FALL as FALL_IN, H, LAST_SWALLOW, W, patchRailsOf, patchesAt, type Cycle, type HolePlaces } from './rails';

/**
 * THE DRAWING IN (docs/lanes/drawing-in-law/BRIEF.md, D1): when each galaxy is taken once the universe has stopped spreading. As
 * every distance shrinks everything falls sooner, and one dark edge spreads from the heaviest hole until nothing is left outside.
 * Two dates for a galaxy, and the earlier holds: its own hole's (the rails' `share` of the way, read on a clock that runs faster
 * as the universe narrows) and the edge's. A date is a share of the cycle, as everywhere on the rails.
 *
 * SWITCHED OFF: nothing on the site calls this yet, and the rails keep their own dates. Pure: no clock, no random, nothing drawn.
 * Everything here ends by `LAST_SWALLOW`, so POINT B, the crunch and the opening know nothing of it.
 *
 * NOTHING IS READ AS THIS FILE LOADS: once the rails call it, it loads while they are still half made (they import each other), and
 * a size read then is `undefined`: every date came out empty in the first film. So the sizes are asked for when they are needed.
 */

/** How strongly a fall hurries as the width shrinks: the clock runs at `widthAt ^ -power`. 0: an even clock. */
export const FALL = { power: 1.5 };
/** Where the clock starts: before anything falls (a hole's first take is after f 0.2). */
const CLOCK_FROM = 0.1;
const CLOCK_STEPS = 4000;
/** How far the edge has to go (`FAR` in the brief, 0.612): half the diagonal of the map with a depth of `H`, so no date moves when the map gets one. The flat map's own far corner (0.559) is reached a little sooner. */
export const farOf = (): number => Math.hypot(W / 2, H / 2, H / 2);

/** The clock and its inverse, each at even steps; made on the first question, and again only if `FALL.power` is changed. */
let on: Float64Array | null = null;
let back = new Float64Array(0);
let madeFor = NaN;
function clock(): Float64Array {
  if (on !== null && madeFor === FALL.power) return on;
  const step = (STILL_FROM - CLOCK_FROM) / CLOCK_STEPS;
  const sums = new Float64Array(CLOCK_STEPS + 1);
  for (let k = 0; k < CLOCK_STEPS; k += 1) sums[k + 1] = sums[k] + step * widthAt(CLOCK_FROM + (k + 0.5) * step) ** -FALL.power;
  const most = sums[CLOCK_STEPS];
  back = new Float64Array(CLOCK_STEPS + 1);
  for (let j = 0, k = 0; j <= CLOCK_STEPS; j += 1) {
    const v = (most * j) / CLOCK_STEPS;
    while (k < CLOCK_STEPS - 1 && sums[k + 1] < v) k += 1;
    back[j] = CLOCK_FROM + (k + Math.min(1, (v - sums[k]) / (sums[k + 1] - sums[k]))) * step;
  }
  on = sums;
  madeFor = FALL.power;
  return sums;
}

/** A table of even steps read at `u` (0 to 1 along it), straight between two steps. */
function readAt(table: Float64Array, u: number): number {
  const x = Math.min(1, Math.max(0, u)) * CLOCK_STEPS;
  const k = Math.min(CLOCK_STEPS - 1, Math.floor(x));
  return table[k] + (table[k + 1] - table[k]) * (x - k);
}

/** How much falling time has passed by `f` (0 at `CLOCK_FROM`, held from POINT B on). Always rising between. */
export const clockAt = (f: number): number => readAt(clock(), (f - CLOCK_FROM) / (STILL_FROM - CLOCK_FROM));
/** The share of the cycle at which the clock says `v`. */
export function clockBack(v: number): number {
  const most = clock()[CLOCK_STEPS];
  return readAt(back, v / most);
}

/** `share` of the way from `start` to the last swallow, on the falling clock: what stands for the rails' `start + (LAST_SWALLOW - start) * share`. */
export function byClock(start: number, share: number): number {
  const from = clockAt(start);
  return clockBack(from + (clockAt(LAST_SWALLOW) - from) * share);
}

/** How far a hole reaches: the holes' mean spacing. Anything this far or farther has no hole's date, only the edge's. */
export const reachOf = (holes: number): number => Math.sqrt((W * H) / Math.max(1, holes));

/** When the edge has come `d` from the heaviest hole: it sets out at the turn, where the universe is widest. */
export const edgeDate = (d: number): number => byClock(WIDTH.turn, Math.min(1, d / farOf()));
/** How far the dark reaches at `f`: 0 to the turn, `farOf()` from the last swallow on. */
export function edgeAt(f: number): number {
  if (f <= WIDTH.turn) return 0;
  if (f >= LAST_SWALLOW) return farOf();
  const from = clockAt(WIDTH.turn);
  return (farOf() * (clockAt(f) - from)) / (clockAt(LAST_SWALLOW) - from);
}

/** The hole that weighs most when all is taken, by the galaxies' patches alone, so the same at every DETAIL; -1 with no holes. */
export function heaviestOf(cycle: Cycle & HolePlaces): number {
  const rails = patchRailsOf(cycle);
  const weight = Float64Array.from(cycle.holes, (hole) => hole.mass0);
  if (weight.length > 0) for (let i = 0; i < rails.n; i += 1) weight[rails.owner[i]] += rails.unit;
  let best = -1;
  for (let h = 0; h < weight.length; h += 1) if (best < 0 || weight[h] > weight[best]) best = h;
  return best;
}

/** The shortest way round between two places. */
export function apart(ax: number, ay: number, bx: number, by: number): number {
  const dx = ax - bx;
  const dy = ay - by;
  return Math.hypot(dx - W * Math.round(dx / W), dy - H * Math.round(dy / H));
}

export const BY_HOLE = 0;
export const BY_EDGE = 1;
/** Every galaxy's date (by patch, as `patchRailsOf` numbers them), which law gave it, and when each hole joins the heaviest (its own: Infinity). */
export type DrawnIn = { heaviest: number; date: Float32Array; by: Uint8Array; joins: Float32Array };

/** Kept by the cycle's ripples, for the `FALL.power` it was worked out with. */
const KEPT = new WeakMap<Float64Array, { power: number; drawn: DrawnIn }>();

export function drawnIn(cycle: Cycle & HolePlaces): DrawnIn {
  const kept = KEPT.get(cycle.ripples);
  if (kept !== undefined && kept.power === FALL.power) return kept.drawn;
  const rails = patchRailsOf(cycle);
  const { holes } = cycle;
  const heaviest = heaviestOf(cycle);
  const out: DrawnIn = { heaviest, date: new Float32Array(rails.n).fill(Infinity), by: new Uint8Array(rails.n), joins: new Float32Array(holes.length).fill(Infinity) };
  KEPT.set(cycle.ripples, { power: FALL.power, drawn: out });
  if (heaviest < 0) return out;
  // Where everything would end with nothing taken: the places the rails pick a galaxy's hole by.
  const end = patchesAt(cycle, { ...rails, swallow: new Float32Array(rails.n).fill(Infinity) }, STILL_FROM);
  const fromHeaviest = (x: number, y: number): number => edgeDate(apart(x, y, end.holeX[heaviest], end.holeY[heaviest]));
  const reach = reachOf(holes.length);
  for (let i = 0; i < rails.n; i += 1) {
    const h = rails.owner[i];
    const edge = fromHeaviest(end.x[i], end.y[i]);
    let own = Infinity;
    if (apart(end.x[i], end.y[i], end.holeX[h], end.holeY[h]) < reach) {
      // The rails' own share of the way, read back from their date.
      const start = Math.max(0, holes[h].fall + FALL_IN);
      own = byClock(start, (rails.swallow[i] - start) / (LAST_SWALLOW - start));
    }
    out.date[i] = Math.min(own, edge);
    out.by[i] = edge < own ? BY_EDGE : BY_HOLE;
  }
  for (let h = 0; h < holes.length; h += 1) if (h !== heaviest) out.joins[h] = fromHeaviest(end.holeX[h], end.holeY[h]);
  return out;
}

/** The drawing in's moments: the first other hole joins the heaviest, half of the galaxies are inside, 97 in 100 are. Infinity: never. */
export type Moments = { firstJoin: number; half: number; most: number };
export function momentsOf(cycle: Cycle & HolePlaces): Moments {
  const { date, joins } = drawnIn(cycle);
  const sorted = date.slice().sort();
  const by = (share: number): number => sorted[Math.ceil(share * sorted.length) - 1];
  return { firstJoin: joins.reduce((least, at) => Math.min(least, at), Infinity), half: by(0.5), most: by(0.97) };
}
