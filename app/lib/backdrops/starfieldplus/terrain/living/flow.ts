/**
 * LIVING: WHERE WATER GOES on a piece: for each cell the next one down, in the order of height; which cells are brooks, which brook a cell drains to and how high it lies over it; how much land beyond the piece's edge sends its water in. Worked out once. Whole numbers.
 */
import { CORE, type Square } from '../round/squares';
import { N, type Piece } from '../alive/land';
import { DX, DY, whole } from '../alive/whole';
import { LIVE } from './laws';

export type Flow = {
  /** Every cell, from the highest down; the cell its water goes to (-1: out of the piece). */
  order: Int32Array; to: Int32Array;
  /** Cells that drain to it, those beyond the edge too. */
  gathers: Int32Array; brook: Uint8Array; /** 1: a hollow, water stands here before it goes on. */ pit: Uint8Array; /** The brook a cell's water reaches first, and decimetres over it. */ at: Int32Array; over: Int32Array;
  /** Where land beyond the edge sends its water in: the cell, how many cells of land. */
  inlets: readonly (readonly [number, number])[];
  /** Square metres its greatest river drains. */ great: number;
  /** Metres from bank to bank and decimetres from bed to bank. */
  wide: Float32Array; bank: Float32Array;
  /** Shelter from a wind from each of eight sides: how much new snow lies there, 1,000 the mean. */
  shelter: (wind: number) => Uint16Array;
};
/** `of`: the squares of level 6, for their rivers and how much land each drains. */
export function flowOf(P: Piece, of: (i: number, j: number) => Square): Flow {
  const M = N * N, { high, deep, far, area } = P, drains = new Float64Array(M), g = new Int32Array(M), level = new Int32Array(M).fill(-1), to = new Int32Array(M).fill(-1);
  for (let J = 0; J < 4; J += 1) for (let I = 0; I < 4; I += 1) { const { lines } = of(P.i * 4 + I, P.j * 4 + J); for (let k = 0; k < lines.length; k += 6) { const n = 1 + Math.ceil(Math.max(Math.abs(lines[k + 2] - lines[k]), Math.abs(lines[k + 3] - lines[k + 1])) * 2); for (let q = 0; q <= n; q += 1) { const X = Math.floor(whole((I * CORE + lines[k] + ((lines[k + 2] - lines[k]) * q) / n) * 1024) / 2048), Y = Math.floor(whole((J * CORE + lines[k + 1] + ((lines[k + 3] - lines[k + 1]) * q) / n) * 1024) / 2048); if (X < 0 || Y < 0 || X >= N || Y >= N) continue; const c = Y * N + X; if (drains[c] < lines[k + 5]) drains[c] = lines[k + 5]; } } }
  // The bed is cut a little into the land, so that water finds the river the land has; the greater the river the deeper.
  for (let c = 0; c < M; c += 1) g[c] = high[c] * 8 - (drains[c] > 0 ? 160 + whole(Math.sqrt(drains[c]) / 40) : 0);
  // FILL: from the edge inward, always the lowest first (a heap; of two alike the one asked first).
  const heap: number[] = [], put = (v: number): void => { let k = heap.length; heap.push(v); while (k > 0) { const p = (k - 1) >> 1; if (heap[p] <= v) break; heap[k] = heap[p]; k = p; } heap[k] = v; }, pull = (): number => { const top = heap[0], v = heap.pop()!, n = heap.length; if (n > 0) { let k = 0; for (;;) { let q = 2 * k + 1; if (q >= n) break; if (q + 1 < n && heap[q + 1] < heap[q]) q += 1; if (heap[q] >= v) break; heap[k] = heap[q]; k = q; } heap[k] = v; } return top; };
  const LOW = 1 << 20, key = (c: number): number => (level[c] + LOW) * 65536 + c;
  for (let c = 0; c < M; c += 1) { const x = c % N, y = (c - x) / N; if (x === 0 || y === 0 || x === N - 1 || y === N - 1) { level[c] = g[c]; put(key(c)); } }
  const seen = new Uint8Array(M); for (let c = 0; c < M; c += 1) { const x = c % N, y = (c - x) / N; if (x === 0 || y === 0 || x === N - 1 || y === N - 1) seen[c] = 1; }
  while (heap.length > 0) { const c = pull() % 65536, x = c % N, y = (c - x) / N; for (let d = 0; d < 8; d += 1) { const X = x + DX[d], Y = y + DY[d]; if (X < 0 || Y < 0 || X >= N || Y >= N) continue; const q = Y * N + X; if (seen[q] === 1) continue; seen[q] = 1; level[q] = Math.max(g[q], level[c] + 1); to[q] = c; put(key(q)); } }
  // DOWN THE STEEPEST, where anything lies lower.
  for (let c = 0; c < M; c += 1) { const x = c % N, y = (c - x) / N; let best = 0; for (let d = 0; d < 8; d += 1) { const X = x + DX[d], Y = y + DY[d]; if (X < 0 || Y < 0 || X >= N || Y >= N) continue; const q = Y * N + X, fall = ((level[c] - level[q]) * 1000) / far[d]; if (fall > best) { best = fall; to[c] = q; } } }
  const keys = new Float64Array(M); for (let c = 0; c < M; c += 1) keys[c] = (LOW * 4 - level[c]) * 65536 + c; keys.sort(); const order = Int32Array.from(keys, (k) => k % 65536);
  // HOW MUCH LAND. Where a river the land knows comes in over the edge with more than the piece itself has given it, the rest comes from beyond.
  const gathers = new Int32Array(M).fill(1), inlets: [number, number][] = [], told = new Uint8Array(M), rim = (c: number): boolean => { const x = c % N, y = (c - x) / N; return x < 4 || y < 4 || x > N - 5 || y > N - 5; };
  for (const c of order) {
    const all = drains[c] / area;
    if (told[c] === 0 && all > 300 && rim(c) && to[c] >= 0 && gathers[c] < all * 0.7) {
      const more = whole(all - gathers[c]); inlets.push([c, more]); gathers[c] += more;
      // (The same river's other cells along the edge, and it where it goes on or leaves again, are not another one.)
      const walk = [c]; told[c] = 1; for (const e of walk) { const x = e % N, y = (e - x) / N; for (let d = 0; d < 8; d += 1) { const X = x + DX[d], Y = y + DY[d]; if (X < 0 || Y < 0 || X >= N || Y >= N) continue; const q = Y * N + X; if (told[q] === 0 && drains[q] > drains[c] * 0.6) { told[q] = 1; walk.push(q); } } }
    }
    if (to[c] >= 0) gathers[to[c]] += gathers[c];
  }
  const pit = new Uint8Array(M); for (let c = 0; c < M; c += 1) if (level[c] - g[c] >= 4 && deep[c] !== 255) pit[c] = 1;
  const brook = new Uint8Array(M), at = new Int32Array(M).fill(-1), over = new Int32Array(M), wide = new Float32Array(M), bank = new Float32Array(M);
  for (let c = 0; c < M; c += 1) { if (deep[c] === 255 || gathers[c] >= LIVE.begins) brook[c] = 1; const half = 0.00105 * Math.sqrt(gathers[c] * area); wide[c] = 2 * half; bank[c] = 10 * (0.16 + 0.13 * half); }
  for (let k = M - 1; k >= 0; k -= 1) { const c = order[k]; at[c] = brook[c] === 1 ? c : to[c] >= 0 ? at[to[c]] : -1; over[c] = at[c] < 0 ? 9999 : Math.max(0, high[c] - high[at[c]]); }
  /* SHELTER: how high the land stands upwind within some 400 m, against how high it stands downwind. Behind a ridge the snow comes down, before it it is blown on. */
  const had = new Map<number, Uint16Array>(), shelter = (wind: number): Uint16Array => { const was = had.get(wind); if (was !== undefined) return was; const out = new Uint16Array(M), f = new Float64Array(M); let sum = 0;
    for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1) { const c = y * N + x; let up = 0, down = 0; for (let k = 2; k <= 12; k += 2) { const a = x - DX[wind] * k, b = y - DY[wind] * k, u = x + DX[wind] * k, v = y + DY[wind] * k; if (a >= 0 && b >= 0 && a < N && b < N) up = Math.max(up, ((high[b * N + a] - high[c]) * 100) / (far[wind] * k)); if (u >= 0 && v >= 0 && u < N && v < N) down = Math.max(down, ((high[v * N + u] - high[c]) * 100) / (far[wind] * k)); } const s = Math.max(-1, Math.min(1, (up - down) / 25)); f[c] = s > 0 ? 1 + (LIVE.lee - 1) * s : 1 + (1 - LIVE.bare) * s; sum += f[c]; }
    for (let c = 0; c < M; c += 1) out[c] = whole((f[c] * 1000 * M) / sum); had.set(wind, out); return out; };
  return { order, to, gathers, brook, pit, at, over, inlets, great: drains.reduce((a, b) => Math.max(a, b), 0), wide, bank, shelter };
}
