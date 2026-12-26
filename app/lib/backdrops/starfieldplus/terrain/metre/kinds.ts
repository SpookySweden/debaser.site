/** METRE: what kind of world the ground is of, as the valley's `worlds.cjs` tells it by a few causes; and its rock. */
import { isDry, isFrozen, isRained } from '../by-cause';
import type { World } from '../planet';
import { hash32 } from '../noise';
import { RADIUS } from '../grown/deep';
import { clamp } from '../grown/grid';
import { grain } from './field';

/** `life`: 0 none, 1 mats, 2 grass, 3 trees. `soil`: how deep it can get, today's valley 1. `bare`: only FIELD's own land is given, for this kind isn't ready. `blocks`: how large what breaks is. */
export type Kind = { name: 'wet' | 'dry' | 'mats' | 'ice' | 'bare'; life: number; soil: number; bare: boolean; blocks: number };
const KINDS: Record<Kind['name'], Kind> = {
  wet: { name: 'wet', life: 3, soil: 1, bare: false, blocks: 1 },
  dry: { name: 'dry', life: 2, soil: 0.45, bare: false, blocks: 1 },
  mats: { name: 'mats', life: 1, soil: 0.3, bare: false, blocks: 1 },
  ice: { name: 'ice', life: 0, soil: 0, bare: true, blocks: 1 },
  bare: { name: 'bare', life: 0, soil: 0, bare: true, blocks: 1 },
};
/** Younger than this a wet world has no roots yet. */
const ROOTS = 0.1;
export function kindOf(w: World): Kind {
  if (isDry(w)) return KINDS.dry;
  if (isFrozen(w)) return KINDS.ice;
  if (isRained(w)) return w.age < ROOTS ? KINDS.mats : KINDS.wet;
  return KINDS.bare;
}

/** ROCK lies in beds, hard and soft by turns, one pile through the whole world: so many metres hold one of each. */
const BED = 110;
const TILT = 0.05;
type Tilt = { x: number; y: number; z: number };
const tilts = new WeakMap<World, Tilt>();
function tiltOf(w: World): Tilt {
  let t = tilts.get(w);
  if (t === undefined) {
    const r = (n: number): number => (hash32(w.seed, 801, n) / 4294967296) * 2 - 1;
    t = { x: r(1) * TILT * RADIUS, y: r(2) * TILT * RADIUS, z: r(3) * TILT * RADIUS };
    tilts.set(w, t);
  }
  return t;
}
/** How far up the pile of beds a place is (a unit point, and metres over the sea). */
export function pileAt(w: World, x: number, y: number, z: number, high: number): number {
  const t = tiltOf(w);
  return high + t.x * x + t.y * y + t.z * z + 22 * grain(w, 3, 1900, x, y, z);
}
/** How hard the stone is there, 0 to 1; it goes over from bed to bed within two metres. */
export function hardAt(w: World, pile: number): number {
  const i = Math.floor(pile / BED);
  const r = (n: number): number => hash32(w.seed, i, n) / 4294967296;
  const from = (i + 0.1 + 0.3 * r(811)) * BED;
  const thick = 18 + 26 * r(812);
  const edge = Math.min(pile - from, from + thick - pile);
  const soft = 0.12 * r(813);
  return soft + (0.7 + 0.3 * r(814) - soft) * clamp(edge / 2 + 0.5, 0, 1);
}
