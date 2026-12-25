/**
 * LAND WITHOUT WATER: SMALL CRATERS, from where past.ts leaves off (some 40 m of radius) down to a hand's breadth, and the blocks the young ones threw out. They lie in the square itself, heights and all, so its shade knows them.
 *
 * The same law of sizes goes on: a lattice in space, each layer 1.9 times finer, so 3.6 times as many. Within a layer they fall by the law too, from 0.33 of a cell to a 1.9th of it. Each crater is found once for a square and laid
 * on the samples it covers. A layer comes in with the level whose samples can show it, by a share told by its size and the level alone; a finer square lies on its parent's heights (`finer.ts`), so it adds only what the parent hadn't.
 * So nothing hangs on who made a square, or when. Only `+ - * /`, `floor` and `sqrt`.
 */
import { hash32 } from '../noise';
import { CORE, EDGE, FACES, RADIUS, SIDE, facePoint, type Three } from './squares';

/** What of a dead world goes along with its squares: its craters' seed, and how many of the lattice's places are taken (past.ts `small`). */
export type Bare = { seed: number; small: number };

const STEP = 1.9;
/** The coarsest layer here: past.ts's lattice begins at 6.6 and has 14 layers; this is the fifteenth (radius 40 to 21 m). */
const FIRST = 14, LAST = 26;
const PER = Float64Array.from({ length: LAST + 1 }, (_, n) => { let s = 6.6; for (let k = 0; k < n; k += 1) s *= STEP; return s; });
/** How much of a crater of this radius samples so wide can show: nothing under 1.6 of them, all of it from 3.2 on. */
const shows = (r: number, step: number): number => { const t = r / step / 1.6 - 1; return t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t); };

/** A crater at `q` of its radius, in radii: how deep `d`, how high its rim `m`; `soft`: 0 a sharp bowl with a sharp rim, 1 a hollow and nothing else. */
function shape(q: number, d: number, m: number, soft: number): number {
  if (q < 1) { const bowl = (m + d) * q * q - d; if (soft <= 0) return bowl; const v = 1 - q * q; return bowl * (1 - soft) + soft * (m - (m + d) * v * v * (1 + 0.5 * q * q)); }
  const t = (q - 1) / 0.9; if (t >= 1) return 0; const v = 1 - t; return m * v * v * v;
}

/** Lays them on a square's heights (metres): `was` is how wide the samples of the square were that these heights come from (0: they come from no square and have none yet). `rock`: called for each sample a block lies on. */
export function pock(h: Float32Array, bare: Bare, l: number, f: number, i: number, j: number, was: number, rock: ((k: number) => void) | null = null): void {
  const side = 2 / 4 ** l, wide = side / CORE, a0 = -1 + i * side - EDGE * wide, b0 = -1 + j * side - EDGE * wide, F = FACES[f], P: Three = [0, 0, 0];
  // (The face's three ways are the lattice's own, one each: which, and which way round.)
  const out = F[0] !== 0 ? 0 : F[1] !== 0 ? 1 : 2, u = F[3] !== 0 ? 0 : F[4] !== 0 ? 1 : 2, v = 3 - out - u, su = F[3 + u], sv = F[6 + v], sm = F[out];
  // How wide a sample is on the ground here (metres), along each way; the finer of them decides nothing: the level does.
  const metres = wide * RADIUS, C = [0, 0, 0];
  const ends = (a: number, b: number): Three => { facePoint(f, a, b, P); return [P[0], P[1], P[2]]; };
  const A = a0 + (SIDE - 1) * wide, B = b0 + (SIDE - 1) * wide, corners = [ends(a0, b0), ends(A, b0), ends(a0, B), ends(A, B), ends((a0 + A) / 2, (b0 + B) / 2)];
  for (let layer = FIRST; layer <= LAST; layer += 1) {
    const s = PER[layer], most = (0.33 / s) * RADIUS; if (shows(most, metres) <= 0) break;
    if (was > 0 && shows(most / STEP, was) >= 1) continue; // (The parent has them all.)
    const lo = [0, 0, 0], hi = [0, 0, 0]; for (const k of [u, v, out]) { lo[k] = Math.floor(Math.min(...corners.map((c) => c[k])) * s) - 1; hi[k] = Math.floor(Math.max(...corners.map((c) => c[k])) * s) + 1; }
    for (let cu = lo[u]; cu <= hi[u]; cu += 1) for (let cv = lo[v]; cv <= hi[v]; cv += 1) {
      // Where the ball runs through this column of cells (the middle's own place, and its slope there for how many cells aside).
      const x = (cu + 0.5) / s, y = (cv + 0.5) / s, left = 1 - x * x - y * y; if (left <= 0) continue;
      const z = Math.sqrt(left), lean = (Math.abs(x) + Math.abs(y)) / z, top = z * s * sm, from = Math.max(lo[out], Math.floor(top - 0.6 - lean * 0.6)), to = Math.min(hi[out], Math.floor(top + 0.6 + lean * 0.6));
      for (let cm = from; cm <= to; cm += 1) {
        C[u] = cu; C[v] = cv; C[out] = cm;
        const h1 = hash32(C[0] ^ bare.seed, C[1], C[2]); if ((h1 & 0xffff) / 65536 > bare.small) continue;
        const h2 = hash32(h1, 17, layer); let mx = C[0] + 0.25 + (h2 & 0xffff) / 131072, my = C[1] + 0.25 + (h2 >>> 16) / 131072, mz = C[2] + 0.25 + (h1 >>> 16) / 131072;
        const len = Math.sqrt(mx * mx + my * my + mz * mz) / s; if (len < 1 - 0.29 / s || len > 1 + 0.29 / s) continue;
        mx /= len * s; my /= len * s; mz /= len * s;
        const h3 = hash32(h2, 3, layer), r = most / (1 + 0.9 * ((h3 & 0xffff) / 65536)), much = shows(r, metres) - (was > 0 ? shows(r, was) : 0); if (much <= 0) continue;
        // OLD ONES ARE SOFT: dust falling and small hits wear a bowl down to a hollow. Most of what one sees is old; one in eight is sharp.
        const young = (h3 >>> 16) / 65536, sharp = young > 0.88, age = sharp ? 0 : 1 - young / 0.88, soft = sharp ? 0 : 0.55 + 0.45 * age, deep = r * (sharp ? 0.4 : 0.26 * (1 - age) + 0.05), rim = r * (sharp ? 0.085 : 0.03 * (1 - age));
        // Its middle in this square's own samples.
        const M = [mx, my, mz], on = M[out] * sm; if (on <= 0) continue;
        const ax = ((M[u] * su) / on - a0) / wide, by = ((M[v] * sv) / on - b0) / wide;
        lay(ax, by, (r * 1.9) / metres, mx, my, mz, (k, d) => { h[k] += much * shape(d / r, deep, rim, soft); });
        if (sharp && rock !== null && layer <= LAST - 5) blocks(h3, r, mx, my, mz);
      }
    }
  }
  /** Every sample within `reach` samples of a place, with its way from there in metres. (On a face's edge a sample is nearly twice as narrow on the ground as it is on the cube: so twice as many are looked at.) */
  function lay(ax: number, by: number, reach: number, mx: number, my: number, mz: number, put: (k: number, d: number) => void): void {
    const wideU = reach * 2.05, x0 = Math.max(0, Math.ceil(ax - wideU)), x1 = Math.min(SIDE - 1, Math.floor(ax + wideU)), y0 = Math.max(0, Math.ceil(by - wideU)), y1 = Math.min(SIDE - 1, Math.floor(by + wideU)), far = (reach * metres) / RADIUS, far2 = far * far;
    for (let y = y0; y <= y1; y += 1) for (let x = x0; x <= x1; x += 1) { facePoint(f, a0 + x * wide, b0 + y * wide, P); const ex = P[0] - mx, ey = P[1] - my, ez = P[2] - mz, d2 = ex * ex + ey * ey + ez * ez; if (d2 < far2) put(y * SIDE + x, Math.sqrt(d2) * RADIUS); }
  }
  /** BLOCKS lie where a young one threw them: most close by its rim, the greatest a seventh of its radius, twice as many of each half as large. Each is a lump with its top cut flat. */
  function blocks(seed: number, r: number, mx: number, my: number, mz: number): void {
    const e = Math.abs(mx) < 0.8 ? [0, mz, -my] : [-mz, 0, mx], el = Math.sqrt(e[0] * e[0] + e[1] * e[1] + e[2] * e[2]), a = e.map((c) => c / el), b = [my * a[2] - mz * a[1], mz * a[0] - mx * a[2], mx * a[1] - my * a[0]];
    for (let n = 0; n < 40; n += 1) {
      const g = hash32(seed, 41, n), g2 = hash32(g, 5, n), size = (r / 7) / (1 + n * 0.28) * (0.7 + 0.6 * ((g & 255) / 255)), much = shows(size, metres) - (was > 0 ? shows(size, was) : 0); if (much <= 0) continue;
      let p = ((g >>> 8) & 0xfff) / 2048 - 1, q = ((g >>> 20) & 0xfff) / 2048 - 1; const w = p * p + q * q; if (w > 1 || w < 0.01) continue;
      const root = Math.sqrt(w), off = (r * (0.9 + 1.9 * w * w)) / RADIUS; p *= off / root; q *= off / root;
      let x = mx + a[0] * p + b[0] * q, y = my + a[1] * p + b[1] * q, z = mz + a[2] * p + b[2] * q; const len = Math.sqrt(x * x + y * y + z * z); x /= len; y /= len; z /= len;
      const M = [x, y, z], on = M[out] * sm; if (on <= 0) continue;
      const tall = size * (0.7 + 0.7 * ((g2 & 255) / 255)), tiltA = ((g2 >>> 8) & 255) / 255 - 0.5, tiltB = ((g2 >>> 16) & 255) / 255 - 0.5, long = 0.6 + 0.4 * ((g2 >>> 24) / 255);
      const ax = ((M[u] * su) / on - a0) / wide, by = ((M[v] * sv) / on - b0) / wide;
      lay(ax, by, (size * 1.3) / metres, x, y, z, (k, d) => {
        // (Its own two ways on the ground, one of them shorter.)
        const ex = (P[0] - x) * RADIUS, ey = (P[1] - y) * RADIUS, ez = (P[2] - z) * RADIUS, ga = (ex * a[0] + ey * a[1] + ez * a[2]) / size, gb = (ex * b[0] + ey * b[1] + ez * b[2]) / (size * long), e2 = ga * ga + gb * gb; void d;
        if (e2 >= 1) return; const v2 = 1 - e2 * e2, up = tall * Math.min(1, v2 * 1.7) * (1 + 0.5 * tiltA * ga + 0.5 * tiltB * gb); h[k] += much * up; if (much > 0.3 && v2 > 0.25) rock?.(k);
      });
    }
  }
}
