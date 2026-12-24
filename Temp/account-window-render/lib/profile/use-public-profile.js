'use client';
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.usePublicProfile = usePublicProfile;
const react_1 = require("react");
const mock_profile_repository_1 = require("./mock-profile-repository");
const profile_cache_1 = require("./profile-cache");
const repository_1 = require("./repository");
/** Nobody to read: nothing to subscribe to. */
function subscribeToNothing() {
    return () => undefined;
}
/** What a reader that has been asked for nothing sees: the same object every time, by design. */
const EMPTY_RECORD = { profile: null, status: 'unread' };
/**
 * Reads one profile and keeps it in sync.
 *
 * The row comes from the tab's profile cache (`./profile-cache`), so a component that mounts
 * later - after a navigation, or as the tenth avatar on one page - draws the picture on its
 * **first** render instead of an empty shell that fills in a moment afterwards. The first
 * reader of an account is the one that goes and gets it; every other reader waits on that same
 * request rather than making its own.
 *
 * A profile nobody has read yet draws as the empty shell rather than a spinner, so a visitor
 * opening a profile nobody has filled in sees the empty state, and the owner's customiser can
 * write to it straight away.
 */
function usePublicProfile(asked) {
    // A signed-out visitor's browser id (`visitor:<uuid>`, their own room's host; SPEC-rooms-perpetual.md) is no account:
    // nothing to read, and it never goes to the site's database.
    const userId = asked !== null && asked.startsWith('visitor:') ? null : asked;
    const repository = (0, react_1.useMemo)(() => (0, repository_1.getProfileRepository)(), []);
    const subscribe = (0, react_1.useCallback)((listener) => (userId === null ? subscribeToNothing() : (0, profile_cache_1.subscribeToProfile)(userId, listener)), [userId]);
    const cached = (0, react_1.useSyncExternalStore)(subscribe, (0, react_1.useCallback)(() => (userId === null ? EMPTY_RECORD : (0, profile_cache_1.profileRecord)(userId)), [userId]), 
    // The server has read nothing, so it draws the shell and the client fills it in - which is
    // what useSyncExternalStore is for: no hydration complaint, no flicker afterwards.
    () => EMPTY_RECORD);
    (0, react_1.useEffect)(() => {
        if (userId === null)
            return;
        // The first reader fetches; the cache answers everyone else.
        void (0, profile_cache_1.readProfile)(repository, userId);
        // A write anywhere - the customiser here, the same account in another tab, another device
        // - arrives as a whole row, so what is remembered is what the store now holds.
        return repository.subscribe((next) => {
            if (next.userId === userId)
                (0, profile_cache_1.rememberProfile)(next);
        });
    }, [repository, userId]);
    const refresh = (0, react_1.useCallback)(async () => {
        if (userId === null)
            return;
        await (0, profile_cache_1.readProfile)(repository, userId, { force: true });
    }, [repository, userId]);
    const profile = cached.profile ?? (0, mock_profile_repository_1.emptyProfile)(userId ?? 'anonymous', 'Anonymous');
    return { profile, ready: userId === null || cached.status !== 'unread', read: cached.status === 'read', source: repository.source, repository, refresh };
}
