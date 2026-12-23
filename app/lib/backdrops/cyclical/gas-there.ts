/**
 * HOW MUCH GAS IS WHERE, AND WHEN: asked for in one place (Luke, 2026-12-22: "they should be emergent phenomena"). What stands on
 * gas (the nebulae first: `nebula-deal.ts`) reads it here and nowhere else, and never asks which galaxy it is in.
 *
 * `standInGas` is a STAND-IN, till a galaxy's gas truly moves, is spent and comes back: it is the galaxy's own map (`field.ts`),
 * running down as its suns are made, and as dusty as its dead suns have made it. The gas system makes its own `Gas` instead.
 *
 * PURE: no clock, no random. `f` is a share of the cycle, 0 to 1. Places are the galaxy's own units.
 */
import { gasShares, type Field } from './field';
import type { Lives } from './sun-lives';

export type Gas = {
  /** How far from its middle a galaxy has any. */
  readonly reach: number;
  /** Cold gas at a place at `f`, 0 to 1 (about 0.8 is the thick of a rich arm). */
  readonly cold: (x: number, y: number, z: number, f: number) => number;
  /** How dusty that gas is, 0 (none yet) to 1: dust is the ash of suns that have died. */
  readonly dusty: (f: number) => number;
};

/** The share of a galaxy's suns that must have died before its gas is as dusty as it gets. */
const ASH = 0.05;

/** The stand-in: `count` suns, their `lives`, and the galaxy's map as it was young. */
export function standInGas(field: Field, lives: Lives, count: number): Gas {
  const deaths = Array.from({ length: count }, (_, k) => lives.of(k)).flatMap((l) => l.map((one) => one.dies)).filter(Number.isFinite).sort((a, b) => a - b);
  const o = { stars: 0, gas: 0, dust: 0, young: 0, arm: 0 };
  return {
    reach: field.radius * 1.15,
    cold: (x, y, z, f) => {
      const p = (f - lives.from) / Math.max(1e-6, lives.to - lives.from);
      return field.at(x, y, z, o).gas * (p <= 0 ? 1 : gasShares(p < 0.25 ? 'young' : p < 0.6 ? 'burning' : p < 1 ? 'fading' : 'spent', Math.min(1, p)).gas);
    },
    dusty: (f) => {
      let n = 0;
      while (n < deaths.length && deaths[n] <= f) n += 1;
      return Math.min(1, n / Math.max(1, count * ASH));
    },
  };
}

/** A place where gas has gathered: thicker than all round it. */
export type Gathering = { x: number; z: number; /** How far it reaches: to where the gas is half as thick, along its long way and across. */ long: number; wide: number; /** Which way it is drawn out (radians in the disc). */ along: number };

/** How far apart the places are that it begins to climb from (the answer does not hang on it: `check-omega-nebulae.cjs`). */
export const LOOK = { every: 50 };
const WAYS = 8;
/** Ways looked while climbing: many, or it sticks on the back of a curved ridge short of its top. */
const CLIMB = 24;

/** From (x, z), up the slope to where the gas is thickest near by, going at most `most`. */
export function uphill(gas: Gas, x: number, z: number, f: number, most: number): { x: number; z: number } {
  let [cx, cz, here, step] = [x, z, gas.cold(x, 0, z, f), 24];
  while (step > 2) {
    let [bx, bz, best] = [cx, cz, here];
    for (let a = 0; a < CLIMB; a += 1) {
      const [nx, nz] = [cx + step * Math.cos((a * Math.PI * 2) / CLIMB), cz + step * Math.sin((a * Math.PI * 2) / CLIMB)];
      if (Math.hypot(nx - x, nz - z) > most) continue;
      const v = gas.cold(nx, 0, nz, f);
      if (v > best * 1.000001) [bx, bz, best] = [nx, nz, v];
    }
    if (best > here) [cx, cz, here] = [bx, bz, best];
    else step /= 2;
  }
  return { x: cx, z: cz };
}

/** How far the gas reaches round a place, each way: to where it is half as thick (`most` at most). */
export function shapeAt(gas: Gas, x: number, z: number, f: number, most = 260): Omit<Gathering, 'x' | 'z'> {
  const half = gas.cold(x, 0, z, f) / 2;
  const across: number[] = [];
  for (let a = 0; a < WAYS; a += 1) {
    const [c, s] = [Math.cos((a * Math.PI) / WAYS), Math.sin((a * Math.PI) / WAYS)];
    let sum = 0;
    for (const side of [1, -1]) {
      let d = 10;
      while (d < most && gas.cold(x + side * c * d, 0, z + side * s * d, f) > half) d += 10;
      sum += d / 2;
    }
    across.push(sum);
  }
  const at = across.indexOf(Math.max(...across));
  return { long: across[at], wide: Math.min(...across), along: (at * Math.PI) / WAYS };
}

/** Every place where the gas had gathered at `f`, the thickest first: each the top of its own slope, none nearer another than `apart`. */
export function gatherings(gas: Gas, f: number, least: number, apart = 110): Gathering[] {
  const tops: { x: number; z: number; v: number }[] = [];
  const { every } = LOOK;
  // (No thicker place within `apart` of it, that way or any: else it is the side of another.)
  const highest = (x: number, z: number, v: number): boolean => {
    for (let r = 12; r <= apart; r += 14) for (let a = 0; a < 32; a += 1) if (gas.cold(x + r * Math.cos((a * Math.PI) / 16), 0, z + r * Math.sin((a * Math.PI) / 16), f) > v * 1.002) return false;
    return true;
  };
  // (Looked at all over once; it climbs only from where no place beside is much thicker: every other would climb to the same tops.)
  const wide = Math.floor((2 * gas.reach) / every) + 1;
  const seen = new Float32Array(wide * wide);
  for (let i = 0, at = 0; i < wide; i += 1) for (let j = 0; j < wide; j += 1, at += 1) seen[at] = gas.cold(i * every - gas.reach, 0, j * every - gas.reach, f);
  for (let i = 1; i < wide - 1; i += 1) {
    for (let j = 1; j < wide - 1; j += 1) {
      const at = i * wide + j;
      if (seen[at] < least * 0.7 || [-wide - 1, -wide, -wide + 1, -1, 1, wide - 1, wide, wide + 1].some((d) => seen[at + d] > seen[at] * 1.05)) continue;
      const top = uphill(gas, i * every - gas.reach, j * every - gas.reach, f, every * 1.5);
      const v = gas.cold(top.x, 0, top.z, f);
      if (v >= least && tops.every((t) => Math.hypot(t.x - top.x, t.z - top.z) > 6) && highest(top.x, top.z, v)) tops.push({ ...top, v });
    }
  }
  const kept: typeof tops = [];
  for (const t of tops.sort((a, b) => b.v - a.v || a.x - b.x || a.z - b.z)) if (kept.every((k) => Math.hypot(k.x - t.x, k.z - t.z) >= apart)) kept.push(t);
  return kept.map(({ x, z }) => ({ x, z, ...shapeAt(gas, x, z, f) }));
}
