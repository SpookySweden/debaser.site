'use client';

import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type MouseEvent, type ReactNode } from 'react';
import { boardThreadHref } from '../lib/forum/anchors';
import type { BoardSort } from '../lib/forum/board-sort';
import { countReplies } from '../lib/forum/format';
import {
  closeForumWindow,
  FORUM_SMALL_POSTS,
  FORUM_WINDOW,
  FORUM_WINDOW_BOARDS,
  FORUM_WINDOW_ID_PREFIX,
  FORUM_WINDOW_PARAM,
  FORUM_WINDOW_SORTS,
  forumTier,
  forumWindowRequested,
  forumWindowServerState,
  forumWindowState,
  forumWindowThreads,
  openForumWindow,
  subscribeToForumWindow,
  unreadRepliesToYou,
  type ForumTier,
  type ForumWindowBoard,
} from '../lib/forum/forum-window';
import { postIsRead } from '../lib/forum/read-state';
import { displayTitle, postCredit } from '../lib/forum/site-author';
import type { ForumThread } from '../lib/forum/types';
import { snippet } from '../lib/notifications/feed';
import type { AppNotification } from '../lib/notifications/types';
import { FIELD_TIGHT, PLATE, PLATE_MAIN, PLATE_PRESSED } from '../lib/ui/controls';
import { explain } from '../lib/ui/explain';
import { setSiteHidden } from '../lib/ui/site-hidden';
import DockWindow from './DockWindow';
import { ForumIdScope } from './ForumIdScope';
import { useForum } from './ForumProvider';
import ForumThreadCard from './ForumThreadCard';
import { BannedNotice } from './ModerationStanding';
import NewPostForm from './NewPostForm';
import { useNotifications } from './NotificationsProvider';
import PrivateRecordRow from './PrivateRecordRow';
import RelativeShort from './RelativeShort';

/** A row that is one press: lit in `pointed` under the pointer, as rows are (the DESK's rows). */
const ROW = 'block w-full min-w-0 px-1 py-1 text-left text-ink hover:bg-pointed';
const FIRST = 'flex min-w-0 items-baseline gap-2 text-prose';
const SECOND = 'mt-0.5 block truncate text-label';

/** Set by OPEN IN OS as its link moves the page, so the window shutting under it leaves the address to that move. */
let leavingForOs = false;

/**
 * THE FORUM window (R1202-12 THE DOCK step 4; `app/lib/forum/forum-window.ts` says what each size shows). Reads the forum
 * the board reads (`useForum`, `useNotifications`): nothing new is fetched or stored. The board page itself is not drawn
 * in it, because the board owns the address (its tabs, tags and `#thread-` jumps); the window draws the board's own
 * posts (`ForumThreadCard`) and composer (`NewPostForm`), and keeps its choices to itself.
 */
export default function ForumWindow() {
  const state = useSyncExternalStore(subscribeToForumWindow, forumWindowState, forumWindowServerState);
  const search = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const asked = search.toString();

  useEffect(() => {
    if (forumWindowRequested(asked)) openForumWindow();
  }, [asked]);

  // However it was shut (its [ × ], the dock's FORUM key, OPEN IN OS), `?forum=1` is spent with it, or the next change of
  // the address would open it again; the page's own address (the board's tab and tags) stays.
  const wasOpen = useRef(false);
  useEffect(() => {
    if (state.open) {
      wasOpen.current = true;
      return;
    }
    if (!wasOpen.current) return;
    wasOpen.current = false;
    // OPEN IN OS is already moving to an address without `?forum=1`: a replace now would land after it and undo it.
    if (leavingForOs) {
      leavingForOs = false;
      return;
    }
    if (!forumWindowRequested(asked)) return;
    const rest = new URLSearchParams(asked);
    rest.delete(FORUM_WINDOW_PARAM);
    const left = rest.toString();
    router.replace(left.length === 0 ? pathname : `${pathname}?${left}`);
  }, [state.open, asked, pathname, router]);

  if (!state.open) return null;

  return (
    <DockWindow
      title="FORUM"
      foldKey="forum"
      id="forum"
      onClose={closeForumWindow}
      defaultSize={FORUM_WINDOW.size}
      minSize={FORUM_WINDOW.min}
      maximisable
      aboveBottomBar
      status="The board, in a window that shows more as it grows"
    >
      <ForumWindowBody />
    </DockWindow>
  );
}

/** The window's inside. `width`: what to draw before the body is first measured (a server render, `check-forum-window-render`). */
export function ForumWindowBody({ width: before = 0 }: { width?: number }) {
  const forum = useForum();
  const { items, markRead } = useNotifications();

  // The window's size, read off its own body as it is resized (a ResizeObserver reports once as it starts watching).
  const root = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(before);
  useLayoutEffect(() => {
    const element = root.current;
    if (element === null) return;
    const observer = new ResizeObserver(() => setWidth(element.clientWidth));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const tier: ForumTier = forumTier(width);

  const [board, setBoard] = useState<ForumWindowBoard>('feed');
  const [sort, setSort] = useState<BoardSort>('new');
  const [query, setQuery] = useState('');
  const [chosen, setChosen] = useState<string | null>(null);
  const [cardOpen, setCardOpen] = useState(true);
  const [composing, setComposing] = useState(false);

  // Small and wider read FEED by NEW, as the newest posts; only the big window offers the boards, the sorts and the search.
  const big = tier === 'big';
  const posts = useMemo(
    () => forumWindowThreads(forum.threads, big ? board : 'feed', big ? sort : 'new', big ? query : ''),
    [forum.threads, big, board, sort, query],
  );
  const listed = tier === 'small' ? posts.slice(0, FORUM_SMALL_POSTS) : posts;
  const replies = useMemo(() => unreadRepliesToYou(items), [items]);
  // The post read beside the list: the one chosen, or the newest until one is. A chosen post the forum has not loaded here
  // (a reply on a post not read in yet) is never swapped for another: the reader says so and OPEN IN OS goes to it.
  const shown: ForumThread | null =
    chosen === null ? (listed[0] ?? null) : (forum.threads.find((thread) => thread.id === chosen) ?? null);
  const missing = chosen !== null && shown === null;

  const choose = useCallback(
    (threadId: string) => {
      setChosen(threadId);
      setCardOpen(true);
      // Choosing a post is reading it, as opening it on the board is (`read-state.ts`).
      forum.markThreadRead(threadId);
    },
    [forum],
  );
  // A reply chosen from REPLIES TO YOU is read, as the bell's are when pressed.
  const chooseReply = useCallback(
    (item: AppNotification) => {
      if (item.threadId !== null) choose(item.threadId);
      void markRead(item.id);
    },
    [choose, markRead],
  );

  // OPEN IN OS: the board page in the site window, onto the post read here when there is one; the window shuts. A link,
  // not a button, because the board hears a press on a link to one of its posts when it is already up (ForumBoard's
  // own click listener: a router move fires no `hashchange`) and reads the address when it opens from another page.
  const osHref = tier === 'small' ? '/forum' : shown !== null ? boardThreadHref(shown.id) : chosen !== null ? boardThreadHref(chosen) : '/forum';
  const openInOs = useCallback((event: MouseEvent<HTMLAnchorElement>) => {
    // A press that opens a new tab (Ctrl, Cmd, Shift, the middle button) leaves this page and the window as they are.
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    setSiteHidden(false);
    leavingForOs = true;
    closeForumWindow();
  }, []);

  // Its copies of posts wear the window's prefix on their page ids, so none is the board's twin (ForumIdScope.tsx).
  return (
    <ForumIdScope value={FORUM_WINDOW_ID_PREFIX}>
    <div ref={root} className="flex h-full min-h-0 flex-col gap-2" data-forum-window-tier={tier}>
      <div className="flex flex-wrap items-center gap-1">
        {tier === 'small' ? null : (
          <button
            type="button"
            onClick={() => setComposing(true)}
            aria-haspopup="dialog"
            aria-expanded={composing}
            className={PLATE_MAIN}
            data-forum-window-new-post
            {...explain('Opens the form for writing a new post, as the board\'s + NEW POST does.', 'Once it is filed, the window reads it.')}
          >
            + NEW POST
          </button>
        )}
        {big ? (
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="SEARCH THE BOARD"
            aria-label="Search the board"
            className={`${FIELD_TIGHT} min-w-0 flex-1`}
            data-forum-window-search
          />
        ) : null}
        <Link
          href={osHref}
          onClick={openInOs}
          className={`${PLATE} ml-auto`}
          data-forum-window-open-in-os
          {...explain('Opens the board page in the site window, onto the post read here, and shuts this window.', 'For the whole board: its tags, the gallery and every filter.')}
        >
          OPEN IN OS
        </Link>
      </div>

      {forum.loadError ? <span className="w-fit bg-bubble-pale px-1 text-label text-ink-bar">{forum.loadError}</span> : null}

      <div className="flex min-h-0 flex-1 gap-2">
        {big ? (
          <nav aria-label="Boards and sorts" className="flex w-32 shrink-0 flex-col gap-1" data-forum-window-boards>
            <span className="title-line text-ink">BOARDS</span>
            {FORUM_WINDOW_BOARDS.map((option) => (
              <button
                key={option.key}
                type="button"
                onClick={() => setBoard(option.key)}
                aria-pressed={board === option.key}
                className={board === option.key ? PLATE_PRESSED : PLATE}
                {...explain(option.what)}
              >
                {option.label}
              </button>
            ))}
            <span className="title-line mt-2 text-ink">SORT</span>
            {FORUM_WINDOW_SORTS.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => setSort(option.value)}
                aria-pressed={sort === option.value}
                className={sort === option.value ? PLATE_PRESSED : PLATE}
                {...explain(`Lists the posts by ${option.label}, as the board's sort does.`)}
              >
                {option.label}
              </button>
            ))}
          </nav>
        ) : null}

        <div className={`dock-gap-foot min-h-0 overflow-y-auto ${tier === 'small' ? 'flex-1' : 'w-64 shrink-0'}`} data-forum-window-list>
          {replies.length > 0 ? (
            <Part title="REPLIES TO YOU" fresh={replies.length}>
              {replies.map((item) => (
                <ReplyRow key={item.id} item={item} tier={tier} onChoose={chooseReply} />
              ))}
            </Part>
          ) : null}
          <Part title={big ? (FORUM_WINDOW_BOARDS.find((option) => option.key === board)?.label ?? 'FEED') : 'NEWEST'}>
            {!forum.ready && listed.length === 0 ? <p className="px-1 text-label">READING THE BOARD...</p> : null}
            {forum.ready && listed.length === 0 ? <p className="px-1 text-label">NOTHING HERE YET.</p> : null}
            {listed.map((thread) => (
              <PostRow
                key={thread.id}
                thread={thread}
                read={postIsRead(forum.seenByThread, thread.id)}
                chosen={tier !== 'small' && shown?.id === thread.id}
                tier={tier}
                onChoose={choose}
              />
            ))}
          </Part>
        </div>

        {tier === 'small' ? null : (
          <div className="dock-gap-foot min-h-0 min-w-0 flex-1 overflow-y-auto" data-forum-window-preview>
            {missing ? (
              <p className="px-1 text-label" data-forum-window-missing>
                THIS POST IS NOT READ IN HERE YET. OPEN IN OS READS IT ON THE BOARD.
              </p>
            ) : shown === null ? (
              <p className="px-1 text-label">CHOOSE A POST TO READ IT HERE.</p>
            ) : shown.privateRecord !== undefined ? (
              <PrivateRecordRow thread={shown} isOpen={cardOpen} onToggle={(_, open) => setCardOpen(open)} />
            ) : (
              <ForumThreadCard
                key={shown.id}
                thread={shown}
                isOpen={cardOpen}
                onToggle={(threadId, open) => {
                  if (open) forum.markThreadRead(threadId);
                  setCardOpen(open);
                }}
              />
            )}
          </div>
        )}
      </div>

      {composing ? (
        <>
          <BannedNotice />
          <NewPostForm onClose={() => setComposing(false)} onCreated={(thread) => choose(thread.id)} />
        </>
      ) : null}
    </div>
    </ForumIdScope>
  );
}

/** A part of the list: its name between two rules, as the DESK's sections are, with a Rose chip for what is new. */
function Part({ title, fresh, children }: { title: string; fresh?: number; children: ReactNode }) {
  return (
    <section className="mb-3 last:mb-0" data-forum-window-part={title}>
      <div className="title-line text-ink">
        <span className="flex items-center gap-2">
          {title}
          {fresh !== undefined && fresh > 0 ? <span className="bg-bubble-pale px-1 text-label text-ink-bar">{fresh} NEW</span> : null}
        </span>
      </div>
      <div className="mt-1">{children}</div>
    </section>
  );
}

/** The square a post not read yet carries, as the DESK's and the bell's rows do; a read one keeps the room. */
function NewMark({ unread }: { unread: boolean }) {
  return (
    <span
      {...(unread ? { 'aria-label': 'New', title: 'New' } : { 'aria-hidden': true })}
      className={`inline-block h-2 w-2 shrink-0 self-center border ${unread ? 'border-ink-plate bg-ena' : 'border-transparent'}`}
    />
  );
}

/**
 * One post in the list. Small: a link onto the post on the board, in the site window. Wider and big: a press that reads it
 * beside the list.
 */
function PostRow({ thread, read, chosen, tier, onChoose }: { thread: ForumThread; read: boolean; chosen: boolean; tier: ForumTier; onChoose: (threadId: string) => void }) {
  const lines = (
    <>
      <span className={FIRST}>
        <NewMark unread={!read} />
        <span className={`min-w-0 truncate ${read ? '' : 'font-strong'}`}>{displayTitle(thread)}</span>
        <span className="ml-auto shrink-0 text-label">
          <RelativeShort at={thread.createdAt} />
        </span>
      </span>
      <span className={`${SECOND} pl-4`}>{`${postCredit(thread).displayName} · ${countReplies(thread.comments.length)}`}</span>
    </>
  );
  if (tier === 'small')
    return (
      <Link href={boardThreadHref(thread.id)} onClick={() => setSiteHidden(false)} className={ROW} data-forum-window-post={thread.id}>
        {lines}
      </Link>
    );
  return (
    <button
      type="button"
      onClick={() => onChoose(thread.id)}
      aria-pressed={chosen}
      className={`${ROW} ${chosen ? 'bg-pointed' : ''}`}
      data-forum-window-post={thread.id}
      {...explain('Reads this post beside the list.')}
    >
      {lines}
    </button>
  );
}

/** A reply or tag to you, not read yet: onto its post on the board (small), or read beside the list (wider, big). */
function ReplyRow({ item, tier, onChoose }: { item: AppNotification; tier: ForumTier; onChoose: (item: AppNotification) => void }) {
  const lines = (
    <>
      <span className={FIRST}>
        <NewMark unread />
        <span className="min-w-0 truncate">
          <span className="font-strong">{item.actorName}</span> {item.kind === 'tag' ? 'TAGGED YOU' : 'REPLIED'}
        </span>
        <span className="ml-auto shrink-0 text-label">
          <RelativeShort at={item.createdAt} />
        </span>
      </span>
      <span className={`${SECOND} pl-4`}>{`${item.threadTitle} · "${snippet(item.body, 90)}"`}</span>
    </>
  );
  const threadId = item.threadId ?? '';
  if (tier === 'small')
    return (
      <Link
        href={boardThreadHref(threadId)}
        onClick={() => {
          setSiteHidden(false);
          onChoose(item);
        }}
        className={ROW}
        data-forum-window-reply={item.id}
      >
        {lines}
      </Link>
    );
  return (
    <button type="button" onClick={() => onChoose(item)} className={ROW} data-forum-window-reply={item.id} {...explain('Reads the post this reply is on, beside the list.')}>
      {lines}
    </button>
  );
}
