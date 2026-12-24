/**
 * ICE's one switch, and the colour of an ice world's bare ground: the little of that law (`ice.ts`) that the page needs before any land is grown. (Kept apart, so that the palette does not bring the
 * whole of it into the page's own files.)
 */
import { mix, pixel, type Palette } from '../../../engine';
import { hash32 } from '../noise';

/** OFF: the land as LAND GROWN BY RAIN has it, number for number, and ice worlds keep today's ground. It asks for that land: `GROWN.rain` must be on too. */
export const GROWN: { ice: boolean } = { ice: false };
/** The worlds this law speaks on: the frozen and the green. (A sea's islands and the dry worlds keep today's snow line.) */
export const isIced = (w: { kind: string }): boolean => GROWN.ice && (w.kind === 'ice' || w.kind === 'temperate');

type Dye = 'nigrosine' | 'moon-ink' | 'royal-blue' | 'sepia-ink' | 'deep-red' | 'rose' | 'tangerine';
/**
 * GREEN MEANS ALIVE (the coordinator, 2026-12-24): nothing lives on a frozen world, so its bare ground has the hue of its own rock, by its seed: grey, blue grey, violet grey, rust. The one table for it.
 * (A dye, and up to two more mixed in, each by its share.)
 */
const ROCKS: readonly (readonly [Dye, Dye, number, Dye?, number?])[] = [
  ['nigrosine', 'moon-ink', 0.42, 'sepia-ink', 0.2],
  ['nigrosine', 'moon-ink', 0.36, 'royal-blue', 0.24],
  ['nigrosine', 'moon-ink', 0.38, 'rose', 0.15],
  ['sepia-ink', 'deep-red', 0.36, 'moon-ink', 0.18],
];
/** The rock of a frozen world (null: any other world, or the law is off). */
export function rockOf(w: { kind: string; seed: number }, palette: Palette): number | null {
  if (!GROWN.ice || w.kind !== 'ice') return null;
  const dye = (name: Dye): number => palette[name] ?? pixel(96, 96, 104);
  const [one, two, part, three, part3] = ROCKS[Math.floor((hash32(w.seed, 0x1ce) / 4294967296) * ROCKS.length)];
  const rock = mix(dye(one), dye(two), part);
  return three === undefined || part3 === undefined ? rock : mix(rock, dye(three), part3);
}
