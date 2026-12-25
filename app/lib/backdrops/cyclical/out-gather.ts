import { GATHER_KERNEL } from './out-gather-kernel';
import { GROW_OUT, clothAt, type Centre, type Cloth } from './web-cloth';
import { FINE, type Gathered } from './web-hull';
import { READINGS, type Reading } from './web-points';
import { LATTICES, type Lattice, type Ripples } from './web-ripples';

/**
 * ONE MORE ROLL OUT, the web that lies on the map: gathered no farther than the map is (`GROW_OUT`), the cloth folds twice in few places, and there are too few threads for the eye. So after its one step
 * it draws together in small ones, each piece up the slope of what lies near by: a thread is thicker and drawn in, and stands where it stood.
 */
export const TOGETHER = { /** How wide "near by" is at each step (squares). */ reach: [3, 2] as readonly number[], /** How much of the way up a piece goes, and of `reach` at most. */ part: 0.8, most: 0.9, /** Only where more lies than this (1: even), wholly from `from + over` on. */ from: 1.2, over: 2 };

/** Run together over `r` squares each way, along one way of the grid. */
function along(from: Float32Array, to: Float32Array, [nx, ny, nz]: Lattice['dim'], way: 0 | 1 | 2, r: number, round: boolean): void {
  const n = [nx, ny, nz][way];
  const step = [1, nx, nx * ny][way];
  const by = 1 / (2 * r + 1);
  const wrap = (i: number): number => (round ? ((i % n) + n) % n : Math.max(0, Math.min(n - 1, i))) * step;
  if (way === 0) {
    const [lead, last] = [0, 1].map((e) => Int32Array.from({ length: n }, (_, i) => wrap(e === 0 ? i + r + 1 : i - r)));
    for (let o = 0; o < from.length; o += nx) {
      let sum = 0;
      for (let j = -r; j <= r; j += 1) sum += from[o + wrap(j)];
      for (let i = 0; i < n; i += 1) {
        to[o + i] = sum * by;
        sum += from[o + lead[i]] - from[o + last[i]];
      }
    }
    return;
  }
  // (Whole rows at once, so that memory is read in its own order.)
  const [outer, wide] = way === 1 ? [nz, nx * ny] : [ny, nx];
  const sum = new Float32Array(nx);
  for (let q = 0; q < outer; q += 1) {
    const o = q * wide;
    sum.fill(0);
    for (let j = -r; j <= r; j += 1) for (let x = 0, a = o + wrap(j); x < nx; x += 1, a += 1) sum[x] += from[a];
    for (let i = 0; i < n; i += 1) {
      const [t, a, b] = [o + i * step, o + wrap(i + r + 1), o + wrap(i - r)];
      for (let x = 0; x < nx; x += 1) {
        to[t + x] = sum[x] * by;
        sum[x] += from[a + x] - from[b + x];
      }
    }
  }
}

/** The steps in plain sums, in place: for where there is no kernel (slower, and the same but for the last digits). */
export function togetherPlain(g: Gathered, l: Lattice): void {
  const [nx, ny, nz] = l.dim;
  const { round } = l;
  const { off } = g;
  const n = nx * ny * nz;
  const flat = nx * ny;
  let [lies, other] = [new Float32Array(n), new Float32Array(n)];
  const by = 1 / FINE;
  const [mx, my, mz] = [nx - 1, ny - 1, nz - 1];
  for (const reach of TOGETHER.reach) {
    lies.fill(0);
    // (The lattices are powers of two each way: going round is cutting off.)
    for (let z = 0, i = 0; z < nz; z += 1) for (let y = 0; y < ny; y += 1) for (let x = 0; x < nx; x += 1, i += 3) {
      const [u, v, w] = [x + off[i] * by, y + off[i + 1] * by, z + off[i + 2] * by];
      const [a, b, c] = [Math.floor(u), Math.floor(v), Math.floor(w)];
      if (!round && (a < 0 || b < 0 || c < 0 || a >= mx || b >= my || c >= mz)) continue;
      const [fu, fv, fw] = [u - a, v - b, w - c];
      const [a0, a1] = [a & mx, (a + 1) & mx];
      const [b0, b1] = [(b & my) * nx, ((b + 1) & my) * nx];
      const [c0, c1] = [(c & mz) * flat, ((c + 1) & mz) * flat];
      const [p, q, r, s] = [(1 - fu) * (1 - fv), fu * (1 - fv), (1 - fu) * fv, fu * fv];
      lies[c0 + b0 + a0] += p * (1 - fw);
      lies[c0 + b0 + a1] += q * (1 - fw);
      lies[c0 + b1 + a0] += r * (1 - fw);
      lies[c0 + b1 + a1] += s * (1 - fw);
      lies[c1 + b0 + a0] += p * fw;
      lies[c1 + b0 + a1] += q * fw;
      lies[c1 + b1 + a0] += r * fw;
      lies[c1 + b1 + a1] += s * fw;
    }
    // (Three times over so many squares is a bell as wide as `reach`.)
    for (let pass = 0; pass < 3; pass += 1) for (const way of [0, 1, 2] as const) {
      along(lies, other, l.dim, way, reach, round);
      [lies, other] = [other, lies];
    }
    const far = TOGETHER.most * reach;
    const up = (TOGETHER.part * reach * reach) / 2;
    for (let z = 0, i = 0; z < nz; z += 1) for (let y = 0; y < ny; y += 1) for (let x = 0; x < nx; x += 1, i += 3) {
      const [u, v, w] = [x + off[i] * by + 0.5, y + off[i + 1] * by + 0.5, z + off[i + 2] * by + 0.5];
      const [a, b, c] = [Math.floor(u), Math.floor(v), Math.floor(w)];
      if (!round && (a < 1 || b < 1 || c < 1 || a >= mx || b >= my || c >= mz)) continue;
      const [A, B, E] = [a & mx, (b & my) * nx, (c & mz) * flat];
      const m = lies[E + B + A];
      if (m <= TOGETHER.from) continue;
      const k = (up * Math.min(1, (m - TOGETHER.from) / TOGETHER.over)) / m;
      // (The slope at the place itself: it leans from this square's middle by how it bends.)
      for (let q = 0; q < 3; q += 1) {
        const [hi, lo] = q === 0 ? [E + B + ((a + 1) & mx), E + B + ((a - 1) & mx)] : q === 1 ? [E + ((b + 1) & my) * nx + A, E + ((b - 1) & my) * nx + A] : [((c + 1) & mz) * flat + B + A, ((c - 1) & mz) * flat + B + A];
        const past = (q === 0 ? u - a : q === 1 ? v - b : w - c) - 0.5;
        const slope = lies[hi] - lies[lo] + 2 * past * (lies[hi] + lies[lo] - 2 * m);
        off[i + q] = Math.max(-32768, Math.min(32767, Math.round(off[i + q] + Math.max(-far, Math.min(far, k * slope)) * FINE)));
      }
    }
  }
}

type Kernel = { together: (off: number, lies: number, other: number, nx: number, ny: number, nz: number, round: number, reach: number, part: number, far: number, from: number, over: number) => void; __heap_base: WebAssembly.Global };
let had: { its: Kernel; memory: WebAssembly.Memory } | null | undefined;
function kernel(): { its: Kernel; memory: WebAssembly.Memory } | null {
  if (had !== undefined) return had;
  try {
    const code = Uint8Array.from(atob(GATHER_KERNEL), (c) => c.charCodeAt(0));
    const memory = new WebAssembly.Memory({ initial: 16 });
    had = { memory, its: new WebAssembly.Instance(new WebAssembly.Module(code), { env: { memory } }).exports as unknown as Kernel };
  } catch {
    had = null;
  }
  return had;
}
/** The steps, in place. */
export function drawnTogether(g: Gathered, l: Lattice): void {
  const got = kernel();
  if (got === null) return togetherPlain(g, l);
  const { its, memory } = got;
  const [nx, ny, nz] = l.dim;
  const n = nx * ny * nz;
  const at = Math.ceil((its.__heap_base.value as number) / 16) * 16;
  const lies = at + Math.ceil((n * 6 + 16) / 16) * 16;
  const short = lies + n * 8 - memory.buffer.byteLength;
  if (short > 0) memory.grow(Math.ceil(short / 65536));
  const off = new Int16Array(memory.buffer, at, n * 3);
  off.set(g.off);
  for (const reach of TOGETHER.reach) its.together(at, lies, lies + n * 4, nx, ny, nz, l.round ? 1 : 0, reach, (TOGETHER.part * reach * reach) / 2, TOGETHER.most * reach, TOGETHER.from, TOGETHER.over);
  g.off.set(off);
}

/** The cloth as this way out has it: the map's own growth, and then drawn together. */
export function clothOut(ripples: Ripples, minute: number, centre: Centre | null, into: Cloth | null = null): Cloth {
  const cloth = clothAt(ripples, minute, centre, into, GROW_OUT);
  cloth.at.forEach((g, k) => drawnTogether(g, LATTICES[k]));
  return cloth;
}
/** And how it is read into points: gathered less, a direction counts as fallen in sooner, the coarser the squares. */
export const READINGS_OUT: readonly Reading[] = READINGS.map((r, k) => ({ ...r, soft: [0.75, 0.6, 0.5][k], lines: true, most: 1, thin: r.thin * 3 }));
