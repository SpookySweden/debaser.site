'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useSyncExternalStore } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
  closeQueues,
  openQueues,
  queueTabRequested,
  queuesRequested,
  queueWindowServerState,
  queueWindowState,
  showQueueTab,
  subscribeToQueueWindow,
  type QueueTab,
} from '../lib/audio/queue-window';
import { useCatalogue } from '../lib/media/catalogue';
import { PLATE_LINK } from '../lib/ui/controls';
import { useNow } from '../lib/ui/use-now';
import { useBesidePanel } from '../lib/ui/beside-panel';
import { ownRoomState, subscribeToOwnRoom } from '../lib/watch/own-room-client';
import { roomIsLive } from '../lib/watch/rules';
import { useWatchRoom } from '../lib/watch/use-watch-room';
import { useAuth } from './AuthProvider';
import DockWindow from './DockWindow';
import QueuePlaylists from './QueuePlaylists';
import { useMusicPlayer } from './MusicPlayerProvider';
import RadioLoops from './RadioLoops';
import StreamQueueWindow from './StreamQueueWindow';
import { explain } from '../lib/ui/explain';

/**
 * The queue window: your room's queue, your playlists, and where you have been, in three tabs (SPEC-rooms-queues.md).
 *
 * Drawn once, in `layout.tsx`, outside the page - which is what makes it a window rather than a page:
 * opening it or switching a tab re-renders *this*, and the board behind it is not touched at all. The
 * archive and the arcade keep the same arrangement, and `app/lib/audio/queue-window.ts` holds the state
 * so no page has to know the window exists.
 *
 * QUEUE (it read UP NEXT until 2026-11-29: that name is the three picks' now) is your own room's queue, the same queue window a live room has (`StreamQueueWindow`), drawn
 * without a frame of its own: search, add, reorder, take out. It is kept on your account, or in this
 * browser for a signed-out visitor. PLAYLISTS is your saved queues (`QueuePlaylists.tsx`). RADI-OH is the plates of what you played lately, as before. The list
 * of live rooms that used to be the second tab is on the STREAM page's ROOMS tab, where the same list
 * already was; GO PUBLIC is gone, and GO LIVE is how people are let in.
 *
 * **The tabs are the width of the window rather than of their labels.** A tab strip whose tabs are only
 * as wide as their words reads as a row of links; these are `flex-1`, so the strip is equal cells and
 * the window below is visibly one thing with two faces.
 *
 * **Both screens stay mounted**, and the one that is not on is hidden, for the reason `MusicWindow`
 * gives: the browser keeps a search box, a filter and a scroll position, and unmounting to switch would
 * throw all of it away.
 */
/** Its first size, and the smallest it goes; it opens beside the side panel, not over its key (R1204-04). */
const QUEUE_WINDOW = { size: { w: 736, h: 600 }, min: { w: 420, h: 260 } };

export default function QueueWindow() {
  const state = useSyncExternalStore(subscribeToQueueWindow, queueWindowState, queueWindowServerState);
  const search = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();

  /** The query as it stands, without the `?`. */
  const asked = search.toString();
  const query = asked.length === 0 ? '' : `?${asked}`;

  // Read whenever the address changes rather than only as the window mounts: the window and the board
  // share a route, so a link to `/forum?queues=1` changes the query without remounting anything.
  useEffect(() => {
    if (queuesRequested(query)) openQueues(queueTabRequested(query));
  }, [query]);

  /** Closes the window, and spends the address with it, so the same link works twice. */
  const close = useCallback(() => {
    closeQueues();

    if (queuesRequested(query)) router.replace(pathname);
  }, [pathname, query, router]);

  /**
   * Switches tab *and* rewrites the address, so the tab a reader is looking at is the one a reload
   * brings them back to.
   *
   * `scroll: false` because this is a change *within* a window that is already open: letting the router
   * jump to the top of the board would move the thread the reader is reading, which is the one thing a
   * docked window exists to avoid.
   */
  const show = useCallback(
    (tab: QueueTab) => {
      showQueueTab(tab);
      router.replace(tab === 'queues' ? `${pathname}?queues=1` : `${pathname}?queues=${tab === 'third' ? 'playlists' : tab}`, { scroll: false });
    },
    [pathname, router],
  );

  useBesidePanel('queue', QUEUE_WINDOW, state.open);
  if (!state.open) return null;

  // The middle tab (`third` in the store, `?queues=playlists` in the address) is PLAYLISTS: your saved queues.
  const tab = state.tab;

  return (
    <DockWindow
      title="QUEUE"
      foldKey="queue"
      onClose={close}
      id="queue"
      defaultSize={QUEUE_WINDOW.size}
      minSize={QUEUE_WINDOW.min}
      status="YOUR ROOM"
    >
      <div className="mb-2 flex items-stretch gap-1" role="tablist" aria-label="Queue screens">
        <QueueTabPlate label="QUEUE" selected={tab === 'queues'} onSelect={() => show('queues')} />
        <QueueTabPlate label="PLAYLISTS" selected={tab === 'third'} onSelect={() => show('third')} />
        <QueueTabPlate label="RADI-OH" selected={tab === 'radio'} onSelect={() => show('radio')} />
      </div>

      <div className={tab === 'queues' ? undefined : 'hidden'}>
        <OwnQueue onClose={close} />
      </div>

      {/* Drawn only while it is the tab on: it reads the library and the FILES catalogue, which the other tabs do not need. */}
      {tab === 'third' ? <QueuePlaylists /> : null}

      <div className={tab === 'radio' ? undefined : 'hidden'}>
        <RadioLoops />
      </div>
    </DockWindow>
  );
}

/**
 * QUEUE: your own room's queue. The room's keeper (`MusicRoomKeeper.tsx`) found or started the room; this reads the
 * same copy the bar plays from, so a song queued anywhere on the site is here at once.
 */
function OwnQueue({ onClose }: { onClose: () => void }) {
  const own = useSyncExternalStore(subscribeToOwnRoom, ownRoomState, ownRoomState);
  const { read } = useWatchRoom(own.roomId, { follow: false });
  const catalogue = useCatalogue();
  const itemsById = useMemo(() => new Map(catalogue.items.map((item) => [item.id, item])), [catalogue.items]);
  // In a live room the bar, the screen and this window are that room's (SPEC-rooms-queues.md, phase 3): the same
  // queue its own window shows, by the same rules (a crown adds straight in). The room's window keeps the copy fresh.
  const { user } = useAuth();
  const liveId = useMusicPlayer().room?.roomId ?? null;
  const liveRoom = useWatchRoom(liveId, { follow: false }).read;
  const now = useNow(5000);

  if (liveId !== null && user !== null && liveRoom !== undefined && liveRoom !== null && roomIsLive(liveRoom.room, now)) {
    return (
      <section aria-label="Your queue" data-own-room="live">
        <p className="border-b border-ink px-2 py-1 text-label font-bold text-ink" data-own-room-note="live">
          THE LIVE ROOM&apos;S QUEUE. YOUR OWN QUEUE WAITS FOR YOU UNTIL YOU LEAVE.
        </p>
        <StreamQueueWindow bare read={liveRoom} itemsById={itemsById} live userId={user.id} members={[]} nowLive onClose={onClose} />
      </section>
    );
  }

  if (own.roomId === null || read === undefined || read === null) {
    return <p className="p-3 text-label font-bold text-ink">READING YOUR QUEUE...</p>;
  }

  return (
    <section aria-label="Your queue" data-own-room={own.visitor ? 'browser' : 'account'}>
      {own.visitor ? (
        <p className="border-b border-ink px-2 py-1 text-label text-ink" data-own-room-note="visitor">
          KEPT IN THIS BROWSER ONLY.{' '}
          <Link href="/account" className={PLATE_LINK} {...explain('Goes to the account page to log in or make an account.', 'Signed out, your queue lives only in this browser.')}>
            [ LOG IN ]
          </Link>{' '}
          TO KEEP IT ON YOUR ACCOUNT.
        </p>
      ) : null}
      {own.waiting ? (
        <p role="status" className="border-b border-ink bg-bubble-pale px-2 py-1 text-label font-bold text-ink-bar" data-own-room-note="waiting">
          NOT SAVED YET: THE DATABASE CAN&apos;T BE REACHED. IT CARRIES ON HERE AND SAVES WHEN IT CAN.
        </p>
      ) : null}
      {own.note ? (
        <p role="alert" className="border-b border-ink bg-bubble-pale px-2 py-1 text-label font-bold text-ink-bar" data-own-room-note="refused">
          {own.note}
        </p>
      ) : null}
      {/* Your own room is always open to you: nothing about it waits on a host being there. */}
      <StreamQueueWindow bare read={read} itemsById={itemsById} live userId={own.hostId} members={[]} nowLive={false} onClose={onClose} />
    </section>
  );
}

/** One tab: an equal cell of the strip, pressed in while its screen is the one on. */
function QueueTabPlate({
  label,
  selected,
  onSelect,
}: {
  label: string;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={selected}
      onClick={onSelect}
      {...explain(({ QUEUE: 'Shows what plays next: your queue, or the live room\'s.', PLAYLISTS: 'Shows your playlists, to play one or add it to the queue.', 'RADI-OH': 'Shows RADI-OH: what you have been listening to lately, kept so you can jump straight back in.' } as Record<string, string>)[label] ?? 'Shows this screen of the queue window.', 'One screen of the queue window at a time.')}
      className={`min-w-0 flex-1 cursor-pointer truncate px-2 py-1 text-key tracking-wide max-sm:min-h-tap max-sm:px-3 max-sm:text-sm ${
        selected
          ? 'key key-fill [--key-fill:var(--color-ink)] text-paper'
          : 'key'
      }`}
    >
      [ {label} ]
    </button>
  );
}
