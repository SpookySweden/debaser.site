import { readLatest, readSlice } from '../../../lib/leaguebot/builds/builds-store';
import { decideBuilds, type BuildSlice, type BuildsLatest } from '../../../lib/leaguebot/builds/ugg-overview';
import { json, keeper } from '../../../lib/leaguebot/route-helpers';

/**
 * FIND A BUILD (SPEC-leaguebot-builds.md, push 1):
 *
 *   GET /api/leaguebot/builds?champion=103&lane=MID&rank=emerald_plus  ->  BuildsAnswer
 *
 * A champion's most played build for a lane and rank, this patch and last, from U.GG's stats files as the per-patch
 * script on SERVER read and cut them down (`scripts/leaguebot-builds.mjs`). Nothing is asked of anyone here: the route
 * only reads those files, so a visitor's press never reaches U.GG and there is no look-up limit to spend. Champion,
 * lane and rank are checked against fixed shapes before any file is opened (`decideBuilds`). Each file is kept in memory
 * ten minutes, so a new run shows up within ten minutes without a restart. Champion-wide numbers: nobody is named.
 */

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const KEEP_MS = 10 * 60 * 1000;

export async function GET(request: Request): Promise<Response> {
  try {
    const answer = await decideBuilds({
      params: new URL(request.url).searchParams,
      latest: () => keeper.get<BuildsLatest | null>('builds:latest', KEEP_MS, () => readLatest()),
      slice: (ugg, championId) => keeper.get<BuildSlice | null>(`builds:${ugg}:${championId}`, KEEP_MS, () => readSlice(ugg, championId)),
    });
    return json(answer.status, answer.body);
  } catch {
    return json(500, { error: "LEAGUEBOT couldn't read its builds right now." });
  }
}
