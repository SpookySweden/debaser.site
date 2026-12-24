'use client';

/*
 * MEDIA's parts, a row of keys under the search line (Luke, 2026-12-24; media-parts.ts): ALL, then MOVIES, SHOWS,
 * YOUTUBE, NEWS, PAPERS, BOOKS. One press shows only that; the key in use, pressed again, goes back to ALL. ALL is the
 * key the page had before as `[ ALL ]`, moved here to stand first. The page and the dock's MEDIA window draw the same row.
 */
import { KEY_FOCUS } from '../lib/ui/controls';
import { explain } from '../lib/ui/explain';
import { PARTS, type PartId } from '../lib/web/media-parts';

// Larger than the filter keys (Luke reads these first, and reads them large); pressed like every key (design.md, "Feel").
const PART_KEY = `key cursor-pointer px-2 py-1.5 text-title font-bold ${KEY_FOCUS} active:animate-flash active:translate-y-press active:bg-bubble active:text-ink-plate max-sm:min-h-tap`;
const PART_KEY_ON = `key key-fill key-on [--key-fill:var(--color-ink)] px-2 py-1.5 text-title font-bold text-paper ${KEY_FOCUS} max-sm:min-h-tap`;

/** `on`: the key in use; null when the list on screen is none of them (another source, YOUR YOUTUBE, STREAM ART...). */
export default function MediaParts({ on, onPart }: { on: PartId | null; onPart: (part: PartId) => void }) {
  return (
    <div role="group" aria-label="Parts of MEDIA" className="mb-2 flex flex-wrap items-center gap-2" data-media-parts>
      {PARTS.map((part) => (
        <button
          key={part.id}
          type="button"
          onClick={() => onPart(part.id)}
          aria-pressed={on === part.id}
          className={on === part.id ? PART_KEY_ON : PART_KEY}
          data-part={part.id}
          {...(part.id === 'all' ? { 'data-all-key': '' } : {})}
          {...explain(part.says, part.id === 'all' ? 'Takes you back to the whole of MEDIA, keeping the words in the search box.' : 'The search box searches within it. Press it again, or ALL, to go back. It is in the address, so it can be linked.')}
        >
          {on === part.id ? part.label : `[ ${part.label} ]`}
        </button>
      ))}
    </div>
  );
}
