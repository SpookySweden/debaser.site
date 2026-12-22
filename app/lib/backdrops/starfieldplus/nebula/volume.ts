/**
 * NEBULAE FROM THE GROUND UP (Luke, 2026-12-22: "simulate how they truly form and act ... make sure they are diagetically lit ...
 * work from the ground up"): one nebula as a block of gas that a sun has worked on. Nothing here is a shape someone chose:
 *
 * 1. GAS lies in the block as turbulence leaves it, in lumps and threads (`GasMaker`: what the gas was before the sun, by kind).
 * 2. A FRONT goes out from each sun and eats the gas. How far it gets along a line is how much gas lies on that line: a photon (or
 *    a blast) that has to clear `gas` spread over r^2 takes `the sum of gas x r^2` of time to reach r. So a thick lump stops it, what
 *    lies behind the lump is in its shadow and stays, and that is a pillar: it points at the sun because it is a shadow. Light thrown
 *    back by the gas round about eats slowly from the sides (`SIDE`), so pillars taper and come loose as globes. (Mackey and Lim
 *    2010, arXiv:0912.1499: shadowing alone makes the pillars.)
 *    `front` keeps, for each place, WHEN it is reached, as the share of the cloud's gas gone by then. One block is a whole life.
 * 3. LIGHT is then carried from each sun through what is left at one age (`lightVolume`), dimmed by the dust on its way: `lit`.
 *    A sun that is off sends none, and there is no other light in the block.
 *
 * `march.ts` looks at it. PURE: seeded, no clock, no browser, no Math.random; both makers are generators, so the work can be spread
 * over frames or done by a helper thread.
 */
import { seeded } from '../universe';

/** A sun at work in the block: where (the block goes from -1 to 1 each way), how hot (0 to 1), how much light, its colour (0 to 1 each). */
export type Lamp = { x: number; y: number; z: number; heat: number; power: number; red: number; green: number; blue: number };

export type NebulaKind = 'birth' | 'dark' | 'reflection' | 'planetary' | 'remnant';

/** How much gas lay at a place before any sun worked on it. */
export type GasMaker = (x: number, y: number, z: number) => number;

export type Volume = {
  readonly kind: NebulaKind;
  /** Samples along a side. */
  readonly n: number;
  readonly gas: Float32Array;
  /** When the front reaches it, 0 to 1 (2: never), and how straight from a sun it came there (1: straight; less: round a corner). */
  readonly front: Float32Array;
  readonly straight: Float32Array;
  readonly lamps: readonly Lamp[];
  /** The light that arrives at `age`, by colour (three numbers a sample), and the age it was worked out for (-1: none yet). */
  readonly lit: Float32Array;
  age: number;
  /** How much the dust in it stops: what a line through gas of 1, half the block long, dims by (as a power of e). */
  readonly dust: number;
  readonly seed: number;
};

/** How fast the front eats sideways, out of the light, against straight on. */
export const SIDE = 0.05;

/* ------------------------------------------------------------------ the noise */

const SIDE_OF = 64;
let table: Float32Array | null = null;
function tableOf(): Float32Array {
  if (table !== null) return table;
  const random = seeded(4711);
  table = Float32Array.from({ length: SIDE_OF ** 3 }, () => random());
  return table;
}
const ease = (f: number): number => f * f * f * (f * (f * 6 - 15) + 10);
/** Smooth seeded noise, 0 to 1. */
export function noise(x: number, y: number, z: number): number {
  const t = table ?? tableOf();
  const [ix, iy, iz] = [Math.floor(x), Math.floor(y), Math.floor(z)];
  const [fx, fy, fz] = [ease(x - ix), ease(y - iy), ease(z - iz)];
  const x0 = ix & 63;
  const x1 = (ix + 1) & 63;
  const y0 = (iy & 63) << 6;
  const y1 = ((iy + 1) & 63) << 6;
  const z0 = (iz & 63) << 12;
  const z1 = ((iz + 1) & 63) << 12;
  const a = t[x0 + y0 + z0] + (t[x1 + y0 + z0] - t[x0 + y0 + z0]) * fx;
  const b = t[x0 + y1 + z0] + (t[x1 + y1 + z0] - t[x0 + y1 + z0]) * fx;
  const c = t[x0 + y0 + z1] + (t[x1 + y0 + z1] - t[x0 + y0 + z1]) * fx;
  const d = t[x0 + y1 + z1] + (t[x1 + y1 + z1] - t[x0 + y1 + z1]) * fx;
  const e = a + (b - a) * fy;
  return e + (c + (d - c) * fy - e) * fz;
}
/** Turned between its layers, so none of the noise's own squares line up. */
export function many(x: number, y: number, z: number, layers: number, less = 0.52): number {
  let [sum, weight, all] = [0, 1, 0];
  for (let n = 0; n < layers; n += 1) {
    sum += weight * noise(x, y, z);
    all += weight;
    weight *= less;
    [x, y, z] = [2.03 * (0.36 * x + 0.48 * y - 0.8 * z) + 11.3, 2.03 * (-0.8 * x + 0.6 * y) + 5.1, 2.03 * (0.48 * x + 0.64 * y + 0.6 * z) + 17.7];
  }
  return sum / all;
}

/** The same with its finer layers nearly as strong, and creased: how a front eats into gas (0 to 1). */
export function crags(x: number, y: number, z: number, layers: number): number {
  let [sum, weight, all] = [0, 1, 0];
  for (let n = 0; n < layers; n += 1) {
    const v = noise(x, y, z);
    sum += weight * (n === 0 ? v : 1 - Math.abs(2 * v - 1));
    all += weight;
    weight *= 0.6;
    [x, y, z] = [2.17 * (0.36 * x + 0.48 * y - 0.8 * z) + 7.9, 2.17 * (-0.8 * x + 0.6 * y) + 13.3, 2.17 * (0.48 * x + 0.64 * y + 0.6 * z) + 3.1];
  }
  return sum / all;
}

/* ------------------------------------------------------------------ 1. the gas */

/** The samples a side: how fine a nebula is worked out. */
export const VOLUME_SIDE = 96;

/** The place of sample `i` along a side, -1 to 1. */
const placeOf = (i: number, n: number): number => ((i + 0.5) / n) * 2 - 1;

/** The gas between the samples round (x, y, z). */
export function sample(field: Float32Array, n: number, x: number, y: number, z: number): number {
  const gx = (x + 1) * 0.5 * n - 0.5;
  const gy = (y + 1) * 0.5 * n - 0.5;
  const gz = (z + 1) * 0.5 * n - 0.5;
  if (gx < 0 || gy < 0 || gz < 0 || gx >= n - 1 || gy >= n - 1 || gz >= n - 1) return 0;
  const ix = gx | 0;
  const iy = gy | 0;
  const iz = gz | 0;
  const fx = gx - ix;
  const fy = gy - iy;
  const fz = gz - iz;
  const o = (iz * n + iy) * n + ix;
  const p = o + n * n;
  const a = field[o] + (field[o + 1] - field[o]) * fx;
  const b = field[o + n] + (field[o + n + 1] - field[o + n]) * fx;
  const c = field[p] + (field[p + 1] - field[p]) * fx;
  const d = field[p + n] + (field[p + n + 1] - field[p + n]) * fx;
  const e = a + (b - a) * fy;
  return e + (c + (d - c) * fy - e) * fz;
}

/* ------------------------------------------------------------------ 2. the front */

/**
 * Makes a nebula: its gas, then when the front of its `makers` (the lamps hot enough to eat gas, or the blast) gets to each place.
 * Every `yield` is a row done.
 */
export function* makeVolume(kind: NebulaKind, seed: number, gasAt: GasMaker, lamps: readonly Lamp[], makers: readonly Lamp[], dust: number, n = VOLUME_SIDE): Generator<void, Volume, void> {
  const all = n ** 3;
  const gas = new Float32Array(all);
  for (let k = 0, at = 0; k < n; k += 1) {
    const z = placeOf(k, n);
    for (let j = 0; j < n; j += 1) {
      const y = placeOf(j, n);
      for (let i = 0; i < n; i += 1, at += 1) gas[at] = gasAt(placeOf(i, n), y, z);
      if ((j & 7) === 7) yield;
    }
  }
  const front = new Float32Array(all).fill(Infinity);
  const straight = new Float32Array(all);
  if (makers.length > 0) {
    const step = 2 / n;
    for (let k = 0, at = 0; k < n; k += 1) {
      const z = placeOf(k, n);
      for (let j = 0; j < n; j += 1) {
        const y = placeOf(j, n);
        for (let i = 0; i < n; i += 1, at += 1) {
          const x = placeOf(i, n);
          // Each eats its own way; together they are as fast as all of them.
          let speed = 0;
          for (const m of makers) {
            const [dx, dy, dz] = [x - m.x, y - m.y, z - m.z];
            const r = Math.sqrt(dx * dx + dy * dy + dz * dz);
            const steps = Math.max(1, Math.ceil(r / step));
            const dr = r / steps;
            let work = 0;
            for (let s = 0; s < steps; s += 1) {
              const q = (s + 0.5) / steps;
              const rs = q * r;
              work += (sample(gas, n, m.x + dx * q, m.y + dy * q, m.z + dz * q) + 0.004) * rs * rs * dr;
            }
            speed += m.power / Math.max(1e-9, work);
          }
          front[at] = 1 / speed;
        }
        if ((j & 3) === 3) yield;
      }
    }
    const direct = front.slice();
    // From the sides: a place is reached from its neighbour a little later, by how much gas is in it (there and back through the block, twice).
    const near = [1, n, n * n];
    let power = 0;
    for (const m of makers) power += m.power;
    const [mx, my, mz] = [makers[0].x, makers[0].y, makers[0].z];
    for (let turn = 0; turn < 4; turn += 1) {
      const back = (turn & 1) === 1;
      for (let kk = 1; kk < n - 1; kk += 1) {
        const k = back ? n - 1 - kk : kk;
        for (let jj = 1; jj < n - 1; jj += 1) {
          const j = back ? n - 1 - jj : jj;
          for (let ii = 1; ii < n - 1; ii += 1) {
            const i = back ? n - 1 - ii : ii;
            const at = (k * n + j) * n + i;
            const r2 = (placeOf(i, n) - mx) ** 2 + (placeOf(j, n) - my) ** 2 + (placeOf(k, n) - mz) ** 2;
            const wait = ((gas[at] + 0.004) * r2 * step) / (SIDE * power);
            let first = front[at];
            for (const d of near) {
              if (front[at - d] + wait < first) first = front[at - d] + wait;
              if (front[at + d] + wait < first) first = front[at + d] + wait;
            }
            front[at] = first;
          }
        }
        if ((kk & 3) === 3) yield;
      }
    }
    for (let at = 0; at < all; at += 1) straight[at] = Math.min(1, front[at] / direct[at]);
    // As the share of its gas gone by then: so an age means the same in every cloud.
    const order = Uint32Array.from({ length: all }, (_, at) => at).sort((a, b) => front[a] - front[b]);
    yield;
    let total = 0;
    for (let at = 0; at < all; at += 1) total += gas[at];
    let gone = 0;
    for (const at of order) {
      gone += gas[at];
      front[at] = gone / total;
    }
  } else front.fill(2);
  return { kind, n, gas, front, straight, lamps, lit: new Float32Array(all * 3), age: -1, dust, seed };
}

/* ------------------------------------------------------------------ 3. the light */

/** How much of the gas at a place is still cold and dusty at `age`: all of it before the front, none after. */
export const coldOf = (front: number, age: number): number => {
  const k = (front - age) / 0.022;
  return k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k);
};

/** Dust stops blue more than red: what comes through it is reddened. */
export const REDDEN = [0.72, 1, 1.38] as const;

/** Carries each sun's light through what is left at `age`. `on(k)`: whether lamp k burns. */
export function* lightVolume(v: Volume, age: number, on: (k: number) => boolean = () => true): Generator<void, void, void> {
  const { n, gas, front, lit, lamps, dust } = v;
  const step = 2 / n;
  lit.fill(0);
  // (The dust left, made once: read along every line.)
  const left = new Float32Array(gas.length);
  for (let at = 0; at < left.length; at += 1) left[at] = gas[at] * coldOf(front[at], age);
  yield;
  for (let l = 0; l < lamps.length; l += 1) {
    if (!on(l)) continue;
    const m = lamps[l];
    for (let k = 0, at = 0; k < n; k += 1) {
      const z = placeOf(k, n);
      for (let j = 0; j < n; j += 1) {
        const y = placeOf(j, n);
        for (let i = 0; i < n; i += 1, at += 1) {
          const [dx, dy, dz] = [placeOf(i, n) - m.x, y - m.y, z - m.z];
          const r2 = dx * dx + dy * dy + dz * dz;
          const r = Math.sqrt(r2);
          const steps = Math.max(1, Math.ceil(r / (step * 1.5)));
          let deep = 0;
          for (let s = 0; s < steps && deep < 9; s += 1) {
            const q = (s + 0.5) / steps;
            deep += (sample(left, n, m.x + dx * q, m.y + dy * q, m.z + dz * q) * r * dust) / steps;
          }
          const arrives = m.power / (r2 + 0.06);
          lit[at * 3] += m.red * arrives * Math.exp(-deep * REDDEN[0]);
          lit[at * 3 + 1] += m.green * arrives * Math.exp(-deep * REDDEN[1]);
          lit[at * 3 + 2] += m.blue * arrives * Math.exp(-deep * REDDEN[2]);
        }
        if ((j & 3) === 3) yield;
      }
    }
  }
  v.age = age;
}

/** All of a maker's work at once (the checks and the pictures; the site spreads it). */
export function finish<T>(work: Generator<void, T, void>): T {
  for (;;) {
    const step = work.next();
    if (step.done === true) return step.value;
  }
}
