/**
 * Which phone card holds the box of the video playing now (SPEC-android-app.md, step 4: "Scroll the card away, or leave
 * MEDIA: the video shrinks to a small tile just above the music bar and keeps playing").
 *
 * The video itself is the site's one layer (`FloatingPlayer.tsx`, mounted for /m too), which sits over whichever box is
 * registered for it (`registerBox` in `app/lib/ui/floating-player.ts`, a newer box covering an older one). A phone card
 * registers its 16:9 box there AND announces it here; the dock above the music bar (`PhoneVideoDock.tsx`) reads this to
 * know when the card's box is gone or mostly out of sight, and then registers its own small box over it, so the layer
 * moves to the dock without ever floating loose over the screen. Only the layer's place changes: the video never reloads.
 *
 * A card that is going announces it BEFORE it takes its box away (`announceCardBox`'s return runs first), so the dock is
 * registered in the same moment and the layer never has a frame with no box.
 */

const cards = new Map<string, HTMLElement>();
const listeners = new Set<() => void>();

function tell(): void {
  for (const listener of listeners) listener();
}

/** A card's box is on the page for this play id. Returns the way to say it has gone (call it before unregistering the box). */
export function announceCardBox(id: string, element: HTMLElement): () => void {
  cards.set(id, element);
  tell();
  return () => {
    if (cards.get(id) !== element) return;
    cards.delete(id);
    tell();
  };
}

export function cardBoxOf(id: string): HTMLElement | undefined {
  const element = cards.get(id);
  return element !== undefined && element.isConnected ? element : undefined;
}

export function subscribeToCardBoxes(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** The share of a box that shows inside the panes that can cut it off (each scrolling parent) and the window. 0 to 1. */
export function shownShareOf(box: HTMLElement): number {
  const rect = box.getBoundingClientRect();
  const area = rect.width * rect.height;
  if (area <= 0) return 0;
  let left = Math.max(rect.left, 0);
  let top = Math.max(rect.top, 0);
  let right = Math.min(rect.right, window.innerWidth);
  let bottom = Math.min(rect.bottom, window.innerHeight);
  for (let node = box.parentElement; node !== null && node !== document.body; node = node.parentElement) {
    if (window.getComputedStyle(node).overflowY === 'visible') continue;
    const pane = node.getBoundingClientRect();
    left = Math.max(left, pane.left);
    top = Math.max(top, pane.top);
    right = Math.min(right, pane.right);
    bottom = Math.min(bottom, pane.bottom);
  }
  return Math.max(0, right - left) * Math.max(0, bottom - top) / area;
}

/** Below this share of the card's box showing, the video goes to the dock (the desktop floats at the same third). */
export const DOCK_BELOW_SHARE = 1 / 3;
