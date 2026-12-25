import type { AppNotification } from '../notifications/types';
import { createWindowSlot } from '../ui/window-slot';
import { selectBoardThreads, type SourceFilter } from './board-query';
import type { BoardSort } from './board-sort';
import type { ForumThread } from './types';
import { unfoldWindow } from '../ui/folded-windows';

/**
 * THE FORUM window (R1202-12 THE DOCK step 4, SPEC-dock.md; Luke, 2026-12-02: "add a few more like media, forum, account,
 * etc and have them each open uniquely curated windows suiting to their purpose and contents, os remaining as the old
 * way"). The dock's FORUM key opens it over whatever page is up, and it shows more as it grows:
 *   small  - your unread replies and the newest posts; a post opens on the board in OS;
 *   wider  - the posts beside the chosen one, read in place, and NEW POST;
 *   big    - nearly the whole forum: its boards (FEED, STREAMS, ACTIVITY), the sorts, a search line, posts and replies.
 * Its open-or-shut lives here, apart from every page, so opening it re-renders only the window (as the DESK's store does,
 * `../desk/desk-window.ts`). `?forum=1` on any page opens it.
 */

export type ForumWindowState = { open: boolean };

const SHUT: ForumWindowState = { open: false };
const slot = createWindowSlot<ForumWindowState>(SHUT);

export const forumWindowState = slot.state;
export const forumWindowServerState = (): ForumWindowState => SHUT;
export const subscribeToForumWindow = slot.subscribe;

export function openForumWindow(): void {
  unfoldWindow('forum');
  if (!slot.state().open) slot.set({ open: true });
}

export function closeForumWindow(): void {
  if (slot.state().open) slot.set(SHUT);
}

export function toggleForumWindow(): void {
  // Folded away, a press brings it back rather than shutting it.
  if (slot.state().open && !unfoldWindow('forum')) closeForumWindow();
  else openForumWindow();
}

export const FORUM_WINDOW_PARAM = 'forum';
export const FORUM_WINDOW_HREF = `/forum?${FORUM_WINDOW_PARAM}=1`;

export function forumWindowRequested(search: string): boolean {
  return new URLSearchParams(search).get(FORUM_WINDOW_PARAM) !== null;
}

/** Whether a press that shuts the window spends the address that asked for it, or it opens straight back. */
export function forumWindowAddressSpentByClose(search: string): boolean {
  return forumWindowRequested(search);
}

/** The window's box: small on its first opening, a column beside the page; it grows by hand or by FILL. */
export const FORUM_WINDOW = { size: { w: 400, h: 560 }, min: { w: 320, h: 300 } } as const;

/** The window's three sizes, read off the width its body has (not the window's, so its frame and padding don't count). */
export type ForumTier = 'small' | 'wider' | 'big';
export const FORUM_TIER_WIDER = 560;
export const FORUM_TIER_BIG = 900;

export function forumTier(width: number): ForumTier {
  if (width >= FORUM_TIER_BIG) return 'big';
  if (width >= FORUM_TIER_WIDER) return 'wider';
  return 'small';
}

/** The boards the big window offers: the board page's own tabs, read through the board's own filter. */
export type ForumWindowBoard = 'feed' | 'streams' | 'activity';
export const FORUM_WINDOW_BOARDS: { key: ForumWindowBoard; label: string; what: string }[] = [
  { key: 'feed', label: 'FEED', what: 'The posts people wrote, as the board shows them.' },
  { key: 'streams', label: 'STREAMS', what: 'The records of past streams.' },
  { key: 'activity', label: 'ACTIVITY', what: 'What the site files by itself: who made something, and comments on pages, songs and profiles.' },
];
/** The sorts the big window offers, the board's own (`board-sort.ts`) less TITLE and BY TAG, which a narrow list can't use. */
export const FORUM_WINDOW_SORTS: { value: BoardSort; label: string }[] = [
  { value: 'new', label: 'NEW' },
  { value: 'hot', label: 'HOT' },
  { value: 'top', label: 'TOP' },
  { value: 'replies', label: 'MOST REPLIES' },
];

const SOURCE: Record<ForumWindowBoard, SourceFilter> = { feed: 'all', streams: 'stream', activity: 'activity' };

/** The posts a board shows, in a sort, found by a search line: the board page's own filter (`selectBoardThreads`). */
export function forumWindowThreads(threads: ForumThread[], board: ForumWindowBoard, sort: BoardSort, query = ''): ForumThread[] {
  return selectBoardThreads(threads, {
    query,
    sourceFilter: SOURCE[board],
    tagKeys: [],
    tagMatchMode: 'any',
    sortMode: sort,
    postsOnly: board === 'feed',
  });
}

/** How many newest posts the small window lists, and how many replies to you. */
export const FORUM_SMALL_POSTS = 12;
export const FORUM_SMALL_REPLIES = 4;

/** Replies and tags to you that are not read yet, newest first: the bell's own (`useNotifications`), on a post. */
export function unreadRepliesToYou(items: AppNotification[], cap = FORUM_SMALL_REPLIES): AppNotification[] {
  return items
    .filter((item) => (item.kind === 'reply' || item.kind === 'tag') && item.threadId !== null && item.readAt === null)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, cap);
}

/**
 * The prefix the window's copies of posts put on their page ids (`thread-<id>`, `comment-<id>`, `reply-<id>`), so a post
 * open in the window and on the board below it never share one: the board's jump links (`/forum#thread-<id>`) and a
 * reply box's label find the board's, and the window's find its own (`ForumIdScope.tsx`).
 */
export const FORUM_WINDOW_ID_PREFIX = 'forum-window-';
