/**
 * LAND FOR EVERYBODY, THE DOOR (`starfieldplus/terrain/land-at.ts`): what the shown land has at a place, in the words of whoever asks there: its height, its slope, its water, its kind. While the new land is over today's, whoever reads the
 * ground (`cyclical/ground-words.ts`: what one stands on, how far a river is, where the corner's word sends one) hears of the land he sees and of no other. Only what is there already is read: nothing is grown for asking.
 */
import type { Files } from './fly-the-land-on';
import { BIOME, type Biome } from './starfieldplus/terrain/biome';
import { WATER, type Land } from './starfieldplus/terrain/land-at';
import { RELIEF } from './starfieldplus/terrain/planet';
import { LAND } from './starfieldplus/terrain/round/finer';
import { CORE, EDGE, FACES, RADIUS, SIDE, dot, type Square, type Three } from './starfieldplus/terrain/round/squares';

/** Metres to a height of 1. */
const TALL = RELIEF * RADIUS;
/** The record's kinds as today's. */
const AS: Record<number, Biome> = {
  [LAND.GRASS]: BIOME.GRASS, [LAND.STRAW]: BIOME.SAVANNA, [LAND.MOSS]: BIOME.TUNDRA, [LAND.MARSH]: BIOME.WETLAND, [LAND.BROAD]: BIOME.FOREST, [LAND.NEEDLE]: BIOME.BOREAL, [LAND.CRUST]: BIOME.COLD_DESERT, [LAND.SOIL]: BIOME.COLD_DESERT,
  [LAND.ROCK]: BIOME.ROCK, [LAND.SAND]: BIOME.SAND, [LAND.SNOW]: BIOME.SNOW, [LAND.ICE]: BIOME.ICE, [LAND.SALT]: BIOME.SALT, [LAND.FRESH]: BIOME.SEA, [LAND.SHALLOWS]: BIOME.SHELF, [LAND.SEA]: BIOME.SEA, [LAND.DEEP]: BIOME.DEEP,
};
/** The finest square there is of a place that is no finer than asked for, and where in it the place lies (its samples). */
export function squareAt(files: Files, p: Three, wide: number): { S: Square; u: number; v: number; step: number; F: readonly number[] } | null {
  let f = 0, top = -1; FACES.forEach((F, k) => { const d = dot(p, F.slice(0, 3)); if (d > top) { top = d; f = k; } });
  const F = FACES[f], a = (dot(p, F.slice(3, 6)) / top + 1) / 2, b = (dot(p, F.slice(6, 9)) / top + 1) / 2;
  for (let l = Math.max(0, Math.min(8, Math.ceil(Math.log(2 / CORE / Math.max(1e-7, wide)) / Math.log(4)))); l >= 0; l -= 1) {
    const t = 4 ** l, i = Math.min(t - 1, Math.floor(a * t)), j = Math.min(t - 1, Math.floor(b * t)), S = files.get(l, f, i, j);
    if (S !== null) return { S, u: (a * t - i) * CORE + EDGE, v: (b * t - j) * CORE + EDGE, step: 2 / t / CORE, F };
  }
  return null;
}
/** The shown land at a unit point, into `to`. False: there is no square of it yet. */
export function liesAt(files: Files, x: number, y: number, z: number, wide: number, to: Land): boolean {
  const at = squareAt(files, [x, y, z], wide); if (at === null) return false;
  const { S, u, v, step, F } = at, c = Math.min(SIDE - 2, u | 0), r = Math.min(SIDE - 2, v | 0), s = u - c, t = v - r, k = r * SIDE + c, H = S.h;
  const h = (H[k] * (1 - s) + H[k + 1] * s) * (1 - t) + (H[k + SIDE] * (1 - s) + H[k + SIDE + 1] * s) * t, own = S.kind[Math.round(v) * SIDE + Math.round(u)] ?? LAND.GRASS;
  // (Its slope along the face's own two ways, laid on the ball: heights a radian.)
  const du = ((H[k + 1] - H[k]) * (1 - t) + (H[k + SIDE + 1] - H[k + SIDE]) * t) / TALL / step, dv = ((H[k + SIDE] - H[k]) * (1 - s) + (H[k + SIDE + 1] - H[k + 1]) * s) / TALL / step, G = [0, 1, 2].map((n) => F[3 + n] * du + F[6 + n] * dv), out = G[0] * x + G[1] * y + G[2] * z;
  [x, y, z].forEach((n, m) => { to.slope[m] = G[m] - out * n; });
  to.h = h / TALL; to.steep = Math.hypot(to.slope[0], to.slope[1], to.slope[2]) * RELIEF; to.kind = AS[own] ?? BIOME.GRASS; to.grown = true; to.ice = 0; to.tongue = 9; to.river = 9; to.frozen = false; to.water = WATER.none; to.deep = 0; to.wide = 0;
  // The nearest river: its middle, half as wide as it is, in the square's own samples.
  const L = S.lines, metre = step * RADIUS; let near = 9e9, half = 0;
  for (let n = 0; n + 5 < L.length; n += 6) { const ax = L[n] + EDGE, ay = L[n + 1] + EDGE, bx = L[n + 2] + EDGE - ax, by = L[n + 3] + EDGE - ay, q = Math.min(1, Math.max(0, ((u - ax) * bx + (v - ay) * by) / Math.max(1e-9, bx * bx + by * by))), d = Math.hypot(u - ax - bx * q, v - ay - by * q) * metre; if (d - L[n + 4] < near - half) { near = d; half = L[n + 4]; } }
  to.river = near / RADIUS;
  if (own === LAND.SHALLOWS || own === LAND.SEA || own === LAND.DEEP) { to.water = WATER.sea; to.wide = 9; to.deep = Math.max(0, -to.h); to.h = Math.min(0, to.h); }
  else if (near <= Math.max(half, wide * RADIUS * 0.5)) { to.water = WATER.river; to.wide = (2 * half) / RADIUS; to.deep = (half * 0.06) / TALL; to.kind = BIOME.SEA; }
  else if (own === LAND.FRESH) { to.water = WATER.lake; to.wide = 9; to.deep = 10 / TALL; }
  return true;
}
