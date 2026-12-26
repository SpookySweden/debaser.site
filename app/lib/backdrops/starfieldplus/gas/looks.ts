/**
 * INTO A GAS WORLD: what a world of gas looks like, from causes: how warm its sun makes it, how big it is (what its own heat adds), how fast it turns. (`docs/lanes/gas-world/FACTS.md`.)
 */
import type { StarSystem } from '../universe';
import { warmthAt } from '../../cyclical/variety';
import { turnBody } from '../turns';

export type Rgb = readonly [number, number, number];
export type GasKind = 'ammonia' | 'pale' | 'cold' | 'water' | 'clear' | 'hot';
export type GasLook = {
  readonly kind: GasKind;
  /** Warmth at its tops, in kelvin. */
  readonly warm: number;
  /** Where one looks deep; belts, from little dust to much; high ice, from old to new. */
  readonly deep: Rgb; readonly belt: Rgb; readonly dust: Rgb; readonly ice: Rgb; readonly fresh: Rgb;
  /** The deck under the first, the lowest; the haze over all, and how much of it. */
  readonly second: Rgb; readonly third: Rgb; readonly haze: Rgb; readonly veil: number;
  /** How far down each of the sun's three colours goes (shares of the way from the tops to the dark). */
  readonly reach: Rgb;
  /** What glows from below by its own warmth. */
  readonly glow: Rgb; readonly ember: number;
  /** How much its clouds stand out of one another in tone (a thick haze evens them). */
  readonly contrast: number;
};
const LOOKS: Record<GasKind, Omit<GasLook, 'kind' | 'warm'>> = {
  ammonia: { deep: [74, 96, 122], belt: [150, 118, 92], dust: [148, 78, 46], ice: [214, 192, 160], fresh: [250, 244, 230], second: [150, 92, 58], third: [92, 96, 112], haze: [226, 206, 176], veil: 0.1, reach: [0.72, 0.56, 0.44], glow: [150, 52, 18], ember: 0.05, contrast: 1 },
  pale: { deep: [128, 126, 118], belt: [186, 162, 116], dust: [178, 134, 80], ice: [226, 206, 158], fresh: [250, 240, 212], second: [168, 126, 76], third: [104, 100, 102], haze: [236, 216, 168], veil: 0.3, reach: [0.72, 0.6, 0.44], glow: [140, 56, 20], ember: 0.04, contrast: 0.75 },
  cold: { deep: [26, 70, 140], belt: [58, 122, 178], dust: [44, 98, 164], ice: [140, 198, 214], fresh: [240, 250, 252], second: [66, 118, 150], third: [40, 62, 96], haze: [150, 206, 220], veil: 0.24, reach: [0.3, 0.5, 0.72], glow: [30, 60, 110], ember: 0.02, contrast: 0.8 },
  water: { deep: [60, 96, 146], belt: [146, 164, 186], dust: [170, 150, 128], ice: [216, 224, 232], fresh: [255, 255, 255], second: [150, 156, 170], third: [82, 92, 116], haze: [206, 220, 236], veil: 0.16, reach: [0.5, 0.58, 0.66], glow: [120, 50, 24], ember: 0.05, contrast: 0.9 },
  clear: { deep: [18, 34, 92], belt: [36, 66, 138], dust: [52, 60, 112], ice: [72, 112, 178], fresh: [168, 194, 224], second: [38, 50, 96], third: [36, 30, 52], haze: [86, 128, 196], veil: 0.2, reach: [0.42, 0.55, 0.8], glow: [190, 60, 20], ember: 0.16, contrast: 0.8 },
  hot: { deep: [216, 74, 22], belt: [74, 50, 48], dust: [96, 44, 32], ice: [92, 80, 82], fresh: [164, 146, 138], second: [92, 44, 30], third: [52, 24, 20], haze: [150, 84, 66], veil: 0.12, reach: [0.75, 0.5, 0.38], glow: [255, 104, 26], ember: 0.5, contrast: 1 },
};

/** How warm a world's tops are: its sun's light where it is, by the book's own law (`cyclical/variety.ts`, the EDIT card's), and for a big one what still comes from inside. */
export function warmthOf(heat: number, sun: number, far: number, radius: number): number {
  const inside = 60 + 70 * Math.max(0, radius - 0.4);
  return Math.sqrt(Math.sqrt(warmthAt(heat, sun, far) ** 4 + inside ** 4));
}
export function kindOf(warm: number, radius: number): GasKind {
  if (warm < 105) return 'cold';
  if (warm < 200) return radius < 0.62 ? 'pale' : 'ammonia';
  if (warm < 330) return 'water';
  return warm < 620 ? 'clear' : 'hot';
}
export const lookOf = (kind: GasKind, warm = 125): GasLook => ({ kind, warm, ...LOOKS[kind] });

/** How much of each part of a look the world's own dye takes: the dust and the belts it lies in most, fresh high ice hardly. */
const TAKES = { deep: 0.6, belt: 0.92, dust: 0.84, ice: 0.76, fresh: 0.24, second: 0.86, third: 0.6, haze: 0.8 } as const;
/**
 * A look in a world's own colour: `ink` (red, green, blue) is what the page has always shown it in, by the book's own number for it (`tone`). What dyes a gas world's dust the book doesn't say,
 * nor is it settled for Jupiter's (`FACTS.md`); that number is the nearest cause it has. Every part keeps its own lightness beside the others, a dark world's all a little nearer to the ink's. A hot world's gaps still glow by its warmth.
 */
export function dyedBy(look: GasLook, ink: Rgb): GasLook {
  const light = (c: Rgb): number => c[0] * 0.3 + c[1] * 0.55 + c[2] * 0.15, own = Math.max(1, light(ink)), lift = Math.min(1.5, Math.max(0.8, ((0.65 * own) / light(look.belt)) ** 0.35));
  const part = (c: Rgb, takes: number): Rgb => {
    const bright = Math.min(235, light(c) * lift), full = Math.max(ink[0], ink[1], ink[2]) * (bright / own), pale = full > 250 ? (250 - bright) / (full - bright) : 1;
    const at = (n: 0 | 1 | 2): number => c[n] + (bright + ((ink[n] * bright) / own - bright) * pale - c[n]) * takes;
    // (Written out: made by `map` such a list was of one kind to the browser at first and of another later, and the drawer's quick code was thrown away for it.)
    return [at(0), at(1), at(2)];
  };
  const out = { ...look } as { -readonly [K in keyof GasLook]: GasLook[K] };
  for (const name of Object.keys(TAKES) as (keyof typeof TAKES)[]) out[name] = part(look[name], look.kind !== 'hot' || name !== 'deep' ? TAKES[name] : 0);
  return out;
}

/** A world of the book: its look, and what its air is grown from. */
export function gasOf(systems: readonly StarSystem[], k: number, p: number): { look: GasLook; seed: number; turn: number } {
  const system = systems[k], planet = system.planets[p];
  const warm = warmthOf(system.heat, system.radius, planet.a, planet.radius);
  const spin = Math.abs(turnBody(systems, k, p)?.spin ?? 0.2);
  // (A gas world of the book turns at 0.12 to 0.37; a slow one, turned over, at a tenth. The wider the ball, the more belts at the same turning.)
  return { look: lookOf(kindOf(warm, planet.radius), warm), seed: ((system.from ?? k) * 16 + (planet.made ?? p) + 1) | 0, turn: (spin / 0.24) * Math.min(1.4, planet.radius / 0.65) };
}
