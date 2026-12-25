import { MAP_AT } from './life-dark';
import { M, room, ROUND, turnedTo, type Laid, type RoundRipples } from './life-ripples';
import { D } from './block-fields';
import { H, W } from './rails';
import { MIDDLE, ownAt } from './web-ripples';

/**
 * THE LIFE OF THE SHAPE: THE MAP'S OWN PIECE IN THE ROUND WHOLE. The centre is a knot of the free web; the map's block is laid 96 degrees from it, its long side towards it, on the side the map itself says (`sideOf`), and the free
 * waves are bent to it. In the block's own room nothing changes: here alone it is bent with everything else, on a chart round its own middle that keeps angles (its corners about 14 in 100 smaller than its middle).
 * The drawing has the block's own ways: right, down and ahead are the map's.
 */
type Four = readonly [number, number, number, number];
/** The block's middle on the skin, and its three ways there. The centre is the pole (0, 0, 0, 1). */
let side: 1 | -1 = 1;
export const blockSide = (its: 1 | -1): void => void (side = its);
function frame(): { at: Four; x: Four } {
  const [s, c] = [Math.sin(MAP_AT), Math.cos(MAP_AT)];
  // (The centre on its left, 1: then the block lies to the right of the centre.)
  return { at: [side * s, 0, 0, c], x: [c, 0, 0, -side * s] };
}
/** A place of the block (map widths, from its middle) on the skin; and back. */
export function onSkin(x: number, y: number, z: number, out: Float64Array | Float32Array, o = 0): void {
  const { at, x: way } = frame();
  const by = 1 / (2 * ROUND.radius);
  const [a, b, c] = [x * by, y * by, z * by];
  const q = a * a + b * b + c * c;
  const s = 2 / (1 + q);
  const k = (1 - q) / (1 + q);
  out[o] = k * at[0] + s * a * way[0];
  out[o + 1] = s * b;
  out[o + 2] = s * c;
  out[o + 3] = k * at[3] + s * a * way[3];
}
/** Read on its own squares; it goes round by itself. */
function readBlock({ a, dim: [nx, ny, nz] }: Laid, x: number, y: number, z: number): number {
  const u = ((x + W / 2) / W) * nx;
  const v = ((y + H / 2) / H) * ny;
  const w = ((z + D / 2) / D) * nz;
  const [i, j, k] = [Math.floor(u), Math.floor(v), Math.floor(w)];
  const [fu, fv, fw] = [u - i, v - j, w - k];
  const [i0, i1] = [i & (nx - 1), (i + 1) & (nx - 1)];
  const [j0, j1] = [(j & (ny - 1)) * nx, ((j + 1) & (ny - 1)) * nx];
  const [k0, k1] = [(k & (nz - 1)) * ny * nx, ((k + 1) & (nz - 1)) * ny * nx];
  return (1 - fw) * ((1 - fv) * ((1 - fu) * a[k0 + j0 + i0] + fu * a[k0 + j0 + i1]) + fv * ((1 - fu) * a[k0 + j1 + i0] + fu * a[k0 + j1 + i1])) + fw * ((1 - fv) * ((1 - fu) * a[k1 + j0 + i0] + fu * a[k1 + j0 + i1]) + fv * ((1 - fu) * a[k1 + j1 + i0] + fu * a[k1 + j1 + i1]));
}
/** The block's own over the free waves on a chart, in place. */
export function layBlock(list: Float32Array, block: Laid, n: number, wide: number, pole: number): void {
  const { at, x: way } = frame();
  const cell = (2 * wide) / n;
  const by = 2 * ROUND.radius;
  // (Nothing of it lies farther from its middle than its corner and the seam.)
  const far = Math.cos(2 * Math.atan((Math.hypot(W, H, D) / 2 + 0.15) / by));
  for (let k = 0, i = 0; k < n; k += 1) for (let j = 0; j < n; j += 1) {
    const [b, c] = [(j - n / 2) * cell, (k - n / 2) * cell];
    const bc = b * b + c * c;
    for (let g = 0; g < n; g += 1, i += 1) {
      const a = (g - n / 2) * cell;
      const q = a * a + bc;
      const s = 2 / (1 + q);
      const last = (pole * (1 - q)) / (1 + q);
      const near = a * s * at[0] + last * at[3];
      if (near < far) continue;
      const t = by / (1 + near);
      const [x, y, z] = [(a * s * way[0] + last * way[3]) * t, b * s * t, c * s * t];
      const w = ownAt(MIDDLE[0] + x, MIDDLE[1] + y, MIDDLE[2] + z);
      if (w > 0) list[i] += w * (readBlock(block, x, y, z) + block.level - list[i]);
    }
  }
}
/** The block's potential as a chart's squares can hold it: run together over a square or so of its own. */
export function calmBlock(a: Float32Array, [nx, ny, nz]: readonly [number, number, number], passes = 2): Float32Array {
  let from = a;
  const n = a.length;
  for (let pass = 0; pass < passes; pass += 1) for (const [s, m] of [[1, nx], [nx, ny], [nx * ny, nz]] as const) {
    const to = new Float32Array(n);
    const wide = s * m;
    for (let i = 0; i < n; i += 1) {
      const k = Math.floor(i / s) % m;
      to[i] = 0.5 * from[i] + 0.25 * (from[k > 0 ? i - s : i - s + wide] + from[k < m - 1 ? i + s : i + s - wide]);
    }
    from = to;
  }
  return from;
}

/** Where the block is looked at, squares each way; and of these every `every`th is asked for: closer together than the bend's own lattice can tell apart, the asking contradicts itself and nothing settles. */
const GRID = [33, 17, 17] as const;
export const BEND = { noise: 1e-4, /** What is asked of the long waves alone: run together over this much (map widths). */ calm: 0.045, m: 32, every: 2, tries: 160 };
/**
 * THE FREE WAVES BENT TO THE BLOCK. First the free web is turned about its centre to where it is most like the block already; then the likeliest field of the same law that makes up the difference is added to it (Hoffman and
 * Ribak, as `agree` in web-ripples.ts), as a third lattice, 32 squares each way: long waves only, for the short ones are not felt far off and go over within the seam.
 */
export function layIn(r: RoundRipples, own: Laid, centre: readonly number[], random: () => number): { /** How unlike the two are, before and after: a share of the block's own. */ unlike: [number, number] } {
  const { kernel } = r;
  const many = GRID[0] * GRID[1] * GRID[2];
  const cell = [W / (GRID[0] - 1), H / (GRID[1] - 1), D / (GRID[2] - 1)];
  const seats = new Float64Array(many * 4);
  const has = new Float64Array(many);
  for (let z = 0, i = 0; z < GRID[2]; z += 1) for (let y = 0; y < GRID[1]; y += 1) for (let x = 0; x < GRID[0]; x += 1, i += 1) {
    const p = [x * cell[0] - W / 2, y * cell[1] - H / 2, z * cell[2] - D / 2];
    onSkin(p[0], p[1], p[2], seats, i * 4);
    has[i] = readBlock(own, p[0], p[1], p[2]);
  }
  /** Run together over `calm` inside the block. */
  const calmed = (list: Float64Array): Float64Array => {
    let from = list;
    const passes = Math.max(1, Math.round((2 * BEND.calm * BEND.calm) / (cell[0] * cell[0])));
    for (let pass = 0; pass < passes; pass += 1) for (const [s, m] of [[1, GRID[0]], [GRID[0], GRID[1]], [GRID[0] * GRID[1], GRID[2]]] as const) {
      const to = new Float64Array(many);
      for (let i = 0; i < many; i += 1) {
        const k = Math.floor(i / s) % m;
        to[i] = 0.5 * from[i] + 0.25 * (from[k > 0 ? i - s : i] + from[k < m - 1 ? i + s : i]);
      }
      from = to;
    }
    return from;
  };
  const level = (list: Float64Array): number => list.reduce((s, v) => s + v, 0) / list.length;
  const m4 = BEND.m ** 4;
  const base = r.free;
  // The kernel's memory: the bend stays where it is made; the rest is let go of.
  const [coef, im, at, val] = [base, base + m4 * 4, base + m4 * 8, base + m4 * 8 + many * 16];
  room(kernel, val + many * 4 + 64);
  const F = new Float32Array(kernel.memory.buffer);
  const place = (rot: Float32Array, step: number): number => {
    let j = 0;
    for (let i = 0; i < many; i += step, j += 1) for (let q = 0; q < 4; q += 1) F[at / 4 + j * 4 + q] = rot[q * 4] * seats[i * 4] + rot[q * 4 + 1] * seats[i * 4 + 1] + rot[q * 4 + 2] * seats[i * 4 + 2] + rot[q * 4 + 3] * seats[i * 4 + 3];
    return j;
  };
  const readFree = (count: number): Float64Array => {
    F.fill(0, val / 4, val / 4 + count);
    for (const f of [r.wide, r.fine]) kernel.readAt(val, f.at, at, count, f.per, f.m);
    return Float64Array.from(F.subarray(val / 4, val / 4 + count));
  };
  // The turn about the centre at which the two are most alike.
  const pole = turnedTo(centre);
  const turned = (q: readonly number[]): Float32Array => {
    const [a, b, c, d] = q;
    const R = [1 - 2 * (c * c + d * d), 2 * (b * c - a * d), 2 * (b * d + a * c), 2 * (b * c + a * d), 1 - 2 * (b * b + d * d), 2 * (c * d - a * b), 2 * (b * d - a * c), 2 * (c * d + a * b), 1 - 2 * (b * b + c * c)];
    const out = Float32Array.from(pole);
    for (let i = 0; i < 4; i += 1) for (let j = 0; j < 3; j += 1) out[i * 4 + j] = pole[i * 4] * R[j] + pole[i * 4 + 1] * R[3 + j] + pole[i * 4 + 2] * R[6 + j];
    return out;
  };
  const step = 7;
  const few = has.filter((_, i) => i % step === 0);
  const fewLevel = level(few);
  let best = { off: Infinity, rot: pole };
  for (let k = 0; k < BEND.tries; k += 1) {
    let q = [0, 0, 0, 0];
    let l = 0;
    while (l < 0.05 || l > 1) {
      q = q.map(() => 2 * random() - 1);
      l = q.reduce((s, v) => s + v * v, 0);
    }
    const rot = turned(q.map((v) => v / Math.sqrt(l)));
    const got = readFree(place(rot, step));
    const its = level(got);
    const off = got.reduce((s, v, i) => s + (v - its - few[i] + fewLevel) ** 2, 0);
    if (off < best.off) best = { off, rot };
  }
  r.rot = best.rot;
  place(r.rot, 1);
  const free = readFree(many);
  const wholeGap = calmed(has.map((v, i) => v - free[i]));
  const wholeOwn = calmed(has);
  const asked: number[] = [];
  for (let z = 0; z < GRID[2]; z += BEND.every) for (let y = 0; y < GRID[1]; y += BEND.every) for (let x = 0; x < GRID[0]; x += BEND.every) asked.push((z * GRID[1] + y) * GRID[0] + x);
  asked.forEach((i, j) => {
    for (let q = 0; q < 4; q += 1) F[at / 4 + j * 4 + q] = F[at / 4 + i * 4 + q];
  });
  const gap = Float64Array.from(asked, (i) => wholeGap[i]);
  const count = asked.length;
  const about = level(gap);
  const left = gap.map((v) => v - about);
  const own2 = Float64Array.from(asked, (i) => wholeOwn[i]);
  const size = Math.sqrt(own2.reduce((s, v) => s + (v - level(own2)) ** 2, 0));
  const first = Math.sqrt(left.reduce((s, v) => s + v * v, 0));
  // The law on the bend's own lattice.
  const { m } = BEND;
  const span = ROUND.wide * ROUND.radius;
  const P = new Float32Array(m4);
  const one = Float64Array.from({ length: m }, (_, i) => (2 * Math.PI * (i < m / 2 ? i : i - m)) / span);
  const flat = Float64Array.from({ length: m }, (_, i) => {
    const h = (Math.PI * (i < m / 2 ? i : m - i)) / m;
    return h === 0 ? 1 : (h / Math.sin(h)) ** 6;
  });
  for (let d = 0, i = 0; d < m; d += 1) for (let z = 0; z < m; z += 1) for (let b = 0; b < m; b += 1) for (let x = 0; x < m; x += 1, i += 1) {
    const k2 = one[x] ** 2 + one[b] ** 2 + one[z] ** 2 + one[d] ** 2;
    if (k2 > 0 && x !== m / 2 && b !== m / 2 && z !== m / 2 && d !== m / 2) P[i] = (r.law(Math.sqrt(k2)) * Math.exp(-k2 * BEND.calm * BEND.calm) * flat[x] * flat[b] * flat[z] * flat[d]) / span ** 4;
  }
  const per = m / ROUND.wide;
  kernel.size(m);
  /** The field of the law that hangs on `v` at the places, into `coef`. */
  const field = (v: Float64Array): void => {
    F.fill(0, coef / 4, im / 4 + m4);
    F.set(v, val / 4);
    kernel.layAt(val, coef, at, count, per, m);
    kernel.wave(coef, im);
    for (let i = 0; i < m4; i += 1) {
      F[coef / 4 + i] *= P[i];
      F[im / 4 + i] *= P[i];
    }
    // (Back again: the waves the other way round are the same with their second half turned over, and all of it real.)
    for (let i = 0; i < m4; i += 1) F[im / 4 + i] = -F[im / 4 + i];
    kernel.wave(coef, im);
  };
  // HOW ALIKE THE LAW MAKES ANY TWO PLACES is itself a field on that lattice, asked at the way from one to the other: read for every pair, the whole asking is solved at once (Cholesky). Steps toward it never settled: the law's
  // waves are too unlike in strength.
  const flat3 = flat.map((v) => Math.sqrt(v));
  for (let d = 0, i = 0; d < m; d += 1) for (let z = 0; z < m; z += 1) for (let b = 0; b < m; b += 1) for (let x = 0; x < m; x += 1, i += 1) {
    F[coef / 4 + i] = P[i] / (flat3[x] * flat3[b] * flat3[z] * flat3[d]);
    F[im / 4 + i] = 0;
  }
  kernel.wave(coef, im);
  const seatsAt = Float32Array.from(F.subarray(at / 4, at / 4 + count * 4));
  const pairs = new Float64Array(count * count);
  for (let i = 0; i < count; i += 1) {
    for (let j = 0; j <= i; j += 1) for (let q = 0; q < 4; q += 1) F[at / 4 + j * 4 + q] = seatsAt[i * 4 + q] - seatsAt[j * 4 + q];
    F.fill(0, val / 4, val / 4 + i + 1);
    kernel.readAt(val, coef, at, i + 1, per, m);
    for (let j = 0; j <= i; j += 1) pairs[i * count + j] = F[val / 4 + j];
  }
  F.set(seatsAt, at / 4);
  const noise = BEND.noise * pairs[0];
  const L = new Float64Array(count * count);
  const factor = (more: number): boolean => {
    for (let i = 0; i < count; i += 1) for (let j = 0; j <= i; j += 1) {
      let v = pairs[i * count + j] + (i === j ? more : 0);
      const [oi, oj] = [i * count, j * count];
      for (let k = 0; k < j; k += 1) v -= L[oi + k] * L[oj + k];
      if (i === j) {
        if (v <= 0) return false;
        L[oi + i] = Math.sqrt(v);
      } else L[oi + j] = v / L[oj + j];
    }
    return true;
  };
  let more = noise;
  while (!factor(more)) more *= 3;
  const solved = (v: Float64Array): Float64Array => {
    const out = Float64Array.from(v);
    for (let i = 0; i < count; i += 1) {
      let t = out[i];
      for (let k = 0; k < i; k += 1) t -= L[i * count + k] * out[k];
      out[i] = t / L[i * count + i];
    }
    for (let i = count - 1; i >= 0; i -= 1) {
      out[i] /= L[i * count + i];
      for (let k = 0; k < i; k += 1) out[k] -= L[i * count + k] * out[i];
    }
    return out;
  };
  const y = solved(gap.map((v) => v - about));
  field(y);
  F.fill(0, val / 4, val / 4 + count);
  kernel.readAt(val, coef, at, count, per, m);
  const after = Math.sqrt(gap.reduce((s, v, i) => s + (v - about - F[val / 4 + i]) ** 2, 0));
  kernel.size(M);
  r.bent = { at: coef, per, m };
  r.block = { ...own, level: -about };
  r.free = Math.ceil(im / 16) * 16;
  return { unlike: [first / size, after / size] };
}
