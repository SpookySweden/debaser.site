import { roomFor } from './web-room';

/**
 * THE WEB IN DEPTH: WHERE IT GATHERS, IN ONE STEP. "What meets, sticks" (the adhesion model) has a closed form: with `T` the push's own
 * potential times the growth, the place of the cloth's point q is the slope of the convex hull of q²/2 + T(q). The hull of a whole grid is
 * "least of T(q) + (x - q)²/2" twice, and each of those is rows, then columns, then depth, a walk along parabolas (Felzenszwalb and
 * Huttenlocher). No steps in time, a small fixed number of sums a dot, and only + - x / and "is it less".
 */

/** Rounded once to this share of a square² before anything is decided: two browsers may differ in the last digit of what comes in. */
const GRAIN = 65536;
/** How far apart displacements are kept: this many steps to a square. */
export const FINE = 256;
const BOX = 16;

/** Along one line of `n`: out[x] = least over q of f[q] + (x - q)²/2. */
function lineOf(f: Float64Array, n: number, out: Float64Array, at: Int32Array, from: Float64Array): void {
  let k = 0;
  at[0] = 0;
  from[0] = -1e30;
  from[1] = 1e30;
  for (let q = 1; q < n; q += 1) {
    const fq = f[q] + 0.5 * q * q;
    let s: number;
    for (;;) {
      const p = at[k];
      s = (fq - f[p] - 0.5 * p * p) / (q - p);
      if (s > from[k] || k === 0) break;
      k -= 1;
    }
    if (s <= from[k]) {
      at[k] = q;
      from[k + 1] = 1e30;
      continue;
    }
    k += 1;
    at[k] = q;
    from[k] = s;
    from[k + 1] = 1e30;
  }
  k = 0;
  for (let x = 0; x < n; x += 1) {
    while (from[k + 1] < x) k += 1;
    const p = at[k];
    const d = x - p;
    out[x] = f[p] + 0.5 * d * d;
  }
}

/** The grid of a lattice: squares each way, and whether it goes round (or ends, as one that lies inside another does). */
export type Grid = { dim: readonly [number, number, number]; round: boolean };

/** out = least over q of a(q) + |x - q|²/2, in place. No dot goes farther than `R` squares. */
function least3(a: Float64Array, { dim: [nx, ny, nz], round }: Grid, R: number): void {
  const long = Math.max(nx, ny, nz);
  const f = new Float64Array(long + 2 * R);
  const g = new Float64Array(long + 2 * R);
  const at = new Int32Array(long + 2 * R + 1);
  const from = new Float64Array(long + 2 * R + 2);
  const box = new Float64Array(BOX * long);
  const line = (n: number, o: number): void => {
    for (let i = 0; i < n; i += 1) f[i + R] = box[o + i];
    for (let i = 0; i < R; i += 1) {
      f[i] = round ? f[n + i] : box[o];
      f[n + R + i] = round ? f[R + i] : box[o + n - 1];
    }
    lineOf(f, n + 2 * R, g, at, from);
    for (let i = 0; i < n; i += 1) box[o + i] = g[i + R];
  };
  for (let o = 0; o < a.length; o += nx) {
    for (let i = 0; i < nx; i += 1) box[i] = a[o + i];
    line(nx, 0);
    for (let i = 0; i < nx; i += 1) a[o + i] = box[i];
  }
  const ways: readonly (readonly [number, number, number, number])[] = [[ny, nx, nz, nx * ny], [nz, nx * ny, ny, nx]];
  for (const [n, step, outer, wide] of ways) {
    for (let z = 0; z < outer; z += 1) {
      for (let x = 0; x < nx; x += BOX) {
        const o = z * wide + x;
        for (let y = 0; y < n; y += 1) for (let b = 0; b < BOX; b += 1) box[b * n + y] = a[o + y * step + b];
        for (let b = 0; b < BOX; b += 1) line(n, b * n);
        for (let y = 0; y < n; y += 1) for (let b = 0; b < BOX; b += 1) a[o + y * step + b] = box[b * n + y];
      }
    }
  }
}

/** Where every point of a lattice lies: how far off its own place (three to a dot, `FINE` to a square), and the root of what it gave up where it stopped (`FINE` to a square). */
export type Gathered = { off: Int16Array; hot: Uint16Array; /** The farthest any goes, in squares: near `R`, `R` was too small. */ far: number; /** How much of each dot's light there is, 0 to 255; none: all of it (`web-life.ts`). */ lit?: Uint8Array };

/** `extra`: what is added to the potential at a square (the centre's mass), in squares². `into`: arrays to write in, of a moment that is done with. `T`: growth times the push's potential, in squares². `keep`: the share of its way past its thread a dot still goes. */
export function gatherAtOnce(T0: ArrayLike<number>, by: number, grid: Grid, R: number, keep: number, extra: Float32Array | null = null, into: Gathered | null = null): Gathered {
  const [nx, ny, nz] = grid.dim;
  const { round } = grid;
  const n = nx * ny * nz;
  const flat = nx * ny;
  const room = roomFor(n * 20);
  const T = new Float64Array(room, 0, n);
  const hull = new Float64Array(room, n * 8, n);
  if (extra === null) for (let i = 0; i < n; i += 1) T[i] = Math.round(T0[i] * by * GRAIN) / GRAIN;
  else for (let i = 0; i < n; i += 1) T[i] = Math.round((T0[i] * by + extra[i]) * GRAIN) / GRAIN;
  hull.set(T);
  least3(hull, grid, R);
  for (let i = 0; i < n; i += 1) hull[i] = -hull[i];
  least3(hull, grid, R);
  const off = into?.off ?? new Int16Array(n * 3);
  const hot = into?.hot ?? new Uint16Array(n);
  let far = 0;
  const over = round ? 1 : 0;
  for (let z = 0, i = 0; z < nz; z += 1) {
    const zu = z < nz - 1 ? flat : over * (flat - n);
    const zd = z > 0 ? -flat : over * (n - flat);
    for (let y = 0; y < ny; y += 1) {
      const yu = y < ny - 1 ? nx : over * (nx - flat);
      const yd = y > 0 ? -nx : over * (flat - nx);
      for (let x = 0; x < nx; x += 1, i += 1) {
        const xu = x < nx - 1 ? 1 : over * (1 - nx);
        const xd = x > 0 ? -1 : over * (nx - 1);
        const past = T[i] + hull[i];
        const free = past < 0.02 ? 1 - past * 50 : 0;
        const k = free + (1 - free) * keep;
        const hx = -0.5 * (hull[i + xu] - hull[i + xd]);
        const hy = -0.5 * (hull[i + yu] - hull[i + yd]);
        const hz = -0.5 * (hull[i + zu] - hull[i + zd]);
        const gx = 0.5 * (T[i + xu] - T[i + xd]) - hx;
        const gy = 0.5 * (T[i + yu] - T[i + yd]) - hy;
        const gz = 0.5 * (T[i + zu] - T[i + zd]) - hz;
        const dx = hx + gx * k;
        const dy = hy + gy * k;
        const dz = hz + gz * k;
        far = Math.max(far, Math.abs(dx), Math.abs(dy), Math.abs(dz));
        off[i * 3] = Math.round(dx * FINE);
        off[i * 3 + 1] = Math.round(dy * FINE);
        off[i * 3 + 2] = Math.round(dz * FINE);
        hot[i] = Math.min(65535, Math.round(Math.sqrt(gx * gx + gy * gy + gz * gz) * FINE));
      }
    }
  }
  return { off, hot, far };
}
