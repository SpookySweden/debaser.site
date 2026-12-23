'use client';

import type { ReactNode } from 'react';
import { ROW_LAYOUT, rowTitleId } from './card-parts';
import type { RowModel } from './card-sections';

/**
 * The frame every card shares (MEDIA redesign phase 1): the list item, the layout of its picture and its words for the
 * view, and the feed's data attributes. What stands in it - the picture, the words, the players - comes from the kind's
 * body (MediaCard.tsx), so each kind can lay itself out without touching the frame.
 */
export default function MediaCardFrame({ m, picture, body, foot }: { m: RowModel; picture: ReactNode; body: ReactNode; foot: ReactNode }) {
  const { item, view, full, feedWhy, reading, barDrag } = m;
  return (
    <li {...barDrag.grip} onKeyDown={(event) => { if ((event.key === 'b' || event.key === 'B') && !event.altKey && !event.ctrlKey && !event.metaKey && !(event.target instanceof HTMLInputElement) && !(event.target instanceof HTMLTextAreaElement)) { event.preventDefault(); barDrag.send(); } }} className={`rule-pixel ${full ? 'py-2' : 'py-1'} ${view === 'grid' ? 'media-card min-w-0' : ''}${m.menuBelow ? ' relative' : ''}`} aria-labelledby={view === 'grid' ? rowTitleId(item.id) : undefined} data-view={m.shown} data-feed-lane={m.feedLane} data-feed-block={feedWhy?.block} data-feed-why={feedWhy?.why} data-reading={reading ? item.platform : undefined} {...m.host?.data?.card}>
      <div className={ROW_LAYOUT[view]}>
        {picture}
        <div className={view === 'grid' ? 'contents' : full ? 'min-w-0 flex-1' : 'flex min-w-0 flex-1 items-center gap-2'}>{body}</div>
      </div>
      {foot}
    </li>
  );
}
