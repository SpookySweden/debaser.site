import { barredSrcs } from '../audio/barrs';
import { getMusicRepository } from '../audio/repository';
import { readPlays } from '../history/plays';
import type { Play } from '../history/types';
import { readBrowserSuggests } from '../recommender/history';
import { accountHistory, ON_THE_ACCOUNT } from '../seeing/account';
import { rowsFrom } from '../seeing/history';
import { readTabWatches } from './tab-watches';
import { learn, NOTHING_LEARNED, type Browsed, type Learned, type SongSaid, type Tabbed } from './up-next-taste';

/**
 * What the algorithm reads about the signed-in person, in their own browser (SPEC-up-next.md step 7): their play history,
 * and, while their switch is on, BROWSER's history (only video and music sites' pages are heard: `up-next-taste.ts`), and
 * what they played in ordinary tabs (step 8; only while the extension's own switch was on, so none unless they turned it on).
 * Reads only. A read that fails leaves its part out.
 */

/** BROWSER's history as this account keeps it; on the mock site, as this browser keeps it. */
async function browsed(userId: string): Promise<Browsed[]> {
  if (!(await readBrowserSuggests())) return [];
  if (ON_THE_ACCOUNT) return (await accountHistory()) ?? [];
  const kept = window.localStorage.getItem(`debaser-seeing-history-v1:${userId}`);
  return kept === null ? [] : rowsFrom(JSON.parse(kept), Date.now());
}

/** The songs this person hearted and the ones they BARR'd, by title and credit (the shelf is read for the names). */
async function songsSaid(userId: string): Promise<{ liked: SongSaid[]; barred: SongSaid[] }> {
  const repository = getMusicRepository();
  const [likes, shelf] = await Promise.all([repository.listLikes(userId), repository.listTracks()]);
  const liked = new Set(likes.items.map((like) => like.trackId));
  const barred = barredSrcs();
  const said = (track: { title: string; credit: string }) => ({ title: track.title, maker: track.credit });
  return { liked: shelf.filter((track) => liked.has(track.id)).map(said), barred: shelf.filter((track) => barred.has(track.src)).map(said) };
}

/** What the person played in ordinary tabs (step 8), as taste hears it. */
async function inTabs(): Promise<Tabbed[]> {
  return (await readTabWatches()).map((watch) => ({ address: watch.address, title: watch.title, seconds: watch.seconds, length: watch.length, at: Date.parse(watch.lastAt) }));
}

/** `songs`: given by a caller that already holds the shelf (UP NEXT); otherwise read here, so FOR YOU and MEDIA's feed hear likes and BARRs too. */
export async function readLearned(userId: string, songs?: { liked?: readonly SongSaid[]; barred?: readonly SongSaid[] }, plays?: readonly Play[]): Promise<Learned> {
  return (await readLearnedChecked(userId, songs, plays)).learned;
}

/** `readLearned`, and whether any part of it could not be read (that part is left out, as before): FOR YOU never takes an empty answer from a failed read as "nothing to go on". */
export async function readLearnedChecked(userId: string, songs?: { liked?: readonly SongSaid[]; barred?: readonly SongSaid[] }, plays?: readonly Play[]): Promise<{ learned: Learned; failed: boolean }> {
  let failed = false;
  const left = <T,>(part: T) => () => {
    failed = true;
    return part;
  };
  try {
    const [read, pages, said, tabbed] = await Promise.all([
      plays ?? readPlays(300).catch(left([] as Play[])),
      browsed(userId).catch(left([] as Browsed[])),
      songs ?? songsSaid(userId).catch(left({ liked: [], barred: [] })),
      inTabs().catch(left([] as Tabbed[])),
    ]);
    return { learned: learn({ plays: read, browsed: pages, liked: said.liked, barred: said.barred, tabbed, now: Date.now() }), failed };
  } catch {
    return { learned: NOTHING_LEARNED, failed: true };
  }
}
