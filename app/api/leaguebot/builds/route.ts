import { readLatest, readNotes, readSlice } from '../../../lib/leaguebot/builds/builds-store';
import { withNotes, type PatchNotes, type PatchNotesAnswer } from '../../../lib/leaguebot/builds/patch-notes';
import { decideBuilds, type BuildSlice, type BuildsLatest } from '../../../lib/leaguebot/builds/ugg-overview';
import { json, keeper } from '../../../lib/leaguebot/route-helpers';

/**
 * FIND A BUILD (SPEC-leaguebot-builds.md, pushes 1 and 2):
 *
 *   GET /api/leaguebot/builds?champion=103&lane=MID&rank=emerald_plus  ->  BuildsAnswer (with the card's notes)
 *   GET /api/leaguebot/builds?notes=all                                ->  PatchNotesAnswer (PATCH NOTES)
 *
 * A champion's most played build for a lane and rank, this patch and last, from U.GG's stats files as the per-patch
 * script on SERVER read and cut them down (`scripts/leaguebot-builds.mjs`), with this patch's changes to the champion and
 * its build's items and runes (the script's `notes` step: Riot's notes page and Data Dragon's files). Nothing is asked of
 * anyone here: the route only reads those files, so a visitor's press never reaches U.GG or Riot and there is no look-up
 * limit to spend. Champion, lane and rank are checked against fixed shapes before any file is opened (`decideBuilds`).
 * Each file is kept in memory ten minutes, so a new run shows up within ten minutes without a restart. Champion-wide
 * numbers: nobody is named.
 */

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const KEEP_MS = 10 * 60 * 1000;

const latest = () => keeper.get<BuildsLatest | null>('builds:latest', KEEP_MS, () => readLatest());
const notesOf = (ugg: string) => keeper.get<PatchNotes | null>(`builds:notes:${ugg}`, KEEP_MS, () => readNotes(ugg));

export async function GET(request: Request): Promise<Response> {
  try {
    const params = new URL(request.url).searchParams;
    if (params.has('notes')) {
      if (params.get('notes') !== 'all') return json(400, { error: 'LEAGUEBOT only gives the whole patch notes.' });
      const now = await latest();
      const notes = now ? await notesOf(now.current) : null;
      const body: PatchNotesAnswer = notes ? { kind: 'notes', notes } : { kind: 'none' };
      return json(200, body);
    }
    const answer = await decideBuilds({
      params,
      latest,
      slice: (ugg, championId) => keeper.get<BuildSlice | null>(`builds:${ugg}:${championId}`, KEEP_MS, () => readSlice(ugg, championId)),
    });
    if (answer.status !== 200 || !('kind' in answer.body) || answer.body.kind !== 'found') return json(answer.status, answer.body);
    return json(200, withNotes(answer.body, await notesOf(answer.body.current.ugg)));
  } catch {
    return json(500, { error: "LEAGUEBOT couldn't read its builds right now." });
  }
}
