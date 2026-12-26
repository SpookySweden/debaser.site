/**
 * ROUND GROUND: the squares under FIELD (6 m a sample), four times finer each, made from the one above alone. Every fourth sample IS its parent's; between them the land bends smoothly and has a roughness of its own that is
 * nothing at the parent's samples. So whatever is known of a place at 6 m stays true to the last centimetre.
 */
import { LAYERS, dig, type Layers } from './bed';
import { CALM, pock } from './dead-pock';
import { CORE, EDGE, RADIUS, SIDE, type Square } from './squares';

/** What a sample can be: `KINDS` of one-ink.ts, by number. */
export const LAND = { GRASS: 0, STRAW: 1, MOSS: 2, MARSH: 3, BROAD: 4, NEEDLE: 5, CRUST: 6, SOIL: 7, ROCK: 8, SAND: 9, SNOW: 10, ICE: 11, SALT: 12, FRESH: 13, SHALLOWS: 14, SEA: 15, DEEP: 16, /** ...and what METRE tells apart close by (`MATTERS`). */ GRAVEL: 17, SCREE: 18, HEATH: 19, SEDGE: 20, REED: 21 } as const;
const isWater = (k: number): boolean => k >= LAND.FRESH && k <= LAND.DEEP;
/** How rough each is between two samples, as a share of their distance. */
const ROUGH = [0.03, 0.035, 0.045, 0.02, 0.05, 0.05, 0.04, 0.045, 0.11, 0.03, 0.012, 0.03, 0.004, 0, 0, 0, 0, 0.05, 0.12, 0.04, 0.03, 0.03];

/** An even draw from three whole numbers, -1 to 1. */
function draw(x: number, y: number, s: number): number {
  let h = Math.imul((x | 0) ^ 0x9e3779b9, 0x85ebca6b); h = Math.imul(h ^ (h >>> 13) ^ (y | 0), 0xc2b2ae35); h = Math.imul(h ^ (h >>> 16) ^ Math.imul(s, 0x27d4eb2f), 0x165667b1);
  return ((h ^ (h >>> 15)) >>> 0) / 2147483648 - 1;
}
/** ...softly from one parent's sample to the next. */
function soft(X: number, Y: number, s: number): number { const i = Math.floor(X / 4), j = Math.floor(Y / 4), u = X / 4 - i, v = Y / 4 - j, a = draw(i, j, s), b = draw(i + 1, j, s), c = draw(i, j + 1, s), d = draw(i + 1, j + 1, s); return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v; }
const W = [0, 0.25, 0.5, 0.75].map((t) => [((-t + 2) * t - 1) * t * 0.5, ((3 * t - 5) * t * t + 2) * 0.5, ((-3 * t + 4) * t + 1) * t * 0.5, ((t - 1) * t * t) * 0.5]);

export function finerOf(P: Square, i: number, j: number): Square {
  const N = P.layers, from = N === undefined ? P.h : N.top;
  const l = P.l + 1, h = new Float32Array(SIDE * SIDE), kind = new Uint8Array(SIDE * SIDE), wet = new Uint8Array(SIDE * SIDE), cover = new Uint8Array(SIDE * SIDE), x0 = (i & 3) * (CORE / 4), y0 = (j & 3) * (CORE / 4), step = ((2 / 4 ** P.l) * RADIUS) / CORE;
  const row = new Float64Array(SIDE * 40), gx = P.i * CORE, gy = P.j * CORE;
  const grain = P.bare === undefined ? 1 : CALM; // (LAND WITHOUT WATER: fine dust lies smooth; what is rough there has a reason, and `pock` lays it)
  // (First along x, on the parent's rows that count; then along y.)
  for (let r = 0; r < 40; r += 1) { const py = y0 - 2 + r + EDGE; if (py < 0 || py >= SIDE) continue; for (let c = 0; c < SIDE; c += 1) { const x = c - EDGE, q = Math.floor(x / 4), w = W[x - q * 4], k = py * SIDE + x0 + q + EDGE; row[r * SIDE + c] = w[0] * from[k - 1] + w[1] * from[k] + w[2] * from[k + 1] + w[3] * from[k + 2]; } }
  for (let r = 0; r < SIDE; r += 1) {
    const y = r - EDGE, q = Math.floor(y / 4), v = y - q * 4, w = W[v], o = (q + 1) * SIDE;
    for (let c = 0; c < SIDE; c += 1) {
      const x = c - EDGE, p = Math.floor(x / 4), u = x - p * 4, k = r * SIDE + c, near = (y0 + EDGE + q) * SIDE + x0 + EDGE + p;
      let z = w[0] * row[o + c] + w[1] * row[o + SIDE + c] + w[2] * row[o + 2 * SIDE + c] + w[3] * row[o + 3 * SIDE + c];
      // What lies there: the parent's nearest, its edges bent a little, the same for whoever asks.
      const X = (gx + x0) * 4 + x, Y = (gy + y0) * 4 + y, bx = u / 4 + 0.6 * soft(X, Y, l * 7 + 1), by = v / 4 + 0.6 * soft(X, Y, l * 7 + 2), at = near + (u !== 0 && bx > 0.5 ? 1 : 0) + (v !== 0 && by > 0.5 ? SIDE : 0), own = P.kind[at];
      kind[k] = own; { const a = P.wet[near] * (1 - u / 4) + P.wet[near + 1] * (u / 4), b = P.wet[near + SIDE] * (1 - u / 4) + P.wet[near + SIDE + 1] * (u / 4); wet[k] = a + (b - a) * (v / 4); } cover[k] = P.cover[at];
      const dry = !isWater(own) && !isWater(P.kind[near]) && !isWater(P.kind[near + 1]) && !isWater(P.kind[near + SIDE]) && !isWater(P.kind[near + SIDE + 1]);
      if ((u !== 0 || v !== 0) && (N !== undefined || dry)) z += draw(X, Y, l * 7) * step * (N === undefined ? ROUGH[own] * grain : 0.02) * (u === 2 || v === 2 ? 0.5 : 0.36);
      h[k] = z;
      // (A dry world's water lies by height alone, down to the last level: what the ground bends to under nought is water, what it bends to over it the nearest land's kind.)
      if (P.lakes === true && own !== LAND.ICE && isWater(own) !== z < 0) { if (z < 0) kind[k] = LAND.SEA; else { const beside = [P.kind[near], P.kind[near + 1], P.kind[near + SIDE], P.kind[near + SIDE + 1]].find((q) => !isWater(q)); kind[k] = beside ?? LAND.SOIL; } }
    }
  }
  // METRE's layers go on too, evenly between its samples; the bed is cut anew, as fine as this square is.
  let more: Pick<Square, 'layers' | 'cut' | 'up' | 'bare' | 'lakes'> = {};
  if (N !== undefined) {
    const O = { ...N, x0: N.x0 + x0 * N.per, y0: N.y0 + y0 * N.per, per: N.per / 4 } as Layers; O.top = h.slice();
    for (const w of LAYERS) { if (w === 'top') continue; const A = N[w], B = new Float32Array(SIDE * SIDE); for (let r = 0; r < SIDE; r += 1) { const q = (r - EDGE) / 4, m = Math.floor(q), t = q - m, o = (y0 + EDGE + m) * SIDE + x0 + EDGE; for (let c = 0; c < SIDE; c += 1) { const p = (c - EDGE) / 4, n = Math.floor(p), u = p - n, k = o + n; B[r * SIDE + c] = (A[k] * (1 - u) + A[k + 1] * u) * (1 - t) + (A[k + SIDE] * (1 - u) + A[k + SIDE + 1] * u) * t; } } O[w] = B; }
    const cut = new Float32Array(SIDE * SIDE), up = new Float32Array(SIDE * SIDE); dig(O, SIDE, EDGE, h, cut, up); more = { layers: O, cut, up };
  }
  // (Rivers go on as the lines they are.)
  const lines: number[] = [], L = P.lines;
  for (let k = 0; k < L.length; k += 6) { const a = [(L[k] - x0) * 4, (L[k + 1] - y0) * 4, (L[k + 2] - x0) * 4, (L[k + 3] - y0) * 4], half = (L[k + 4] / step) * 4 + 4; if (Math.max(a[0], a[2]) < -half || Math.max(a[1], a[3]) < -half || Math.min(a[0], a[2]) > CORE + half || Math.min(a[1], a[3]) > CORE + half) continue; lines.push(...a, L[k + 4], L[k + 5]); }
  // (LAND WITHOUT WATER: small craters, and the blocks round the young ones.)
  // (Nothing of it lies on water: a dry world's lakes stay level.)
  if (P.bare !== undefined) { const level = kind.some(isWater) ? h.slice() : null; pock(h, P.bare, l, P.f, i, j, step, (k) => { if (!isWater(kind[k])) kind[k] = LAND.ROCK; }); if (level !== null) for (let k = 0; k < h.length; k += 1) if (isWater(kind[k])) h[k] = level[k]; more = { bare: P.bare, ...(P.lakes === true ? { lakes: true as const } : {}) }; }
  return { l, f: P.f, i, j, h, kind, wet, cover, lines: Float32Array.from(lines), ...more };
}
