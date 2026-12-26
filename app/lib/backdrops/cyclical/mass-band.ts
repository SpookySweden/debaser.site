import { mix } from '../engine';
import { BY_HOLE, fallen, MASS, massFar } from './drawing-in';
import { BAND_OUT, COPIES, c01, luck, slide, soft, through, type Now } from './mass-holes';
import { H, W, type Cycle, type RailState } from './rails';

/**
 * THE DRAWING OUT's band before the edge (`mass-draw.ts`): which galaxies stand in it, how much comes together where each is, in what order they are laid and how each looks, but for its own ink. By itself, for the ending's second helper
 * thread works it out by the same lines while the picture before is drawn (`mass-rings-hand.ts`), and the picture then only lays it. A file a worker loads must never lead to one that starts a worker.
 */
/** The far end of everything is no line: over this much of it (widths of the map at the turn) fewer and fewer are there. */
export const THINS = 0.25;
/** Whether thing `i` of row `row` is still there so far off. */
export const lasts = (X: number, i: number, row: number): boolean => X <= MASS.end - THINS || X <= MASS.end - THINS * luck(i, row, 33);

/** Where every distance falls to now, read at even steps (`fallen`, for a hundred thousand grains a picture). */
const STEPS = 2048;
let falls = new Float32Array(STEPS + 2);
/** (The next picture's, for the helper.) */
let fallsNext = new Float32Array(STEPS + 2);
let perStep = 1;
export function layFalls(t: number): void {
  perStep = STEPS / (MASS.end - COPIES.from);
  for (let k = 0; k <= STEPS + 1; k += 1) falls[k] = fallen(COPIES.from + k / perStep, t);
}
export function fallsTo(X: number): number {
  const v = (X - COPIES.from) * perStep;
  const k = v | 0;
  return falls[k] + (falls[k + 1] - falls[k]) * (v - k);
}
/**
 * Which copies can fall into the picture at all, `mx` and `my` cells round it counted in: of the first, the second and the third width of the map from `COPIES.from`, four numbers each: from how far off to
 * how far, and from how far across to how far (none: from more than to). A little more than need be, never less: what it leaves out would have been found off the picture one by one.
 */
const COPIES_IN = new Float64Array(12);
export function copiesIn(now: Now, w: number, h: number, mx: number, my: number): Float64Array {
  const [r0, r1] = [(-mx - now.at) / now.s, (w + mx - now.at) / now.s];
  for (let c = 0; c < 3; c += 1) {
    // (`falls` is read in straight lines from step to step, and so what falls how far for how far off is least at one of the steps.)
    let [from, to, least] = [Infinity, -Infinity, Infinity];
    for (let k = Math.max(0, Math.floor(c * perStep) - 1); k <= Math.min(STEPS + 1, Math.ceil((c + 1) * perStep) + 1); k += 1) {
      if (falls[Math.min(STEPS + 1, k + 1)] < r0 || falls[Math.max(0, k - 1)] > r1) continue;
      const X = COPIES.from + k / perStep;
      from = Math.min(from, X);
      to = Math.max(to, X);
      least = Math.min(least, falls[k] / X);
    }
    const o = c * 4;
    COPIES_IN[o] = from - 2 / perStep;
    COPIES_IN[o + 1] = to + 2 / perStep;
    const sure = least > 1e-4 && now.down >= 0 && now.down <= h;
    COPIES_IN[o + 2] = from > to ? 1 : sure ? ((-my - now.down) / (now.s * least)) * 1.001 - 0.001 : -Infinity;
    COPIES_IN[o + 3] = from > to ? -1 : sure ? ((h + my - now.down) / (now.s * least)) * 1.001 + 0.001 : Infinity;
  }
  return COPIES_IN;
}
/** How many rows of copies the picture can show above and below: from how far a row up or down still falls into it. */
export function rowsOf(now: Now, h: number): number {
  let most = 0;
  const tall = Math.max(Math.abs(now.down), Math.abs(h - now.down)) / now.s;
  for (const X of [Math.max(COPIES.from, now.shell), MASS.end]) {
    const r = fallen(X, now.t);
    if (r > 0) most = Math.max(most, (tall * X) / r);
  }
  return Math.min(COPIES.rows, Math.ceil(Math.max(0, most - H / 2) / H));
}
/** The falls of the picture (`falls`, how many steps a width), and those of the next one in their place while something is asked for it. */
export const fallsNow = (): Float32Array => falls;
export const stepsNow = (): number => perStep;
export function turnFalls(): void {
  [falls, fallsNext] = [fallsNext, falls];
}

/** The galaxies in the band, or before it where the flare may be: where, how far through, which, how strong the flare may be there. */
let [bandN, bandX, bandY, bandS, bandF, bandI] = [0, new Float32Array(4096), new Float32Array(4096), new Float32Array(4096), new Float32Array(4096), new Int32Array(4096)];
function intoBand(x: number, y: number, s: number, flare: number, i: number): void {
  if (bandN === bandX.length) {
    const more = (a: Float32Array): Float32Array<ArrayBuffer> => {
      const b = new Float32Array(a.length * 2);
      b.set(a);
      return b;
    };
    [bandX, bandY, bandS, bandF] = [more(bandX), more(bandY), more(bandS), more(bandF)];
    const i2 = new Int32Array(bandI.length * 2);
    i2.set(bandI);
    bandI = i2;
  }
  bandX[bandN] = x;
  bandY[bandN] = y;
  bandS[bandN] = s;
  bandF[bandN] = flare;
  bandI[bandN] = i;
  bandN += 1;
}
/** Where in the band the flare is, and how much of it there is where so much comes together. */
const flareAt = (q: number): number => soft((q + 0.2) / 0.2) * (1 - soft((q - 0.13) / 0.11));
export const flareOf = (together: number): number => BAND_OUT.flare * soft((together - 0.12) / 1.1);

let near = new Float32Array(0);
let nearTmp = new Float32Array(0);
let downs = new Float64Array(0);
/**
 * A box blur of `reach` cells, twice over, in place. A running sum along each row, then one down each column, a row at a time: what comes in, what goes out, what is written, in that order and in every place alike, so that each sum is
 * rounded as it always was. (What asks nothing in the middle of a row is taken out of it: that is most of the row.)
 */
function blur(buf: Float32Array, tmp: Float32Array, w: number, h: number, reach: number): void {
  const size = 1 / (2 * reach + 1);
  if (downs.length < w) downs = new Float64Array(w);
  const sums = downs;
  // (Where a sum begins to have cells on both sides, and where it stops.)
  const [first, last] = [Math.min(w, reach + 1), Math.max(Math.min(w, reach + 1), w - reach)];
  for (let pass = 0; pass < 2; pass += 1) {
    for (let y = 0; y < h; y += 1) {
      const row = y * w;
      let sum = 0;
      for (let x = -reach; x < first; x += 1) {
        if (x + reach < w) sum += buf[row + x + reach];
        if (x >= 0) tmp[row + x] = sum * size;
      }
      for (let on = row + first + reach, off = row + first - reach - 1, i = row + first, end = row + last; i < end; i += 1, on += 1, off += 1) {
        sum += buf[on];
        sum -= buf[off];
        tmp[i] = sum * size;
      }
      for (let x = last; x < w; x += 1) {
        sum -= buf[row + x - reach - 1];
        tmp[row + x] = sum * size;
      }
    }
    sums.fill(0, 0, w);
    for (let y = -reach; y < h; y += 1) {
      const [on, off, to] = [(y + reach) * w, (y - reach - 1) * w, y * w];
      const [comes, goes, writes] = [y + reach < h, y - reach - 1 >= 0, y >= 0];
      if (comes && goes && writes) {
        for (let x = 0; x < w; x += 1) {
          let sum = sums[x] + tmp[on + x];
          sum -= tmp[off + x];
          sums[x] = sum;
          buf[to + x] = sum * size;
        }
        continue;
      }
      if (comes) for (let x = 0; x < w; x += 1) sums[x] += tmp[on + x];
      if (goes) for (let x = 0; x < w; x += 1) sums[x] -= tmp[off + x];
      if (writes) for (let x = 0; x < w; x += 1) buf[to + x] = sums[x] * size;
    }
  }
}

/** The galaxies in the band, and before it where the flare may be, in the picture last drawn: for the check. */
export const bandSeen = (): { x: number; y: number; s: number; flare: number; i: number }[] => Array.from({ length: bandN }, (_, n) => ({ x: bandX[n], y: bandY[n], s: bandS[n], flare: bandF[n], i: bandI[n] }));

/** Where the flare may be, and the galaxies that count for it: the picture's columns from the edge to a little past it: from which, how many. */
function windowOf(now: Now, w: number): [number, number] {
  const ex = now.edge * now.s + now.at;
  const [from, to] = [Math.max(0, Math.floor(ex) - 8), Math.min(w, Math.ceil(ex + now.wide * 1.3 * now.s) + 8)];
  return [from, now.wide > 0 ? Math.max(0, to - from) : 0];
}
type Asked = { readonly one: (i: number) => boolean; readonly off: (i: number) => { x: number; y: number } | null; readonly own: boolean };
/**
 * Goes over the galaxies and all their copies in the picture. `keep`: those in the band are put on its list, and what comes together where the flare may be is summed; without, they are only passed over (the band is the helper's).
 * `rest`: each of the others, with its cell. Says whether one that is drawn off its own place (in a meeting, and near enough for that to show) counts for the band.
 */
export function gatherBand(cycle: Pick<Cycle, 'matter' | 'by'>, rails: Pick<RailState, 'matterX' | 'matterY' | 'matterIn'>, now: Now, w: number, h: number, rows: number, asked: Asked, falling: Uint8Array | null, keep: boolean, rest: ((i: number, x: number, y: number, a: number, b: number) => void) | null): boolean {
  const { matterX, matterY, matterIn } = rails;
  const { side, shell, s, at, down } = now;
  const [nx0, nw] = windowOf(now, w);
  const nx1 = nx0 + nw;
  let aside = false;
  if (keep) {
    bandN = 0;
    if (near.length < nw * h) [near, nearTmp] = [new Float32Array(nw * h), new Float32Array(nw * h)];
    else near.fill(0, 0, nw * h);
  }
  const at4 = copiesIn(now, w, h, 13, 4);
  const [low, high] = [Math.min(at4[2], at4[6], at4[10]), Math.max(at4[3], at4[7], at4[11])];
  for (let i = 0; i < cycle.matter.n; i += 1) {
    if ((matterIn[i] === 1 && cycle.by[i] === BY_HOLE) || asked.one(i) || (falling !== null && falling[i] === 1)) continue;
    const far = massFar(side, matterX[i]);
    const off = asked.off(i);
    for (let row = -rows; row <= rows; row += 1) {
      const Y = matterY[i] - H / 2 + row * H;
      // (One in a meeting is drawn off its place.)
      if (off === null && (Y < low || Y > high)) continue;
      let X = far + slide(Y);
      X -= Math.floor(X - COPIES.from);
      for (let o = 0; X <= MASS.end; X += 1, o += 4) {
        if (X <= shell || (off === null && (X < at4[o] || X > at4[o + 1] || Y < at4[o + 2] || Y > at4[o + 3]))) continue;
        if (!lasts(X, i, row)) continue;
        const r = fallsTo(X);
        let x = r * s + at;
        let y = ((Y * r) / X) * s + down;
        const home = row === 0 && X === far;
        if (home && off !== null) {
          x += side * off.x;
          y += off.y;
        }
        if (!(x >= -12 && x < w + 12 && y >= -3 && y < h + 3)) continue;
        const v = through(now, r);
        const own = BAND_OUT.own * (luck(i, 41) - 0.5);
        const sj = v <= 0 ? 0 : c01(v + own);
        const a = Math.floor(x);
        const b = Math.floor(y);
        if (keep && nw > 0 && a >= nx0 && a < nx1 && b >= 0 && b < h) near[b * nw + a - nx0] += 1 - soft((sj - 0.4) / 0.12);
        const flare = v > -0.26 ? flareAt(v + own) : 0;
        if (home && off !== null && off.x * off.x + off.y * off.y > 1e-6 && (sj > BAND_OUT.long || flare > 0 || (nw > 0 && a >= nx0 && a < nx1))) aside = true;
        if (sj > BAND_OUT.long || flare > 0) {
          if (keep) intoBand(x, y, sj, flare, i);
          continue;
        }
        if (rest === null || (asked.own && home)) continue;
        if (a < 0 || b < 0 || a >= w || b >= h) continue;
        rest(i, x, y, a, b);
      }
    }
  }
  return aside;
}

/** The band as it is laid, those farthest from the edge first: where, which galaxy, and by its kind how it looks but for its own ink (see `layBand`). */
export type BandPlan = {
  readonly n: number; readonly x: Int32Array; readonly y: Int32Array; readonly i: Int32Array;
  /** 0: one pale dot. 1: a few dull specks (`long` of them, `light` cells wide). 2: drawn long, with `FLARES` and `SQUARE` added. */
  readonly kind: Uint8Array; readonly long: Int32Array; readonly light: Float64Array;
  /** What its own ink is mixed with: which of the heats and how much of it; how much red; how dull. */
  readonly heat: Uint8Array; readonly hot: Float64Array; readonly red: Float64Array; readonly dull: Float64Array;
};
const [FLARES, SQUARE] = [4, 8];

let [order, orderTo, bits] = [new Uint32Array(0), new Uint32Array(0), new Uint32Array(0)];
const counts = new Uint32Array(2048);
/** The band's galaxies by how far through it they are, those equally far in their own order: by the bits of the step (none is under 0, and there they go up as the number does), eleven at a time. */
function byStep(): Uint32Array {
  if (order.length < bandN) [order, orderTo, bits] = [new Uint32Array(bandN * 2), new Uint32Array(bandN * 2), new Uint32Array(bandN * 2)];
  const steps = new Uint32Array(bandS.buffer, bandS.byteOffset, bandN);
  for (let n = 0; n < bandN; n += 1) {
    // (A nought under nought is a nought.)
    bits[n] = steps[n] === 0x80000000 ? 0 : steps[n];
    order[n] = n;
  }
  for (let shift = 0; shift < 33; shift += 11) {
    counts.fill(0);
    for (let n = 0; n < bandN; n += 1) counts[(bits[n] >>> shift) & 2047] += 1;
    for (let k = 0, sum = 0; k < 2048; k += 1) {
      const many = counts[k];
      counts[k] = sum;
      sum += many;
    }
    for (let k = 0; k < bandN; k += 1) {
      const n = order[k];
      const to = (bits[n] >>> shift) & 2047;
      orderTo[counts[to]] = n;
      counts[to] += 1;
    }
    [order, orderTo] = [orderTo, order];
  }
  return order;
}
/**
 * Once it reddens a galaxy comes loose, and a few stray from their place across the fall, most of them hardly at all: so many cells at the most (in the whole view, nearer by). They are back by the time only a pale dot is left, which is its own place.
 * Without it the band has a ruled edge wherever a hole has long ago emptied its own part of the map beside it.
 */
const STRAYS = { whole: 13, near: 22 };
function straysOf(i: number, s: number, big: boolean): number {
  const v = 2 * luck(i, 43) - 1;
  const v2 = v * v;
  return v * v2 * v2 * (big ? STRAYS.near : STRAYS.whole) * soft((s - BAND_OUT.red + 0.08) / 0.16) * (1 - soft((s - BAND_OUT.was + 0.14) / 0.12));
}
/** How each galaxy on the list looks (`gatherBand` before it). */
export function planBand(cycle: Pick<Cycle, 'matter'>, friction: ArrayLike<number>, now: Now, w: number, h: number, zoom: number): BandPlan {
  const n = bandN;
  const plan: BandPlan = { n, x: new Int32Array(n), y: new Int32Array(n), i: new Int32Array(n), kind: new Uint8Array(n), long: new Int32Array(n), light: new Float64Array(n), heat: new Uint8Array(n), hot: new Float64Array(n), red: new Float64Array(n), dull: new Float64Array(n) };
  if (n === 0) return plan;
  const [nx0, nw] = windowOf(now, w);
  if (nw > 0) blur(near, nearTmp, nw, h, Math.max(2, Math.round(3 * zoom)));
  const per = cycle.matter.n / (H * now.s * now.s);
  const { long: L, red: R, light: D, form: F, was: P } = BAND_OUT;
  const big = zoom > 1.7;
  const turns = byStep();
  for (let k = 0; k < n; k += 1) {
    const m = turns[k];
    const [s, i] = [bandS[m], bandI[m]];
    const [a, b] = [Math.floor(bandX[m]), Math.floor(bandY[m] + straysOf(i, s, big))];
    plan.x[k] = a;
    plan.y[k] = b;
    plan.i[k] = i;
    // (What it was is gone: one pale dot, all alike, at its own place.)
    if (s >= P && soft((s - P) / 0.07) >= 0.5) continue;
    if (soft((s - F) / 0.08) >= 0.5) {
      // Its form is gone: a few dull specks round its place.
      plan.kind[k] = 1;
      plan.long[k] = (big ? 11 : 5) + Math.round((big ? 6 : 3) * luck(i, 5));
      plan.light[k] = (5 + 12 * c01((s - F) / (P - F))) * (zoom > 1 ? 1.6 : 1);
      continue;
    }
    const together = a >= nx0 && a < nx0 + nw && b >= 0 && b < h ? near[b * nw + a - nx0] / per : 0;
    const long = soft((s - L) / 0.14);
    const red = soft((s - R) / 0.1);
    const dull = soft((s - D) / 0.09);
    const hot = bandF[m] * flareOf(together);
    const burn = Math.min(1, Math.sqrt(friction[i] * 6));
    if (hot > 0) {
      plan.heat[k] = Math.round(64 * (0.4 + 0.6 * hot * (0.85 + 0.15 * luck(i, 8))));
      plan.hot[k] = Math.min(1, 2 * hot);
    }
    plan.red[k] = 0.94 * red;
    plan.dull[k] = dull;
    // (Its own light until it is changed; from then on as bright as what is round it makes it.)
    const changed = Math.max(Math.min(1, 2 * hot), red);
    const light = Math.min(1, (0.5 + 0.5 * Math.min(1, 0.55 * together + 0.45 * burn)) * (1 + 1.2 * hot)) * (1 - 0.12 * dull);
    plan.light[k] = 1 + (light - 1) * changed;
    plan.long[k] = Math.round((zoom > 1 ? 1.4 : 1) * (big ? 1.5 : 1) * (1 + 7 * long) * (long > 0 ? 0.7 + 0.6 * luck(i, 3) : 1));
    plan.kind[k] = 2 + (hot > 0.35 && !big && luck(i, 12) < hot ? FLARES : 0) + (big && long < 0.5 ? SQUARE : 0);
  }
  return plan;
}
/** Lays it: `ink`, a galaxy's own now. */
export function layBand(plan: BandPlan, zoom: number, inks: { readonly place: number; readonly dull: number; readonly red: number; readonly heat: ArrayLike<number> }, inkOf: (i: number) => number, lay: (x: number, y: number, ink: number, a?: number) => void): void {
  const big = zoom > 1.7;
  for (let k = 0; k < plan.n; k += 1) {
    const [a, b, i, kind] = [plan.x[k], plan.y[k], plan.i[k], plan.kind[k]];
    if (kind === 0) {
      // (In a way of seeing that has no light for it: nothing.)
      if (inks.place === 0) continue;
      lay(a, b, inks.place, 0.95);
      if (big) for (const [dx, dy] of [[1, 0], [0, 1], [1, 1]]) lay(a + dx, b + dy, inks.place, 0.95);
      continue;
    }
    if (kind === 1) {
      const wide = plan.light[k];
      for (let q = 0; q < plan.long[k]; q += 1) lay(a + Math.round((luck(i, q, 1) - 0.5) * wide * 1.3), b + Math.round((luck(i, q, 2) - 0.5) * wide), inks.dull, 0.75);
      continue;
    }
    const fresh = inkOf(i);
    const heated = plan.hot[k] > 0 ? mix(fresh, inks.heat[plan.heat[k]], plan.hot[k]) : fresh;
    const ink = mix(mix(heated, inks.red, plan.red[k]), inks.dull, plan.dull[k]);
    const [a0, length] = [plan.light[k], plan.long[k]];
    for (let q = 0; q < Math.max(1, length); q += 1) {
      const tail = a0 * (1 - 0.55 * (q / length));
      lay(a + q, b, ink, tail);
      if (big && q < length * 0.8) lay(a + q, b + 1, ink, tail);
    }
    if ((kind & FLARES) !== 0) {
      lay(a + 1, b, ink, a0);
      lay(a, b + 1, ink, a0 * 0.8);
    }
    if ((kind & SQUARE) !== 0) {
      lay(a, b + 1, ink, a0 * 0.8);
      lay(a + 1, b, ink, a0 * 0.8);
      lay(a + 1, b + 1, ink, a0 * 0.6);
    }
  }
}
