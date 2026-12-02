'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import ForumThreadCard from '../../ForumThreadCard';
import { useForum } from '../../ForumProvider';
import NewPostForm from '../../NewPostForm';
import PrivateRecordRow from '../../PrivateRecordRow';
import { findBoardPost, readBoardAddress } from '../../../lib/forum/anchors';
import { readBoardPlace } from '../../../lib/forum/board-address';
import { selectBoardThreads } from '../../../lib/forum/board-query';
import { DEFAULT_SORT, DEFAULT_TOP_FRAME, SORT_STORAGE_KEY, frameLabel, parseStoredSort, readSortParams, sortLabel, type BoardSort, type TopFrame } from '../../../lib/forum/board-sort';
import { sortThreadsPinnedFirst } from '../../../lib/forum/pins';
import { phoneThreadHref } from '../../../lib/phone/phone-href';
import PhoneLinks from '../PhoneLinks';
import PhoneSheet, { usePhoneSheet } from '../PhoneSheet';
import { useRowTap } from './row-tap';

/** The sorts the phone offers (the desktop's menu has BY TAG, MOST REPLIES and TITLE too: desktop only for now). */
const SORTS: readonly BoardSort[] = ['hot', 'new', 'top'];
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
 * The address carries the place as the desktop's does (`tags`, `match`, `sort`, `t`), so a shared `/forum?tags=lore` lands
 * here on the same posts. A shared post (`/forum#thread-x`, its `#` kept across the forward) moves on to that post.
 * GALLERY, STREAMS and ACTIVITY stay on the desktop board for now.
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

  const threads = useMemo(
    () =>
      sortThreadsPinnedFirst(
        selectBoardThreads(forum.threads, { query: '', sourceFilter: 'all', tagKeys: tags, tagMatchMode: match, sortMode: sort, topFrame: frame, postsOnly: true }),
        forum.pins,
      ),
    [forum.threads, forum.pins, tags, match, sort, frame],
  );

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
        <div className="phone-media-chips" role="group" aria-label="Sort">
          {SORTS.map((one) => (
            <button key={one} type="button" className="phone-key phone-chip" aria-pressed={sort === one} onClick={() => chooseSort(one)} data-explain="Sorts the board: HOT is busy lately, NEW is newest first, TOP is the most liked.">
              {sortLabel(one)}
            </button>
          ))}
        </div>
        {sort === 'top' ? (
          <div className="phone-media-chips" role="group" aria-label="Top of">
            {FRAMES.map((one) => (
              <button key={one} type="button" className="phone-key phone-chip" aria-pressed={frame === one} onClick={() => chooseSort('top', one)} data-explain="How far back TOP looks: the most liked posts of this stretch of time.">
                {frameLabel(one)}
              </button>
            ))}
          </div>
        ) : null}
        {tags.length > 0 ? (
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
        <p className="phone-stream-note">{tags.length > 0 ? 'NO POSTS WEAR THAT TAG.' : 'NO POSTS YET.'}</p>
      ) : null}

      <PhoneLinks className="phone-forum-list">
        <div onClickCapture={onRowTap} id="forum-thread-list" className="text-ink">
          {threads.slice(0, shown).map((thread) =>
            thread.privateRecord === undefined ? (
              <ForumThreadCard key={thread.id} thread={thread} isOpen={false} tagFilter={tags} onToggle={(id, wantOpen) => wantOpen && open(id)} />
            ) : (
              <PrivateRecordRow key={thread.id} thread={thread} isOpen={false} onToggle={(id, wantOpen) => wantOpen && open(id)} />
            ),
          )}
        </div>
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
