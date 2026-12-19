'use client';

import { useContext } from 'react';
import type { WebStreamItem } from '../../lib/web/dedupe';
import type { FeedLane } from '../../lib/web/feed-rank';
import type { ExtraHosts } from '../../lib/web/row-addresses';
import { OnWatchLater } from '../WatchLaterKey';
import { CardDetails, CardPlayers } from './card-sections';
import DenseLine from './DenseLine';
import { BODIES } from './kind-bodies';
import MediaCardFrame from './MediaCardFrame';
import { useMediaRow } from './use-media-row';
import { cardKind, type FeedWhy } from './card-parts';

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
  // On the reader's own WATCH LATER everything they saved shows, a Short too: hidden there, it would be lost without a word.
  const ownList = useContext(OnWatchLater) !== null;
  // No YouTube Shorts anywhere else in MEDIA (shorts-client.ts; Luke, 2026-11-14): a marked Short never draws.
  if (m.hiddenShort && !ownList) return null;
  // DENSE draws a catalogue line of its own; every other view is the shared frame around the kind's body.
  if (m.shown === 'dense') return <DenseLine m={m} />;
  const { picture, body } = BODIES[cardKind(item)]({ m, onCreator });
  return (
    <MediaCardFrame
      m={m}
      picture={picture}
      body={body}
      foot={
        <>
          <CardPlayers m={m} />
          <CardDetails m={m} />
        </>
      }
    />
  );
}
