'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { layoutView, type MediaView } from '../../lib/web/media-view';
import { PLATE } from '../../lib/ui/controls';
import { keptRef } from '../../lib/recommender/history';
import { explain } from '../../lib/ui/explain';
import FeedbackKey from '../FeedbackKey';
import { wordsIn } from '../ForYouParts';
import { GRID_SLOTS, ROW_LAYOUT, thumbBox, TITLE_CLASS, TightDot } from './card-parts';
import type { SiteResult } from './site-results';

/**
 * SITE: a web page WEB found, in the uniform card every MEDIA result stands in (MediaCardFrame, CardThumb, CardTitle, CardWords): the picture's
 * box, the title with its three dots, one words line. No source sends a picture and none is fetched, so the box holds the placeholder
 * frame with `www` for its mark, letters and no drawing, and the card's main key, OPEN IN BROWSER. No queue key: a page can't be queued.
 * With no `site` it is the same card kept empty while the web is asked, so the answer moves nothing.
 */
export default function SiteCard({ site, view: shown, why, onOpen, onHide }: { site: SiteResult | null; view: MediaView; why: string; onOpen: (site: SiteResult) => void; onHide: (site: SiteResult) => void }) {
  const view = layoutView(shown);
  const grid = view === 'grid';
  const full = view !== 'compact';
  const slot = GRID_SLOTS[grid ? 'grid' : 'other'];
  const [open, setOpen] = useState(false);
  const dots = useRef<HTMLButtonElement>(null);
  const area = useRef<HTMLDivElement>(null);
  const areaId = useId();
  const titleId = useId();
  useEffect(() => {
    // Opened by the keyboard, the first key takes the focus; opened by a pointer it stays where it is (as CardMore).
    if (open && dots.current?.matches(':focus-visible')) area.current?.querySelector<HTMLElement>('button')?.focus();
  }, [open]);

  // The same key while the card is empty (the whole card is out of sight then), so it holds the key's own height.
  const openKey = (place: string) => (
    <button type="button" disabled={site === null} onClick={() => site !== null && onOpen(site)} aria-label={`Open in BROWSER: ${site?.title ?? ''}`} className={`${PLATE} whitespace-nowrap`} data-site-open={place} {...explain('Opens this page in BROWSER, inside the site.', 'Only a page you open is fetched. Nothing opens in a new tab.')}>
      [ OPEN IN BROWSER ]
    </button>
  );

  return (
    <li
      className={`rule-pixel ${full ? 'py-2' : 'py-1'} ${grid ? 'media-card min-w-0' : ''} ${site === null ? 'invisible' : ''}`}
      aria-hidden={site === null ? true : undefined}
      aria-labelledby={grid && site !== null ? titleId : undefined}
      data-view={shown}
      data-site-card={site === null ? 'waiting' : site.site}
    >
      <div className={ROW_LAYOUT[view]}>
        <span data-card-thumb className={`relative block ${thumbBox(view, 'video')} shrink-0 overflow-hidden border border-ink-plate bg-paper ${slot.thumb}`}>
          <span className="media-frame" data-media-frame="text" data-media-state="missing" data-site-frame>
            <span aria-hidden="true" className={`${grid || view === 'large' ? 'text-4xl' : 'text-label'} bg-paper px-1 font-bold leading-none text-accent-ink`} data-site-mark>
              www
            </span>
            {full ? <span aria-hidden="true" className="media-frame-label text-label" data-site-label>SITE</span> : null}
            {grid ? <span className="bg-paper">{openKey('picture')}</span> : null}
          </span>
        </span>
        <div className={grid ? 'contents' : full ? 'min-w-0 flex-1' : 'flex min-w-0 flex-1 items-center gap-2'}>
          <div className={`flex min-w-0 items-start gap-1 ${full ? '' : 'flex-1'} ${slot.title}`} data-card-titlerow>
            <p id={titleId} dir="auto" title={site?.title} className={`${TITLE_CLASS[view]} ${grid ? '' : 'line-clamp-1'} ${full ? 'font-media-text font-semibold' : 'font-strong'} min-w-0 flex-1 text-ink wrap-anywhere`} data-card-title>
              {site?.title ?? '\u00a0'}
            </p>
            <button
              ref={dots}
              type="button"
              onClick={() => setOpen(!open)}
              aria-expanded={open}
              aria-haspopup="true"
              aria-controls={open ? areaId : undefined}
              aria-label={`More for "${site?.title ?? ''}"`}
              title="More"
              className="shrink-0 cursor-pointer px-1 text-key font-strong leading-none text-ink-quiet hover:text-accent-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus-ring max-sm:min-h-tap max-sm:min-w-tap"
              {...explain('Opens what the page says about itself, and this card’s keys.', 'Kept behind the dots so the page stays quiet.')}
              data-card-dots
              data-more-keys={open ? 'open' : 'shut'}
            >
              ···
            </button>
          </div>
          {full && !grid ? (
            <p dir="auto" className="mt-1 line-clamp-2 h-[2lh] text-label text-ink wrap-anywhere" data-site-says>
              {site?.says ?? ''}
            </p>
          ) : null}
          <div className={grid ? 'contents' : 'flex min-w-0 items-center gap-2'}>
          <p className={`flex min-w-0 items-center gap-x-1 whitespace-nowrap text-label text-ink-quiet ${slot.creator}`} data-row-facts data-card-words>
            <span className="shrink-0">SITE</span>
            <TightDot />
            <span className="min-w-0 truncate" title={site?.address} data-card-source>
              {site?.site ?? ''}
            </span>
          </p>
          {grid ? null : <span className="shrink-0" data-row-keys>{openKey('row')}</span>}
          </div>
          {open && site !== null ? (
            <div
              ref={area}
              id={areaId}
              role="group"
              aria-label={`Keys for "${site.title}"`}
              onKeyDown={(event) => {
                if (event.key !== 'Escape') return;
                event.preventDefault();
                event.stopPropagation();
                setOpen(false);
                dots.current?.focus();
              }}
              className={`fold-body mt-1 flex flex-wrap content-start items-start gap-1 ${slot.more}`}
              data-row-more
            >
              {openKey('menu')}
              <FeedbackKey item={{ kind: 'media', ref: keptRef(site.address), title: site.title, maker: '', words: wordsIn(site.title) }} why={why} onNotForMe={() => onHide(site)} inCard />
              {site.says !== '' && grid ? (
                <p dir="auto" className="w-full text-label text-ink wrap-anywhere" data-site-says>
                  {site.says}
                </p>
              ) : null}
              <p className="w-full text-label text-ink-quiet wrap-anywhere" data-site-address>
                {site.address}
              </p>
            </div>
          ) : null}
        </div>
      </div>
    </li>
  );
}
