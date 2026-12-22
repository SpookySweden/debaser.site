import { RESCALE_FROM, SPREAD_TO, STILL_FROM } from './cycle';
import { measuresAt, NO_MEASURE, spreadAt, WIDTH, widthAt } from './cosmology';

/**
 * GL6 words: the universe's true width, said in the corner readout's style (GALAXY-LIFE section 6.2, OUT AND BACK). Pure: no
 * clock, no random, nothing kept, nothing drawn; reads `widthAt` (1 at POINT B) and says it in light-years.
 *
 * The phases of the width, by share `f` of the cycle:
 *   0 to SPREAD_TO (0.08)        THE SPREAD       the new universe grows out from 1/16 of its size
 *   to WIDEST's near end (0.58)  SPREADING OUT    still widening, up to THE TURN
 *   0.58 to 0.62 (0.6 +- 0.02)   AT ITS WIDEST    within 0.02 of THE TURN, both ends in
 *   after 0.62 to STILL_FROM     DRAWING IN       coming back to its POINT B size
 *   STILL_FROM to RESCALE_FROM   POINT B          held
 *   RESCALE_FROM to 1            THE SHRINK       the zoom into the next cycle
 * The words change at those f's and nowhere else.
 *
 * Size: `POINT_B_LY` is the width AT POINT B, 31 billion light-years (the thinker's number, COSMOLOGY / GALAXY-LIFE 6.2);
 * widest it is `WIDTH.widest` times that, 93 billion. NOTE: `sim.ts`'s `UNIVERSE_LY` (93e9) is the box's size, the widest
 * the universe gets; the two are different numbers and this file keeps its own.
 */
export const POINT_B_LY = 31e9;

/** Within this of THE TURN the universe is "AT ITS WIDEST" (Luke's spec: +-0.02 of 0.6). */
export const WIDEST_HALF = 0.02;
const WIDEST_FROM = 0.58;
const WIDEST_TO = 0.62;

export type WidthWord = 'THE SPREAD' | 'SPREADING OUT' | 'AT ITS WIDEST' | 'DRAWING IN' | 'POINT B' | 'THE SHRINK';

const clamp01 = (f: number): number => (Number.isFinite(f) ? Math.min(1, Math.max(0, f)) : 0);

/** The width's phase in words at share `f` of the cycle. */
export function widthWord(f: number): WidthWord {
  const g = clamp01(f);
  if (g < SPREAD_TO) return 'THE SPREAD';
  if (g < WIDEST_FROM) return 'SPREADING OUT';
  if (g <= WIDEST_TO) return 'AT ITS WIDEST';
  if (g < STILL_FROM) return 'DRAWING IN';
  if (g < RESCALE_FROM) return 'POINT B';
  return 'THE SHRINK';
}

/** The universe's width in light-years at share `f` (never NaN: a share that is not a number reads as 0). */
export function widthLy(f: number): number {
  return POINT_B_LY * widthAt(clamp01(f));
}

/**
 * What the sky's cosmos distances (`view-ly`, `home-ly`) are multiplied by to be measured as WIDTH is: they come on a box that is
 * always as wide as at THE TURN, with the galaxies' drawn spread (`spreadAt`) left out of the view and put into the distance; the
 * box's true width is `widthLy`. So the whole universe on the screen reads the same as WIDTH.
 */
export function trueShare(f: number): number {
  const g = clamp01(f);
  return widthAt(g) / (WIDTH.widest * spreadAt(g));
}

/** `61 BILLION`: whole billions from 10 up, one decimal under (the spread starts at about 1.9). */
export function billions(ly: number): string {
  const b = ly / 1e9;
  return `${b >= 9.95 ? String(Math.round(b)) : b.toFixed(1)} BILLION`;
}

/** The corner line: `WIDTH 61 BILLION LIGHT-YEARS · SPREADING OUT`; `WIDTH —` where there is nothing to measure against (`measuresAt`). */
export function widthLine(f: number): string {
  if (!measuresAt(clamp01(f)).size) return `WIDTH ${NO_MEASURE}`;
  return `WIDTH ${billions(widthLy(f))} LIGHT-YEARS · ${widthWord(f)}`;
}

export { WIDTH };
