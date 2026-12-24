/** LAND GROWN BY RAIN: the small tools its laws share. Flat arrays, and nothing but + - * /, floor and sqrt: the same numbers on every machine. */

export const clamp = (x: number, a: number, b: number): number => (x < a ? a : x > b ? b : x);
/** 0 at `a`, 1 at `b`, whichever of them is the greater. */
export const smooth = (a: number, b: number, x: number): number => {
  const v = (x - a) / (b - a);
  const t = v <= 0 ? 0 : v >= 1 ? 1 : v;
  return t * t * (3 - 2 * t);
};

/** The eight ways out of a sample, and how far each goes. */
export const DX = [1, 1, 0, -1, -1, -1, 0, 1];
export const DY = [0, 1, 1, 1, 0, -1, -1, -1];
export const DD = [1, Math.SQRT2, 1, Math.SQRT2, 1, Math.SQRT2, 1, Math.SQRT2];

/** A number from 0 to 1 that two places share, and no others: what water chooses by between two ways as good as each other. */
export function between(a: number, b: number): number {
  let h = Math.imul(a, 374761393) ^ Math.imul(b, 668265263) ^ 0x55e1;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

type Numbers = Float32Array | Uint16Array | Uint8Array | Int8Array;
/** A square grid `n` across read smoothly between its samples, held at its rim. */
export function read(g: Numbers, n: number, x: number, y: number): number {
  const most = n - 1.001;
  const u = x < 0 ? 0 : x > most ? most : x;
  const v = y < 0 ? 0 : y > most ? most : y;
  const i = u | 0;
  const j = v | 0;
  const s = u - i;
  const t = v - j;
  const k = j * n + i;
  return (g[k] * (1 - s) + g[k + 1] * s) * (1 - t) + (g[k + n] * (1 - s) + g[k + n + 1] * s) * t;
}

/** Each sample the mean of the five by five round it, the rim held: `from` into `to`, `by` lent for the work. */
export function calm(from: Float32Array, to: Float32Array, by: Float32Array, n: number): void {
  const r = 2;
  const k = 1 / (2 * r + 1);
  const last = n - 1;
  for (let y = 0; y < n; y += 1) {
    const o = y * n;
    let s = from[o] * r + from[o] + from[o + 1];
    for (let x = 0; x < n; x += 1) {
      s += from[o + (x + r > last ? last : x + r)];
      by[o + x] = s * k;
      s -= from[o + (x < r ? 0 : x - r)];
    }
  }
  for (let x = 0; x < n; x += 1) {
    let s = by[x] * r + by[x] + by[n + x];
    for (let y = 0; y < n; y += 1) {
      s += by[(y + r > last ? last : y + r) * n + x];
      to[y * n + x] = s * k;
      s -= by[(y < r ? 0 : y - r) * n + x];
    }
  }
}
