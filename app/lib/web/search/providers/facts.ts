/**
 * What each source's own answer says beyond the item (SPEC-search-everything.md, push 4): views, who is watching, downloads,
 * size, picture quality and the maker's icon. Read from the answer already fetched: no extra ask. SEARCH alone shows them
 * (the SEARCH design's default), so they are kept apart from the item and go out only when asked (api/web/search, `details=1`). Kept
 * here, apart from the readers of the items themselves, which still never touch a count. SERVER ONLY.
 */
import type { SourceFacts } from '../../source-facts';
import type { SearchPage } from '../types';

type Raw = Record<string, unknown>;
const record = (value: unknown): Raw => (typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Raw) : {});
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);
const number = (value: unknown): number | undefined => {
  const n = typeof value === 'string' && /^\d{1,15}$/.test(value) ? Number(value) : value;
  return typeof n === 'number' && Number.isSafeInteger(n) && n >= 0 ? n : undefined;
};
/** A YouTube text: `simpleText`, or its runs joined. */
const words = (value: unknown): string => {
  const at = record(value);
  return typeof at.simpleText === 'string' ? at.simpleText : list(at.runs).map((run) => (typeof record(run).text === 'string' ? (record(run).text as string) : '')).join('');
};
const https = (value: unknown): string | undefined => (typeof value === 'string' && value.startsWith('https://') && value.length <= 600 ? value : typeof value === 'string' && value.startsWith('//') && value.length <= 600 ? `https:${value}` : undefined);

/** One source's facts, and where the maker's icon is (SERVER's to fetch: it never goes to the browser). */
export type Found = { facts: SourceFacts; icon?: string };

/** Puts one item's facts on a page, leaving the page as it was when there is nothing to say. */
export function noteFacts(page: Pick<SearchPage, 'facts' | 'icons'>, id: string, found: Found): void {
  if (Object.keys(found.facts).length > 0) (page.facts ??= {})[id] = found.facts;
  if (found.icon !== undefined) (page.icons ??= {})[id] = found.icon;
}

/** An InnerTube `videoRenderer`: the count line ("1,234 views", "1.2M views", "56 watching"), a 4K badge, the channel's icon. */
export function youtubeFacts(renderer: unknown): Found {
  const video = record(renderer);
  const line = words(video.viewCountText) || words(video.shortViewCountText);
  const found = /^([\d,]+|\d+(?:\.\d+)?[KMB])\s+(views?|watching)$/i.exec(line.trim());
  let count: SourceFacts['count'];
  if (found) {
    const mark = /[KMB]$/i.exec(found[1])?.[0].toUpperCase();
    const n = Math.round(Number(found[1].replace(/[,KMB]/gi, '')) * (mark === 'B' ? 1e9 : mark === 'M' ? 1e6 : mark === 'K' ? 1e3 : 1));
    if (Number.isSafeInteger(n)) count = { n, of: /watching/i.test(found[2]) ? 'watching' : 'views' };
  }
  const badge = list(video.badges).map((each) => record(record(each).metadataBadgeRenderer).label).find((label) => label === '4K' || label === '8K' || label === 'HD') as SourceFacts['badge'];
  const thumbs = list(record(record(record(video.channelThumbnailSupportedRenderers).channelThumbnailWithLinkRenderer).thumbnail).thumbnails);
  const icon = https(record(thumbs.at(-1)).url);
  return { facts: { ...(count ? { count } : {}), ...(badge ? { badge } : {}) }, ...(icon ? { icon } : {}) };
}

/** A Sepia video: its views and its channel's (or account's) avatar. */
export function peertubeFacts(video: unknown): Found {
  const doc = record(video);
  const n = number(doc.views);
  const avatars = [...list(record(doc.channel).avatars), ...list(record(doc.account).avatars)].map(record);
  const best = avatars.sort((a, b) => Math.abs((number(a.width) ?? 0) - 64) - Math.abs((number(b.width) ?? 0) - 64))[0];
  const icon = best === undefined ? undefined : (https(best.fileUrl) ?? https(best.url));
  return { facts: n === undefined ? {} : { count: { n, of: 'views' } }, ...(icon ? { icon } : {}) };
}

/** An Internet Archive search row: how often it was downloaded, and how big the item is. */
export function archiveFacts(doc: unknown): Found {
  const row = record(doc);
  const n = number(row.downloads);
  const bytes = number(row.item_size);
  return { facts: { ...(n === undefined ? {} : { count: { n, of: 'downloads' } }), ...(bytes ? { bytes } : {}) } };
}

/** A Commons or Openverse file: its size in dots and in bytes, when given. */
export function fileFacts(width: unknown, height: unknown, bytes: unknown): Found {
  const w = number(width);
  const h = number(height);
  const b = number(bytes);
  return { facts: { ...(w && h ? { width: w, height: h } : {}), ...(b ? { bytes: b } : {}) } };
}

/** A live Twitch channel: who is watching now, and its own picture. */
export function twitchFacts(viewers: number | undefined, avatar: string | undefined): Found {
  const n = number(viewers);
  const icon = https(avatar);
  return { facts: n === undefined ? {} : { count: { n, of: 'watching' } }, ...(icon ? { icon } : {}) };
}
