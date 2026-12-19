'use client';

import { useSyncExternalStore } from 'react';

/**
 * The room window's title line keys (Luke, 2026-12-06, R1206-04: "the vis, canvas and remote, need to be moved into the top
 * bar when not in fulslcreen, to the right of "swedens room" remove also the ---- . chat needs to be collapsable with a new
 * button that sits with those ones, devices is effectively also included with them now").
 *
 * Two small stores, so neither window re-renders the other:
 * - where the keys go: the room window (WatchWindow.tsx) hands over a place on its title line, right of the room's name, and
 *   the room (WatchRoom.tsx) draws VIS, CANVAS and REMOTE there while it is not full screen and not floating; full screen,
 *   floating or on a phone they stay in the picture's corner as before (RoomCornerKeys.tsx);
 * - whether the room's chat column is folded away (`[ CHAT ]`), kept in this browser.
 */

let target: HTMLElement | null = null;
const targetListeners = new Set<() => void>();

/** Said by the window: the title line's place for the room's keys, or null when it goes. */
export function setRoomTitleTarget(element: HTMLElement | null): void {
  if (target === element) return;
  target = element;
  for (const listener of targetListeners) listener();
}

function subscribeToTarget(listener: () => void): () => void {
  targetListeners.add(listener);
  return () => targetListeners.delete(listener);
}

/** The title line's place for the room's keys, or null while there is none. */
export function useRoomTitleTarget(): HTMLElement | null {
  return useSyncExternalStore(
    subscribeToTarget,
    () => target,
    () => null,
  );
}

/**
 * The room's cog on the title line while the chat is folded (it lives in the chat column): a place AFTER `[ CHAT ]`, so folding
 * never moves CHAT from under the pointer and a second press there unfolds rather than opening the cog.
 */
let cogTarget: HTMLElement | null = null;
const cogListeners = new Set<() => void>();

export function setRoomCogTarget(element: HTMLElement | null): void {
  if (cogTarget === element) return;
  cogTarget = element;
  for (const listener of cogListeners) listener();
}

function subscribeToCogTarget(listener: () => void): () => void {
  cogListeners.add(listener);
  return () => cogListeners.delete(listener);
}

export function useRoomCogTarget(): HTMLElement | null {
  return useSyncExternalStore(
    subscribeToCogTarget,
    () => cogTarget,
    () => null,
  );
}

/* --- [ CHAT ]: the chat column folded away, or not ------------------------------------------------ */

const CHAT_KEY = 'debaser.site.room-chat-folded.v1';
let folded: boolean | undefined;
const chatListeners = new Set<() => void>();

function readFolded(): boolean {
  if (folded !== undefined) return folded;
  try {
    folded = window.localStorage.getItem(CHAT_KEY) === '1';
  } catch {
    folded = false;
  }
  return folded;
}

function subscribeToChat(listener: () => void): () => void {
  chatListeners.add(listener);
  // Another tab of this browser folding it: this one follows.
  const stored = (event: StorageEvent) => {
    if (event.key !== CHAT_KEY) return;
    folded = event.newValue === '1';
    listener();
  };
  window.addEventListener('storage', stored);
  return () => {
    chatListeners.delete(listener);
    window.removeEventListener('storage', stored);
  };
}

/** Whether the room's chat column is folded away in this browser. */
export function useRoomChatFolded(): boolean {
  return useSyncExternalStore(subscribeToChat, readFolded, () => false);
}

/** Folds the chat column away, or brings it back, and keeps the choice in this browser. */
export function setRoomChatFolded(next: boolean): void {
  folded = next;
  try {
    if (next) window.localStorage.setItem(CHAT_KEY, '1');
    else window.localStorage.removeItem(CHAT_KEY);
  } catch {
    // A browser that keeps nothing still has the choice for this visit.
  }
  for (const listener of chatListeners) listener();
}

/* --- a desktop, where the keys sit on the title line ---------------------------------------------- */

/** DockWindow's own line (the `sm` width): narrower, the title line has no room beside the name, and the keys stay in the corner. */
const WIDE_QUERY = '(min-width: 640px)';
function subscribeToWidth(listener: () => void): () => void {
  const query = window.matchMedia(WIDE_QUERY);
  query.addEventListener('change', listener);
  return () => query.removeEventListener('change', listener);
}

export function useRoomTitleWide(): boolean {
  return useSyncExternalStore(
    subscribeToWidth,
    () => window.matchMedia(WIDE_QUERY).matches,
    () => false,
  );
}
