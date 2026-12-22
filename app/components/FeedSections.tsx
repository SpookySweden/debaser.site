'use client';

import { ASSUMPTION_LABELS } from '../lib/web/feed-assumption';
import { ASSUMPTIONS, type Assumption } from '../lib/web/feed-rank';
import { sectionsShown, type SectionId } from '../lib/web/feed-sections';
import { PLATE, PLATE_PRESSED } from '../lib/ui/controls';
import { explain } from '../lib/ui/explain';

/**
 * DISCOVERY (SPEC-media-redesign.md, phase 4): the keys over MEDIA's ranked feed. The first row names the feed's sections with how many rows each
 * holds on screen (ALL, PICKED FOR YOU, NEW TO YOU, CONTINUE, FROM YOUR YOUTUBE, COMMUNITY, READING, LIVE NOW), and filters what is drawn to
 * the one pressed; the second is the feed's assumption (BALANCED, LIKE WHAT I PLAY, SOMETHING NEW), which changes how the ranker fills
 * each screen. Bracket keys, as the rest of the page's rows.
 */
export default function FeedSections({
  counts,
  section,
  onSection,
  assumption,
  onAssumption,
  withAssumption = true,
  withSections = true,
}: {
  counts: Parameters<typeof sectionsShown>[0];
  section: SectionId;
  onSection: (next: SectionId) => void;
  assumption: Assumption;
  onAssumption: (next: Assumption) => void;
  /** The assumption row says what the feed assumes of what you play: shown when there is a history (or a choice already made, so it can be put back). */
  withAssumption?: boolean;
  /** False in SHELVES (WebShelves.tsx), whose named rows are the sections already. */
  withSections?: boolean;
}) {
  return (
    <div className="my-2 flex flex-col gap-1 border-t-line border-dotted border-ink pt-1" data-feed-sections>
      {withSections ? (
      <div role="group" aria-label="Sections of your feed" className="flex flex-wrap items-center gap-1">
        {sectionsShown(counts, section).map((one) => (
          <button
            key={one.id}
            type="button"
            aria-pressed={section === one.id}
            onClick={() => onSection(one.id)}
            className={section === one.id ? PLATE_PRESSED : PLATE}
            data-feed-section={one.id}
            {...explain(one.id === 'all' ? 'Shows every row of your feed.' : `Shows only ${one.label.toLowerCase()} rows of your feed.`, 'The number is how many are on screen now; LOAD MORE adds more.')}
          >
            [ {one.label} {one.count} ]
          </button>
        ))}
      </div>
      ) : null}
      {withAssumption ? (
      <div role="group" aria-label="What the feed assumes" className="flex flex-wrap items-center gap-1">
        <span className="text-label font-bold text-ink-quiet">THE FEED ASSUMES:</span>
        {ASSUMPTIONS.map((one) => (
          <button
            key={one}
            type="button"
            aria-pressed={assumption === one}
            onClick={() => onAssumption(one)}
            className={assumption === one ? PLATE_PRESSED : PLATE}
            data-feed-assumption={one}
            {...explain(ASSUMPTION_LABELS[one].says, 'It changes how each screen of 12 is filled; nothing you have played is lost.')}
          >
            [ {ASSUMPTION_LABELS[one].label} ]
          </button>
        ))}
      </div>
      ) : null}
    </div>
  );
}
