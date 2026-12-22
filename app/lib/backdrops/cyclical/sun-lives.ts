/**
 * THE LIVES OF A GALAXY'S SUNS: which sun is born when and dies when, asked for in one place (Luke, 2026-12-22: "the inside of
 * galaxies need to age and experience"). Whatever follows a sun's birth or death (the nebulae first: `nebula-deal.ts`) reads it
 * here and nowhere else, and never asks which galaxy it is in: HOME has no rule of its own. (How much gas is where: `gas-there.ts`, in the same way.)
 *
 * `standInLives` is a STAND-IN, till galaxies' insides truly age: it only orders what the code already has (each sun's place in
 * the gas, and `new-stars.ts`'s own draw for when it goes out). The ageing piece makes its own `Lives` and hands that in instead.
 *
 * TIMES AS THEY ARE SHOWN, not as they would truly be: the greatest real suns live a few million years, a fraction of a second here,
 * and a star-birth cloud is lit only while its sun lives (`nebula-deal.ts`). So a hot sun born in thick gas has to be shown for at
 * least as long as its cloud takes to be eaten (`STANDS.eaten`, up to 1.8 times it), or there are next to no such clouds.
 *
 * PURE: no clock, no random: the same lives for everyone. Times are shares of the cycle, 0 to 1, as `fate.ts` has them.
 */
import { HOT } from '../starfieldplus/nebula/makers';
import { ageDraw } from '../starfieldplus/new-stars';
import { gasShares, type Field } from './field';

/** One sun's life: born at, dies at (Infinity: it outlives the cycle). `dies` is always after `born`. */
export type SunLife = { readonly born: number; readonly dies: number };
export type Lives = {
  /** When the galaxy's first suns light, and when it has made its last. */
  readonly from: number;
  readonly to: number;
  /** The lives lived at sun `k`'s place, the oldest first: one, or several where a new sun is born after the last has died. */
  readonly of: (k: number) => readonly SunLife[];
};

export type LivedSun = { readonly x: number; readonly y: number; readonly z: number; readonly heat: number };

/** The least gas a hot sun, and a bright one that is not hot, must stand in to have been born of it lately; and how hot a bright one is. */
export const BORN_IN = { hot: 0.08, bright: 0.2 };
export const BRIGHT = 0.4;
/** How long a middling star-birth cloud takes to be eaten, as it is shown (a share of the cycle), and how much longer the slowest takes. */
export const EATEN = { lasts: 0.11, most: 1.8 };
/** The share of its suns that die over a galaxy's whole life (`new-stars.ts` AGE_DWARFS). */
const DIE = 0.5;

/** The share of a galaxy's life by which so much (0 to 1) of all the suns it will ever make are made: as fast as it has gas to make them of. */
export const madeBy = (() => {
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
 * The stand-in: for a galaxy whose first suns light at `from` and whose making lasts `lasts` (shares of the cycle). Its hot suns
 * and its bright ones are born in order of the gas they stand in, the thickest first; the rest with the galaxy. Each dies when
 * `ageStars` puts it out; one that dies early was born early. But a hot sun born in thick gas is shown for at least as long as its cloud
 * takes to be eaten: one stretch of time for the pair (decided 2026-12-22; see the top).
 */
export function standInLives(suns: readonly LivedSun[], field: Field, from: number, lasts: number): Lives {
  const gas = suns.map((s) => field.at(s.x, s.y, s.z).gas);
  const share = new Float64Array(suns.length);
  const slowed = new Uint8Array(suns.length);
  for (const hot of [true, false]) {
    const these = suns.map((_, k) => k).filter((k) => (hot ? suns[k].heat >= HOT && gas[k] >= BORN_IN.hot : suns[k].heat >= BRIGHT && suns[k].heat < HOT && gas[k] >= BORN_IN.bright));
    these.sort((a, b) => gas[b] - gas[a] || a - b).forEach((k, n) => {
      share[k] = madeBy((n + 0.5) / these.length);
      if (hot) slowed[k] = 1;
    });
  }
  const all = suns.map((_, k): readonly SunLife[] => {
    const draw = ageDraw(k) / DIE;
    const dies = draw < 1 ? from + draw * lasts : Infinity;
    const born = from + share[k] * lasts;
    const lit = Math.min(born, from + 0.3 * (dies - from));
    return [{ born: lit, dies: slowed[k] === 1 ? Math.max(dies, lit + EATEN.lasts * EATEN.most) : dies }];
  });
  return { from, to: from + lasts, of: (k) => all[k] };
}
