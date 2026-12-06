'use client';

import { closeWatch, expandWatch, openWatch, watchWindowState } from './watch-window';
import { ownRoomState, subscribeToOwnRoom } from './own-room-client';
import { createWindowSlot } from '../ui/window-slot';
import { noteRoomStart } from './room-start';
import type { WatchLink } from './types';

/**
 * PLAY on a video in MEDIA or FILES opens your main room's window with it on screen (SPEC-rooms-perpetual.md, Luke
 * 2026-11-16: "when you open a video from media, it opens in your room not pip"). A signed-out visitor too (list 3): their
 * room lives in this browser only, and opens in the same window as far as a visitor can have one.
 *
 * Module state, like the windows: nothing here draws the page again. This file never imports the floating player
 * (the room's players must not, a9b6af9); `MusicRoomKeeper` hands it what a row asked the floating player for.
 */

export type MainRoomSource = { link: WatchLink; mediaItemId?: undefined } | { mediaItemId: string; link?: undefined };

/** The room window's own way to put something on, while it is drawn and you host it (`WatchRoom.tsx`). */
type HostPlay = { roomId: string; play: (source: MainRoomSource, startAt: number | null) => void };
let hostPlay: HostPlay | null = null;

/** Set by your main room's window while it is drawn; returns the way to take it back. */
export function registerMainRoomPlay(roomId: string, play: (source: MainRoomSource, startAt: number | null) => void): () => void {
  const mine: HostPlay = { roomId, play };
  hostPlay = mine;
  return () => {
    if (hostPlay === mine) hostPlay = null;
  };
}

/** You are in somebody else's room and pressed PLAY (Luke, Q2 A): the small ask, until it is answered. */
export type PlayAsk = { source: MainRoomSource; title: string; theirRoomId: string; startAt: number | null };
const askSlot = createWindowSlot<PlayAsk | null>(null);
export const playAskState = askSlot.state;
export const subscribeToPlayAsk = askSlot.subscribe;
export function answerPlayAsk(): void {
  askSlot.set(null);
}

/**
 * Puts `source` on in your main room and opens its window. 'room' when it did; 'ask' when you are in somebody else's
 * room and were asked first; 'none' when you have no main room here yet (before it is found): the caller
 * leaves the video where it was.
 *
 * `{ open: false }` (the phone, SPEC-android-app.md step 6: it draws the room at its own address and never opens this
 * window): puts it on the same way without opening anything or asking, and hands back your room's id once the room is
 * saved, or null when you have no main room here yet. With no option nothing differs.
 */
export function playInMainRoom(source: MainRoomSource, title: string, startAt?: number | null): 'room' | 'ask' | 'none';
export function playInMainRoom(source: MainRoomSource, title: string, startAt: number | null, options: { open: false }): Promise<string | null>;
export function playInMainRoom(
  source: MainRoomSource,
  title: string,
  startAt: number | null = null,
  options?: { open: false },
): 'room' | 'ask' | 'none' | Promise<string | null> {
  if (options?.open === false) {
    const filed = fileIn(source, startAt);
    if (filed === null) return Promise.resolve(null);
    return 'now' in filed ? Promise.resolve(filed.now) : filed.later;
  }
  const own = ownRoomState();
  const session = own.session;
  if (session === null || own.roomId === null) return 'none';
  const roomId = own.roomId;

  const shown = watchWindowState();
  if (shown.open && shown.focus?.kind === 'room' && shown.focus.roomId !== roomId) {
    askSlot.set({ source, title, theirRoomId: shown.focus.roomId, startAt });
    return 'ask';
  }
  return putOn(source, startAt);
}

/** PLAY IN YOUR ROOM from the ask: you leave theirs first. */
export function playInMainRoomLeaving(source: MainRoomSource, startAt: number | null = null): void {
  askSlot.set(null);
  closeWatch();
  putOn(source, startAt);
}

function putOn(source: MainRoomSource, startAt: number | null): 'room' | 'none' {
  const filed = fileIn(source, startAt);
  if (filed === null) return 'none';
  if ('now' in filed) openOrUnfold(filed.now);
  else void filed.later.then(openOrUnfold);
  return 'room';
}

/** Files the play in your main room: the room's id now, or once a room the database does not hold yet is saved. */
function fileIn(source: MainRoomSource, startAt: number | null): { now: string } | { later: Promise<string> } | null {
  const own = ownRoomState();
  const session = own.session;
  if (session === null || own.roomId === null) return null;
  const roomId = own.roomId;

  // The window is drawn and runs the room: it files the play itself, so its player and the room agree.
  if (hostPlay !== null && hostPlay.roomId === roomId) {
    hostPlay.play(source, startAt);
    return { now: roomId };
  }

  const wasMade = session.isMade();
  const entry = source.link !== undefined ? session.started(source.link) : session.startedFile(source.mediaItemId);
  // Carried on from where the viewer had got to, when the caller knows (`[ WATCH IN ROOM ]`): the room's player asks as it comes on.
  if (entry !== null) noteRoomStart(entry.id, startAt);
  // A room the database does not hold yet is written first, so the window finds it there.
  if (wasMade) return { now: roomId };
  return { later: session.saved().then(() => session.id() ?? roomId) };
}

/** The room whose window should open on WHO CAN JOIN: GO LIVE was pressed outside it. Taken once. */
let goLiveAsked: string | null = null;
const goLiveListeners = new Set<() => void>();
export function takeGoLiveAsk(roomId: string): boolean {
  if (goLiveAsked !== roomId) return false;
  goLiveAsked = null;
  return true;
}
/**
 * A WHO CAN JOIN that was open in keys now going away (they move into the room's bar as it comes up): the ask goes back,
 * for the keys drawn next to take. Told to the keys already drawn too.
 */
export function returnGoLiveAsk(roomId: string): void {
  goLiveAsked = roomId;
  queueMicrotask(() => {
    for (const listener of goLiveListeners) listener();
  });
}
/** Told when GO LIVE is asked, for a window already drawn (it took the ask it was drawn with, and hears the next). */
export function subscribeToGoLiveAsk(listener: () => void): () => void {
  goLiveListeners.add(listener);
  return () => {
    goLiveListeners.delete(listener);
  };
}

/**
 * `[ GO LIVE ]` on the music bar or the CYTUBE page (SPEC-rooms-perpetual.md): it announces the room you are already in,
 * so it opens your main room's window on WHO CAN JOIN. False only for a signed-out visitor: the caller keeps its old way.
 * Pressed before your room has been read (just after the page opened), it waits for it rather than making a separate
 * room (list 3: found on the live site, where reading it takes a moment).
 */
export function goLiveInMainRoom(): boolean {
  return withMainRoom(announceFrom);
}

/** Hands your main room to `then`, now or as soon as it has been read. False only for a signed-out visitor. */
function withMainRoom(then: (session: NonNullable<ReturnType<typeof ownRoomState>['session']>) => void): boolean {
  const own = ownRoomState();
  if (own.visitor) return false;
  if (own.session !== null && own.roomId !== null) {
    then(own.session);
    return true;
  }
  let off: (() => void) | null = null;
  // Not read in this long (offline): the press is let go of, and the next one asks again.
  const timer = window.setTimeout(() => stop(), ROOM_WAIT_MS);
  const stop = () => {
    off?.();
    off = null;
    window.clearTimeout(timer);
  };
  off = subscribeToOwnRoom(() => {
    const now = ownRoomState();
    if (now.visitor) stop();
    else if (now.session !== null && now.roomId !== null) {
      stop();
      then(now.session);
    }
  });
  return true;
}
const ROOM_WAIT_MS = 30000;

function announceFrom(session: NonNullable<ReturnType<typeof ownRoomState>['session']>): void {
  void session.ensureMade().then((held) => {
    const roomId = session.id();
    if (!held || roomId === null) return;
    goLiveAsked = roomId;
    openOrUnfold(roomId);
    for (const listener of goLiveListeners) listener();
  });
}

/** The room whose `[ REMOTE ]` list should open: REMOTE was pressed on the shelf. Taken once. */
let remoteAsked: string | null = null;
const remoteListeners = new Set<() => void>();
export function takeRemoteAsk(roomId: string): boolean {
  if (remoteAsked !== roomId) return false;
  remoteAsked = null;
  return true;
}
/** Told when REMOTE is asked for, by a room already drawn. */
export function subscribeToRemoteAsk(listener: () => void): () => void {
  remoteListeners.add(listener);
  return () => {
    remoteListeners.delete(listener);
  };
}

/** REMOTE on the shelf (Luke, 2026-11-23): your main room's window, with its list of machines to choose from. */
export function remoteInMainRoom(): boolean {
  return withMainRoom((session) => {
    void session.ensureMade().then((held) => {
      const roomId = session.id();
      if (!held || roomId === null) return;
      remoteAsked = roomId;
      openOrUnfold(roomId);
      for (const listener of remoteListeners) listener();
    });
  });
}

/** SHOW YOUR ROOM on the MEDIA window's WATCHING (R1205-10 stage 2): your main room's window, opened or unfolded. False when you have no room here yet. */
export function showMainRoom(): boolean {
  const roomId = ownRoomState().roomId;
  if (roomId === null) return false;
  openOrUnfold(roomId);
  return true;
}

function openOrUnfold(roomId: string): void {
  const now = watchWindowState();
  if (now.open && now.focus?.kind === 'room' && now.focus.roomId === roomId) expandWatch();
  else openWatch({ kind: 'room', roomId });
}
