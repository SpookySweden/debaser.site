import { readTotal } from '../../../lib/leaguebot/brain/brain-store';
import { decideFirstLine, type Counted } from '../../../lib/leaguebot/brain/line';
import { json, keeper } from '../../../lib/leaguebot/route-helpers';

/**
 * LIVE's first line (LEAGUEBOT, the patch brain):
 *
 *   GET /api/leaguebot/first-line?lane=MID&mine=1&theirs=13  ->  FirstLine
 *
 * How often the champion wins against the lane opponent, from every counted patch of U.GG's lane meetings, old patches
 * counted for as much as they still hold. Only SERVER's own file is read (`scripts/leaguebot-brain.mjs` writes it once a
 * day), so nobody outside is asked and there is no look-up limit to spend. Its own route, so that OP.GG failing doesn't
 * touch it. No file: the answer is "none" and LIVE shows no line. The file is kept in memory ten minutes.
 */

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const KEEP_MS = 10 * 60 * 1000;

const total = () => keeper.get<Counted | null>('brain:total', KEEP_MS, () => readTotal());

export async function GET(request: Request): Promise<Response> {
  try {
    const answer = await decideFirstLine({ params: new URL(request.url).searchParams, read: total });
    return json(answer.status, answer.body);
  } catch {
    return json(500, { error: "LEAGUEBOT couldn't read its count right now." });
  }
}
