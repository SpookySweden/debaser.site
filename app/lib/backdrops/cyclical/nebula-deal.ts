/**
 * NEBULAE, WHERE AND WHEN (`starfieldplus/nebula/` makes and draws them): which a galaxy has at a moment of its life, each there
 * for a reason that is already in the galaxy:
 *
 * - `birth`: round a sun hot enough to make gas glow, where the galaxy's gas is thick. It lights when that stretch of gas makes its
 *   suns (sooner the more gas there is left), is eaten away, and is gone. (Real ones: apart 1 to 5 million years after their first
 *   great suns light, Chevance and others 2020, arXiv:1911.03479.)
 * - `reflection`: round a sun that is bright and not hot enough, in the same gas.
 * - `dark`: gas with no such sun near it: most of a cloud's life is spent so (75 to 90 of every 100 years, the same paper).
 * - `planetary`: round a sun of middling mass that has just died; `remnant`: where a heavy one has.
 *
 * HOW LONG each stands is not to scale and cannot be: a cycle runs 100 billion years in minutes, so a true one would last a
 * thousandth of a second. What is true is HOW MANY STAND AT ONCE, one kind against another: `LIFE` is set by that alone.
 *
 * PURE: seeded by the galaxy, no clock: the same nebulae for everyone at the same moment.
 */
import { ageDraw } from '../starfieldplus/new-stars';
import { HOT } from '../starfieldplus/nebula/makers';
import type { NebulaKind } from '../starfieldplus/nebula/volume';
import { seeded } from '../starfieldplus/universe';
import type { Field } from './field';
import { gasShares } from './field';

export type DealSun = { readonly x: number; readonly y: number; readonly z: number; readonly heat: number; readonly mass: number };

export type Nebula = {
  kind: NebulaKind;
  /** Which one it is, for good (its seed), and the sun that made it (-1: none, a dark one). */
  seed: number;
  sun: number;
  x: number;
  y: number;
  z: number;
  /** Half its block, in the galaxy's units. */
  size: number;
  /** How far on in its life, 0 to 1. */
  age: number;
  /** The suns inside its block (the maker first). */
  suns: number[];
  /** The way its arm goes there; a planetary one's waist. */
  along: number;
  waist: number;
};

/** How long each kind stands, in shares of the cycle. */
export const LIFE: Record<NebulaKind, number> = { birth: 0.11, reflection: 0.11, dark: 0.25, planetary: 0.05, remnant: 0.035 };
/** The mass from which a sun ends in a blast (this galaxy's suns go from 0.6 to 3.2: its heaviest tenth stand for the real ones over 8). */
export const HEAVY = 2.75;
/** The share of its suns that die over a whole life (`new-stars.ts` AGE_DWARFS). */
const DIE = 0.5;
/** The least gas a cloud stands in, and how warm a sun must be to be seen in its dust. */
const LEAST = { birth: 0.08, reflection: 0.2, dark: 0.1 };
const BRIGHT = 0.4;
/** Places tried for dark ones. */
const TRIED = 420;

/** A galaxy's age (0 to 1) by which so much (0 to 1) of all the suns it will ever make are made: as fast as it has gas to make them of. */
const MADE = (() => {
  const steps = 200;
  const sum = new Float64Array(steps + 1);
  for (let n = 1; n <= steps; n += 1) {
    const p = (n - 0.5) / steps;
    sum[n] = sum[n - 1] + gasShares(p < 0.25 ? 'young' : p < 0.6 ? 'burning' : p < 1 ? 'fading' : 'spent', p).gas ** 1.4;
  }
  return (u: number): number => {
    const want = u * sum[steps];
    let n = 1;
    while (n < steps && sum[n] < want) n += 1;
    return (n - 1 + (want - sum[n - 1]) / Math.max(1e-9, sum[n] - sum[n - 1])) / steps;
  };
})();

/**
 * The nebulae of galaxy `seed` at the moment `f` of the cycle, for a galaxy whose first suns light at `born` and whose life lasts
 * `lasts` (both shares of the cycle). None before its first suns, and none when its gas is gone and its suns are out.
 */
export function nebulaeAt(suns: readonly DealSun[], field: Field, seed: number, born: number, lasts: number, f: number): Nebula[] {
  const out: Nebula[] = [];
  if (f < born) return out;
  const at = (x: number, y: number, z: number) => field.at(x, y, z);
  const add = (kind: NebulaKind, own: number, sun: number, x: number, y: number, z: number, size: number, from: number, waist = 0): void => {
    const age = (f - from) / LIFE[kind];
    if (age < 0 || age >= 1) return;
    const inside = suns.map((s, k) => k).filter((k) => k !== sun && Math.hypot(suns[k].x - x, suns[k].y - y, suns[k].z - z) < size * 0.95);
    out.push({ kind, seed: own, sun, x, y, z, size, age, suns: sun < 0 ? inside : [sun, ...inside], along: Math.atan2(z, x) + Math.PI / 2, waist });
  };
  // Where the gas is thickest suns are made soonest: the hot ones in order of the gas they stand in, spread over the making.
  const gasOf = suns.map((s) => at(s.x, s.y, s.z).gas);
  const turnOf = (hot: boolean): Map<number, number> => {
    const these = suns.map((s, k) => k).filter((k) => (hot ? suns[k].heat >= HOT && gasOf[k] >= LEAST.birth : suns[k].heat >= BRIGHT && suns[k].heat < HOT && gasOf[k] >= LEAST.reflection)).sort((a, b) => gasOf[b] - gasOf[a]);
    return new Map(these.map((k, n) => [k, (n + 0.5) / these.length]));
  };
  const turns = [turnOf(true), turnOf(false)];
  for (let k = 0; k < suns.length; k += 1) {
    const s = suns[k];
    const own = (Math.imul(seed ^ 0x3b9ac9ff, 31) + Math.imul(k + 1, 0x9e3779b1)) >>> 0;
    const random = seeded(own);
    const [turn, off, big, tip, waist] = [random() * Math.PI * 2, random(), random(), random(), random()];
    const gas = gasOf[k];
    const kind = s.heat >= HOT ? 'birth' : s.heat >= BRIGHT ? 'reflection' : null;
    if (kind !== null && gas >= LEAST[kind]) {
      // (A sun is hardly ever at its cloud's middle: they are made at the edge the last ones pushed.)
      const size = (kind === 'birth' ? 120 : 62) * (0.75 + 0.35 * big + 0.45 * Math.min(1, gas / 0.6));
      const d = size * (0.16 + 0.24 * off);
      add(kind, own, k, s.x + Math.cos(turn) * d, s.y + (tip - 0.5) * d, s.z + Math.sin(turn) * d, size, born + MADE(turns[kind === 'birth' ? 0 : 1].get(k) ?? 1) * lasts);
    }
    // Its death, when its own draw says (`ageStars` puts it out at the same moment).
    const dies = ageDraw(k) / DIE;
    if (dies < 1) add(s.mass >= HEAVY ? 'remnant' : 'planetary', own ^ 0x55555555, k, s.x, s.y, s.z, s.mass >= HEAVY ? 62 + 30 * big : 22 + 18 * big, born + dies * lasts, waist < 0.35 ? waist : waist * 13);
  }
  // The dark: where the gas is thick and no hot sun is near.
  const random = seeded((seed ^ 0x243f6a88) >>> 0);
  for (let n = 0; n < TRIED; n += 1) {
    const [turn, r, y, u, big, keep] = [random() * Math.PI * 2, Math.sqrt(random()) * field.radius * 1.1, (random() - 0.5) * 90, random(), random(), random()];
    const [x, z] = [Math.cos(turn) * r, Math.sin(turn) * r];
    const { dust } = at(x, y, z);
    const size = 75 + 85 * big;
    if (dust < LEAST.dark || keep > dust * 2.2 || suns.some((s) => s.heat >= HOT && Math.hypot(s.x - x, s.y - y, s.z - z) < size + 60)) continue;
    add('dark', (Math.imul(seed, 131) + Math.imul(n + 7, 0x85ebca6b)) >>> 0, -1, x, y, z, size, born - LIFE.dark * 0.3 + MADE(u) * lasts);
  }
  return out;
}

/** How dusty its gas is, 0 to 1: dust is the ash of suns that have died, so the first clouds have none. `f` in shares of the cycle since its first suns. */
export const dustOf = (since: number): number => Math.max(0, Math.min(1, since / 0.03));
