'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { searchEverywhere } from '../../../../lib/web/everywhere-client';
import type { WebItem } from '../../../../lib/web/types';
import type { ShelfName, SoundShelf } from '../../../../lib/web/shelf';
import { ofSound, type Sound } from './sounds';
import { ofShelf, type Reading } from './readings';
import { toWatch, type Watch } from './things';

/** A list that grows by pages. What was had before is drawn at once; the newest answer takes its place when it differs. */
type Thing = { id: string; title: string };
export type Listed<T = Watch> = { things: T[]; busy: boolean; failed: string | null; more: (() => void) | null; again: () => void };
type Page<T = Watch> = { things: T[]; next: string | null; failed: string | null };
type Ask<T> = (page: string | null, signal: AbortSignal) => Promise<Page<T>>;

const had = new Map<string, Page<Thing>>();
const FIRST = 'debaser.media.way.first.v1:';
/** The first page of a list is kept for the next visit, so that something good stands there before anybody has answered. */
function firstOf<T>(key: string): Page<T> | null {
  try {
    const raw = JSON.parse(window.localStorage.getItem(FIRST + key) ?? 'null') as Page<Thing> | null;
    return raw !== null && Array.isArray(raw.things) && raw.things.every((each) => typeof each?.id === 'string' && typeof each.title === 'string') ? { things: raw.things as unknown as T[], next: null, failed: null } : null;
  } catch {
    return null;
  }
}
function keepFirst(key: string, page: Page<Thing>) {
  try {
    window.localStorage.setItem(FIRST + key, JSON.stringify({ ...page, things: page.things.slice(0, 20), next: null }));
  } catch {
    // Not kept, then.
  }
}
const once = <T extends Thing>(things: readonly T[]) => [...new Map(things.map((thing) => [thing.id, thing])).values()];

/** `keep`: a list everybody sees first, kept for the next visit (never a search). */
export function useList<T extends Thing = Watch>(key: string | null, ask: Ask<T>, keep = false): Listed<T> {
  const [turn, setTurn] = useState(0);
  const [state, setState] = useState<{ key: string | null; page: Page<T> | null; busy: boolean }>({ key: null, page: null, busy: false });
  const asks = useRef(ask);
  useEffect(() => {
    asks.current = ask;
  });
  const shown = state.key === key ? state : { key, page: key === null ? null : ((had.get(key) as Page<T> | undefined) ?? null), busy: key !== null && !had.has(key) };
  const going = useRef<AbortController | null>(null);

  useEffect(() => {
    if (key === null) return;
    const known = turn === 0 ? had.get(key) : undefined;
    if (known !== undefined) return;
    const controller = new AbortController();
    going.current = controller;
    const before = keep ? firstOf<T>(key) : null;
    // (In a task of its own: the page is drawn first.)
    const soon = window.setTimeout(() => before !== null && !controller.signal.aborted && setState((now) => (now.key === key && now.page !== null ? now : { key, page: before, busy: true })), 0);
    void asks
      .current(null, controller.signal)
      .catch((): Page<T> => ({ things: [], next: null, failed: 'No answer. Is the phone online?' }))
      .then((page) => {
        if (controller.signal.aborted) return;
        const best = page.things.length === 0 && before !== null ? { ...before, failed: page.failed } : page;
        if (page.things.length > 0) {
          had.set(key, page);
          if (keep) keepFirst(key, page);
        }
        setState({ key, page: best, busy: false });
      });
    return () => {
      window.clearTimeout(soon);
      controller.abort();
    };
  }, [key, keep, turn]);

  const next = shown.page?.next ?? null;
  const more = useCallback(() => {
    if (key === null || next === null) return;
    const controller = new AbortController();
    setState((now) => ({ key, page: now.key === key ? now.page : ((had.get(key) as Page<T> | undefined) ?? null), busy: true }));
    void asks
      .current(next, controller.signal)
      .catch((): Page<T> => ({ things: [], next, failed: 'No answer. Touch MORE again.' }))
      .then((page) =>
        setState((now) => {
          if (now.key !== key) return now;
          const all: Page<T> = { things: once([...(now.page?.things ?? []), ...page.things]), next: page.next, failed: page.failed };
          had.set(key, all);
          return { key, page: all, busy: false };
        }),
      );
  }, [key, next]);

  return { things: shown.page?.things ?? [], busy: shown.busy, failed: shown.page?.failed ?? null, more: next === null || shown.busy ? null : more, again: () => setTurn((n) => n + 1) };
}

/** Films or series: TMDB's popular ones, or those of a name (`/api/web/films`, the desktop's own MOVIES and SHOWS). */
export async function askFilms(part: 'movies' | 'shows', words: string, page: string | null, signal: AbortSignal, source: 'tmdb' | 'youtube' | 'archive' = 'tmdb', decade: number | null = null): Promise<Page> {
  const params = new URLSearchParams({ part, source });
  if (words !== '') params.set('q', words);
  if (decade !== null) params.set('decade', String(decade));
  if (page !== null) params.set('page', page);
  const answer = await fetch(`/api/web/films?${params.toString()}`, { credentials: 'omit', signal });
  const body = (await answer.json().catch(() => null)) as { items?: WebItem[]; next?: string | null; problem?: string | null } | null;
  if (!answer.ok || body === null || !Array.isArray(body.items)) throw new Error('no answer');
  return { things: body.items.map(toWatch), next: body.next ?? null, failed: body.items.length === 0 && body.problem ? `The list does not answer now (${body.problem.toLowerCase()}).` : null };
}

async function shelfAnswer(ask: { of: ShelfName; sort?: string; day?: string; decade?: number; q?: string }, page: string | null, signal: AbortSignal): Promise<Page<WebItem>> {
  const params = new URLSearchParams(Object.entries(ask).map(([name, value]) => [name, String(value)]));
  if (page !== null) params.set('page', page);
  const answer = await fetch(`/api/web/shelf?${params.toString()}`, { credentials: 'omit', signal });
  const body = (await answer.json().catch(() => null)) as { items?: WebItem[]; next?: string | null; problem?: string | null } | null;
  if (!answer.ok || body === null || !Array.isArray(body.items)) throw new Error('no answer');
  return { things: body.items, next: body.next ?? null, failed: body.items.length === 0 && body.problem ? 'The library does not answer now.' : null };
}

/** A shelf of books or old papers (`/api/web/shelf`): what stands there before anybody has searched, and old papers by name. */
export async function askShelf(ask: { of: ShelfName; sort?: string; day?: string; decade?: number; q?: string }, kind: 'book' | 'paper', page: string | null, signal: AbortSignal): Promise<Page<Reading>> {
  const answer = await shelfAnswer(ask, page, signal);
  return { ...answer, things: answer.things.map((item) => ofShelf(item, kind)).filter((each): each is Reading => each !== null) };
}

/** What one hears (the same address): by sort, or by words of a name or of who made it. */
export async function askSounds(ask: { of: SoundShelf; sort?: string; q?: string }, page: string | null, signal: AbortSignal): Promise<Page<Sound>> {
  const answer = await shelfAnswer(ask, page, signal);
  return { ...answer, things: answer.things.map((item) => ofSound(item, ask.of)).filter((each): each is Sound => each !== null) };
}

/** Any book by its name or writer (MEDIA's own BOOKS search): works first, library scans after them. */
export async function askBooks(words: string, page: string | null, signal: AbortSignal): Promise<Page<Reading>> {
  const answer = await searchEverywhere(words, page, 'books', null, 'all', { order: 'relevance' }, signal);
  const scan = (item: WebItem) => (item.platform === 'internet_archive' ? 1 : 0);
  const items = answer.items.map((item, at) => ({ item, at })).sort((a, b) => scan(a.item) - scan(b.item) || a.at - b.at).map((each) => each.item);
  return { things: items.map((item) => ofShelf(item, 'book')).filter((each): each is Reading => each !== null), next: answer.nextCursor, failed: items.length === 0 && answer.problems.length > 0 ? 'The library does not answer now.' : null };
}

/** Videos by words from the places named, one after another in turn, as they answer best. */
export async function askVideos(words: string, places: readonly ('youtube' | 'peertube' | 'internet_archive')[], page: string | null, signal: AbortSignal): Promise<Page> {
  const cursors = page === null ? null : (JSON.parse(page) as Record<string, string | null>);
  const asked = places.filter((place) => cursors === null || cursors[place]);
  const answers = await Promise.all(asked.map((place) => searchEverywhere(words, cursors?.[place] ?? null, place, '', 'video', undefined, signal).catch(() => null)));
  const rows = answers.map((answer) => (answer?.items ?? []).filter((item) => item.kind === 'video').map(toWatch));
  const things: Watch[] = [];
  for (let n = 0; rows.some((list) => n < list.length); n += 1) for (const list of rows) if (list[n] !== undefined) things.push(list[n]);
  const next = Object.fromEntries(asked.map((place, index) => [place, answers[index]?.nextCursor ?? null]));
  const all = answers.every((answer) => answer === null);
  return { things, next: Object.values(next).some((each) => each !== null) ? JSON.stringify(next) : null, failed: all ? 'No answer. Is the phone online?' : null };
}
