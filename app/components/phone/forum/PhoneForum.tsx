'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import ForumGalleryView from '../../ForumGalleryView';
import ForumThreadCard from '../../ForumThreadCard';
import { useForum } from '../../ForumProvider';
import NewPostForm from '../../NewPostForm';
import PrivateRecordRow from '../../PrivateRecordRow';
import { findBoardPost, readBoardAddress } from '../../../lib/forum/anchors';
import { BOARD_VIEWS, readBoardPlace, type BoardView } from '../../../lib/forum/board-address';
import { emptyBoardLine, type EmptyClear } from '../../../lib/forum/board-empty';
import { selectBoardThreads } from '../../../lib/forum/board-query';
import { BOARD_SORTS, DEFAULT_SORT, DEFAULT_TOP_FRAME, SORT_STORAGE_KEY, frameLabel, parseStoredSort, readSortParams, sortLabel, type BoardSort, type TopFrame } from '../../../lib/forum/board-sort';
import { sortThreadsPinnedFirst } from '../../../lib/forum/pins';
import { phoneThreadHref } from '../../../lib/phone/phone-href';
import PhoneLinks from '../PhoneLinks';
import PhoneSheet, { usePhoneSheet } from '../PhoneSheet';
import { useRowTap } from './row-tap';

/** The sorts the phone offers: every one of the desktop board's (step 14b), in its order. */
const SORTS: readonly BoardSort[] = BOARD_SORTS.map((option) => option.value);
/** The board's four tabs, in the desktop's words (`?view=`, board-address.ts; step 14b). */
const VIEW_LABELS: Record<BoardView, string> = { feed: 'FEED', gallery: 'GALLERY', streams: 'STREAMS', activity: 'ACTIVITY' };
/** The keys an empty board offers on the phone, in the desktop's words (ForumBoard's EMPTY_CLEAR_LABELS); the phone has no source or music filter. */
const EMPTY_CLEAR_LABELS: Partial<Record<EmptyClear, string>> = { tags: 'CLEAR TAGS', feed: 'FEED', activity: 'ACTIVITY' };
const FRAMES: readonly TopFrame[] = ['hour', 'day', 'week', 'month', 'year', 'all'];
/** Posts shown at first, and how many more each MORE adds. */
const STEP = 20;

/** Storage has no event for this tab's own writes; the sort a press chooses is in the address, which wins anyway. */
const subscribeToNothing = () => () => {};
const readStoredSortWords = (): string | null => {
  try {
    return window.localStorage.getItem(SORT_STORAGE_KEY);
  } catch {
    return null; // No storage: HOT.
  }
};
const noStoredSort = (): string | null => null;
const subscribeToHash = (onChange: () => void) => {
  window.addEventListener('hashchange', onChange);
  return () => window.removeEventListener('hashchange', onChange);
};
const readHash = () => window.location.hash;
const noHash = () => '';

/**
 * FORUM on the phone (SPEC-android-app.md, step 8a; android-step8-plan.md): the board's FEED as one column. The desktop's
 * own sorting (`selectBoardThreads`, HOT by default, pins first) over the same store (`useForum`), and each row is the
 * desktop's `ForumThreadCard`, closed: its title, credit strip and tags. A tap on a row opens the post at its own phone
 * address (`/m/thread/<id>`); a tag on a row narrows the board to it (`?tags=`, the desktop's own word).
 *
 * The address carries the place as the desktop's does (`view`, `tags`, `match`, `sort`, `t`), so a shared `/forum?tags=lore`
 * lands here on the same posts. A shared post (`/forum#thread-x`, its `#` kept across the forward) moves on to that post.
 * The four tabs (step 14b) read the board as the desktop's do: GALLERY is the posts with a picture (the desktop's own
 * ForumGalleryView, one column at this width), STREAMS and ACTIVITY set the tags aside (Luke's 12A), FEED is posts only.
 */
export default function PhoneForum() {
  const forum = useForum();
  const router = useRouter();
  const pathname = usePathname() ?? '/m/forum';
  const params = useSearchParams();
  const [shown, setShown] = useState(STEP);
  const [composing, setComposing] = useState(false);
  const closeComposer = usePhoneSheet(composing, () => setComposing(false));

  const place = useMemo(() => readBoardPlace(new URLSearchParams(params.toString())), [params]);
  const tags = useMemo(() => place?.tags ?? [], [place]);
  const match = place?.match ?? 'any';
  const view: BoardView = place?.view ?? 'feed';
  /** STREAMS and ACTIVITY set the tags aside, not cleared (Luke's 12A, as the desktop board): they carry none. */
  const setAside = view === 'streams' || view === 'activity';
  // The sort last chosen (on the desktop board or here), read as the page draws; the server has none (HOT).
  const storedWords = useSyncExternalStore(subscribeToNothing, readStoredSortWords, noStoredSort);
  const storedSort = useMemo(() => parseStoredSort(storedWords), [storedWords]);
  const asked = readSortParams(new URLSearchParams(params.toString())) ?? storedSort;
  // A sort the phone does not offer (BY TAG, TITLE...) saved on the desktop reads as HOT here.
  const sort: BoardSort = asked !== null && SORTS.includes(asked.sort) ? asked.sort : DEFAULT_SORT;
  const frame: TopFrame = asked?.frame ?? DEFAULT_TOP_FRAME;

  // A post or reply named by the address's `#` (a shared link, a reply's own address): its phone address instead.
  const hash = useSyncExternalStore(subscribeToHash, readHash, noHash);
  const address = useMemo(() => readBoardAddress(hash), [hash]);
  // A reply is found once the board has its posts; a post or a tag needs no finding.
  const reply = address?.kind === 'comment' ? findBoardPost(forum.threads, address) : null;
  const goTo =
    address === null
      ? null
      : address.kind === 'tag'
        ? `${pathname}?tags=${encodeURIComponent(address.key)}`
        : address.kind === 'thread'
          ? phoneThreadHref(address.id)
          : reply !== null
            ? phoneThreadHref(reply.thread.id, reply.commentId)
            : null;
  const missing = address?.kind === 'comment' && reply === null && forum.ready;
  useEffect(() => {
    if (goTo !== null) router.replace(goTo);
  }, [goTo, router]);

  // The desktop board's own reading of each tab (ForumBoard's visibleThreads).
  const threads = useMemo(
    () =>
      sortThreadsPinnedFirst(
        selectBoardThreads(forum.threads, {
          query: '',
          sourceFilter: view === 'streams' ? 'stream' : view === 'activity' ? 'activity' : 'all',
          tagKeys: setAside ? [] : tags,
          tagMatchMode: match,
          sortMode: sort,
          topFrame: frame,
          imageOnly: view === 'gallery',
          postsOnly: view === 'feed',
        }),
        forum.pins,
      ),
    [forum.threads, forum.pins, tags, match, sort, frame, view, setAside],
  );
  /** An empty FEED with rows under ACTIVITY says so and offers the tab (R1130-62), as the desktop's does. */
  const activityCount = useMemo(
    () => (view === 'feed' && threads.length === 0 ? selectBoardThreads(forum.threads, { query: '', sourceFilter: 'activity', tagKeys: [], tagMatchMode: 'any', sortMode: 'new', topFrame: frame }).length : 0),
    [view, threads.length, forum.threads, frame],
  );
  const empty = emptyBoardLine({ view, tagLabels: setAside ? [] : tags.map((tag) => tag.toUpperCase()), match, sourceLabel: null, musicOnly: false, musicTagCount: 0, activityCount });

  /** The address with one word changed, every other word kept. */
  const go = useCallback(
    (change: (words: URLSearchParams) => void) => {
      const words = new URLSearchParams(params.toString());
      change(words);
      const query = words.toString();
      setShown(STEP);
      router.replace(query === '' ? pathname : `${pathname}?${query}`, { scroll: false });
    },
    [params, pathname, router],
  );
  const chooseSort = (next: BoardSort, nextFrame: TopFrame = frame) => {
    const choice = { sort: next, frame: nextFrame };
    try {
      window.localStorage.setItem(SORT_STORAGE_KEY, JSON.stringify(choice));
    } catch {
      // It still sorts; it just forgets.
    }
    go((words) => {
      words.set('sort', next);
      if (next === 'top') words.set('t', nextFrame);
      else words.delete('t');
    });
  };
  /** A tab: its word in the address (none for FEED, as the desktop writes it). */
  const chooseView = (next: BoardView) =>
    go((words) => {
      if (next === 'feed') words.delete('view');
      else words.set('view', next);
    });
  const clearForEmpty = (clear: EmptyClear) => {
    if (clear === 'tags')
      go((words) => {
        words.delete('tags');
        words.delete('match');
      });
    else chooseView(clear === 'activity' ? 'activity' : 'feed');
  };
  const dropTag = (tag: string) =>
    go((words) => {
      const left = tags.filter((one) => one !== tag);
      if (left.length === 0) {
        words.delete('tags');
        words.delete('match');
      } else words.set('tags', left.join(','));
    });

  const open = useCallback((threadId: string) => router.push(phoneThreadHref(threadId)), [router]);
  const onRowTap = useRowTap(open);

  return (
    <div className="phone-forum" data-phone-forum>
      <div className="phone-forum-head">
        <button type="button" className="phone-key phone-key-main" onClick={() => setComposing(true)} data-phone-new-post data-explain="Writes a new post on the board.">
          + NEW POST
        </button>
        <div className="phone-media-chips" role="group" aria-label="Board" data-phone-forum-views>
          {BOARD_VIEWS.map((one) => (
            <button key={one} type="button" className="phone-key phone-chip" aria-pressed={view === one} onClick={() => chooseView(one)} data-explain="Picks a tab: FEED is the posts people wrote, GALLERY the posts with a picture, STREAMS the records of past streams, ACTIVITY what the site files by itself.">
              {VIEW_LABELS[one]}
            </button>
          ))}
        </div>
        <div className="phone-media-chips" role="group" aria-label="Sort" data-disc-shows>
          {SORTS.map((one) => (
            <button key={one} type="button" className="phone-key phone-chip" aria-pressed={sort === one} onClick={() => chooseSort(one)} data-explain="Sorts the board: HOT is busy lately, NEW is newest first, TOP is the most liked, MOST REPLIES the most answered, TITLE A to Z, BY TAG the most of your tags.">
              {sortLabel(one)}
            </button>
          ))}
        </div>
        {sort === 'top' ? (
          <div className="phone-media-chips" role="group" aria-label="Top of" data-disc-shows>
            {FRAMES.map((one) => (
              <button key={one} type="button" className="phone-key phone-chip" aria-pressed={frame === one} onClick={() => chooseSort('top', one)} data-explain="How far back TOP looks: the most liked posts of this stretch of time.">
                {frameLabel(one)}
              </button>
            ))}
          </div>
        ) : null}
        {tags.length > 0 && setAside ? <p className="phone-stream-note">TAGS DON&apos;T APPLY TO {VIEW_LABELS[view]}.</p> : null}
        {tags.length > 0 && !setAside ? (
          <div className="phone-chip-row" data-phone-forum-tags>
            {tags.map((tag) => (
              <button key={tag} type="button" className="phone-key phone-chip" aria-pressed onClick={() => dropTag(tag)} aria-label={`Stop narrowing to ${tag}`} data-explain="Stops showing only the posts with this tag.">
                {tag.toUpperCase()} ×
              </button>
            ))}
          </div>
        ) : null}
      </div>

      {missing ? <p className="phone-stream-note">THAT REPLY IS NOT ON THE BOARD ANY MORE.</p> : null}
      {forum.loadError !== null ? <p className="phone-stream-note">{forum.loadError}</p> : null}
      {forum.ready && threads.length === 0 ? (
        <div data-phone-forum-empty>
          {/* The desktop board's own words for an empty tab (board-empty.ts), and the keys that clear what emptied it. */}
          <p className="phone-stream-note">{forum.threads.length === 0 ? 'THE BOARD IS EMPTY.' : empty.line}</p>
          {forum.threads.length > 0 && empty.clears.some((clear) => EMPTY_CLEAR_LABELS[clear] !== undefined) ? (
            <div className="phone-chip-row">
              {empty.clears.map((clear) =>
                EMPTY_CLEAR_LABELS[clear] === undefined ? null : (
                  <button key={clear} type="button" className="phone-key phone-chip" onClick={() => clearForEmpty(clear)} data-explain="Undoes what is hiding every post right now.">
                    {EMPTY_CLEAR_LABELS[clear]}
                  </button>
                ),
              )}
            </div>
          ) : null}
        </div>
      ) : null}

      <PhoneLinks className="phone-forum-list">
        {view === 'gallery' ? (
          /* The wall of pictures: the desktop's own, one column at a phone's width; a tile opens its post's own screen. */
          <ForumGalleryView threads={threads.slice(0, shown)} onOpen={open} tagFilter={tags} seenByThread={forum.seenByThread} />
        ) : (
          <div onClickCapture={onRowTap} id="forum-thread-list" className="text-ink">
            {threads.slice(0, shown).map((thread) =>
              thread.privateRecord === undefined ? (
                <ForumThreadCard key={thread.id} thread={thread} isOpen={false} tagFilter={setAside ? [] : tags} onToggle={(id, wantOpen) => wantOpen && open(id)} />
              ) : (
                <PrivateRecordRow key={thread.id} thread={thread} isOpen={false} onToggle={(id, wantOpen) => wantOpen && open(id)} />
              ),
            )}
          </div>
        )}
      </PhoneLinks>
      {threads.length > shown ? (
        <button type="button" className="phone-key phone-forum-more" onClick={() => setShown((now) => now + STEP)} data-explain="Shows the next posts on the board." data-phone-forum-more>
          MORE ({threads.length - shown} LEFT)
        </button>
      ) : null}

      {composing ? (
        <PhoneSheet label="NEW POST" onClose={() => closeComposer()}>
          <div className="phone-card-title">NEW POST</div>
          <NewPostForm bare onClose={() => closeComposer()} onCreated={(thread) => closeComposer(() => open(thread.id))} />
        </PhoneSheet>
      ) : null}
    </div>
  );
}
