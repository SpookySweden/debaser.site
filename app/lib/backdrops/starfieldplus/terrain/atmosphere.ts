/**
 * TERRAIN T2 (R1206-09, SPEC-starfield-terrain.md, "The look", Air): one small table per planet for its air's colour.
 *
 * Single scattering, worked out once per world and theme: sunlight crossing the air to a point is thinned more in the blue
 * than in the red (Rayleigh: each colour scatters by the inverse fourth power of its wavelength), more the lower the sun
 * (the longer its path), and what is scattered toward the eye is the light that was taken out. So the air is blue by day,
 * warm along the line into night, and dark beyond it. The method is the usual one (as glsl-atmosphere by Rye Terrell, the
 * Unlicense, shows it in a shader): our own code, in a table over the sun's height instead of a march per pixel.
 *
 * Its colours are the site's dyes (a background's colours are the dyes, never a written colour): the scattered light's
 * blue-to-red share picks between a day air (blue dyes, a little of the world's colour) and a dusk air (yellow and rose
 * dyes, a little of the sun's colour); how much light there is fades it toward the night.
 */
import { mix, type Palette } from '../../engine';
import { airUnder, litBySun } from './by-sun';
import type { WorldKind } from './planet';

/** Bins over the sun's height (the cosine of its angle from overhead), from AIR_LOW to 1. */
export const AIR_BINS = 96;
export const AIR_LOW = -0.35;

export type Air = {
  /** How thick (0 none: no rim, no haze, the stars right down to the limb). */
  thick: number;
  /** How far up the shell is drawn, in radii (the rim's reach). */
  height: number;
  /** Per bin: the air's colour lit by a sun that high, and how much light it has (0 to 1). */
  colour: Uint32Array;
  light: Float32Array;
  /** Per bin: the scattered light's own colour, not faded toward the night (what the haze over the ground adds). */
  sky: Uint32Array;
  /** The warmest dusk colour (the band along the line into night). */
  dusk: number;
  /** The air at night (the dark limb). */
  night: number;
};

/** Relative Rayleigh strength for red, green and blue (1 / wavelength^4 at about 680, 550 and 440 nm). */
const RAYLEIGH = [0.43, 1, 2.44];

/** The bin for a sun height. */
export const airBin = (mu: number): number => {
  const k = ((mu - AIR_LOW) / (1 - AIR_LOW)) * (AIR_BINS - 1);
  return k <= 0 ? 0 : k >= AIR_BINS - 1 ? AIR_BINS - 1 : k | 0;
};

/**
 * T4b (coordinator-1206: "different worlds must read different from below"): each kind's day air and its low sun's air,
 * as two dyes and a share each. What the kind's air is made of picks its colour: Earth-like air scatters blue; a desert's
 * is full of fine dust, butterscotch by day with a cool, pale dusk round a low sun (as Mars's); an ice world's is thin and
 * pale; a volcanic world's is sulphur and ash. A kind not listed keeps the Earth-like air.
 */
export const KIND_AIR: Partial<Record<WorldKind, { day: [string, string, number]; low?: [string, string, number] }>> = {
  ocean: { day: ['royal-blue', 'light-blue', 0.4] },
  desert: { day: ['tangerine', 'sepia-paper', 0.5], low: ['light-blue', 'salmon', 0.45] },
  drowned: { day: ['royal-blue', 'light-blue', 0.4] },
  salt: { day: ['tangerine', 'sepia-paper', 0.5], low: ['light-blue', 'salmon', 0.45] },
  ice: { day: ['light-blue', 'white', 0.45] },
  volcanic: { day: ['flavine', 'ash', 0.5], low: ['tangerine', 'deep-red', 0.45] },
};

/**
 * A planet's air: `thick` 0 to 1 (World.thick), `height` its shell in radii (sim's airOf), from the palette's dyes, the
 * world's own colour and its sun's (`heat`: how hot that sun is, where its light colours the air: by-sun.ts), and (T4b) the kind of world it is; or (CLIMATE FIRST) what is in its air besides, each by its share (`by-cause.ts` `airOfWorld`).
 */
export function makeAir(palette: Palette, world: number, sun: number, thick: number, height: number, of?: WorldKind | readonly (readonly [WorldKind, number])[], heat?: number): Air {
  const kind = typeof of === 'string' ? of : undefined;
  const besides = typeof of === 'object' ? of : [];
  const dye = (name: string) => palette[name] ?? 0;
  const own = kind === undefined ? undefined : KIND_AIR[kind];
  const day = own?.day ?? ['royal-blue', 'light-blue', 0.55];
  const low = own?.low ?? ['flavine', 'rose', 0.45];
  // (Air that is full of dust has a low sun's colour of its own, `low`.)
  const byDay = (ink: number, dusty: boolean): number => (heat === undefined ? ink : airUnder(ink, heat, dusty));
  let above = byDay(mix(dye(day[0]), dye(day[1]), day[2]), own?.low !== undefined);
  let toward = mix(dye(low[0]), dye(low[1]), low[2]);
  for (const [one, part] of besides) {
    const its = KIND_AIR[one];
    if (its === undefined || part <= 0) continue;
    above = mix(above, byDay(mix(dye(its.day[0]), dye(its.day[1]), its.day[2]), its.low !== undefined), part);
    if (its.low !== undefined) toward = mix(toward, mix(dye(its.low[0]), dye(its.low[1]), its.low[2]), part);
  }
  const blue = mix(above, litBySun(world, heat), 0.2);
  const warm = mix(litBySun(toward, heat), sun, 0.2);
  const red = litBySun(mix(dye('rose'), dye('deep-red'), 0.4), heat);
  const night = mix(dye('nigrosine'), dye('royal-blue'), 0.25);
  const colour = new Uint32Array(AIR_BINS);
  const light = new Float32Array(AIR_BINS);
  const skyOf = new Uint32Array(AIR_BINS);
  // Thicker air thins the sunlight more on the way in.
  const depth = 0.35 + 1.1 * thick;
  for (let n = 0; n < AIR_BINS; n += 1) {
    const mu = AIR_LOW + (n / (AIR_BINS - 1)) * (1 - AIR_LOW);
    // The sun's path through the air (an airmass that stays finite at the horizon), and its light fading out past it as the
    // ground's shadow covers the air above.
    const m = 1 / (Math.max(0, mu) + 0.035 + 0.12 * Math.max(0, -mu));
    const reach = Math.min(1, Math.max(0, (mu + 0.05) / 0.08));
    // What reaches the air of each colour: red passes, blue is thinned along the path. The air stays blue while enough blue
    // gets through (a high sun) and warms only once most of it is gone (the sun low: the long path).
    const through = Math.exp(-RAYLEIGH[2] * depth * m * 0.32);
    const r = RAYLEIGH[0] * Math.exp(-RAYLEIGH[0] * depth * m * 0.32);
    const b = RAYLEIGH[2] * through;
    // (T3: warm only once under 2% of the blue gets through, a sun a few degrees up, not 9; T2's 12% browned the land of a
    // low sun. The haze goes gold, then only part of the way to red.)
    const warmth = Math.min(1, Math.max(0, 1 - through / 0.004));
    const lit = Math.min(1, (r + b) * 0.9) * reach * reach * (1 - 0.55 * warmth);
    const sky = warmth < 0.6 ? mix(blue, warm, warmth / 0.6) : mix(warm, red, ((warmth - 0.6) / 0.4) * 0.7);
    colour[n] = mix(night, sky, Math.min(1, 0.25 + lit));
    light[n] = lit;
    skyOf[n] = sky;
  }
  return { thick, height, colour, light, sky: skyOf, dusk: mix(warm, red, 0.35), night };
}
