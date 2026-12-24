import { D, fft3, makeFields } from './block-fields';
import { CYCLICAL_SEED, H, hash, power, W, type Cycle, type HolePlaces } from './rails';

/**
 * THE WEB IN DEPTH (`web-words.ts`), its ripples: ONE BOX THAT GOES ROUND, `SIDE` map widths each way, with the site's own block (`block-fields.ts`,
 * `W` by `H` by `D`) in its middle, number for number. Whoever leaves the box on one side comes in on the other: that the whole closes
 * on itself is a working assumption (`docs/cosmology.md`), and `SIDE` with `round` in `LATTICES` below is the one place that says it.
 *
 * Three lattices, one inside the other. `A` is the whole box; `B` lies about the block; `C` is the block. Each holds the waves of the one
 * before and its own finer ones. Inside the block all three have the block's own potential; it goes over into the free waves within
 * `SEAM` of it. A place is in map widths, as the site has it: the map is x 0 to 1, y 0 to 0.5 at depth z = 0.
 */

/** The box, in map widths. (At 4 and at 3 the shape has so many hollows that it is a busy haze: looked at, 24 December.) */
export const SIDE = 2;
/** The middle of the box: the block's own middle. */
export const MIDDLE = [W / 2, H / 2, 0] as const;
/** From the block's ripples to the free ones. */
export const SEAM = 0.07;

/** `cell`: map widths to a square. `from`: where its first square is. `reach`: the farthest a dot may go, in squares (`web-hull.ts`; the claims look that none comes near it). `edge`: how far inside its faces it hands over to the coarser one. */
export type Lattice = { name: 'A' | 'B' | 'C'; dim: readonly [number, number, number]; cell: number; from: readonly [number, number, number]; round: boolean; reach: number; edge: number };
export const LATTICES: readonly [Lattice, Lattice, Lattice] = [
  { name: 'A', dim: [128, 128, 128], cell: SIDE / 128, from: [MIDDLE[0] - SIDE / 2, MIDDLE[1] - SIDE / 2, MIDDLE[2] - SIDE / 2], round: true, reach: 30, edge: 0 },
  { name: 'B', dim: [256, 128, 128], cell: 1 / 128, from: [MIDDLE[0] - 1, MIDDLE[1] - 0.5, MIDDLE[2] - 0.5], round: false, reach: 44, edge: 0.13 },
  { name: 'C', dim: [256, 128, 128], cell: 1 / 256, from: [0, 0, -D / 2], round: true, reach: 72, edge: 0.05 },
];
export const sizeOf = ({ dim }: Lattice): number => dim[0] * dim[1] * dim[2];

/** How strong the site's own blocks have each wave against the bare law `power(k) / k`, two steps to a doubling from one wave a map on (counted over cycles 456 to 463, `Temp/WEB-DEPTH/spectrum.cjs`); the block is calm below a fiftieth of a map, the law goes on. */
const MORE = [3.17e-3, 2.78e-3, 2.4e-3, 2.03e-3, 1.67e-3, 1.39e-3, 1.1e-3, 1.0e-3];
/** How much more of the finest there is than the law has: `hair` times at `at` waves a map. */
const HAIR = { more: 2, at: 25 };
const TAU = 2 * Math.PI;
/** The strength of a wave of thickness, for a box of 1. */
function strengthOf(k: number): number {
  const waves = k / TAU;
  const t = Math.min(MORE.length - 1.001, Math.max(0, 2 * Math.log2(waves)));
  const i = Math.floor(t);
  return ((MORE[i] + (MORE[i + 1] - MORE[i]) * (t - i)) * (1 + HAIR.more * (waves / HAIR.at) * (waves / HAIR.at)) * power(k)) / k;
}
/** What the block holds of it: its ripples are run together over this much (`CALM` in `block-fields.ts`). */
const CALM = 0.02;
const heldByBlock = (k2: number): number => Math.exp(-k2 * CALM * CALM);
/** How much of a wave a lattice holds, squared: little of what it could not draw. */
const heldBy = (k2: number, cell: number): number => Math.exp(-HOLDS * k2 * cell * cell);
const HOLDS = 0.25;

/** Whole numbers mixed into a stream of random ones (mulberry32). */
function dice(seed: number): () => number {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const wavesOf = (n: number, size: number): Float64Array => Float64Array.from({ length: n }, (_, i) => (TAU * (i < n / 2 ? i : i - n)) / size);

/** Random waves of a potential on a grid, `share(k²)` of the full strength each: `re`, `im` such that the way back's real part is the field. */
export function deal(re: Float64Array, im: Float64Array, dim: readonly [number, number, number], size: readonly [number, number, number], seed: number, share: (k2: number) => number, most: number): void {
  const [nx, ny, nz] = dim;
  const [KX, KY, KZ] = [wavesOf(nx, size[0]), wavesOf(ny, size[1]), wavesOf(nz, size[2])];
  const random = dice(seed);
  const n = nx * ny * nz;
  const volume = size[0] * size[1] * size[2];
  // (By k², as a table: the strength of a wave goes by its length alone.)
  const steps = 8192;
  const table = new Float64Array(steps + 1);
  for (let i = 1; i <= steps; i += 1) {
    const k2 = (most * most * i) / steps;
    table[i] = (n * Math.sqrt((strengthOf(Math.sqrt(k2)) * Math.max(0, share(k2))) / volume)) / k2;
  }
  for (let z = 0, i = 0; z < nz; z += 1) {
    for (let y = 0; y < ny; y += 1) {
      const kyz = KY[y] * KY[y] + KZ[z] * KZ[z];
      for (let x = 0; x < nx; x += 1, i += 1) {
        const k2 = KX[x] * KX[x] + kyz;
        if (k2 === 0 || k2 >= most * most || x === nx / 2 || y === ny / 2 || z === nz / 2) continue;
        // (The longest waves by the law itself: the table is too coarse there.)
        const g = k2 < 0.01 * most * most ? (n * Math.sqrt((strengthOf(Math.sqrt(k2)) * Math.max(0, share(k2))) / volume)) / k2 : table[Math.round((k2 / (most * most)) * steps)];
        const a = Math.sqrt(-2 * Math.log(Math.max(1e-12, random()))) * g;
        const b = TAU * random();
        re[i] += a * Math.cos(b);
        im[i] += a * Math.sin(b);
      }
    }
  }
}

/** The waves of one grid laid into another over the same size (finer or coarser), each times `by(k²)`. */
function into(re: Float64Array, im: Float64Array, from: readonly [number, number, number], to: readonly [number, number, number], size: readonly [number, number, number], by: (k2: number) => number): [Float64Array, Float64Array] {
  const n = to[0] * to[1] * to[2];
  const a = new Float64Array(n);
  const b = new Float64Array(n);
  const up = n / (from[0] * from[1] * from[2]);
  const half = [0, 1, 2].map((q) => Math.min(from[q], to[q]) / 2);
  const own = (m: number, count: number): number => (m < 0 ? m + count : m);
  for (let z = 1 - half[2]; z < half[2]; z += 1) {
    for (let y = 1 - half[1]; y < half[1]; y += 1) {
      const ky = (TAU * y) / size[1];
      const kz = (TAU * z) / size[2];
      const f = (own(z, from[2]) * from[1] + own(y, from[1])) * from[0];
      const t = (own(z, to[2]) * to[1] + own(y, to[1])) * to[0];
      for (let x = 1 - half[0]; x < half[0]; x += 1) {
        const kx = (TAU * x) / size[0];
        const g = up * by(kx * kx + ky * ky + kz * kz);
        a[t + own(x, to[0])] = re[f + own(x, from[0])] * g;
        b[t + own(x, to[0])] = im[f + own(x, from[0])] * g;
      }
    }
  }
  return [a, b];
}

export const ease = (t: number): number => {
  const v = Math.max(0, Math.min(1, t));
  return v * v * (3 - 2 * v);
};
/** How much of the block's own there is at a place: 1 in it, 0 from `SEAM` outside it on. */
export function ownAt(x: number, y: number, z: number): number {
  const off = Math.max(Math.abs(x - MIDDLE[0]) - W / 2, Math.abs(y - MIDDLE[1]) - H / 2, Math.abs(z - MIDDLE[2]) - D / 2, 0);
  return 1 - ease(off / SEAM);
}

/** The potentials: for a growth of 1, in map widths² (their slope is the push). */
export type Ripples = { n: number; u: number; amp: number; at: readonly [Float32Array, Float32Array, Float32Array] };

const BLOCK_SIZE = [W, H, D] as const;
const BOX_SIZE = [SIDE, SIDE, SIDE] as const;

/** The block's potential out of its push: its waves, on the block's own grid. */
function blockWaves(cycle: Cycle & HolePlaces): { re: Float64Array; im: Float64Array; dim: [number, number, number]; amp: number } {
  const fields = makeFields(cycle);
  const { nx, ny, nz, amp } = fields;
  const n = nx * ny * nz;
  const count = 9;
  const [KX, KY, KZ] = [wavesOf(nx, W), wavesOf(ny, H), wavesOf(nz, D)];
  const re = new Float64Array(n);
  const im = new Float64Array(n);
  // (Two ways at once as one complex field, then the third.)
  for (const pair of [[0, 1], [2, -1]] as const) {
    const a = new Float64Array(n);
    const b = new Float64Array(n);
    for (let i = 0; i < n; i += 1) {
      a[i] = fields.at[i * count + pair[0]];
      if (pair[1] >= 0) b[i] = fields.at[i * count + pair[1]];
    }
    fft3(a, b, nx, ny, nz, false);
    const back = (m: number, c: number): number => (m === 0 ? 0 : c - m);
    for (let z = 0, i = 0; z < nz; z += 1) {
      for (let y = 0; y < ny; y += 1) {
        const o = (back(z, nz) * ny + back(y, ny)) * nx;
        for (let x = 0; x < nx; x += 1, i += 1) {
          const k2 = KX[x] * KX[x] + KY[y] * KY[y] + KZ[z] * KZ[z];
          if (k2 === 0 || x === nx / 2 || y === ny / 2 || z === nz / 2) continue;
          const j = o + back(x, nx);
          // (The first's waves are the even part, the second's the odd.)
          const pr = (a[i] + a[j]) / 2;
          const pi = (b[i] - b[j]) / 2;
          const qr = (b[i] + b[j]) / 2;
          const qi = (a[j] - a[i]) / 2;
          const k0 = (pair[0] === 0 ? KX[x] : KZ[z]) / k2;
          const k1 = pair[1] < 0 ? 0 : KY[y] / k2;
          re[i] += k0 * pi + k1 * qi;
          im[i] -= k0 * pr + k1 * qr;
        }
      }
    }
  }
  return { re, im, dim: [nx, ny, nz], amp };
}

/**
 * FREE WAVES THAT AGREE WITH THE BLOCK. Dealt on their own they would not meet it, and its faces would show as walls. So they are the free ones that
 * have the block's values in it: to them is added the likeliest field of the same law that makes up the difference (Hoffman and Ribak), found in a
 * fixed number of steps (conjugate gradients). `gap`: what is missing at each square, NaN where the waves are free. Hands the waves to add.
 */
const AGREE = { rounds: 40, noise: 1e-6 };
function agree(gap: Float64Array, dim: readonly [number, number, number], size: readonly [number, number, number], law: (k2: number) => number): [Float64Array, Float64Array] {
  const n = gap.length;
  const [nx, ny, nz] = dim;
  const [KX, KY, KZ] = [wavesOf(nx, size[0]), wavesOf(ny, size[1]), wavesOf(nz, size[2])];
  const P = new Float64Array(n);
  let sum = 0;
  for (let z = 0, i = 0; z < nz; z += 1) for (let y = 0; y < ny; y += 1) for (let x = 0; x < nx; x += 1, i += 1) {
    if (x === nx / 2 || y === ny / 2 || z === nz / 2) continue;
    // (The level of a potential means nothing: let it be anything.)
    const k2 = Math.max(KX[x] * KX[x] + KY[y] * KY[y] + KZ[z] * KZ[z], KX[1] * KX[1] * 0.2);
    P[i] = law(k2) / (k2 * k2);
    sum += P[i];
  }
  for (let i = 0; i < n; i += 1) P[i] *= n / sum;
  const at: number[] = [];
  for (let i = 0; i < n; i += 1) if (gap[i] === gap[i]) at.push(i);
  const m = at.length;
  const re = new Float64Array(n);
  const im = new Float64Array(n);
  const spread = (y: Float64Array): void => {
    re.fill(0);
    im.fill(0);
    for (let j = 0; j < m; j += 1) re[at[j]] = y[j];
    fft3(re, im, nx, ny, nz, false);
    for (let i = 0; i < n; i += 1) {
      re[i] *= P[i];
      im[i] *= P[i];
    }
  };
  const y = new Float64Array(m);
  const r = Float64Array.from(at, (i) => gap[i]);
  const p = Float64Array.from(r);
  let rr = 0;
  for (let j = 0; j < m; j += 1) rr += r[j] * r[j];
  for (let round = 0; round < AGREE.rounds && rr > 0; round += 1) {
    spread(p);
    fft3(re, im, nx, ny, nz, true);
    let pq = 0;
    for (let j = 0; j < m; j += 1) pq += p[j] * (re[at[j]] + AGREE.noise * p[j]);
    const step = rr / pq;
    let next = 0;
    for (let j = 0; j < m; j += 1) {
      y[j] += step * p[j];
      r[j] -= step * (re[at[j]] + AGREE.noise * p[j]);
      next += r[j] * r[j];
    }
    const keep = next / rr;
    rr = next;
    for (let j = 0; j < m; j += 1) p[j] = r[j] + keep * p[j];
  }
  spread(y);
  return [re, im];
}
/** The block's potential on the squares of a grid over the box, run together over `calm`; NaN outside it. */
function blockOn(waves: { re: Float64Array; im: Float64Array; dim: readonly [number, number, number] }, dim: readonly [number, number, number], cell: number, from: readonly [number, number, number], by: (k2: number) => number): Float64Array {
  const [re, im] = into(waves.re, waves.im, waves.dim, waves.dim, BLOCK_SIZE, by);
  fft3(re, im, waves.dim[0], waves.dim[1], waves.dim[2], true);
  const wrap = (v: number, m: number): number => ((v % m) + m) % m;
  const out = new Float64Array(dim[0] * dim[1] * dim[2]).fill(NaN);
  for (let z = 0, i = 0; z < dim[2]; z += 1) for (let y = 0; y < dim[1]; y += 1) for (let x = 0; x < dim[0]; x += 1, i += 1) {
    const [X, Y, Z] = [from[0] + x * cell, from[1] + y * cell, from[2] + z * cell];
    if (ownAt(X, Y, Z) < 1) continue;
    out[i] = re[(wrap(Math.round((Z / D) * waves.dim[2]), waves.dim[2]) * waves.dim[1] + wrap(Math.round((Y / H) * waves.dim[1]), waves.dim[1])) * waves.dim[0] + wrap(Math.round((X / W) * waves.dim[0]), waves.dim[0])];
  }
  return out;
}
/** A field's waves on half as many squares each way, as values there. */
function halved(re: Float64Array, im: Float64Array, dim: readonly [number, number, number], size: readonly [number, number, number]): Float64Array {
  const half = [dim[0] / 2, dim[1] / 2, dim[2] / 2] as const;
  const [a, b] = into(re, im, dim, half, size, () => 1);
  fft3(a, b, half[0], half[1], half[2], true);
  return a;
}

/** A lattice's weights read four times as fine along each way, smoothly (cubic B-splines; the waves come divided by what these take away). */
function finer(c: Float64Array, inner: Lattice): Float64Array {
  const { dim, cell, from } = LATTICES[0];
  const by = Math.round(cell / inner.cell);
  const spline = (t: number): number[] => [(1 - t) * (1 - t) * (1 - t), 3 * t * t * t - 6 * t * t + 4, 3 * (1 - t) * (1 - t) * (1 - t) - 6 * (1 - t) * (1 - t) + 4, t * t * t].map((v) => v / 6);
  const weights = Array.from({ length: by }, (_, i) => spline(i / by));
  const wrap = (v: number, m: number): number => ((v % m) + m) % m;
  const first = [0, 1, 2].map((q) => Math.round((inner.from[q] - from[q]) / inner.cell));
  let now = c;
  let shape: [number, number, number] = [dim[0], dim[1], dim[2]];
  // (Depth first, so that the long rows are done last.)
  for (const q of [2, 1, 0]) {
    const next: [number, number, number] = [shape[0], shape[1], shape[2]];
    next[q] = inner.dim[q];
    const out = new Float64Array(next[0] * next[1] * next[2]);
    const step = q === 0 ? 1 : q === 1 ? shape[0] : shape[0] * shape[1];
    const [inside, outside] = q === 0 ? [1, next[1] * next[2]] : q === 1 ? [next[0], next[2]] : [next[0] * next[1], 1];
    for (let o = 0; o < outside; o += 1) {
      for (let i = 0; i < next[q]; i += 1) {
        const at = first[q] + i;
        const k = Math.floor(at / by);
        const w = weights[wrap(at, by)];
        const base = o * step * shape[q];
        const [a, b, d, e] = [k - 1, k, k + 1, k + 2].map((v) => base + wrap(v, shape[q]) * step);
        const to = (o * next[q] + i) * inside;
        for (let j = 0; j < inside; j += 1) out[to + j] = now[a + j] * w[0] + now[b + j] * w[1] + now[d + j] * w[2] + now[e + j] * w[3];
      }
    }
    now = out;
    shape = next;
  }
  return now;
}

/** `free`: the claims' planted fault, the free waves let into the block. */
export function makeRipples(cycle: Cycle & HolePlaces, { free = false } = {}): Ripples {
  const [A, B, C] = LATTICES;
  const { u, n } = cycle;
  const seed = (k: number): number => hash(CYCLICAL_SEED, 47, u, n, k);
  const block = blockWaves(cycle);

  // C: the block's waves, and the finer ones it was made without.
  const c3 = [C.dim[0], C.dim[1], C.dim[2]] as [number, number, number];
  const [cr, ci] = into(block.re, block.im, block.dim, c3, BLOCK_SIZE, () => 1);
  deal(cr, ci, c3, BLOCK_SIZE, seed(3), (k2) => (1 - heldByBlock(k2)) * heldBy(k2, C.cell), Math.PI / C.cell);
  // The same as B and A can hold them, on the block's own grid, whose squares are B's.
  const whole = { re: Float64Array.from(cr), im: Float64Array.from(ci) };
  const [hr, hi] = into(cr, ci, c3, block.dim, BLOCK_SIZE, (k2) => Math.sqrt(heldBy(k2, B.cell)));
  const [lr, li] = into(cr, ci, c3, block.dim, BLOCK_SIZE, (k2) => Math.sqrt(heldBy(k2, A.cell)));
  fft3(cr, ci, ...c3, true);
  fft3(hr, hi, ...block.dim, true);
  fft3(lr, li, ...block.dim, true);
  // (The block's grid begins at depth 0, the lattice at the block's back face, half the block before it.)
  const c = new Float32Array(cr.length);
  const back = cr.length / 2;
  for (let i = 0; i < cr.length; i += 1) c[i] = cr[(i + back) % cr.length];
  const wrap = (v: number, m: number): number => ((v % m) + m) % m;
  /** The square of the block's grid at a place of the box. */
  const inBlock = (X: number, Y: number, Z: number): number => (wrap(Math.round(Z * B_IN), block.dim[2]) * block.dim[1] + wrap(Math.round(Y * B_IN), block.dim[1])) * block.dim[0] + wrap(Math.round(X * B_IN), block.dim[0]);
  const B_IN = block.dim[0] / W;

  // A: the free waves, their longest bent to the block's.
  const a3 = [A.dim[0], A.dim[1], A.dim[2]] as [number, number, number];
  const count = sizeOf(A);
  const ar = new Float64Array(count);
  const ai = new Float64Array(count);
  deal(ar, ai, a3, BOX_SIZE, seed(1), (k2) => heldBy(k2, A.cell), Math.PI / A.cell);
  // (Its real part alone is the field: made one here, so that the bend, which is real, adds up.)
  fft3(ar, ai, ...a3, true);
  ai.fill(0);
  fft3(ar, ai, ...a3, false);
  const aHalf = [A.dim[0] / 2, A.dim[1] / 2, A.dim[2] / 2] as const;
  if (!free) {
    const have = halved(ar, ai, a3, BOX_SIZE);
    const [wr, wi] = into(whole.re, whole.im, c3, block.dim, BLOCK_SIZE, () => 1);
    const gap = blockOn({ re: wr, im: wi, dim: block.dim }, aHalf, A.cell * 2, A.from, (k2) => Math.sqrt(heldBy(k2, A.cell)) * (k2 < (Math.PI / A.cell / 2) * (Math.PI / A.cell / 2) ? 1 : 0));
    for (let i = 0; i < gap.length; i += 1) gap[i] -= have[i];
    const [r, m] = agree(gap, aHalf, BOX_SIZE, (k2) => strengthOf(Math.sqrt(k2)) * heldBy(k2, A.cell));
    const [pr, pi] = into(r, m, aHalf, a3, BOX_SIZE, () => 1);
    for (let i = 0; i < count; i += 1) {
      ar[i] += pr[i];
      ai[i] += pi[i];
    }
  }
  // (Divided by what reading between the squares takes away, `finer`.)
  const K = wavesOf(A.dim[0], SIDE).map((k) => (2 + Math.cos(k * A.cell)) / 3);
  for (let z = 0, i = 0; z < a3[2]; z += 1) for (let y = 0; y < a3[1]; y += 1) for (let x = 0; x < a3[0]; x += 1, i += 1) {
    const g = 1 / (K[x] * K[y] * K[z]);
    ar[i] *= g;
    ai[i] *= g;
  }
  fft3(ar, ai, ...a3, true);

  // B: A's, read finer, and its own.
  const b3 = [B.dim[0], B.dim[1], B.dim[2]] as [number, number, number];
  const bSize = [B.dim[0] * B.cell, B.dim[1] * B.cell, B.dim[2] * B.cell] as const;
  const wide = finer(ar, B);
  const br = new Float64Array(sizeOf(B));
  const bi = new Float64Array(sizeOf(B));
  deal(br, bi, b3, bSize, seed(2), (k2) => heldBy(k2, B.cell) - heldBy(k2, A.cell), Math.PI / B.cell);
  fft3(br, bi, ...b3, true);
  if (!free) {
    // (What A's waves leave over, made up by B's own in the same way, on half its squares.)
    bi.fill(0);
    const own = Float64Array.from(br);
    fft3(own, bi, ...b3, false);
    const bHalf = [B.dim[0] / 2, B.dim[1] / 2, B.dim[2] / 2] as const;
    const have = halved(own, bi, b3, bSize);
    const gap = blockOn({ re: Float64Array.from(whole.re), im: whole.im, dim: c3 }, bHalf, B.cell * 2, B.from, (k2) => Math.sqrt(heldBy(k2, B.cell)) * (k2 < (Math.PI / B.cell / 2) * (Math.PI / B.cell / 2) ? 1 : 0));
    let [level, all] = [0, 0];
    for (let z = 0, i = 0; z < bHalf[2]; z += 1) for (let y = 0; y < bHalf[1]; y += 1) for (let x = 0; x < bHalf[0]; x += 1, i += 1) {
      if (gap[i] !== gap[i]) continue;
      gap[i] -= have[i] + wide[((z * 2 * b3[1]) + y * 2) * b3[0] + x * 2];
      level += gap[i];
      all += 1;
    }
    for (let i = 0; i < gap.length; i += 1) gap[i] -= level / all;
    const [r, m] = agree(gap, bHalf, bSize, (k2) => strengthOf(Math.sqrt(k2)) * Math.max(0, heldBy(k2, B.cell) - heldBy(k2, A.cell)));
    const [pr, pi] = into(r, m, bHalf, b3, bSize, () => 1);
    fft3(pr, pi, ...b3, true);
    for (let i = 0; i < br.length; i += 1) br[i] += pr[i];
  }

  // The block's own laid over the free ones, in both; its level is brought to theirs (a potential's level means nothing).
  const plain = finer(ar, { ...A, name: 'B' });
  const levels = (own: Float64Array, freeAt: (i: number) => number, l: Lattice): number => {
    let [sum, all] = [0, 0];
    for (let z = 0, i = 0; z < l.dim[2]; z += 1) for (let y = 0; y < l.dim[1]; y += 1) for (let x = 0; x < l.dim[0]; x += 1, i += 1) {
      const [X, Y, Z] = [l.from[0] + x * l.cell, l.from[1] + y * l.cell, l.from[2] + z * l.cell];
      const w = ownAt(X, Y, Z);
      if (w <= 0 || w >= 1) continue;
      sum += w * (freeAt(i) - own[inBlock(X, Y, Z)]);
      all += w;
    }
    return sum / all;
  };
  const laid = (own: Float64Array, freeAt: (i: number) => number, l: Lattice): Float32Array => {
    const level = levels(own, freeAt, l);
    const out = new Float32Array(sizeOf(l));
    for (let z = 0, i = 0; z < l.dim[2]; z += 1) for (let y = 0; y < l.dim[1]; y += 1) for (let x = 0; x < l.dim[0]; x += 1, i += 1) {
      const [X, Y, Z] = [l.from[0] + x * l.cell, l.from[1] + y * l.cell, l.from[2] + z * l.cell];
      const w = free ? 0 : ownAt(X, Y, Z);
      out[i] = w === 0 ? freeAt(i) : w * (own[inBlock(X, Y, Z)] + level) + (1 - w) * freeAt(i);
    }
    return out;
  };
  const a = laid(lr, (i) => plain[i], A);
  const b = laid(hr, (i) => wide[i] + br[i], B);
  return { n, u, amp: block.amp, at: [a, b, c] };
}
