'use client';
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = NotificationsProvider;
exports.useNotifications = useNotifications;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const feed_1 = require("../lib/notifications/feed");
const repository_1 = require("../lib/notifications/repository");
const types_1 = require("../lib/notifications/types");
const AuthProvider_1 = require("./AuthProvider");
const NotificationsContext = (0, react_1.createContext)(null);
/**
 * Tags and replies for the signed-in account, for the whole site.
 *
 * Mounted in `app/layout.tsx` beside the comms provider, so the bell at the top of the side
 * panel, the pop-up menu and the composers all read the same feed and the same unread count.
 * The composers are what *write* to it: filing a post or a reply calls `notifyTagged`, which is
 * where a tag chosen in the mention picker and a reply to somebody's post become the same kind
 * of row.
 */
function NotificationsProvider({ children }) {
    const { user } = (0, AuthProvider_1.useAuth)();
    const userId = user?.id ?? null;
    const repository = (0, react_1.useMemo)(() => (0, repository_1.getNotificationsRepository)(), []);
    const [items, setItems] = (0, react_1.useState)([]);
    const [ready, setReady] = (0, react_1.useState)(false);
    const [error, setError] = (0, react_1.useState)(null);
    /** Bumped by `retry`: every read below runs again when it changes. */
    const [attempt, setAttempt] = (0, react_1.useState)(0);
    (0, react_1.useEffect)(() => {
        if (userId === null)
            return;
        let cancelled = false;
        const apply = (feed) => {
            if (cancelled)
                return;
            setItems((0, feed_1.sortNotificationsNewestFirst)(feed));
            setError(null);
            setReady(true);
        };
        const unsubscribe = repository.subscribe(userId, apply);
        repository
            .list(userId)
            .then(apply)
            .catch((caught) => {
            if (cancelled)
                return;
            // Kept, not swallowed: the menu prints it, because an empty feed and a feed nobody
            // could read look the same and they are not the same at all.
            setError(caught instanceof Error ? caught.message : 'THE NOTIFICATION STORE DID NOT ANSWER.');
            setReady(true);
        });
        // The same read on a timer, so a tag still arrives when no event does: a blocked socket, or
        // a table missing from the realtime publication. A failed poll leaves what is on screen alone.
        const poll = window.setInterval(() => {
            if (document.visibilityState !== 'visible')
                return;
            void repository.list(userId).then(apply).catch(() => undefined);
        }, types_1.NOTIFICATIONS_POLL_MS);
        return () => {
            cancelled = true;
            window.clearInterval(poll);
            unsubscribe();
        };
    }, [attempt, repository, userId]);
    const retry = (0, react_1.useCallback)(() => setAttempt((current) => current + 1), []);
    const markRead = (0, react_1.useCallback)(async (id) => {
        if (userId === null)
            return;
        const readAt = new Date().toISOString();
        setItems((current) => current.map((item) => (item.id === id && item.readAt === null ? { ...item, readAt } : item)));
        try {
            await repository.markRead(userId, id);
        }
        catch (caught) {
            setError(caught instanceof Error ? caught.message : 'THE NOTIFICATION STORE DID NOT ANSWER.');
        }
    }, [repository, userId]);
    const markAllRead = (0, react_1.useCallback)(async () => {
        if (userId === null)
            return;
        const readAt = new Date().toISOString();
        setItems((current) => current.map((item) => (item.readAt === null ? { ...item, readAt } : item)));
        try {
            await repository.markAllRead(userId);
        }
        catch (caught) {
            setError(caught instanceof Error ? caught.message : 'THE NOTIFICATION STORE DID NOT ANSWER.');
        }
    }, [repository, userId]);
    const notifyTagged = (0, react_1.useCallback)(async ({ threadId, threadTitle, body, mentions, autoTagId = null }) => {
        if (user === null)
            return;
        const targets = [
            ...mentions
                .filter((account) => account.id !== null)
                .map((account) => ({ userId: account.id, kind: 'tag' })),
            ...(autoTagId === null ? [] : [{ userId: autoTagId, kind: 'reply' }]),
        ];
        // Nobody is told about their own words, and nothing is written for an empty list.
        if (targets.length === 0)
            return;
        try {
            await repository.notify({
                actorId: user.id,
                actorName: user.displayName,
                threadId,
                threadTitle,
                body,
                targets,
            });
        }
        catch (caught) {
            // The post is filed; only the tag is not. Said on the bell rather than thrown back at a
            // writer whose post went through.
            console.warn('notification feed: could not file a tag', caught);
            setError(caught instanceof Error ? caught.message : 'THE NOTIFICATION STORE DID NOT ANSWER.');
        }
    }, [repository, user]);
    /**
     * Files a game invitation for the account it names.
     *
     * The invitation row belongs to the arcade's own store (`lib/games`); this is the bell's half of
     * the same act, so the challenge and the alert are one press apart. A tag and an invitation are the
     * same shape of news - somebody wants something from you - which is why they share the feed and
     * the same unread dot.
     */
    const notifyInvited = (0, react_1.useCallback)(async ({ inviteId, gameId, gameTitle, body, toUserId }) => {
        if (user === null)
            return;
        try {
            await repository.notify({
                actorId: user.id,
                actorName: user.displayName,
                // An invitation has no post behind it: the menu names the game instead of a thread.
                threadId: '',
                threadTitle: gameTitle,
                body,
                targets: [{ userId: toUserId, kind: 'invite' }],
                gameId,
                inviteId,
            });
        }
        catch (caught) {
            console.warn('notification feed: could not file an invitation', caught);
            setError(caught instanceof Error ? caught.message : 'THE NOTIFICATION STORE DID NOT ANSWER.');
        }
    }, [repository, user]);
    const value = (0, react_1.useMemo)(() => ({
        // A visitor with no session has no feed to read, so there is nothing to wait for and
        // nothing in it - said here rather than by clearing state the moment the session ends.
        ready: userId === null ? true : ready,
        userId,
        items: userId === null ? [] : items,
        unread: userId === null ? 0 : (0, feed_1.unreadNotificationCount)(items),
        summary: userId === null ? (0, feed_1.notificationSummary)([]) : (0, feed_1.notificationSummary)(items),
        error,
        retry,
        markRead,
        markAllRead,
        notifyTagged,
        notifyInvited,
        source: repository_1.NOTIFICATIONS_DATA_SOURCE,
    }), [error, items, markAllRead, markRead, notifyTagged, notifyInvited, ready, retry, userId]);
    return (0, jsx_runtime_1.jsx)(NotificationsContext.Provider, { value: value, children: children });
}
function useNotifications() {
    const value = (0, react_1.useContext)(NotificationsContext);
    if (value === null)
        throw new Error('useNotifications must be used inside <NotificationsProvider>');
    return value;
}
