import { ONE } from './one-dark';

/**
 * THE WHOLE, WHERE ITS THREADS BEGAN. A thread is a line of the lattice matter is told by, and where matter has hardly moved that line still lies as it began: on a straight lattice upright and level, for which matter has no reason. So the lattice does not begin
 * straight: each of its dots is first carried a little way by a smooth flow, and goes from there as far as matter went from there (`Temp/WHOLE-UNIVERSE/pack.cjs`). The flow goes across its own waves and so keeps room: the first matter stays as even as it was. It closes
 * round the box, and is the same for every universe and every fineness: a law, asked at any place. Counted (`axes.cjs`): of all hair 4.7 in 100 lay within five degrees of the box's own ways, 1.8 do now, and by chance it would be 1.1.
 */
export const WANDER = { /** How much a line turns: the middle slope. */ slope: 1.2, /** So many waves, each of so many to so many round the box. */ waves: 14, from: 14, to: 28, steps: 4 };
type Wave = { k: readonly [number, number, number]; a: readonly [number, number, number]; at: number };
let waves: Wave[] | null = null;
function made(): Wave[] {
  let seed = 20270102;
  // (By whole sums alone, as everywhere on this road: the same in every browser.)
  const roll = (): number => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const all: Wave[] = [];
  while (all.length < WANDER.waves) {
    const k = [0, 1, 2].map(() => Math.round((roll() * 2 - 1) * WANDER.to));
    const v = [0, 1, 2].map(() => roll() - 0.5);
    const at = 2 * Math.PI * roll();
    const long = Math.hypot(k[0], k[1], k[2]);
    if (long < WANDER.from || long > WANDER.to) continue;
    const along = (v[0] * k[0] + v[1] * k[1] + v[2] * k[2]) / (long * long);
    const across = v.map((q, c) => q - along * k[c]);
    const wide = Math.hypot(across[0], across[1], across[2]);
    if (wide < 0.1) continue;
    const turns = (2 * Math.PI) / ONE.box;
    const much = (WANDER.slope * Math.SQRT2) / (Math.sqrt(WANDER.waves) * turns * long * wide);
    all.push({ k: [k[0] * turns, k[1] * turns, k[2] * turns], a: [across[0] * much, across[1] * much, across[2] * much], at });
  }
  return all;
}
/** How far what began at a place of the straight lattice (map widths from the box's middle) is carried before anything else: into `to`, map widths. */
export function wanderAt(x: number, y: number, z: number, to: number[] | Float64Array): void {
  waves ??= made();
  let [u, v, w] = [x, y, z];
  for (let s = 0; s < WANDER.steps; s += 1) {
    let [a, b, c] = [0, 0, 0];
    for (const wave of waves) {
      const t = Math.sin(u * wave.k[0] + v * wave.k[1] + w * wave.k[2] + wave.at);
      a += wave.a[0] * t;
      b += wave.a[1] * t;
      c += wave.a[2] * t;
    }
    u += a / WANDER.steps;
    v += b / WANDER.steps;
    w += c / WANDER.steps;
  }
  to[0] = u - x;
  to[1] = v - y;
  to[2] = w - z;
}
