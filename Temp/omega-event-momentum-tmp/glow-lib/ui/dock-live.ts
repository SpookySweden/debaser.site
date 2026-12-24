import type { RefObject } from 'react';

/**
 * What THE DOCK's ROOM and PLAYER buttons need from the windows that own them (SPEC-dock.md, step 1), handed over here so the
 * dock reads it without the room window or the player drawing anything on the dock themselves.
 *
 * - `door`: your own room has something on while its window is shut (`OwnRoomDoor`, WatchWindow.tsx). The old key above the
 *   player stood only then; the dock's ROOM button is always there and wears `data-own-room-door` only then.
 * - `folded`: a room folded away (`FoldedRoomKey`): whether it is live or ended, the word its window's badge says (LIVE,
 *   PRIVATE, BY LINK), and its name. The ROOM button shows the word and wears `data-room-shelf-key`.
 *
 * The `data-*` hooks are the ones the old keys wore, so every drive that pressed them presses the dock's ROOM button.
 */
export type DockRoomNow = {
  door: 'shut' | null;
  folded: { live: boolean; state: string; label: string } | null;
};

const NONE: DockRoomNow = { door: null, folded: null };
let now: DockRoomNow = NONE;
const listeners = new Set<() => void>();

export const dockRoomState = (): DockRoomNow => now;
export const dockRoomServerState = (): DockRoomNow => NONE;

export function subscribeToDockRoom(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function set(next: DockRoomNow): void {
  if (next.door === now.door && sameFolded(next.folded, now.folded)) return;
  now = next;
  for (const listener of listeners) listener();
}

const sameFolded = (a: DockRoomNow['folded'], b: DockRoomNow['folded']) =>
  a === b || (a !== null && b !== null && a.live === b.live && a.state === b.state && a.label === b.label);

export function setDockRoomDoor(door: DockRoomNow['door']): void {
  set({ ...now, door });
}

export function setDockRoomFolded(folded: DockRoomNow['folded']): void {
  set({ ...now, folded });
}

/**
 * Where the player's BARR question stands while the bar is folded (MusicPlayer's `BarrNotice`): over the dock's PLAYER button,
 * or over the dock itself when PLAYER is hidden. Set by the dock as it draws (`setDockPlayerAnchor`). The question measures
 * where it stands as it opens, and the player is drawn before the dock, so each change is told (`dockPlayerAnchorVersion`):
 * the player draws the question afresh then, and a question already waiting on load (SOUND IS WAITING) finds the button.
 */
export const dockPlayerAnchor: RefObject<HTMLElement | null> = { current: null };
let anchorVersion = 0;
const anchorListeners = new Set<() => void>();

export function setDockPlayerAnchor(element: HTMLElement | null): void {
  if (dockPlayerAnchor.current === element) return;
  dockPlayerAnchor.current = element;
  anchorVersion += 1;
  for (const listener of anchorListeners) listener();
}

export const dockPlayerAnchorVersion = (): number => anchorVersion;
export const dockPlayerAnchorServerVersion = (): number => 0;

export function subscribeToDockPlayerAnchor(listener: () => void): () => void {
  anchorListeners.add(listener);
  return () => {
    anchorListeners.delete(listener);
  };
}
