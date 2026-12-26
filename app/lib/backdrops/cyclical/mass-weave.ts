import { mix } from '../engine';
import { BY_HOLE, MASS, massFar } from './drawing-in';
import { fallsNow, stepsNow } from './mass-band';
import { c01, COPIES, luck, slide, soft, through, type Now } from './mass-holes';
import { H, W, type Cycle, type RailState } from './rails';

/**
 * THE DRAWING OUT, near by: the web keeps its THREADS. They are not made anew: the living map's own fabric as it lay at the turn (`Make.lay`, drawn by `darkmatter.ts`; the same for everybody, whenever he comes), kept for the whole map at the scale it is seen
 * at, and then READ through the law for every cell of the picture: which place of the map has fallen there. So the threads stay what they were, are drawn long with everything else, and run into the band. In the wide views the dust stays loose grains (`weaveAt`).
 */
export const WEAVE = {
  on: true,
  /** From so many times the picture's width on the map is woven, and wholly from the second on; beyond the third its fabric would be too large to keep, and by the fourth all is grains again. */
  from: 1.5, whole: 2.6, to: 4.6, gone: 6,
  /** The threads fray into grains: from and to (minutes of the hour). */
  frays: 47.3, frayed: 49.5,
  /** So many pictures the scale has to stand before the fabric is made for it. */
  stands: 8,
};
export const weaveAt = (nearer: number): number => (WEAVE.on ? soft((nearer - WEAVE.from) / (WEAVE.whole - WEAVE.from)) * (1 - soft((nearer - WEAVE.to) / (WEAVE.gone - WEAVE.to))) : 0);

/** How the fabric is made. `lay`: a window of `w` by `h` cells of the living map at the turn, its left upper corner at (`ox`, `oy`), into an empty picture. `rails`: where everything was at the turn. */
export type Make = { lay: (into: Uint32Array, w: number, h: number, ox: number, oy: number) => void; rails: () => RailState; key: string };
/** `fx`, `fy`: how far off whole cells it was laid; `left`: the windows still to be laid; `since`: pictures since it was whole. */
type Fabric = { of: Cycle; key: string; s: number; wide: number; tall: number; fx: number; fy: number; ink: Uint32Array; /** Four rows of it in one, the brightest: for where the picture is much narrower than the map. */ quarter: Uint32Array; left: [number, number][]; stood: number; was: number; there: number; grains: Float32Array; frays: Uint8Array; counted: number };
let fabric: Fabric | null = null;
let windowOf = new Uint32Array(0);
/** Nothing of it is kept (another universe; a wide view). */
export function dropFabric(): void {
  fabric = null;
  windowOf = new Uint32Array(0);
}
/** Whether windows of it are still to be laid. */
export const weaving = (): boolean => fabric !== null && fabric.left.length > 0;

/** Over the map in so many squares: how much of the dust that was there at the turn is left. */
const [GX, GY] = [96, 48];
function count(out: Float32Array, { gooX, gooY, gooIn }: Pick<RailState, 'gooX' | 'gooY' | 'gooIn'>, by: Uint8Array | null): void {
  out.fill(0);
  for (let i = 0; i < gooX.length; i += 1) if (!(gooIn[i] === 1 && (by === null || by[i] === BY_HOLE))) out[Math.min(GY - 1, Math.floor((gooY[i] / H) * GY)) * GX + Math.min(GX - 1, Math.floor((gooX[i] / W) * GX))] += 1;
}
const NOW_THERE = new Float32Array(GX * GY);

/** A little of the work on it, a window a picture: true once it is there to be read. The window's edge cells are left out by who draws it, so they overlap. */
export function weaveOn(cycle: Cycle, make: Make, s: number, ox: number, oy: number, w: number, h: number, windows = 1): boolean {
  const key = `${make.key} ${w} ${h}`;
  if (fabric === null || fabric.of !== cycle || fabric.key !== key || Math.abs(s / fabric.s - 1) > 0.004) {
    // (Rolling, the last one is read at another scale until the view stands.)
    const standing = fabric !== null && fabric.was === s ? fabric.stood + 1 : 0;
    if (fabric === null || fabric.of !== cycle || fabric.key !== key || standing >= WEAVE.stands) {
      const [wide, tall] = [Math.round(W * s), Math.round(H * s)];
      const left: [number, number][] = [];
      for (let y = 0; y < tall; y += h - 4) for (let x = 0; x < wide; x += w - 4) left.push([x, y]);
      const grains = new Float32Array(GX * GY);
      count(grains, make.rails(), null);
      fabric = { of: cycle, key, s, wide, tall, fx: ox - Math.floor(ox), fy: oy - Math.floor(oy), ink: new Uint32Array(wide * tall), quarter: new Uint32Array(0), left, stood: 0, was: s, there: 0, grains, frays: new Uint8Array(GX * GY).fill(255), counted: 0 };
    } else Object.assign(fabric, { stood: standing, was: s });
  } else Object.assign(fabric, { stood: 0, was: s });
  const it = fabric as Fabric;
  for (let n = 0; n < windows && it.left.length > 0; n += 1) {
    const [x0, y0] = it.left.shift() as [number, number];
    if (windowOf.length !== w * h) windowOf = new Uint32Array(w * h);
    else windowOf.fill(0);
    make.lay(windowOf, w, h, x0 - 2 + it.fx, y0 - 2 + it.fy);
    for (let y = 1; y < h - 1; y += 1) {
      const row = (y0 - 2 + y + it.tall) % it.tall;
      for (let x = 1; x < w - 1; x += 1) {
        const ink = windowOf[y * w + x];
        if (ink !== 0) it.ink[row * it.wide + ((x0 - 2 + x + it.wide) % it.wide)] = ink;
      }
    }
  }
  if (it.left.length === 0 && it.quarter.length === 0) {
    const rows = Math.ceil(it.tall / 4);
    it.quarter = new Uint32Array(it.wide * rows);
    for (let y = 0; y < it.tall; y += 1) for (let x = 0, i = y * it.wide, j = (y >> 2) * it.wide; x < it.wide; x += 1) if (it.ink[i + x] !== 0 && lightOf(it.ink[i + x]) > lightOf(it.quarter[j + x])) it.quarter[j + x] = it.ink[i + x];
    windowOf = new Uint32Array(0);
  }
  if (it.left.length === 0) it.there += 1;
  return it.left.length === 0;
}

const lightOf = (p: number): number => (p & 255) + 2 * ((p >>> 8) & 255) + ((p >>> 16) & 255);
let read = new Uint32Array(0);
/** What each column needs: its place across the map (a cell of the fabric), and the row of the map its first row lies on and how many a row of the picture goes on. */
let [colM, colY, colD] = [new Int32Array(0), new Float64Array(0), new Float64Array(0)];
/** The reading itself, row by row: across the map a column stays where it is, and down it the rows are plain sums. (Above and below the map its copies are slid along the fall, `slide`: there each cell is worked out by itself.) */
function readRows(it: Fabric, now: Now, w: number, h: number, deep: number, share: number): void {
  const { ink, quarter, wide, tall, fx, fy, s, frays } = it;
  const { side } = now;
  const base = massFar(1, 0);
  if (colM.length !== w) [colM, colY, colD] = [new Int32Array(w), new Float64Array(w), new Float64Array(w)];
  const across = (X: number): number => {
    let x = side === 1 ? X - base : W - (X - base);
    x -= Math.floor(x / W) * W;
    const m = Math.floor(x * s - fx);
    return m < 0 ? m + wide : m >= wide ? m - wide : m;
  };
  const half = (H / 2) * s;
  for (let a = 0; a < w; a += 1) {
    if (colX[a] !== colX[a]) { colM[a] = -1; continue; }
    colM[a] = across(colX[a]);
    colD[a] = colK[a] * s;
    colY[a] = -now.down * colD[a];
  }
  const squareX = GX / wide;
  const squareY = GY / tall;
  const rows4 = Math.ceil(tall / 4);
  for (let b = 0; b < h; b += 1) for (let a = 0; a < w; a += 1) {
    let m = colM[a];
    if (m < 0) continue;
    const d = colD[a];
    const top = colY[a];
    colY[a] = top + d;
    // (The middle of the picture's row, from the map's middle, in rows of the fabric.)
    const mid = top + d * 0.5;
    if (mid > half || mid < -half) m = across(colX[a] - slide(mid / s));
    let best = 0;
    let at = 0;
    if (d < 1.5) {
      let y = Math.floor(mid + half - fy);
      y -= Math.floor(y / tall) * tall;
      best = ink[y * wide + m];
      at = y;
    } else {
      // (Several rows of the map fall on one of the picture's: the brightest of them is seen.)
      const [from, step, list, tallest] = d < 5 ? [Math.floor(top + half - fy), 1, ink, tall] : [Math.floor((top + half - fy) / 4), 4, quarter, rows4];
      const many = Math.round(d / step);
      let most = 0;
      for (let n = 0; n < many; n += 1) {
        let y = from + n;
        y -= Math.floor(y / tallest) * tallest;
        const p = list[y * wide + m];
        if (p === 0) continue;
        const light = lightOf(p);
        if (light > most) [best, most, at] = [p, light, y * step];
      }
    }
    if (best === 0) continue;
    const left = (share * colThin[a] * frays[Math.min(GY - 1, (at * squareY) | 0) * GX + Math.min(GX - 1, (m * squareX) | 0)]) / 255;
    if (left < 1 && luck(m, at, 97) >= left) continue;
    read[b * w + (side === 1 ? a : w - 1 - a)] = colIn[a] > 0 ? mix(best, deep, colIn[a]) : best;
  }
}
let [colX, colK, colIn, colThin] = [new Float64Array(0), new Float64Array(0), new Float64Array(0), new Float64Array(0)];
/** What of the fabric is seen in each cell of the picture (0: nothing), as the law has drawn it out by `now`; `deep`: what it reddens to in the band. */
export function readWeave(cycle: Cycle, rails: RailState, now: Now, w: number, h: number, deep: number): Uint32Array {
  if (read.length !== w * h) read = new Uint32Array(w * h);
  else read.fill(0);
  if (fabric === null || fabric.left.length > 0) return read;
  const it = fabric;
  // (Where a hole has taken what was there, the threads fray as well: counted now and then.)
  if (it.counted <= 0) {
    it.counted = 30;
    count(NOW_THERE, rails, cycle.gooBy);
    for (let k = 0; k < NOW_THERE.length; k += 1) it.frays[k] = Math.round(255 * soft(((NOW_THERE[k] + 1) / (it.grains[k] + 1) - 0.1) / 0.5));
  }
  it.counted -= 1;
  const time = 1 - soft(((now.f * 60) - WEAVE.frays) / (WEAVE.frayed - WEAVE.frays));
  if (time <= 0) return read;
  if (colX.length !== w) [colX, colK, colIn, colThin] = [new Float64Array(w), new Float64Array(w), new Float64Array(w), new Float64Array(w)];
  // Each column: how far off what stands there was at the turn, and how much farther up and down that was. (`falls` goes up with the distance: a step after a step.)
  const falls = fallsNow();
  const per = stepsNow();
  let k = 0;
  for (let a = 0; a < w; a += 1) {
    const r = (a + 0.5 - now.at) / now.s;
    colX[a] = NaN;
    if (!(r > now.edge)) continue;
    while (k < falls.length - 2 && falls[k + 1] < r) k += 1;
    const step = falls[k + 1] - falls[k];
    const X = COPIES.from + (k + (step > 0 ? (r - falls[k]) / step : 0)) / per;
    if (X > MASS.end || X <= now.shell) continue;
    colX[a] = X;
    colK[a] = X / r / now.s;
    const v = c01(through(now, r));
    colIn[a] = 0.8 * soft((v - 0.15) / 0.2);
    colThin[a] = 1 - soft((v - 0.36) / 0.16);
  }
  // (As old as it is, up to a third of a second: it comes grain by grain.)
  const come = Math.min(1, it.there / 20);
  readRows(it, now, w, h, deep, time * come);
  return read;
}
/** How much of the loose dust gives way to the threads: all of it where they are whole. */
export const looseLeft = (f: number, share: number): number => 1 - share * (1 - soft((f * 60 - WEAVE.frays) / (WEAVE.frayed - WEAVE.frays))) * (fabric === null ? 0 : Math.min(1, fabric.there / 20));
