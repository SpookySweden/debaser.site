/**
 * ALIVE: sums that come out the same in every browser: whole numbers, and before them only + - * / and a square root (those are the same to the last bit everywhere; sines and powers are not).
 */
import { hash32 } from '../noise';

/** To the nearest whole number, halves up. */
export const whole = (x: number): number => Math.floor(x + 0.5);
export const clamp = (x: number, a: number, b: number): number => (x < a ? a : x > b ? b : x);
/** A chance number 0 to n - 1. */
export const pick = (n: number, a: number, b: number, c: number): number => hash32(a, b, c) % n;

/** The year's swing, -1000 to 1000, at a share of the year in thousandths (a sine by its known fraction, good to 2 in 1,000). */
export function swing(turn: number): number {
  const t = ((turn % 1000) + 1000) % 1000, h = t < 500 ? t : t - 500, p = h * (500 - h);
  const v = whole((16000 * p) / (5 * 250000 - 4 * p));
  return t < 500 ? v : -v;
}
/** The angle whose cosine is x, in thousandths of half a turn (a known polynomial, good to 1 in 1,000). */
export function halfTurn(x: number): number {
  const a = x < 0 ? -x : x, v = Math.sqrt(1 - (a > 1 ? 1 : a)) * (1.5707288 + a * (-0.2121144 + a * (0.074261 - 0.0187293 * a))) / 3.14159265;
  return whole(1000 * (x < 0 ? 1 - v : v));
}

/** Cells the ways are found on: every step costs less than this. */
const RING = 1 << 14;
/**
 * THE EASIEST WAY from every cell to the nearest of some places: what it costs, the next cell on it, which place it ends at. `cost(from, to, d)`: under 0 no way there. Ties go to who was asked first, and the order is always the same.
 */
export type Field = { cost: Int32Array; next: Int32Array; to: Int32Array; order: Int32Array; many: number };
export function field(n: number, from: readonly number[], begin: (k: number) => number, cost: (at: number, to: number, d: number) => number, far = 0x3fffffff): Field {
  const N = n * n, F: Field = { cost: new Int32Array(N).fill(0x3fffffff), next: new Int32Array(N).fill(-1), to: new Int32Array(N).fill(-1), order: new Int32Array(N), many: 0 };
  const head = new Int32Array(RING).fill(-1), link: number[] = [], who: number[] = [], at: number[] = [];
  let left = 0;
  const put = (c: number, v: number): void => { const b = v & (RING - 1); link.push(head[b]); who.push(c); at.push(v); head[b] = who.length - 1; left += 1; };
  // (Places that begin dearer than the ring is long wait outside it, in the order of what they cost.)
  const late = from.map((c, k) => [begin(k), c, k]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  let l = 0;
  for (let v = 0; (left > 0 || l < late.length) && v < far; v += 1) {
    if (left === 0 && l < late.length && late[l][0] > v) v = late[l][0];
    for (; l < late.length && late[l][0] === v; l += 1) { const [, c, k] = late[l]; if (F.cost[c] > v) { F.cost[c] = v; F.to[c] = k; F.next[c] = -1; put(c, v); } }
    const b = v & (RING - 1);
    while (head[b] >= 0) {
      const e = head[b], c = who[e]; head[b] = link[e]; left -= 1;
      if (F.cost[c] !== v || at[e] !== v) continue;
      F.order[F.many] = c; F.many += 1;
      const x = c % n, y = (c - x) / n;
      for (let d = 0; d < 8; d += 1) {
        const X = x + DX[d], Y = y + DY[d];
        if (X < 0 || Y < 0 || X >= n || Y >= n) continue;
        const q = Y * n + X;
        if (F.cost[q] <= v) continue;
        const s = cost(q, c, d);
        if (s < 0) continue;
        const w = v + (s < 1 ? 1 : s);
        if (w < F.cost[q]) { F.cost[q] = w; F.next[q] = c; F.to[q] = F.to[c]; put(q, w); }
      }
    }
  }
  return F;
}
export const DX = [1, 0, -1, 0, 1, -1, -1, 1], DY = [0, 1, 0, -1, 1, 1, -1, -1];
/** The cells from one down to where its way ends, both ends in. */
export function wayDown(F: Field, from: number): number[] { const out = []; for (let c = from; c >= 0; c = F.next[c]) out.push(c); return out; }
