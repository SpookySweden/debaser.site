/**
 * METRE: what a piece reads of FIELD. A PATCH is FIELD's land on its own net (a NODE is a sample of FIELD's, every fourth of ours) round about a piece, joints blended: what stands at a node hangs on
 * the place alone, so every piece that has the node has the same number there.
 */
import { facePoint } from '../tiles';
import { snoise } from '../noise';
import type { World } from '../planet';
import { ACROSS, BAND, CORE, DEEPEST, EDGE, KEEPS, WHO, nameOf, whoAt } from '../grown/ball';
import { GROUND, RADIUS, type Deep } from '../grown/deep';
import { clamp, read } from '../grown/grid';
import { NODES, metric, newMetric } from './net';

export type Fields = (name: number) => Deep;

/** Sixteen samples through a curve (Catmull and Rom's), held at the rim: as the ladder's own pieces read theirs (`deep.ts`). */
export function curved(g: Float32Array, x: number, y: number): number {
  const u = x < 1 ? 1 : x > KEEPS - 2.001 ? KEEPS - 2.001 : x;
  const v = y < 1 ? 1 : y > KEEPS - 2.001 ? KEEPS - 2.001 : y;
  const i = u | 0;
  const j = v | 0;
  const s = u - i;
  const t = v - j;
  const a0 = s * (-0.5 + s * (1 - 0.5 * s));
  const a1 = 1 + s * s * (1.5 * s - 2.5);
  const a2 = s * (0.5 + s * (2 - 1.5 * s));
  const a3 = s * s * (0.5 * s - 0.5);
  let k = (j - 1) * KEEPS + i - 1;
  let sum = t * (-0.5 + t * (1 - 0.5 * t)) * (g[k] * a0 + g[k + 1] * a1 + g[k + 2] * a2 + g[k + 3] * a3);
  k += KEEPS;
  sum += (1 + t * t * (1.5 * t - 2.5)) * (g[k] * a0 + g[k + 1] * a1 + g[k + 2] * a2 + g[k + 3] * a3);
  k += KEEPS;
  sum += t * (0.5 + t * (2 - 1.5 * t)) * (g[k] * a0 + g[k + 1] * a1 + g[k + 2] * a2 + g[k + 3] * a3);
  k += KEEPS;
  return sum + t * t * (0.5 * t - 0.5) * (g[k] * a0 + g[k + 1] * a1 + g[k + 2] * a2 + g[k + 3] * a3);
}

const P = new Float64Array(3);
/** FIELD's height at a place of a face, given in ITS samples from the face's corner (`X`, `Y`; past the face's edge too): the one way it is read. */
export function fieldHeight(fields: Fields, f: number, X: number, Y: number): number {
  const i = Math.floor(X / CORE);
  const j = Math.floor(Y / CORE);
  const u = X - i * CORE;
  const v = Y - j * CORE;
  if (i >= 0 && j >= 0 && i < ACROSS[DEEPEST] && j < ACROSS[DEEPEST] && u > BAND && v > BAND && u < CORE - BAND && v < CORE - BAND) return curved(fields(nameOf(DEEPEST, f, i, j)).h, u + EDGE, v + EDGE);
  facePoint(f, (X / NODES) * 2 - 1, (Y / NODES) * 2 - 1, P);
  const n = whoAt(DEEPEST, P[0], P[1], P[2]);
  let sum = 0;
  for (let k = 0; k < n; k += 1) sum += WHO.k[k] * curved(fields(WHO.name[k]).h, WHO.x[k], WHO.y[k]);
  return sum;
}

/** FIELD's own flat beside a river (`GROUND.FLOOR`), its beds with it. */
const flat = (k: number): number => (k === GROUND.FLOOR || k === GROUND.BED ? 1 : 0);

/**
 * `h` all over; the rest only for the nodes within `inner` of its rim, for there alone it is asked:
 * `steep` metres a metre; `hollow` how much lower than round about (metres); `east`, `north` its slope on our two square ways; `floor` 0 to 1; `over` metres over the water it drains to;
 * `soak` 0 to 1, how much drains through; `sun` 0 to 1; `kind` FIELD's own; `cold` degrees; `rain` 0 to 1; `far` eight ways' lengths of OUR samples; `along`, `skew`, `width`: `Metric`'s.
 */
export type Patch = { f: number; i0: number; j0: number; w: number; t: number; h: Float32Array; east: Float32Array; north: Float32Array; steep: Float32Array; hollow: Float32Array; floor: Float32Array; over: Float32Array; soak: Float32Array; sun: Float32Array; kind: Uint8Array; cold: Float32Array; rain: Float32Array; far: Float64Array; along: Float64Array; skew: Float64Array; width: Float64Array };

const M = newMetric();
const E = new Float64Array(3);
const DX = [1, 1, 0, -1, -1, -1, 0, 1];
const DY = [0, 1, 1, 1, 0, -1, -1, -1];
export function patchOf(fields: Fields, f: number, i0: number, j0: number, w: number, t: number, inner: number): Patch {
  const n = w * t;
  const g = (): Float32Array => new Float32Array(n);
  const p: Patch = { f, i0, j0, w, t, h: g(), east: g(), north: g(), steep: g(), hollow: g(), floor: g(), over: g(), soak: g(), sun: g(), kind: new Uint8Array(n), cold: g(), rain: g(), far: new Float64Array(n * 8), along: new Float64Array(n), skew: new Float64Array(n), width: new Float64Array(n) };
  for (let y = 0; y < t; y += 1) for (let x = 0; x < w; x += 1) p.h[y * w + x] = fieldHeight(fields, f, i0 + x, j0 + y);
  for (let y = 1; y < t - 1; y += 1) {
    const b = ((j0 + y) / NODES) * 2 - 1;
    for (let x = 1; x < w - 1; x += 1) {
      const k = y * w + x;
      const a = ((i0 + x) / NODES) * 2 - 1;
      metric(a, b, M);
      p.along[k] = M.along;
      p.skew[k] = M.skew;
      p.width[k] = M.over;
      const gx = (p.h[k + 1] - p.h[k - 1]) / 8;
      const gy = (p.h[k + w] - p.h[k - w]) / 8;
      const east = gx / M.along;
      const north = (gy - M.skew * east) / M.over;
      p.east[k] = east;
      p.north[k] = north;
      const steep = Math.sqrt(east * east + north * north);
      p.steep[k] = steep;
      if (x < inner || y < inner || x >= w - inner || y >= t - inner) continue;
      for (let d = 0; d < 8; d += 1) p.far[k * 8 + d] = Math.sqrt(M.ee * DX[d] * DX[d] + 2 * M.ff * DX[d] * DY[d] + M.gg * DY[d] * DY[d]);
      p.hollow[k] = (p.h[k + 1] + p.h[k - 1] + p.h[k + w] + p.h[k - w]) / 4 - p.h[k];
      facePoint(f, a, b, P);
      const m = whoAt(DEEPEST, P[0], P[1], P[2]);
      let soak = 0;
      for (let q = 0; q < m; q += 1) {
        const o = fields(WHO.name[q]);
        const at = Math.floor(WHO.y[q] + 0.5) * KEEPS + Math.floor(WHO.x[q] + 0.5);
        const s = WHO.k[q];
        p.floor[k] += s * flat(o.ground[at]);
        p.over[k] += (s * o.up[at]) / 10;
        soak += s * clamp((Math.sqrt(o.water[at]) / (10 + 260 * steep)) * 1.1, 0, 1);
        p.cold[k] += s * read(o.heat, 5, WHO.x[q] / 40, WHO.y[q] / 40);
        p.rain[k] += s * read(o.wet, 5, WHO.x[q] / 40, WHO.y[q] / 40);
        if (q === 0) p.kind[k] = o.ground[at];
      }
      p.soak[k] = soak * 0.75;
      p.cold[k] -= p.h[k] * 0.0065;
      // THE SUN OVER A YEAR, half way up in the south (north of the line; south of it in the north; on it, overhead): how much of it a slope that lies so gets.
      const [px, py, pz] = [P[0], P[1], P[2]];
      facePoint(f, a + 1e-4, b, E);
      let e0 = E[0] - px;
      let e1 = E[1] - py;
      let e2 = E[2] - pz;
      const l = Math.sqrt(e0 * e0 + e1 * e1 + e2 * e2);
      e0 /= l;
      e1 /= l;
      e2 /= l;
      facePoint(f, a, b + 1e-4, E);
      let n0 = E[0] - px;
      let n1 = E[1] - py;
      let n2 = E[2] - pz;
      const dot = n0 * e0 + n1 * e1 + n2 * e2;
      n0 -= dot * e0;
      n1 -= dot * e1;
      n2 -= dot * e2;
      n1 /= Math.sqrt(n0 * n0 + n1 * n1 + n2 * n2);
      const poleward = (east * e1 + north * n1) / Math.sqrt(Math.max(0.01, 1 - py * py));
      p.sun[k] = clamp(((1 + poleward * 1.15 * clamp(py * 2.2, -1, 1)) / Math.sqrt(1 + steep * steep)) * 0.5, 0, 1);
    }
  }
  return p;
}
/** What lies between four nodes, evenly: (u, v) in nodes of the patch. */
export function between(g: Float32Array, w: number, u: number, v: number): number {
  const i = Math.floor(u);
  const j = Math.floor(v);
  const s = u - i;
  const t = v - j;
  const k = j * w + i;
  return (g[k] * (1 - s) + g[k + 1] * s) * (1 - t) + (g[k + w] * (1 - s) + g[k + w + 1] * s) * t;
}

/** Noise fixed to the place (a unit point), its waves so many metres long. (Always a fixed number of them: the ball is a million waves round, and a hundred-thousandth more in length would shift them all.) */
export function grain(w: World, which: 0 | 1 | 2 | 3, metres: number, x: number, y: number, z: number, off = 0): number {
  const k = RADIUS / metres;
  return snoise(which === 0 ? w.hillNoise : which === 1 ? w.ridgeNoise : which === 2 ? w.warpNoise : w.contNoise, x * k + off, y * k, z * k);
}
