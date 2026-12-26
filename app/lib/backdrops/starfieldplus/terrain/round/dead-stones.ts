/**
 * LAND WITHOUT WATER: BLOCKS LIE WHERE THEY FELL. On open dust one as large as a house lies in some 0.15 square km. In three places there are up to a hundred times as many, each for a cause: round a young hole, within some twice its radius of the
 * rim (thrown out); at the foot of a steep wall (rolled down: the more, the higher and steeper it is above); in a young hit's ray. This says how many times as many, at any place, by the place alone.
 *
 * It is told once for each cell of a lattice in space (some 64 m), over a square of the finest level made here, and goes along with it to all that are made out of it: so two squares that share a cell say the same of it. Only `+ - * /`, `floor`, `sqrt`.
 */
import { hash32 } from '../noise';
import { rayAt, type Past } from '../past';
import { OUT, RELIEF, sample, type World } from '../planet';
import { CORE, EDGE, RADIUS, SIDE, facePoint, type Three } from './squares';

/** Cells along x, y and z from `lo` on, and how many times as many stones lie in each. */
export type Stones = { lo: Three; n: Three; many: Float32Array };
/** Cells of so many metres. */
const CELL = 64, S = RADIUS / CELL;
/** The past's own lattice of small craters (past.ts, `smalls`): where it begins, and how much finer each layer is. */
const FROM = 6.6, STEP = 1.9;
/** From which layer to which: radii of a thousand metres down to forty. */
const LAYERS = [9, 13] as const;
/** So young (of all hits, how many had fallen before it) that its blocks haven't been ground to dust. */
const YOUNG = 0.82;
/** A foot of a wall: the steepest rise from there, looked for so far up (metres). */
const UP = [160, 420, 1100] as const;
const smooth = (a: number, b: number, v: number): number => { const t = v <= a ? 0 : v >= b ? 1 : (v - a) / (b - a); return t * t * (3 - 2 * t); };

/** A small crater of the past: its middle, its radius (radians), and how young (0 to 1). */
export type Hole = { x: number; y: number; z: number; r: number; young: number };
/** Those of one layer whose middle lies in cells up to `about` from a place's own. */
export function holesNear(p: Past, layer: number, x: number, y: number, z: number, about: number, put: (h: Hole) => void): void {
  let s = FROM; for (let k = 0; k < layer; k += 1) s *= STEP;
  const ix = Math.floor(x * s), iy = Math.floor(y * s), iz = Math.floor(z * s), near = (s - 1.2) * (s - 1.2), far = (s + 1.2) * (s + 1.2);
  for (let cx = ix - about; cx <= ix + about; cx += 1) for (let cy = iy - about; cy <= iy + about; cy += 1) for (let cz = iz - about; cz <= iz + about; cz += 1) {
    const d = (cx + 0.5) * (cx + 0.5) + (cy + 0.5) * (cy + 0.5) + (cz + 0.5) * (cz + 0.5); if (d < near || d > far) continue; // (The ball doesn't run through it.)
    const h1 = hash32(cx ^ p.seed, cy, cz); if ((h1 & 0xffff) / 65536 > p.small) continue;
    const h2 = hash32(h1, 17, layer), mx = cx + 0.25 + (h2 & 0xffff) / 131072, my = cy + 0.25 + (h2 >>> 16) / 131072, mz = cz + 0.25 + (h1 >>> 16) / 131072, l = Math.sqrt(mx * mx + my * my + mz * mz) / s; if (l < 1 - 0.29 / s || l > 1 + 0.29 / s) continue;
    const h3 = hash32(h2, 3, layer), young = (h3 >>> 16) / 65536; if (young < YOUNG) continue;
    put({ x: mx / (l * s), y: my / (l * s), z: mz / (l * s), r: 0.33 / s / (1 + (0.9 * (h3 & 0xffff)) / 65536), young });
  }
}

/** How many times as many blocks lie at a place as on open dust: 1 to 100. */
export function stonesAt(w: World, x: number, y: number, z: number): number {
  const p = w.past; if (p === undefined) return 1; let most = 0;
  // ROUND A YOUNG HOLE: the most at its rim, none left at three radii; a few have rolled back in.
  // (Under air the small ones are worn away, and what they threw out with them.)
  if (p.dead) for (let layer = LAYERS[0]; layer <= LAYERS[1]; layer += 1) holesNear(p, layer, x, y, z, 1, (h) => {
    const d = Math.sqrt((x - h.x) * (x - h.x) + (y - h.y) * (y - h.y) + (z - h.z) * (z - h.z)) / h.r; if (d >= 3) return;
    const t = (3 - d) / 2, much = smooth(YOUNG, 0.95, h.young) * (d < 0.85 ? 0.2 : d < 1 ? 0.2 + (d - 0.85) * 5.3 : t * t); if (much > most) most = much;
  });
  // AT THE FOOT OF A WALL: straight up from here, what stands over one. (On the wall itself nothing stays that rolls.)
  const h0 = sample(w, x, y, z, 60 / RADIUS, true), g = Math.sqrt(OUT[1] * OUT[1] + OUT[2] * OUT[2] + OUT[3] * OUT[3]), own = g * RELIEF;
  if (g > 0 && own < 0.42) {
    const a = OUT[1] / g / RADIUS, b = OUT[2] / g / RADIUS, c = OUT[3] / g / RADIUS; let foot = 0;
    for (const far of UP) { const X = x + a * far, Y = y + b * far, Z = z + c * far, l = Math.sqrt(X * X + Y * Y + Z * Z), rise = (sample(w, X / l, Y / l, Z / l, (far * 0.2) / RADIUS, false) - h0) * RELIEF * RADIUS; foot = Math.max(foot, smooth(0.2, 0.42, rise / far) * smooth(30, 260, rise)); }
    foot *= 1 - smooth(0.3, 0.42, own); if (foot > most) most = foot;
  }
  if (most < 0.3 && p.rays.length > 0 && rayAt(p, x, y, z) > 0) most = 0.3;
  return 1 + 99 * most * most;
}

/** ...over a square, and a cell more to each side. */
export function stonesOf(w: World, l: number, f: number, i: number, j: number): Stones {
  const side = 2 / 4 ** l, step = side / CORE, a = -1 + i * side - EDGE * step, b = -1 + j * side - EDGE * step, wide = (SIDE - 1) * step, P: Three = [0, 0, 0], lo: Three = [9e9, 9e9, 9e9], hi: Three = [-9e9, -9e9, -9e9];
  for (const [u, v] of [[0, 0], [1, 0], [0, 1], [1, 1], [0.5, 0.5]]) { facePoint(f, a + u * wide, b + v * wide, P); for (let c = 0; c < 3; c += 1) { const q = Math.floor(P[c] * S); if (q - 1 < lo[c]) lo[c] = q - 1; if (q + 1 > hi[c]) hi[c] = q + 1; } }
  const n: Three = [hi[0] - lo[0] + 1, hi[1] - lo[1] + 1, hi[2] - lo[2] + 1], many = new Float32Array(n[0] * n[1] * n[2]).fill(1);
  for (let z = 0, k = 0; z < n[2]; z += 1) for (let y = 0; y < n[1]; y += 1) for (let x = 0; x < n[0]; x += 1, k += 1) {
    const X = (lo[0] + x + 0.5) / S, Y = (lo[1] + y + 0.5) / S, Z = (lo[2] + z + 0.5) / S, d = Math.sqrt(X * X + Y * Y + Z * Z); if (Math.abs(d - 1) * S > 0.87) continue; // (No place on the ball lies in it.)
    many[k] = stonesAt(w, X / d, Y / d, Z / d);
  }
  return { lo, n, many };
}
/** What a place has (a unit way). */
export function stonesIn(s: Stones | undefined, x: number, y: number, z: number): number {
  if (s === undefined) return 1; const a = Math.floor(x * S) - s.lo[0], b = Math.floor(y * S) - s.lo[1], c = Math.floor(z * S) - s.lo[2];
  return a < 0 || b < 0 || c < 0 || a >= s.n[0] || b >= s.n[1] || c >= s.n[2] ? 1 : s.many[(c * s.n[1] + b) * s.n[0] + a];
}
