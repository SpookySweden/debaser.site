/**
 * Luke's cyclical cosmology as CYCLICAL OMEGA's map and clock (C1 of `thinkers/OMEGA-STRUCTURE/COSMOLOGY.md`; Luke, 2026-12-12:
 * "follow the cosmology i layed out in how exactly they function", and to the box: "Slow opening", "Your diagram's").
 *
 * THE ACTS: the cycle cut by what happens in it, his five phases among OMEGA's own. `cycle.ts`'s `PHASES` are not these and are
 * not touched (other code reads their ids).
 * THE CLOCK: the universe's age runs slow through the opening and lets go at dawn. From the bounce to the first sun (f 0 to
 * 0.25) it covers his first 50 million years; from there on it is OMEGA's own, a cycle's worth of `YEARS_PER_CYCLE`, so every
 * "years in" a sun or galaxy reads (`fate.ts`, all at or after `IGNITE.from` 0.25) is as it was. It stops at POINT B.
 *
 * Pure: nothing is kept, nothing is drawn. Nothing reads it a frame yet (the naming line, C2, waits on Luke's look at the
 * pictures).
 */
import { STILL_FROM } from './cycle';
import { YEARS_PER_CYCLE } from './fate';

export type ActId = 'bounce' | 'infant' | 'dispersal' | 'dark-ages' | 'phase-lock' | 'dawn' | 'event-horizon' | 'point-b' | 'shrink' | 'pinch';
/** `line`: what is said as it begins (C2 shows it). */
export type Act = { id: ActId; from: number; name: string; line: string };

/** The acts in order, each from its `from` to the next one's, covering the cycle. */
export const ACTS: readonly Act[] = [
  { id: 'bounce', from: 0, name: 'THE BIG BOUNCE', line: 'THE BIG BOUNCE: EVERY HOLE COMES THROUGH WHOLE' },
  { id: 'infant', from: 0.004, name: 'INFANT UNIVERSE', line: 'INFANT UNIVERSE: THE OLD HOLES ARE THE DARK MATTER' },
  { id: 'dispersal', from: 0.02, name: 'DISPERSAL', line: 'DISPERSAL: THE HOLES DISSOLVE' },
  { id: 'dark-ages', from: 0.08, name: 'THE DARK AGES', line: "THE DARK AGES: GAS FALLS INTO THE GOO'S OLD GROOVES" },
  { id: 'phase-lock', from: 0.2, name: 'PHASE-LOCK', line: 'PHASE-LOCK: THE GOO SETS AT THE OLD SCARS' },
  { id: 'dawn', from: 0.25, name: 'COSMIC DAWN', line: 'COSMIC DAWN: THE FIRST SUNS LIGHT. FRICTION BEGINS' },
  { id: 'event-horizon', from: 0.6, name: 'EVENT HORIZON', line: 'EVENT HORIZON: THE HOLES WRITE IT ALL DOWN' },
  { id: 'point-b', from: 0.85, name: 'POINT B', line: 'POINT B: ONLY THE HOLES ARE LEFT. NOTHING LEAKS' },
  { id: 'shrink', from: 0.92, name: 'THAT IS THIS AND THIS IS THAT', line: 'THAT IS THIS AND THIS IS THAT: THE OLD UNIVERSE SHRINKS TO DUST' },
  { id: 'pinch', from: 0.978, name: 'THE PINCH', line: 'THE PINCH: EVERY HOLE FALLS TO ONE POINT' },
];

/** The act at share `f` of the cycle. */
export function actAt(f: number): Act {
  let at = ACTS[0];
  for (const act of ACTS) if (f >= act.from) at = act;
  return at;
}

/** The slow clock's anchors: share of the cycle, age in years. Straight to the first, then by equal ratios between each two. */
export const AGES: readonly (readonly [number, number])[] = [
  [0, 0],
  [0.02, 1_000],
  [0.08, 380_000],
  [0.2, 10e6],
  [0.25, 50e6],
];
const DAWN = AGES[AGES.length - 1];

/** The universe's age at share `f`, in years: never falls; held from POINT B on. */
export function yearsAt(f: number): number {
  const g = Math.min(Math.max(f, 0), STILL_FROM);
  if (g >= DAWN[0]) return DAWN[1] + (g - DAWN[0]) * YEARS_PER_CYCLE;
  if (g <= AGES[1][0]) return (g / AGES[1][0]) * AGES[1][1];
  for (let k = 1; k < AGES.length - 1; k += 1) {
    const [fa, ya] = AGES[k];
    const [fb, yb] = AGES[k + 1];
    if (g <= fb) return ya * (yb / ya) ** ((g - fa) / (fb - fa));
  }
  return DAWN[1];
}

/** The share of the cycle at which the universe is `years` old (the first, where the clock stands still at POINT B). */
export function fOfYears(years: number): number {
  if (years <= 0) return 0;
  if (years >= DAWN[1]) return Math.min(STILL_FROM, DAWN[0] + (years - DAWN[1]) / YEARS_PER_CYCLE);
  if (years <= AGES[1][1]) return (years / AGES[1][1]) * AGES[1][0];
  for (let k = 1; k < AGES.length - 1; k += 1) {
    const [fa, ya] = AGES[k];
    const [fb, yb] = AGES[k + 1];
    if (years <= yb) return fa + ((fb - fa) * Math.log(years / ya)) / Math.log(yb / ya);
  }
  return DAWN[0];
}

/** Years a whole share of the cycle at `f` (the slope of `yearsAt`): 0 from POINT B on. */
export function rateAt(f: number): number {
  if (f >= STILL_FROM) return 0;
  if (f >= DAWN[0]) return YEARS_PER_CYCLE;
  if (f < AGES[1][0]) return AGES[1][1] / AGES[1][0];
  return yearsAt(f) * slopeOf(f);
}
/** The log-slope of the stretch `f` lies in. */
function slopeOf(f: number): number {
  for (let k = 1; k < AGES.length - 1; k += 1) {
    const [fa, ya] = AGES[k];
    const [fb, yb] = AGES[k + 1];
    if (f < fb) return Math.log(yb / ya) / (fb - fa);
  }
  return 0;
}
