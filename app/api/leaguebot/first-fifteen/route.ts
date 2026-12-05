import { KEEP } from '../../../lib/leaguebot/cache';
import { decideFirstFifteen, type FirstFifteen } from '../../../lib/leaguebot/first-fifteen';
import type { LiveAnswer } from '../../../lib/leaguebot/live-types';
import { readLive } from '../../../lib/leaguebot/pick-source';
import { regionById } from '../../../lib/leaguebot/regions';
import { riotIdFrom } from '../../../lib/leaguebot/riot-id';
import { json, keeper, visitorOf } from '../../../lib/leaguebot/route-helpers';
import { FIRST_FIFTEEN_PLAYERS_PER_HOUR, readFirstFifteen, WHY_FIRST_FIFTEEN_CEILING } from '../../../lib/leaguebot/sources/first-fifteen';
import { opggLive, uggLive } from '../../../lib/leaguebot/sources/live';
import { createCeiling, withinTime } from '../../../lib/leaguebot/sources/top-players';

/**
 * LIVE's HOW THEY PLAY THE FIRST 15 (SPEC-leaguebot-20.md, feature 15):
 *
 *   GET /api/leaguebot/first-fifteen?region=EUW&name=NAME&tag=TAG&player=3  ->  FirstFifteen
 *
 * `name#tag` is the player LIVE looked up; `player` is an enemy's place among the game's ten. Asked only on a press. The
 * enemy is taken from the live game itself (the answer LIVE keeps for a minute, read again the same way when it has
 * lapsed), so only an enemy of a game that has started can be read, never a name sent by the browser. A site-wide ceiling
 * of fresh enemies an hour, inside the visitor's look-ups a minute. The summary (numbers and places, no names) is kept in
 * memory six hours, stored nowhere.
 */

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 45;

const ceiling = createCeiling(FIRST_FIFTEEN_PLAYERS_PER_HOUR);
/** The whole reading may take this long before it is refused (it stops at its next gap). */
const READ_LIMIT_MS = 35_000;

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const region = regionById(url.searchParams.get('region'));
  const id = riotIdFrom(url.searchParams.get('name'), url.searchParams.get('tag'));
  const raw = url.searchParams.get('player') ?? '';
  if (region === null) return json(400, { error: 'Pick a server.' });
  if (id === null) return json(400, { error: 'That is not a Riot ID: write it as Name#TAG.' });
  if (!/^\d$/.test(raw)) return json(400, { error: 'That is not a player in this game.' });

  // The live game, as LIVE's own route keeps it (the same key, so a game LIVE just read costs nothing).
  const liveKey = `live:${region.id}:${id.name.toLowerCase()}#${id.tag.toLowerCase()}`;
  const visitor = visitorOf(request);
  if (!keeper.has(liveKey) && !keeper.allow(visitor)) return json(429, { error: 'Too many look-ups in a minute. Wait a moment and try again.' });
  let live: LiveAnswer;
  try {
    live = await keeper.get<LiveAnswer>(liveKey, KEEP.live, () => readLive(id, region, { uggLive: (i, r) => uggLive(i, r), opggLive: (i, r) => opggLive(i, r) }), false, (kept) => kept.source !== null || kept.game !== null || kept.notes.length === 0);
  } catch {
    return json(502, { error: "The stats sites didn't answer. Try again in a minute." });
  }

  const enemy = live.game?.players[Number(raw)];
  const key = enemy ? `first15:${region.id}:${enemy.name.toLowerCase()}#${enemy.tag.toLowerCase()}:${enemy.championId}` : '';
  const answer = await decideFirstFifteen({
    game: live.game,
    asker: id,
    index: Number(raw),
    fresh: !keeper.has(key),
    allow: () => keeper.allow(visitor),
    ceiling,
    whyCeiling: WHY_FIRST_FIFTEEN_CEILING,
    read: (them) =>
      keeper
        .get<FirstFifteen>(key, KEEP.guide, () => withinTime(READ_LIMIT_MS, (wait) => readFirstFifteen({ name: them.name, tag: them.tag }, region, them.championId, undefined, wait)))
        .catch((error: unknown) => {
          console.warn(`[leaguebot] an enemy's first 15 failed on ${region.id}: ${error instanceof Error ? error.message : 'unknown'}`);
          throw error;
        }),
  });
  return json(answer.status, answer.body);
}
