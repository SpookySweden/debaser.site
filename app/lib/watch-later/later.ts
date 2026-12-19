import { isCid } from '../books/ipfs';
import { STANDARD_EBOOKS_PATH } from '../books/standard-ebooks';
import type { LaterRow } from '../history/visits/visits-core';
import type { SiteRule } from '../history/visits/types';
import { neverBroughtIn, siteOfAddress, siteUnder, visitAddress } from '../history/visits/visit-address';
import { recognizeLink, youtubeId } from '../watch/links';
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
function kindOf(item: Pick<WebItem, 'kind' | 'platform'>): LaterKind {
  if (item.kind === 'video') return 'video';
  if (item.kind === 'audio') return item.platform === 'podcast' ? 'podcast' : 'music';
  if (item.kind === 'text') return BOOKS.includes(item.platform) || item.platform === 'internet_archive' ? 'book' : 'article';
  return 'other';
}

/** A MEDIA card as the line that is kept: `link` and `picture` are the card's own checked addresses (`rowAddresses`). */
export function thingOfItem(item: WebItem, link: string | null, picture: string | null | undefined, now: number): LaterThing | null {
  const address = laterAddress(link);
  if (address === null) return null;
  return fit({ address, source: item.platform, kind: kindOf(item), title: item.title, maker: item.creator ?? '', picture: picture ?? null, seconds: item.durationSeconds ?? null, addedAt: now, gone: false });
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

/** Newest saved first; two at the same moment keep one order. */
export const newestFirst = (a: LaterThing, b: LaterThing): number => b.addedAt - a.addedAt || (a.address < b.address ? -1 : 1);

/** Whether HISTORY was told to FORGET this address's site: then nothing of it is taken, by hand either. */
export const isForgotten = (address: string, rules: readonly SiteRule[]): boolean => rules.some((rule) => rule.rule === 'forget' && siteUnder(siteOfAddress(address), rule.site));

/* --- the mock site's copy, kept by the same rules as the table ------------------------------------ */

/** The lines that show: a line taken out is only a marker. */
export function thingsOf(rows: readonly LaterRow[]): LaterThing[] {
  return rows
    .filter((row) => !row.removed)
    .map((row) => fit({ address: row.address, source: row.source ?? 'youtube', kind: (row.kind ?? 'video') as LaterKind, title: row.title ?? '', maker: row.maker ?? '', picture: row.picture ?? null, seconds: row.seconds ?? null, addedAt: row.addedAt, gone: row.gone === true }))
    .sort(newestFirst);
}

/**
 * A save by hand. It brings back a line once taken out (only the import may not), and it asks nothing about PAUSE: PAUSE stops
 * HISTORY writing things down by itself, and this is a press.
 */
export function savedInto(rows: readonly LaterRow[], thing: LaterThing, rules: readonly SiteRule[]): { rows: LaterRow[]; as: SavedAs } {
  if (isForgotten(thing.address, rules)) return { rows: [...rows], as: 'forgotten' };
  const others = rows.filter((row) => row.address !== thing.address);
  if (others.length >= MOST_LATER) return { rows: [...rows], as: 'full' };
  return { rows: [...others, { ...fit(thing), gone: false, removed: false }], as: 'saved' };
}

/** Taken out: an empty marker stays, so reading YouTube's list again never brings it back. */
export const takenFrom = (rows: readonly LaterRow[], address: string): LaterRow[] => rows.map((row) => (row.address === address ? { address: row.address, addedAt: row.addedAt, source: row.source, kind: row.kind, removed: true } : row));

/** What YouTube said a brought-in line is called, or that it is gone. */
export type Words = { title: string; maker: string } | 'gone';
export const namedIn = (rows: readonly LaterRow[], address: string, words: Words): LaterRow[] =>
  rows.map((row) => (row.address !== address || row.removed ? row : words === 'gone' ? { ...row, gone: true } : { ...row, title: squash(words.title, 300), maker: squash(words.maker, 100) }));
