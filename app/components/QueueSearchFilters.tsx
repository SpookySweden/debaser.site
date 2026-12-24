'use client';

import { PLATE, PLATE_PRESSED } from '../lib/ui/controls';
import { QUEUE_LATER_SOURCE, QUEUE_LOOKUP_SOURCE, QUEUE_MINE_SOURCE, QUEUE_SOURCES, QUEUE_TYPES, queueSearchPlan, withQueueFilter } from '../lib/watch/blank-screen';
import { YOUTUBE_LINK_ON } from '../lib/web/youtube-link';
import type { FilterKey } from '../lib/web/web-filters';
import { SORT_OPTIONS, type SortChoice } from '../lib/web/web-sort';
import { explain } from '../lib/ui/explain';

/**
 * The stream queue search's filters (Luke, 2026-11-04): the same rows as the archive search's, offering only what a
 * room can play. Each key writes its filter into the bar, which stays the one truth (`withQueueFilter`), so the keys
 * and the typed words (`in:youtube`, `from:name`, `vibe:on`, `sort:popular`) can never disagree.
 */
export default function QueueSearchFilters({
  bar,
  disabled,
  onPick,
}: {
  /** What the search bar says. */
  bar: string;
  /** A pasted link is in the bar: there is nothing to filter. The rows stay put, so nothing under them moves. */
  disabled: boolean;
  /** A key was pressed: the bar's new words. */
  onPick: (next: string) => void;
}) {
  const plan = queueSearchPlan(bar);
  const pick = (key: FilterKey, value: string) => onPick(withQueueFilter(bar, key, value));
  const pickSort = (choice: SortChoice) => pick('sort', choice.sort === 'date' ? (choice.dir === 'asc' ? 'oldest' : 'newest') : choice.sort);
  const { sort } = plan;
  const lookingUp = plan.source === QUEUE_LOOKUP_SOURCE;
  // Their own YouTube: nothing here has a popularity to order by.
  const mine = plan.source === QUEUE_MINE_SOURCE;
  // WATCH LATER keeps no counts either, and has its own order.
  const later = plan.source === QUEUE_LATER_SOURCE;

  return (
    <div className="space-y-1" data-queue-filters>
      {/* Luke, 2026-11-05: posters and info inside the stream UI, placed as on the MEDIA page. The titles and details are
          TMDB's, and the hover text says so, since the key's word is IMDB's. */}
      <div className="flex justify-center">
        <button
          type="button"
          disabled={disabled}
          onClick={() => pick('in', lookingUp ? 'all' : QUEUE_LOOKUP_SOURCE)}
          aria-pressed={lookingUp}
          aria-label="IMDB: look up posters and details of films and shows"
          title="Posters and details of films and shows, from TMDB. A room cannot play these."
          {...explain(lookingUp ? 'Stops looking up films and shows; back to searching what a room can play.' : 'Looks up posters and details of films and shows, from TMDB.', 'For finding out about a title. A room cannot play these, so they have no ADD.')}
          className={lookingUp ? PLATE_PRESSED : PLATE}
          data-imdb-key
        >
          [ IMDB ]
        </button>
      </div>
      <div role="group" aria-label="Source" className="flex flex-wrap items-center gap-1">
        <span className="text-label font-bold text-ink-quiet">SOURCE:</span>
        {QUEUE_SOURCES.filter((option) => option.value !== QUEUE_MINE_SOURCE || YOUTUBE_LINK_ON).map((option) => (
          <button
            key={option.value}
            type="button"
            disabled={disabled}
            onClick={() => pick('in', option.value)}
            aria-pressed={plan.source === option.value}
            aria-label={`Source: ${option.label}`}
            {...explain(
              option.value === 'all' ? 'Searches every source a room can play.' : option.value === QUEUE_MINE_SOURCE ? 'Lists your liked videos, new videos from channels you follow, and your playlists.' : option.value === QUEUE_LATER_SOURCE ? 'Lists what you saved with WATCH LATER, the newest saved first.' : `Searches only ${option.label}.`,
              option.value === QUEUE_MINE_SOURCE ? 'Typing narrows the list. Only you see it; it needs your YouTube linked.' : option.value === QUEUE_LATER_SOURCE ? 'Typing narrows the list. Only you see it; it needs your account.' : 'It writes its filter into the search bar, so you can see and change it there.',
            )}
            className={plan.source === option.value ? PLATE_PRESSED : PLATE}
          >
            {`[ ${option.label} ]`}
          </button>
        ))}
      </div>
      <div role="group" aria-label="Type" className="flex flex-wrap items-center gap-1">
        <span className="text-label font-bold text-ink-quiet">TYPE:</span>
        {QUEUE_TYPES.map((option) => {
          const on = (plan.preset ?? 'all') === option.value;
          return (
            <button
              key={option.value}
              type="button"
              disabled={disabled}
              onClick={() => pick('type', option.value)}
              aria-pressed={on}
              aria-label={`Type: ${option.label}`}
              {...explain(option.value === 'all' ? 'Shows every kind a room can play: videos, music and books.' : (({ video: 'Shows only videos in the results.', music: 'Shows only music in the results.', books: 'Shows only books in the results.' } as Record<string, string>)[option.value] ?? 'Shows only this kind in the results.'), 'It writes its filter into the search bar, so you can see and change it there.')}
              className={on ? PLATE_PRESSED : PLATE}
            >
              {`[ ${option.label} ]`}
            </button>
          );
        })}
      </div>
      <div role="group" aria-label="Vibe" className="flex flex-wrap items-center gap-1">
        <span className="text-label font-bold text-ink-quiet">VIBE:</span>
        <button
          type="button"
          disabled={disabled}
          onClick={() => pick('vibe', plan.vibe ? 'off' : 'on')}
          aria-pressed={plan.vibe}
          aria-label="Vibe search: mood and tag words"
          {...explain(plan.vibe ? 'Turns vibe search off.' : 'Turns vibe search on: your words are also read as moods and tags.', 'It writes its filter into the search bar, so you can see and change it there.')}
          className={plan.vibe ? PLATE_PRESSED : PLATE}
        >
          {plan.vibe ? '[ ON ]' : '[ OFF ]'}
        </button>
        <span className="text-label text-ink-quiet">MOODS, TAGS, GENRES, DECADES</span>
      </div>
      <div role="group" aria-label="Sort" className="flex flex-wrap items-center gap-1">
        <span className="text-label font-bold text-ink-quiet">SORT:</span>
        {SORT_OPTIONS.map((option) => (
          <button
            key={option.value}
            type="button"
            disabled={disabled || ((mine || later) && option.value === 'popular')}
            onClick={() => pickSort({ sort: option.value, dir: option.value === 'date' ? sort.dir : 'desc' })}
            aria-pressed={sort.sort === option.value}
            aria-label={`Sort: ${option.label}`}
            {...explain(({ best: 'Puts the results that best match your words first.', popular: 'Puts the most popular results first.', date: 'Puts the results in date order.' } as Record<string, string>)[option.value] ?? 'Changes the order of the results.', 'It writes its filter into the search bar, so you can see and change it there.')}
            className={sort.sort === option.value ? PLATE_PRESSED : PLATE}
          >
            {`[ ${option.label} ]`}
          </button>
        ))}
        <button
          type="button"
          onClick={() => pickSort({ sort: 'date', dir: sort.dir === 'asc' ? 'desc' : 'asc' })}
          disabled={disabled || sort.sort !== 'date'}
          {...explain(sort.sort !== 'date' ? 'Flips date order between newest first and oldest first; it works only while DATE is picked.' : sort.dir === 'asc' ? 'Flips to newest first.' : 'Flips to oldest first.', 'The arrow shows which way the dates run now.')}
          aria-label={sort.sort !== 'date' ? 'Flip the order: only for DATE' : sort.dir === 'asc' ? 'Oldest first: flip to newest first' : 'Newest first: flip to oldest first'}
          className={PLATE}
        >
          {sort.dir === 'asc' && sort.sort === 'date' ? '[ ↑ ]' : '[ ↓ ]'}
        </button>
        <span className="text-label text-ink-quiet">{sort.sort === 'date' ? (sort.dir === 'asc' ? 'OLDEST FIRST' : 'NEWEST FIRST') : later ? 'NEWEST SAVED FIRST' : mine ? 'LIKED, NEW AND PLAYLISTS TAKE TURNS' : 'EACH SITE TAKES TURNS'}</span>
      </div>
    </div>
  );
}
