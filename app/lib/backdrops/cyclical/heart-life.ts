import { gasAt } from './fate';
import { formInto, type Life } from './form';
import { newForm, type HeartLife } from './form-look';

/**
 * GALAXIES THAT LIVE: A SPIRAL'S HEART FEEDS, BLAZES, THEN CLEARS ITS MIDDLE AND GOES QUIET. Nothing is kept: all of it is worked out from the moment alone, by what `form.ts` says the galaxy was like a while before.
 *
 *   FEEDS   gas falls in while lumps sink to the middle (most half way from lumps to disc) or a meeting stirs the disc, and by how much gas there still is; a quiet disc only goes round
 *   BLAZES  when more falls in than it can quietly take
 *   CLEARS  the blaze blows the gas out of the middle, the more the longer it has gone on; when it is over gas comes back in, slowly
 * So a galaxy blazes once as it settles, while it still has much gas, and again only at a great meeting; an old one without gas hardly at all.
 *
 * PURE: no clock, no screen, no random.
 */
export const HEART_LIFE = {
  /** It blazes from so much falling in on, and wholly at the second (1: the most there can be). ESTIMATES: real hearts blaze for about a hundredth part of a galaxy's life; here it is longer, or nobody would meet one. */
  blazes: [0.84, 0.97] as const,
  /** How long a blaze takes to clear the middle, and how long the gas takes to come back (shares of the cycle). ESTIMATES. */
  blows: 0.005,
  fills: 0.035,
  /** How far back is asked, in how many steps. */
  back: 0.12,
  steps: 24,
};

const ease = (a: number, b: number, v: number): number => {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const THEN = newForm();
/** How much falls in at `f`, 0 to 1. */
function falling(life: Life, f: number): number {
  if (f < life.ignite) return 0;
  const { rag } = formInto(THEN, life, f);
  const gas = gasAt((f - life.ignite) / Math.max(1e-6, life.tau));
  return 4 * rag * (1 - rag) * Math.min(1, 2.4 * Math.sqrt(gas));
}
/** How hard it blazes at `f`, by itself (`galaxy-dates.ts` asks it some thousand times). */
export const blazeAt = (life: Life, f: number): number => (life.kind === 'spiral' ? ease(HEART_LIFE.blazes[0], HEART_LIFE.blazes[1], falling(life, f)) : 0);
export function heartAt(life: Life, f: number): HeartLife {
  if (life.kind !== 'spiral') return { feeds: 0, blaze: 0, clear: 0 };
  const { blazes, blows, fills, back, steps } = HEART_LIFE;
  const now = falling(life, f);
  // (What each moment of blaze before now has blown out, less what has come back since. In steps that stand still in the cycle, so that it goes on evenly.)
  const step = back / steps;
  let clear = 0;
  for (let at = (Math.floor(f / step) - steps) * step; at < f; at += step) {
    const long = Math.min(step, f - at);
    clear = (clear + (1 - clear) * (1 - Math.exp((-long * ease(blazes[0], blazes[1], falling(life, at + long / 2))) / blows))) * Math.exp(-long / fills);
  }
  return { feeds: ease(0.02, 0.7, now), blaze: blazeAt(life, f), clear: Math.min(1, 1.25 * clear) };
}
