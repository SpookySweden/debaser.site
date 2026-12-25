/**
 * ALIVE: what a herd knows of its land: one square of level 5 (some 8 to 12 km across), read once out of the sixteen squares of level 6 that lie in it, two of their samples to a cell. Whole numbers.
 * It asks no eye, no screen and no DETAIL, so it is the same land for everybody.
 */
import { CORE, EDGE, FACES, RADIUS, SIDE, type Square } from '../round/squares';
import { LAND } from '../round/finer';
import { DX, DY, clamp, whole } from './whole';

/** Cells along a piece, and samples of level 6 to a cell. */
export const N = 256;
const PER = 2;
export type Sky = { /** The year's warmth at the sea's height (degrees) and rain (0 to 1), as `skyAt` has them. */ heat: number; rain: number; /** How far the world's axis leans (radians). */ lean: number };
export type Piece = {
  f: number; i: number; j: number; seed: number;
  /** Decimetres over the sea; the steepest of it in 100; shares in 100 of meadow, wood, stone, reed. */
  high: Int32Array; steep: Uint8Array; meadow: Uint8Array; wood: Uint8Array; stone: Uint8Array; reed: Uint8Array;
  /** Water: 0 none, else how deep one wades (decimetres); 255 a lake or the sea. `drinks`: 1 where it can be drunk. */
  deep: Uint8Array; drinks: Uint8Array;
  /** How dry the ground lies, 0 to 255 wet (the squares' own). */
  wet: Uint8Array;
  /** Decimetres to each of the eight neighbours; square metres of a cell. */
  far: readonly number[]; area: number;
  /** Tenths of a degree at the sea's height; mm of rain; the sine of the latitude and of the lean, thousandths. */
  heat: number; mm: number; lat: number; lean: number;
};

/** The ground's own measure at the middle of a square: how long a step of a cell is along the face's right, how it leans, how long square to that (metres). */
export function measure(a: number, b: number, step: number): { la: number; lean: number; lb: number } {
  const m = 1 + a * a + b * b, la = Math.sqrt(1 + b * b) / m, lean = (-a * b) / (m * m) / la;
  return { la: la * step, lean: lean * step, lb: Math.sqrt((1 + a * a) / (m * m) - lean * lean) * step };
}

/** `of(i, j)`: the square of level 6 at that place of the face. `mm1`: mm of rain where the land says 1. */
export function pieceOf(f: number, i: number, j: number, seed: number, sky: Sky, of: (i: number, j: number) => Square, mm1: number): Piece {
  const M = N * N, P: Piece = { f, i, j, seed, high: new Int32Array(M), steep: new Uint8Array(M), meadow: new Uint8Array(M), wood: new Uint8Array(M), stone: new Uint8Array(M), reed: new Uint8Array(M), deep: new Uint8Array(M), drinks: new Uint8Array(M), wet: new Uint8Array(M), far: [], area: 0, heat: whole(sky.heat * 10), mm: whole(sky.rain * mm1), lat: 0, lean: whole(1000 * Math.sin(Math.abs(sky.lean))) };
  const t = 4 ** 5, a = ((i + 0.5) / t) * 2 - 1, b = ((j + 0.5) / t) * 2 - 1, F = FACES[f], y = F[1] + a * F[4] + b * F[7], step = ((2 / t) * RADIUS) / N, { la, lean, lb } = measure(a, b, step);
  P.lat = whole((1000 * y) / Math.sqrt(1 + a * a + b * b)); P.area = whole(la * lb);
  P.far = DX.map((dx, d) => { const x = dx * la + DY[d] * lean, v = DY[d] * lb; return whole(10 * Math.sqrt(x * x + v * v)); });
  const run = CORE / PER;
  for (let J = 0; J < 4; J += 1) for (let I = 0; I < 4; I += 1) {
    const S = of(i * 4 + I, j * 4 + J), s6 = step / PER;
    for (let v = 0; v < run; v += 1) for (let u = 0; u < run; u += 1) {
      const c = (J * run + v) * N + I * run + u; let h = 0, m = 0, w = 0, r = 0, e = 0, g = 0, lake = 0, wet = 0;
      for (let k = 0; k < PER * PER; k += 1) {
        const o = (v * PER + (k >> 1) + EDGE) * SIDE + u * PER + (k & 1) + EDGE, kind = S.kind[o], tree = (S.cover[o] & 127) / 127;
        const da = (S.h[o + 1] - S.h[o - 1]) / 2 / s6, db = (S.h[o + SIDE] - S.h[o - SIDE]) / 2 / s6, ga = (da * step) / la, gb = ((db - ga * (lean / step)) * step) / lb;
        h += S.h[o]; wet += S.wet[o]; g = Math.max(g, Math.sqrt(ga * ga + gb * gb));
        if (kind >= LAND.FRESH && kind <= LAND.DEEP) lake += 1;
        else { w += tree; if (kind === LAND.GRASS || kind === LAND.STRAW || kind === LAND.SEDGE || kind === LAND.HEATH) m += 1 - tree; else if (kind === LAND.MARSH || kind === LAND.REED) e += 1 - tree; else r += 1 - tree; }
      }
      P.high[c] = whole((h / 4) * 10); P.steep[c] = clamp(whole(g * 100), 0, 255); P.meadow[c] = whole(m * 25); P.wood[c] = whole(w * 25); P.reed[c] = whole(e * 25); P.stone[c] = whole(r * 25); P.wet[c] = whole(wet / 4);
      if (lake >= 2) { P.deep[c] = 255; P.meadow[c] = 0; P.wood[c] = 0; }
    }
    // The rivers: every cell a stretch goes through, so that nobody slips between two. How deep one wades by METRE's own rule (metre/lines.ts, `size`), between a straight and a pool.
    for (let k = 0; k < S.lines.length; k += 6) {
      const [x0, y0, x1, y1, half] = S.lines.subarray(k, k + 5);
      // (A thread one can step over is neither a hindrance nor a drinking place: it is dry in summer.)
      if (half < 0.8) continue;
      const size = clamp(0.16 + 0.13 * half, 0.15, 2.4), dm = clamp(whole(size * 5), 1, 200), n = 1 + Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 2);
      for (let q = 0; q <= n; q += 1) {
        const X = Math.floor(whole((I * CORE + x0 + ((x1 - x0) * q) / n) * 1024) / 1024 / PER), Y = Math.floor(whole((J * CORE + y0 + ((y1 - y0) * q) / n) * 1024) / 1024 / PER);
        if (X < 0 || Y < 0 || X >= N || Y >= N) continue;
        const c = Y * N + X; if (P.deep[c] < dm) P.deep[c] = dm;
        P.drinks[c] = 1;
      }
    }
  }
  // Lakes can be drunk from, the sea can't.
  for (let c = 0; c < M; c += 1) if (P.deep[c] === 255 && P.high[c] > 5) P.drinks[c] = 1;
  return P;
}
