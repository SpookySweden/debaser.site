import { isCid } from '../books/ipfs';
import { STANDARD_EBOOKS_PATH } from '../books/standard-ebooks';
import type { LaterRow } from '../history/visits/visits-core';
import type { SiteRule } from '../history/visits/types';
import { neverBroughtIn, siteOfAddress, siteUnder, visitAddress } from '../history/visits/visit-address';
import { recognizeLink, youtubeId } from '../watch/links';
import type { WatchLink } from '../watch/types';
import type { WebStreamItem } from '../web/dedupe';
import type { WebItem } from '../web/types';
import { buildUrl, isSafeIdentifier } from '../web/urls';

/**
 * WATCH LATER (SPEC-bring-your-history.md, step 2): the rules, pure, so the mock site and the account keep the same thing and a
 * check can hold them. What a MEDIA card becomes when it is saved, and how a saved line becomes a MEDIA card again, so the list is
 * drawn, played and queued by the cards MEDIA already has.
 *
 * A line is known by its address. YouTube's is always the plain watch address, the one the Takeout import writes, so a video saved
 * by hand and the same video brought in from YouTube are one line.
 */

export type LaterKind = 'video' | 'music' | 'book' | 'article' | 'podcast' | 'other';

export type LaterThing = {
  address: string;
  /** The MEDIA source it came from (`WebPlatform`), or `youtube` for a line brought in. */
  source: string;
  kind: LaterKind;
  /** Empty for a line brought in: the Takeout file holds no titles (youtube-words.ts reads them). */
  title: string;
  maker: string;
  picture: string | null;
  seconds: number | null;
  addedAt: number;
  /** YouTube says it has no such video (its oEmbed's 404: taken down, or never there). Private or kept off other sites is not gone. */
  gone: boolean;
  /** When it was watched to nine tenths or to its end, or marked DONE by hand; null while it is still to watch. It is kept 30 days after. */
  doneAt: number | null;
};

/** What a save by hand came to. */
export type SavedAs = 'saved' | 'forgotten' | 'full';

/** The database's own cap (`watch_later_cap`), markers included. */
export const MOST_LATER = 10_000;

const KINDS: readonly LaterKind[] = ['video', 'music', 'book', 'article', 'podcast', 'other'];
const squash = (text: unknown, max: number): string => (typeof text === 'string' ? text.replace(/\s+/g, ' ').trim().slice(0, max).trim() : '');

/** The address a thing is kept under, or null when it may not be kept (nothing to open, a sign-in or bank page, not https). */
export function laterAddress(link: string | null | undefined): string | null {
  if (!link) return null;
  const known = recognizeLink(link);
  const address = visitAddress(known.ok && known.link.kind === 'youtube' ? known.link.url : link);
  return address !== null && address.startsWith('https://') && !neverBroughtIn(address) ? address : null;
}

const BOOKS: readonly string[] = ['books', 'ipfs', 'standard_ebooks', 'anna'];
function kindOf(item: Pick<LaterSubject, 'kind' | 'platform'>): LaterKind {
  if (item.kind === 'video') return 'video';
  if (item.kind === 'audio') return item.platform === 'podcast' ? 'podcast' : 'music';
  if (item.kind === 'text') return BOOKS.includes(item.platform) || item.platform === 'internet_archive' ? 'book' : 'article';
  return 'other';
}

/** What a MEDIA card must say for its WATCH LATER key: a HISTORY line or a bar has the same few words, so the one key serves all. */
export type LaterSubject = Pick<WebItem, 'kind' | 'platform' | 'title' | 'creator' | 'durationSeconds'>;

/** A MEDIA card as the line that is kept: `link` and `picture` are the card's own checked addresses (`rowAddresses`). */
export function thingOfItem(item: LaterSubject, link: string | null, picture: string | null | undefined, now: number): LaterThing | null {
  const address = laterAddress(link);
  if (address === null) return null;
  return fit({ address, source: item.platform, kind: kindOf(item), title: item.title, maker: item.creator ?? '', picture: picture ?? null, seconds: item.durationSeconds ?? null, addedAt: now, gone: false, doneAt: null });
}

/** Cut to what the table takes (migration 20261217161318), so a long title is shortened and never refused. */
export function fit(thing: LaterThing): LaterThing {
  const seconds = thing.seconds === null ? null : Math.round(thing.seconds);
  return {
    ...thing,
    source: squash(thing.source, 40) || 'other',
    kind: KINDS.includes(thing.kind) ? thing.kind : 'other',
    title: squash(thing.title, 300),
    maker: squash(thing.maker, 100),
    picture: thing.picture !== null && thing.picture.startsWith('https://') && thing.picture.length <= 600 ? thing.picture : null,
    seconds: seconds !== null && seconds >= 1 && seconds <= 360_000 ? seconds : null,
  };
}

/** The YouTube video a line is, or null. */
export function youtubeOf(address: string): string | null {
  try {
    return youtubeId(new URL(address));
  } catch {
    return null;
  }
}

/** What a line is called until its real name is known. */
export function nameOf(thing: LaterThing): string {
  if (thing.title !== '') return thing.title;
  const video = youtubeOf(thing.address);
  if (thing.gone) return 'A VIDEO YOUTUBE NO LONGER SHOWS';
  return video !== null ? `YOUTUBE ${video}` : siteOfAddress(thing.address).toUpperCase();
}

type Made = Pick<WebItem, 'platform' | 'externalId' | 'kind' | 'url'> & { embedUrl?: string; picture?: string };

/** Which MEDIA thing an address is, for the sources whose id stands in their address. Every address is made again from the id, never reused. */
function madeFrom(thing: LaterThing): Made | null {
  let url: URL;
  try {
    url = new URL(thing.address);
  } catch {
    return null;
  }
  const video = youtubeId(url);
  if (video !== null) {
    // MEDIA's own rows take no id that starts with - or _ (hosts.ts): such a video is the list's plain card instead.
    if (!/^[A-Za-z0-9]/.test(video)) return null;
    return { platform: 'youtube', externalId: video, kind: 'video', url: buildUrl('youtu.be', [video]), embedUrl: buildUrl('www.youtube-nocookie.com', ['embed', video]), picture: buildUrl('i.ytimg.com', ['vi', video, 'hqdefault.jpg']) };
  }
  const parts = url.pathname.split('/').filter((part) => part !== '');
  const last = parts[parts.length - 1] ?? '';
  if (url.hostname === 'vimeo.com' && parts.length === 1 && /^[1-9][0-9]{0,11}$/.test(last)) {
    return { platform: 'vimeo', externalId: last, kind: 'video', url: thing.address, embedUrl: buildUrl('player.vimeo.com', ['video', last]) };
  }
  if (url.hostname === 'archive.org' && parts.length === 2 && parts[0] === 'details' && isSafeIdentifier(last)) {
    const kind = thing.kind === 'video' ? 'video' : thing.kind === 'music' || thing.kind === 'podcast' ? 'audio' : thing.kind === 'book' ? 'text' : null;
    return kind === null ? null : { platform: 'internet_archive', externalId: last, kind, url: thing.address, embedUrl: buildUrl('archive.org', ['embed', last]), picture: buildUrl('archive.org', ['services', 'img', last]) };
  }
  if (thing.source === 'peertube' && parts.length === 3 && parts[0] === 'videos' && parts[1] === 'watch' && isSafeIdentifier(last)) {
    return { platform: 'peertube', externalId: last, kind: 'video', url: thing.address, embedUrl: buildUrl(url.hostname, ['videos', 'embed', last]) };
  }
  if (url.hostname === 'openverse.org' && parts.length === 2 && parts[0] === 'audio' && isSafeIdentifier(last)) {
    return { platform: 'openverse', externalId: last, kind: 'audio', url: thing.address };
  }
  if (url.hostname === 'openlibrary.org' && parts.length === 2 && parts[0] === 'works' && /^OL[1-9][0-9]{0,11}W$/.test(last)) {
    return { platform: 'books', externalId: last, kind: 'text', url: thing.address };
  }
  if (thing.source === 'ipfs' && parts.length === 2 && parts[0] === 'ipfs' && isCid(last)) {
    return { platform: 'ipfs', externalId: last, kind: 'text', url: thing.address };
  }
  const ebook = url.hostname === 'standardebooks.org' && parts[0] === 'ebooks' ? parts.slice(1).join('/') : '';
  if (STANDARD_EBOOKS_PATH.test(ebook)) return { platform: 'standard_ebooks', externalId: ebook.replace(/\//g, '_'), kind: 'text', url: thing.address };
  return null;
}

/**
 * A line as the MEDIA card it was, or null when MEDIA has no card for it (the list then draws its own plain card, with PLAY where
 * your room can play it and OPEN where it can't). It carries no date: when a thing was made is not kept, and nothing is made up.
 */
export function itemOfThing(thing: LaterThing): WebStreamItem | null {
  if (thing.gone) return null;
  const made = madeFrom(thing);
  if (made === null) return null;
  const picture = thing.picture ?? made.picture;
  return {
    id: `${made.platform}:${made.externalId}`,
    platform: made.platform,
    externalId: made.externalId,
    kind: made.kind,
    url: made.url,
    canonicalUrl: made.url,
    title: nameOf(thing),
    ...(thing.maker === '' ? {} : { creator: thing.maker }),
    ...(picture === undefined ? {} : { thumbnailUrl: picture }),
    ...(made.embedUrl === undefined ? {} : { embedUrl: made.embedUrl }),
    ...(thing.seconds === null ? {} : { durationSeconds: thing.seconds }),
    publishedAt: '',
    fetchedAt: '',
    alsoOn: [],
  };
}

/** What your room can play of an address: a video or a channel, its saved name on it. Null for a gone line, a picture or a page. */
export function roomLinkOf(thing: LaterThing): WatchLink | null {
  if (thing.gone) return null;
  const verdict = recognizeLink(thing.address);
  return verdict.ok && verdict.link.kind !== 'picture' ? { ...verdict.link, title: nameOf(thing) } : null;
}

/** Newest saved first; two at the same moment keep one order. */
export const newestFirst = (a: LaterThing, b: LaterThing): number => b.addedAt - a.addedAt || (a.address < b.address ? -1 : 1);

/** Whether HISTORY was told to FORGET this address's site: then nothing of it is taken, by hand either. */
export const isForgotten = (address: string, rules: readonly SiteRule[]): boolean => rules.some((rule) => rule.rule === 'forget' && siteUnder(siteOfAddress(address), rule.site));

/* --- the mock site's copy, kept by the same rules as the table ------------------------------------ */

/** How long a DONE line stays on the list (the database's nightly job takes it out then: migration 20261217161318). */
export const DONE_KEPT_DAYS = 30;
const DAY_MS = 86_400_000;

/** The lines that show: a line taken out is only a marker, and a DONE line shows for its 30 days. */
export function thingsOf(rows: readonly LaterRow[], now: number = Date.now()): LaterThing[] {
  return rows
    .filter((row) => !row.removed && !(typeof row.doneAt === 'number' && now - row.doneAt > DONE_KEPT_DAYS * DAY_MS))
    .map((row) => fit({ address: row.address, source: row.source ?? 'youtube', kind: (row.kind ?? 'video') as LaterKind, title: row.title ?? '', maker: row.maker ?? '', picture: row.picture ?? null, seconds: row.seconds ?? null, addedAt: row.addedAt, gone: row.gone === true, doneAt: typeof row.doneAt === 'number' ? row.doneAt : null }))
    .sort(newestFirst);
}

/** Still to watch: the list's top part. */
export const toWatch = (things: readonly LaterThing[]): LaterThing[] => things.filter((thing) => thing.doneAt === null);

/** Watched: the DONE part, the one finished last first. */
export const watched = (things: readonly LaterThing[]): LaterThing[] => things.filter((thing) => thing.doneAt !== null).sort((a, b) => (b.doneAt ?? 0) - (a.doneAt ?? 0) || (a.address < b.address ? -1 : 1));

/** The whole of a video, or nine tenths of it: that is watched. A player that never says how long it is cannot say it, and says nothing. */
export const WATCHED_FRACTION = 0.9;
export function isWatched(seconds: number, duration: number): boolean {
  return Number.isFinite(seconds) && Number.isFinite(duration) && duration > 0 && seconds >= duration * WATCHED_FRACTION;
}

/** DONE, kept (an empty marker or a line already done stays as it is: the first time it was watched is the date). */
export const doneIn = (rows: readonly LaterRow[], address: string, at: number): LaterRow[] => rows.map((row) => (row.address === address && !row.removed && typeof row.doneAt !== 'number' ? { ...row, doneAt: at } : row));

/** Back on the list: it was marked DONE by mistake, or is to be watched again. */
export const notDoneIn = (rows: readonly LaterRow[], address: string): LaterRow[] => rows.map((row) => (row.address === address && !row.removed ? { ...row, doneAt: null } : row));

/**
 * A save by hand. It brings back a line once taken out (only the import may not), and it asks nothing about PAUSE: PAUSE stops
 * HISTORY writing things down by itself, and this is a press.
 */
export function savedInto(rows: readonly LaterRow[], thing: LaterThing, rules: readonly SiteRule[]): { rows: LaterRow[]; as: SavedAs } {
  if (isForgotten(thing.address, rules)) return { rows: [...rows], as: 'forgotten' };
  const others = rows.filter((row) => row.address !== thing.address);
  if (others.length >= MOST_LATER) return { rows: [...rows], as: 'full' };
  return { rows: [...others, { ...fit(thing), gone: false, doneAt: null, removed: false }], as: 'saved' };
}

/** Taken out: an empty marker stays, so reading YouTube's list again never brings it back. */
export const takenFrom = (rows: readonly LaterRow[], address: string): LaterRow[] => rows.map((row) => (row.address === address ? { address: row.address, addedAt: row.addedAt, source: row.source, kind: row.kind, removed: true } : row));

/** What YouTube said a brought-in line is called, or that it is gone. */
export type Words = { title: string; maker: string } | 'gone';
export const namedIn = (rows: readonly LaterRow[], address: string, words: Words): LaterRow[] =>
  rows.map((row) => (row.address !== address || row.removed ? row : words === 'gone' ? { ...row, gone: true } : { ...row, title: squash(words.title, 300), maker: squash(words.maker, 100) }));
