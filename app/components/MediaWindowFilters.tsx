'use client';

import { explain } from '../lib/ui/explain';
import { LANGUAGE_OPTIONS, SOURCE_OPTIONS, TYPE_OPTIONS, sortOf, sourceGroups, type FilterKey, type SourceValue, type WebSearch } from '../lib/web/web-filters';
import { ORDER_KEYS, type SortChoice } from '../lib/web/web-sort';
import { FILTER_KEY, FILTER_KEY_ON, FilterRow } from './WebFilterFold';

/** The fold's id, for the FILTERS key's `aria-controls`. */
export const MEDIA_WINDOW_FILTERS_ID = 'media-window-filters';

/**
 * THE MEDIA window's FILTERS (R1205-10 stage 3, SPEC-media-window.md; Luke, 2026-12-05: "keep most things consolidated under
 * one button, with specific important buttons being one click only"). One FILTERS key beside SEARCH folds these rows open:
 * WHERE FROM, WHAT KIND (with [ ● LIVE ]), SORT and LANGUAGE, the MEDIA page's own rows and keys (`WebFilterFold.tsx`, the choices
 * of web-filters.ts and web-sort.ts). As on the page, a key only writes its word into the search box (`in:youtube`,
 * `type:video`, `sort:newest`), which stays the one truth, and the search runs at once: one press opens, one press picks.
 * Last, at the foot of the LANGUAGE row after ALSO:, `[ STREAM ART ]`, the drawings people kept from their rooms (stage 5;
 * coordinator-1206's GO, (b)), which shows in the grid's place. A row of its own left the fold too tall for the window, as LIVE's did.
 */
export default function MediaWindowFilters({
  search,
  open,
  onPick,
  onSort,
  art,
  onArt,
}: {
  /** What the box says now (`parseWebSearch` of it). */
  search: WebSearch;
  open: boolean;
  onPick: (key: FilterKey, value: string) => void;
  onSort: (choice: SortChoice) => void;
  /** Whether STREAM ART shows in the grid's place, and the press that shows it. */
  art: boolean;
  onArt: () => void;
}) {
  const sort = sortOf(search);
  const sourceKey = (option: { value: SourceValue; label: string }) => {
    const on = search.source === option.value;
    const label = option.value === 'all' ? 'EVERYWHERE' : option.label;
    return (
      <button
        key={option.value}
        type="button"
        onClick={() => onPick('in', option.value)}
        aria-pressed={on}
        aria-label={`Where from: ${label}`}
        className={on ? FILTER_KEY_ON : FILTER_KEY}
        data-media-window-source={option.value}
        {...explain(option.value === 'all' ? 'Searches every source at once.' : `Searches only ${option.label}.`, 'WHERE FROM writes in: into the search box and searches again, here in the window.')}
      >
        {on ? label : `[ ${label} ]`}
      </button>
    );
  };

  return (
    <div id={MEDIA_WINDOW_FILTERS_ID} hidden={!open} className="min-h-0 shrink overflow-y-auto px-1" data-media-window-filters>
      <FilterRow label="WHERE FROM">
        {sourceKey(SOURCE_OPTIONS[0])}
        {sourceGroups().map((group) => (
          <span key={group.heading} className="contents">
            <span className="text-label text-ink-quiet">{`${group.heading}:`}</span>
            {group.options.map(sourceKey)}
          </span>
        ))}
      </FilterRow>
      <FilterRow label="WHAT KIND">
        {TYPE_OPTIONS.map((option) => {
          const on = search.type === option.value;
          const label = option.value === 'all' ? 'ALL KINDS' : option.label;
          return (
            <button
              key={option.value}
              type="button"
              onClick={() => onPick('type', option.value)}
              aria-pressed={on}
              aria-label={`What kind: ${label}`}
              className={on ? FILTER_KEY_ON : FILTER_KEY}
              data-media-window-type={option.value}
              {...explain(option.value === 'all' ? 'Shows every kind of thing.' : `Shows only ${option.label.toLowerCase()}.`, 'WHAT KIND writes type: into the search box and searches again, here in the window.')}
            >
              {on ? label : `[ ${label} ]`}
            </button>
          );
        })}
        {/* LIVE in the WHAT KIND row, as the page's own [ ● LIVE ] key: a row of its own left the fold too tall for the window (coordinator-1206, 2026-12-06). */}
        <button
          type="button"
          onClick={() => onPick('is', search.live === true ? 'all' : 'live')}
          aria-pressed={search.live === true}
          aria-label="Live only: what is on now"
          className={search.live === true ? FILTER_KEY_ON : FILTER_KEY}
          data-media-window-live
          {...explain(search.live === true ? 'Stops showing only live streams.' : 'Shows only what is live right now: this site\'s live rooms first, then Twitch and YouTube.', 'It writes is:live into the search box. A live stream plays in its own platform\'s player in your room.')}
        >
          {search.live === true ? '● LIVE' : '[ ● LIVE ]'}
        </button>
      </FilterRow>
      <FilterRow label="SORT">
        {ORDER_KEYS.map((key) => {
          const on = sort.sort === key.choice.sort && sort.dir === key.choice.dir;
          return (
            <button
              key={key.label}
              type="button"
              onClick={() => onSort(key.choice)}
              aria-pressed={on}
              aria-label={`Sort: ${key.label}`}
              className={on ? FILTER_KEY_ON : FILTER_KEY}
              data-media-window-sort={key.label}
              {...explain(`Orders the results: ${key.label.toLowerCase()}.`, 'SORT writes sort: into the search box and searches again. It orders a search; the feed keeps its own order.')}
            >
              {on ? key.label : `[ ${key.label} ]`}
            </button>
          );
        })}
      </FilterRow>
      <FilterRow label="LANGUAGE">
        {[{ value: 'all', label: 'ANY' }, ...LANGUAGE_OPTIONS].map((option) => {
          const on = (search.lang ?? 'all') === option.value;
          return (
            <button
              key={option.value}
              type="button"
              onClick={() => onPick('lang', option.value)}
              aria-pressed={on}
              aria-label={`Language: ${option.label}`}
              className={on ? FILTER_KEY_ON : FILTER_KEY}
              data-media-window-lang={option.value}
              {...explain(option.value === 'all' ? 'Shows results in any language.' : `Shows only results in ${option.label}.`, 'The Internet Archive, books and PeerTube are asked by language; other sites show a card only when its language is known.')}
            >
              {on ? option.label : `[ ${option.label} ]`}
            </button>
          );
        })}
        <span className="text-label text-ink-quiet">ALSO:</span>
        <button
          type="button"
          onClick={onArt}
          aria-pressed={art}
          className={art ? FILTER_KEY_ON : FILTER_KEY}
          data-media-window-art-key
          {...explain('Shows STREAM ART here: the drawings people kept from their rooms.', 'BACK or Esc returns to the grid where you were; a search leaves it too.')}
        >
          {art ? 'STREAM ART' : '[ STREAM ART ]'}
        </button>
      </FilterRow>
    </div>
  );
}
