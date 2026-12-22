import { seeded } from '../starfieldplus/universe';
import { fft2 } from './fft';
import { AMP, BUMP, CYCLICAL_SEED, GH, GW, H, HOLES, hash, oldHolesOf, power, SPECTRUM, SPREAD_NOISE, W, type Cycle } from './rails';

/**
 * CYCLICAL OMEGA's block (behind a switch, `block.ts`), its ripples: a cycle's flat ripples (`rails.ts`) made into a block `W` by
 * `H` by `D`, whose cut at depth 0 is the map. Every number comes from the seed and the cycle.
 * `makeFields` gives the push and the stretch at every point of a grid; `railAt` reads them for one galaxy.
 */

/** The block's depth. */
export const D = 0.5;
/** The random ripples are smoothed over this much (the map's own are not). */
const CALM = 0.02;
const TAU = 2 * Math.PI;

/** One line of `n` points (a power of two), `stride` apart from `start`, transformed through a small buffer. */
function lineFft(n: number): (re: Float64Array, im: Float64Array, start: number, stride: number, inverse: boolean) => void {
  const half = n / 2;
  const cos = new Float64Array(half);
  const sin = new Float64Array(half);
  for (let k = 0; k < half; k += 1) {
    cos[k] = Math.cos((TAU * k) / n);
    sin[k] = Math.sin((TAU * k) / n);
  }
  const bits = Math.round(Math.log2(n));
  const turned = new Int32Array(n);
  for (let i = 0; i < n; i += 1) {
    let r = 0;
    for (let b = 0; b < bits; b += 1) if ((i >> b) & 1) r |= 1 << (bits - 1 - b);
    turned[i] = r;
  }
  const a = new Float64Array(n);
  const b = new Float64Array(n);
  return (re, im, start, stride, inverse) => {
    for (let i = 0, p = start; i < n; i += 1, p += stride) {
      a[turned[i]] = re[p];
      b[turned[i]] = im[p];
    }
    const sign = inverse ? 1 : -1;
    for (let size = 2; size <= n; size <<= 1) {
      const h = size >> 1;
      const step = n / size;
      for (let k = 0, t = 0; k < h; k += 1, t += step) {
        const c = cos[t];
        const s = sign * sin[t];
        for (let i = k; i < n; i += size) {
          const x = a[i + h];
          const y = b[i + h];
          const xr = x * c - y * s;
          const xi = x * s + y * c;
          a[i + h] = a[i] - xr;
          b[i + h] = b[i] - xi;
          a[i] += xr;
          b[i] += xi;
        }
      }
    }
    const scale = inverse ? 1 / n : 1;
    for (let i = 0, p = start; i < n; i += 1, p += stride) {
      re[p] = a[i] * scale;
      im[p] = b[i] * scale;
    }
  };
}

/** A block's transform, in place: along, down, then deep. */
export function fft3(re: Float64Array, im: Float64Array, nx: number, ny: number, nz: number, inverse: boolean): void {
  const along = lineFft(nx);
  const down = lineFft(ny);
  const deep = lineFft(nz);
  for (let z = 0; z < nz; z += 1) for (let y = 0; y < ny; y += 1) along(re, im, (z * ny + y) * nx, 1, inverse);
  for (let z = 0; z < nz; z += 1) for (let x = 0; x < nx; x += 1) down(re, im, z * ny * nx + x, nx, inverse);
  for (let y = 0; y < ny; y += 1) for (let x = 0; x < nx; x += 1) deep(re, im, y * nx + x, nx * ny, inverse);
}

/** The spectrum whose flat cuts have the spectrum `flat`, as a table up to `most`. */
function solidOf(flat: (k: number) => number, most: number): (k: number) => number {
  const count = 1600;
  const pieces = 240;
  const table = new Float64Array(count + 1);
  const slope = (q: number): number => (flat(q * 1.0005) - flat(q * 0.9995)) / (q * 0.001);
  for (let i = 1; i <= count; i += 1) {
    const k = most * (i / count) ** 2;
    const end = Math.acosh(Math.max(2, (6 * most) / k));
    let sum = 0;
    for (let j = 0; j < pieces; j += 1) sum += (slope(k * Math.cosh((end * (j + 0.5)) / pieces)) * end) / pieces;
    table[i] = Math.max(0, (-2 / Math.PI) * sum);
  }
  return (k) => {
    const g = Math.sqrt(k / most) * count;
    if (g >= count || g < 1) return 0;
    const i = Math.floor(g);
    const t = g - i;
    const a = table[i];
    const b = table[i + 1];
    return a > 0 && b > 0 ? Math.exp(Math.log(a) * (1 - t) + Math.log(b) * t) : a * (1 - t) + b * t;
  };
}

/** A black hole off the first cut: `rails.ts`'s `Hole` with a depth. */
export type DeepHole = { qx: number; qy: number; qz: number; mass0: number; born: number; fall: number };

/** The black holes off the first cut, by the same birth rule as the map's: none nearer the cut than `clear`. */
function deepHolesOf(cycle: Cycle, wanted: number, clear: number): DeepHole[] {
  const { u, n, spread } = cycle;
  const known = cycle.holes.length;
  const each = Math.round(((HOLES.born + HOLES.bornSpread * spread) * Math.max(0, wanted - known)) / known);
  const sigma = 0.25 + spread;
  const out: DeepHole[] = [];
  for (let age = 0; age < HOLES.longest; age += 1) {
    const m = n - age;
    const random = seeded(hash(CYCLICAL_SEED, 61, age === 0 ? u : 0, m));
    for (let j = 0; j < each; j += 1) {
      const x = random() * W;
      const y = random() * H;
      const z = clear + random() * (D - 2 * clear);
      const life = Math.min(HOLES.longest, 1 + Math.floor(-Math.log(1 - random() * 0.999999) * HOLES.lifePace));
      const a = Math.max(1e-12, random());
      const mass = Math.exp(sigma * Math.sqrt(-2 * Math.log(a)) * Math.cos(TAU * random()));
      if (age >= life) continue;
      const draw = seeded(hash(CYCLICAL_SEED, 6, hash(u, m, j, 61), n))();
      out.push({ qx: x, qy: y, qz: z, mass0: mass * (1 + age), born: age > 0 ? 0.2126 + 0.0374 * draw : 0.3 + 0.15 * draw, fall: age > 0 ? 0.22 + 0.06 * draw : 0.3 + 0.15 * draw });
    }
  }
  return out;
}

/** The push (three ways) and the stretch (six) on the grid, one after another a point: x, y, z, xx, yy, zz, xy, xz, yz. */
export const FIELDS = 9;
export type Fields = {
  nx: number;
  ny: number;
  nz: number;
  at: Float32Array | Float64Array;
  /** How strongly the web grows in this cycle. */
  amp: number;
  /** The usual gap between two black holes, and the holes off the first cut. */
  spacing: number;
  deep: DeepHole[];
};

/** `half`: on a grid half as fine across and down. `exact`: kept to 64 bits. `clear`: `deepHolesOf`. */
export type FieldOptions = { nz?: number; half?: boolean; exact?: boolean; clear?: number };

export function makeFields(cycle: Cycle, options: FieldOptions = {}): Fields {
  const { nz = 64, half = true, exact = false, clear = 0.1 } = options;
  const nx = half ? GW / 2 : GW;
  const ny = half ? GH / 2 : GH;
  const flat = nx * ny;
  const all = flat * nz;
  const waves = (count: number, size: number): Float64Array => Float64Array.from({ length: count }, (_, i) => (TAU * (i < count / 2 ? i : i - count)) / size);
  const KX = waves(nx, W);
  const KY = waves(ny, H);
  const KZ = waves(nz, D);
  const edge = (ix: number, iy: number): boolean => ix === nx / 2 || iy === ny / 2;

  // The map's own ripples, each wave over its square: what the first cut must be.
  let mapRe = new Float64Array(cycle.ripples);
  let mapIm = new Float64Array(GW * GH);
  fft2(mapRe, mapIm, GW, GH);
  if (half) {
    const a = new Float64Array(flat);
    const b = new Float64Array(flat);
    for (let iy = 0; iy < ny; iy += 1) {
      for (let ix = 0; ix < nx; ix += 1) {
        const from = (iy < ny / 2 ? iy : iy + GH - ny) * GW + (ix < nx / 2 ? ix : ix + GW - nx);
        a[iy * nx + ix] = mapRe[from] / 4;
        b[iy * nx + ix] = mapIm[from] / 4;
      }
    }
    mapRe = a;
    mapIm = b;
  }
  for (let iy = 0; iy < ny; iy += 1) {
    for (let ix = 0; ix < nx; ix += 1) {
      const i = iy * nx + ix;
      const k2 = KX[ix] * KX[ix] + KY[iy] * KY[iy];
      if (k2 === 0 || edge(ix, iy)) mapRe[i] = mapIm[i] = 0;
      else {
        mapRe[i] /= k2;
        mapIm[i] /= k2;
      }
    }
  }

  // The map's spectrum (the web and the small ripples), and the block's.
  const smooth = SPECTRUM.smooth / GW;
  const cell = W / GW;
  const small = SPREAD_NOISE * cycle.spread;
  const web = (k: number): number => power(k) * Math.exp(-k * k * smooth * smooth);
  const fine = (k: number): number => Math.exp((-k * k * 4 * cell * cell) / 3);
  let webSum = 0;
  let fineSum = 0;
  for (let iy = 0; iy < GH; iy += 1) {
    for (let ix = 0; ix < GW; ix += 1) {
      const k = Math.hypot((TAU * (ix < GW / 2 ? ix : ix - GW)) / W, (TAU * (iy < GH / 2 ? iy : iy - GH)) / H);
      if (k > 0) {
        webSum += web(k);
        fineSum += fine(k);
      }
    }
  }
  const most = Math.hypot(KX[nx / 2], KY[ny / 2], KZ[nz / 2]) * 1.01;
  const solid = solidOf((k) => (((nz * nz * flat * flat * (web(k) / webSum + (small * small * fine(k)) / fineSum)) / k ** 4) * Math.PI) / D, most);
  const wide = BUMP.width * BUMP.width;
  const bump = solidOf((k) => (((((nz * flat) / (W * H)) * TAU * wide * Math.exp((-k * k * wide) / 2)) / (k * k)) * Math.PI) / D, most);

  // The block's own random ripples.
  const re = new Float64Array(all);
  const im = new Float64Array(all);
  const random = seeded(hash(CYCLICAL_SEED, 60, cycle.u, cycle.n, 1));
  for (let i = 0; i < all; i += 2) {
    const a = Math.sqrt(-2 * Math.log(Math.max(1e-12, random())));
    const b = TAU * random();
    re[i] = a * Math.cos(b);
    re[i + 1] = a * Math.sin(b);
  }
  fft3(re, im, nx, ny, nz, false);
  const strength = new Float64Array(all);
  const share = new Float64Array(all);
  const root = Math.sqrt(all);
  // (Worked out for one eighth of the waves: the others are the same ones the other way.)
  const other = (i: number, count: number): number => (i < count / 2 ? i : count - i);
  for (let iz = 0, i = 0; iz < nz; iz += 1) {
    const z = other(iz, nz);
    for (let iy = 0; iy < ny; iy += 1) {
      const y = other(iy, ny);
      const row = (z * ny + y) * nx;
      for (let ix = 0; ix < nx; ix += 1, i += 1) {
        const k2 = KX[ix] * KX[ix] + KY[iy] * KY[iy] + KZ[iz] * KZ[iz];
        if (k2 === 0 || edge(ix, iy) || iz === nz / 2) {
          re[i] = im[i] = 0;
          continue;
        }
        const first = row + other(ix, nx);
        if (first === i) {
          strength[i] = solid(Math.sqrt(k2));
          share[i] = (Math.exp((-k2 * CALM * CALM) / 2) * Math.sqrt(strength[i])) / root;
        } else strength[i] = strength[first];
        const by = share[first];
        re[i] *= by;
        im[i] *= by;
      }
    }
  }

  // A bump at every black hole: the map's (as `rails.ts` lays them) at depth 0, then the ones off it.
  const spacing = Math.sqrt((W * H) / cycle.holes.length);
  const deep = deepHolesOf(cycle, Math.round((W * H * D) / spacing ** 3), clear);
  const centres = [...oldHolesOf(cycle.n, cycle.spread, cycle.holes), ...cycle.holes.filter((hole) => !hole.inherited)].map(({ qx, qy, mass0 }) => ({ qx, qy, qz: 0, mass0 })).concat(deep);
  const longest = 4.5 / BUMP.width;
  const within = (K: Float64Array, count: number): number[] => Array.from(K.keys()).filter((i) => Math.abs(K[i]) <= longest && i !== count / 2);
  const [xs, ys, zs] = [within(KX, nx), within(KY, ny), within(KZ, nz)];
  // (Each wave's turn at a hole: the three ways' own turns, one after another.)
  const turns = (K: Float64Array, list: number[], q: number): { c: Float64Array; s: Float64Array } => ({ c: Float64Array.from(list, (i) => Math.cos(K[i] * q)), s: Float64Array.from(list, (i) => -Math.sin(K[i] * q)) });
  const sizes = new Float64Array(xs.length * ys.length * zs.length);
  let at = 0;
  for (const iz of zs) for (const iy of ys) for (const ix of xs) {
    const k = Math.hypot(KX[ix], KY[iy], KZ[iz]);
    sizes[at++] = k === 0 ? 0 : bump(k);
  }
  for (const hole of centres) {
    const height = BUMP.height * (1 + 0.5 * Math.log(1 + hole.mass0));
    const [tx, ty, tz] = [turns(KX, xs, hole.qx), turns(KY, ys, hole.qy), turns(KZ, zs, hole.qz)];
    at = 0;
    for (let c = 0; c < zs.length; c += 1) {
      for (let b = 0; b < ys.length; b += 1) {
        const pr = tz.c[c] * ty.c[b] - tz.s[c] * ty.s[b];
        const pi = tz.c[c] * ty.s[b] + tz.s[c] * ty.c[b];
        const row = (zs[c] * ny + ys[b]) * nx;
        for (let a = 0; a < xs.length; a += 1, at += 1) {
          const v = height * sizes[at];
          re[row + xs[a]] += v * (pr * tx.c[a] - pi * tx.s[a]);
          im[row + xs[a]] += v * (pr * tx.s[a] + pi * tx.c[a]);
        }
      }
    }
  }

  // Three things asked of the cut at depth 0: its value is the map's, its slope across is 0, its curve across is 0.
  for (let j = 0; j < flat; j += 1) {
    if (edge(j % nx, Math.floor(j / nx))) continue;
    let [s0, s2, s4, ar, ai, br, bi, cr, ci] = [0, 0, 0, 0, 0, 0, 0, 0, 0];
    for (let iz = 0, i = j; iz < nz; iz += 1, i += flat) {
      const q = KZ[iz];
      const q2 = q * q;
      const p = strength[i];
      s0 += p;
      s2 += q2 * p;
      s4 += q2 * q2 * p;
      ar += re[i];
      ai += im[i];
      br += q * re[i];
      bi += q * im[i];
      cr += q2 * re[i];
      ci += q2 * im[i];
    }
    if (!(s0 > 0)) continue;
    const vr = mapRe[j] * nz - ar;
    const vi = mapIm[j] * nz - ai;
    const det = s0 * s4 - s2 * s2;
    const curve = det > 1e-12 * s0 * s4;
    const Ar = curve ? (s4 * vr + s2 * cr) / det : vr / s0;
    const Ai = curve ? (s4 * vi + s2 * ci) / det : vi / s0;
    const Cr = curve ? (-s2 * vr - s0 * cr) / det : 0;
    const Ci = curve ? (-s2 * vi - s0 * ci) / det : 0;
    const Br = -br / s2;
    const Bi = -bi / s2;
    for (let iz = 0, i = j; iz < nz; iz += 1, i += flat) {
      const q = KZ[iz];
      const p = strength[i];
      re[i] += p * (Ar + q * Br + q * q * Cr);
      im[i] += p * (Ai + q * Bi + q * q * Ci);
    }
  }

  // The nine fields, two to a transform: a push is the wave turned a quarter, a stretch the wave times both its ways.
  const out = exact ? new Float64Array(all * FIELDS) : new Float32Array(all * FIELDS);
  const u = strength; // (its numbers are done with: used again)
  const v = share;
  const pairs: readonly (readonly [number, number])[] = [[0, 1], [3, 4], [6, 2], [7, 8], [5, -1]];
  for (const [first, second] of pairs) {
    for (let iz = 0, i = 0; iz < nz; iz += 1) {
      const z = KZ[iz];
      for (let iy = 0; iy < ny; iy += 1) {
        const y = KY[iy];
        for (let ix = 0; ix < nx; ix += 1, i += 1) {
          const x = KX[ix];
          const a = re[i];
          const b = im[i];
          if (first === 0) {
            u[i] = -x * b - y * a;
            v[i] = x * a - y * b;
          } else if (first === 3) {
            u[i] = -x * x * a + y * y * b;
            v[i] = -x * x * b - y * y * a;
          } else if (first === 6) {
            u[i] = -x * y * a - z * a;
            v[i] = -x * y * b - z * b;
          } else if (first === 7) {
            u[i] = -x * z * a + y * z * b;
            v[i] = -x * z * b - y * z * a;
          } else {
            u[i] = -z * z * a;
            v[i] = -z * z * b;
          }
        }
      }
    }
    fft3(u, v, nx, ny, nz, true);
    for (let i = 0; i < all; i += 1) {
      out[i * FIELDS + first] = u[i];
      if (second >= 0) out[i * FIELDS + second] = v[i];
    }
  }
  return { nx, ny, nz, at: out, amp: AMP.base * cycle.constants.gravity, spacing, deep };
}

/** Galaxies on their rails in the block: where each starts, the three ways it folds and when (`folds`), and how far it goes each way (`steps`). */
export type Rails3 = { q: Float32Array | Float64Array; steps: Float32Array; folds: Float32Array };
export const newRails3 = (n: number, exact = false): Rails3 => ({ q: exact ? new Float64Array(n * 3) : new Float32Array(n * 3), steps: new Float32Array(n * 9), folds: new Float32Array(n * 3) });

const V = new Float64Array(FIELDS);
const E = new Float64Array(9);
const wrap = (v: number, span: number): number => ((v % span) + span) % span;

/** The fields at a place, into `V`, times the cycle's strength. */
function readAt(fields: Fields, x: number, y: number, z: number): void {
  const { nx, ny, nz, at, amp } = fields;
  const gx = wrap(x / W, 1) * nx;
  const gy = wrap(y / H, 1) * ny;
  const gz = wrap(z / D, 1) * nz;
  const x0 = Math.floor(gx);
  const y0 = Math.floor(gy);
  const z0 = Math.floor(gz);
  const fx = gx - x0;
  const fy = gy - y0;
  const fz = gz - z0;
  const xa = x0 % nx;
  const xb = (x0 + 1) % nx;
  const ya = (y0 % ny) * nx;
  const yb = ((y0 + 1) % ny) * nx;
  const za = (z0 % nz) * nx * ny;
  const zb = ((z0 + 1) % nz) * nx * ny;
  const a = (za + ya + xa) * FIELDS;
  const b = (za + ya + xb) * FIELDS;
  const c = (za + yb + xa) * FIELDS;
  const d = (za + yb + xb) * FIELDS;
  const e = (zb + ya + xa) * FIELDS;
  const f = (zb + ya + xb) * FIELDS;
  const g = (zb + yb + xa) * FIELDS;
  const h = (zb + yb + xb) * FIELDS;
  for (let k = 0; k < FIELDS; k += 1) {
    const near = (at[a + k] * (1 - fx) + at[b + k] * fx) * (1 - fy) + (at[c + k] * (1 - fx) + at[d + k] * fx) * fy;
    const far = fz === 0 ? near : (at[e + k] * (1 - fx) + at[f + k] * fx) * (1 - fy) + (at[g + k] * (1 - fx) + at[h + k] * fx) * fy;
    V[k] = amp * (fz === 0 ? near : near * (1 - fz) + far * fz);
  }
}

/** A place's push at full growth. */
export function pushAt(fields: Fields, x: number, y: number, z: number): [number, number, number] {
  readAt(fields, x, y, z);
  return [V[0], V[1], V[2]];
}

/** Two of the three ways turned until the stretch between them (`m[j]`) is 0. */
const M = new Float64Array(6);
function turnPair(p: number, q: number, j: number, k: number, l: number): void {
  // (M: xx, yy, zz, xy, xz, yz; p, q the two ways, j between them, k and l between each of them and the third.)
  const m = M[j];
  if (m === 0) return;
  const th = (M[q] - M[p]) / (2 * m);
  const t = (th < 0 ? -1 : 1) / (Math.abs(th) + Math.sqrt(th * th + 1));
  const c = 1 / Math.sqrt(t * t + 1);
  const s = t * c;
  M[p] -= t * m;
  M[q] += t * m;
  M[j] = 0;
  const was = M[k];
  M[k] = c * was - s * M[l];
  M[l] = s * was + c * M[l];
  for (let r = 0; r < 3; r += 1) {
    const a = E[p * 3 + r];
    const b = E[q * 3 + r];
    E[p * 3 + r] = c * a - s * b;
    E[q * 3 + r] = s * a + c * b;
  }
}

/** Galaxy `i` put on its rails at a starting place. */
export function railAt(fields: Fields, out: Rails3, i: number, x: number, y: number, z: number): void {
  readAt(fields, x, y, z);
  for (let k = 0; k < 6; k += 1) M[k] = V[3 + k];
  E.fill(0);
  E[0] = E[4] = E[8] = 1;
  for (let sweep = 0; sweep < 6; sweep += 1) {
    if (Math.abs(M[3]) + Math.abs(M[4]) + Math.abs(M[5]) < 1e-9 * (Math.abs(M[0]) + Math.abs(M[1]) + Math.abs(M[2]))) break;
    turnPair(0, 1, 3, 4, 5);
    turnPair(0, 2, 4, 3, 5);
    turnPair(1, 2, 5, 3, 4);
  }
  out.q[i * 3] = x;
  out.q[i * 3 + 1] = y;
  out.q[i * 3 + 2] = z;
  for (let k = 0; k < 3; k += 1) {
    const j = k * 3;
    const along = V[0] * E[j] + V[1] * E[j + 1] + V[2] * E[j + 2];
    out.folds[i * 3 + k] = M[k] < 0 ? -1 / M[k] : Infinity;
    for (let r = 0; r < 3; r += 1) out.steps[i * 9 + j + r] = along * E[j + r];
  }
}

/** Where galaxy `i` is on the web at growth `g` (not wrapped), into `P3`: along each way it goes until it folds that way. */
export const P3 = new Float64Array(3);
export function webAt3(rails: Rails3, i: number, g: number): void {
  const { q, steps, folds } = rails;
  let x = q[i * 3];
  let y = q[i * 3 + 1];
  let z = q[i * 3 + 2];
  for (let k = 0; k < 3; k += 1) {
    const fold = folds[i * 3 + k];
    const m = g < fold ? g : fold;
    const j = i * 9 + k * 3;
    x += m * steps[j];
    y += m * steps[j + 1];
    z += m * steps[j + 2];
  }
  P3[0] = x;
  P3[1] = y;
  P3[2] = z;
}

/** The growth at which galaxy `i` folds the first way and the second. */
export function foldsOf(rails: Rails3, i: number): [number, number] {
  const a = rails.folds[i * 3];
  const b = rails.folds[i * 3 + 1];
  const c = rails.folds[i * 3 + 2];
  const least = Math.min(a, b, c);
  return [least, a === least ? Math.min(b, c) : b === least ? Math.min(a, c) : Math.min(a, b)];
}
