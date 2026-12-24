'use client';
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = CommsProvider;
exports.useComms = useComms;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const auth_repository_1 = require("../lib/auth/auth-repository");
const hidden_1 = require("../lib/auth/hidden");
const repository_1 = require("../lib/comms/repository");
const threads_1 = require("../lib/comms/threads");
const events_1 = require("../lib/games/events");
const format_1 = require("../lib/forum/format");
const AuthProvider_1 = require("./AuthProvider");
const ModerationProvider_1 = require("./ModerationProvider");
const CommsContext = (0, react_1.createContext)(null);
/** The waiting lines whose messages are not in these conversations yet (the same list back when none arrived). */
function withoutArrived(lines, threads) {
    if (lines.length === 0)
        return lines;
    const arrived = new Set(threads.flatMap((thread) => thread.messages.map((message) => message.id)));
    return lines.some((line) => arrived.has(line.id)) ? lines.filter((line) => !arrived.has(line.id)) : lines;
}
/**
 * Conversations for the signed-in account, for the whole site.
 *
 * Mounted in `app/layout.tsx` under the auth provider, so the console, the nav's
 * unread badge and the notification window all read the same list. Every write
 * broadcasts the store, so one subscription covers every conversation; the filter
 * to `participants.includes(userId)` is the mock's stand-in for the RLS rule that
 * keeps a thread visible only to its two accounts.
 */
function CommsProvider({ children }) {
    const { user } = (0, AuthProvider_1.useAuth)();
    const userId = user?.id ?? null;
    const userName = user?.displayName ?? null;
    const repository = (0, react_1.useMemo)(() => (0, repository_1.getCommsRepository)(), []);
    const [mine, setMine] = (0, react_1.useState)([]);
    const [ready, setReady] = (0, react_1.useState)(false);
    const [error, setError] = (0, react_1.useState)(null);
    const [allAccounts, setAllAccounts] = (0, react_1.useState)([]);
    const [accountsReady, setAccountsReady] = (0, react_1.useState)(false);
    const [activeThreadId, setActiveThreadId] = (0, react_1.useState)(null);
    /** Bumped by `retry`: every read below runs again when it changes. */
    const [attempt, setAttempt] = (0, react_1.useState)(0);
    const [pending, setPending] = (0, react_1.useState)([]);
    // Read by the timers below, which outlive the render that started them.
    const mineRef = (0, react_1.useRef)([]);
    const pendingRef = (0, react_1.useRef)([]);
    const userIdRef = (0, react_1.useRef)(userId);
    (0, react_1.useEffect)(() => {
        mineRef.current = mine;
    }, [mine]);
    (0, react_1.useEffect)(() => {
        pendingRef.current = pending;
    }, [pending]);
    (0, react_1.useEffect)(() => {
        userIdRef.current = userId;
    }, [userId]);
    // Another account, or nobody: the lines waiting were somebody else's (reset while rendering, as React advises).
    const [pendingFor, setPendingFor] = (0, react_1.useState)(userId);
    if (pendingFor !== userId) {
        setPendingFor(userId);
        setPending([]);
    }
    (0, react_1.useEffect)(() => {
        if (userId === null)
            return;
        let cancelled = false;
        /** When the inbox last arrived, by any road: a read, an event or a write. */
        let fresh = Date.now();
        const apply = (threads) => {
            if (cancelled)
                return;
            fresh = Date.now();
            setMine(threads);
            // A line whose message has come back is drawn by the conversation itself now.
            setPending((current) => withoutArrived(current, threads));
            setError(null);
            setReady(true);
        };
        const unsubscribe = repository.subscribe((snapshot) => apply(snapshot.filter((thread) => thread.participants.includes(userId))));
        repository
            .listThreads(userId)
            .then(apply)
            .catch((caught) => {
            if (cancelled)
                return;
            // Kept, not swallowed: the console prints it and offers `[ RETRY ]`.
            setError(caught instanceof Error ? caught.message : 'THE COMMS STORE DID NOT ANSWER.');
            setReady(true);
        });
        // And the same read on a timer, so a message arrives even when no event does: a
        // blocked socket, or a project whose realtime channel is quiet (a table missing from
        // the publication - see the note on `openChannel`). A poll that fails leaves what is
        // on screen alone rather than flashing an error over a working page.
        // While the channel is joined the read is only a backstop, once a minute (PERF; `COMMS_POLL_LIVE_MS`).
        const poll = window.setInterval(() => {
            if (document.visibilityState !== 'visible')
                return;
            const every = repository.isLive?.() === true ? threads_1.COMMS_POLL_LIVE_MS : threads_1.COMMS_POLL_MS;
            if (Date.now() - fresh < every - 1000)
                return;
            void repository.listThreads(userId).then(apply).catch(() => undefined);
        }, threads_1.COMMS_POLL_MS);
        return () => {
            cancelled = true;
            window.clearInterval(poll);
            unsubscribe();
        };
    }, [attempt, repository, userId]);
    // The picker's names: the accounts this browser can see. Re-read when the
    // signed-in account changes, which is also when a new account is created.
    (0, react_1.useEffect)(() => {
        const auth = (0, auth_repository_1.getAuthRepository)();
        if (auth.listAccounts === undefined)
            return;
        let cancelled = false;
        auth
            .listAccounts()
            .then((next) => {
            if (cancelled)
                return;
            setAllAccounts(next);
            setAccountsReady(true);
        })
            .catch(() => {
            if (!cancelled)
                setAccountsReady(true);
        });
        return () => {
            cancelled = true;
        };
        // The account's id and name, not the user object: a new object arrives with every sign-in event (the session found,
        // the sign-in, the profile loaded), and each used to read the list again (R1130-53). A rename still reads it again.
    }, [attempt, userId, userName]);
    /** The console's `[ RETRY ]`: run the reads above again, once the store is back. */
    const retry = (0, react_1.useCallback)(() => setAttempt((current) => current + 1), []);
    // Derived rather than stored, so signing out empties the list with no write.
    // Moderation (SPEC-moderation.md, 4B): a conversation with somebody the reader blocked goes, and a blocked person's lines in a
    // group are left out. The database does the same; this is for the mock store and for a block made a moment ago.
    const { isBlocked } = (0, ModerationProvider_1.useModeration)();
    const mineForUser = (0, react_1.useMemo)(() => userId === null
        ? []
        : mine
            .filter((thread) => thread.participants.includes(userId))
            .filter((thread) => thread.kind !== 'dm' || !thread.participants.some((person) => person !== userId && isBlocked(person)))
            .map((thread) => {
            const messages = thread.messages.filter((message) => !isBlocked(message.authorId));
            return messages.length === thread.messages.length ? thread : { ...thread, messages };
        }), [mine, userId, isBlocked]);
    const threads = (0, react_1.useMemo)(() => (0, threads_1.sortThreadsNewestFirst)(mineForUser), [mineForUser]);
    const accounts = (0, react_1.useMemo)(() => (0, hidden_1.listedAccounts)(allAccounts), [allAccounts]);
    // Names come from everybody, so a test account's messages are still signed with its name.
    const nameById = (0, react_1.useMemo)(() => new Map(allAccounts.map((account) => [account.id, account.displayName])), [allAccounts]);
    const unreadTotal = (0, react_1.useMemo)(() => (userId === null ? 0 : threads.reduce((total, thread) => total + (0, threads_1.unreadCount)(thread, userId), 0)), [threads, userId]);
    const openThreadWith = (0, react_1.useCallback)(async (otherId) => {
        if (userId === null)
            throw new Error('SIGN IN TO SEND MESSAGES.');
        const thread = await repository.openThread(userId, otherId);
        setActiveThreadId(thread.id);
        return thread;
    }, [repository, userId]);
    const createGroup = (0, react_1.useCallback)(async (name, memberIds) => {
        if (userId === null)
            throw new Error('SIGN IN TO OPEN A GROUP.');
        const thread = await repository.createGroup({
            creatorId: userId,
            creatorName: user?.displayName ?? 'Anonymous',
            name,
            memberIds,
        });
        setActiveThreadId(thread.id);
        return thread;
    }, [repository, user, userId]);
    const addMember = (0, react_1.useCallback)(async (threadId, memberId) => {
        if (userId === null)
            throw new Error('SIGN IN TO ADD ANYBODY.');
        // `userId` is passed so the browser store can apply the same rule the database does:
        // adding somebody else is anybody's, adding yourself is the group's opener's.
        return repository.addMember(threadId, memberId, userId);
    }, [repository, userId]);
    /**
     * The owner's four, through the store.
     *
     * Each one hands the account asking to the store as well: the project decides that from the
     * session, and the in-browser store has no session to decide it from. Nothing here checks
     * whether the caller owns the group - the screen does not draw the controls for anybody else,
     * and the database refuses the write if it is tried anyway.
     */
    const renameGroup = (0, react_1.useCallback)(async (threadId, name) => {
        if (userId === null)
            throw new Error('SIGN IN TO RENAME A GROUP.');
        return repository.renameGroup(threadId, name, userId);
    }, [repository, userId]);
    const transferGroupOwnership = (0, react_1.useCallback)(async (threadId, toUserId) => {
        if (userId === null)
            throw new Error('SIGN IN TO HAND A GROUP OVER.');
        return repository.transferGroupOwnership(threadId, toUserId, userId);
    }, [repository, userId]);
    const removeMember = (0, react_1.useCallback)(async (threadId, memberId) => {
        if (userId === null)
            throw new Error('SIGN IN TO CHANGE A GROUP.');
        return repository.removeMember(threadId, memberId, userId);
    }, [repository, userId]);
    const leaveGroup = (0, react_1.useCallback)(async (threadId) => {
        if (userId === null)
            throw new Error('SIGN IN TO LEAVE A GROUP.');
        const thread = await repository.leaveGroup(threadId, userId);
        if (thread === null)
            setActiveThreadId(null);
        return thread;
    }, [repository, userId]);
    const failPending = (0, react_1.useCallback)((id) => {
        setPending((current) => current.map((line) => (line.id === id ? { ...line, state: 'failed' } : line)));
    }, []);
    /**
     * Sends one waiting line, and makes sure it never stays on SENDING... for ever. The wait starts with the send,
     * not after it, so a request that never answers (a laptop asleep, the network gone mid-send) is
     * caught too: PENDING_CHECK_MS later the inbox is read once more, and a line still missing from it is
     * NOT SENT. Refused outright, it is NOT SENT at once - except an id already taken, which means an
     * earlier try did land (its answer lost): then the inbox is read at once to find it.
     * `line` is this try: a TRY AGAIN is a new object, so an older try's timer or answer leaves it alone,
     * and a late success after NOT SENT still clears the line when the message arrives.
     */
    const deliver = (0, react_1.useCallback)(async (line) => {
        const stillWaiting = () => userIdRef.current === line.authorId && pendingRef.current.some((item) => item === line);
        const arrived = (threads) => threads.some((thread) => thread.messages.some((message) => message.id === line.id));
        const check = () => {
            if (!stillWaiting() || arrived(mineRef.current))
                return;
            repository
                .listThreads(line.authorId)
                .then((threads) => {
                if (userIdRef.current !== line.authorId)
                    return;
                const theirs = threads.filter((thread) => thread.participants.includes(line.authorId));
                if (arrived(theirs)) {
                    setMine(theirs);
                    setPending((current) => withoutArrived(current, theirs));
                }
                else if (stillWaiting())
                    failPending(line.id);
            })
                .catch(() => {
                if (stillWaiting())
                    failPending(line.id);
            });
        };
        const timer = window.setTimeout(check, threads_1.PENDING_CHECK_MS);
        try {
            await repository.sendMessage({
                id: line.id,
                authorId: line.authorId,
                threadId: line.threadId,
                authorName: line.authorName,
                body: line.body,
            });
        }
        catch (caught) {
            window.clearTimeout(timer);
            const message = caught instanceof Error ? caught.message : '';
            if (/DUPLICATE KEY|23505/i.test(message))
                check();
            else if (stillWaiting())
                failPending(line.id);
        }
    }, [failPending, repository]);
    /** Draws the line at once and sends it behind; the box is free again straight away. */
    const sendNow = (0, react_1.useCallback)((threadId, body) => {
        if (userId === null)
            throw new Error('SIGN IN TO SEND MESSAGES.');
        const line = {
            id: (0, threads_1.newMessageId)(),
            threadId,
            authorId: userId,
            authorName: user?.displayName ?? 'Anonymous',
            body: body.trim(),
            createdAt: new Date().toISOString(),
            state: 'sending',
        };
        pendingRef.current = [...pendingRef.current, line];
        setPending((current) => [...current, line]);
        void deliver(line);
    }, [deliver, user, userId]);
    const send = (0, react_1.useCallback)(async (otherId, body) => {
        if (userId === null)
            throw new Error('SIGN IN TO SEND MESSAGES.');
        // A conversation already open with them: its id is known, so the line shows at once. The very
        // first message to somebody opens the conversation, and waits for it as before.
        const threadId = (0, threads_1.threadIdFor)(userId, otherId);
        if (mineRef.current.some((thread) => thread.id === threadId)) {
            sendNow(threadId, body);
            return;
        }
        await repository.sendMessage({
            authorId: userId,
            recipientId: otherId,
            authorName: user?.displayName ?? 'Anonymous',
            body,
        });
    }, [repository, sendNow, user, userId]);
    /** The same write, addressed to a conversation instead of to an account. */
    const sendToThread = (0, react_1.useCallback)(async (threadId, body) => {
        sendNow(threadId, body);
    }, [sendNow]);
    const retryPending = (0, react_1.useCallback)((id) => {
        const line = pendingRef.current.find((item) => item.id === id && item.state === 'failed');
        if (line === undefined)
            return;
        const again = { ...line, state: 'sending' };
        pendingRef.current = pendingRef.current.map((item) => (item.id === id ? again : item));
        setPending((current) => current.map((item) => (item.id === id ? again : item)));
        void deliver(again);
    }, [deliver]);
    const removePending = (0, react_1.useCallback)((id) => {
        pendingRef.current = pendingRef.current.filter((item) => item.id !== id);
        setPending((current) => current.filter((item) => item.id !== id));
    }, []);
    /**
     * The conversation's record of a game event.
     *
     * Deliberately quiet: it warns and returns rather than throwing. The caller is mid-press on a
     * challenge that *has* been filed in the arcade, and an error from here would be reported as a
     * challenge that failed - which would be a lie about the one thing that did succeed. A missing line
     * in a conversation is worth a console warning, not a broken button.
     */
    const recordGameEvent = (0, react_1.useCallback)(async ({ withUserId, event }) => {
        if (userId === null)
            return;
        try {
            await repository.sendMessage({
                authorId: userId,
                recipientId: withUserId,
                authorName: user?.displayName ?? 'Anonymous',
                body: (0, events_1.commsEventBody)(event.kind, event.gameId),
                event,
            });
        }
        catch (caught) {
            console.warn('comms: could not record the game event in the conversation', caught);
        }
    }, [repository, user, userId]);
    const markRead = (0, react_1.useCallback)(async (threadId) => {
        if (userId === null)
            return;
        try {
            await repository.markRead(userId, threadId);
        }
        catch {
            // The conversation is gone: nothing to mark.
        }
    }, [repository, userId]);
    /**
     * Mock-only test aid.
     *
     * A second browser is the only honest way to receive a message today, so this
     * files one from the other side through the very same `sendMessage` call that
     * browser would make - which means the notification pop-up, the mobile hop to
     * /comms and the unread badge are all exercised without a special code path.
     */
    const simulateIncoming = (0, react_1.useCallback)(async (otherId, body) => {
        if (userId === null)
            throw new Error('SIGN IN FIRST.');
        const name = nameById.get(otherId) ?? otherId;
        const text = body.trim().length === 0 ? `TEST MESSAGE :: ${(0, format_1.formatStamp)(new Date().toISOString())}` : body.trim();
        await repository.sendMessage({ authorId: otherId, recipientId: userId, authorName: name, body: text });
    }, [nameById, repository, userId]);
    const value = (0, react_1.useMemo)(() => ({
        ready,
        userId,
        threads,
        unreadTotal,
        accounts,
        allAccounts,
        accountsReady,
        nameById,
        error,
        retry,
        activeThreadId,
        setActiveThreadId,
        openThreadWith,
        createGroup,
        addMember,
        renameGroup,
        transferGroupOwnership,
        removeMember,
        leaveGroup,
        send,
        sendToThread,
        recordGameEvent,
        markRead,
        simulateIncoming,
        pending,
        retryPending,
        removePending,
        source: repository_1.COMMS_DATA_SOURCE,
    }), [
        ready,
        userId,
        threads,
        unreadTotal,
        accounts,
        allAccounts,
        accountsReady,
        nameById,
        error,
        retry,
        activeThreadId,
        openThreadWith,
        createGroup,
        addMember,
        renameGroup,
        transferGroupOwnership,
        removeMember,
        leaveGroup,
        send,
        sendToThread,
        recordGameEvent,
        markRead,
        simulateIncoming,
        pending,
        retryPending,
        removePending,
    ]);
    return (0, jsx_runtime_1.jsx)(CommsContext.Provider, { value: value, children: children });
}
function useComms() {
    const value = (0, react_1.useContext)(CommsContext);
    if (value === null)
        throw new Error('useComms must be used inside <CommsProvider>.');
    return value;
}
