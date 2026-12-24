'use client';

import Link from 'next/link';
import { askToSee } from '../../lib/seeing/ask';
import type { WebStreamItem } from '../../lib/web/dedupe';

export type Row = {
  key: string;
  href: string;
  /** The title, or the whole line of somebody's words. Plain text. */
  text: string;
  /** Who made it, or the site it is on. */
  maker?: string;
  /** Where it is from (YOUTUBE, INTERNET ARCHIVE): never cut off by a long title. */
  source?: string;
  /** The facts at the right edge (row-details.ts); empty or absent draws nothing. */
  details?: string;
  /** Leaves the site, in a new tab. */
  outside?: boolean;
  /** Opened in BROWSER by the press itself: a link alone waits for GO there. */
  see?: string;
  /** More for the PREVIEW pane: the source's own words (plain text), a picture of ours, or the result itself. */
  about?: { words?: string; picture?: string; item?: WebStreamItem };
};

/** How the window walks the rows by keyboard: only the picked one is a tab stop. */
export type RowPick = { id: string; tabbable: boolean; onPick: (id: string) => void };

const ROW = 'flex flex-wrap items-baseline gap-x-2 py-0.5 text-prose text-ink hover:underline';

/**
 * One result. The facts sit at the right edge, and go under the title when the window is too narrow for both: the title side
 * keeps its width first (`basis-96`) and a maker's name takes a quarter at most, so a title is never squeezed to two letters.
 */
export default function SearchRow({ row, onLeave, pick }: { row: Row; onLeave: () => void; pick?: RowPick }) {
  const walk = pick === undefined ? {} : { 'data-search-row': pick.id, tabIndex: pick.tabbable ? 0 : -1, onFocus: () => pick.onPick(pick.id), onPointerEnter: () => pick.onPick(pick.id) };
  const words = (
    <>
      <span className="flex min-w-0 flex-1 basis-96 items-baseline gap-x-1 whitespace-nowrap">
        <span className="min-w-0 truncate">{row.text}</span>
        {row.maker ? (
          <span className="max-w-1/4 min-w-0 shrink-0 truncate" data-row-maker>
            · {row.maker}
          </span>
        ) : null}
        {row.source ? <span className="shrink-0">· {row.source}</span> : null}
        {row.outside ? <span className="shrink-0">↗</span> : null}
      </span>
      {row.details ? (
        <span className="ml-auto text-label text-ink-quiet" data-row-details>
          {row.details}
        </span>
      ) : null}
    </>
  );
  return row.outside ? (
    <a href={row.href} target="_blank" rel="noopener noreferrer" className={ROW} {...walk}>
      {words}
    </a>
  ) : (
    <Link
      href={row.href}
      prefetch={row.see === undefined ? undefined : false}
      onClick={() => {
        if (row.see !== undefined) askToSee(row.see);
        onLeave();
      }}
      className={ROW}
      {...walk}
    >
      {words}
    </Link>
  );
}
