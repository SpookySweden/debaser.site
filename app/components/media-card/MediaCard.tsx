'use client';

import { useContext } from 'react';
import type { WebStreamItem } from '../../lib/web/dedupe';
import type { FeedLane } from '../../lib/web/feed-rank';
import type { MediaView } from '../../lib/web/media-view';
import type { ExtraHosts } from '../../lib/web/row-addresses';
import { OnWatchLater } from '../WatchLaterKey';
import { CardDetails, CardPlayers } from './card-sections';
import DenseLine from './DenseLine';
import { BODIES } from './kind-bodies';
import MediaCardFrame from './MediaCardFrame';
import { useMediaRow } from './use-media-row';
import { cardKind, type CardHost, type FeedWhy } from './card-parts';

const none = () => undefined;
const NO_BAR: ReturnType<typeof useMediaRow>['barDrag'] = { grip: { onPointerDown: none, onDragStart: none }, send: none };

/** What a host's card has of its place's own instead of the item's: its picture, what a drag does, and names of its own on the page. */
function hostsOwn(row: ReturnType<typeof useMediaRow>, { own, bar, place }: CardHost) {
  return {
    ...(own === undefined ? {} : { thumb: own.picture, onThumbFailed: none }),
    ...(bar === undefined ? {} : { barDrag: bar ?? NO_BAR }),
    ...(place === undefined ? {} : { item: { ...row.item, id: `${place}:${row.item.id}` }, thingId: row.item.id, moreId: `${place}-${row.moreId}` }),
  };
}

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
  view,
  host,
  menuBelow,
}: {
  item: WebStreamItem;
  extraHosts: ExtraHosts;
  found: boolean;
  /** In MEDIA's default feed: which of its sources placed this row (feed-mix.ts), as a data attribute only. */
  feedLane?: FeedLane;
  /** In MEDIA's default feed: why this row is here, in plain words, and the faces of the people who are the reason. */
  feedWhy?: FeedWhy;
  /** The creator's name is a key: everything from them (`from:`), like a name on the forum. Without it the name is plain words. */
  onCreator?: (name: string) => void;
  /** Always this view, for a place that is not MEDIA; without it, the view the reader keeps for MEDIA. */
  view?: MediaView;
  /** Another place's keys instead of MEDIA's (card-parts.tsx). */
  host?: CardHost;
  /** The dots' keys open under the card, all of them at once, instead of over its picture: for a place where one card stands on its own. */
  menuBelow?: boolean;
}) {
  const row = useMediaRow(item, extraHosts, found, feedWhy, view);
  const m = { ...row, feedLane, host, menuBelow, ...(host === undefined ? {} : hostsOwn(row, host)) };
  // On the reader's own WATCH LATER everything they saved shows, a Short too: hidden there, it would be lost without a word.
  // Another place's list (a host's) has already counted what it shows, so there it draws too.
  const ownList = useContext(OnWatchLater) !== null || host !== undefined;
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
        // A host opens the thing in its own place: no player and no DETAILS window under the card.
        host !== undefined ? null : <>
          <CardPlayers m={m} />
          <CardDetails m={m} />
        </>
      }
    />
  );
}
