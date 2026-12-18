/**
 * FROM YOUR BROWSING (SPEC-browser-hooked-in.md, stage 4): videos and songs from pages the signed-in person opened in BROWSER, and the
 * pages they kept, as cards for MEDIA and FOR YOU. Suggested to that person only, and only while their switch is on
 * (`readBrowserSuggests`, the same switch UP NEXT hears). Read in their own browser; nothing is written anywhere, no table is new.
 * The reading is browsed-read.ts. Only a link the room itself plays becomes a video or song card (`trayOf`, BROWSER's own reading), so a search or a channel page is not one.
 */
import { keyOf } from '../recommender/engine';
import { mediaPage } from '../watch/up-next-taste';
import { trayOf, type TrayItem } from './media';
import { keptAddress, type SeenPage } from './pages';

export type BrowsedRow = { address: string; title: string; at: number };

export type BrowsedCard = {
  /** FOR YOU's own name for it (`media:<link>`), so NOT FOR ME here and there is one thing. */
  key: string;
  ref: string;
  title: string;
  site: string;
  picture: string | null;
  kind: 'video' | 'music' | 'page';
  why: string;
  at: number;
  /** What BROWSER opens: the kept copy where there is one, else the page. */
  open: string;
  copy: boolean;
  /** What the room is sent, or null when the room does not play it (a kept page that is only a page). */
  item: (TrayItem & { rung: 1 | 2 }) | null;
};

export const BROWSED_MOST = 18;

export type BrowsedRead = { on: boolean; rows: BrowsedRow[]; hidden: ReadonlySet<string> };

/**
 * What the lane is drawn from. A hidden list that could not be read (null) draws no lane at all, as the switch being off does, so
 * nothing the person said NOT FOR ME to comes back for that visit (the coordinator's note C on stage 4: fail closed).
 */
export function laneFrom(browsed: { on: boolean; rows: BrowsedRow[] }, hidden: ReadonlySet<string> | null): BrowsedRead {
  return hidden === null ? { on: false, rows: [], hidden: new Set() } : { ...browsed, hidden };
}

/** `30 NOV`. */
export function dayText(at: number): string {
  return new Date(at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }).replace('.', '').toUpperCase();
}

/** A site's name tacked on a page's title says nothing about the thing. */
const plainTitle = (title: string) => title.replace(/\s+[-|·]\s+(YouTube Music|YouTube|Vimeo|Twitch|SoundCloud|Bandcamp|Dailymotion)\s*$/i, '').trim();

function playable(address: string, title: string, picture?: string | null): (TrayItem & { rung: 1 | 2 }) | null {
  const [item] = trayOf([{ address, title, from: 'link', seconds: null, ...(picture === undefined ? {} : { picture }) }]);
  return item !== undefined && item.rung !== 5 ? item : null;
}

/**
 * The cards, newest first, each thing once: the video and music pages of the history (the hosts UP NEXT hears, and only what the room
 * plays) and the person's own kept pages. `hidden`: FOR YOU's names of what they said NOT FOR ME to.
 */
/** `most`: how many, newest first (the feed and FOR YOU take 18; ORIGIN's search reads them all, by passing Infinity). */
export function browsedCards(rows: readonly BrowsedRow[], kept: readonly SeenPage[], me: string, hidden: ReadonlySet<string>, most: number = BROWSED_MOST): BrowsedCard[] {
  const all: BrowsedCard[] = [];
  for (const row of rows) {
    const format = mediaPage(row.address)?.format ?? null;
    if (format === null) continue;
    const item = playable(row.address, plainTitle(row.title));
    if (item === null) continue;
    all.push({ key: keyOf('media', item.key), ref: item.key, title: item.title, site: item.site, picture: item.picture, kind: format, why: `${format === 'music' ? 'YOU LISTENED TO THIS' : 'YOU WATCHED THIS'} ON ${dayText(row.at)}`, at: row.at, open: row.address, copy: false, item });
  }
  for (const page of kept) {
    if (page.ownerId !== me) continue;
    const item = playable(page.address, page.title, null);
    const ref = item?.key ?? page.address;
    all.push({ key: keyOf('media', ref), ref, title: page.title, site: page.site, picture: page.picture, kind: 'page', why: `YOU KEPT THIS ON ${dayText(page.at)}`, at: page.at, open: page.hasCopy ? keptAddress(page.id) : page.address, copy: page.hasCopy, item });
  }
  const seen = new Set<string>();
  return all
    .sort((a, b) => b.at - a.at)
    .filter((card) => {
      if (seen.has(card.key) || hidden.has(card.key)) return false;
      seen.add(card.key);
      return true;
    })
    .slice(0, most);
}
