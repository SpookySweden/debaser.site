'use client';

import { useEffect, useState } from 'react';
import { getMusicRepository } from '../audio/repository';
import { keptAccountOf, keptSessionAccount, readKept, writeKept } from '../kept/kept';
import { getLettersRepository } from '../letters/repository';
import { getRecommendationsRepository } from '../recommendations/repository';
import { getSupabaseBrowserClient } from '../supabase/client';
import { getPresetStore, withPreset } from '../tag-station/presets';
import { EMPTY_RECIPE } from '../tag-station/recipe';
import { WATCH_DATA_SOURCE } from '../watch/repository';
import { readLearned } from '../watch/up-next-learned';
import { feedLean, thumbLessons } from '../watch/up-next-taste';
import { readThumbs } from '../watch/up-next-thumbs';
import type { FeedSignals } from './feed-profile';
import type { Person } from './feed-rank';
import { getRecommendationStore, type RecommendedPick } from './recommendations';
import { MAX_PAGE_SIZE } from './paging';
import { getWebRepository } from './repository';
import type { WebItem } from './types';
import type { WebStreamItem } from './dedupe';

/**
 * What MEDIA's default feed, version 2, reads besides what the page already has (SPEC-media-feed-v2.md): the whole saved
 * stream once a visit, and the person's openly shared signals. Every read is one the person may already make elsewhere on
 * the site (their letters, recommendations sent to and by them, VANITY's closeness, the queues of rooms they joined), through
 * the existing stores, so the mock and Supabase sites both answer. Each read has a short time limit; one that fails or is
 * slow leaves its signal out for this visit. Nothing here is sent anywhere.
 *
 * KEPT (R1130-64; Luke, 2026-11-30: "Store history locally and have it cached ready for quick results before someone
 * clicks media"): the whole stream and the signals as last read are kept in this browser, per account or `guest`
 * (app/lib/kept/kept.ts: only the account signed in may write, a sign-out forgets them). A copy younger than KEPT_FOR_MS
 * answers at once and is held for the visit, as the one answer always was, so nothing on screen reshuffles; the fresh read
 * still runs and keeps itself for the next visit. A row saved, or a site saved, since then joins on the visit after; a
 * row removed since then can stay for the visit it was kept for.
 */

/** Things a person filed or shared: a MEDIA row's id and the title it was filed with. */
export type FiledThing = { ref: string; title: string };
export type FeedPeopleSignals = {
  letters: readonly FiledThing[];
  recommended: readonly FiledThing[];
  /** Sent to this person in a recommendation, newest first, with who sent it. */
  sent: readonly (FiledThing & { people: readonly Person[] })[];
  /** Queued in rooms this person joined: by anyone (their titles teach), and who queued it. */
  queued: readonly (FiledThing & { by: string | null })[];
  closeness: readonly { id: string; closeness: number }[];
  /** People's public picks (an item id and who), as MEDIA's RECOMMENDED reads them: ANON to a visitor. */
  picks: readonly RecommendedPick[];
  /** The active DISCOVER preset's words (the ones it must or may have). */
  presetWords: readonly string[];
  /** What their plays, BROWSER pages and thumbs teach (SPEC-up-next.md step 7). */
  learned?: FeedSignals['learned'];
};

async function readFeedLearned(userId: string): Promise<FeedSignals['learned']> {
  const [learned, thumbs] = await Promise.all([readLearned(userId), readThumbs().catch(() => [])]);
  const out = new Set([...learned.seen, ...thumbs.filter((thumb) => !thumb.up).map((thumb) => thumb.ref)]);
  return { lean: feedLean([...learned.lessons, ...thumbLessons(thumbs)]), out };
}

export const NO_PEOPLE_SIGNALS: FeedPeopleSignals = { letters: [], recommended: [], sent: [], queued: [], closeness: [], picks: [], presetWords: [] };

const LIMIT_MS = 3000;
/** The whole saved stream's read, page after page: past this the feed weighs the pages it has. */
const POOL_LIMIT_MS = 6000;
/** How many letters and recommendations are opened for their things: the newest. */
const NEWEST = 8;
/** The most saved rows the feed weighs (SPEC-media-feed-v2.md, "The candidates"). */
export const POOL_MAX = 1000;

/** A kept copy older than this is not used (it is read afresh, and kept again). */
export const KEPT_FOR_MS = 6 * 60 * 60_000;
/** A kept copy younger than this is not read again behind it (MEDIA warmed it moments ago, R1130-64 step 3). */
export const KEPT_FRESH_MS = 10 * 60_000;
export const POOL_KEPT = 'media.pool';
export const SIGNALS_KEPT = 'media.signals';
const KEPT_VERSION = 1;

/** The copy kept under that name for whoever this browser's session is now, if it is younger than KEPT_FOR_MS: with its age. */
async function keptFor<T>(name: string, usable: (data: T) => boolean): Promise<{ data: T; age: number } | null> {
  const account = keptSessionAccount();
  if (account === null) return null;
  const kept = await readKept<T>(account, name, KEPT_VERSION);
  if (kept === null) return null;
  const age = Date.now() - Date.parse(kept.at);
  return Number.isFinite(age) && age >= 0 && age < KEPT_FOR_MS && usable(kept.data) ? { data: kept.data, age } : null;
}

/** A read that takes too long, or fails, gives `fallback`. */
function within<T>(read: Promise<T>, fallback: T): Promise<T> {
  return Promise.race([read.catch(() => fallback), new Promise<T>((resolve) => window.setTimeout(() => resolve(fallback), LIMIT_MS))]);
}

/** MEDIA rows among a letter's or a recommendation's things. */
const mediaThings = (things: readonly { kind: string; ref: string; title: string }[]): FiledThing[] =>
  things.filter((thing) => thing.kind === 'web').map((thing) => ({ ref: thing.ref, title: thing.title }));

async function readLetters(userId: string): Promise<FiledThing[]> {
  const repository = getLettersRepository();
  const letters = (await repository.listOf(userId)).slice(0, NEWEST);
  const items = await Promise.all(letters.map((letter) => repository.items(letter.id).catch(() => [])));
  return items.flatMap(mediaThings);
}

async function readRecommendations(): Promise<{ sent: FeedPeopleSignals['sent']; recommended: FiledThing[] }> {
  const repository = getRecommendationsRepository();
  const [forMe, mine, oldKey] = await Promise.all([
    repository.list('for_me').catch(() => []),
    repository.list('sent').catch(() => []),
    getRecommendationStore()
      .mine()
      .catch((): string[] => []),
  ]);
  const sent = await Promise.all(
    forMe.slice(0, NEWEST).map(async (rec) => {
      const things = mediaThings(await repository.items(rec.id).catch(() => []));
      const people: Person[] = rec.sender ? [{ id: rec.sender, name: rec.senderName ?? '' }] : [];
      return things.map((thing) => ({ ...thing, people }));
    }),
  );
  const own = await Promise.all(mine.slice(0, NEWEST).map(async (rec) => mediaThings(await repository.items(rec.id).catch(() => []))));
  return { sent: sent.flat(), recommended: [...own.flat(), ...oldKey.map((ref) => ({ ref, title: '' }))] };
}

/** The queues of rooms this person joined (the room refs their history keeps). Members may read them; others get nothing. */
async function readQueued(roomIds: readonly string[]): Promise<FeedPeopleSignals['queued']> {
  if (roomIds.length === 0 || WATCH_DATA_SOURCE !== 'supabase') return [];
  const db = getSupabaseBrowserClient();
  if (db === null) return [];
  const { data, error } = await db
    .from('watch_queue')
    .select('web_ref, source_title, added_by')
    .in('room_id', roomIds.slice(0, 20))
    .not('web_ref', 'is', null)
    .order('added_at', { ascending: false })
    .limit(200);
  if (error || !data) return [];
  return (data as { web_ref: string | null; source_title: string | null; added_by: string | null }[])
    .filter((row) => typeof row.web_ref === 'string' && row.web_ref.includes(':'))
    .map((row) => ({ ref: String(row.web_ref), title: String(row.source_title ?? '').slice(0, 200), by: row.added_by }));
}

async function readPresetWords(): Promise<string[]> {
  const active = (await getPresetStore().list()).find((preset) => preset.active);
  if (active === undefined) return [];
  const recipe = withPreset(EMPTY_RECIPE, active.settings);
  return [...recipe.must, ...recipe.any];
}

async function readCloseness(userId: string): Promise<FeedPeopleSignals['closeness']> {
  const rows = await getMusicRepository().forYou(userId);
  const best = new Map<string, number>();
  for (const row of rows) if (row.personId !== userId) best.set(row.personId, Math.max(best.get(row.personId) ?? 0, row.closeness));
  return [...best].map(([id, closeness]) => ({ id, closeness }));
}

/** The person's shared signals, read now: public picks only for a visitor (nothing about them is read). */
export async function readPeopleSignals(userId: string | null, roomIds: readonly string[]): Promise<FeedPeopleSignals> {
  if (userId === null) {
    // A visitor: public picks only, without names (the store answers ANON).
    const picks = await within(getRecommendationStore().feed(300), []);
    return { ...NO_PEOPLE_SIGNALS, picks };
  }
  const [letters, recommendations, queued, closeness, picks, presetWords, learned] = await Promise.all([
    within(readLetters(userId), []),
    within(readRecommendations(), { sent: [], recommended: [] }),
    within(readQueued(roomIds), []),
    within(readCloseness(userId), []),
    within(getRecommendationStore().feed(300), []),
    within(readPresetWords(), []),
    within(readFeedLearned(userId), undefined),
  ]);
  return { letters, recommended: recommendations.recommended, sent: recommendations.sent, queued, closeness, picks, presetWords, learned };
}

/** Reads the signals afresh and keeps them for the next visit (writeKept refuses unless that account is signed in now). */
export async function readAndKeepSignals(userId: string | null, roomIds: readonly string[]): Promise<FeedPeopleSignals> {
  const signals = await readPeopleSignals(userId, roomIds);
  void writeKept(keptAccountOf(userId), SIGNALS_KEPT, KEPT_VERSION, signals);
  return signals;
}

/**
 * The person's shared signals: null until read, empty at once for a visitor. `roomIds`: the rooms their history says they
 * joined (null while the history is unread). A copy kept for this account answers first and is held for the visit.
 */
export function useFeedSignals(on: boolean, userId: string | null, signedOut: boolean, roomIds: readonly string[] | null): FeedPeopleSignals | null {
  const [signals, setSignals] = useState<FeedPeopleSignals | null>(null);
  const [freshDone, setFreshDone] = useState(false);
  const rooms = roomIds === null ? null : roomIds.join(',');
  // The kept copy, before the sign-in state or the history are read: it is whoever the stored session names now.
  useEffect(() => {
    if (!on) return;
    let live = true;
    void keptFor<FeedPeopleSignals>(SIGNALS_KEPT, (data) => data !== null && typeof data === 'object' && Array.isArray(data.picks)).then((kept) => {
      if (live && kept !== null) setSignals((current) => current ?? kept.data);
    });
    return () => {
      live = false;
    };
  }, [on]);
  useEffect(() => {
    if (!on || freshDone) return;
    if (!signedOut && (userId === null || rooms === null)) return;
    let live = true;
    void readAndKeepSignals(signedOut ? null : userId, rooms === null || rooms === '' ? [] : rooms.split(',')).then((fresh) => {
      if (!live) return;
      setSignals((current) => current ?? fresh);
      setFreshDone(true);
    });
    return () => {
      live = false;
    };
  }, [on, userId, signedOut, rooms, freshDone]);
  return signals;
}

/**
 * The whole saved stream (up to `POOL_MAX` rows) with Claude's words, read now: page after page through the same `listItems`
 * the stream uses (so Shorts are left out and copies are folded as everywhere); each page's words are asked as it comes.
 * `failed`: a page failed, or nothing came. `going` false stops it between pages.
 */
export async function readStreamPool(going: () => boolean = () => true): Promise<{ rows: WebStreamItem[]; failed: boolean }> {
  const repository = getWebRepository();
  const rows: WebStreamItem[] = [];
  const wordReads: Promise<void>[] = [];
  let cursor: string | null = null;
  let failed = false;
  // The whole read has a limit too: past it the feed weighs the pages it has, so the first screen never waits for ever.
  const deadline = Date.now() + POOL_LIMIT_MS;
  try {
    do {
      const page: { items: WebStreamItem[]; nextCursor: string | null } = await within(repository.listItems({ cursor, limit: MAX_PAGE_SIZE }), { items: [], nextCursor: null });
      const start = rows.length;
      rows.push(...page.items);
      const ids = page.items.map((item) => item.id);
      wordReads.push(
        repository
          .itemWords(ids)
          .then((words) => {
            for (let i = start; i < start + ids.length; i += 1) rows[i] = { ...rows[i], pickWords: words.get(rows[i].id) ?? rows[i].pickWords };
          })
          .catch(() => undefined),
      );
      cursor = page.nextCursor;
    } while (cursor !== null && rows.length < POOL_MAX && going() && Date.now() < deadline);
    await within(Promise.all(wordReads), []);
  } catch {
    // A failed page keeps what came before it: the feed weighs what it has.
    failed = true;
  }
  return { rows, failed: failed || rows.length === 0 };
}

/** Reads the whole stream afresh and keeps it for the next visit, under whoever is signed in now (a whole read only). */
export async function readAndKeepPool(going: () => boolean = () => true): Promise<{ rows: WebStreamItem[]; failed: boolean }> {
  const account = keptSessionAccount();
  const read = await readStreamPool(going);
  if (account !== null && !read.failed) void writeKept(account, POOL_KEPT, KEPT_VERSION, read.rows);
  return read;
}

/**
 * The whole saved stream, once a visit: the ranker weighs every saved row, not just the newest page (SPEC-media-feed-v2.md,
 * fix 2). A copy kept in this browser answers at once and is held for the visit (read again behind it unless it is only
 * minutes old); with none, the read as it always was.
 */
export function useStreamPool(on: boolean, retry: number): readonly WebStreamItem[] | null {
  const [pool, setPool] = useState<readonly WebStreamItem[] | null>(null);
  /** The `retry` value a read came back empty after failing at: a new value (the stream answered after all) reads again. */
  const [failedAt, setFailedAt] = useState<number | null>(null);
  useEffect(() => {
    if (!on) return;
    if (pool !== null && failedAt !== null && failedAt !== retry) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setFailedAt(null);
      setPool(null);
      return;
    }
    if (pool !== null) return;
    let live = true;
    void (async () => {
      const kept = failedAt === null ? await keptFor<WebStreamItem[]>(POOL_KEPT, (data) => Array.isArray(data) && data.length > 0) : null;
      if (!live) return;
      if (kept !== null) {
        setPool(kept.data);
        // Kept again for the next visit, unless it was kept minutes ago; this visit holds what it drew with.
        if (kept.age >= KEPT_FRESH_MS) void readAndKeepPool();
        return;
      }
      const { rows, failed } = await readAndKeepPool(() => live);
      if (!live) return;
      setFailedAt(failed ? retry : null);
      setPool(rows);
    })();
    return () => {
      live = false;
    };
  }, [on, pool, failedAt, retry]);
  return pool;
}

/** A pool row by id, for resolving what a letter or a recommendation names. */
export function poolIndex(pool: readonly WebItem[]): ReadonlyMap<string, WebItem> {
  return new Map(pool.map((item) => [item.id, item]));
}
