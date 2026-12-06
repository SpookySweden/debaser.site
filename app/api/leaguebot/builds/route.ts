import { readIndex, readLatest, readNotes, readSlice } from '../../../lib/leaguebot/builds/builds-store';
import { withNotes, type PatchNotes, type PatchNotesAnswer } from '../../../lib/leaguebot/builds/patch-notes';
import { tagSearch, withTags, type TagAnswer, type TagIndex } from '../../../lib/leaguebot/builds/tags';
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
 * its build's items and runes (the script's `notes` step: Riot's notes page and Data Dragon's files), and its tags (the
 * script's `index` step: the model's tags and the ones from the numbers). Nothing is asked of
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
const indexOf = (ugg: string) => keeper.get<TagIndex | null>(`builds:index:${ugg}`, KEEP_MS, () => readIndex(ugg));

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
    if (params.has('tag')) {
      const now = await latest();
      const body: TagAnswer = tagSearch(now ? await indexOf(now.current) : null, params.get('tag') ?? '');
      return json(200, body);
    }
    const answer = await decideBuilds({
      params,
      latest,
      slice: (ugg, championId) => keeper.get<BuildSlice | null>(`builds:${ugg}:${championId}`, KEEP_MS, () => readSlice(ugg, championId)),
    });
    if (answer.status !== 200 || !('kind' in answer.body) || answer.body.kind !== 'found') return json(answer.status, answer.body);
    const ugg = answer.body.current.ugg;
    return json(200, withTags(withNotes(answer.body, await notesOf(ugg)), await indexOf(ugg)));
  } catch {
    return json(500, { error: "LEAGUEBOT couldn't read its builds right now." });
  }
}
