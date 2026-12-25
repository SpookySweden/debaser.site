import { besideOf, type Run } from './web-zoom';
import type { Lies } from './under-bend';

/** INTO THE ROPE: a run's cloth laid into squares, as single points between its dots: what the galaxies look for their threads in (`under-bend.ts`). */
type V3 = readonly [number, number, number];
const BLOCK = [1, 0.5, 0.5];
const near = (v: number, span: number): number => v - span * Math.round(v / span);

/** `middle`: of the squares; `many`: points to a piece of cloth; `bend`: where a point goes first (in place), and `before`: where the middle's own piece lies before that: the cloth is looked for about there. The whole block's goes round. */
export function liesOf(run: Run, middle: V3, dim: readonly [number, number, number], cell: number, many: number, bend: ((p: Float64Array) => void) | null, before: V3 = middle): Lies {
  run.beside ??= besideOf(run.q);
  const { dots, r, beside, q } = run;
  const round = run.above === null;
  const [nx, ny, nz] = dim;
  const at = new Float32Array(nx * ny * nz);
  const from = [0, 1, 2].map((c) => middle[c] - (dim[c] * cell) / 2) as unknown as V3;
  // (The bend presses cloth together by a quarter at most: so much more of it may come in.)
  const half = dim.map((n) => ((n * cell) / 2) * (bend === null ? 1 : 1.4) + 2 * run.d);
  const m = run.middle.map((v, c) => v - before[c]);
  const rrr = r * r * r;
  const c = new Int32Array(8);
  const p = new Float64Array(3);
  const box = new Float64Array(24);
  let seed = 7;
  const dice = (): number => {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
    return (seed >>> 8) / 16777216;
  };
  for (let i = 0, o = 0; i < q.length / 3; i += 1) for (let z = 0; z < r; z += 1) for (let y = 0; y < r; y += 1) for (let x = 0; x < r; x += 1, o += 4) {
    let a = dots[o + 2] + m[2];
    if (round) a = near(a, BLOCK[2]);
    if (a > half[2] || a < -half[2]) continue;
    a = dots[o] + m[0];
    if (round) a = near(a, BLOCK[0]);
    if (a > half[0] || a < -half[0]) continue;
    a = dots[o + 1] + m[1];
    if (round) a = near(a, BLOCK[1]);
    if (a > half[1] || a < -half[1]) continue;
    let whole = true;
    for (let e = 0; e < 8 && whole; e += 1) {
      let [X, Y, Z, way, j] = [x + (e & 1), y + ((e >> 1) & 1), z + (e >> 2), 0, i];
      if (X === r) [X, way] = [0, way | 1];
      if (Y === r) [Y, way] = [0, way | 2];
      if (Z === r) [Z, way] = [0, way | 4];
      if (way !== 0) j = beside[i * 7 + way - 1];
      if (j < 0) whole = false;
      else c[e] = (j * rrr + (Z * r + Y) * r + X) * 4;
    }
    if (!whole) continue;
    for (let e = 0; e < 8; e += 1) for (let k = 0; k < 3; k += 1) {
      const v = dots[c[e] + k] - dots[c[0] + k];
      box[e * 3 + k] = round ? near(v, BLOCK[k]) : v;
    }
    for (let s = 0; s < many; s += 1) {
      const [u, v, w] = [dice(), dice(), dice()];
      for (let k = 0; k < 3; k += 1) {
        const [e, f] = [box[k] + (box[3 + k] - box[k]) * u, box[6 + k] + (box[9 + k] - box[6 + k]) * u];
        const [g, h] = [box[12 + k] + (box[15 + k] - box[12 + k]) * u, box[18 + k] + (box[21 + k] - box[18 + k]) * u];
        const [lo, hi] = [e + (f - e) * v, g + (h - g) * v];
        const at1 = lo + (hi - lo) * w + dots[c[0] + k] + m[k];
        p[k] = (round ? near(at1, BLOCK[k]) : at1) + before[k];
      }
      if (bend !== null) bend(p);
      const [X, Y, Z] = [(p[0] - from[0]) / cell - 0.5, (p[1] - from[1]) / cell - 0.5, (p[2] - from[2]) / cell - 0.5];
      let [a0, b0] = [Math.floor(X), Math.floor(Y)];
      const c0 = Math.floor(Z);
      const [fu, fv, fw] = [X - a0, Y - b0, Z - c0];
      if (c0 < 0 || c0 >= nz - 1) continue;
      let [a1, b1] = [a0 + 1, b0 + 1];
      if (round) {
        a0 = ((a0 % nx) + nx) % nx;
        a1 = ((a1 % nx) + nx) % nx;
        b0 = ((b0 % ny) + ny) % ny;
        b1 = ((b1 % ny) + ny) % ny;
      } else if (a0 < 0 || b0 < 0 || a1 >= nx || b1 >= ny) continue;
      const row = c0 * nx * ny;
      const next = row + nx * ny;
      at[row + b0 * nx + a0] += (1 - fu) * (1 - fv) * (1 - fw);
      at[row + b0 * nx + a1] += fu * (1 - fv) * (1 - fw);
      at[row + b1 * nx + a0] += (1 - fu) * fv * (1 - fw);
      at[row + b1 * nx + a1] += fu * fv * (1 - fw);
      at[next + b0 * nx + a0] += (1 - fu) * (1 - fv) * fw;
      at[next + b0 * nx + a1] += fu * (1 - fv) * fw;
      at[next + b1 * nx + a0] += (1 - fu) * fv * fw;
      at[next + b1 * nx + a1] += fu * fv * fw;
    }
  }
  return { from, cell, dim, at, round };
}
