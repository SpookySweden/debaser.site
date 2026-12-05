import { KEEP } from '../../../lib/leaguebot/cache';
import { CHAMPION_MINUTES_ASKS_PER_HOUR, decideChampionMinutes, type ChampionBook, type ChampionMinutesAnswer } from '../../../lib/leaguebot/champion-minutes';
import { json, keeper, visitorOf } from '../../../lib/leaguebot/route-helpers';
import { readChampionBook, readChampionMinutes } from '../../../lib/leaguebot/sources/champion-minutes';
import { createCeiling } from '../../../lib/leaguebot/sources/top-players';

/**
 * THE CHAMPION'S USUAL (SPEC-leaguebot-20.md, feature 12):
 *
 *   GET /api/leaguebot/champion-minutes?champion=64&lane=JUNGLE&rank=emerald_plus  ->  ChampionMinutesAnswer
 *
 * What players of a champion in a lane and rank usually have at each game minute, and the champion's usual damage split,
 * from one ask of U.GG. Champion-wide numbers: no player is named, read or sent. The coordinator's conditions (2026-12-05):
 * the patch is the server's own (Data Dragon's newest, with its champion list, kept six hours), never one the browser
 * sends; champion, lane and rank are checked against fixed lists before anything is asked; a fresh ask counts against the
 * visitor's look-ups a minute and a site-wide ceiling an hour, a kept answer against neither. Answers are kept in memory
 * for the patch (a day at most), stored nowhere; U.GG having no table (`none`) is not kept. The decision itself is
 * `decideChampionMinutes` (checked offline in Temp/check-leaguebot-20-usual.cjs).
 */

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 20;

const ceiling = createCeiling(CHAMPION_MINUTES_ASKS_PER_HOUR);
const keyOf = (patch: string, championId: number, lane: string, rank: string) => `champion-minutes:${patch}:${championId}:${lane}:${rank}`;

export async function GET(request: Request): Promise<Response> {
  const visitor = visitorOf(request);
  const answer = await decideChampionMinutes({
    params: new URL(request.url).searchParams,
    book: () => keeper.get<ChampionBook>('ddragon:champion-book', KEEP.guide, () => readChampionBook()),
    fresh: (patch, championId, lane, rank) => !keeper.has(keyOf(patch, championId, lane, rank)),
    allow: () => keeper.allow(visitor),
    ceiling,
    read: (patch, championId, lane, rank) =>
      keeper.get<ChampionMinutesAnswer>(keyOf(patch, championId, lane, rank), KEEP.match, () => readChampionMinutes(championId, lane, rank), false, (kept) => kept.kind === 'minutes').catch((error: unknown) => {
        console.warn(`[leaguebot] champion minutes failed for ${championId} ${lane} ${rank}: ${error instanceof Error ? error.message : 'unknown'}`);
        throw error;
      }),
  });
  return json(answer.status, answer.body);
}
