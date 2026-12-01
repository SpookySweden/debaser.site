'use client';

import Link from 'next/link';
import { useMemo, useRef, useState, useSyncExternalStore, type KeyboardEvent, type PointerEvent } from 'react';
import { useCatalogue } from '../../../lib/media/catalogue';
import { useNow } from '../../../lib/ui/use-now';
import { ownRoomState, subscribeToOwnRoom } from '../../../lib/watch/own-room-client';
import { isTrustedPicture } from '../../../lib/watch/pictures';
import { repositoryFor } from '../../../lib/watch/repository';
import { dropSlot, moveInQueue, placeInQueue, queueRights, roomIsLive, seriesRows, upcomingUnits, type QueueUnit } from '../../../lib/watch/rules';
import type { WatchQueueEntry, WatchRoomRead } from '../../../lib/watch/types';
import { applyLocalChange, useWatchRoom } from '../../../lib/watch/use-watch-room';
import { useAuth } from '../../AuthProvider';
import { useMusicPlayer } from '../../MusicPlayerProvider';

/**
 * QUEUE on the phone (SPEC-android-app.md, step 5: "reordering by handles"): your own room's queue, the same copy the
 * desktop's QUEUE window and the music bar read (`MusicRoomKeeper` finds or starts the room), so a song queued anywhere is
 * here at once. Each row still to play has a handle to drag it to a new place, ▲ ▼ for one place at a time, and × to take
 * it out; the moves are the desktop's own (`placeInQueue`, `moveInQueue`, the room's repository). In a live room the queue
 * is that room's, by its rules (a crown arranges it), as on the desktop.
 */
export default function PhoneQueue() {
  const own = useSyncExternalStore(subscribeToOwnRoom, ownRoomState, ownRoomState);
  const { read } = useWatchRoom(own.roomId, { follow: false });
  const { user } = useAuth();
  const liveId = useMusicPlayer().room?.roomId ?? null;
  const liveRoom = useWatchRoom(liveId, { follow: false }).read;
  const now = useNow(5000);

  if (liveId !== null && user !== null && liveRoom !== undefined && liveRoom !== null && roomIsLive(liveRoom.room, now)) {
    return (
      <section aria-label="Your queue" data-own-room="live">
        <p className="phone-music-line" data-own-room-note="live">
          THE LIVE ROOM&apos;S QUEUE. YOUR OWN QUEUE WAITS FOR YOU UNTIL YOU LEAVE.
        </p>
        <QueueList read={liveRoom} userId={user.id} />
      </section>
    );
  }

  if (own.roomId === null || read === undefined || read === null) {
    return <p className="phone-music-line">READING YOUR QUEUE...</p>;
  }

  return (
    <section aria-label="Your queue" data-own-room={own.visitor ? 'browser' : 'account'}>
      {own.visitor ? (
        <p className="phone-music-line" data-own-room-note="visitor">
          KEPT IN THIS BROWSER ONLY.{' '}
          <Link href="/m/account" className="phone-way-out-link" data-explain="Goes to the account screen to log in or make an account. Signed out, your queue lives only in this browser.">
            LOG IN
          </Link>{' '}
          TO KEEP IT ON YOUR ACCOUNT.
        </p>
      ) : null}
      {own.waiting ? (
        <p role="status" className="phone-music-line" data-own-room-note="waiting">
          NOT SAVED YET: THE DATABASE CAN&apos;T BE REACHED. IT CARRIES ON HERE AND SAVES WHEN IT CAN.
        </p>
      ) : null}
      {own.note ? (
        <p role="alert" className="phone-music-line" data-own-room-note="refused">
          {own.note}
        </p>
      ) : null}
      <QueueList read={read} userId={own.hostId} />
    </section>
  );
}

/** A drag in progress: which unit, where the finger is, and the slot it would land in. */
type Drag = { key: string; pointerId: number; slot: number; y: number };

/** The list itself, for whichever room's queue is on: what plays now, then every unit still to play. */
export function QueueList({ read, userId }: { read: WatchRoomRead; userId: string | null }) {
  const catalogue = useCatalogue();
  const itemsById = useMemo(() => new Map(catalogue.items.map((item) => [item.id, item])), [catalogue.items]);
  const rights = queueRights(read.room, read.crowns, userId, true);
  const repository = repositoryFor(read.room.id);
  const roomId = read.room.id;
  const [problem, setProblem] = useState<string | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const list = useRef<HTMLOListElement>(null);

  const titleOf = (entry: WatchQueueEntry): string =>
    entry.link !== null
      ? entry.link.kind === 'audio'
        ? `♪ ${entry.link.title}`
        : entry.link.kind === 'picture'
          ? `▣ ${isTrustedPicture(entry.link.url) ? '' : 'OUTSIDE :: '}${entry.link.title}`
          : entry.link.title
      : entry.mediaItemId
        ? (itemsById.get(entry.mediaItemId)?.title ?? 'A FILE NOT HELD')
        : 'A FILE NO LONGER HELD';
  const unitTitle = (unit: QueueUnit): string => (unit.series ? (unit.entries[0].series?.title ?? titleOf(unit.entries[0])) : titleOf(unit.entries[0]));

  const current = read.room.currentEntryId === null ? undefined : read.queue.find((entry) => entry.id === read.room.currentEntryId);
  const units = upcomingUnits(read.queue);
  // A series that has started keeps its episodes still to come at the top: they play on before anything moved above them.
  const fixedFirst = units.length > 0 && units[0].series && read.queue.some((entry) => entry.playedAt !== null && entry.series?.id === units[0].entries[0].series?.id) ? 1 : 0;

  const fail = (fallback: string) => (failure: unknown) => setProblem(failure instanceof Error ? failure.message : fallback);

  /** A drop: the places `placeInQueue` gives, drawn at once and read again if the store refuses (the desktop's `place`). */
  function place(key: string, slot: number) {
    void write(placeInQueue(read.queue, key, slot));
  }

  /**
   * New places, drawn at once and read again if the store refuses. ▲ ▼ go this way too: this screen reads the room without
   * following it (`follow: false`), so a write alone would not show until the next read (the drive caught ▼ doing nothing).
   */
  async function write(moves: ReturnType<typeof placeInQueue>) {
    if (userId === null || moves.length === 0) return;
    setProblem(null);
    for (const move of moves) {
      const rows = move.series === true ? seriesRows(read.queue, move.id) : read.queue.filter((candidate) => candidate.id === move.id);
      for (const entry of rows) applyLocalChange(roomId, { kind: 'entry', entry: { ...entry, position: move.position, inQueue: entry.inQueue || move.pull === true } });
    }
    try {
      await repository.reorderQueue(moves, userId);
    } catch (failure) {
      applyLocalChange(roomId, { kind: 'refresh' });
      fail('THE QUEUE COULD NOT BE REORDERED.')(failure);
    }
  }

  function step(key: string, direction: -1 | 1) {
    void write(moveInQueue(read.queue, key, direction));
  }

  function takeOut(unit: QueueUnit) {
    if (userId === null) return;
    setProblem(null);
    const series = unit.series ? unit.entries[0].series : null;
    if (series) {
      const rows = seriesRows(read.queue, series.id);
      void repository
        .removeSeries(series.id, userId)
        .then(() => {
          for (const entry of rows) applyLocalChange(roomId, { kind: 'removed', table: 'queue', id: entry.id });
        })
        .catch(fail('THE SERIES COULD NOT BE TAKEN OUT.'));
      return;
    }
    const entry = unit.entries[0];
    void repository
      .removeFromQueue(entry.id, userId)
      .then(() => applyLocalChange(roomId, { kind: 'removed', table: 'queue', id: entry.id }))
      .catch(fail('IT COULD NOT BE TAKEN OUT.'));
  }

  /** The slot a finger at `y` points to among the other movable rows (counted without the one being dragged). */
  function slotAt(key: string, y: number): number {
    const rows = [...(list.current?.querySelectorAll<HTMLElement>('[data-queue-unit]') ?? [])].filter((row) => row.dataset.queueUnit !== key && row.dataset.queueFixed === undefined);
    return fixedFirst + dropSlot(rows.map((row) => {
      const box = row.getBoundingClientRect();
      return box.top + box.height / 2;
    }), y);
  }

  const handle = (key: string, index: number) => ({
    onPointerDown(event: PointerEvent<HTMLButtonElement>) {
      if (event.button !== 0) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      setDrag({ key, pointerId: event.pointerId, slot: index, y: event.clientY });
    },
    onPointerMove(event: PointerEvent<HTMLButtonElement>) {
      if (drag === null || drag.pointerId !== event.pointerId) return;
      setDrag({ ...drag, slot: slotAt(key, event.clientY), y: event.clientY });
    },
    onPointerUp(event: PointerEvent<HTMLButtonElement>) {
      if (drag === null || drag.pointerId !== event.pointerId) return;
      const slot = slotAt(key, event.clientY);
      setDrag(null);
      if (slot !== index) place(key, slot);
    },
    onPointerCancel() {
      setDrag(null);
    },
    onKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
      if (event.key === 'ArrowUp' && index > fixedFirst) {
        event.preventDefault();
        step(key, -1);
      } else if (event.key === 'ArrowDown' && index < units.length - 1) {
        event.preventDefault();
        step(key, 1);
      }
    },
  });

  return (
    <div className="phone-queue">
      {problem === null ? null : (
        <p role="alert" className="phone-music-line">
          {problem}
        </p>
      )}
      {current === undefined ? null : (
        <p className="phone-queue-now" data-queue-now>
          NOW: {titleOf(current)}
        </p>
      )}
      <ol ref={list} className="phone-queue-list" aria-label="Queue" data-watch-queue data-dragging={drag === null ? undefined : drag.key}>
        {units.length === 0 ? <li className="phone-music-line">NOTHING QUEUED.</li> : null}
        {units.map((unit, index) => {
          const name = unitTitle(unit);
          const fixed = index < fixedFirst;
          const moving = drag?.key === unit.id;
          // Where the dragged row would land: a line above this row (or below the last).
          const dropAbove = drag !== null && !moving && drag.slot === index - (units.findIndex((each) => each.id === drag.key) < index ? 1 : 0);
          return (
            <li
              key={unit.id}
              className="phone-queue-row"
              data-queue-unit={unit.id}
              data-queue-fixed={fixed ? '' : undefined}
              data-queue-moving={moving ? '' : undefined}
              data-queue-drop={dropAbove ? 'above' : undefined}
            >
              {rights.arrange && !fixed ? (
                <button
                  type="button"
                  className="phone-queue-handle"
                  aria-label={`Drag ${name} to a new place`}
                  data-queue-handle
                  data-explain="Hold and drag this row up or down to change when it plays. With a keyboard: the arrow keys."
                  {...handle(unit.id, index)}
                >
                  ≡
                </button>
              ) : null}
              <span className="phone-queue-title" title={name}>
                {name}
              </span>
              {rights.arrange && !fixed ? (
                <span className="phone-queue-keys">
                  <button type="button" className="phone-key" disabled={index - 1 < fixedFirst} aria-label={`Move ${name} up`} onClick={() => step(unit.id, -1)} data-explain="Moves this up the queue, to play sooner.">
                    ▲
                  </button>
                  <button type="button" className="phone-key" disabled={index === units.length - 1} aria-label={`Move ${name} down`} onClick={() => step(unit.id, 1)} data-explain="Moves this down the queue, to play later.">
                    ▼
                  </button>
                  <button type="button" className="phone-key" aria-label={`Take ${name} out`} onClick={() => takeOut(unit)} data-explain="Takes this out of the queue before it plays.">
                    ×
                  </button>
                </span>
              ) : null}
            </li>
          );
        })}
        {drag !== null && drag.slot >= units.length - 1 && units[units.length - 1]?.id !== drag.key ? <li className="phone-queue-drop-end" data-queue-drop="end" aria-hidden="true" /> : null}
      </ol>
    </div>
  );
}
