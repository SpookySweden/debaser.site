'use client';

import { useEffect } from 'react';
import { PLATE_LINK } from '../../lib/ui/controls';
import type { WebStreamItem } from '../../lib/web/dedupe';
import { formatMediaTime } from '../../lib/watch/rules';
import { explain, NOTE } from '../../lib/ui/explain';
import PopoutWindow from '../PopoutWindow';
import { WebKeepKey } from '../WebDownloadKey';
import { FeedFace, type FeedWhy } from './card-parts';

/**
 * DETAILS (MEDIADETAILS, Luke 2026-11-20: "the i icon shows a pop up window with video details, recommendation details,
 * description, go to etc."): the row's facts in full, why it is here, the description, and the keys, in the site's one
 * pop-up window (PopoutWindow: X, Escape or a click outside closes it, and it takes the focus). Metadata only, as everywhere
 * in MEDIA: never a count or a rating. The platform's words are plain text, line breaks kept, never HTML.
 */
export function WebDetails({
  item,
  kind,
  date,
  from,
  link,
  goName,
  licence,
  why,
  keys,
  onClose,
}: {
  item: WebStreamItem;
  kind: string;
  date: string;
  from: readonly string[];
  /** The way out to the platform: the row's own checked address (rowAddresses), never a new one. */
  link: string | null;
  goName: string;
  licence: string | null | undefined;
  why: FeedWhy | undefined;
  keys: React.ReactNode;
  onClose: () => void;
}) {
  const length = item.durationSeconds !== undefined && item.durationSeconds > 0 ? formatMediaTime(item.durationSeconds) : null;
  const facts: { name: string; value: string; data?: string }[] = [
    { name: 'KIND', value: kind },
    // A thing on WATCH LATER carries no date (none was kept), so none is shown.
    ...(item.live || date !== '' ? [{ name: item.live ? 'NOW' : 'DATE', value: item.live ? '● LIVE' : date }] : []),
    ...(length === null ? [] : [{ name: 'LENGTH', value: length }]),
    { name: 'FROM', value: from.join(' · '), data: 'from' },
    // Every tag the platform gave (a card shows the first few).
    ...((item.tags ?? []).filter((tag) => tag.trim() !== '').length === 0 ? [] : [{ name: 'TAGS', value: (item.tags ?? []).filter((tag) => tag.trim() !== '').join(', ') }]),
  ];
  const faces = why?.people.filter((person) => !person.id.startsWith('anon:')).slice(0, 3) ?? [];
  // Escape shuts this window only: a row drawn inside another window (a letter's popout, LetterItemPopout.tsx) would otherwise
  // shut both, as every PopoutWindow listens on the document. Heard first, on the way down, and stopped there.
  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.stopPropagation();
      onClose();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose]);
  return (
    <PopoutWindow title="DETAILS" onClose={onClose} maxWidth="max-w-md" centred>
      <div className="flex flex-col gap-3" data-details>
        <div>
          <p dir="auto" className="text-sm font-strong text-ink wrap-anywhere">{item.title}</p>
          {item.creator ? <p className="text-label text-ink wrap-anywhere">{item.creator}</p> : null}
        </div>
        <dl className="flex flex-col gap-0.5 text-label">
          {facts.map((fact) => (
            <div key={fact.name} className="flex gap-2" data-details-from={fact.data === 'from' ? '' : undefined}>
              <dt className="w-16 shrink-0 text-ink">{fact.name}</dt>
              <dd className="min-w-0 font-strong text-ink wrap-anywhere">{fact.value}</dd>
            </div>
          ))}
        </dl>
        {why === undefined ? null : (
          <div className="flex flex-col gap-0.5" data-details-why>
            <p className="text-label text-ink">WHY IT IS HERE</p>
            <p className="flex min-w-0 flex-wrap items-center gap-1 text-label font-strong text-ink">
              {faces.map((person) => (
                <FeedFace key={person.id} person={person} />
              ))}
              <span className="min-w-0 break-words">{why.why}</span>
            </p>
          </div>
        )}
        {item.description ? (
          <p dir="auto" className="whitespace-pre-line text-label text-ink wrap-anywhere" data-details-description>
            {item.description}
          </p>
        ) : null}
        <div className="flex flex-wrap items-center gap-1">
          {keys}
          {/* KEEP OFFLINE: a MEDIA window card has it here, not on its picture (R1206-18). */}
          <WebKeepKey item={item} />
          {link === null ? null : (
            <a href={link} target="_blank" rel="noopener noreferrer nofollow" aria-label={`Open "${item.title}" on ${goName} (new tab)`} className={PLATE_LINK} data-details-go {...explain(`Opens this on ${goName}, its own site.`, 'For what the site does not show here: comments, the full page, the platform\'s own player.', NOTE.leaves)}>
              {`[ GO TO ${goName} ↗ ]`}
            </a>
          )}
          {licence ? (
            <a href={licence} target="_blank" rel="noopener noreferrer nofollow" aria-label={`Licence for "${item.title}" (new tab)`} className={PLATE_LINK} {...explain('Opens the licence this work is shared under.', 'Says how it may be used and shared, and who to credit.', NOTE.leaves)}>
              [ LICENCE ↗ ]
            </a>
          ) : null}
        </div>
      </div>
    </PopoutWindow>
  );
}
