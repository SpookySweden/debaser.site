import { layoutView, viewListClass, type MediaView } from '../../lib/web/media-view';
import { GRID_SLOTS, ROW_LAYOUT, thumbBox, TITLE_CLASS } from './card-parts';
import { MediaFrame } from './MediaThumb';

const CARDS = 12;

/**
 * MEDIA's first moment (MEDIA redesign piece 1b): twelve cards of the view the page opens in, each an empty LOADING frame in the
 * place its picture will have, under the line that says READING MEDIA... No spinner and nothing that sweeps. A screen reader
 * hears the line alone: the frames are only the room being kept.
 */
export default function LoadingCards({ view: shown }: { view: MediaView }) {
  const view = layoutView(shown);
  const full = view !== 'compact';
  const slot = GRID_SLOTS[view === 'grid' ? 'grid' : 'other'];
  return (
    <ul aria-hidden="true" className={viewListClass(shown)} data-media-loading-cards>
      {Array.from({ length: CARDS }, (_, index) => (
        <li key={index} className={`rule-pixel ${full ? 'py-2' : 'py-1'} ${view === 'grid' ? 'media-card min-w-0' : ''}`}>
          <div className={ROW_LAYOUT[view]}>
            <span className={`relative block ${thumbBox(view, 'video')} shrink-0 overflow-hidden border border-ink-plate bg-paper ${slot.thumb}`}>
              <MediaFrame kind="other" size={view === 'compact' ? 'tiny' : view === 'list' ? 'row' : 'card'} state="loading" />
            </span>
            {/* The title's two lines, the creator's, the facts' and the keys' row, kept empty. */}
            <p className={`${TITLE_CLASS[view]} ${slot.title}`}>
              &nbsp;
              {full ? (
                <>
                  <br />
                  &nbsp;
                </>
              ) : null}
            </p>
            {view === 'grid' ? (
              <>
                <p className={`text-label ${slot.creator}`}>&nbsp;</p>
                <p className={`text-label ${slot.facts}`}>&nbsp;</p>
                <p className={`h-6 ${slot.keys}`} />
              </>
            ) : null}
          </div>
        </li>
      ))}
    </ul>
  );
}
