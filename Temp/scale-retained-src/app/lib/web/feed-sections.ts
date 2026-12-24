import type { FeedLane } from './feed-rank';

/**
 * DISCOVERY (SPEC-media-redesign.md, phase 4): the ranked feed's rows grouped as NAMED SECTIONS, so the one ranked list can be read by where
 * a row came from. Pure: it groups what the ranker (feed-rank.ts) and the fold (feed-fold.ts) already say; it ranks nothing and asks for no data.
 *
 *   PICKED FOR YOU    rows like what you play (lane `you`)
 *   NEW TO YOU        rows the DISCOVER catalogue and the ranker's new places chose (lane `new`)
 *   FROM YOUR YOUTUBE rows from the channels you follow (lane `youtube`)
 *   COMMUNITY         rows people here sent, recommended or queued (lane `people`)
 *   CONTINUE          BROWSER's cards from where you were: pages you browsed and kept (`browsed` and `kept` cards)
 *   READING, LIVE NOW the reading and live places
 */
export type SectionId = 'all' | 'picked' | 'new' | 'youtube' | 'community' | 'continue' | 'reading' | 'live';

export const SECTIONS: readonly { id: SectionId; label: string }[] = [
  { id: 'all', label: 'ALL' },
  { id: 'picked', label: 'PICKED FOR YOU' },
  { id: 'new', label: 'NEW TO YOU' },
  { id: 'continue', label: 'CONTINUE' },
  { id: 'youtube', label: 'FROM YOUR YOUTUBE' },
  { id: 'community', label: 'COMMUNITY' },
  { id: 'reading', label: 'READING' },
  { id: 'live', label: 'LIVE NOW' },
];

const OF_LANE: Record<FeedLane, Exclude<SectionId, 'all' | 'continue'>> = {
  you: 'picked',
  new: 'new',
  youtube: 'youtube',
  people: 'community',
  reading: 'reading',
  live: 'live',
};

/** The shape of what the feed lays out (feed-fold.ts `Folded`): a ranked row, or one of BROWSER's cards. */
export type SectionEntry = { kind: 'feed'; row: { lane: FeedLane } } | { kind: 'browsed' | 'kept' };

export const sectionOf = (entry: SectionEntry): Exclude<SectionId, 'all'> => (entry.kind === 'feed' ? OF_LANE[entry.row.lane] : 'continue');

/** How many entries each section holds (`all` is every entry). */
export function sectionCounts(entries: readonly SectionEntry[]): Record<SectionId, number> {
  const counts: Record<SectionId, number> = { all: entries.length, picked: 0, new: 0, youtube: 0, community: 0, continue: 0, reading: 0, live: 0 };
  for (const entry of entries) counts[sectionOf(entry)] += 1;
  return counts;
}

/** The entries of one section, in their ranked order. */
export function inSection<T extends SectionEntry>(entries: readonly T[], id: SectionId): readonly T[] {
  return id === 'all' ? entries : entries.filter((entry) => sectionOf(entry) === id);
}

/** The sections worth a key: ALL, and every other with something in it, and the one that is on (so it can be put off). */
export function sectionsShown(counts: Record<SectionId, number>, on: SectionId): readonly { id: SectionId; label: string; count: number }[] {
  return SECTIONS.filter((section) => section.id === 'all' || section.id === on || counts[section.id] > 0).map((section) => ({ ...section, count: counts[section.id] }));
}
