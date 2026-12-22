import type { FeedLane } from './feed-rank';

/**
 * MEDIA's SHELVES view (MEDIA redesign piece 5; Luke, 2026-12-16: "a more netflix style theme for the media view, with all of the
 * same features that make it so accessable"): the ranked feed as it already stands (use-ranked-feed.ts), laid out as one big pick
 * on top and named rows under it. Nothing is asked of any site for it and nothing is ranked again: the rows keep the ranker's
 * order and its why-lines. Pure, so scripts/check-media-shelves.cjs holds it.
 *
 * - Every card stands once on the page: the big picks are not repeated in a row (two copies of one card would share its
 *   player and its ids).
 * - A row per ranker lane (PICKED FOR YOU, ON NOW, NEW NEAR WHAT YOU LIKE, FROM YOUR YOUTUBE, FROM PEOPLE HERE, READING), the
 *   two BROWSER rows (FROM YOUR BROWSING, KEPT IN BROWSER) when there is something, then one row per kind for what a lane row
 *   could not hold.
 * - First visit or signed out (DESIGN.md page states; Luke's answer 16, "NEW HERE shelves YES"): with nothing personal to go on
 *   the first row is NEW HERE, never PICKED FOR YOU.
 */

/** What the plan reads of one entry of the folded feed (feed-fold.ts `Folded`): a ranked row, or one of BROWSER's cards. */
export type ShelfInput =
  | { kind: 'feed'; row: { lane: FeedLane; why: string; item: { id: string; kind: string; thumbnailUrl?: string | null } } }
  | { kind: 'browsed' }
  | { kind: 'kept' };

export type ShelfId = 'you' | 'new-here' | 'live' | 'new' | 'youtube' | 'people' | 'reading' | 'browsed' | 'kept' | `kind-${string}`;

export type Shelf<E> = {
  id: ShelfId;
  title: string;
  /** The quiet line under the title: why these are here, in plain words. */
  why: string;
  entries: E[];
  /** What SEE ALL types into the search box, for a row a search can show whole. */
  seeAll?: string;
};

export type ShelfPlan<E> = {
  /** The big pick's turns (NEXT PICK), best first. */
  picks: E[];
  shelves: Shelf<E>[];
  /** Nothing personal to go on: NEW HERE instead of PICKED FOR YOU. */
  personal: boolean;
};

/** How many big picks NEXT PICK goes through. */
export const PICKS_MAX = 5;
/** How many cards a lane's row holds; the rest go to the rows by kind. */
export const LANE_MAX = 12;
/** The ranker's why for a row picked with nothing to go on (feed-rank.ts, `cold`). */
export const COLD_WHY = 'PICKED FOR TODAY';

const LANE_ORDER: readonly ShelfId[] = ['you', 'new-here', 'live', 'new', 'youtube', 'people', 'reading', 'browsed', 'kept'];
const KIND_ORDER = ['video', 'audio', 'text', 'image', 'other'];

const LANE_WORDS: Record<Exclude<ShelfId, `kind-${string}`>, { title: string; why: string; seeAll?: string }> = {
  you: { title: 'PICKED FOR YOU', why: 'LIKE WHAT YOU PLAY, OPEN AND READ HERE' },
  'new-here': { title: 'NEW HERE', why: 'WHAT THE SOURCES HAVE NOW. YOUR OWN ROWS COME WITH YOUR FIRST PLAY OR KEEP' },
  live: { title: 'ON NOW', why: 'LIVE AT THIS MOMENT', seeAll: 'is:live' },
  new: { title: 'NEW NEAR WHAT YOU LIKE', why: 'THINGS YOU HAVE NOT MET YET, CLOSE TO YOUR TASTE' },
  youtube: { title: 'FROM YOUR YOUTUBE', why: 'FROM THE YOUTUBE YOU LINKED' },
  people: { title: 'FROM PEOPLE HERE', why: 'SENT TO YOU, RECOMMENDED HERE OR QUEUED IN YOUR ROOMS' },
  reading: { title: 'READING', why: "TODAY'S NEWS, PAPERS, LONG READS AND TECH" },
  browsed: { title: 'FROM YOUR BROWSING', why: 'WHAT YOU WATCHED, HEARD AND OPENED IN BROWSER' },
  kept: { title: 'KEPT IN BROWSER', why: 'PAGES PEOPLE KEPT IN BROWSER' },
};

const KIND_WORDS: Record<string, string> = { video: 'MORE TO WATCH', audio: 'MORE TO HEAR', text: 'MORE TO READ', image: 'MORE TO LOOK AT', other: 'MORE' };

/** Whether the ranker had anything personal to go on: a signed-in reader with at least one row it could say why for. */
export function isPersonal<E extends ShelfInput>(entries: readonly E[], signedIn: boolean): boolean {
  if (!signedIn) return false;
  return entries.some((entry) => entry.kind === 'feed' && (entry.row.lane === 'you' || entry.row.lane === 'new') && entry.row.why !== COLD_WHY);
}

/** The feed's entries (in the ranker's order) as the big picks and the rows. */
export function planShelves<E extends ShelfInput>(entries: readonly E[], signedIn: boolean): ShelfPlan<E> {
  const personal = isPersonal(entries, signedIn);
  const feed = entries.filter((entry): entry is E & { kind: 'feed' } => entry.kind === 'feed');
  // The big picks: the first rows with a picture (a row with none would be a big empty frame), else the very first row.
  const pictured = feed.filter((entry) => typeof entry.row.item.thumbnailUrl === 'string' && entry.row.item.thumbnailUrl !== '');
  const picks: E[] = (pictured.length > 0 ? pictured : feed).slice(0, PICKS_MAX);
  const onTop = new Set<E>(picks);

  const lanes = new Map<string, E[]>();
  const kinds = new Map<string, E[]>();
  const into = (map: Map<string, E[]>, id: string, entry: E) => {
    const list = map.get(id) ?? [];
    list.push(entry);
    map.set(id, list);
  };
  for (const entry of entries) {
    if (onTop.has(entry)) continue;
    if (entry.kind !== 'feed') {
      into(lanes, entry.kind, entry);
      continue;
    }
    const { lane, item } = entry.row;
    const id: ShelfId = !personal && (lane === 'you' || lane === 'new') ? 'new-here' : lane;
    const held = lanes.get(id)?.length ?? 0;
    if (held < LANE_MAX) into(lanes, id, entry);
    else into(kinds, KIND_ORDER.includes(item.kind) ? item.kind : 'other', entry);
  }

  const shelves: Shelf<E>[] = [];
  for (const id of LANE_ORDER) {
    const list = lanes.get(id);
    if (list === undefined || list.length === 0) continue;
    const words = LANE_WORDS[id as keyof typeof LANE_WORDS];
    shelves.push({ id, title: words.title, why: words.why, entries: list, ...(words.seeAll ? { seeAll: words.seeAll } : {}) });
  }
  for (const kind of KIND_ORDER) {
    const list = kinds.get(kind);
    if (list === undefined || list.length === 0) continue;
    shelves.push({ id: `kind-${kind}` as `kind-${string}`, title: KIND_WORDS[kind], why: 'THE REST OF YOUR FEED, BY KIND', entries: list, ...(kind === 'other' ? {} : { seeAll: `type:${kind}` }) });
  }
  return { picks, shelves, personal };
}
