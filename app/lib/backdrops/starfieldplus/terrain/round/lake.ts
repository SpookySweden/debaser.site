/**
 * WATER THAT GATHERS (docs/lanes/hand-on-the-land/BRIEF.md, "How it works"): A LAKE IS ONE NUMBER, how high its water stands. The land's shape is known; so whoever knows the rock, when it shut the river and how much water comes, knows the lake at any
 * moment, the same for everybody and backwards too. No steps, no simulation. No card here, and nothing of the page: a helper can run it.
 *
 * THE BASIN. From the river above the rock the ground is taken in by its height, the lowest first; each place is given the level from which on it is under water (`from`: not its own height, but the highest place on the best way to it). The first place that
 * leads on down beyond the rim, to the river below or off the map, ends it: that is the SILL.
 */
import { CORE, EDGE, FACES, RADIUS, SIDE, dot, nameOf, type Square, type Three } from './squares';

/** Three maps, one in the other, `CELLS` places a side: how far apart (metres) and the level of the squares they are read from. */
export const CELLS = 512;
export const MAPS = [{ one: 6, level: 7 }, { one: 24, level: 6 }, { one: 96, level: 5 }] as const;
/** What a square metre of land gives a river, metres a second: half a metre of rain in a year that doesn't go up again. */
export const RUNS = 0.5 / 31_557_600;
/** No place: never under water, or no river. */
export const NEVER = 1e9;
type Get = (l: number, f: number, i: number, j: number) => Square | null;
/** A frame on the ball: east, north, up (the hand's own). */
export type Frame = readonly [Three, Three, Three];

/** Which square of a level a place of the frame lies in, and where in it. */
const ON = { l: 0, f: 0, i: 0, j: 0, p: 0, q: 0 };
function onto(F: Frame, l: number, x: number, y: number): typeof ON {
  const X = F[2][0] + (x * F[0][0] + y * F[1][0]) / RADIUS, Y = F[2][1] + (x * F[0][1] + y * F[1][1]) / RADIUS, Z = F[2][2] + (x * F[0][2] + y * F[1][2]) / RADIUS; let f = 0, top = -1; for (let k = 0; k < 6; k += 1) { const G = FACES[k], d = X * G[0] + Y * G[1] + Z * G[2]; if (d > top) { top = d; f = k; } }
  const G = FACES[f], t = 4 ** l, a = ((X * G[3] + Y * G[4] + Z * G[5]) / top + 1) / 2 * t, b = ((X * G[6] + Y * G[7] + Z * G[8]) / top + 1) / 2 * t; ON.l = l; ON.f = f; ON.i = Math.floor(a); ON.j = Math.floor(b); ON.p = (a - ON.i) * CORE + EDGE; ON.q = (b - ON.j) * CORE + EDGE; return ON;
}
/** Heights read from squares, the last one kept in hand. `lacks`: names of those that aren't here yet. */
export class Ground {
  readonly lacks = new Set<string>();
  private name = ''; private S: Square | null = null; private l = -1; private f = -1; private i = -1; private j = -1;
  constructor(readonly F: Frame, private readonly get: Get) {}
  at(l: number, x: number, y: number): number {
    const o = onto(this.F, l, x, y); if (o.l !== this.l || o.f !== this.f || o.i !== this.i || o.j !== this.j) { this.S = this.get(l, o.f, o.i, o.j); this.l = l; this.f = o.f; this.i = o.i; this.j = o.j; if (this.S === null) this.lacks.add(nameOf(l, o.f, o.i, o.j)); }
    if (this.S === null) return Number.NaN; const h = this.S.h, c = Math.floor(o.p), r = Math.floor(o.q), s = o.p - c, w = o.q - r, k = r * SIDE + c; return (h[k] * (1 - s) + h[k + 1] * s) * (1 - w) + (h[k + SIDE] * (1 - s) + h[k + SIDE + 1] * s) * w;
  }
  /** The square there. */
  square(l: number, x: number, y: number): Square | null { const o = onto(this.F, l, x, y), S = this.get(l, o.f, o.i, o.j); if (S === null) this.lacks.add(nameOf(l, o.f, o.i, o.j)); return S; }
}

/** A stretch of river in the frame: from, to, half as wide as it is, the land whose water it carries (square metres). */
type Stretch = [number, number, number, number, number, number];
/** The river's stretches at a level, from the squares about a place, those that carry at least `least`. */
export function stretches(G: Ground, l: number, x: number, y: number, half: number, least: number): Stretch[] {
  const out: Stretch[] = [], seen = new Set<Square>(), step = ((2 / 4 ** l) * RADIUS) / 3, F = G.F, n = Math.ceil(half / step);
  for (let b = -n; b <= n; b += 1) for (let a = -n; a <= n; a += 1) {
    const S = G.square(l, x + a * step, y + b * step); if (S === null || seen.has(S)) continue; seen.add(S); const T = FACES[S.f], t = 4 ** l, L = S.lines;
    const place = (u: number, v: number): [number, number] => { const p = -1 + (2 * (S.i + u / CORE)) / t, q = -1 + (2 * (S.j + v / CORE)) / t, P = [0, 1, 2].map((c) => T[c] + p * T[3 + c] + q * T[6 + c]), d = dot(P, F[2]) / RADIUS; return [dot(P, F[0]) / d, dot(P, F[1]) / d]; };
    for (let k = 0; k < L.length; k += 6) { if (L[k + 5] < least) continue; const u = (L[k] + L[k + 2]) / 2, v = (L[k + 1] + L[k + 3]) / 2; if (u < 0 || v < 0 || u >= CORE || v >= CORE) continue; /* (its own only: a neighbour has the rest) */ const p = place(L[k], L[k + 1]), q = place(L[k + 2], L[k + 3]); out.push([p[0], p[1], q[0], q[1], L[k + 4], L[k + 5]]); }
  }
  return out;
}
/** The river's way on from a stretch, downward or up: x, y, metres along it, half as wide, land; eight thousand steps at the most. */
export type Course = { x: number; y: number; along: number; half: number; land: number }[];
export function follow(all: readonly Stretch[], from: Stretch, down: boolean, most: number, reach: number): Course {
  const net = new Map<number, Stretch[]>(), N = reach * 4, key = (x: number, y: number): number => Math.floor(x / N) * 65536 + Math.floor(y / N), e = down ? 0 : 2; for (const s of all) { const k = key(s[e], s[e + 1]), g = net.get(k); if (g === undefined) net.set(k, [s]); else g.push(s); }
  const out: Course = [], used = new Set<Stretch>(); let s: Stretch | null = from, along = 0; if (from !== undefined) out.push({ x: from[down ? 0 : 2], y: from[down ? 1 : 3], along: 0, half: from[4], land: from[5] });
  while (s !== null && along < most && out.length < 8000) {
    used.add(s); const x: number = s[down ? 2 : 0], y: number = s[down ? 3 : 1]; along += Math.hypot(s[2] - s[0], s[3] - s[1]); out.push({ x, y, along, half: s[4], land: s[5] }); let best: Stretch | null = null, by = -1;
    for (let b = -1; b <= 1; b += 1) for (let a = -1; a <= 1; a += 1) for (const o of (net.get(key(x + a * N, y + b * N)) ?? []) as Stretch[]) { if (used.has(o)) continue; const d = Math.hypot(o[e] - x, o[e + 1] - y); if (d > reach || o[5] < s[5] * (down ? 0.9 : 0.4)) continue; const w = o[5] / (1 + d); if (w > by) { by = w; best = o; } }
    s = best;
  }
  return out;
}

/** What a basin holds: by level, from `low` on, every `STEP` metres: how much ground is under water (square metres) and how much water (cubic metres). */
export const STEP = 0.05;
export type Basin = { map: number; x0: number; y0: number; one: number; /** From which level on a place is under water. */ from: Float32Array; /** The ground there. */ ground: Float32Array; low: number; sill: number; sillAt: [number, number]; wide: number; /** The way down from the sill to where it meets the river again: x, y, how high. */ way: [number, number, number][]; area: Float64Array; holds: Float64Array; /** Its water reached the map's end: a hollow larger than this stays a rising river. */ open: boolean };

/** The heap: places by the level at which water comes to them. */
class Heap { private k = new Float64Array(1024); private v = new Int32Array(1024); n = 0; push(key: number, val: number): void { if (this.n === this.k.length) { const k = new Float64Array(this.n * 2), v = new Int32Array(this.n * 2); k.set(this.k); v.set(this.v); this.k = k; this.v = v; } let i = this.n; this.n += 1; const { k, v } = this; while (i > 0) { const p = (i - 1) >> 1; if (k[p] < key || (k[p] === key && v[p] <= val)) break; k[i] = k[p]; v[i] = v[p]; i = p; } k[i] = key; v[i] = val; } top = 0; pop(): number { const { k, v } = this, out = v[0]; this.top = k[0]; this.n -= 1; const key = k[this.n], val = v[this.n]; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= this.n) break; if (c + 1 < this.n && (k[c + 1] < k[c] || (k[c + 1] === k[c] && v[c + 1] < v[c]))) c += 1; if (k[c] > key || (k[c] === key && v[c] >= val)) break; k[i] = k[c]; v[i] = v[c]; i = c; } k[i] = key; v[i] = val; return out; } }

/**
 * The basin above a rock at (x, y), on one of the maps. `seed`: a place of the river above it; `below`: the river's way beneath it, which nothing of the lake may touch. Null: ground is still lacking (`G.lacks`).
 */
export function basinOf(G: Ground, map: number, x: number, y: number, seed: readonly [number, number], below: Course, most: number): Basin | null {
  const { one, level } = MAPS[map], n = CELLS, x0 = Math.round(x / one - n / 2) * one, y0 = Math.round(y / one - n / 2) * one, ground = new Float32Array(n * n).fill(Number.NaN), from = new Float32Array(n * n).fill(NEVER), out = new Uint8Array(n * n), at = (px: number, py: number): number => { const c = Math.floor((px - x0) / one), r = Math.floor((py - y0) / one); return c < 1 || r < 1 || c >= n - 1 || r >= n - 1 ? -1 : r * n + c; };
  const high = (k: number): number => { const h = ground[k]; if (!Number.isNaN(h)) return h; return (ground[k] = G.at(level, x0 + ((k % n) + 0.5) * one, y0 + (Math.floor(k / n) + 0.5) * one)); };
  for (let k = 1; k < below.length; k += 1) { const a = below[k - 1], b = below[k], m = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / (one * 0.5))); for (let t = 0; t <= m; t += 1) { const q = at(a.x + ((b.x - a.x) * t) / m, a.y + ((b.y - a.y) * t) / m); if (q >= 0) out[q] = 1; } }
  const s = at(seed[0], seed[1]); if (s < 0) return null; const low = high(s), H = new Heap(), order: number[] = []; if (Number.isNaN(low)) return null; H.push(low, s); from[s] = low; let sill = low + most, sillK = s, open = false, lip = s; const came = new Int32Array(n * n).fill(-1);
  while (H.n > 0) {
    const k = H.pop(), l = H.top; if (l >= low + most) break; const c = k % n, r = (k / n) | 0; if (out[k] === 1 || c < 2 || r < 2 || c >= n - 2 || r >= n - 2) { sill = l; sillK = k; open = out[k] !== 1; break; } order.push(k);
    for (let e = 0; e < 8; e += 1) { const d = e < 4 ? (e === 0 ? 1 : e === 1 ? -1 : e === 2 ? n : -n) : e === 4 ? n + 1 : e === 5 ? n - 1 : e === 6 ? 1 - n : -n - 1, q = k + d; if (from[q] < NEVER) continue; if (e > 3) { /* (Water goes slantwise only where one of the two between lets it: a wall one place thick holds.) */ const a = high(k + (d > 0 ? n : -n)), b = high(k + (e === 4 || e === 6 ? 1 : -1)); if (Math.min(a, b) > Math.max(l, high(q)) ) continue; } const h = high(q); if (Number.isNaN(h)) return null; from[q] = Math.max(l, h); came[q] = k; H.push(from[q], q); }
  }
  // The sill itself: back from where it led out to the last place that stood as high.
  for (let k = sillK; k >= 0; k = came[k]) if (ground[k] >= sill - 1e-6) { lip = k; break; }
  const way: [number, number, number][] = []; for (let k = sillK; k >= 0; k = came[k]) { way.push([x0 + ((k % n) + 0.5) * one, y0 + (Math.floor(k / n) + 0.5) * one, high(k)]); if (k === lip) break; } way.reverse();
  const rows = Math.max(2, Math.ceil((sill - low) / STEP) + 1), area = new Float64Array(rows), holds = new Float64Array(rows), A = one * one; for (const k of order) { if (from[k] >= sill) { from[k] = NEVER; continue; } const a = Math.ceil((from[k] - low) / STEP - 1e-9); if (a < rows) { area[a] += A; holds[a] += A * (from[k] - ground[k]) + A * (a * STEP - (from[k] - low)); } }
  // (Each row: what is under water at that level, and what it holds. A hollow behind a bar comes in at once, at the bar's height.)
  { let a = 0, v = 0; for (let k = 0; k < rows; k += 1) { v += a * STEP + holds[k]; a += area[k]; area[k] = a; holds[k] = v; } }
  // What was only looked at and never reached is dry; a dry place BESIDE water keeps its neighbour's level, so that the shore is the land's own line and not the map's steps.
  const wet = new Uint8Array(n * n); for (const k of order) if (from[k] < NEVER) wet[k] = 1; for (let k = 0; k < n * n; k += 1) if (wet[k] === 0) from[k] = NEVER;
  for (const k of order) if (wet[k] === 1) for (const d of [1, -1, n, -n, n + 1, n - 1, 1 - n, -n - 1]) { const q = k + d; if (wet[q] === 0 && out[q] === 0 && high(q) > sill - 0.02) from[q] = Math.min(from[q], from[k]); }
  let wide = 0; for (const d of [1, -1, n, -n]) for (let k = lip, m = 0; m < 12; m += 1, k += d) { if (ground[k] < sill + 0.4) wide += one / 2; else break; }
  return { map, x0, y0, one, from, ground, low, sill, sillAt: [x0 + ((lip % n) + 0.5) * one, y0 + (Math.floor(lip / n) + 0.5) * one], wide: Math.max(one, wide), way, area, holds, open };
}
/** How high the water stands when so much has run in; the table's rows, evenly between by the ground that goes under. */
export function levelFor(b: Basin, water: number): number {
  const { holds, area, low, sill } = b, n = holds.length; if (water <= 0) return low; if (water >= holds[n - 1]) return sill; let a = 0, z = n - 1; while (z - a > 1) { const m = (a + z) >> 1; if (holds[m] <= water) a = m; else z = m; }
  const v = water - holds[a], A = area[a], more = holds[z] - holds[a] - A * STEP; /* (what a level's rise takes in beside the ground already wet) */ if (more <= 1e-9) return Math.min(sill, low + (a + v / Math.max(1e-9, A * STEP)) * STEP);
  const p = A * STEP, u = (-p + Math.sqrt(p * p + 4 * more * v)) / (2 * more); return Math.min(sill, low + (a + Math.min(1, u)) * STEP);
}
/** ...and the other way: what stands there at a level. */
export function heldAt(b: Basin, level: number): number { const u = Math.min(b.holds.length - 1, Math.max(0, (level - b.low) / STEP)), a = Math.min(b.holds.length - 2, Math.floor(u)), t = u - a, p = b.area[a] * STEP; return b.holds[a] + p * t + (b.holds[a + 1] - b.holds[a] - p) * t * t; }
