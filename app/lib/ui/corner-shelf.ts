/**
 * Where the keys above the player go (CornerShelf.tsx): the room's TV key (your own room, or a folded stream with its LIVE
 * word) and the window's globe key. The shelf hands its slot here once it is drawn; a key draws itself into it through a
 * portal, so they stand side by side instead of each on the same spot. Null until the shelf is drawn.
 */
let slot: HTMLElement | null = null;

/*
 * The two marks (R1201-33, Luke, 2026-12-01: "room being a tv icon, window being a globe icon. matching the theme."): his
 * drawings, never drawn by code (art.md). The TV is the `mark-tv` slot, the same file as the bar's stream key; the globe is
 * `mark-globe`. Both 48 x 48, shown at 24 (app/lib/ui/art/slots.ts); each key reads ROOM or WINDOW until its file exists.
 */
export const TV_SRC = '/assets/icons/tv.png';
export const GLOBE_SRC = '/assets/icons/globe.png';
export const SHELF_MARK = 24;
/** The shape of a key on the shelf, after its PLATE: square round its mark once drawn, wider for a word stand-in. */
export const SHELF_KEY = 'inline-flex min-h-8 min-w-8 items-center justify-center gap-1';
const listeners = new Set<() => void>();

export function setCornerSlot(next: HTMLElement | null): void {
  if (slot === next) return;
  slot = next;
  for (const listener of listeners) listener();
}

export function cornerSlot(): HTMLElement | null {
  return slot;
}

export const noCornerSlot = (): HTMLElement | null => null;

export function subscribeToCornerSlot(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
