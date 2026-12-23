import { ease } from './cycle';

/** CYCLICAL OMEGA's hot soup, the grid it is worked out on (`soup.ts`, and its end, `clearing.ts`): 256 by 128 squares over the universe, going round both ways. */
export const SW = 256;
export const SH = 128;
export const SIZE = SW * SH;
export const TAU = Math.PI * 2;
export const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
/** How far through a stretch, eased. */
export const through = (f: number, [a, b]: readonly [number, number]): number => ease(clamp01((f - a) / (b - a)));
/** The same, even. */
export const along = (f: number, [a, b]: readonly [number, number]): number => clamp01((f - a) / (b - a));
export const wrap = (v: number, span: number): number => v - span * Math.round(v / span);
export function dealt(a: number, b: number, c: number): number {
  let v = Math.imul(a ^ 0x51ed270b, 0x9e3779b1) ^ Math.imul(b + 0x2545f491, 0x85ebca6b) ^ Math.imul(c + 0x3ad8025f, 0xc2b2ae35);
  v = Math.imul(v ^ (v >>> 15), 0x2c1b3c6d);
  v = Math.imul(v ^ (v >>> 12), 0x297a2d39);
  return ((v ^ (v >>> 15)) >>> 0) / 4294967296;
}

/** Smooth noise that goes round, `cols` by `rows` patches over the universe, 0 to 1. */
export function patches(cols: number, rows: number, seed: number): (x: number, y: number) => number {
  const at = Float32Array.from({ length: cols * rows }, (_, i) => dealt(i % cols, Math.floor(i / cols), seed));
  return (x, y) => {
    const [gx, gy] = [(x / SW) * cols, (y / SH) * rows];
    const [ix, iy] = [Math.floor(gx), Math.floor(gy)];
    const [tx, ty] = [ease(gx - ix), ease(gy - iy)];
    const get = (a: number, b: number): number => at[((((iy + b) % rows) + rows) % rows) * cols + ((((ix + a) % cols) + cols) % cols)];
    const a = get(0, 0) + (get(1, 0) - get(0, 0)) * tx;
    const b = get(0, 1) + (get(1, 1) - get(0, 1)) * tx;
    return a + (b - a) * ty;
  };
}

/**
 * The waves are put back together on a grid of half the squares each way (nothing it carries is smaller than two of them, and it is a
 * fifth of the work), then doubled. Two laws by a wave's size, worked out for a quarter of the waves: the rest mirror them.
 */
export const HW = SW / 2;
export const HH = SH / 2;
export const HALF = HW * HH;
export const QW = HW / 2 + 1;
export const QH = HH / 2 + 1;
export const lawA = new Float64Array(QW * QH);
export const lawB = new Float64Array(QW * QH);
export const quarter = Uint16Array.from({ length: HALF }, (_, i) => Math.min(Math.floor(i / HW), HH - Math.floor(i / HW)) * QW + Math.min(i % HW, HW - (i % HW)));
export const quarterK2 = Float64Array.from({ length: QW * QH }, (_, q) => ((TAU * (q % QW)) / SW) ** 2 + ((TAU * Math.floor(q / QW)) / SH) ** 2);
export const halfRe = new Float64Array(HALF);
export const halfIm = new Float64Array(HALF);
/** The long waves alone of a whole grid's (its values come out as the whole grid's own). */
export function longOf(all: Float64Array): Float64Array {
  return Float64Array.from({ length: HALF }, (_, i) => {
    const [x, y] = [i % HW, Math.floor(i / HW)];
    if (x === HW / 2 || y === HH / 2) return 0;
    return all[(y < HH / 2 ? y : y + HH) * SW + (x < HW / 2 ? x : x + HW)] / 4;
  });
}
/** A half grid doubled, each square between by the four about it, first along and then down. */
export function doubled(from: Float64Array, by: number, to: Float32Array): void {
  for (let y = 0; y < HH; y += 1) {
    const r = y * HW;
    const out = y * 2 * SW;
    for (let x = 0; x < HW; x += 1) {
      const here = from[r + x];
      to[out + x * 2] = here * by;
      to[out + x * 2 + 1] = ((here + from[r + ((x + 1) & (HW - 1))]) * 0.5625 - (from[r + ((x - 1) & (HW - 1))] + from[r + ((x + 2) & (HW - 1))]) * 0.0625) * by;
    }
  }
  for (let y = 0; y < HH; y += 1) {
    const b = y * 2 * SW;
    const a = ((y * 2 - 2) & (SH - 1)) * SW;
    const c = ((y * 2 + 2) & (SH - 1)) * SW;
    const d = ((y * 2 + 4) & (SH - 1)) * SW;
    const out = b + SW;
    for (let x = 0; x < SW; x += 1) to[out + x] = (to[b + x] + to[c + x]) * 0.5625 - (to[a + x] + to[d + x]) * 0.0625;
  }
}
export const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((n) => (n + 0.5) / 16);
