import type { PlaylistItem } from '../audio/library';
import { youtubeIdOf } from '../watch/links';
import type { WatchLink } from '../watch/types';
import { versionLink } from './import-draft';
import { fallbackNote } from './versions-view';

/**
 * BEST PLAYS, the FALLBACK (SPEC-playlist-versions.md push 2, R1206-06; Luke, 2026-12-06: "the best version of the
 * playlist play by default uninterupted"). When a playlist is played or queued, the versions SAVE kept for each of its
 * imported songs are remembered here, for this visit only. When the version playing can't play (YouTube's refusals,
 * a file that won't load), the room asks `nextVersion` and plays the next best in its place.
 *
 * - Never the same version twice in one visit: a version that failed is remembered as failed until the page closes.
 * - At most `FALLBACK_TRIES` versions are tried in its place for a song.
 * - Nothing is saved: the playlist keeps its pick. The owner's row says WON'T PLAY (`wontPlay`), with FIND ANOTHER.
 * - A song with no kept versions isn't here, and the room moves on as it always did.
 *
 * Module state, as the windows keep theirs: nothing here draws the page again.
 */

export const FALLBACK_TRIES = 4;

type Song = {
  /** The song's real title, for the bar's note. */
  title: string;
  /** The pick, then its versions best first. */
  order: { key: string; link: WatchLink }[];
  /** The playlist item's track id (the owner's row marks it WON'T PLAY). */
  trackId: string;
  tries: number;
};

/** Every version's key (the pick's too) to its song. */
const songs = new Map<string, Song>();
/** The versions that failed this visit. */
const failed = new Set<string>();
/** The playlist items whose pick failed this visit. */
const wont = new Set<string>();
const listeners = new Set<() => void>();
let version = 0;

/** A link's key: a YouTube video by its id (the address may be written several ways), anything else by its address. */
export function versionKey(link: Pick<WatchLink, 'url' | 'kind'>): string {
  const video = youtubeIdOf(link as WatchLink);
  return video !== null ? `youtube:${video}` : link.url;
}

/** PLAY, QUEUE and TRY on a playlist: its imported songs' versions are remembered for this visit. */
export function rememberVersions(items: readonly PlaylistItem[]): void {
  for (const item of items) {
    if (item.link === undefined || item.alts === undefined || item.alts.length === 0) continue;
    const order = [{ key: versionKey(item.link), link: item.link }];
    for (const alt of [...item.alts].sort((a, b) => b.score - a.score)) {
      const link = versionLink(alt);
      if (link === null) continue;
      const key = versionKey(link);
      if (!order.some((one) => one.key === key)) order.push({ key, link });
    }
    if (order.length < 2) continue;
    const kept = songs.get(order[0].key);
    const song: Song = { title: item.from?.title || item.link.title, order, trackId: item.trackId, tries: kept?.tries ?? 0 };
    for (const one of order) songs.set(one.key, song);
  }
}

/**
 * `link` won't play: the next best version of its song not yet failed this visit, with the bar's note; null when it
 * has no versions here, none left, or `FALLBACK_TRIES` are used up. Called again for a version already marked failed
 * (two windows told of one failure) it hands back the same next version and counts no new try.
 */
export function nextVersion(link: Pick<WatchLink, 'url' | 'kind'>): { link: WatchLink; note: string } | null {
  const key = versionKey(link);
  const song = songs.get(key);
  if (song === undefined) return null;
  const again = failed.has(key);
  if (!again) {
    failed.add(key);
    if (song.order[0].key === key && !wont.has(song.trackId)) {
      wont.add(song.trackId);
      tell();
    }
  }
  if (!again && song.tries >= FALLBACK_TRIES) return null;
  const next = song.order.find((one) => !failed.has(one.key));
  if (next === undefined) return null;
  if (!again) song.tries += 1;
  return { link: next.link, note: fallbackNote(song.title) };
}

/** Whether this playlist item's pick failed this visit (the owner's row says WON'T PLAY). */
export function wontPlay(trackId: string): boolean {
  return wont.has(trackId);
}

export function subscribeToVersions(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Changes whenever a pick is marked WON'T PLAY (for `useSyncExternalStore`). */
export function versionsState(): number {
  return version;
}

function tell(): void {
  version += 1;
  for (const listener of listeners) listener();
}

/** For a check: a fresh visit. */
export function forgetVersions(): void {
  songs.clear();
  failed.clear();
  wont.clear();
  tell();
}
