import { ROUND_KERNEL } from './life-round-kernel';
import { CYCLICAL_SEED, hash } from './rails';
import { strengthOf } from './web-ripples';

/**
 * THE LIFE OF THE SHAPE (docs/lanes/life-of-the-shape/BRIEF.md), its ripples: A WHOLE THAT IS TRULY ROUND, and not a box. A place is four numbers of length 1: the skin of a ball one dimension up, `ROUND.radius` map widths
 * from its middle. So the point farthest from the centre is ONE place, and not eight corners. That the whole closes on itself is a working assumption (docs/cosmology.md); all that hangs on it is in the files called `life-`.
 *
 * Ripples even in four directions, read on that skin, are even on it. Two lattices, 64 squares each way: `wide` holds the whole, `fine` is a small tile with what is smaller. How strong each wave is follows from the web's own
 * law (`strengthOf`): it is worked out so that what is READ ON THE SKIN has it.
 */
export const ROUND = { /** Map widths. */ radius: 0.79, /** The two lattices' sides, in radii (over 2: nothing on the skin meets itself). */ wide: 2.4, fine: 0.66, /** Up to this share of what `wide` can hold it is asked; `fine` holds the rest. */ upTo: 0.62 };
export const M = 64;
/** How wide a chart's squares are at the seam, in radii: what is finer than they can hold isn't asked of the ripples. */
export const CELL_AT = 0.0105;
type Sums = {
  deal: (re: number, im: number, gain: number, per: number, bell: number, flat: number, seed: number) => void;
  turns: (c: number, s: number) => void;
  wave: (re: number, im: number) => void;
  size: (n: number) => void;
  readAt: (out: number, f: number, at: number, many: number, per: number, m: number) => void;
  layAt: (v: number, f: number, at: number, many: number, per: number, m: number) => void;
  chart: (out: number, f: number, n: number, wide: number, pole: number, rot: number, per: number, last: number, m: number) => void;
  bake: (off: number, other: number, mend: number, mend2: number, nm: number, n: number, wide: number, pole: number, fine: number, band: number, to: number, lit: number) => number;
  nest: (a: number, la: number, wideA: number, g: number, lg: number, wideG: number, n: number, fine: number, at: number, band: number) => void;
  push: (phi: number, more: number, nm: number, n: number, wide: number, calm: number, level: number, by: number) => void;
  mass: (T: number, n: number, wide: number, pole: number, at: number, radius: number, much: number, fades: number, soft2: number) => void;
  block: (list: number, n: number, wide: number, pole: number, a: number, nx: number, ny: number, nz: number, level: number, at: number, way: number, by: number, half: number, seam: number, far: number) => void;
  __heap_base: WebAssembly.Global;
};
export type RoundKernel = Sums & { memory: WebAssembly.Memory; from: number };
export function roundKernel(): RoundKernel {
  const memory = new WebAssembly.Memory({ initial: 16 });
  const its = new WebAssembly.Instance(new WebAssembly.Module(Uint8Array.from(atob(ROUND_KERNEL), (c) => c.charCodeAt(0))), { env: { memory } }).exports as unknown as Sums;
  return { ...its, memory, from: Math.ceil((its.__heap_base.value as number) / 16) * 16 };
}
export function room({ memory }: RoundKernel, end: number): void {
  const short = end - memory.buffer.byteLength;
  if (short > 0) memory.grow(Math.ceil(short / 65536));
}

const TAU = 2 * Math.PI;
/** What a chart's squares can hold of a wave (as `heldBy` in web-ripples.ts), by the squares' width where they are narrowest. */
const HOLDS = 0.25;
/** The law read on the skin, `P3` by wave number, as the law of the four-way field it is cut from: P4(K) = -2 x the sum over k from K of P3'(k) / sqrt(k² - K²). */
function lawInFour(cell: number, most: number): (k: number) => number {
  const P3 = (k: number): number => (strengthOf(k) * Math.exp(-HOLDS * k * k * cell * cell)) / (k * k * k * k);
  const n = 160;
  const low = 0.05;
  const table = Float64Array.from({ length: n + 1 }, (_, i) => {
    const K = low * (most / low) ** (i / n);
    // (k = K sqrt(1 + u²): the root in the sum goes.)
    let sum = 0;
    const steps = 400;
    for (let j = 0; j < steps; j += 1) {
      const u = Math.exp(-7 + (10 * (j + 0.5)) / steps);
      const k = K * Math.sqrt(1 + u * u);
      const slope = (P3(k * 1.001) - P3(k * 0.999)) / (0.002 * k);
      sum += (slope * u * (10 / steps) * K) / k;
    }
    return Math.max(0, -2 * sum);
  });
  return (k) => {
    const t = (Math.log(Math.max(low, k) / low) / Math.log(most / low)) * n;
    const i = Math.min(n - 1, Math.floor(t));
    return i < 0 ? 0 : table[i] + (table[i + 1] - table[i]) * Math.min(1, t - i);
  };
}

/** One lattice's field: made in the kernel's memory, and kept there. `at`: where. `per`: its squares to a radius. */
export type Field = { at: number; per: number; m: number };
export type RoundRipples = { u: number; n: number; amp: number; kernel: RoundKernel; wide: Field; fine: Field; /** How the skin is turned: the centre lies at the pole. Sixteen numbers. */ rot: Float32Array; /** Where the kernel's memory is free from. */ free: number; /** How strong a wave of the four-way field is. */ law: (k: number) => number; /** The map's own block laid in (`life-block.ts`), and the free waves bent to it. */ block: Laid | null; bent: Field | null; /** The place its extra mass gathers from (four numbers, turned already). */ mass: readonly number[] };

/** The block's potential on its own squares, its level brought to the free waves'. */
export type Laid = { a: Float32Array; dim: readonly [number, number, number]; level: number };

/** `cell`: how wide a chart's squares are, map widths. */
export function makeRound({ u, n, amp }: { u: number; n: number; amp: number }, cell: number): RoundRipples {
  const kernel = roundKernel();
  const M4 = M ** 4;
  let end = kernel.from;
  const take = (bytes: number): number => {
    const at = end;
    end = Math.ceil((end + bytes) / 16) * 16;
    room(kernel, end);
    return at;
  };
  const [turns, gain, bell, flat] = [take(M * 4), take(16400 * 4), take(4096 * 4), take(M * 4)];
  const [wide, fine, im] = [take(M4 * 4), take(M4 * 4), take(M4 * 4)];
  const F = (): Float32Array => new Float32Array(kernel.memory.buffer);
  F().set(Float32Array.from({ length: M }, (_, i) => (i < M / 2 ? Math.cos((TAU * i) / M) : Math.sin((TAU * (i - M / 2)) / M))), turns / 4);
  kernel.turns(turns, turns + (M / 2) * 4);
  // (A bell's shape in 4096 steps of even likelihood, found by halving.)
  const upTo = (x: number): number => {
    let sum = x;
    let part = x;
    for (let k = 1; k < 60; k += 1) sum += part *= (x * x) / (2 * k + 1);
    return 0.5 + (sum * Math.exp((-x * x) / 2)) / Math.sqrt(TAU);
  };
  F().set(Float32Array.from({ length: 4096 }, (_, i) => {
    let [a, b] = [-4, 4];
    for (let k = 0; k < 30; k += 1) {
      const c = (a + b) / 2;
      if (upTo(c) < (i + 0.5) / 4096) a = c;
      else b = c;
    }
    return (a + b) / 2;
  }), bell / 4);
  // (Reading over three squares takes this from a wave: it is put on before.)
  F().set(Float32Array.from({ length: M }, (_, i) => {
    const h = (Math.PI * (i < M / 2 ? i : M - i)) / M;
    return h === 0 ? 1 : (h / Math.sin(h)) ** 3;
  }), flat / 4);
  const { radius } = ROUND;
  const sides = [ROUND.wide * radius, ROUND.fine * radius] as const;
  const edges = sides.map((side) => ((Math.PI * M) / side) * ROUND.upTo);
  const law = lawInFour(cell, (Math.PI * M) / sides[1]);
  ([[wide, sides[0], 0, edges[0], 1], [fine, sides[1], edges[0], edges[1] / ROUND.upTo * 0.95, 2]] as const).forEach(([at, side, over, under, k]) => {
    const steps = 16384;
    const most = 4 * (M / 2) * (M / 2);
    const table = new Float32Array(16400);
    for (let i = 1; i < steps; i += 1) {
      const K = (TAU / side) * Math.sqrt((i * most) / steps);
      if (K > over && K <= under) table[i] = Math.sqrt(law(K) / side ** 4);
    }
    F().set(table, gain / 4);
    kernel.deal(at, im, gain, steps / most, bell, flat, hash(CYCLICAL_SEED, 71, u, n, k) | 0);
    kernel.wave(at, im);
  });
  const rot = new Float32Array(16);
  for (let k = 0; k < 4; k += 1) rot[k * 5] = 1;
  return { u, n, amp, kernel, wide: { at: wide, per: M / ROUND.wide, m: M }, fine: { at: fine, per: M / ROUND.fine, m: M }, rot, free: im, law, block: null, bent: null, mass: [0, 0, 0, 1] };
}
/** The skin turned so that `to` (four numbers, of length 1) lies at the pole: three ways at right angles to it. */
export function turnedTo(to: readonly number[]): Float32Array {
  const rows: number[][] = [];
  for (let k = 0; k < 4 && rows.length < 3; k += 1) {
    let v = [0, 0, 0, 0];
    v[k] = 1;
    for (const w of [to, ...rows]) {
      const d = v.reduce((s, x, q) => s + x * w[q], 0);
      v = v.map((x, q) => x - d * w[q]);
    }
    const l = Math.sqrt(v.reduce((s, x) => s + x * x, 0));
    if (l > 0.3) rows.push(v.map((x) => x / l));
  }
  const out = new Float32Array(16);
  for (let q = 0; q < 4; q += 1) {
    for (let k = 0; k < 3; k += 1) out[q * 4 + k] = rows[k][q];
    out[q * 4 + 3] = to[q];
  }
  return out;
}
