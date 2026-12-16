'use client';

import type { WebStreamItem } from '../../lib/web/dedupe';
import type { FeedLane } from '../../lib/web/feed-rank';
import type { ExtraHosts } from '../../lib/web/row-addresses';
import { CardDetails, CardFacts, CardKeys, CardMore, CardPlayers, CardThumb, CardTitle } from './card-sections';
import MediaCardFrame from './MediaCardFrame';
import { useMediaRow } from './use-media-row';
import type { FeedWhy } from './card-parts';

/**
 * `found`: a result of a search everywhere or a pasted link, not (yet) in the stream. Opening one (PLAY,
 * DISCUSS, WATCH) asks for it to be saved into the stream (save-opened.ts); DISCUSS is offered only while that
 * saving is on, so a thread is never filed under an item that will not arrive.
 */
export function WebRow({
  item,
  extraHosts,
  found,
  onCreator,
  feedLane,
  feedWhy,
}: {
  item: WebStreamItem;
  extraHosts: ExtraHosts;
  found: boolean;
  /** In MEDIA's default feed: which of its sources placed this row (feed-mix.ts), as a data attribute only. */
  feedLane?: FeedLane;
  /** In MEDIA's default feed: why this row is here, in plain words, and the faces of the people who are the reason. */
  feedWhy?: FeedWhy;
  /** The creator's name is a key: everything from them (`from:`), like a name on the forum. */
  onCreator: (name: string) => void;
}) {
  const m = { ...useMediaRow(item, extraHosts, found, feedWhy), feedLane };
  // No YouTube Shorts anywhere in MEDIA (shorts-client.ts; Luke, 2026-11-14): a marked Short never draws.
  if (m.hiddenShort) return null;
  return (
    <MediaCardFrame
      m={m}
      picture={<CardThumb m={m} />}
      body={
        <>
          <CardTitle m={m} onCreator={onCreator} />
          <div className={m.full && m.view !== 'grid' ? 'mt-1 flex flex-wrap items-center gap-x-3 gap-y-1' : 'contents'}>
            <CardFacts m={m} />
            <CardKeys m={m} />
          </div>
          <CardMore m={m} />
        </>
      }
      foot={
        <>
          <CardPlayers m={m} />
          <CardDetails m={m} />
        </>
      }
    />
  );
}
