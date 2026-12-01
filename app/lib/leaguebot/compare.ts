/**
 * A headline number set against another (SPEC-leaguebot-timescale.md, step 3), in words: a sign and BETTER / WORSE /
 * SAME, never colour alone; and when either side rests on fewer than FEW_GAMES games, a sentence saying so instead of a
 * + or -. Pure, so the check can run it.
 */

import { signed } from './timescale';

/** Under this many games a comparison is said in words, not as a + or -. */
export const FEW_GAMES = 5;

/** A headline number's comparison: what it is set against, that value, and how many games that rests on. */
export type Versus = {
  /** A noun phrase: `THE 30 GAMES BEFORE`, `YOUR USUAL ON AHRI`. */
  against: string;
  value: string;
  games: number;
  /** The games this number itself comes from, when that can be few too. */
  ownGames?: number;
  /** This number minus the other. */
  diff: number;
  places?: number;
  /** After the signed difference (`%`). */
  unit?: string;
  higherIsBetter: boolean;
  /** A difference smaller than this is called the same. */
  same: number;
};

/** The comparison in words: a sign and BETTER / WORSE / SAME, or why there is none. Colour is never used for it. */
export function versusWords(v: Versus): { change: string | null; words: string } {
  const games = (n: number) => `${n} ${n === 1 ? 'GAME' : 'GAMES'}`;
  if (v.ownGames !== undefined && v.ownGames < FEW_GAMES) return { change: null, words: `THIS COMES FROM ONLY ${games(v.ownGames)}: TOO FEW TO SET AGAINST ${v.against}` };
  if (v.games < FEW_GAMES) return { change: null, words: `${v.against} COMES FROM ONLY ${games(v.games)}: TOO FEW TO COMPARE` };
  const rest = `${v.against} (${v.value}, ${games(v.games)})`;
  if (Math.abs(v.diff) < v.same) return { change: '= SAME', words: `AS ${rest}` };
  const better = v.higherIsBetter ? v.diff > 0 : v.diff < 0;
  return { change: `${signed(v.diff, v.places ?? 0)}${v.unit ?? ''} ${better ? '▲ BETTER' : '▼ WORSE'}`, words: `THAN ${rest}` };
}
