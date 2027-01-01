import type { ClothIndex } from './cloth-file';
import type { ClothView } from './cloth-hand';

/**
 * THE APPROACH, the laws the card and the kernel share: the film's own (its maker is Temp/WAY-IN/fall.py and look.py), so that both
 * draw its picture. One unit: W, the picture's width at what one goes to.
 */
/** The nearest and the farthest that is drawn; light is full from twice `NEAREST` on. */
export const NEAREST = 0.4;
export const FARTHEST = 12;
/** Steps of distance that cover one another: the first, how much farther each, how many. */
export const FIRST = 0.08;
export const EVERY = 1.09;
export const STEPS = 60;
/** From which depth to which a finer cloth's dots glide from their places in the coarser one to their own, by level. */
export const COMES: Readonly<Record<number, [number, number]>> = { 2: [1, 1.5], 3: [2, 2.5], 4: [2.5, 3], 5: [4, 4.5] };
export const SWAP = 0.04;
/** A dot stands for so many layers at most; a layer's thickness. */
export const DEEP = 8;
export const THICK = 0.6;
/** Galaxies may be so many times brighter for being near. */
export const SHINE = 8;
/** What is fainter than this behind what lies before it is left out. */
export const HIDDEN = 2e-5;

/** The film's fineness is .75 of a cell from dot to dot; half of it is its picture all but the same, a quarter is for the eye in motion. */
export const HALF = 1.5;
export const QUARTER = 3;

const row = (a: readonly number[], depth: number): number => { const d = Math.min(4, Math.max(1, depth)); const i = Math.min(4, Math.floor(d)); return a[i] + (a[i + 1] - a[i]) * (d - i); };
const THIN = [0, -2.5, -3, -3.7, -4.4, -5];
const DENSE = [0, 5.6, 5.7, 8.1, 8.6, 8.1];
const GLOW = [0, 1, 1, 1, 0.75, 0.42];
const COLD = [0, -12, -12, -12.5, -12.5, -12.5];
const HOT = [0, -7.4, -8.3, -8.5, -9.9, -9.9];
/** thin, dense, how bright at most, cold, hot: the ink's scale at a depth. */
export const inkScale = (ink: number): [number, number, number, number, number] => [row(THIN, ink), row(DENSE, ink), row(GLOW, ink) ** 0.625, row(COLD, ink), row(HOT, ink)];

const mix = (a: number[], b: number[], t: number) => a.map((v, c) => v + (b[c] - v) * t);
const ROYAL = [29, 60, 166];
const ORCHID = [177, 73, 170];
const ROSE = [255, 92, 122];
const AMBER = [255, 147, 104];
const GOLD = [255, 240, 0];
const PALE = [250, 248, 242];
const BLUE = [126, 166, 255];
export const SCALE = [mix(ROYAL, ORCHID, 0.4), mix(ROYAL, ORCHID, 0.72), mix(ORCHID, ROSE, 0.18), mix(ORCHID, ROSE, 0.7), mix(ROSE, AMBER, 0.65), GOLD, PALE];
export const STAR_INKS = [BLUE, PALE, AMBER, ROSE];
export const GROUND = [3, 7, 5];
export const TONES = 20;
export const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);

/** The bright ground about a cell: three running means over the squares (nine a cell), read at the middle square. By cells from the middle. */
export function aboutWeights(cells: number): number[] {
  const reach = Math.round(cells * 3 * 0.0045);
  let w = [1, 1, 1];
  for (let n = 0; n < 3; n += 1) { const o = new Array<number>(w.length + 2 * reach).fill(0); w.forEach((v, i) => { for (let k = 0; k <= 2 * reach; k += 1) o[i + k] += v / (2 * reach + 1); }); w = o; }
  // (w[m]: how much the square m - middle away gives, already summed over a cell's three.)
  const mid = (w.length - 1) / 2;
  const out: number[] = [];
  for (let c = 0; c * 3 <= mid; c += 1) out.push(w[mid + c * 3]);
  return out;
}

/** What the drawers ask of a level, ready in the units of one view. */
export type LevelNow = { k: number; rows: number; cols: number; gap: number; comes: [number, number]; next: number; holeX: number; holeY: number; weight: number };
export function levelsNow(index: ClothIndex, view: ClothView, squares: number): LevelNow[] {
  return index.levels.map((l) => ({
    k: l.k, rows: l.rows, cols: l.cols, gap: l.gap, comes: COMES[l.k] ?? [-9, -8], next: l.hole ? COMES[l.k + 1][0] : 99,
    holeX: l.hole?.[0] ?? 0, holeY: l.hole?.[1] ?? 0, weight: ((l.gap / view.wide) * squares) ** 2,
  }));
}
export const depthOf = (view: ClothView): number => 1 - Math.log(view.wide) / Math.log(4);
