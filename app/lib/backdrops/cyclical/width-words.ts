import { RESCALE_FROM, SPREAD_TO, STILL_FROM } from './cycle';
import { FLIGHT_TO, measuresAt, NO_MEASURE, spreadAt, WIDTH, widthAt } from './cosmology';

/**
 * GL6 words: the universe's true width, said in the corner readout's style (GALAXY-LIFE section 6.2, OUT AND BACK). Pure: no
 * clock, no random, nothing kept, nothing drawn; reads `widthAt` (1 at POINT B) and says it in light-years.
 *
 * The phases of the width, by share `f` of the cycle:
 *   0 to SPREAD_TO (0.08)        THE SPREAD       the new universe races out from a light-year to 1/16 of its size with the flight
 *                                                 out (to f 0.004), then grows to its POINT B size
 *   to WIDEST's near end (0.58)  SPREADING OUT    still widening, up to THE TURN
 *   0.58 to 0.62 (0.6 +- 0.02)   AT ITS WIDEST    within 0.02 of THE TURN, both ends in
 *   after 0.62 to STILL_FROM     DRAWING IN       coming back to its POINT B size
 *   STILL_FROM to RESCALE_FROM   POINT B          held
 *   RESCALE_FROM to 1            THE SHRINK       the zoom into the next cycle
 * The words change at those f's and nowhere else.
 *
 * Size: `POINT_B_LY` is the width AT POINT B, 31 billion light-years (the thinker's number, COSMOLOGY / GALAXY-LIFE 6.2);
 * widest it is `WIDTH.widest` times that, 93 billion: the whole that one can see. NOTE: `map-width.ts`'s `mapLy()` is the map's
 * width at its widest: that much too, or with the web on a piece of it; the two are different numbers and this file keeps its own.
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

/**
 * The universe's width in light-years at share `f` (never NaN: a share that is not a number reads as 0). Through the flight out
 * it races from one light-year, by equal ratios, to where `widthAt` has it as the flight ends: the figure only (`widthAt` itself,
 * which the mergers read, is as it was). The light-year is only there to make the race readable: no claim.
 */
export function widthLy(f: number): number {
  const g = clamp01(f);
  return g < FLIGHT_TO ? (POINT_B_LY * widthAt(FLIGHT_TO)) ** (g / FLIGHT_TO) : POINT_B_LY * widthAt(g);
}

/**
 * What the sky's cosmos distances (`view-ly`, `home-ly`) are multiplied by to be measured as WIDTH is: they come on a map that is
 * always as wide as at THE TURN (`mapLy`), with the galaxies' drawn spread (`spreadAt`) left out of the view and put into the distance.
 * The map is the same share of WIDTH at every moment, so it widens and draws in as WIDTH does.
 */
export function trueShare(f: number): number {
  const g = clamp01(f);
  return widthLy(g) / (POINT_B_LY * WIDTH.widest * spreadAt(g));
}

/**
 * What a distance between galaxies is multiplied by to be measured at the moment, as WIDTH is: it comes on the map at its
 * widest (`near-galaxy-ly`, the hover's), and everything in the map is as much nearer as the map is smaller.
 */
export const distanceShare = (f: number): number => widthLy(f) / (POINT_B_LY * WIDTH.widest);

/** `61 BILLION`, `4.0 MILLION`, `26,000`: whole from 10 up, one decimal under; two figures under a million (as `readout.ts`'s `lyWords`). */
export function widthFigure(ly: number): string {
  const one = (n: number): string => (n >= 9.95 ? String(Math.round(n)) : n.toFixed(1));
  if (ly >= 1e9) return `${one(ly / 1e9)} BILLION`;
  if (ly >= 999_500) return `${one(ly / 1e6)} MILLION`;
  const step = ly < 1000 ? 1 : 10 ** (Math.floor(Math.log10(ly)) - 1);
  return (Math.round(ly / step) * step).toLocaleString('en-US');
}

/** The corner line with no view to say (`viewWidthLine`): `WIDTH 61 BILLION LIGHT-YEARS · SPREADING OUT`; `WIDTH —` where there is nothing to measure against (`measuresAt`). */
export function widthLine(f: number): string {
  if (!measuresAt(clamp01(f)).size) return `WIDTH ${NO_MEASURE}`;
  const figure = widthFigure(widthLy(f));
  return `WIDTH ${figure} LIGHT-YEAR${figure === '1' ? '' : 'S'} · ${widthWord(f)}`;
}

/**
 * The corner's one line for how much of the universe is in view (`viewLy`: the `view-ly` reading), so no two widths stand on the
 * screen unexplained: `IN VIEW 2.0 OF 93 BILLION LIGHT-YEARS · AT ITS WIDEST` with the whole map on the screen, `IN VIEW 14 MILLION OF
 * 93 BILLION LIGHT-YEARS · ...` close in, and `ALL 31 BILLION LIGHT-YEARS IN VIEW · POINT B` for a view as wide as all there is (the map
 * never is). Never more in view than there is.
 */
const ALL_FROM = 0.985;
export function viewWidthLine(f: number, viewLy: number): string {
  if (!measuresAt(clamp01(f)).size) return widthLine(f);
  const all = widthFigure(widthLy(f));
  const seen = Math.min(widthLy(f), viewLy * trueShare(f));
  // (WHOLE's box is a cell out at most.)
  const view = seen >= ALL_FROM * widthLy(f) ? all : widthFigure(seen);
  const units = `LIGHT-YEAR${all === '1' ? '' : 'S'}`;
  if (view === all) return `ALL ${all} ${units} IN VIEW · ${widthWord(f)}`;
  const [figure, unit] = view.split(' ');
  return `IN VIEW ${unit === all.split(' ')[1] ? figure : view} OF ${all} ${units} · ${widthWord(f)}`;
}

export { WIDTH };
