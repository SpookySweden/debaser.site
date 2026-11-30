import { readPlays } from '../history/plays';
import type { Play } from '../history/types';
import { readBrowserSuggests } from '../recommender/history';
import { accountHistory, ON_THE_ACCOUNT } from '../seeing/account';
import { rowsFrom } from '../seeing/history';
import { learn, NOTHING_LEARNED, type Browsed, type Learned, type SongSaid } from './up-next-taste';

/**
 * What the algorithm reads about the signed-in person, in their own browser (SPEC-up-next.md step 7): their play history,
 * and, while their switch is on, BROWSER's history (only video and music sites' pages are heard: `up-next-taste.ts`).
 * Reads only. A read that fails leaves its part out.
 */

/** BROWSER's history as this account keeps it; on the mock site, as this browser keeps it. */
async function browsed(userId: string): Promise<Browsed[]> {
  if (!(await readBrowserSuggests())) return [];
  if (ON_THE_ACCOUNT) return (await accountHistory()) ?? [];
  const kept = window.localStorage.getItem(`debaser-seeing-history-v1:${userId}`);
  return kept === null ? [] : rowsFrom(JSON.parse(kept), Date.now());
}

export async function readLearned(userId: string, songs: { liked?: readonly SongSaid[]; barred?: readonly SongSaid[] } = {}, plays?: readonly Play[]): Promise<Learned> {
  try {
    const [read, pages] = await Promise.all([plays ?? readPlays(300).catch(() => [] as Play[]), browsed(userId).catch(() => [] as Browsed[])]);
    return learn({ plays: read, browsed: pages, liked: songs.liked, barred: songs.barred, now: Date.now() });
  } catch {
    return NOTHING_LEARNED;
  }
}
