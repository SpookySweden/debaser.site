'use client';

import { usePathname } from 'next/navigation';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { authorFromAccount } from '../lib/auth/author';
import { getForumRepository } from '../lib/forum/repository';
import { getProfileRepository } from '../lib/profile/repository';
import { profileAnchorTarget } from '../lib/forum/anchors';
import { profileCommentThreads } from '../lib/forum/profile-threads';
import type { ProfileCommentEntry } from '../lib/profile/types';
import { pinForThread as livePinForThread } from '../lib/forum/pins';
import { accountOf, loadMarks, saveThreadRead, subscribeToMergedMarks, type ReadMarks } from '../lib/forum/read-state';
import { registerMadeFiler } from '../lib/forum/made-filing';
import { readTagColours, rememberTagColour as rememberTagColourInStore } from '../lib/forum/tag-colours';
import { buildTagVocabulary, canonicalTagLabel, type TagOption } from '../lib/forum/tag-vocabulary';
import type {
  AddCommentResult,
  CommentPatch,
  ForumAnchor,
  ForumAuthor,
  ForumDataSource,
  ForumPreview,
  ForumRepository,
  ForumThread,
  ForumTrack,
  PinDurationKey,
  ThreadPatch,
  ThreadPin,
} from '../lib/forum/types';
import { useAuth } from './AuthProvider';
import { useModeration } from './ModerationProvider';
import { noteHistory } from '../lib/recommender/history';
import { cheerCompanion } from '../lib/companion/events';
import { notePosted } from '../lib/ui/visitor-mode-store';
import { keptAccountOf, keptSessionAccount, readKept, writeKept } from '../lib/kept/kept';

export type CreateThreadRequest = {
  title: string;
  body: string;
  anchor: ForumAnchor;
  /** Tags chosen in the colour coded chooser. */
  userTags?: string[];
  /** Artwork attached to a general board post. */
  media?: ForumPreview;
  /** The MP3 filed with the post. */
  track?: ForumTrack;
};

export type AddCommentRequest = {
  body: string;
  /** Reply onto an existing thread... */
  threadId?: string;
  /** ...or file against an asset / text box (creates its thread when missing). */
  anchor?: ForumAnchor;
  /** Reply to an existing comment instead of the post itself. */
  parentId?: string;
  /** Tags chosen in the colour coded chooser. */
  userTags?: string[];
  /** Artwork attached to this reply. */
  media?: ForumPreview;
  /** The MP3 filed with this reply. */
  track?: ForumTrack;
};

export type ForumContextValue = {
  threads: ForumThread[];
  /** Reads the board again. For a change the board hears no event for: joining a private stream makes its record readable. */
  refreshThreads: () => Promise<void>;
  /**
   * The pins, newest first, lapsed ones included.
   *
   * Read with the board and updated in the same way, so a pin taken on one screen is at the top
   * of the board on every other. Screens ask `pinForThread` / `livePins` (app/lib/forum/pins.ts)
   * rather than reading this list directly, because a lapsed pin is still *in* the list - it is
   * history - while it is no longer doing anything.
   */
  pins: ThreadPin[];
  author: ForumAuthor;
  source: ForumDataSource;
  ready: boolean;
  /**
   * True while the board on screen is the one this browser kept from last time (R1130-65), before the fresh read has
   * landed: the board says UPDATING... meanwhile. The fresh read replaces it whole, so nothing kept outlives it.
   */
  fromKept: boolean;
  /** Set when the board could not be read: shown beside the controls, so a failed read never looks like an empty board. */
  loadError: string | null;
  /** Ranked tag options: most used first, starter tags always present. */
  tagVocabulary: TagOption[];
  /** Colours chosen in the tag picker, keyed by canonical tag key. */
  tagColours: Record<string, string>;
  /** Stores a picked colour so the tag always comes back in it. */
  rememberTagColour: (label: string, colour: string) => void;
  /**
   * Posts this reader has already opened, by post id, and when.
   *
   * The board's reading state rather than the archive's: it lives in this browser, belongs to the
   * account that is signed in, and is what the rows are drawn quiet or white from
   * (`app/lib/forum/read-state.ts`). A post nobody has opened is simply absent from the map.
   */
  seenByThread: ReadMarks;
  /** Marks a post read, as of now. Opening a row is what the board calls this from. */
  markThreadRead: (threadId: string) => void;
  createThread: (request: CreateThreadRequest) => Promise<ForumThread>;
  addComment: (request: AddCommentRequest) => Promise<AddCommentResult>;
  /**
   * Moderation, for the author and for the house account.
   *
   * A single write each: the repository hands back the changed thread and the
   * realtime subscription redraws the board, so there is nothing to keep in step
   * here. Who may make them is the database's business (see
   * app/lib/forum/types.ts).
   */
  updateThread: (threadId: string, patch: ThreadPatch) => Promise<ForumThread>;
  deleteThread: (threadId: string) => Promise<void>;
  updateComment: (commentId: string, patch: CommentPatch) => Promise<ForumThread>;
  deleteComment: (commentId: string) => Promise<void>;
  /**
   * Pinning, for the house account alone.
   *
   * The board's way of saying "read this one": a pinned post sits at the top of the list and
   * leads the wire, for a set time or forever. Both stores refuse anybody but the moderator, and
   * the database refuses again - so this pair is only what the screen calls, not what decides.
   */
  pinThread: (threadId: string, duration: PinDurationKey) => Promise<void>;
  unpinThread: (threadId: string) => Promise<void>;
  /** The live pin on that post, if a moderator has one on it. */
  pinForThread: (threadId: string) => ThreadPin | undefined;
  threadForAnchor: (anchor: ForumAnchor) => ForumThread | undefined;
  commentCountForAnchor: (anchor: ForumAnchor) => number;
  /**
   * Files a comment on a profile, a picture, or the track beside it.
   *
   * The board draws those comments as threads of their own, and their reply box calls this instead
   * of `addComment`: the words belong in the profile store, where the owner's comments switch and a
   * pinned remark already live, and where the profile page is reading them from.
   */
  addProfileComment: (anchor: ForumAnchor, body: string) => Promise<void>;
  clearLocalPosts: () => Promise<void>;
};

const ForumContext = createContext<ForumContextValue | null>(null);

/** The profile comments on the board are read again on arriving where they show, unless read this recently. */
const COMMENT_FEED_FRESH_MS = 5 * 1000;
/** And on any other page change, once they are this old. */
const COMMENT_FEED_STALE_MS = 60 * 1000;

/**
 * What FORUM keeps of the board in this browser, per account (app/lib/kept/kept.ts; R1130-65): the newest threads by
 * last activity, any pinned one besides, and the pins, so the next visit opens on the board seen last time while the
 * fresh one is read. Luke, 2026-11-30: "Yes, per account (Recommended)".
 */
const KEPT_BOARD = 'forum.board';
const KEPT_BOARD_VERSION = 1;
const KEPT_BOARD_THREADS = 40;
/** Written this long after the board last changed, so a busy minute is one write. */
const KEPT_BOARD_WRITE_MS = 1500;
type KeptBoard = { threads: ForumThread[]; pins: ThreadPin[] };

function boardToKeep(threads: ForumThread[], pins: ThreadPin[]): KeptBoard {
  const activity = (thread: ForumThread) =>
    thread.comments.reduce((latest, comment) => (comment.createdAt > latest ? comment.createdAt : latest), thread.createdAt);
  const kept = new Set(
    [...threads]
      .sort((a, b) => activity(b).localeCompare(activity(a)))
      .slice(0, KEPT_BOARD_THREADS)
      .map((thread) => thread.id),
  );
  for (const pin of pins) kept.add(pin.threadId);
  // In the order the store gave them, as the fresh read will.
  return { threads: threads.filter((thread) => kept.has(thread.id)), pins };
}

/**
 * Board state for the whole site.
 *
 * The provider is mounted in `app/layout.tsx`, so every comment box (home page,
 * concepts page, forum page) reads and writes the same list through the
 * repository - that is what lets a comment under an asset show up as a thread
 * on /forum. Swapping `FORUM_DATA_SOURCE` to Supabase changes nothing here: the
 * initial fetch and the realtime subscription already go through the interface.
 */
export default function ForumProvider({ children }: { children: React.ReactNode }) {
  const { user, status } = useAuth();
  // Signed in, a post is filed under the account id (auth.users.id on the
  // Supabase backend); signed out it stays Anonymous with a null id.
  const author = useMemo(() => authorFromAccount(user), [user]);
  const repositoryRef = useRef<ForumRepository | null>(null);
  // The board starts empty and fills from the repository on mount, so the
  // server render and the first client pass agree and no placeholder posts ever
  // appear.
  const [threads, setThreads] = useState<ForumThread[]>([]);
  /**
   * The comments the profile store holds, read once beside the board.
   *
   * They are shown as threads of their own (`profileCommentThreads`): a profile, one of its
   * pictures and the track beside it are each a subject somebody can comment on, and the board is
   * where everything is read. The writing stays a profile write - see `addProfileComment` - so the
   * owner's comments switch and a pinned remark keep working.
   */
  const [profileComments, setProfileComments] = useState<ProfileCommentEntry[]>([]);
  const [pins, setPins] = useState<ThreadPin[]>([]);
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [source] = useState<ForumDataSource>(() => getForumRepository().source);
  /** The board on screen is the kept one (see `fromKept` above). */
  const [fromKept, setFromKept] = useState(false);
  /** Whether a fresh read of the board (or of the pins) has landed: a kept copy arriving after it is not shown. */
  const boardLanded = useRef(false);
  const pinsLanded = useRef(false);
  /**
   * The account this tab keeps the board for: the one the stored session named when the board was read and still names.
   * Null keeps nothing - set so when the session changes under an open tab (a sign-out elsewhere), until the next visit.
   */
  const keepingFor = useRef<string | null>(null);

  useEffect(() => {
    const repository = getForumRepository();
    repositoryRef.current = repository;
    let cancelled = false;

    // The board kept from last time, shown at once if it beats the fresh read (R1130-65). Asked of the stored session,
    // so it opens before the sign-in state has loaded; a browser that keeps nothing answers null and the board loads as today.
    const askedFor = keptSessionAccount();
    if (askedFor !== null) {
      void readKept<KeptBoard>(askedFor, KEPT_BOARD, KEPT_BOARD_VERSION).then((kept) => {
        if (cancelled || kept === null || boardLanded.current || kept.data.threads.length === 0) return;
        setThreads(kept.data.threads);
        if (!pinsLanded.current) setPins(kept.data.pins);
        setFromKept(true);
      });
    }

    void repository
      .listThreads()
      .then((next) => {
        if (cancelled) return;
        boardLanded.current = true;
        keepingFor.current = askedFor !== null && askedFor === keptSessionAccount() ? askedFor : null;
        setFromKept(false);
        setThreads(next);
        setLoadError(null);
        setReady(true);
      })
      .catch(() => {
        if (cancelled) return;
        setLoadError('THE BOARD COULD NOT BE READ. RELOAD TO TRY AGAIN.');
        setReady(true);
      });

    // The pins come in beside the board: the same read, the same failure policy (a board that
    // cannot be read is not made worse by an empty list of pins).
    void repository
      .listPins()
      .then((next) => {
        if (cancelled) return;
        pinsLanded.current = true;
        setPins(next);
      })
      // A failed read shows no pins, as it always did: kept ones are not left standing in for it.
      .catch(() => {
        if (!cancelled && !pinsLanded.current) setPins([]);
      });

    // And the profile store's comments: one read for the whole site (the repository docs explain
    // why it is a list rather than a page at a time). A board that cannot be read is not made worse
    // by a board without profile comments, so a failure here is silent too - see the effect below,
    // which keeps that read fresh as the reader moves around.

    const unsubscribe = repository.subscribe((next) => {
      if (cancelled) return;
      boardLanded.current = true;
      // Read under a session that is no longer the one kept for: keep nothing more in this tab.
      if (keepingFor.current !== null && keepingFor.current !== keptSessionAccount()) keepingFor.current = null;
      setFromKept(false);
      setThreads(next);
    });

    const unsubscribePins = repository.subscribePins((next) => {
      if (cancelled) return;
      pinsLanded.current = true;
      setPins(next);
    });

    return () => {
      cancelled = true;
      unsubscribe();
      unsubscribePins();
    };
  }, []);

  const [tagColours, setTagColours] = useState<Record<string, string>>({});

  /**
   * The profile store's comments, read again whenever the reader arrives somewhere.
   *
   * One read, for the whole site: a comment filed on a profile page has to be on the board by the
   * time the reader gets there, and somebody who has been reading one page while a comment landed
   * should not have to reload to see it. It is a cheap read and a silent failure - a board without
   * profile comments is still a board.
   */
  const pathname = usePathname();
  const commentFeedReadAt = useRef(0);

  useEffect(() => {
    // Not on every page change (PERF): arriving on the board or a profile, where these show, reads it unless it was read
    // in the last few seconds; anywhere else only once it is a minute old.
    const where = pathname ?? '';
    const shows = where === '/forum' || where.startsWith('/profile');
    const age = Date.now() - commentFeedReadAt.current;
    if (age < (shows ? COMMENT_FEED_FRESH_MS : COMMENT_FEED_STALE_MS)) return;
    const startedAt = Date.now();
    commentFeedReadAt.current = startedAt;

    // Only the newest read lands (a page change no longer cancels it: the next one may be skipped).
    void getProfileRepository()
      .listCommentFeed()
      .then((next) => {
        if (commentFeedReadAt.current === startedAt) setProfileComments(next);
      })
      .catch(() => {
        // A failed read is tried again on the next page change, as it always was.
        if (commentFeedReadAt.current === startedAt) commentFeedReadAt.current = 0;
      });
  }, [pathname]);

  // Colours chosen in the tag picker are kept in localStorage; load them once
  // after mount (rAF keeps the setState out of the effect body itself).
  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setTagColours(readTagColours()));
    return () => window.cancelAnimationFrame(frame);
  }, []);

  const rememberTagColour = useCallback((label: string, colour: string) => {
    rememberTagColourInStore(label, colour);
    setTagColours(readTagColours());
  }, []);

  /**
   * What this reader has read, loaded per account and written back on every open.
   *
   * The provider is where it lives because *the board* is what opens a post - a card is drawn for a
   * post the reader may only be scrolling past - and because the marks are read by rows all over the
   * tree. Loading is keyed on the account: signing out drops to the guest's own list rather than
   * showing one account's reading as another's.
   */
  const [seenByThread, setSeenByThread] = useState<ReadMarks>({});
  const account = accountOf(author);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setSeenByThread(loadMarks(account)));
    // Signed in, the account's marks are merged in on sign-in (SPEC-forum-v3.md, F1B): read them again then.
    const unsubscribe = subscribeToMergedMarks(() => setSeenByThread(loadMarks(account)));
    return () => {
      window.cancelAnimationFrame(frame);
      unsubscribe();
    };
  }, [account]);

  /** The board as it stands, read by `markThreadRead` without changing that function when the board changes. */
  const threadsForHistory = useRef(threads);
  useEffect(() => {
    threadsForHistory.current = threads;
  }, [threads]);
  const markThreadRead = useCallback(
    (threadId: string) => {
      setSeenByThread(saveThreadRead(account, threadId, new Date().toISOString()));
      // FOR YOU's private history (SPEC-recommender.md). A private stream's record (no title, no words) stays out.
      const thread = threadsForHistory.current.find((one) => one.id === threadId);
      if (thread !== undefined && !thread.privateRecord && thread.title !== '') {
        noteHistory({ kind: 'thread', ref: threadId, title: thread.title, maker: thread.author.displayName, words: thread.tags.map((tag) => tag.label), action: 'read' });
      }
    },
    [account],
  );

  /**
   * The board everything reads: its own threads, then one more for every profile subject that
   * carries comments.
   *
   * Folding them in here rather than at each call site means the whole board already works on them -
   * the source filter, the tag filter, the search, the sort, the wire, the account pages - without
   * any of those knowing where a profile comment is stored.
   */
  // Moderation (SPEC-moderation.md): a blocked person's posts, replies and comments, and other people's hidden ones, are left out
  // here for the mock store and for rows that arrived before a block (the database already leaves them out of every read).
  const moderation = useModeration();
  const { shows } = moderation;
  const boardThreads = useMemo(
    () => [
      ...profileCommentThreads(profileComments.filter((entry) => shows('profile_comment', entry.comment.id, entry.comment.author.id, entry.comment.hidden))),
      ...threads
        .filter((thread) => shows('thread', thread.id, thread.author.id, thread.hidden))
        .map((thread) => {
          const comments = thread.comments.filter((comment) => shows('reply', comment.id, comment.author.id, comment.hidden));
          return comments.length === thread.comments.length ? thread : { ...thread, comments };
        }),
    ],
    [profileComments, threads, shows],
  );

  // A block, an unblock or a moderator's hide anywhere: read the board and the profile comments again.
  const moderationVersion = moderation.version;
  useEffect(() => {
    if (moderationVersion === 0) return;
    let cancelled = false;
    void getForumRepository()
      .listThreads()
      .then((next) => {
        if (!cancelled) setThreads(next);
      })
      .catch(() => undefined);
    void getProfileRepository()
      .listCommentFeed()
      .then((next) => {
        if (!cancelled) setProfileComments(next);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [moderationVersion]);

  const tagVocabulary = useMemo(() => buildTagVocabulary(boardThreads, tagColours), [boardThreads, tagColours]);

  // Signed in or out in this tab: the board on screen was read for somebody else, so this tab keeps nothing more (as after
  // a sign-out heard from the realtime side); the next visit reads and keeps afresh.
  useEffect(() => {
    if (status === 'loading') return;
    if (keepingFor.current !== null && keepingFor.current !== keptAccountOf(user?.id ?? null)) keepingFor.current = null;
  }, [user, status]);

  // Keep the board as read, a moment after it last changed, without what this reader has blocked or may not see (the
  // same filter as the board above): a kept board opens before the block list has been read. writeKept refuses too
  // unless the session is still that account.
  useEffect(() => {
    const account = keepingFor.current;
    if (!ready || fromKept || account === null) return;
    const timer = window.setTimeout(() => {
      if (keepingFor.current !== account) return;
      const seen = threads
        .filter((thread) => shows('thread', thread.id, thread.author.id, thread.hidden))
        .map((thread) => {
          const comments = thread.comments.filter((comment) => shows('reply', comment.id, comment.author.id, comment.hidden));
          return comments.length === thread.comments.length ? thread : { ...thread, comments };
        });
      void writeKept(account, KEPT_BOARD, KEPT_BOARD_VERSION, boardToKeep(seen, pins));
    }, KEPT_BOARD_WRITE_MS);
    return () => window.clearTimeout(timer);
  }, [threads, pins, ready, fromKept, shows]);

  /**
   * Folds chosen tags onto labels already in use, so a near-duplicate spelling
   * ("lores") becomes the existing tag ("LORE") and keeps its colour - for the
   * mock board and for Supabase alike, since this runs before the repository.
   */
  const canonicaliseUserTags = useCallback(
    (labels: string[] | undefined) => {
      if (labels === undefined || labels.length === 0) return [];

      const known = tagVocabulary.map((option) => option.label);
      return labels.map((label) => canonicalTagLabel(label, known)).filter((label) => label.length > 0);
    },
    [tagVocabulary],
  );

  const createThread = useCallback(
    async (request: CreateThreadRequest) => {
      const repository = repositoryRef.current ?? getForumRepository();
      return repository.createThread({
        title: request.title.trim(),
        body: request.body.trim(),
        anchor: request.anchor,
        author,
        userTags: canonicaliseUserTags(request.userTags),
        media: request.media,
        track: request.track,
      }).then(cheerCompanion).then(notePosted);
    },
    [author, canonicaliseUserTags],
  );

  // MADE rows (SPEC-forum-v3.md, M1A): what `fileMade` needs from the board, wherever a thing is made public.
  const threadsForMade = useRef(threads);
  useEffect(() => {
    threadsForMade.current = threads;
  }, [threads]);
  useEffect(() => {
    registerMadeFiler({
      person: () => (author.id === null ? null : { id: author.id, displayName: author.displayName }),
      threads: () => threadsForMade.current,
      create: async (request) => {
        const thread = await createThread(request);
        // On the board at once in this tab, so the maker sees their row without waiting for the feed.
        setThreads((current) => (current.some((item) => item.id === thread.id) ? current : [thread, ...current]));
        return thread;
      },
      // The kinds a row lists (its body): the maker's own post, rewritten when their switches change that day.
      update: async (threadId, body) => {
        const repository = repositoryRef.current ?? getForumRepository();
        const thread = await repository.updateThread(threadId, { body });
        setThreads((current) => current.map((item) => (item.id === thread.id ? thread : item)));
        return thread;
      },
    });
    return () => registerMadeFiler(null);
  }, [author, createThread]);

  const addComment = useCallback(
    async (request: AddCommentRequest) => {
      const repository = repositoryRef.current ?? getForumRepository();
      return repository.addComment({
        body: request.body.trim(),
        author,
        threadId: request.threadId,
        anchor: request.anchor,
        parentId: request.parentId,
        userTags: canonicaliseUserTags(request.userTags),
        media: request.media,
        track: request.track,
      }).then(cheerCompanion).then(notePosted);
    },
    [author, canonicaliseUserTags],
  );

  const updateThread = useCallback(async (threadId: string, patch: ThreadPatch) => {
    const repository = repositoryRef.current ?? getForumRepository();
    const thread = await repository.updateThread(threadId, patch);
    setThreads((current) => current.map((item) => (item.id === thread.id ? thread : item)));
    return thread;
  }, []);

  const deleteThread = useCallback(async (threadId: string) => {
    const repository = repositoryRef.current ?? getForumRepository();
    await repository.deleteThread(threadId);
    setThreads((current) => current.filter((item) => item.id !== threadId));
  }, []);

  const updateComment = useCallback(async (commentId: string, patch: CommentPatch) => {
    const repository = repositoryRef.current ?? getForumRepository();
    const thread = await repository.updateComment(commentId, patch);
    setThreads((current) => current.map((item) => (item.id === thread.id ? thread : item)));
    return thread;
  }, []);

  const deleteComment = useCallback(async (commentId: string) => {
    const repository = repositoryRef.current ?? getForumRepository();
    await repository.deleteComment(commentId);
    // The replies that answered it went too, so the board is re-read rather than
    // patched by hand.
    setThreads(await repository.listThreads());
  }, []);

  /**
   * Pinning, as the moderator's request. The store checks who is asking and the database checks
   * again, so nothing here decides anything - it only files the ask and keeps what comes back.
   */
  const pinThread = useCallback(
    async (threadId: string, duration: PinDurationKey) => {
      const repository = repositoryRef.current ?? getForumRepository();
      setPins(await repository.pinThread({ threadId, duration, moderator: author }));
    },
    [author],
  );

  const unpinThread = useCallback(async (threadId: string) => {
    const repository = repositoryRef.current ?? getForumRepository();
    setPins(await repository.unpinThread(threadId));
  }, []);

  const pinForThread = useCallback((threadId: string) => livePinForThread(pins, threadId), [pins]);

  const threadForAnchor = useCallback(
    (anchor: ForumAnchor) =>
      boardThreads.find((thread) => thread.anchor.kind === anchor.kind && thread.anchor.id === anchor.id),
    [boardThreads],
  );

  const commentCountForAnchor = useCallback(
    (anchor: ForumAnchor) => threadForAnchor(anchor)?.comments.length ?? 0,
    [threadForAnchor],
  );

  const refreshThreads = useCallback(async () => {
    const repository = repositoryRef.current ?? getForumRepository();
    setThreads(await repository.listThreads());
  }, []);

  const clearLocalPosts = useCallback(async () => {
    const repository = repositoryRef.current ?? getForumRepository();
    await repository.clearLocalPosts?.();
    setThreads(await repository.listThreads());
  }, []);

  /**
   * Filing a comment on a profile, a picture, or the track beside it.
   *
   * One write, in the profile store, whichever page asked for it: the board's reply box on a profile
   * thread and the profile's own comment window both land in that store, so a remark is written once
   * and read back in both places. The anchor says which of the three subjects it is and which version
   * of it, so a comment filed from the board attaches exactly as one filed on the page does.
   */
  const addProfileComment = useCallback(
    async (anchor: ForumAnchor, body: string) => {
      const target = profileAnchorTarget(anchor);
      if (target === null) throw new Error('THAT IS NOT A PROFILE TO COMMENT ON.');

      const profiles = getProfileRepository();
      await profiles.addComment(target.userId, {
        kind: target.kind,
        author,
        body,
        ...(target.kind === 'avatar' && target.versionId !== undefined ? { avatarVersionId: target.versionId } : {}),
        ...(target.kind === 'song' && target.versionId !== undefined ? { songVersionId: target.versionId } : {}),
      });

      // Read the feed back rather than patching it here: the store is what knows which version a
      // picture comment was attached to, and it is also what the profile page itself is reading.
      setProfileComments(await profiles.listCommentFeed());
    },
    [author],
  );

  const value = useMemo<ForumContextValue>(
    () => ({
      threads: boardThreads,
      pins,
      author,
      source,
      ready,
      fromKept,
      loadError,
      tagVocabulary,
      tagColours,
      rememberTagColour,
      seenByThread,
      markThreadRead,
      createThread,
      addComment,
      updateThread,
      deleteThread,
      updateComment,
      deleteComment,
      pinThread,
      unpinThread,
      pinForThread,
      threadForAnchor,
      commentCountForAnchor,
      addProfileComment,
      clearLocalPosts,
      refreshThreads,
    }),
    [
      boardThreads,
      pins,
      author,
      source,
      ready,
      fromKept,
      loadError,
      tagVocabulary,
      tagColours,
      rememberTagColour,
      seenByThread,
      markThreadRead,
      createThread,
      addComment,
      updateThread,
      deleteThread,
      updateComment,
      deleteComment,
      pinThread,
      unpinThread,
      pinForThread,
      threadForAnchor,
      commentCountForAnchor,
      addProfileComment,
      clearLocalPosts,
      refreshThreads,
    ],
  );

  return <ForumContext.Provider value={value}>{children}</ForumContext.Provider>;
}

export function useForum(): ForumContextValue {
  const value = useContext(ForumContext);
  if (value === null) throw new Error('useForum must be used inside <ForumProvider>.');
  return value;
}
