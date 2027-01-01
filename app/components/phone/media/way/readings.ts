import type { BriefRow } from '../../../../lib/web/brief/feeds';
import { readingRowAddresses } from '../../../../lib/web/brief/addresses';
import { coverOf, continueHref } from '../../../../lib/books/reading-places';
import { isReadable, readHref, type BookPlace } from '../../../../lib/books/types';
import type { WebItem } from '../../../../lib/web/types';

/** One thing to read, as its view needs it: small enough to be kept in the browser. Pure. */
export type Reading = {
  id: string;
  kind: 'news' | 'essay' | 'book' | 'paper';
  title: string;
  /** Who wrote it. */
  by?: string;
  /** Who brings it (BBC NEWS). */
  from?: string;
  about?: string;
  pic?: string;
  /** When it came out (an ISO date); a book's is its year. */
  since?: string;
  /** Where it opens: here in the site's reader, or at who brings it. */
  href: string;
  inside: boolean;
};

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const SHORT = 420;
/** (The feeds put a space before a stop, where a link ended.) */
const tidy = (text: string) => text.replace(/\s+([,.;:!?])/g, '$1').replace(/\s+/g, ' ').trim();
/** As one says it: BBC News and The Guardian, not in capitals; a name of three letters or fewer is one. */
export const outletName = (outlet: string): string => outlet.toLowerCase().replace(/[a-z]+/g, (word) => (/^(bbc|npr|dw|pbs)$/.test(word) ? word.toUpperCase() : /^(in|of|the)$/.test(word) ? word : word[0].toUpperCase() + word.slice(1))).replace(/^./, (first) => first.toUpperCase());

/** A row of the site's own reading list. Null for what is to be watched or heard (that lies behind the other doors), or has no address. */
export function ofBrief({ kind, item }: BriefRow): Reading | null {
  if (item.kind !== 'text') return null;
  const { link, thumb } = readingRowAddresses(item);
  if (link === null) return null;
  const from = item.outlet ?? '';
  return {
    id: item.id,
    kind: kind === 'news' || kind === 'tech' ? 'news' : 'essay',
    title: tidy(item.title),
    // (A tech story's "writer" is the address it stands at.)
    ...(item.creator && kind !== 'tech' ? { by: item.creator.replace(/ ET AL\.$/, ' and others') } : {}),
    ...(from !== '' ? { from: outletName(from) } : {}),
    ...(item.description ? { about: tidy(item.description).slice(0, SHORT) } : {}),
    ...(thumb !== null ? { pic: thumb } : {}),
    since: item.publishedAt,
    href: link,
    inside: false,
  };
}

/** A book, or an old newspaper or magazine: both open in the site's own reader. */
export function ofShelf(item: WebItem, kind: 'book' | 'paper'): Reading | null {
  if (!isReadable(item.id)) return null;
  const scan = item.platform === 'internet_archive';
  return {
    id: item.id,
    kind,
    title: kind === 'paper' ? paperName(item.title) : item.title,
    ...(kind === 'book' && item.creator ? { by: item.creator.split(',').slice(0, 2).join(',') } : {}),
    ...(kind === 'book' && item.description && !scan ? { about: item.description } : {}),
    ...(item.thumbnailUrl ? { pic: item.thumbnailUrl } : {}),
    // (A scan a library put up, and a fine edition, wear the day they were put up: no year of the book's.)
    ...(kind === 'paper' || item.platform === 'books' ? { since: item.publishedAt } : {}),
    href: `/m${readHref(item.id)}`,
    inside: true,
  };
}

/** A newspaper's own name, without the shelf marks a library adds: "The New York Times 1927-01-02: Vol 76 Iss 25180". */
export function paperName(title: string): string {
  const name = title
    .replace(/[([]?\b1[89]\d\d[- ](0?[1-9]|1[0-2])([- ]\d{1,2})?\b.*$/, '')
    .replace(/\s*[([].*$/, '')
    .replace(/\s*~\s*1[89]\d\d\b.*$/, '')
    .replace(/\s+v\d+ ?n\d+.*$/i, '')
    .replace(/[\s:;,.~-]+$/, '')
    .trim();
  return name.length < 3 ? title : name;
}

export const yearOf = (reading: Reading): number | null => {
  const year = Number(reading.since?.slice(0, 4));
  // (1000 is how the shelf says: nobody knows.)
  return Number.isInteger(year) && year > 1000 ? year : null;
};
/** "1 January 1927". */
export function wholeDay(iso: string): string {
  const [year, month, day] = iso.slice(0, 10).split('-').map(Number);
  return `${day} ${MONTHS[month - 1]} ${year}`;
}
/** "2 January 1927", or for what came out in a month or a year only that. */
export function dayWords(iso: string): string {
  const [year, month, day] = iso.slice(0, 10).split('-').map(Number);
  return month === 1 && day === 1 ? String(year) : day === 1 ? `${MONTHS[month - 1]} ${year}` : `${day} ${MONTHS[month - 1]} ${year}`;
}

/** Headlines are of hours, not days. */
export function agoWords(iso: string, now: number): string {
  const minutes = Math.floor((now - Date.parse(iso)) / 60000);
  if (!Number.isFinite(minutes) || minutes < 0) return '';
  if (minutes < 60) return minutes < 5 ? 'just now' : `${minutes} minutes ago`;
  const hours = Math.round(minutes / 60);
  return hours < 24 ? `${hours} hour${hours === 1 ? '' : 's'} ago` : hours < 48 ? 'yesterday' : `${Math.round(hours / 24)} days ago`;
}

/** One from each in turn, so that no one of them fills the page. */
export function inTurn<T>(things: readonly T[], whose: (thing: T) => string): T[] {
  const by = new Map<string, T[]>();
  for (const thing of things) by.set(whose(thing), [...(by.get(whose(thing)) ?? []), thing]);
  const lists = [...by.values()];
  const turns: T[] = [];
  for (let n = 0; lists.some((list) => n < list.length); n += 1) for (const list of lists) if (n < list.length) turns.push(list[n]);
  return turns;
}

/** A book or a paper begun, from where the reader keeps its places; what was known of it when it was opened is put to it. */
export function ofPlace(place: BookPlace, opened: readonly Reading[]): Reading & { done: number } {
  const known = opened.find((each) => each.id === place.bookRef || (place.workRef != null && each.id.startsWith(place.workRef)));
  const pic = known?.pic ?? coverOf(place.bookRef) ?? undefined;
  return {
    id: place.bookRef,
    kind: known?.kind ?? 'book',
    title: known?.title ?? (place.title || 'A book of yours'),
    ...(known?.by ? { by: known.by } : {}),
    ...(known?.since ? { since: known.since } : {}),
    ...(pic ? { pic } : {}),
    href: `/m${continueHref(place.bookRef)}`,
    inside: true,
    done: place.progress,
  };
}

/** How near a title comes to what was typed: the name itself, one that begins with it, one that has every word, the rest. */
export function nearness(title: string, words: string): number {
  const low = title.toLowerCase().replace(/^(the|a|an) /, '');
  const asked = words.toLowerCase().replace(/^(the|a|an) /, '').trim();
  return low === asked ? 0 : low.startsWith(asked) ? 1 : asked.split(/\s+/).every((word) => low.includes(word)) ? 2 : 3;
}
