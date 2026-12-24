'use client';

import Link from 'next/link';
import { useEffect, useRef, type PointerEvent } from 'react';
import { askToSee } from '../../lib/seeing/ask';
import { KEY_FOCUS } from '../../lib/ui/controls';
import type { RowLogo } from '../../lib/web/icons/hosts';
import type { Ranks } from '../../lib/search/sort';
import RowPicture from './RowPicture';
import type { WebStreamItem } from '../../lib/web/dedupe';

export type Row = {
  key: string;
  href: string;
  /** The title, or the whole line of somebody's words. Plain text. */
  text: string;
  /** Who made it, or the site it is on. */
  maker?: string;
  /** The maker's own picture (SERVER's copy): its room is held from the start. */
  makerIcon?: { ref: string; src?: string };
  /** Where it is from (YOUTUBE, INTERNET ARCHIVE): never cut off by a long title. */
  source?: string;
  /** The site's own logo (SERVER's copy), or its letters until there is one. It stands for `source`, which is then only heard. */
  logo?: RowLogo & { src?: string };
  /** The facts at the right edge (row-details.ts); empty or absent draws nothing. */
  details?: string;
  /** Leaves the site, in a new tab. */
  outside?: boolean;
  /** Opened in BROWSER by the press itself: a link alone waits for GO there. */
  see?: string;
  /** What SORT and the filters go by. */
  ranks?: Ranks;
  /** More for the PREVIEW pane: the source's own words (plain text), a picture of ours, or the result itself. */
  about?: { words?: string; picture?: string; item?: WebStreamItem };
};

/** How the window walks the rows by keyboard: only the picked one is a tab stop. `shown`: PREVIEW is showing it. */
export type RowPick = { id: string; tabbable: boolean; shown: boolean; onPick: (id: string) => void };

const ROW = `flex flex-wrap items-baseline gap-x-2 py-0.5 text-prose text-ink hover:underline ${KEY_FOCUS}`;
/** The pointer picks a row once it rests there, so crossing rows on the way to PREVIEW's keys changes nothing. */
const REST_MS = 150;

/**
 * One result. The facts sit at the right edge, and go under the title when the window is too narrow for both: the title side
 * keeps its width first (`basis-96`) and a maker's name takes a quarter at most, so a title is never squeezed to two letters.
 */
export default function SearchRow({ row, onLeave, pick, pictures = false }: { row: Row; onLeave: () => void; pick?: RowPick; pictures?: boolean }) {
  const resting = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(resting.current), []);
  const walk =
    pick === undefined
      ? {}
      : {
          'data-search-row': pick.id,
          tabIndex: pick.tabbable ? 0 : -1,
          'aria-current': pick.shown || undefined,
          onFocus: () => pick.onPick(pick.id),
          // Moving, not entering: a list scrolling under a still pointer picks nothing.
          onPointerMove: (event: PointerEvent<HTMLAnchorElement>) => {
            const node = event.currentTarget;
            clearTimeout(resting.current);
            resting.current = setTimeout(() => {
              pick.onPick(pick.id);
              // Q and L act on the row with the keyboard, so it follows the pointer when a row has it.
              if (document.activeElement !== node && document.activeElement?.hasAttribute('data-search-row')) node.focus({ preventScroll: true });
            }, REST_MS);
          },
          onPointerLeave: () => clearTimeout(resting.current),
        };
  const look = pick?.shown ? `${ROW} bg-pointed` : ROW;
  const words = (
    <>
      <span className="flex min-w-0 flex-1 basis-96 items-baseline gap-x-1 whitespace-nowrap">
        {row.logo ? (
          // Its room is held with or without the icon, so nothing moves when one arrives.
          <span aria-hidden="true" title={row.source} className="flex h-4 w-6 shrink-0 items-center justify-center self-center text-label text-ink-quiet" data-row-logo={row.logo.host}>
            {/* eslint-disable-next-line @next/next/no-img-element -- our own small copy */}
            {row.logo.src ? <img src={row.logo.src} alt="" className="h-4 w-4 object-contain" /> : row.logo.letters}
          </span>
        ) : null}
        <span className="min-w-0 truncate">{row.text}</span>
        {row.maker ? (
          <span className="max-w-1/4 min-w-0 shrink-0 truncate" data-row-maker>
            ·{' '}
            {row.makerIcon === undefined ? null : (
              <span aria-hidden="true" className="inline-block h-4 w-4 align-text-bottom" data-row-maker-icon>
                {/* eslint-disable-next-line @next/next/no-img-element -- our own small copy */}
                {row.makerIcon.src ? <img src={row.makerIcon.src} alt="" className="h-4 w-4 object-cover" /> : null}
              </span>
            )}{' '}
            {row.maker}
          </span>
        ) : null}
        {row.source ? <span className={row.logo ? 'sr-only' : 'shrink-0'}>· {row.source}</span> : null}
        {row.outside ? <span className="shrink-0">↗</span> : null}
      </span>
      {row.details ? (
        <span className="ml-auto text-label text-ink-quiet" data-row-details>
          {row.details}
        </span>
      ) : null}
    </>
  );
  // With PICTURES on, the title and facts stand together beside the picture.
  const laid = pictures ? (
    <>
      <RowPicture item={row.about?.item} picture={row.about?.picture} />
      <span className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-2">{words}</span>
    </>
  ) : (
    words
  );
  return row.outside ? (
    <a href={row.href} target="_blank" rel="noopener noreferrer" className={look} {...walk}>
      {laid}
    </a>
  ) : (
    <Link
      href={row.href}
      prefetch={row.see === undefined ? undefined : false}
      onClick={() => {
        if (row.see !== undefined) askToSee(row.see);
        onLeave();
      }}
      className={look}
      {...walk}
    >
      {laid}
    </Link>
  );
}
