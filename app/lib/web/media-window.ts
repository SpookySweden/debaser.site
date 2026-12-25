import { createWindowSlot } from '../ui/window-slot';
import { youtubeIdOf } from '../watch/links';
import type { WatchLink } from '../watch/types';
import type { WebSearch } from './web-filters';
import { unfoldWindow } from '../ui/folded-windows';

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
  unfoldWindow('media');
  if (!slot.state().open) slot.set({ open: true });
}

export function closeMediaWindow(): void {
  if (slot.state().open) slot.set(SHUT);
}

export function toggleMediaWindow(): void {
  // Folded away, a press brings it back rather than shutting it.
  if (slot.state().open && !unfoldWindow('media')) closeMediaWindow();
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

/** RELATED searches for at most this many of the title's words. */
const RELATED_WORDS = 6;
/** Words in a video's title that say what kind of upload it is, not what it is about. */
const UPLOAD_WORDS = /\b(official|trailer|teaser|video|audio|lyrics?|music|hd|4k|1080p|720p|full|clip|remaster(ed)?)\b/giu;

/**
 * What WATCHING's RELATED searches for (R1205-10 stage 2): the words of the title, lower case, without what sits in brackets
 * (`(Official Trailer)`, `[4K]`), what follows a bar (`| Channel`), upload words, or punctuation; at most six. '' when no
 * letter is left.
 */
export function relatedQuery(title: string): string {
  const words = title
    .split('|')[0]
    .replace(/[([{【「][^)\]}】」]*[)\]}】」]?/gu, ' ')
    .replace(UPLOAD_WORDS, ' ')
    .replace(/[^\p{L}\p{N}' ]+/gu, ' ')
    .toLowerCase()
    .split(/\s+/)
    .filter((word) => /[\p{L}\p{N}]/u.test(word));
  return words.slice(0, RELATED_WORDS).join(' ');
}

/**
 * How many filters a search has on, for the window's FILTERS key (R1205-10 stage 3: `FILTERS · 2`): WHERE FROM, WHAT KIND,
 * SORT, LANGUAGE and LIVE ONLY, the fold's own rows, and MOOD and CREATOR when typed into the box (all creators count as one).
 */
export function filtersOn(search: Pick<WebSearch, 'source' | 'type' | 'sort' | 'lang' | 'live' | 'vibe' | 'authors'>): number {
  const on = [
    search.source !== 'all',
    search.type !== 'all',
    search.sort !== undefined,
    search.lang !== undefined,
    search.live === true,
    search.vibe === true,
    (search.authors?.length ?? 0) > 0,
  ];
  return on.filter(Boolean).length;
}

/** The FILTERS key's words: `FILTERS` with none on, `FILTERS · 2` with two. */
export function filtersKeyWord(count: number): string {
  return count > 0 ? `FILTERS · ${count}` : 'FILTERS';
}

/** A queue row's picture for WATCHING's UP NEXT: a YouTube video's own (YouTube publishes one for every video); otherwise none, and its kind's mark shows. */
export function queuePicture(link: WatchLink | null): string | null {
  if (link === null) return null;
  const id = youtubeIdOf(link);
  return id === null ? null : `https://i.ytimg.com/vi/${id}/mqdefault.jpg`;
}

type Rect = { x: number; y: number; w: number; h: number };
type Size = { w: number; h: number };

/** Space kept between the room and WATCHING, so the two never sit flush and join into one group that moves together. */
const BESIDE_GAP = 8;
/** WATCHING beside the room takes at most this share of the screen's width; the room keeps the rest. */
const BESIDE_SHARE = 0.45;

/**
 * Where your room's window and the MEDIA window go so WATCHING sits beside the room and neither covers the other (R1205-10
 * stage 2; Luke's option: "the MEDIA window becomes the WATCHING page ... beside" the room). The room keeps the side it is
 * nearer and is made smaller in its own shape, never below its least size; MEDIA goes to the other side, no wider than its
 * share. Null when nothing needs to move (they don't overlap) or the screen is too narrow for both: then MEDIA only comes
 * to the front. Pure, so a check can ask it.
 */
export function besideRoom(
  room: Rect,
  media: Rect,
  viewportWidth: number,
  roomMin: Size,
  mediaMin: Size,
): { room: Rect; media: Rect } | null {
  const across = room.x < media.x + media.w && media.x < room.x + room.w;
  const down = room.y < media.y + media.h && media.y < room.y + room.h;
  if (!across || !down) return null;
  let mediaW = Math.min(media.w, Math.max(mediaMin.w, Math.round(viewportWidth * BESIDE_SHARE)));
  if (viewportWidth - mediaW - 3 * BESIDE_GAP < roomMin.w) mediaW = mediaMin.w;
  const roomRoom = viewportWidth - mediaW - 3 * BESIDE_GAP;
  if (roomRoom < roomMin.w) return null;
  let roomW = Math.min(room.w, roomRoom);
  // Kept in its shape at its least height when that is all it would have: MEDIA gives up the width, while it can.
  const shapedW = Math.min(room.w, Math.ceil((room.w * roomMin.h) / room.h));
  if ((room.h * roomW) / room.w < roomMin.h && viewportWidth - shapedW - 3 * BESIDE_GAP >= mediaMin.w) {
    roomW = shapedW;
    mediaW = viewportWidth - shapedW - 3 * BESIDE_GAP;
  }
  const roomH = Math.max(roomMin.h, Math.round((room.h * roomW) / room.w));
  const roomLeft = room.x + room.w / 2 <= viewportWidth / 2;
  return {
    room: { x: roomLeft ? BESIDE_GAP : viewportWidth - BESIDE_GAP - roomW, y: room.y, w: roomW, h: roomH },
    media: { x: roomLeft ? viewportWidth - BESIDE_GAP - mediaW : BESIDE_GAP, y: media.y, w: mediaW, h: media.h },
  };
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
