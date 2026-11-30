import { KEEP } from '../../../lib/leaguebot/cache';
import { regionById } from '../../../lib/leaguebot/regions';
import { json, keeper, visitorOf } from '../../../lib/leaguebot/route-helpers';
import { opggChampionWords } from '../../../lib/leaguebot/sources/opgg-mcp';
import { createCeiling, decideTopPlayers, opggUsualBuild, topPlayerSample, withinTime, TOP_PLAYER_CHAMPIONS_PER_HOUR, type UsualBuild } from '../../../lib/leaguebot/sources/top-players';
import { LANES, type Lane } from '../../../lib/leaguebot/types';

/**
 * TIME's VS TOP PLAYERS (SPEC-leaguebot-timescale.md, "Defaults taken"):
 *
 *   GET /api/leaguebot/top-players?region=EUW&champion=103&lane=MID&patch=16.23.1  ->  TopPlayersAnswer
 *
 * Asked only when someone presses VS TOP PLAYERS. A few recent games of OP.GG's top players on the champion, read minute by
 * minute from U.GG; kept in memory for the patch (a day at most), stored nowhere. A site-wide ceiling of fresh champions an
 * hour keeps one visitor pressing through many champions from hammering the sources. When the sources refuse, are slow or
 * change shape, or the ceiling is reached, the answer is B: OP.GG's usual build order for the champion, without times.
 * The decision itself is `decideTopPlayers` (checked offline in Temp/check-leaguebot-time.cjs).
 */

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const ceiling = createCeiling(TOP_PLAYER_CHAMPIONS_PER_HOUR);
/** The whole sample may take this long before B is answered instead (the sample stops at its next gap). */
const SAMPLE_LIMIT_MS = 45_000;

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const region = regionById(url.searchParams.get('region'));
  const raw = url.searchParams.get('champion');
  const championId = raw !== null && /^\d{1,4}$/.test(raw) ? Number(raw) : null;
  const lane = url.searchParams.get('lane') as Lane | null;
  const patch = url.searchParams.get('patch') ?? '';
  if (region === null) return json(400, { error: 'Pick a server.' });
  if (championId === null) return json(400, { error: 'That is not a champion LEAGUEBOT knows.' });
  if (lane === null || !LANES.includes(lane)) return json(400, { error: 'That is not a lane LEAGUEBOT knows.' });
  if (!/^\d{1,3}\.\d{1,3}(\.\d{1,3})?$/.test(patch)) return json(400, { error: 'That is not a patch LEAGUEBOT knows.' });

  let word: string | undefined;
  try {
    word = (await keeper.get('opgg:champion-words', KEEP.match, () => opggChampionWords())).get(championId);
  } catch {
    return json(502, { error: "OP.GG didn't answer. Try again in a minute." });
  }
  if (word === undefined) return json(400, { error: 'That is not a champion LEAGUEBOT knows.' });
  const champion = word;

  const topKey = `top:${region.id}:${championId}:${patch}`;
  const buildKey = `top-build:${championId}:${lane}:${patch}`;
  const visitor = visitorOf(request);
  const answer = await decideTopPlayers({
    fresh: !keeper.has(topKey),
    allow: () => keeper.allow(visitor),
    ceiling,
    sample: () =>
      keeper.get(topKey, KEEP.match, () => withinTime(SAMPLE_LIMIT_MS, (wait) => topPlayerSample(region, championId, champion, undefined, wait))).catch((error: unknown) => {
        console.warn(`[leaguebot] top players' games failed on ${region.id} for ${championId}: ${error instanceof Error ? error.message : 'unknown'}`);
        throw error;
      }),
    // A build that didn't come (null) is not kept: the next press asks OP.GG again.
    build: () => keeper.get<UsualBuild | null>(buildKey, KEEP.guide, () => opggUsualBuild(champion, lane), false, (kept) => kept !== null),
  });
  if (answer === null) return json(429, { error: 'Too many look-ups in a minute. Wait a moment and try again.' });
  return json(200, answer);
}
