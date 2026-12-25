/**
 * ROCK AND WHAT LIES UNDER IT, AS THEY LOOK (docs/lanes/lit-rock/BRIEF.md). The map has one dark ink for ranges seen from space; where a cell covers less than some 700 m rock has an ink of its own, paler, so that a wall in the sun stands out of the wood round it.
 * Where rock lies is told by the land (`grown/leads.ts`), once; here a kind only gets its ink, and light and shade come after it, as over everything.
 */
import type { Noise } from '../noise';

/** Under a sun like ours. Each is told as so many times the ink it takes the place of, so it turns with the sun's heat as that one does. */
export const ROCK = { ink: [116, 108, 112], map: [86, 82, 92], line: [98, 94, 101] } as const;
/** RUBBLE under a face: paler than the rock it fell from, for its broken sides are fresh and all lie another way. */
export const RUBBLE = { ink: [134, 128, 128], line: [96, 91, 97] } as const;
/** Its number among the inks of the country's ground, one the map has left free; and which of the two a sample is that rock's ink leads (`shares`: rock first, then stones). */
export const RUBBLE_NUMBER = 14, ROCK_NUMBER = 11;
export const rubbleOr = (ink: number, shares: ArrayLike<number>): number => (ink === ROCK_NUMBER && shares[1] > shares[0] ? RUBBLE_NUMBER : ink);
/** ...and rock in a hard bed (`hard`: 1 there, a sample each). */
export const HARD_NUMBER = 15;
export const bedOr = (ink: number, hard: ArrayLike<number> | null, k: number): number => (ink === ROCK_NUMBER && hard !== null && hard[k] === 1 ? HARD_NUMBER : ink);
/** From how many metres a cell on rock turns to its own ink, and where it has it wholly. */
export const OWN = { from: 700, whole: 300 } as const;
const times = (to: readonly number[], from: readonly number[]): string => `vec3(${to.map((v, c) => (v / from[c]).toFixed(4)).join(', ')})`;
/** For the country's look (`paper-country.ts`): its ink of rock at so many metres a cell. */
/** Beds: a hard one so many times rock's ink, a soft one so many; evenly gone from 20 to 60 m a cell, where no bed is told any more. */
const HARD = 1.1, SOFT = 0.9;
export const rockWords = `const float RUBBLE = ${RUBBLE_NUMBER}.0, HARD = ${HARD_NUMBER}.0; vec3 rockInk(vec3 a, float metres, float on) { bool loose = on == RUBBLE; return a * (loose ? 1.0 : mix(on == HARD ? ${HARD.toFixed(2)} : ${SOFT.toFixed(2)}, 1.0, smoothstep(${Math.log2(20).toFixed(3)}, ${Math.log2(60).toFixed(3)}, log2(metres)))) * mix(vec3(1), loose ? ${times(RUBBLE.ink, ROCK.map)} : ${times(ROCK.ink, ROCK.map)}, 1.0 - smoothstep(${Math.log2(OWN.whole).toFixed(3)}, ${Math.log2(OWN.from).toFixed(3)}, log2(metres))); }`;
/** ...and for the line's own drawing (`words.ts`, the skins). */
export const ROCK_NEAR = times(ROCK.ink, ROCK.line), RUBBLE_NEAR = times(RUBBLE.ink, RUBBLE.line);

/**
 * THE ROCK'S BEDS (the law of the geography bench): one pile of hard and soft through the whole world, 110 m from one pair to the next. Of ten pairs three have one great hard bed of 55 to 80 m, four a middling one of 18 to 36, two a thin one of 6 to
 * 12, one none at all; over some 5 km a bed thins out and swells again, and its foot lies in part under its own rubble. So a wall is never the same stripes all round.
 */
export const BED = 110;
export type Beds = { /** Is a height of the pile (metres; METRE's `pileAt`) at a place (a unit way) in a hard bed that is at least so thick? */ hard: (pile: number, p: ArrayLike<number>, least: number) => boolean };
/** `hash`, `noise`: the terrain's own (noise.ts); `w`: the world's seed and its two noises. */
export function bedsOf(hash: (seed: number, i: number, n: number) => number, noise: (field: Noise, x: number, y: number, z: number) => number, w: { seed: number; hillNoise: Noise; ridgeNoise: Noise }): Beds {
  const beds = new Map<number, { from: number; thick: number }>(), clamp = (v: number, a: number, b: number): number => (v < a ? a : v > b ? b : v), smooth = (a: number, b: number, x: number): number => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, R = 6371000;
  const bedOf = (i: number): { from: number; thick: number } => {
    let b = beds.get(i);
    if (b === undefined) { const r = (n: number): number => hash(w.seed, i, n) / 4294967296, what = r(811), thick = what < 0.3 ? 55 + 25 * r(812) : what < 0.7 ? 18 + 18 * r(812) : what < 0.9 ? 6 + 6 * r(812) : 0; b = { from: 4 + r(813) * (BED - thick - 8), thick }; beds.set(i, b); }
    return b;
  };
  return {
    hard: (pile, p, least) => {
      const i = Math.floor(pile / BED), u = pile - i * BED, b = bedOf(i); if (b.thick === 0 || u <= b.from || u >= b.from + b.thick) return false;
      const f = R / 5000, g = R / 520, h = R / 190, o = i * 7.31, thick = b.thick * clamp(0.85 + 0.75 * noise(w.hillNoise, p[0] * f + o, p[1] * f - o, p[2] * f + 0.5 * o), 0.15, 1); if (thick < least || u >= b.from + thick) return false;
      const cone = 0.65 * noise(w.ridgeNoise, p[0] * g + o, p[1] * g, p[2] * g - o) + 0.35 * noise(w.ridgeNoise, p[0] * h - o, p[1] * h + o, p[2] * h);
      return u > b.from + 0.6 * smooth(-0.25, 0.55, cone) * thick;
    },
  };
}
/** Which samples of a square lie in a hard bed: one that is at least a sample and a half wide on a slope of 0.45, or from afar it would stand in teeth. `way`: a sample's place (a unit way), `pile`: METRE's `pileAt`; `h`: heights, metres. */
export function hardIn(beds: Beds, h: ArrayLike<number>, step: number, way: (k: number) => ArrayLike<number>, pile: (p: ArrayLike<number>, high: number) => number): Uint8Array {
  const out = new Uint8Array(h.length), least = 0.68 * step; if (least > 80) return out;
  for (let k = 0; k < out.length; k += 1) if (h[k] > 0) { const p = way(k); if (beds.hard(pile(p, h[k]), p, least)) out[k] = 1; }
  return out;
}
