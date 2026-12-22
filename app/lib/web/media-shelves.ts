import type { FeedLane } from './feed-rank';
import { SECTIONS, sectionOf, type SectionId } from './feed-sections';

/**
 * MEDIA's SHELVES view (MEDIA redesign piece 5; Luke, 2026-12-16: "a more netflix style theme for the media view, with all of the
 * same features that make it so accessable"): the ranked feed as it already stands (use-ranked-feed.ts), laid out as one big pick
 * on top and named rows under it. Nothing is asked of any site for it and nothing is ranked again: the rows keep the ranker's
 * order and its why-lines. Pure, so scripts/check-media-shelves.cjs holds it.
 *
 * - Every card stands once on the page: the big picks are not repeated in a row (two copies of one card would share its
 *   player and its ids). A small feed has one pick, so that NEXT PICK never holds back most of what there is.
 * - A row per section of the feed, with the very names the list view's section keys use (feed-sections.ts: PICKED FOR YOU,
 *   CONTINUE, FROM YOUR YOUTUBE, NEW TO YOU, COMMUNITY, READING, LIVE NOW), then one row per kind for what a row could not hold.
 * - A row with nothing in it is not made.
 * - First visit or signed out (DESIGN.md page states; Luke's answer 16, "NEW HERE shelves YES"): with nothing personal to go on
 *   PICKED FOR YOU and NEW TO YOU are one row, NEW AND NOTABLE, with the why-line NEW HERE.
 */

/** What the plan reads of one entry of the folded feed (feed-fold.ts `Folded`): a ranked row, or one of BROWSER's cards. */
export type ShelfInput =
  | { kind: 'feed'; row: { lane: FeedLane; why: string; item: { id: string; kind: string; thumbnailUrl?: string | null; media?: unknown } } }
  | { kind: 'browsed' }
  | { kind: 'kept' };

export type ShelfId = Exclude<SectionId, 'all'> | 'new-here' | `kind-${string}`;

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
  /** Something personal to go on: PICKED FOR YOU rather than NEW AND NOTABLE. */
  personal: boolean;
};

/** How many big picks NEXT PICK goes through at most, and how many cards the feed needs for each. */
export const PICKS_MAX = 5;
export const CARDS_A_PICK = 8;
/** How many cards a section's row holds; the rest go to the rows by kind. */
export const LANE_MAX = 12;
/** The ranker's why for a row picked with nothing to go on (feed-rank.ts, `cold`). */
export const COLD_WHY = 'PICKED FOR TODAY';

type LaneId = Exclude<ShelfId, `kind-${string}`>;
const ORDER: readonly LaneId[] = ['new-here', 'picked', 'continue', 'live', 'youtube', 'new', 'community', 'reading'];
const KIND_ORDER = ['video', 'audio', 'text', 'image', 'other'];

/** A section's name as the list view's key says it (feed-sections.ts), so the two views never call one thing two names. */
const nameOf = (id: SectionId): string => SECTIONS.find((section) => section.id === id)?.label ?? id.toUpperCase();

const LANE_WORDS: Record<LaneId, { title: string; why: string; seeAll?: string }> = {
  'new-here': { title: 'NEW AND NOTABLE', why: 'NEW HERE' },
  picked: { title: nameOf('picked'), why: 'LIKE WHAT YOU PLAY, OPEN AND READ HERE' },
  continue: { title: nameOf('continue'), why: 'FROM WHERE YOU HAVE BEEN IN BROWSER, AND PAGES KEPT THERE' },
  live: { title: nameOf('live'), why: 'ON AT THIS MOMENT', seeAll: 'is:live' },
  youtube: { title: nameOf('youtube'), why: 'FROM THE CHANNELS YOU WATCH ON YOUTUBE' },
  new: { title: nameOf('new'), why: 'NOT MET YET, CLOSE TO YOUR TASTE' },
  community: { title: nameOf('community'), why: 'SENT, RECOMMENDED OR QUEUED BY PEOPLE HERE' },
  reading: { title: nameOf('reading'), why: "TODAY'S NEWS, PAPERS, LONG READS AND TECH" },
};
/** CONTINUE with nothing of the reader's own in it (a visitor's, or nothing browsed yet) is only other people's kept pages: called so. */
const KEPT_WORDS = { title: 'KEPT IN BROWSER', why: 'PAGES PEOPLE KEPT IN BROWSER' };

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
  // A film's or a media server's title is never the pick: it draws its own row, the same in every view (WebMediaRow.tsx), so it would not be big.
  const cards = feed.filter((entry) => entry.row.item.media === undefined);
  const pictured = cards.filter((entry) => typeof entry.row.item.thumbnailUrl === 'string' && entry.row.item.thumbnailUrl !== '');
  const count = Math.min(PICKS_MAX, Math.max(1, Math.floor(feed.length / CARDS_A_PICK)));
  const picks: E[] = (pictured.length > 0 ? pictured : cards).slice(0, count);
  const onTop = new Set<E>(picks);

  const lanes = new Map<LaneId, E[]>();
  const kinds = new Map<string, E[]>();
  const into = <K>(map: Map<K, E[]>, id: K, entry: E) => {
    const list = map.get(id) ?? [];
    list.push(entry);
    map.set(id, list);
  };
  for (const entry of entries) {
    if (onTop.has(entry)) continue;
    const section = sectionOf(entry);
    const id: LaneId = !personal && (section === 'picked' || section === 'new') ? 'new-here' : section;
    if (entry.kind !== 'feed' || (lanes.get(id)?.length ?? 0) < LANE_MAX) into(lanes, id, entry);
    else into(kinds, KIND_ORDER.includes(entry.row.item.kind) ? entry.row.item.kind : 'other', entry);
  }

  const shelves: Shelf<E>[] = [];
  for (const id of ORDER) {
    const list = lanes.get(id);
    if (list === undefined) continue;
    const words = id === 'continue' && (!signedIn || !list.some((entry) => entry.kind === 'browsed')) ? KEPT_WORDS : LANE_WORDS[id];
    shelves.push({ id, ...words, entries: list });
  }
  for (const kind of KIND_ORDER) {
    const list = kinds.get(kind);
    if (list === undefined) continue;
    shelves.push({ id: `kind-${kind}`, title: KIND_WORDS[kind], why: 'THE REST OF THE FEED, BY KIND', entries: list, ...(kind === 'other' ? {} : { seeAll: `type:${kind}` }) });
  }
  return { picks, shelves, personal };
}
