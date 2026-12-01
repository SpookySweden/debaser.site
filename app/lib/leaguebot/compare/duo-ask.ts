/**
 * LEAGUEBOT 20, TWO PLAYERS SIDE BY SIDE (SPEC-leaguebot-20.md, feature 16): the asking half. STATS holds one player;
 * this reads the OTHER one's Riot ID as it was typed and fetches their games, through the same look-up the search box
 * uses (so it counts inside the same ceiling, `LOOKUPS_PER_MINUTE`) and only when the visitor presses the key.
 *
 * Nothing here touches the page or the network itself: the look-up comes in as `deps`, so the check can stand in for it.
 * What comes back is held by the panel while it is open and kept nowhere.
 */

import { formatRiotId, parseRiotId, sameRiotId, type RiotId } from '../riot-id';
import type { RegionId } from '../regions';
import { computeStats, type Stats } from '../stats';
import type { PlayerAnswer } from '../types';

export type OtherRead = { ok: true; id: RiotId } | { ok: false; said: string };

/** The typed Riot ID, or the one sentence that says what is wrong with it. */
export function readOther(text: string, me: RiotId): OtherRead {
  if (text.trim() === '') return { ok: false, said: 'TYPE A RIOT ID FIRST: NAME#TAG.' };
  const id = parseRiotId(text);
  if (!id) return { ok: false, said: 'THAT IS NOT A RIOT ID. IT LOOKS LIKE NAME#TAG.' };
  if (sameRiotId(id, me)) return { ok: false, said: 'THAT IS THE PLAYER ALREADY HERE. TYPE SOMEBODY ELSE.' };
  return { ok: true, id };
}

export type DuoDeps = {
  lookUp: (id: RiotId, region: RegionId) => Promise<PlayerAnswer>;
  /** True when the browser should fill the game list out (U.GG turned the server away). */
  wantsFill: (answer: PlayerAnswer) => boolean;
  fill: (answer: PlayerAnswer, id: RiotId, region: RegionId) => Promise<PlayerAnswer>;
};

export type OtherLoaded = { ok: true; label: string; stats: Stats; games: number } | { ok: false; said: string };

/** The other player's numbers, worked out the way STATS works out the first one's, or the one sentence that says why not. */
export async function loadOther(id: RiotId, region: RegionId, deps: DuoDeps): Promise<OtherLoaded> {
  const label = formatRiotId(id);
  try {
    let answer = await deps.lookUp(id, region);
    if (answer.notFound) return { ok: false, said: `NOBODY CALLED ${label} PLAYS ON ${region}. CHECK THE SPELLING AND THE TAG AFTER THE #.` };
    if (deps.wantsFill(answer)) answer = await deps.fill(answer, id, region).catch(() => answer);
    const matches = answer.matches ?? [];
    if (matches.length === 0) return { ok: false, said: `${label} HAS NO RANKED SOLO GAMES TO SET BESIDE YOURS.` };
    return { ok: true, label, stats: computeStats(matches), games: matches.length };
  } catch (failure) {
    const known = failure instanceof Error && failure.name === 'LookupError';
    return { ok: false, said: known ? (failure as Error).message : 'Something went wrong. Try again in a minute.' };
  }
}
