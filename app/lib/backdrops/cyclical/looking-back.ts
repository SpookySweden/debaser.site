/**
 * LOOK BACK: LIGHT TAKES TIME. A thing `off` light-years away is seen at share `f` of the cycle as it was at `thenOf(f, off)`, when the light that arrives now set off. Nothing has to be remembered: the universe is a sum of its
 * seed and the hour, so its earlier state is asked for like this one.
 *
 * THE LAW. Light always goes one light-year a year, but the way grows while it goes. So its road is counted in the measure of today: `road` is the sum of (years / size of space then), from when the fog cleared (380,000 years:
 * light never got through before). What arrives now from `off` left when `road` was shorter by `off`. How red it comes: the size of space now against then (`redOf`; 1: not at all, under 1: bluer).
 *
 * WHOSE SIZE (`sizeAt`, 1 today): the measured spreading up to today, which is the corner's own temperature of the sky read backwards (`sky-temperature.ts`); from today it slows evenly and stands still at THE TURN; from there it
 * draws in by the share `widthAt` has. `widthAt` itself is how the MAP is drawn: by it space has only grown 2.6 times since the fog, and nothing would be old or red.
 *
 * BEHIND THE MAP (`behindOf`): the far specks the night sky always had (`starfieldplus/nightsky.ts` `smallOf`: the same directions, so none moves), and to each two things dealt: how far off it stands, spread as in a deep
 * photograph, and a life borrowed from one of the map's own galaxies. So how many shine, and how old they look, comes out of the universe itself.
 *
 * PURE: no clock; kept are one table and the last deal.
 */
import { fOfYears, WIDTH, widthAt, yearsAt } from './cosmology';
import { STILL_FROM } from './cycle';
import { patchRailsOf, type Ripples } from './rails';
import { SKY_NOW_K, skyKelvinAtYears } from './sky-temperature';
import { SMALL } from '../starfieldplus/nightsky';
import { seeded } from '../starfieldplus/universe';

/** When the fog has cleared, in years: no light is older. */
export const CLEARED_YEARS = 380_000;
/** How fast space spreads today, a year (67.66 km/s for each 3.26 million light-years, as `sky-temperature.ts` has it). */
const HUBBLE = 67.66 / 977.79222e9;
const measured = (years: number): number => SKY_NOW_K / skyKelvinAtYears(years);
const TURN_YEARS = yearsAt(WIDTH.turn);
/** The age at which the measured size is 1: today (23:12 of an hour's cycle). */
export const TODAY_YEARS = ((): number => {
  let [lo, hi] = [5e9, 20e9];
  for (let k = 0; k < 50; k += 1) {
    const mid = (lo + hi) / 2;
    if (measured(mid) < 1) lo = mid;
    else hi = mid;
  }
  return lo;
})();
/** How big space is at THE TURN: the pace of today, slowing evenly to a stand. */
const WIDEST = 1 + (HUBBLE * (TURN_YEARS - TODAY_YEARS)) / 2;
/** How big space is against today, at an age in years. */
export function sizeAt(years: number): number {
  if (years <= TODAY_YEARS) return measured(years);
  if (years <= TURN_YEARS) return WIDEST - (WIDEST - 1) * ((TURN_YEARS - years) / (TURN_YEARS - TODAY_YEARS)) ** 2;
  return (WIDEST * widthAt(fOfYears(years))) / WIDTH.widest;
}

/** The road's table: so many steps from the fog to POINT B, each the same share longer than the one before; in each, the sum taken in so many parts. */
const STEPS = 800;
const PARTS = 4;
const FROM = Math.log(CLEARED_YEARS);
const STEP = (Math.log(yearsAt(STILL_FROM)) - FROM) / STEPS;
let table: Float64Array | null = null;
function roads(): Float64Array {
  if (table !== null) return table;
  const made = new Float64Array(STEPS + 1);
  const part = STEP / PARTS;
  for (let k = 1; k <= STEPS; k += 1) {
    let sum = 0;
    for (let p = 0; p < PARTS; p += 1) {
      const years = Math.exp(FROM + (k - 1) * STEP + (p + 0.5) * part);
      sum += (years * part) / sizeAt(years);
    }
    made[k] = made[k - 1] + sum;
  }
  return (table = made);
}
/** How far light has come from the clearing of the fog to an age in years, in light-years as they lie today: how far one can see. */
export function roadAt(years: number): number {
  const made = roads();
  const at = Math.max(0, Math.min(STEPS, (Math.log(Math.max(years, CLEARED_YEARS)) - FROM) / STEP));
  const k = Math.min(STEPS - 1, Math.floor(at));
  return made[k] + (made[k + 1] - made[k]) * (at - k);
}
/** ...and back: the age at which light had come so far. */
function yearsOfRoad(road: number): number {
  const made = roads();
  let [lo, hi] = [0, STEPS];
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (made[mid] <= road) lo = mid;
    else hi = mid;
  }
  return Math.exp(FROM + STEP * (lo + (road - made[lo]) / (made[hi] - made[lo])));
}
/** The share of the cycle at which the light set off that arrives at `f` from `off` light-years away (as things stand today). None: it would be from before the fog cleared, or no fog has cleared yet. */
export function thenOf(f: number, off: number): number | null {
  const years = yearsAt(f);
  const road = roadAt(years) - off;
  return years < CLEARED_YEARS || road < 0 ? null : off <= 0 ? f : Math.min(f, fOfYears(yearsOfRoad(road)));
}
/** How far its light has been stretched on the way: 1 not at all, 2 twice as long and so redder, under 1 bluer. (And how many times slower one sees it live.) */
export const redOf = (f: number, then: number): number => sizeAt(yearsAt(f)) / sizeAt(yearsAt(then));

/* ------------------------------------------------------------------ the sky behind the map */

export const BEHIND = {
  /** Which of the night sky's dealt specks there may be: those of a rank under this. The night sky's own are the first 0.16 (`draw-behind.ts` `SMALL_SHARE`: `own`). So many more, because the map's galaxies light late and a far one is seen earlier still: of 100, 39 shine today. So today's sky is as full as it always was. */
  share: 0.36,
  own: 0.16,
  /** How far off: a deep photograph's spread of redshifts, z² exp(-(z / scale)^1.5), its middle at 1.36 (the Hubble Deep Field's faintest: arXiv astro-ph/9709166). Half stand nearer than 14 billion light-years, none farther than the last. */
  scale: 1.36 / 1.412,
  last: 24e9,
  /** The look fades with distance as the red number to this power. (Truly the light of a face falls with the fourth: a naked eye would see three or four of these in all. This is a photograph's sky.) */
  fades: 0.25,
  /** In how many parts the list is made anew, a part a picture. */
  parts: 4,
  /** From THE TURN on how many are there goes over, within a minute of the hour, to the night sky's own rule. */
  over: 1 / 60,
};
/** One of them: its direction, its rank and how bright it is among them (the night sky's own dice), how many light-years off (as of today), and whose life it lives: the patch of one of the map's galaxies. */
export type Behind = { x: number; y: number; z: number; rank: number; bright: number; off: number; patch: number };

/** How far off the `u`-th part of them is, light-years: worked out once, in 512 steps of the redshift. */
let spread: { sum: Float64Array; off: Float64Array } | null = null;
function offAt(u: number): number {
  const N = 512;
  if (spread === null) {
    const [sum, off] = [new Float64Array(N + 1), new Float64Array(N + 1)];
    const here = roadAt(TODAY_YEARS);
    // (How red the last of them is.)
    const reddest = 1 / sizeAt(yearsOfRoad(here - BEHIND.last)) - 1;
    for (let k = 1; k <= N; k += 1) {
      const z = (k * reddest) / N;
      sum[k] = sum[k - 1] + z * z * Math.exp(-((z / BEHIND.scale) ** 1.5));
      let [lo, hi] = [CLEARED_YEARS, TODAY_YEARS];
      for (let n = 0; n < 30; n += 1) {
        const mid = (lo + hi) / 2;
        if (1 / sizeAt(mid) - 1 > z) lo = mid;
        else hi = mid;
      }
      off[k] = here - roadAt(lo);
    }
    spread = { sum, off };
  }
  const want = u * spread.sum[N];
  let [lo, hi] = [0, N];
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (spread.sum[mid] <= want) lo = mid;
    else hi = mid;
  }
  return spread.off[lo] + (spread.off[hi] - spread.off[lo]) * ((want - spread.sum[lo]) / (spread.sum[hi] - spread.sum[lo]));
}

let dealt: { of: object; seed: number; list: Behind[] } | null = null;
/** The specks behind the map in the sky of the galaxy whose night sky is dealt from `seed`, in this cycle. */
export function behindOf(cycle: Ripples, seed: number): readonly Behind[] {
  if (dealt?.of === cycle.ripples && dealt.seed === seed) return dealt.list;
  const { ignite } = patchRailsOf(cycle);
  const places = seeded((seed ^ 0x3c6ef372) >>> 0);
  const deals = seeded((seed ^ 0x5be0cd19 ^ Math.imul(cycle.n + 1, 0x9e3779b1)) >>> 0);
  const list: Behind[] = [];
  for (let k = 0; k < SMALL.count; k += 1) {
    const y = places() * 2 - 1;
    const turn = places() * Math.PI * 2;
    const r = Math.sqrt(1 - y * y);
    const [rank, ink] = [places(), places()];
    if (rank >= BEHIND.share) continue;
    const off = offAt(deals());
    // (One that never lights is no galaxy to be seen.)
    let patch = Math.floor(deals() * ignite.length);
    while (!(ignite[patch] < 1)) patch = (patch + 1) % ignite.length;
    list.push({ x: r * Math.cos(turn), y, z: r * Math.sin(turn), rank, bright: 0.5 + 0.5 * ((ink * 3.7) % 1), off, patch });
  }
  dealt = { of: cycle.ripples, seed, list };
  return list;
}
