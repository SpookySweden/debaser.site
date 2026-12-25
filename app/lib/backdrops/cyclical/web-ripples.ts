import { D, fft3, makeFields } from './block-fields';
import { CYCLICAL_SEED, H, hash, power, W, type Cycle, type HolePlaces } from './rails';

/**
 * THE WEB IN DEPTH (`web-words.ts`), its ripples: ONE BOX THAT GOES ROUND, `SIDE` map widths each way, with the site's own block (`block-fields.ts`,
 * `W` by `H` by `D`) in its middle, number for number. Whoever leaves the box on one side comes in on the other: that the whole closes
 * on itself is a working assumption (`docs/cosmology.md`), and `SIDE` with `round` in `LATTICES` below is the one place that says it.
 *
 * Two lattices, one inside the other. `A` is the whole box; `C` is the block. It holds the waves of `A` and its own finer ones. (Until 25 December a third lay
 * between them, as fine as `A` is now: at the map's own growth a piece of cloth goes about two of its old squares, and what is as small as that it hadn't got: crumbs, and no threads.)
 * Inside the block both have the block's own potential; it goes over into the free waves within `SEAM` of it. A place is in map widths, as the site has it: the map is x 0 to 1, y 0 to 0.5 at depth z = 0.
 */

/** The box, in map widths. (At 4 and at 3 the shape has so many hollows that it is a busy haze: looked at, 24 December.) */
export const SIDE = 2;
/** The middle of the box: the block's own middle. */
export const MIDDLE = [W / 2, H / 2, 0] as const;
/** From the block's ripples to the free ones. */
export const SEAM = 0.07;

/** `cell`: map widths to a square. `from`: where its first square is. `reach`: the farthest a dot may go, in squares (`web-hull.ts`; the claims look that none comes near it). `edge`: how far inside its faces it hands over to the coarser one. */
export type Lattice = { name: 'A' | 'C'; dim: readonly [number, number, number]; cell: number; from: readonly [number, number, number]; round: boolean; reach: number; edge: number };
export const LATTICES: readonly [Lattice, Lattice] = [
  { name: 'A', dim: [256, 256, 256], cell: SIDE / 256, from: [MIDDLE[0] - SIDE / 2, MIDDLE[1] - SIDE / 2, MIDDLE[2] - SIDE / 2], round: true, reach: 60, edge: 0 },
  { name: 'C', dim: [256, 128, 128], cell: 1 / 256, from: [0, 0, -D / 2], round: true, reach: 72, edge: 0.05 },
];
/** THE FIRST CLOTH: the same box on half as many squares each way, which is all that the longest waves need. It is there long before the fine one, and that takes over from it (`within`, `beginRipples`). */
const HALF: Lattice = { ...LATTICES[0], dim: [128, 128, 128], cell: SIDE / 128, reach: 30 };
/** All that `run` does is done on the first cloth's squares. (It must not wait for anything.) */
export function within<T>(run: () => T): T {
  const all = LATTICES as unknown as Lattice[];
  const [fine] = all;
  all[0] = HALF;
  try {
    return run();
  } finally {
    all[0] = fine;
  }
}
/** The squares the box's longest waves are dealt on; and the part of `A` about the block where its finer ones are bent to the block's (`edge`: squares inside its faces where that has died away). */
const LONG = { dim: [128, 128, 128], cell: SIDE / 128 } as const;
const NEAR = { dim: [256, 128, 128], from: [MIDDLE[0] - 1, MIDDLE[1] - 0.5, MIDDLE[2] - 0.5], edge: 12 } as const;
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
function deal(re: Float64Array, im: Float64Array, dim: readonly [number, number, number], size: readonly [number, number, number], seed: number, share: (k2: number) => number, most: number): void {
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
export type Ripples = { n: number; u: number; amp: number; at: readonly [Float32Array, Float32Array] };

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

/** The block's own laid over the free ones on a lattice of the box; its level is brought to theirs (a potential's level means nothing). `own`: the block's, on its own grid. */
function laidOver(free: Float64Array, own: Float64Array, dim: readonly [number, number, number], { dim: [nx, ny, nz], cell, from }: Lattice, none: boolean): Float32Array {
  const by = dim[0] / W;
  const wrap = (v: number, m: number): number => ((v % m) + m) % m;
  /** The square of the block's grid at a place of the box. */
  const inBlock = (X: number, Y: number, Z: number): number => (wrap(Math.round(Z * by), dim[2]) * dim[1] + wrap(Math.round(Y * by), dim[1])) * dim[0] + wrap(Math.round(X * by), dim[0]);
  const placeOf = (q: 0 | 1 | 2, i: number): number => from[q] + i * cell;
  let [sum, all] = [0, 0];
  for (let z = 0, i = 0; z < nz; z += 1) for (let y = 0; y < ny; y += 1) for (let x = 0; x < nx; x += 1, i += 1) {
    const [X, Y, Z] = [placeOf(0, x), placeOf(1, y), placeOf(2, z)];
    const w = ownAt(X, Y, Z);
    if (w <= 0 || w >= 1) continue;
    sum += w * (free[i] - own[inBlock(X, Y, Z)]);
    all += w;
  }
  const a = new Float32Array(nx * ny * nz);
  for (let z = 0, i = 0; z < nz; z += 1) for (let y = 0; y < ny; y += 1) for (let x = 0; x < nx; x += 1, i += 1) {
    const [X, Y, Z] = [placeOf(0, x), placeOf(1, y), placeOf(2, z)];
    const w = none ? 0 : ownAt(X, Y, Z);
    a[i] = w === 0 ? free[i] : w * (own[inBlock(X, Y, Z)] + sum / all) + (1 - w) * free[i];
  }
  return a;
}

type Waves = { re: Float64Array; im: Float64Array };
/** Half way: the block's own and the box's longest, bent to it. `coarse`: what they are by themselves, on the first cloth's squares (`within`). */
export type Begun = { n: number; u: number; amp: number; free: boolean; dim: [number, number, number]; whole: Waves; own: Float64Array; long: Waves; c: Float32Array; seed: (k: number) => number; coarse: Ripples };
/** `free`: the claims' planted fault, the free waves let into the block. `alone`: the block's own only (`at[1]`; `at[0]` is empty), for whoever stays within it (`under-hairs.ts`): a small part of the work. */
export function makeRipples(cycle: Cycle & HolePlaces, { free = false, alone = false } = {}): Ripples {
  if (!alone) return endRipples(beginRipples(cycle, free));
  const { amp, dim, cr, ci } = blockAlone(cycle);
  fft3(cr, ci, ...dim, true);
  return { n: cycle.n, u: cycle.u, amp, at: [new Float32Array(0), fromBack(cr)] };
}
/** The block's waves, and the finer ones it was made without. */
function blockAlone(cycle: Cycle & HolePlaces): { block: ReturnType<typeof blockWaves>; amp: number; dim: [number, number, number]; cr: Float64Array; ci: Float64Array } {
  const C = LATTICES[1];
  const block = blockWaves(cycle);
  const dim: [number, number, number] = [C.dim[0], C.dim[1], C.dim[2]];
  const [cr, ci] = into(block.re, block.im, block.dim, dim, BLOCK_SIZE, () => 1);
  deal(cr, ci, dim, BLOCK_SIZE, hash(CYCLICAL_SEED, 47, cycle.u, cycle.n, 3), (k2) => (1 - heldByBlock(k2)) * heldBy(k2, C.cell), Math.PI / C.cell);
  return { block, amp: block.amp, dim, cr, ci };
}
/** (The block's grid begins at depth 0, the lattice at the block's back face, half the block before it.) */
function fromBack(cr: Float64Array): Float32Array {
  const c = new Float32Array(cr.length);
  const back = cr.length / 2;
  for (let i = 0; i < cr.length; i += 1) c[i] = cr[(i + back) % cr.length];
  return c;
}
export function beginRipples(cycle: Cycle & HolePlaces, free: boolean): Begun {
  const [A] = LATTICES;
  const { u, n } = cycle;
  const seed = (k: number): number => hash(CYCLICAL_SEED, 47, u, n, k);
  // C: the block's waves, and the finer ones it was made without.
  const { block, dim: c3, cr, ci } = blockAlone(cycle);
  // The same as A can hold them, on the block's own grid, whose squares are A's.
  const whole = { re: Float64Array.from(cr), im: Float64Array.from(ci) };
  const [hr, hi] = into(cr, ci, c3, block.dim, BLOCK_SIZE, (k2) => Math.sqrt(heldBy(k2, A.cell)));
  fft3(cr, ci, ...c3, true);
  fft3(hr, hi, ...block.dim, true);
  const c = fromBack(cr);

  // A: the free waves. The longest first, on half as many squares each way, bent to the block's.
  const l3 = [LONG.dim[0], LONG.dim[1], LONG.dim[2]] as [number, number, number];
  const lr = new Float64Array(l3[0] * l3[1] * l3[2]);
  const li = new Float64Array(lr.length);
  deal(lr, li, l3, BOX_SIZE, seed(1), (k2) => heldBy(k2, LONG.cell), Math.PI / LONG.cell);
  // (Its real part alone is the field: made one here, so that the bend, which is real, adds up.)
  fft3(lr, li, ...l3, true);
  li.fill(0);
  fft3(lr, li, ...l3, false);
  if (!free) {
    const half = [l3[0] / 2, l3[1] / 2, l3[2] / 2] as const;
    const have = halved(lr, li, l3, BOX_SIZE);
    const gap = blockOn({ re: Float64Array.from(whole.re), im: whole.im, dim: c3 }, half, LONG.cell * 2, A.from, (k2) => Math.sqrt(heldBy(k2, LONG.cell)) * (k2 < (Math.PI / LONG.cell / 2) * (Math.PI / LONG.cell / 2) ? 1 : 0));
    for (let i = 0; i < gap.length; i += 1) gap[i] -= have[i];
    const [r, m] = agree(gap, half, BOX_SIZE, (k2) => strengthOf(Math.sqrt(k2)) * heldBy(k2, LONG.cell));
    const [pr, pi] = into(r, m, half, l3, BOX_SIZE, () => 1);
    for (let i = 0; i < lr.length; i += 1) {
      lr[i] += pr[i];
      li[i] += pi[i];
    }
  }
  // These by themselves are the first cloth.
  const [fr, fi] = [Float64Array.from(lr), Float64Array.from(li)];
  fft3(fr, fi, ...l3, true);
  const [br, bi] = into(whole.re, whole.im, c3, block.dim, BLOCK_SIZE, (k2) => Math.sqrt(heldBy(k2, HALF.cell)));
  fft3(br, bi, ...block.dim, true);
  const coarse: Ripples = { n, u, amp: block.amp, at: [laidOver(fr, br, block.dim, HALF, free), c] };
  return { n, u, amp: block.amp, free, dim: block.dim, whole, own: hr, long: { re: lr, im: li }, c, seed, coarse };
}
/** The rest. */
export function endRipples({ n, u, amp, free, dim, whole, own: hr, long: { re: lr, im: li }, c, seed }: Begun): Ripples {
  const [A, C] = LATTICES;
  const block = { amp, dim };
  const c3 = [C.dim[0], C.dim[1], C.dim[2]] as [number, number, number];
  const l3 = [LONG.dim[0], LONG.dim[1], LONG.dim[2]] as [number, number, number];
  // The finer ones, which only A's own squares hold, over all of the box.
  const a3 = [A.dim[0], A.dim[1], A.dim[2]] as [number, number, number];
  const [ar, ai] = into(lr, li, l3, a3, BOX_SIZE, () => 1);
  deal(ar, ai, a3, BOX_SIZE, seed(9), (k2) => heldBy(k2, A.cell) - heldBy(k2, LONG.cell), Math.PI / A.cell);
  fft3(ar, ai, ...a3, true);
  if (!free) {
    // (What all of them leave over is made up by the finer ones in the same way, on half the squares and near the block alone: they are short, and what is asked of them there is not felt far off.)
    const b3 = [NEAR.dim[0], NEAR.dim[1], NEAR.dim[2]] as [number, number, number];
    const first = [0, 1, 2].map((q) => Math.round((NEAR.from[q] - A.from[q]) / A.cell));
    const inA = (x: number, y: number, z: number): number => ((z + first[2]) * a3[1] + y + first[1]) * a3[0] + x + first[0];
    const size = [b3[0] * A.cell, b3[1] * A.cell, b3[2] * A.cell] as const;
    const half = [b3[0] / 2, b3[1] / 2, b3[2] / 2] as const;
    const gap = blockOn({ re: Float64Array.from(whole.re), im: whole.im, dim: c3 }, half, A.cell * 2, NEAR.from, (k2) => Math.sqrt(heldBy(k2, A.cell)) * (k2 < (Math.PI / A.cell / 2) * (Math.PI / A.cell / 2) ? 1 : 0));
    let [level, all] = [0, 0];
    for (let z = 0, i = 0; z < half[2]; z += 1) for (let y = 0; y < half[1]; y += 1) for (let x = 0; x < half[0]; x += 1, i += 1) {
      if (gap[i] !== gap[i]) continue;
      gap[i] -= ar[inA(x * 2, y * 2, z * 2)];
      level += gap[i];
      all += 1;
    }
    for (let i = 0; i < gap.length; i += 1) gap[i] -= level / all;
    const [r, m] = agree(gap, half, size, (k2) => strengthOf(Math.sqrt(k2)) * Math.max(0, heldBy(k2, A.cell) - heldBy(k2, LONG.cell)));
    const [pr, pi] = into(r, m, half, b3, size, () => 1);
    fft3(pr, pi, ...b3, true);
    for (let z = 0, i = 0; z < b3[2]; z += 1) for (let y = 0; y < b3[1]; y += 1) for (let x = 0; x < b3[0]; x += 1, i += 1) ar[inA(x, y, z)] += pr[i] * ease(Math.min(x, b3[0] - x, y, b3[1] - y, z, b3[2] - z) / NEAR.edge);
  }

  const a = laidOver(ar, hr, block.dim, A, free);
  return { n, u, amp: block.amp, at: [a, c] };
}
