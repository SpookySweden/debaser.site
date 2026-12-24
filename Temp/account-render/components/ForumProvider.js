"use strict";
'use client';
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = ForumProvider;
exports.useForum = useForum;
const jsx_runtime_1 = require("react/jsx-runtime");
const navigation_1 = require("next/navigation");
const react_1 = require("react");
const author_1 = require("../lib/auth/author");
const repository_1 = require("../lib/forum/repository");
const repository_2 = require("../lib/profile/repository");
const anchors_1 = require("../lib/forum/anchors");
const profile_threads_1 = require("../lib/forum/profile-threads");
const pins_1 = require("../lib/forum/pins");
const read_state_1 = require("../lib/forum/read-state");
const made_filing_1 = require("../lib/forum/made-filing");
const tag_colours_1 = require("../lib/forum/tag-colours");
const tag_vocabulary_1 = require("../lib/forum/tag-vocabulary");
const AuthProvider_1 = require("./AuthProvider");
const ModerationProvider_1 = require("./ModerationProvider");
const history_1 = require("../lib/recommender/history");
const events_1 = require("../lib/companion/events");
const visitor_mode_store_1 = require("../lib/ui/visitor-mode-store");
const kept_1 = require("../lib/kept/kept");
const ForumContext = (0, react_1.createContext)(null);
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
function boardToKeep(threads, pins) {
    const activity = (thread) => thread.comments.reduce((latest, comment) => (comment.createdAt > latest ? comment.createdAt : latest), thread.createdAt);
    const kept = new Set([...threads]
        .sort((a, b) => activity(b).localeCompare(activity(a)))
        .slice(0, KEPT_BOARD_THREADS)
        .map((thread) => thread.id));
    for (const pin of pins)
        kept.add(pin.threadId);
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
function ForumProvider({ children }) {
    const { user, status } = (0, AuthProvider_1.useAuth)();
    // Signed in, a post is filed under the account id (auth.users.id on the
    // Supabase backend); signed out it stays Anonymous with a null id.
    const author = (0, react_1.useMemo)(() => (0, author_1.authorFromAccount)(user), [user]);
    const repositoryRef = (0, react_1.useRef)(null);
    // The board starts empty and fills from the repository on mount, so the
    // server render and the first client pass agree and no placeholder posts ever
    // appear.
    const [threads, setThreads] = (0, react_1.useState)([]);
    /**
     * The comments the profile store holds, read once beside the board.
     *
     * They are shown as threads of their own (`profileCommentThreads`): a profile, one of its
     * pictures and the track beside it are each a subject somebody can comment on, and the board is
     * where everything is read. The writing stays a profile write - see `addProfileComment` - so the
     * owner's comments switch and a pinned remark keep working.
     */
    const [profileComments, setProfileComments] = (0, react_1.useState)([]);
    const [pins, setPins] = (0, react_1.useState)([]);
    const [ready, setReady] = (0, react_1.useState)(false);
    const [loadError, setLoadError] = (0, react_1.useState)(null);
    const [source] = (0, react_1.useState)(() => (0, repository_1.getForumRepository)().source);
    /** The board on screen is the kept one (see `fromKept` above). */
    const [fromKept, setFromKept] = (0, react_1.useState)(false);
    /** Whether a fresh read of the board (or of the pins) has landed: a kept copy arriving after it is not shown. */
    const boardLanded = (0, react_1.useRef)(false);
    const pinsLanded = (0, react_1.useRef)(false);
    /**
     * The account this tab keeps the board for: the one the stored session named when the board was read and still names.
     * Null keeps nothing - set so when the session changes under an open tab (a sign-out elsewhere), until the next visit.
     */
    const keepingFor = (0, react_1.useRef)(null);
    (0, react_1.useEffect)(() => {
        const repository = (0, repository_1.getForumRepository)();
        repositoryRef.current = repository;
        let cancelled = false;
        // The board kept from last time, shown at once if it beats the fresh read (R1130-65). Asked of the stored session,
        // so it opens before the sign-in state has loaded; a browser that keeps nothing answers null and the board loads as today.
        const askedFor = (0, kept_1.keptSessionAccount)();
        if (askedFor !== null) {
            void (0, kept_1.readKept)(askedFor, KEPT_BOARD, KEPT_BOARD_VERSION).then((kept) => {
                if (cancelled || kept === null || boardLanded.current || kept.data.threads.length === 0)
                    return;
                setThreads(kept.data.threads);
                if (!pinsLanded.current)
                    setPins(kept.data.pins);
                setFromKept(true);
            });
        }
        void repository
            .listThreads()
            .then((next) => {
            if (cancelled)
                return;
            boardLanded.current = true;
            keepingFor.current = askedFor !== null && askedFor === (0, kept_1.keptSessionAccount)() ? askedFor : null;
            setFromKept(false);
            setThreads(next);
            setLoadError(null);
            setReady(true);
        })
            .catch(() => {
            if (cancelled)
                return;
            setLoadError('THE BOARD COULD NOT BE READ. RELOAD TO TRY AGAIN.');
            setReady(true);
        });
        // The pins come in beside the board: the same read, the same failure policy (a board that
        // cannot be read is not made worse by an empty list of pins).
        void repository
            .listPins()
            .then((next) => {
            if (cancelled)
                return;
            pinsLanded.current = true;
            setPins(next);
        })
            // A failed read shows no pins, as it always did: kept ones are not left standing in for it.
            .catch(() => {
            if (!cancelled && !pinsLanded.current)
                setPins([]);
        });
        // And the profile store's comments: one read for the whole site (the repository docs explain
        // why it is a list rather than a page at a time). A board that cannot be read is not made worse
        // by a board without profile comments, so a failure here is silent too - see the effect below,
        // which keeps that read fresh as the reader moves around.
        const unsubscribe = repository.subscribe((next) => {
            if (cancelled)
                return;
            boardLanded.current = true;
            // Read under a session that is no longer the one kept for: keep nothing more in this tab.
            if (keepingFor.current !== null && keepingFor.current !== (0, kept_1.keptSessionAccount)())
                keepingFor.current = null;
            setFromKept(false);
            setThreads(next);
        });
        const unsubscribePins = repository.subscribePins((next) => {
            if (cancelled)
                return;
            pinsLanded.current = true;
            setPins(next);
        });
        return () => {
            cancelled = true;
            unsubscribe();
            unsubscribePins();
        };
    }, []);
    const [tagColours, setTagColours] = (0, react_1.useState)({});
    /**
     * The profile store's comments, read again whenever the reader arrives somewhere.
     *
     * One read, for the whole site: a comment filed on a profile page has to be on the board by the
     * time the reader gets there, and somebody who has been reading one page while a comment landed
     * should not have to reload to see it. It is a cheap read and a silent failure - a board without
     * profile comments is still a board.
     */
    const pathname = (0, navigation_1.usePathname)();
    const commentFeedReadAt = (0, react_1.useRef)(0);
    (0, react_1.useEffect)(() => {
        // Not on every page change (PERF): arriving on the board or a profile, where these show, reads it unless it was read
        // in the last few seconds; anywhere else only once it is a minute old.
        const where = pathname ?? '';
        const shows = where === '/forum' || where.startsWith('/profile');
        const age = Date.now() - commentFeedReadAt.current;
        if (age < (shows ? COMMENT_FEED_FRESH_MS : COMMENT_FEED_STALE_MS))
            return;
        const startedAt = Date.now();
        commentFeedReadAt.current = startedAt;
        // Only the newest read lands (a page change no longer cancels it: the next one may be skipped).
        void (0, repository_2.getProfileRepository)()
            .listCommentFeed()
            .then((next) => {
            if (commentFeedReadAt.current === startedAt)
                setProfileComments(next);
        })
            .catch(() => {
            // A failed read is tried again on the next page change, as it always was.
            if (commentFeedReadAt.current === startedAt)
                commentFeedReadAt.current = 0;
        });
    }, [pathname]);
    // Colours chosen in the tag picker are kept in localStorage; load them once
    // after mount (rAF keeps the setState out of the effect body itself).
    (0, react_1.useEffect)(() => {
        const frame = window.requestAnimationFrame(() => setTagColours((0, tag_colours_1.readTagColours)()));
        return () => window.cancelAnimationFrame(frame);
    }, []);
    const rememberTagColour = (0, react_1.useCallback)((label, colour) => {
        (0, tag_colours_1.rememberTagColour)(label, colour);
        setTagColours((0, tag_colours_1.readTagColours)());
    }, []);
    /**
     * What this reader has read, loaded per account and written back on every open.
     *
     * The provider is where it lives because *the board* is what opens a post - a card is drawn for a
     * post the reader may only be scrolling past - and because the marks are read by rows all over the
     * tree. Loading is keyed on the account: signing out drops to the guest's own list rather than
     * showing one account's reading as another's.
     */
    const [seenByThread, setSeenByThread] = (0, react_1.useState)({});
    const account = (0, read_state_1.accountOf)(author);
    (0, react_1.useEffect)(() => {
        const frame = window.requestAnimationFrame(() => setSeenByThread((0, read_state_1.loadMarks)(account)));
        // Signed in, the account's marks are merged in on sign-in (SPEC-forum-v3.md, F1B): read them again then.
        const unsubscribe = (0, read_state_1.subscribeToMergedMarks)(() => setSeenByThread((0, read_state_1.loadMarks)(account)));
        return () => {
            window.cancelAnimationFrame(frame);
            unsubscribe();
        };
    }, [account]);
    /** The board as it stands, read by `markThreadRead` without changing that function when the board changes. */
    const threadsForHistory = (0, react_1.useRef)(threads);
    (0, react_1.useEffect)(() => {
        threadsForHistory.current = threads;
    }, [threads]);
    const markThreadRead = (0, react_1.useCallback)((threadId) => {
        setSeenByThread((0, read_state_1.saveThreadRead)(account, threadId, new Date().toISOString()));
        // FOR YOU's private history (SPEC-recommender.md). A private stream's record (no title, no words) stays out.
        const thread = threadsForHistory.current.find((one) => one.id === threadId);
        if (thread !== undefined && !thread.privateRecord && thread.title !== '') {
            (0, history_1.noteHistory)({ kind: 'thread', ref: threadId, title: thread.title, maker: thread.author.displayName, words: thread.tags.map((tag) => tag.label), action: 'read' });
        }
    }, [account]);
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
    const moderation = (0, ModerationProvider_1.useModeration)();
    const { shows } = moderation;
    const boardThreads = (0, react_1.useMemo)(() => [
        ...(0, profile_threads_1.profileCommentThreads)(profileComments.filter((entry) => shows('profile_comment', entry.comment.id, entry.comment.author.id, entry.comment.hidden))),
        ...threads
            .filter((thread) => shows('thread', thread.id, thread.author.id, thread.hidden))
            .map((thread) => {
            const comments = thread.comments.filter((comment) => shows('reply', comment.id, comment.author.id, comment.hidden));
            return comments.length === thread.comments.length ? thread : { ...thread, comments };
        }),
    ], [profileComments, threads, shows]);
    // A block, an unblock or a moderator's hide anywhere: read the board and the profile comments again.
    const moderationVersion = moderation.version;
    (0, react_1.useEffect)(() => {
        if (moderationVersion === 0)
            return;
        let cancelled = false;
        void (0, repository_1.getForumRepository)()
            .listThreads()
            .then((next) => {
            if (!cancelled)
                setThreads(next);
        })
            .catch(() => undefined);
        void (0, repository_2.getProfileRepository)()
            .listCommentFeed()
            .then((next) => {
            if (!cancelled)
                setProfileComments(next);
        })
            .catch(() => undefined);
        return () => {
            cancelled = true;
        };
    }, [moderationVersion]);
    const tagVocabulary = (0, react_1.useMemo)(() => (0, tag_vocabulary_1.buildTagVocabulary)(boardThreads, tagColours), [boardThreads, tagColours]);
    // Signed in or out in this tab: the board on screen was read for somebody else, so this tab keeps nothing more (as after
    // a sign-out heard from the realtime side); the next visit reads and keeps afresh.
    (0, react_1.useEffect)(() => {
        if (status === 'loading')
            return;
        if (keepingFor.current !== null && keepingFor.current !== (0, kept_1.keptAccountOf)(user?.id ?? null))
            keepingFor.current = null;
    }, [user, status]);
    // Keep the board as read, a moment after it last changed, without what this reader has blocked or may not see (the
    // same filter as the board above): a kept board opens before the block list has been read. writeKept refuses too
    // unless the session is still that account.
    (0, react_1.useEffect)(() => {
        const account = keepingFor.current;
        if (!ready || fromKept || account === null)
            return;
        const timer = window.setTimeout(() => {
            if (keepingFor.current !== account)
                return;
            const seen = threads
                .filter((thread) => shows('thread', thread.id, thread.author.id, thread.hidden))
                .map((thread) => {
                const comments = thread.comments.filter((comment) => shows('reply', comment.id, comment.author.id, comment.hidden));
                return comments.length === thread.comments.length ? thread : { ...thread, comments };
            });
            void (0, kept_1.writeKept)(account, KEPT_BOARD, KEPT_BOARD_VERSION, boardToKeep(seen, pins));
        }, KEPT_BOARD_WRITE_MS);
        return () => window.clearTimeout(timer);
    }, [threads, pins, ready, fromKept, shows]);
    /**
     * Folds chosen tags onto labels already in use, so a near-duplicate spelling
     * ("lores") becomes the existing tag ("LORE") and keeps its colour - for the
     * mock board and for Supabase alike, since this runs before the repository.
     */
    const canonicaliseUserTags = (0, react_1.useCallback)((labels) => {
        if (labels === undefined || labels.length === 0)
            return [];
        const known = tagVocabulary.map((option) => option.label);
        return labels.map((label) => (0, tag_vocabulary_1.canonicalTagLabel)(label, known)).filter((label) => label.length > 0);
    }, [tagVocabulary]);
    const createThread = (0, react_1.useCallback)(async (request) => {
        const repository = repositoryRef.current ?? (0, repository_1.getForumRepository)();
        return repository.createThread({
            title: request.title.trim(),
            body: request.body.trim(),
            anchor: request.anchor,
            author,
            userTags: canonicaliseUserTags(request.userTags),
            media: request.media,
            track: request.track,
        }).then(events_1.cheerCompanion).then(visitor_mode_store_1.notePosted);
    }, [author, canonicaliseUserTags]);
    // MADE rows (SPEC-forum-v3.md, M1A): what `fileMade` needs from the board, wherever a thing is made public.
    const threadsForMade = (0, react_1.useRef)(threads);
    (0, react_1.useEffect)(() => {
        threadsForMade.current = threads;
    }, [threads]);
    (0, react_1.useEffect)(() => {
        (0, made_filing_1.registerMadeFiler)({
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
                const repository = repositoryRef.current ?? (0, repository_1.getForumRepository)();
                const thread = await repository.updateThread(threadId, { body });
                setThreads((current) => current.map((item) => (item.id === thread.id ? thread : item)));
                return thread;
            },
        });
        return () => (0, made_filing_1.registerMadeFiler)(null);
    }, [author, createThread]);
    const addComment = (0, react_1.useCallback)(async (request) => {
        const repository = repositoryRef.current ?? (0, repository_1.getForumRepository)();
        return repository.addComment({
            body: request.body.trim(),
            author,
            threadId: request.threadId,
            anchor: request.anchor,
            parentId: request.parentId,
            userTags: canonicaliseUserTags(request.userTags),
            media: request.media,
            track: request.track,
        }).then(events_1.cheerCompanion).then(visitor_mode_store_1.notePosted);
    }, [author, canonicaliseUserTags]);
    const updateThread = (0, react_1.useCallback)(async (threadId, patch) => {
        const repository = repositoryRef.current ?? (0, repository_1.getForumRepository)();
        const thread = await repository.updateThread(threadId, patch);
        setThreads((current) => current.map((item) => (item.id === thread.id ? thread : item)));
        return thread;
    }, []);
    const deleteThread = (0, react_1.useCallback)(async (threadId) => {
        const repository = repositoryRef.current ?? (0, repository_1.getForumRepository)();
        await repository.deleteThread(threadId);
        setThreads((current) => current.filter((item) => item.id !== threadId));
    }, []);
    const updateComment = (0, react_1.useCallback)(async (commentId, patch) => {
        const repository = repositoryRef.current ?? (0, repository_1.getForumRepository)();
        const thread = await repository.updateComment(commentId, patch);
        setThreads((current) => current.map((item) => (item.id === thread.id ? thread : item)));
        return thread;
    }, []);
    const deleteComment = (0, react_1.useCallback)(async (commentId) => {
        const repository = repositoryRef.current ?? (0, repository_1.getForumRepository)();
        await repository.deleteComment(commentId);
        // The replies that answered it went too, so the board is re-read rather than
        // patched by hand.
        setThreads(await repository.listThreads());
    }, []);
    /**
     * Pinning, as the moderator's request. The store checks who is asking and the database checks
     * again, so nothing here decides anything - it only files the ask and keeps what comes back.
     */
    const pinThread = (0, react_1.useCallback)(async (threadId, duration) => {
        const repository = repositoryRef.current ?? (0, repository_1.getForumRepository)();
        setPins(await repository.pinThread({ threadId, duration, moderator: author }));
    }, [author]);
    const unpinThread = (0, react_1.useCallback)(async (threadId) => {
        const repository = repositoryRef.current ?? (0, repository_1.getForumRepository)();
        setPins(await repository.unpinThread(threadId));
    }, []);
    const pinForThread = (0, react_1.useCallback)((threadId) => (0, pins_1.pinForThread)(pins, threadId), [pins]);
    const threadForAnchor = (0, react_1.useCallback)((anchor) => boardThreads.find((thread) => thread.anchor.kind === anchor.kind && thread.anchor.id === anchor.id), [boardThreads]);
    const commentCountForAnchor = (0, react_1.useCallback)((anchor) => threadForAnchor(anchor)?.comments.length ?? 0, [threadForAnchor]);
    const refreshThreads = (0, react_1.useCallback)(async () => {
        const repository = repositoryRef.current ?? (0, repository_1.getForumRepository)();
        setThreads(await repository.listThreads());
    }, []);
    const clearLocalPosts = (0, react_1.useCallback)(async () => {
        const repository = repositoryRef.current ?? (0, repository_1.getForumRepository)();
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
    const addProfileComment = (0, react_1.useCallback)(async (anchor, body) => {
        const target = (0, anchors_1.profileAnchorTarget)(anchor);
        if (target === null)
            throw new Error('THAT IS NOT A PROFILE TO COMMENT ON.');
        const profiles = (0, repository_2.getProfileRepository)();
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
    }, [author]);
    const value = (0, react_1.useMemo)(() => ({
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
    }), [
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
    ]);
    return (0, jsx_runtime_1.jsx)(ForumContext.Provider, { value: value, children: children });
}
function useForum() {
    const value = (0, react_1.useContext)(ForumContext);
    if (value === null)
        throw new Error('useForum must be used inside <ForumProvider>.');
    return value;
}
