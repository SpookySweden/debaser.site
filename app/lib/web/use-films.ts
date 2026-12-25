'use client';

/*
 * One source's rows for MOVIES or SHOWS (films.ts): the first page when the part or the words change, more on MORE.
 * Each source is its own hook, so each shows the moment it answers and a broken one touches nothing else. JELLYFIN also
 * reads the titles friends' list-file servers have saved (the repository, so the mock site has them too).
 */
import { useCallback, useEffect, useState } from 'react';
import { FILM_FIRST, FILM_MORE, isPosterUrl, titleHolds, type FilmProblem, type FilmSourceId, type FilmsAnswer } from './films';
import type { FilmPart } from './media-parts';
import { getWebRepository } from './repository';
import type { WebItem } from './types';

/** How many saved server titles are read to choose from. */
const SAVED_MAX = 500;

export type FilmList = {
  items: WebItem[];
  /** By item id: an Archive or YouTube title's film poster, where Wikidata knows the film. */
  posters: Readonly<Record<string, string>>;
  /** How many of them are drawn. */
  drawn: number;
  loading: boolean;
  problem: FilmProblem | null;
  silent: string[];
  searchOnly: string[];
  /** There is more to show, here or on the source's next page. */
  more: boolean;
  showMore: () => void;
  retry: () => void;
};

type State = { key: string; items: WebItem[]; posters: Record<string, string>; next: string | null; drawn: number; loading: boolean; problem: FilmProblem | null; silent: string[]; searchOnly: string[] };

const emptyState = (key: string): State => ({ key, items: [], posters: {}, next: null, drawn: FILM_FIRST, loading: true, problem: null, silent: [], searchOnly: [] });
/** Only TMDB's own picture addresses are drawn. */
const postersOf = (value: unknown): Record<string, string> => Object.fromEntries(Object.entries(typeof value === 'object' && value !== null ? value : {}).filter((entry): entry is [string, string] => isPosterUrl(entry[1])));

const PROBLEMS: readonly FilmProblem[] = ['NO ANSWER', 'NOT SET UP', 'DAILY LIMIT REACHED', 'KEY REFUSED', 'COULD NOT READ'];
const names = (value: unknown): string[] => (Array.isArray(value) ? value.filter((name): name is string => typeof name === 'string') : []);

async function ask(source: FilmSourceId, part: FilmPart, words: string, page: string | null, signal: AbortSignal): Promise<FilmsAnswer> {
  const params = new URLSearchParams({ part, source });
  if (words !== '') params.set('q', words);
  if (page !== null) params.set('page', page);
  const response = await fetch(`/api/web/films?${params.toString()}`, { credentials: 'omit', signal });
  const body = (await response.json().catch(() => null)) as Record<string, unknown> | null;
  if (!response.ok || body === null || !Array.isArray(body.items)) throw new Error('no answer');
  return {
    items: (body.items as unknown[]).filter((item): item is WebItem => typeof item === 'object' && item !== null && typeof (item as WebItem).id === 'string' && typeof (item as WebItem).title === 'string'),
    next: typeof body.next === 'string' ? body.next : null,
    problem: PROBLEMS.includes(body.problem as FilmProblem) ? (body.problem as FilmProblem) : null,
    silent: names(body.silent),
    searchOnly: names(body.searchOnly),
    posters: postersOf(body.posters),
  };
}

/** The saved titles of list-file servers that fit: films for MOVIES, shows for SHOWS, holding the words. None on a failure. */
async function savedTitles(part: FilmPart, words: string): Promise<WebItem[]> {
  const rows = await getWebRepository()
    .serverTitles(SAVED_MAX)
    .catch((): WebItem[] => []);
  return rows.filter((item) => item.media?.type === (part === 'movies' ? 'movie' : 'tv') && titleHolds(item.title, words));
}

/** Each id once, the first kept. */
const once = (items: readonly WebItem[]) => [...new Map(items.map((item) => [item.id, item])).values()];

export function useFilms(source: FilmSourceId, part: FilmPart, words: string): FilmList {
  const [turn, setTurn] = useState(0);
  const key = `${part}|${turn}|${words}`;
  const [held, setHeld] = useState<State>(() => emptyState(key));
  // A new part or new words draw as loading at once, never the last search's rows.
  const state = held.key === key ? held : emptyState(key);
  /** The page MORE has asked for and not yet had. */
  const [wanted, setWanted] = useState<{ key: string; page: string } | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const saved = source === 'jellyfin' ? savedTitles(part, words) : Promise.resolve([] as WebItem[]);
    void Promise.all([saved, ask(source, part, words, null, controller.signal).catch((): FilmsAnswer => ({ items: [], next: null, problem: 'NO ANSWER' }))]).then(([rows, answer]) => {
      if (controller.signal.aborted) return;
      setHeld({ ...emptyState(key), items: once([...rows, ...answer.items]), posters: answer.posters ?? {}, next: answer.next, loading: false, problem: answer.problem, silent: answer.silent ?? [], searchOnly: answer.searchOnly ?? [] });
    });
    return () => controller.abort();
  }, [key, source, part, words]);

  useEffect(() => {
    if (wanted === null || wanted.key !== key) return;
    const controller = new AbortController();
    void ask(source, part, words, wanted.page, controller.signal)
      .catch((): FilmsAnswer => ({ items: [], next: wanted.page, problem: 'NO ANSWER' }))
      .then((answer) => {
        if (controller.signal.aborted) return;
        setWanted(null);
        setHeld((current) => (current.key === key ? { ...current, items: once([...current.items, ...answer.items]), posters: { ...current.posters, ...answer.posters }, next: answer.next, loading: false, problem: answer.problem } : current));
      });
    return () => controller.abort();
  }, [wanted, key, source, part, words]);

  const showMore = useCallback(() => {
    setHeld((current) => (current.key === key ? { ...current, drawn: current.drawn + FILM_MORE, loading: current.drawn + FILM_MORE > current.items.length && current.next !== null } : current));
    if (state.drawn + FILM_MORE > state.items.length && state.next !== null) setWanted({ key, page: state.next });
  }, [key, state.drawn, state.items.length, state.next]);

  return {
    items: state.items,
    posters: state.posters,
    drawn: state.drawn,
    loading: state.loading,
    problem: state.problem,
    silent: state.silent,
    searchOnly: state.searchOnly,
    more: state.items.length > state.drawn || state.next !== null,
    showMore,
    retry: () => setTurn((n) => n + 1),
  };
}
