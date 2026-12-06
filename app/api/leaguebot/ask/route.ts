import { createHash, randomBytes } from 'node:crypto';
import path from 'node:path';
import { alsoTags, answerAfterLadder, answerPicked, answerQuestion, createAskLimits, lexiconFor, type AskAnswer } from '../../../lib/leaguebot/builds/ask';
import { buildsDir, readAlso, readIndex, readLatest } from '../../../lib/leaguebot/builds/builds-store';
import { cloudflareRung, createAsksCache, createFreeDay, createLadder, groqRung } from '../../../lib/leaguebot/builds/free-rungs';
import { QUESTION_MAX } from '../../../lib/leaguebot/builds/match';
import type { TagIndex } from '../../../lib/leaguebot/builds/tags';
import type { BuildsLatest } from '../../../lib/leaguebot/builds/ugg-overview';
import { json, keeper, visitorOf } from '../../../lib/leaguebot/route-helpers';
import { readChampionNames } from '../../../lib/leaguebot/sources/champion-names';

/**
 * ASK FOR A BUILD (SPEC-leaguebot-builds.md, "The plain-word ask path"; push 4, the matcher; push 5, the free rungs):
 *
 *   GET /api/leaguebot/ask?q=tanky ap top                          ->  AskAnswer (counted: 20 an hour, 60 a day)
 *   GET /api/leaguebot/ask?tags=tanky,magic-damage&lanes=TOP        ->  AskAnswer (tags taken off a reading; never counted)
 *
 * The question is read on this server by the quick matcher against this patch's tag index, the tags' "also" phrases and
 * the champions' names; the answer is real builds from the index. Only a question the matcher isn't sure of goes on, to
 * the saved answers and then the free models (`free-rungs.ts`): the question's words only, never who asked. The limits are counted in this server's memory by an address
 * hashed with a salt that changes each day: nothing is stored, and a limit answers in words with when it lifts.
 */

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const KEEP_MS = 10 * 60 * 1000;
const NAMES_MS = 24 * 60 * 60 * 1000;
const limits = createAskLimits();
let salt = { day: '', value: '' };
// The site's own keys, from site.env on SERVER (never NEXT_PUBLIC_, never sent to the browser). Missing: those rungs are skipped.
const ladder = createLadder({
  rungs: [groqRung(process.env.GROQ_API_KEY), cloudflareRung(process.env.CLOUDFLARE_ACCOUNT_ID, process.env.CLOUDFLARE_AI_TOKEN)],
  cache: createAsksCache(path.join(buildsDir(), 'asks.json')),
  day: createFreeDay(path.join(buildsDir(), 'free-day.json')),
});

function hashed(address: string): string {
  const day = new Date().toISOString().slice(0, 10);
  if (salt.day !== day) salt = { day, value: randomBytes(16).toString('hex') };
  return createHash('sha256').update(`${salt.value}:${address}`).digest('hex');
}

const latest = () => keeper.get<BuildsLatest | null>('builds:latest', KEEP_MS, () => readLatest());
const indexOf = (ugg: string) => keeper.get<TagIndex | null>(`builds:index:${ugg}`, KEEP_MS, () => readIndex(ugg));
const also = () => keeper.get<Record<string, string[]> | null>('builds:also', KEEP_MS, async () => alsoTags(await readAlso()));
// A failed read is never kept; until it works, names just aren't matched.
const names = () => keeper.get<Record<string, string>>('ask:names', NAMES_MS, () => readChampionNames()).catch(() => ({}));

const list = (raw: string | null) => (raw ?? '').split(',').map((s) => s.trim()).filter(Boolean).slice(0, 12);

export async function GET(request: Request): Promise<Response> {
  try {
    const params = new URL(request.url).searchParams;
    const question = params.get('q');
    if (question !== null && (question.trim() === '' || question.length > QUESTION_MAX)) return json(400, { error: `ASK takes a question of 1 to ${QUESTION_MAX} characters.` });
    if (question === null && !params.has('tags') && !params.has('lanes') && !params.has('champions')) return json(400, { error: 'ASK needs a question.' });
    if (question !== null) {
      const room = limits.take(hashed(visitorOf(request)));
      if (!room.ok) {
        const body: AskAnswer = { kind: 'limit', per: room.per, max: room.max, againAt: room.againAt };
        return json(200, body);
      }
    }
    const now = await latest();
    const index = now ? await indexOf(now.current) : null;
    if (!index) return json(200, { kind: 'not-read' } satisfies AskAnswer);
    if (question === null) return json(200, answerPicked({ tags: list(params.get('tags')), lanes: list(params.get('lanes')), champions: list(params.get('champions')) }, index));
    const lexicon = await keeper.get(`ask:lexicon:${index.ugg}:${index.built}`, KEEP_MS, async () => lexiconFor(index, await also(), await names()));
    const matched = answerQuestion(question, index, lexicon);
    if (matched.sure) return json(200, matched);
    // Not sure: the saved answers, then the free models (push 5). Only the question goes to them, never who asked.
    const free = await ladder.ask(question, { index, lexicon, read: matched.read }).catch(() => null);
    return json(200, answerAfterLadder(matched, free, index));
  } catch {
    return json(500, { error: "LEAGUEBOT couldn't read its builds right now." });
  }
}
