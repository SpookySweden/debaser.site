/**
 * A WORLD'S OWN COLOUR HAS A CAUSE: what its bare ground is made of and what has happened to it. (It was a throw of eight dyes: a pink world was pink for no reason.) Read with WORLDS BY THEIR SUN's switch (by-sun.ts), in natural colours.
 *
 * In its own white light; its sun's light falls on it after. Each cause gives so much of one stuff, and the stuffs are mixed by how much there is of each:
 *  - RUST: iron, and air and water to rust it, and the years that takes (Mars).
 *  - DUST: dry ground under air, ground fine by its winds: butterscotch.
 *  - CLAY: ground that rain has washed for long: a red brown.
 *  - PALE STONE: what water and years leave where there is little iron: granite, quartz sand, lime.
 *  - SULPHUR: what fires bring up, where it is hot and the crust young (Io).
 *  - ICE: far out and without air, a skin of it, pale blue, that turns with the years to THOLIN, a red brown tar that hard light makes of methane (Pluto, Sedna; and under air it falls out of the haze, as on Titan).
 *    (The ice of a world with air lies on its ground and is drawn by itself, `biome.ts`: the rock between is rock, or the two are one blue.)
 *  - BARE ROCK: basalt and its grey dust, where there is no air to change it (the Moon, Mercury), or too cold for much to happen.
 *  - STEEL: a world that is its own bare core.
 * HOW MUCH IRON is the one thing given and not worked out: worlds of one sun were made of one cloud, so they share it, and nearer in there is more.
 */
import { mix, type Palette } from '../../engine';
import { hash32 } from './noise';

export type RockFacts = {
  /** `World.key`: its galaxy, its sun, itself. */
  key: string;
  /** 0 to 1: air, sea, years; its sunlight (1: the Earth's). */
  thick: number;
  water: number;
  age: number;
  light: number;
  metal: boolean;
};
export const STUFFS = ['rust', 'dust', 'clay', 'pale', 'sulphur', 'ice', 'tholin', 'bare', 'steel'] as const;
export type Stuff = (typeof STUFFS)[number];

const ramp = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** The iron its sun's cloud gave (0 to 1): one number for all worlds of that sun. */
export function ironOf(key: string, light: number): number {
  const sun = /^(.*:s\d+)/.exec(key)?.[1] ?? key;
  let h = 0;
  for (let n = 0; n < sun.length; n += 1) h = hash32(h, sun.charCodeAt(n), n);
  return 0.05 + (0.75 * (hash32(h, 0x1207, 0x9e37) >>> 0)) / 4294967296 + 0.2 * ramp(0.3, 2.2, light);
}
/** How much of each stuff its ground shows, all of it 1. */
export function stuffsOf(w: RockFacts): Record<Stuff, number> {
  const iron = ironOf(w.key, w.light), cold = ramp(0.5, 0.2, w.light), hot = ramp(1.3, 2.3, w.light), dry = 1 - ramp(0.1, 0.6, w.water), air = ramp(0.05, 0.5, w.thick);
  const mild = 1 - cold;
  const much: Record<Stuff, number> = {
    rust: 1.3 * iron * air * mild * (0.25 + 0.75 * w.age),
    dust: 0.9 * air * dry * mild * (0.4 + 0.6 * w.age) * (1 - 0.6 * iron),
    clay: 1.3 * air * (1 - dry) * mild * (0.3 + 0.7 * w.age) * iron,
    pale: 1.1 * air * mild * (0.5 + 0.5 * w.age) * (1 - iron) * (1 - iron),
    sulphur: 1.1 * hot * (1.1 - w.age),
    ice: cold * (1 - air) * (1 - 0.75 * w.age),
    tholin: cold * w.age * (1.1 - 0.55 * air),
    bare: 0.12 + 0.75 * (1 - air) * mild + 0.5 * cold * air,
    steel: w.metal ? 4 : 0,
  };
  // (What there is most of leads: an even mixture of everything is one brown, and no ground is that.)
  const all = STUFFS.reduce((s, k) => s + much[k] * much[k], 0);
  for (const k of STUFFS) much[k] = (much[k] * much[k]) / all;
  return much;
}
/** Its ink, out of the site's dyes. */
export function rockInk(w: RockFacts, palette: Palette): number {
  const dye = (name: string): number => palette[name] ?? 0;
  const inks: Record<Stuff, number> = {
    // (Rust is a dull red: as pure as the dyes are, its sand lay in a meadow as sparks.)
    rust: mix(mix(dye('tangerine'), dye('deep-red'), 0.34), dye('sepia-ink'), 0.3),
    dust: mix(dye('tangerine'), dye('sepia-paper'), 0.42),
    clay: mix(mix(dye('sepia-ink'), dye('tangerine'), 0.45), dye('sepia-paper'), 0.15),
    pale: mix(mix(dye('sepia-paper'), dye('salmon'), 0.18), dye('sepia-ink'), 0.16),
    sulphur: mix(dye('daffodil'), dye('sepia-paper'), 0.25),
    ice: dye('light-blue'),
    tholin: mix(mix(dye('deep-red'), dye('sepia-ink'), 0.45), dye('salmon'), 0.35),
    bare: mix(dye('ash'), dye('moon-ink'), 0.42),
    steel: mix(mix(dye('moon-ink'), dye('nigrosine'), 0.4), dye('royal-blue'), 0.08),
  };
  const s = stuffsOf(w);
  let [r, g, b] = [0, 0, 0];
  for (const k of STUFFS) { r += (inks[k] & 255) * s[k]; g += ((inks[k] >>> 8) & 255) * s[k]; b += ((inks[k] >>> 16) & 255) * s[k]; }
  return (0xff000000 | (Math.round(b) << 16) | (Math.round(g) << 8) | Math.round(r)) >>> 0;
}
