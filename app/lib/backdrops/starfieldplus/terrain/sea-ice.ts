/**
 * CLIMATE FIRST, A FROZEN SEA (docs/lanes/climate-first; `CLIMATE_FIRST.ice`): what lies on it at a place, and why.
 * - NEW SNOW is white and lies where more falls than the sun takes: the colder half of the world.
 * - OLD ICE is blue: where the sun takes more than falls, the snow goes and the ice under it, come from below and from the poles, lies bare (the "sea glaciers" of a frozen Earth: Goodman and Pierrehumbert 2003).
 * - DUST gathers on it where most is taken, for the ice goes and the dust stays (Abbot and Pierrehumbert 2010): dark, in the colour of the world's own rock.
 * - TOO COLD FOR ANY SNOW (under some -70 degrees air holds next to no water): then nothing is renewed but from below. All is old, dusty in great patches, and new ice stands only along the cracks, if it is warm inside.
 * - CRACKS: long arcs, more and wider the more its sun kneads it and the warmer it is inside. Dark open water where it is mild enough, blue refrozen ice where it isn't, white on dust.
 * Which half is the colder follows the world's lean: on one that lies on its side the ice is blue at the poles.
 */
import { hash32, snoise } from './noise';
import type { Means } from './biome';
import type { World } from './planet';

export const ICED = { snow: 0, old: 1, dust: 2, open: 3 } as const;

/** A world's long cracks: for each the upright of the circle it runs along, where its middle is on that circle, how far it reaches, its width. */
type Cracks = { many: number; at: Float64Array; wide: number };
const KEPT = new WeakMap<World, Cracks>();
const share = (seed: number, n: number): number => hash32(seed, 0x1cec, n) / 4294967296;
function cracksOf(w: World): Cracks {
  const kept = KEPT.get(w);
  if (kept !== undefined) return kept;
  const inside = w.first?.inside ?? 1;
  // (Kneaded and warm: many; cold right through: a few, from its cooling.)
  const strain = Math.min(1, Math.max(0, (inside - 0.3) / 2.2));
  const many = 3 + Math.floor(15 * strain + 2 * share(w.seed, 0));
  const at = new Float64Array(many * 8);
  for (let n = 0; n < many; n += 1) {
    const y = 2 * share(w.seed, n * 5 + 1) - 1;
    const q = Math.sqrt(1 - y * y);
    const a = share(w.seed, n * 5 + 2) * Math.PI * 2;
    const [ux, uz] = [q * Math.cos(a), q * Math.sin(a)];
    // A point on the circle square to it: the crack's middle.
    const [px, py, pz] = Math.abs(y) < 0.9 ? [uz, 0, -ux] : [0, uz, -y];
    const long = Math.sqrt(px * px + py * py + pz * pz);
    const b = share(w.seed, n * 5 + 3) * Math.PI * 2;
    const [vx, vy, vz] = [px / long, py / long, pz / long];
    const [wx, wy, wz] = [y * vz - uz * vy, uz * vx - ux * vz, ux * vy - y * vx];
    const [c, s] = [Math.cos(b), Math.sin(b)];
    at.set([ux, y, uz, vx * c + wx * s, vy * c + wy * s, vz * c + wz * s, Math.cos(0.35 + 0.9 * share(w.seed, n * 5 + 4)), 0.55 + 0.9 * share(w.seed, n * 5 + 5)], n * 8);
  }
  const made = { many, at, wide: 0.007 + 0.009 * strain };
  KEPT.set(w, made);
  return made;
}

/** Whether one of its long cracks runs through a place; `mid`, `fine`: how far aside it runs there. */
export function crackedAt(w: World, x: number, y: number, z: number, mid = 0, fine = 0): boolean {
  const { many, at, wide } = cracksOf(w);
  for (let k = 0; k < many * 8; k += 8) {
    // (It runs a little aside, as cracks do, and thins to its ends.)
    const off = x * at[k] + y * at[k + 1] + z * at[k + 2] + 0.045 * mid + 0.012 * fine;
    if (off > 0.03 || off < -0.03) continue;
    const near = x * at[k + 3] + y * at[k + 4] + z * at[k + 5];
    const ends = at[k + 6];
    if (near > ends && Math.abs(off) < wide * at[k + 7] * Math.min(1, (near - ends) * 5)) return true;
  }
  return false;
}

/** What lies on the frozen sea of `w` at a point of the unit sphere, where the year is `t` degrees and as wet as `wet`; `fp`: how fine it is looked at (small cracks come in as one comes nearer). */
export function frozenSea(w: World, m: Means, x: number, y: number, z: number, t: number, wet: number, fp: number): (typeof ICED)[keyof typeof ICED] {
  const slow = snoise(w.warpNoise, x * 1.7 + 3.3, y * 1.7 - 8.1, z * 1.7 + 6.6);
  const mid = snoise(w.contNoise, x * 5.2 - 1.8, y * 5.2 + 2.4, z * 5.2 - 9.3);
  const fine = snoise(w.ridgeNoise, x * 17 + 6.1, y * 17 - 3.7, z * 17 + 1.2);
  let cracked = crackedAt(w, x, y, z, mid, fine);
  if (!cracked && fp < 0.006) cracked = Math.abs(snoise(w.hillNoise, x * 26 + mid, y * 26 - fine, z * 26 + slow)) < 0.02;
  // How much the sun takes beside what falls: by how warm the place is for this world.
  const cold = Math.min(1, Math.max(0, (-50 - m.global) / 40));
  const taken = (t - m.global) / Math.max(20, m.spread);
  const inside = w.first?.inside ?? 1;
  const thaws = 1.5 * taken + 0.32 * slow + 0.2 * mid + 0.07 * fine - 0.3 * (Math.min(1, wet) - 1);
  const aged = 0.62 * slow + 0.34 * mid + 0.1 * fine + 0.12 - 0.12 * Math.min(2, inside);
  const by = thaws + (aged - thaws) * cold;
  const lies = by > 0.42 ? ICED.dust : by > 0.1 ? ICED.old : ICED.snow;
  if (!cracked) return lies;
  if (m.global > -45 && t > -45) return ICED.open;
  return lies === ICED.snow ? ICED.old : ICED.snow;
}
