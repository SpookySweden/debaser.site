/**
 * ALIVE: THE ONE DOOR for whoever draws the land (BRIEF.md, 5). `ALIVE.on`: off, and nothing here is asked and not one cell is another.
 * `markSquare` tells of each sample of one of the drawer's squares what has been done to it; `mow` cuts the tufts that stand near by. Both ask `marks.ts`, so what is grazed on the map is grazed from the hillside and at one's feet.
 */
import { CORE, EDGE, SIDE } from '../round/squares';
import { N } from './land';
import type { Marks } from './marks';

export const ALIVE = { on: false };
/** What a sample has been through, as the drawer's square carries it (`Square.alive`). */
export const MARK = { NONE: 0, REGROWN: 1, SHORT: 2, PRESSED: 3, BARE: 4 } as const;
/** ...null where nobody has been. (Only from level 5 on: farther off a grazed ground is no sample wide.) */
export function markSquare(M: Marks, l: number, f: number, i: number, j: number): Uint8Array | null {
  const { P } = M.L; if (l < 5 || f !== P.f) return null; const t = 4 ** (l - 5), u0 = (i / t - P.i) * N, v0 = (j / t - P.j) * N, step = N / t / CORE, wide = (step * P.far[0]) / 10; if (u0 >= N || v0 >= N || u0 + N / t <= 0 || v0 + N / t <= 0) return null;
  const out = new Uint8Array(SIDE * SIDE); let any = false;
  for (let y = 0; y < SIDE; y += 1) for (let x = 0; x < SIDE; x += 1) { const u = u0 + (x - EDGE) * step, v = v0 + (y - EDGE) * step; if (u < 1 || v < 1 || u >= N - 1 || v >= N - 1) continue; const way = M.trodden(u, v, wide), g = way === 2 ? 0 : M.grass(u, v).step, m = way === 2 ? MARK.BARE : g === 2 ? MARK.SHORT : way === 1 ? MARK.PRESSED : g === 1 ? MARK.REGROWN : MARK.NONE; if (m !== 0) { out[y * SIDE + x] = m; any = true; } }
  return any ? out : null;
}
/** Rows of tufts (`round/near.ts`: x, y, z, what; rank, how tall, number, in flower) as they stand after grazing: `cell` tells which cell of the piece a place of theirs is. Changes them in place. */
export function mow(M: Marks, rows: Float32Array, from: number, n: number, cell: (x: number, y: number) => readonly [number, number]): void {
  for (let k = from; k < from + n * 8; k += 8) { const [u, v] = cell(rows[k], rows[k + 1]), way = M.trodden(u, v), g = M.grass(u, v); if (way === 2) { rows[k + 4] = 9; continue; } /* (It comes in nowhere.) */ rows[k + 5] *= way === 1 ? 0.3 : 1; const most = g.high / 100; if (g.step > 0 && rows[k + 5] > most) rows[k + 5] = most; if (g.step === 2 || way === 1) rows[k + 7] = -1; }
}
/** THE GROUND ITSELF where a bank is trodden down: lowers METRE's own top layer of a square (before its bed is cut into it), so all finer squares come out of it already lower. False: nothing to do there. */
export function tread(M: Marks, S: { l: number; f: number; i: number; j: number; layers?: { top: Float32Array } }): boolean {
  const { P } = M.L, top = S.layers?.top; if (top === undefined || S.f !== P.f || M.banks.length === 0) return false; const t = 4 ** (S.l - 5), u0 = (S.i / t - P.i) * N, v0 = (S.j / t - P.j) * N, step = N / t / CORE; let any = false;
  if (!M.banks.some((b) => b.spot.u > u0 - 3 && b.spot.v > v0 - 3 && b.spot.u < u0 + N / t + 3 && b.spot.v < v0 + N / t + 3)) return false;
  for (let y = 0; y < SIDE; y += 1) for (let x = 0; x < SIDE; x += 1) { const k = y * SIDE + x, c = M.cap(u0 + (x - EDGE) * step, v0 + (y - EDGE) * step); if (c < top[k]) { top[k] = c; any = true; } }
  return any;
}
