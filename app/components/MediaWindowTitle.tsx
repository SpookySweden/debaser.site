'use client';

import { useEffect, useRef, type KeyboardEvent } from 'react';
import { PLATE } from '../lib/ui/controls';
import { explain } from '../lib/ui/explain';
import type { WebStreamItem } from '../lib/web/dedupe';
import type { MediaInfo } from '../lib/web/media-titles';
import { mediaCardTitleId } from '../lib/web/media-window';
import WebMediaRow, { KinoRow } from './WebMediaRow';

/**
 * TITLE, the MEDIA window's view of one film or show (R1205-10 stage 5, SPEC-media-window.md; coordinator-1206's GO, (c): "The
 * TITLE view goes in the window"). A KINO title or a media server's title has more to choose than a press can say (which server,
 * which episode, the free copies, the services), so its card opens this view in WATCHING's place, and it draws the MEDIA page's
 * own row whole: `KinoRow` for a title no server holds, `WebMediaRow` for one a server holds, with the WATCH key and every way to
 * watch. BACK, or Esc, returns to the grid where you were; the next Esc does what it did before (the window's own).
 */
export default function MediaWindowTitle({ item, onBack }: { item: WebStreamItem & { media: MediaInfo }; onBack: () => void }) {
  const back = useRef<HTMLButtonElement>(null);
  // The keyboard on BACK, so Esc is heard here and never reaches the window (WATCHING's way).
  useEffect(() => {
    back.current?.focus({ preventScroll: true });
  }, []);
  /** Esc anywhere in the view but a menu or list that keeps its own (they mark the key as used): back to the grid. */
  const onKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Escape' || event.defaultPrevented) return;
    event.preventDefault();
    onBack();
  };
  const titleId = `${mediaCardTitleId(item.id)}-title`;
  const show = item.media.type === 'tv';

  return (
    <div className="flex min-h-0 flex-1 flex-col" onKeyDown={onKey} data-media-window-title={item.id} data-keeps-escape>
      <div className="dock-gap-foot min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-1 pb-4" data-media-window-title-scroll>
        <div className="flex flex-wrap items-center gap-2 border border-ink-plate bg-paper px-1 py-1">
          <button ref={back} type="button" onClick={onBack} className={PLATE} data-media-window-title-back {...explain('Back to the grid, where you were.', 'Key: Esc.')}>
            ← BACK
          </button>
          <p className="min-w-0 flex-1 truncate text-label font-strong text-ink">{show ? 'SHOW' : 'FILM'}</p>
        </div>
        <ul aria-labelledby={titleId} className="pt-1">
          {item.media.copies.length > 0 ? <WebMediaRow item={item} titleId={titleId} /> : <KinoRow item={item} titleId={titleId} />}
        </ul>
      </div>
    </div>
  );
}
