/**
 * MEDIA's FILTERS panel, piece 3 of the redesign (MEDIA-DESIGN: groups CONTENT / SOURCE / ORDER / PERSONAL, foldable, a searchable
 * source list, count badges, presets, state in the address, ATTRIBUTES greyed as LATER). The rules here are pure; the panel is in
 * WebStream.tsx. Run by `scripts/check-media-filter-groups.cjs`.
 */

export type FilterGroupId = 'content' | 'source' | 'order' | 'personal';

export const FILTER_GROUPS: readonly { id: FilterGroupId; label: string; says: string }[] = [
  { id: 'content', label: 'CONTENT', says: 'What it is: the kind, the language, a mood.' },
  { id: 'source', label: 'SOURCE', says: 'Where it is from: one platform or site, or all of them.' },
  { id: 'order', label: 'ORDER', says: 'Which comes first.' },
  { id: 'personal', label: 'PERSONAL', says: 'What is yours: picks for you, your own browsing, a creator you chose.' },
];

/** A group is shut only when its own word is kept; every group opens open, so a first look shows everything. The word is `media-shut-<id>`. */
export const shutId = (id: FilterGroupId): `media-shut-${FilterGroupId}` => `media-shut-${id}`;
export const GROUP_FOLD_IDS: readonly string[] = FILTER_GROUPS.map((group) => shutId(group.id));

/** What the address can't hold yet (the backend asks no source for it); drawn greyed, never pressable. */
export const LATER_ATTRIBUTES: readonly { label: string; says: string }[] = [
  { label: 'LENGTH', says: 'SHORT, MEDIUM, LONG: a source gives it only for some rows.' },
  { label: 'DATE', says: 'SINCE and UNTIL: not every source says when.' },
  { label: 'LICENCE', says: 'PUBLIC DOMAIN, CREATIVE COMMONS, OPEN: not every source says.' },
];

/** How many of the listed rows each key would keep: by source (`platform`) and by kind. Rows the page holds now, nothing more. */
export function countRows(rows: readonly { platform: string; kind: string }[]): { platform: Record<string, number>; kind: Record<string, number> } {
  const platform: Record<string, number> = {};
  const kind: Record<string, number> = {};
  for (const row of rows) {
    platform[row.platform] = (platform[row.platform] ?? 0) + 1;
    kind[row.kind] = (kind[row.kind] ?? 0) + 1;
  }
  return { platform, kind };
}

/** The key's badge: its count, or nothing when it is 0 or not known (no `0` badges, no invented numbers). */
export function badge(count: number | undefined): string {
  return count !== undefined && count > 0 ? ` ${count > 99 ? '99+' : count}` : '';
}

/** The source list narrowed by what was typed in its box (label or its heading, any case); empty text keeps everything. */
export function narrowSources<T extends { label: string }>(groups: readonly { heading: string; options: readonly T[] }[], text: string): { heading: string; options: T[] }[] {
  const wanted = text.trim().toLowerCase();
  if (wanted === '') return groups.map((group) => ({ heading: group.heading, options: [...group.options] }));
  return groups.flatMap((group) => {
    const headingHit = group.heading.toLowerCase().includes(wanted);
    const options = group.options.filter((option) => headingHit || option.label.toLowerCase().includes(wanted));
    return options.length === 0 ? [] : [{ heading: group.heading, options }];
  });
}

/**
 * R1206-13: where the site's own files (DEBASER.SITE) stand in a search. They come from a read that can answer after the first rows are
 * drawn; a late answer put above the cards pushed them down. Decided once per search: `true` = at the top (the read had answered by the
 * time anything could be drawn), `false` = under the list (it came late), `null` = not decided yet (nothing drawn, still reading).
 */
export function siteFilesSpot(decided: boolean | null, readStillGoing: boolean, rowsDrawn: number): boolean | null {
  if (decided !== null) return decided;
  if (!readStillGoing || rowsDrawn > 0) return !readStillGoing;
  return null;
}
