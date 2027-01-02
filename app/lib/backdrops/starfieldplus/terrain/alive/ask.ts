/**
 * ALIVE: THE ONE DOOR for whoever draws the land (BRIEF.md, 5). `ALIVE.on`: off, and nothing here is asked and not one cell is another.
 * `markSquare` tells of each sample of one of the drawer's squares what has been done to it; `mow` cuts the tufts that stand near by. Both ask `marks.ts`, so what is grazed on the map is grazed from the hillside and at one's feet.
 */
import { LAND } from '../round/finer';
import { CORE, EDGE, SIDE } from '../round/squares';
import { N } from './land';
import { wave, type Marks } from './marks';
import type { Season } from './season';

/** The one switch. Off, every answer here is "nothing". */
export const ALIVE = { on: false };
/** What a sample has been through, as the drawer's square carries it (`Square.alive`). */
export const MARK = { NONE: 0, REGROWN: 1, SHORT: 2, PRESSED: 3, BARE: 4 } as const;
/** ...null where nobody has been. (Only from level 5 on: farther off a grazed ground is no sample wide.) */
export function markSquare(M: Marks, l: number, f: number, i: number, j: number): Uint8Array | null {
  const { P } = M.L; if (!ALIVE.on || l < 5 || f !== P.f) return null; const t = 4 ** (l - 5), u0 = (i / t - P.i) * N, v0 = (j / t - P.j) * N, step = N / t / CORE, wide = (step * P.far[0]) / 10; if (u0 >= N || v0 >= N || u0 + N / t <= 0 || v0 + N / t <= 0) return null;
  const out = new Uint8Array(SIDE * SIDE); let any = false;
  for (let y = 0; y < SIDE; y += 1) for (let x = 0; x < SIDE; x += 1) { const u = u0 + (x - EDGE) * step, v = v0 + (y - EDGE) * step; if (u < 1 || v < 1 || u >= N - 1 || v >= N - 1) continue; const way = M.trodden(u, v, wide), g = way === 2 ? 0 : M.grass(u, v).step, m = way === 2 ? MARK.BARE : g === 2 ? MARK.SHORT : way === 1 ? MARK.PRESSED : g === 1 ? MARK.REGROWN : MARK.NONE; if (m !== 0) { out[y * SIDE + x] = m; any = true; } }
  return any ? out : null;
}
/** Rows of tufts (`round/near.ts`: x, y, z, what; rank, how tall, number, in flower) as they stand after grazing: `cell` tells which cell of the piece a place of theirs is. Changes them in place. */
export function mow(M: Marks, rows: Float32Array, from: number, n: number, cell: (x: number, y: number) => readonly [number, number]): void {
  if (!ALIVE.on) return;
  for (let k = from; k < from + n * 8; k += 8) { const [u, v] = cell(rows[k], rows[k + 1]), way = M.trodden(u, v), g = M.grass(u, v); if (way === 2) { rows[k + 4] = 9; continue; } /* (It comes in nowhere.) */ rows[k + 5] *= way === 1 ? 0.3 : 1; const most = g.high / 100; if (g.step > 0 && rows[k + 5] > most) rows[k + 5] = most; if (g.step === 2 || way === 1) rows[k + 7] = -1; }
}
/** THE GROUND ITSELF where a bank is trodden down: lowers METRE's own top layer of a square (before its bed is cut into it), so all finer squares come out of it already lower. False: nothing to do there. */
export function tread(M: Marks, S: { l: number; f: number; i: number; j: number; layers?: { top: Float32Array } }): boolean {
  const { P } = M.L, top = S.layers?.top; if (!ALIVE.on || top === undefined || S.f !== P.f || M.banks.length === 0) return false; const t = 4 ** (S.l - 5), u0 = (S.i / t - P.i) * N, v0 = (S.j / t - P.j) * N, step = N / t / CORE; let any = false;
  if (!M.banks.some((b) => b.spot.u > u0 - 3 && b.spot.v > v0 - 3 && b.spot.u < u0 + N / t + 3 && b.spot.v < v0 + N / t + 3)) return false;
  for (let y = 0; y < SIDE; y += 1) for (let x = 0; x < SIDE; x += 1) { const k = y * SIDE + x, c = M.cap(u0 + (x - EDGE) * step, v0 + (y - EDGE) * step); if (c < top[k]) { top[k] = c; any = true; } }
  return any;
}
/**
 * THE SEASON on a square: `how` says for a day how much drier or wetter than the year's middle the meadow stands, and how warm it is; `season` moves the wetness it is drawn by, so its own dry crests grow in a dry summer and shrink in spring, and lays snow where it lies. No ink of its own.
 */
export type How = { /** Added to a meadow's wetness, -1 to 1. */ wet: number; /** Tenths of a degree at the piece's middle height, of the last ten days; that height (metres). */ warm: number; high: number; /** Some snow has fallen in them. */ white: boolean };
export function howIs(M: Marks, S: Season, day: number): How {
  let all = 0, now = 0, warm = 0, fell = 0; for (const v of S.thirst) all += v; for (let k = 0; k < 20; k += 1) now += S.thirst[Math.max(0, day - k)]; for (let k = 0; k < 10; k += 1) { const d = Math.max(0, day - k); warm += S.warm[d]; if (S.warm[d] < 10) fell += 1; }
  // (Straw that stands into the winter is as pale as grass that thirsts.)
  let high = 0, n = 0; for (let c = 0; c < M.L.P.high.length; c += 37) { high += M.L.P.high[c]; n += 1; } return { wet: -((now / 20 - all / S.thirst.length) / 100) * 0.5 - (S.fallen[day] / 1000) * 0.18 + (S.grown[day] > 20 && S.grown[day] < 420 ? 0.12 : 0), warm: warm / 10, high: high / n / 10, white: fell >= 3 };
}
export function season(S: { l: number; f: number; i: number; j: number; h: Float32Array; kind: Uint8Array; wet: Uint8Array; layers?: { wet: Float32Array } }, how: How): boolean {
  if (!ALIVE.on || S.l < 5) return false; const per = 4 ** (8 - S.l), own = S.layers?.wet; let any = false;
  for (let y = 0; y < SIDE; y += 1) for (let x = 0; x < SIDE; x += 1) {
    const k = y * SIDE + x, kind = S.kind[k]; if (kind >= LAND.ICE && kind <= LAND.DEEP && kind !== LAND.SALT) continue;
    // (6.5 degrees colder for each kilometre; the snow's edge is as ragged as the ground is.)
    if (how.white) { const X = (S.i * CORE + x - EDGE) * per, Y = (S.j * CORE + y - EDGE) * per, t = how.warm - 0.065 * (S.h[k] - how.high) + 9 * wave(X / 90, Y / 90, 961) + 5 * wave(X / 23, Y / 23, 962); if (t < 0) { S.kind[k] = LAND.SNOW; any = true; continue; } }
    if (kind !== LAND.GRASS && kind !== LAND.STRAW && kind !== LAND.HEATH && kind !== LAND.SEDGE) continue;
    const w = S.wet[k] / 255 + how.wet, v = Math.floor(255 * (w < 0 ? 0 : w > 1 ? 1 : w) + 0.5); if (v !== S.wet[k]) { S.wet[k] = v; any = true; } if (own !== undefined) { const o = own[k] + how.wet; own[k] = o < 0 ? 0 : o > 1 ? 1 : o; }
  }
  return any;
}
