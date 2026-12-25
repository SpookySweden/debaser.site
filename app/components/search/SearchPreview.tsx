'use client';

import Link from 'next/link';
import { queueLink } from '../../lib/search/row-actions';
import { askToSee } from '../../lib/seeing/ask';
import { PLATE } from '../../lib/ui/controls';
import { explain } from '../../lib/ui/explain';
import type { WebStreamItem } from '../../lib/web/dedupe';
import { rowAddresses } from '../../lib/web/row-addresses';
import { useCardPicture } from '../../lib/web/use-card-picture';
import WatchLaterKey from '../WatchLaterKey';
import type { Row } from './SearchRow';
import TmdbCredit from './TmdbCredit';

const PICTURE = 'mb-1 h-40 w-full border border-ink-plate bg-paper object-contain';

/**
 * A result's own picture, or the one SERVER found for it, on the address checks MEDIA's rows use. Its box is there with or
 * without it, so a picture found late moves no key.
 */
function ItemPicture({ item }: { item: WebStreamItem }) {
  const { src, failed } = useCardPicture(item, rowAddresses(item).thumb);
  // eslint-disable-next-line @next/next/no-img-element -- the platform's own picture, as MEDIA's rows show it
  return src === null ? <div className={PICTURE} /> : <img src={src} alt="" referrerPolicy="no-referrer" onError={failed} className={PICTURE} />;
}

/**
 * SEARCH's PREVIEW (SPEC-search-everything.md, "a PREVIEW pane shows the picked one"): the picture, the title, the facts and
 * the source's own words, as plain text, and the keys that apply. It fetches no page.
 */
export default function SearchPreview({ row, onLeave, onQueue }: { row: Row | null; onLeave: () => void; onQueue: (item: WebStreamItem) => void }) {
  if (row === null) return <aside className="w-80 shrink-0" aria-label="Preview" data-search-preview />;
  const item = row.about?.item;
  const open = row.outside ? (
    <a href={row.href} target="_blank" rel="noopener noreferrer" className={PLATE} {...explain('Opens this result in a new tab.', 'It leaves the search open behind it.')}>
      [ OPEN ↗ ]
    </a>
  ) : (
    <Link
      href={row.href}
      prefetch={false}
      onClick={() => {
        if (row.see !== undefined) askToSee(row.see);
        onLeave();
      }}
      className={PLATE}
      {...explain('Opens this result and closes the search.', 'The same as pressing its row, or Enter on it.')}
    >
      [ OPEN ]
    </Link>
  );
  return (
    <aside className="sticky top-0 w-80 shrink-0 self-start" aria-label="Preview" data-search-preview>
      {item !== undefined ? <ItemPicture key={item.id} item={item} /> : null}
      {/* eslint-disable-next-line @next/next/no-img-element -- one of this site's own files */}
      {item === undefined && row.about?.picture ? <img src={row.about.picture} alt="" className={PICTURE} /> : null}
      <p className="text-title font-strong text-ink wrap-anywhere">{row.text}</p>
      {row.maker || row.source ? (
        <p className="text-label text-ink-quiet wrap-anywhere">
          {/* eslint-disable-next-line @next/next/no-img-element -- our own small copy */}
          {row.makerIcon?.src ? <img src={row.makerIcon.src} alt="" className="mr-1 inline-block h-4 w-4 object-cover align-text-bottom" /> : null}
          {[row.maker, row.source].filter(Boolean).join(' · ')}
        </p>
      ) : null}
      {row.details ? <p className="text-label text-ink-quiet">{row.details}</p> : null}
      <div className="mt-2 flex flex-wrap items-center gap-1">
        {open}
        {item !== undefined && queueLink(item) !== null ? (
          <button type="button" onClick={() => onQueue(item)} className={PLATE} {...explain('Adds this to your queue, to play after what is on.', 'Q does the same while the row is picked.')}>
            [ + QUEUE ]
          </button>
        ) : null}
        {item !== undefined ? <WatchLaterKey key={item.id} item={item} link={rowAddresses(item).link} picture={rowAddresses(item).thumb} /> : null}
      </div>
      {row.about?.words ? <p className="mt-2 line-clamp-6 text-prose text-ink wrap-anywhere">{row.about.words}</p> : null}
      {item?.media !== undefined ? <TmdbCredit /> : null}
    </aside>
  );
}
