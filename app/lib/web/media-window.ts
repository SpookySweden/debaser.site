import { createWindowSlot } from '../ui/window-slot';

/**
 * THE MEDIA window (R1205-10, SPEC-media-window.md; Luke, 2026-12-05: "opening the small media tab, is currently a bit useless
 * and distracting, can we create a new medium sized media tab that will replace it, and have all of the features of the media
 * tab that opens in the main page ... lets go one stage at a time"). The dock's MEDIA key opens it over whatever page is up:
 * a 760 x 620 window with MEDIA's search and a grid of big pictures, 2 to 4 across by its width (stage 1, the browsing grid).
 * It replaced the small window of R1202-12 THE DOCK (playing now, your playlists, the newest finds, in three sizes).
 *
 * Its open-or-shut lives here, apart from every page (the FORUM window's way, `../forum/forum-window.ts`). `?mediawin=1` on
 * any page opens it (`?media=` is already the stream room's word, `../watch/watch-window.ts`).
 */

export type MediaWindowState = { open: boolean };

const SHUT: MediaWindowState = { open: false };
const slot = createWindowSlot<MediaWindowState>(SHUT);

export const mediaWindowState = slot.state;
export const mediaWindowServerState = (): MediaWindowState => SHUT;
export const subscribeToMediaWindow = slot.subscribe;

export function openMediaWindow(): void {
  if (!slot.state().open) slot.set({ open: true });
}

export function closeMediaWindow(): void {
  if (slot.state().open) slot.set(SHUT);
}

export function toggleMediaWindow(): void {
  if (slot.state().open) closeMediaWindow();
  else openMediaWindow();
}

export const MEDIA_WINDOW_PARAM = 'mediawin';
export const MEDIA_WINDOW_HREF = `/media?${MEDIA_WINDOW_PARAM}=1`;

/**
 * The page's own part of an address (`?` dropped): without the window's word, so the MEDIA page never keeps `?mediawin=1`
 * as the address plain /media takes back (WebStream, M14). Untouched when the word isn't there.
 */
export function pageAddress(search: string): string {
  const bare = search.replace(/^\?/, '');
  if (!mediaWindowRequested(bare)) return bare;
  const rest = new URLSearchParams(bare);
  rest.delete(MEDIA_WINDOW_PARAM);
  return rest.toString();
}

export function mediaWindowRequested(search: string): boolean {
  return new URLSearchParams(search).get(MEDIA_WINDOW_PARAM) !== null;
}

/**
 * The window's layout id: new with the medium window, so a size saved for the small one (400 x 560) is not given back to it
 * (`../ui/window-layout.ts` keeps each window's place by this id).
 */
export const MEDIA_WINDOW_ID = 'media-medium';

/** The window's box: medium on its first opening (SPEC: 760 x 620, three cards across); it fills the screen with maximise. */
export const MEDIA_WINDOW = { size: { w: 760, h: 620 }, min: { w: 360, h: 360 } } as const;

/** Under this width the grid is two across; up to `MEDIA_GRID_FOUR` three; past it four (a filled 1366 screen). */
export const MEDIA_GRID_THREE = 560;
export const MEDIA_GRID_FOUR = 900;

/** How many cards across, from the width the window's body has. Before it is measured (0): three, its first size. */
export function gridColumns(width: number): 2 | 3 | 4 {
  if (width <= 0) return 3;
  if (width < MEDIA_GRID_THREE) return 2;
  if (width <= MEDIA_GRID_FOUR) return 3;
  return 4;
}

/**
 * Where an arrow key goes from card `index` in a grid `columns` across holding `count` cards: left and right one card (not
 * past either end), up and down a row (staying put where there is no row). The same index back means nowhere to go.
 */
export function moveInGrid(index: number, key: string, columns: number, count: number): number {
  if (count <= 0 || index < 0 || index >= count || columns < 1) return index;
  if (key === 'ArrowRight') return Math.min(index + 1, count - 1);
  if (key === 'ArrowLeft') return Math.max(index - 1, 0);
  if (key === 'ArrowDown') return index + columns < count ? index + columns : index;
  if (key === 'ArrowUp') return index - columns >= 0 ? index - columns : index;
  return index;
}

/** The id of a card's title key, which the keyboard moves between. */
export function mediaCardTitleId(itemId: string): string {
  return `media-card-${itemId.replace(/[^A-Za-z0-9_-]/g, '-')}`;
}

/** Set as the window shuts to move the page itself (OPEN IN OS, OPEN ON THE MEDIA PAGE), so its shutting leaves the address to that move. */
let leaving = false;

export function leaveForPage(): void {
  leaving = true;
}

/** Whether the window shut to move the page; asking spends it. */
export function leftForPage(): boolean {
  const was = leaving;
  leaving = false;
  return was;
}
