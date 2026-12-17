import { useContext } from 'react';
import { layoutView, viewListClass, type MediaView } from '../../lib/web/media-view';
import { DensityDrawn, GRID_SLOTS, ROW_LAYOUT, thumbBox, TITLE_CLASS } from './card-parts';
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
  const density = useContext(DensityDrawn);
  return (
    <ul aria-hidden="true" className={viewListClass(shown)} data-media-loading-cards>
      {Array.from({ length: CARDS }, (_, index) => (
        <li key={index} className={`rule-pixel ${full ? 'py-2' : 'py-1'} ${view === 'grid' ? 'media-card min-w-0' : ''}`}>
          <div className={ROW_LAYOUT[view]}>
            <span className={`relative block ${thumbBox(view, 'video')} shrink-0 overflow-hidden border border-ink-plate bg-paper ${slot.thumb}`}>
              <MediaFrame kind="other" size={view === 'compact' ? 'tiny' : view === 'list' ? 'row' : 'card'} state="loading" />
            </span>
            {/* The title's two lines, the creator's, the facts' and the keys' row, kept empty. */}
            <p className={`${TITLE_CLASS[view]} ${slot.title}`} data-card-title>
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
                <p className={`text-label ${slot.creator}`} data-card-creator>&nbsp;</p>
                <p className={`text-label ${slot.facts}`} data-row-facts>&nbsp;</p>
                {density === 'rich' || density === 'maximal' ? (
                  <div className={slot.rich}>
                    <p className="media-card-description text-label">&nbsp;</p>
                    <p className="text-label">&nbsp;</p>
                  </div>
                ) : null}
                <div className={slot.keys} data-row-keys />
              </>
            ) : null}
          </div>
        </li>
      ))}
    </ul>
  );
}
