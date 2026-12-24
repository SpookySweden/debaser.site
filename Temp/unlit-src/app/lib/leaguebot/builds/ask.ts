/**
 * ASK FOR A BUILD (SPEC-leaguebot-builds.md, "The plain-word ask path"; push 4, no model): a question read by the quick
 * matcher (`match.ts`) into tags, lanes and champions, then the builds of this patch's index that carry the most of those
 * tags, most played first. A visitor may take tags off what was read; that search is asked again with the tags alone and
 * never counts against the visitor's limit. The limits are counted in this server's memory only (nothing is stored, no
 * database), by a hashed address. Pure apart from the clock it is handed, so the checks can drive it.
 */

import type { RankId } from '../champion-minutes';
import { LANES, type Lane } from '../types';
import { buildLexicon, matchQuestion, QUESTION_MAX, type Lexicon, type Reading } from './match';
import { EXCLUSIVE, INDEX_RANK, type BuildTag, type TagIndex } from './tags';
import { ANY_TAG_ID } from './vocabulary';

/** The most builds one answer lists. */
export const ASK_LIST_MAX = 12;
/** Questions one visitor may ask in an hour and in a day (SPEC: 20 and 60). Taking tags off is never counted. */
export const ASKS_PER_HOUR = 20;
export const ASKS_PER_DAY = 60;
const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const MAX_VISITORS = 2000;

export type AskBuild = { championId: number; lane: Lane; games: number; wins: number; fits: string[] };
export type AskRead = { tags: BuildTag[]; lanes: Lane[]; champions: number[]; unplaced: string[]; clashed: string[] };
/**
 * Who answered (push 5): the quick matcher, the visitor's own picks, a saved answer, Groq, Cloudflare, or the matcher's
 * best guess when it wasn't sure and no free model answered (none set up, a limit reached, too slow or down).
 */
export type AskBy = 'matcher' | 'picked' | 'saved' | 'groq' | 'cloudflare' | 'guess';
export type AskAnswer =
  | { kind: 'asked'; question: string | null; read: AskRead; sure: boolean; by: AskBy; builds: AskBuild[]; total: number; rank: RankId }
  | { kind: 'not-read' }
  | { kind: 'limit'; per: 'hour' | 'day'; max: number; againAt: string };

const own = (o: object, key: string) => Object.prototype.hasOwnProperty.call(o, key);

/**
 * The builds that fit a reading: in the lanes and champions named (when any), carrying the most of its tags, then most
 * played. With no champion named a build must carry at least one tag; with one named, all of theirs are listed.
 */
export function rankBuilds(index: TagIndex, read: Pick<Reading, 'tags' | 'lanes' | 'champions'>): { builds: AskBuild[]; total: number } {
  if (read.tags.length + read.lanes.length + read.champions.length === 0) return { builds: [], total: 0 };
  const scored: AskBuild[] = [];
  for (const b of index.builds) {
    if (read.lanes.length > 0 && !read.lanes.includes(b.lane)) continue;
    if (read.champions.length > 0 && !read.champions.includes(b.championId)) continue;
    const fits = read.tags.filter((t) => b.tags.includes(t));
    // A champion named is asked for by name: their builds stay listed even without the tags ("sustain items for vayne").
    if (read.tags.length > 0 && fits.length === 0 && read.champions.length === 0) continue;
    scored.push({ championId: b.championId, lane: b.lane, games: b.games, wins: b.wins, fits });
  }
  scored.sort((a, b) => b.fits.length - a.fits.length || b.games - a.games);
  return { builds: scored.slice(0, ASK_LIST_MAX), total: scored.length };
}

function readOut(index: TagIndex, r: Pick<Reading, 'tags' | 'lanes' | 'champions'> & Partial<Pick<Reading, 'unplaced' | 'clashed'>>): AskRead {
  return {
    tags: r.tags.flatMap((id) => (own(index.words, id) ? [{ id, ...index.words[id] }] : [])),
    lanes: r.lanes,
    champions: r.champions,
    unplaced: r.unplaced ?? [],
    clashed: r.clashed ?? [],
  };
}

/** A typed question, answered from the index (the route has already counted it against the visitor). */
export function answerQuestion(question: string, index: TagIndex, lexicon: Lexicon): Extract<AskAnswer, { kind: 'asked' }> {
  const reading = matchQuestion(question, lexicon);
  const { builds, total } = rankBuilds(index, reading);
  return { kind: 'asked', question: question.slice(0, QUESTION_MAX), read: readOut(index, reading), sure: reading.sure, by: 'matcher', builds, total, rank: INDEX_RANK };
}

/** What a free rung (or a saved answer) gave back, before it is checked. */
export type FreeReading = { by: 'saved' | 'groq' | 'cloudflare'; tags: unknown; lanes: unknown };
/** The most tags one free answer may place. */
export const FREE_TAGS_MAX = 8;

/**
 * A free answer checked against this patch's index: only tags the index knows (anything else dropped), of tags that
 * contradict each other the first stands, real lane names only. Nothing usable is null.
 */
export function checkFree(free: Pick<FreeReading, 'tags' | 'lanes'>, index: TagIndex): { tags: string[]; lanes: Lane[]; clashed: string[] } | null {
  const tags: string[] = [];
  const clashed: string[] = [];
  for (const t of Array.isArray(free.tags) ? free.tags : []) {
    if (typeof t !== 'string' || !ANY_TAG_ID.test(t) || !own(index.words, t) || tags.includes(t)) continue;
    const group = EXCLUSIVE.find((g) => g.includes(t));
    if (group && tags.some((x) => group.includes(x))) {
      clashed.push(index.words[t].word.toLowerCase());
      continue;
    }
    if (tags.length < FREE_TAGS_MAX) tags.push(t);
  }
  const lanes = [...new Set(Array.isArray(free.lanes) ? free.lanes : [])].filter((l): l is Lane => (LANES as readonly string[]).includes(l as string));
  return tags.length + lanes.length > 0 ? { tags, lanes, clashed } : null;
}

/**
 * The answer once the free rungs have had their turn (push 5). A sure reading by the matcher stands as it is. Otherwise a
 * free answer replaces the matcher's tags (its lanes join the matcher's, the champions named stay); with none, the
 * matcher's reading is shown as A QUICK GUESS.
 */
export function answerAfterLadder(matched: Extract<AskAnswer, { kind: 'asked' }>, free: FreeReading | null, index: TagIndex): Extract<AskAnswer, { kind: 'asked' }> {
  if (matched.sure || matched.question === null) return matched;
  const checked = free ? checkFree(free, index) : null;
  if (!free || !checked) return { ...matched, by: 'guess' };
  const lanes = [...new Set([...checked.lanes, ...matched.read.lanes])];
  const champions = matched.read.champions;
  const { builds, total } = rankBuilds(index, { tags: checked.tags, lanes, champions });
  return { ...matched, read: readOut(index, { tags: checked.tags, lanes, champions, clashed: checked.clashed }), sure: true, by: free.by, builds, total };
}

/** What a visitor kept of a reading (tags taken off), searched again: only tags in this patch's index, real lanes, champion numbers. */
export function answerPicked(picked: { tags: string[]; lanes: string[]; champions: string[] }, index: TagIndex): Extract<AskAnswer, { kind: 'asked' }> {
  const tags = [...new Set(picked.tags)].filter((t) => ANY_TAG_ID.test(t) && own(index.words, t)).slice(0, 12);
  const lanes = [...new Set(picked.lanes)].filter((l): l is Lane => (LANES as readonly string[]).includes(l));
  const champions = [...new Set(picked.champions.map(Number))].filter((n) => Number.isInteger(n) && n > 0 && n < 10000).slice(0, 5);
  const { builds, total } = rankBuilds(index, { tags, lanes, champions });
  return { kind: 'asked', question: null, read: readOut(index, { tags, lanes, champions }), sure: true, by: 'picked', builds, total, rank: INDEX_RANK };
}

/** The lexicon for a patch's index, its "also" phrases and the champions' names. */
export function lexiconFor(index: TagIndex, also: Record<string, string[]> | null, champions: Record<string, string>): Lexicon {
  return buildLexicon({ words: index.words, also, champions });
}

/** The "also" file's shape: `{ version, tags: { [tag]: [phrases] } }`. */
export function alsoTags(value: unknown): Record<string, string[]> | null {
  const tags = (value as { tags?: unknown } | null)?.tags;
  return tags && typeof tags === 'object' && !Array.isArray(tags) ? (tags as Record<string, string[]>) : null;
}

export type AskLimits = {
  /** Counts one question for this visitor, or says which limit stops it and when it lifts (ISO time). */
  take(visitor: string): { ok: true } | { ok: false; per: 'hour' | 'day'; max: number; againAt: string };
};

/** Each visitor's questions of the last day, in this server's memory only; the oldest visitors are forgotten past MAX_VISITORS. */
export function createAskLimits(now: () => number = Date.now): AskLimits {
  const asked = new Map<string, number[]>();
  return {
    take(visitor) {
      const t = now();
      const day = (asked.get(visitor) ?? []).filter((at) => at > t - DAY);
      const hour = day.filter((at) => at > t - HOUR);
      if (day.length >= ASKS_PER_DAY) return { ok: false, per: 'day', max: ASKS_PER_DAY, againAt: new Date(day[day.length - ASKS_PER_DAY] + DAY).toISOString() };
      if (hour.length >= ASKS_PER_HOUR) return { ok: false, per: 'hour', max: ASKS_PER_HOUR, againAt: new Date(hour[hour.length - ASKS_PER_HOUR] + HOUR).toISOString() };
      day.push(t);
      asked.delete(visitor);
      asked.set(visitor, day);
      while (asked.size > MAX_VISITORS) asked.delete(asked.keys().next().value as string);
      return { ok: true };
    },
  };
}

/** What a limit says on screen, at the visitor's own clock: "20 ASKS AN HOUR: AGAIN AT 14:05". */
export function limitWords(answer: Extract<AskAnswer, { kind: 'limit' }>, clock: (iso: string) => string): string {
  return `${answer.max} ASKS ${answer.per === 'hour' ? 'AN HOUR' : 'A DAY'}: AGAIN AT ${clock(answer.againAt)}. PICKING A CHAMPION OR PRESSING A TAG STILL WORKS.`;
}
