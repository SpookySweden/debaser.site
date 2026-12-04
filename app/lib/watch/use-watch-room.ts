'use client';

import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { getWatchRepository, repositoryFor, type RoomChange } from './repository';
import { companionHolds, companionSpoke } from '../companion/events';
import { chatPicture } from './chat-picture';
import { whenRoomClientChanges } from './room-client';
import { STALE_CLOSE_SECONDS, calibrateWatchClock, isGuestLabel, roomAgeSeconds } from './rules';
import type { WatchRoomRead } from './types';

/**
 * One room as every screen reads it: the window, the board's record and its LIVE marker share one read
 * and one feed per room, counted, so opening the record of the stream you are watching opens nothing new.
 *
 * Changes are applied from the feed's own rows (`RoomChange`); only a `refresh` reads again. A room
 * that has ended is not followed at all: it was read once, and nothing about it changes any more.
 */

export type WatchRoomState = {
  /** Undefined until the first read lands; null for a room that does not exist. */
  read: WatchRoomRead | null | undefined;
  error: string | null;
};

type Entry = {
  state: WatchRoomState;
  listeners: Set<() => void>;
  followers: number;
  unsubscribe: (() => void) | null;
  reading: boolean;
  /** A read was asked for while one was out: that one may predate the change, so it is read once more. */
  again: boolean;
};

const rooms = new Map<string, Entry>();
const IDLE: WatchRoomState = { read: undefined, error: null };

function entryFor(roomId: string): Entry {
  let entry = rooms.get(roomId);
  if (entry === undefined) {
    entry = { state: IDLE, listeners: new Set(), followers: 0, unsubscribe: null, reading: false, again: false };
    rooms.set(roomId, entry);
  }
  return entry;
}

function publish(entry: Entry, state: WatchRoomState): void {
  entry.state = state;
  for (const listener of entry.listeners) listener();
}

/** Somebody in this tab who writes a room and may be ahead of what a read of it brings: your own room's session (own-room.ts). */
export type RoomWriter = { id(): string | null; mark(): number | null; saved(): Promise<boolean>; isMade(): boolean };

const writers = new Set<RoomWriter>();

/** Reads of this writer's room don't replace the copy here while its writes are on their way. Returns the way to stop. */
export function keepOwnCopy(writer: RoomWriter): () => void {
  writers.add(writer);
  return () => {
    writers.delete(writer);
  };
}

/**
 * `join`: a screen's first read on mounting (`useWatchRoom`). A read already out answers it, so it asks nothing more:
 * the board's stream post mounts its LIVE marker and its facts line together, and the second used to read the room once
 * more (R1130-53). Every other caller (a refresh, a crossed write, a new connection) may know of a change that read
 * predates, so it is read once more after it.
 */
function read(roomId: string, { join = false }: { join?: boolean } = {}): void {
  const entry = entryFor(roomId);
  if (entry.reading) {
    if (!join) entry.again = true;
    return;
  }
  entry.reading = true;
  const writer = [...writers].find((one) => one.id() === roomId);
  const mark = writer?.mark();

  void repositoryFor(roomId)
    .readRoom(roomId)
    .then((fresh) => {
      // Read while this tab was still writing the room: half of it may be missing, which showed as the bar's queue count
      // dropping and coming back (R1130-12). Asked again once the writes have landed.
      if (writer !== undefined && (mark === null || writer.mark() !== mark)) {
        void writer.saved().then((sent) => {
          if (sent) read(roomId);
        });
        return;
      }
      // A room only this browser holds so far is not in the database yet, so "no such room" says nothing about it. The
      // live line reads a room as it joins, which wiped your new room before GO LIVE could write it (R1130-42).
      if (fresh === null && writer !== undefined && !writer.isMade()) return;
      publish(entry, { read: fresh, error: null });
      // A room everybody left without ending (every tab closed at once) is closed by whoever reads it
      // once it has been quiet long enough; the database decides (`watch_close_stale`). A person's own room is
      // kept, never closed, so nobody asks for one.
      if (fresh !== null && fresh.room.origin === 'stream' && fresh.room.endedAt === null && roomAgeSeconds(fresh.room, Date.now()) > STALE_CLOSE_SECONDS) {
        void getWatchRepository()
          .closeStale(roomId)
          .then((closed) => {
            if (closed) read(roomId);
          })
          .catch(() => undefined);
      }
    })
    .catch((error: unknown) => publish(entry, { ...entry.state, error: error instanceof Error ? error.message : 'THE STREAM COULD NOT BE READ.' }))
    .finally(() => {
      entry.reading = false;
      if (entry.again) {
        entry.again = false;
        read(roomId);
      }
    });
}

function apply(roomId: string, change: RoomChange, stampedHere = false): void {
  const entry = entryFor(roomId);
  const current = entry.state.read;
  if (change.kind === 'refresh' || current === undefined || current === null) {
    read(roomId);
    return;
  }

  let next: WatchRoomRead = current;
  switch (change.kind) {
    case 'room':
      // A stamp this browser made up says nothing about the database's clock.
      if (!stampedHere) calibrateWatchClock(change.room.updatedAt, Date.now());
      next = { ...current, room: change.room };
      break;
    case 'entry':
      next = { ...current, queue: [...current.queue.filter((item) => item.id !== change.entry.id), change.entry] };
      break;
    case 'message':
      // A new line hops its writer's companion, and hands it the words to say in a bubble (SPEC-character-speech.md):
      // every browser in the room already has the line, and nothing is sent anywhere.
      if (current.messages.some((message) => message.id === change.message.id)) return;
      {
        // A line that is a picture is held up by its sender's companion instead (ROOMSYNC): never said as an address.
        const picture = chatPicture(change.message.body, isGuestLabel(change.message.authorLabel));
        if (picture !== null) companionHolds(change.message.authorId, change.message.createdAt, picture);
        else companionSpoke(change.message.authorId, change.message.createdAt, change.message.body);
      }
      next = { ...current, messages: [...current.messages, change.message].sort((a, b) => a.createdAt.localeCompare(b.createdAt)) };
      break;
    case 'removed':
      next =
        change.table === 'queue'
          ? { ...current, queue: current.queue.filter((item) => item.id !== change.id) }
          : { ...current, messages: current.messages.filter((message) => message.id !== change.id) };
      if (next.queue.length === current.queue.length && next.messages.length === current.messages.length) return;
      break;
    case 'crown':
      if (current.crowns.some((crown) => crown.userId === change.crown.userId)) return;
      next = { ...current, crowns: [...current.crowns, change.crown] };
      break;
    case 'uncrowned':
      if (!current.crowns.some((crown) => crown.userId === change.userId)) return;
      next = { ...current, crowns: current.crowns.filter((crown) => crown.userId !== change.userId) };
      break;
  }
  publish(entry, { read: next, error: null });
}

function follow(roomId: string): () => void {
  const entry = entryFor(roomId);
  entry.followers += 1;
  // From the store that holds it: a signed-out visitor's own room is followed in this browser, never on the site's line.
  if (entry.unsubscribe === null) entry.unsubscribe = repositoryFor(roomId).subscribeRoom(roomId, (change) => apply(roomId, change));

  return () => {
    entry.followers -= 1;
    if (entry.followers === 0 && entry.unsubscribe !== null) {
      entry.unsubscribe();
      entry.unsubscribe = null;
    }
  };
}

/**
 * The connection to the database changed under this tab (somebody became a guest, or a guest logged in): every room followed moves to the new one and
 * reads again, since what it may read has changed too.
 */
export function refollowRooms(): void {
  for (const [roomId, entry] of rooms) {
    if (entry.unsubscribe !== null) {
      entry.unsubscribe();
      entry.unsubscribe = repositoryFor(roomId).subscribeRoom(roomId, (change) => apply(roomId, change));
    }
    if (entry.state.read !== undefined) read(roomId);
  }
}

whenRoomClientChanges(refollowRooms);

/** Puts a write this tab just made into the shared copy at once, before its echo arrives. */
export function applyLocalChange(roomId: string, change: RoomChange): void {
  apply(roomId, change);
}

/**
 * Your own room's changes (own-room.ts): made in the browser first, with the browser's own time on them, and written
 * to the database after. The same copy every window reads, so the queue window draws them at once.
 */
export function applyBrowserChange(roomId: string, change: RoomChange): void {
  apply(roomId, change, true);
}

/** The copy of a room as it stands, without drawing from it; null when it has not been read or is not there. */
export function peekRoom(roomId: string): WatchRoomRead | null {
  return rooms.get(roomId)?.state.read ?? null;
}

export function useWatchRoom(roomId: string | null, { follow: wanted = true }: { follow?: boolean } = {}): WatchRoomState {
  const subscribe = useCallback(
    (listener: () => void) => {
      if (roomId === null) return () => undefined;
      const entry = entryFor(roomId);
      entry.listeners.add(listener);
      return () => {
        entry.listeners.delete(listener);
      };
    },
    [roomId],
  );
  const snapshot = useCallback(() => (roomId === null ? IDLE : entryFor(roomId).state), [roomId]);
  // The server reads the same cache, which only a client ever fills; the checks prime it to draw a room.
  const state = useSyncExternalStore(subscribe, snapshot, snapshot);

  useEffect(() => {
    if (roomId !== null && entryFor(roomId).state.read === undefined) read(roomId, { join: true });
  }, [roomId]);

  // Follow a room that has not ended, once the first read has said so; an ended one stays as read. A board
  // of old streams therefore opens no feeds, and a room that ends while watched lets its feed go.
  const shouldFollow = roomId !== null && wanted && state.read !== undefined && state.read !== null && state.read.room.endedAt === null;

  useEffect(() => {
    if (!shouldFollow || roomId === null) return;
    return follow(roomId);
  }, [roomId, shouldFollow]);

  return state;
}

/** Hands the cache a room this tab has just opened, so the window draws it without a read. */
export function primeRoom(read: WatchRoomRead): void {
  publish(entryFor(read.room.id), { read, error: null });
}
