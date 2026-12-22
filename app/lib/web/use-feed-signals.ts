'use client';

import { useEffect, useMemo, useState } from 'react';
import { getMusicRepository } from '../audio/repository';
import { subscribeBroughtChanges } from '../history/visits/suggest';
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
import { getWebRepository, type WebRepository } from './repository';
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
 * row removed since then can stay for the visit it was kept for. Only a whole answer is kept: signals with a part that
 * timed out are not, nor a stream read that missed a page; a stream read cut off by its time limit is kept marked not
 * whole and read again behind it, with a longer limit, on the next visit.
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
/** The one-read pool's words are asked this many ids at a time, side by side (an address of about 6 KB each). */
const POOL_WORDS_CHUNK = 100;

/** A kept copy older than this is not used (it is read afresh, and kept again). */
export const KEPT_FOR_MS = 6 * 60 * 60_000;
/** A kept copy younger than this is not read again behind it (MEDIA warmed it moments ago, R1130-64 step 3). */
export const KEPT_FRESH_MS = 10 * 60_000;
export const POOL_KEPT = 'media.pool';
export const SIGNALS_KEPT = 'media.signals';
const KEPT_VERSION = 1;
/** The pool is kept as `{ rows, whole }`: `whole` false (cut off by the time limit) is read again behind it every visit. */
const POOL_KEPT_VERSION = 2;
export type KeptPool = { rows: WebStreamItem[]; whole: boolean };
/** A read behind a kept copy, which nobody waits for, may take this long before it stops where it got to. */
const BEHIND_LIMIT_MS = 60_000;
/** ...and each of its pages this long (a slow connection still keeps the pool for the next visit). */
const BEHIND_PAGE_MS = 15_000;

/** The copy kept under that name for whoever this browser's session is now, if it is younger than KEPT_FOR_MS: with its age. */
async function keptFor<T>(name: string, usable: (data: T) => boolean, version = KEPT_VERSION): Promise<{ data: T; age: number } | null> {
  const account = keptSessionAccount();
  if (account === null) return null;
  const kept = await readKept<T>(account, name, version);
  if (kept === null) return null;
  const age = Date.now() - Date.parse(kept.at);
  return Number.isFinite(age) && age >= 0 && age < KEPT_FOR_MS && usable(kept.data) ? { data: kept.data, age } : null;
}

/** A read that takes too long, or fails, gives `fallback` (and calls `missed`, so a partial answer is never kept). */
function within<T>(read: Promise<T>, fallback: T, missed?: () => void, ms = LIMIT_MS): Promise<T> {
  let settled = false;
  const miss = (): T => {
    if (!settled) missed?.();
    settled = true;
    return fallback;
  };
  return Promise.race([
    read.then(
      (value) => {
        settled = true;
        return value;
      },
      () => miss(),
    ),
    // The plain timer, not window's: the pool read now goes on after an await (R1130-64 A), past a test's fake window.
    new Promise<T>((resolve) => setTimeout(() => resolve(settled ? fallback : miss()), ms)),
  ]);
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
  return (await readSignalsNoted(userId, roomIds)).signals;
}

/** The signals, and whether every part answered (`whole`): a part that timed out or failed reads as empty. */
async function readSignalsNoted(userId: string | null, roomIds: readonly string[]): Promise<{ signals: FeedPeopleSignals; whole: boolean }> {
  let whole = true;
  const missed = () => {
    whole = false;
  };
  if (userId === null) {
    // A visitor: public picks only, without names (the store answers ANON).
    const picks = await within(getRecommendationStore().feed(300), [], missed);
    return { signals: { ...NO_PEOPLE_SIGNALS, picks }, whole };
  }
  const [letters, recommendations, queued, closeness, picks, presetWords, learned] = await Promise.all([
    within(readLetters(userId), [], missed),
    within(readRecommendations(), { sent: [], recommended: [] }, missed),
    within(readQueued(roomIds), [], missed),
    within(readCloseness(userId), [], missed),
    within(getRecommendationStore().feed(300), [], missed),
    within(readPresetWords(), [], missed),
    within(readFeedLearned(userId), undefined, missed),
  ]);
  return { signals: { letters, recommended: recommendations.recommended, sent: recommendations.sent, queued, closeness, picks, presetWords, learned }, whole };
}

/**
 * Reads the signals afresh and keeps them for the next visit (writeKept refuses unless that account is signed in now). Only
 * a whole answer is kept: a part that timed out would otherwise read as empty for the next six hours.
 */
export async function readAndKeepSignals(userId: string | null, roomIds: readonly string[]): Promise<FeedPeopleSignals> {
  const { signals, whole } = await readSignalsNoted(userId, roomIds);
  if (whole) void writeKept(keptAccountOf(userId), SIGNALS_KEPT, KEPT_VERSION, signals);
  return signals;
}

/**
 * The person's shared signals: null until read, empty at once for a visitor. `roomIds`: the rooms their history says they
 * joined (null while the history is unread). A copy kept for this account answers first and is held for the visit.
 */
export function useFeedSignals(on: boolean, userId: string | null, signedOut: boolean, roomIds: readonly string[] | null): FeedPeopleSignals | null {
  const [signals, setSignals] = useState<FeedPeopleSignals | null>(null);
  const [freshDone, setFreshDone] = useState(false);
  // What was learned, read again because what may be learned from changed: it replaces the one held for the visit.
  const [relearned, setRelearned] = useState<{ userId: string; learned: FeedSignals['learned'] } | null>(null);
  useEffect(() => {
    // Listened for even while the feed is behind a search or a filter: the change must hold when the feed comes back.
    if (userId === null) return;
    let live = true;
    let asked = 0;
    const off = subscribeBroughtChanges(() => {
      const mine = ++asked;
      void readFeedLearned(userId)
        .catch(() => undefined)
        .then((learned) => {
          if (live && mine === asked) setRelearned({ userId, learned });
        });
    });
    return () => {
      live = false;
      off();
    };
  }, [userId]);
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
  return useMemo(() => (signals === null || relearned === null || relearned.userId !== userId ? signals : { ...signals, learned: relearned.learned }), [signals, relearned, userId]);
}

/**
 * The whole saved stream (up to `POOL_MAX` rows) with Claude's words, read now: page after page through the same `listItems`
 * the stream uses (so Shorts are left out and copies are folded as everywhere); each page's words are asked as it comes.
 * `failed`: a page failed, or nothing came. `missed`: a page timed out or failed and read as empty, or `going` stopped it (never
 * kept). `whole`: every page came, to the last one or to `POOL_MAX`. `going` false, or `limitMs` passing, stops it between
 * pages.
 */
export async function readStreamPool(
  going: () => boolean = () => true,
  limitMs = POOL_LIMIT_MS,
  pageMs = LIMIT_MS,
  repository: WebRepository = getWebRepository(),
): Promise<{ rows: WebStreamItem[]; failed: boolean; missed: boolean; whole: boolean }> {
  const rows: WebStreamItem[] = [];
  const wordReads: Promise<void>[] = [];
  let cursor: string | null = null;
  let failed = false;
  let missedPage = false;
  // The whole read has a limit too: past it the feed weighs the pages it has, so the first screen never waits for ever.
  const deadline = Date.now() + limitMs;
  // One read first (R1130-64 A, pool-read.ts): the whole stream at once, its words in a few reads side by side. Measured from
  // SERVER on the live site (344 rows): 4.5 s page after page, 1.2 s this way. A refusal (more than POOL_MAX rows, or any
  // failure, a repository without it included) falls back to the pages below; one that runs out of time is missed, as a page
  // past its limit is.
  let oneFailed = false;
  const one = await within(
    Promise.resolve().then(() => repository.listPool(POOL_MAX)).catch(() => {
      oneFailed = true;
      return null;
    }),
    null,
    () => {
      missedPage = true;
    },
    limitMs,
  );
  if (one !== null || !oneFailed) {
    rows.push(...(one ?? []));
    const chunks: WebStreamItem[][] = [];
    for (let at = 0; at < rows.length; at += POOL_WORDS_CHUNK) chunks.push(rows.slice(at, at + POOL_WORDS_CHUNK));
    // A failed words read leaves those rows without words, as a page's does.
    const words = await within(
      Promise.all(chunks.map((chunk) => repository.itemWords(chunk.map((item) => item.id)).catch(() => new Map<string, string[]>()))),
      null,
      () => {
        missedPage = true;
      },
      pageMs,
    );
    // Words that did not come in time would leave the kept rows without them: such a read is not kept either.
    if (words !== null) for (let i = 0; i < rows.length; i += 1) rows[i] = { ...rows[i], pickWords: words[Math.floor(i / POOL_WORDS_CHUNK)].get(rows[i].id) ?? rows[i].pickWords };
    const whole = !missedPage && rows.length > 0;
    return { rows, failed: rows.length === 0, missed: missedPage, whole };
  }
  try {
    do {
      const page: { items: WebStreamItem[]; nextCursor: string | null } = await within(
        repository.listItems({ cursor, limit: MAX_PAGE_SIZE }),
        { items: [], nextCursor: null },
        () => {
          missedPage = true;
        },
        pageMs,
      );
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
    // Words that did not come in time would leave the kept rows without them: such a read is not kept either.
    await within(
      Promise.all(wordReads),
      [],
      () => {
        missedPage = true;
      },
      pageMs,
    );
  } catch {
    // A failed page keeps what came before it: the feed weighs what it has.
    failed = true;
  }
  // Stopped because the visit left: what came is not the pool a read would give, so it counts as missed (not kept).
  if (cursor !== null && rows.length < POOL_MAX && !going()) missedPage = true;
  const whole = !failed && !missedPage && rows.length > 0 && (cursor === null || rows.length >= POOL_MAX);
  return { rows, failed: failed || rows.length === 0, missed: missedPage, whole };
}

/**
 * Reads the whole stream afresh and keeps it for the next visit, under whoever is signed in now. A read that missed a page
 * is not kept (the next visit would rank a pool with a hole in it); one cut off by the time limit is kept marked not whole,
 * as the feed drew with it, and the next visit reads it again behind it.
 */
export async function readAndKeepPool(
  going: () => boolean = () => true,
  limitMs = POOL_LIMIT_MS,
  pageMs = LIMIT_MS,
): Promise<{ rows: WebStreamItem[]; failed: boolean; missed: boolean; whole: boolean }> {
  const account = keptSessionAccount();
  const read = await readStreamPool(going, limitMs, pageMs);
  if (account !== null && !read.failed && !read.missed) {
    void writeKept<KeptPool>(account, POOL_KEPT, POOL_KEPT_VERSION, { rows: read.rows, whole: read.whole });
  }
  return read;
}

/** The pool kept for whoever this browser's session is now, with its age, or null. */
export function keptPool(): Promise<{ data: KeptPool; age: number } | null> {
  return keptFor<KeptPool>(POOL_KEPT, (data) => data !== null && typeof data === 'object' && Array.isArray(data.rows) && data.rows.length > 0, POOL_KEPT_VERSION);
}

/** Whether a kept pool should be read again behind it: cut off last time, or not kept minutes ago. */
export const poolWantsRead = (kept: { data: KeptPool; age: number } | null): boolean => kept === null || !kept.data.whole || kept.age >= KEPT_FRESH_MS;

/** The read behind a kept copy (or MEDIA's warm-up): nobody waits on it, so it has the longer limit. */
type PoolRead = { rows: WebStreamItem[]; failed: boolean; missed: boolean; whole: boolean };
/** The read behind in flight in this tab, if any: MEDIA opened meanwhile (by a press, not a reload) waits for it. */
let behindRead: Promise<PoolRead> | null = null;
export function readAndKeepPoolBehind(): Promise<PoolRead> {
  behindRead ??= readAndKeepPool(() => true, BEHIND_LIMIT_MS, BEHIND_PAGE_MS).finally(() => {
    behindRead = null;
  });
  return behindRead;
}

/** The read behind already under way, if it answers within the first screen's own limit; else null (MEDIA reads itself). */
async function behindReadInTime(): Promise<PoolRead | null> {
  const running = behindRead;
  if (running === null) return null;
  const late = new Promise<null>((resolve) => window.setTimeout(() => resolve(null), POOL_LIMIT_MS));
  const read = await Promise.race([running.catch(() => null), late]);
  return read !== null && !read.failed ? read : null;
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
      const kept = failedAt === null ? await keptPool() : null;
      if (!live) return;
      if (kept !== null) {
        setPool(kept.data.rows);
        // Kept again for the next visit, unless it was kept whole minutes ago; this visit holds what it drew with.
        if (poolWantsRead(kept)) void readAndKeepPoolBehind();
        return;
      }
      // MEDIA pressed while the warm-up (step 3) is still reading: its read, started earlier, answers first.
      const warming = failedAt === null ? await behindReadInTime() : null;
      if (!live) return;
      if (warming !== null) {
        setPool(warming.rows);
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
