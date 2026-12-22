'use client';

import Link from 'next/link';
import { PLATE } from '../../lib/ui/controls';
import { explain } from '../../lib/ui/explain';
import SplitKey from '../SplitKey';
import WatchLaterKey from '../WatchLaterKey';
import { KeptMark } from '../KeepOfflineKey';
import { DATE_INK, KIND_LABELS, rowTitleId } from './card-parts';
import { UnknownMark } from './UnknownMark';
import { CardDetails, CardPlayers, TAGS_SHOWN, type RowModel } from './card-sections';

/**
 * DENSE (MEDIA redesign phase 1): one catalogue line per result - the title, where it is from, its kind, its date, a few tags
 * and the quick keys (PLAY / QUEUE or READ, and DETAILS) - with the player and the DETAILS window under it as in every view.
 * No picture: the line is for scanning a long list. Every key is drawn, never revealed by a hover.
 */
export default function DenseLine({ m }: { m: RowModel }) {
  const { item, source, reading, kind, date, link, readable, opened, playHalf, queueHalf, detailsOpen, setDetailsOpen, infoKey, feedWhy, feedLane, barDrag, addresses } = m;
  const tags = (item.tags ?? []).filter((tag) => tag.trim() !== '');
  const from = reading ? (item.outlet ?? source) : source;
  return (
    <li {...barDrag.grip} onKeyDown={(event) => { if ((event.key === 'b' || event.key === 'B') && !event.altKey && !event.ctrlKey && !event.metaKey && !(event.target instanceof HTMLInputElement) && !(event.target instanceof HTMLTextAreaElement)) { event.preventDefault(); barDrag.send(); } }} className="rule-pixel py-1" data-view="dense" data-feed-lane={feedLane} data-feed-block={feedWhy?.block} data-feed-why={feedWhy?.why} data-reading={reading ? item.platform : undefined}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1" data-dense-line>
        <p id={rowTitleId(item.id)} dir="auto" tabIndex={-1} className="min-w-0 flex-1 basis-60 text-sm font-strong text-ink wrap-anywhere">
          {item.title}
          <KeptMark ask={{ thingId: item.id, url: link ?? null }} className="ml-1.5 text-label" />
        </p>
        <span className="whitespace-nowrap text-label text-ink-quiet" data-dense-source>{from}</span>
        <span className="whitespace-nowrap text-label text-ink-quiet" data-dense-kind>{kind === from ? KIND_LABELS[item.kind] : kind}</span>
        {item.live ? (
          <span className="bg-acid px-1 text-label font-bold text-ink-plate" data-live-mark>● LIVE</span>
        ) : (
          <time dateTime={item.publishedAt} className={`whitespace-nowrap text-label ${DATE_INK}`}>{date}</time>
        )}
        <UnknownMark item={item} />
        {/* A few tags on one cut line; every tag is in DETAILS. */}
        {tags.length === 0 ? null : (
          <span className="block max-w-xs truncate text-label text-ink-quiet" data-row-tags>
            {tags.slice(0, TAGS_SHOWN).join(' · ')}
            {tags.length > TAGS_SHOWN ? ` · +${tags.length - TAGS_SHOWN}` : ''}
          </span>
        )}
        <div className="flex flex-wrap items-center gap-1" data-row-keys>
          {readable ? (
            <Link href={`/read/${item.id}`} onClick={opened} className={PLATE} {...explain('Opens this book in the site\'s reader.', 'Read it here, page by page, with your place and highlights kept.')}>
              [ READ ]
            </Link>
          ) : playHalf !== null ? (
            <SplitKey label={`Play or queue "${item.title}"`} first={playHalf} second={queueHalf} />
          ) : queueHalf !== null ? (
            <SplitKey label={`Queue "${item.title}"`} first={queueHalf} second={null} />
          ) : null}
          <WatchLaterKey item={item} link={link} picture={addresses.thumb} />
          <button
            ref={infoKey}
            type="button"
            onClick={() => setDetailsOpen(true)}
            aria-haspopup="dialog"
            aria-expanded={detailsOpen}
            aria-label={`Details of "${item.title}"`}
            className={PLATE}
            {...explain("Opens this result's details: title, creator, description, date, kind and licence.", 'With the keys to play it, go to its own site or see its licence.')}
            data-dense-details
          >
            [ DETAILS ]
          </button>
        </div>
      </div>
      <CardPlayers m={m} />
      <CardDetails m={m} />
    </li>
  );
}
