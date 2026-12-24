"use strict";
'use client';
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = PresenceProvider;
exports.usePresenceDirectory = usePresenceDirectory;
exports.usePresence = usePresence;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const presence_1 = require("../lib/profile/presence");
const profile_cache_1 = require("../lib/profile/profile-cache");
const repository_1 = require("../lib/profile/repository");
const use_public_profile_1 = require("../lib/profile/use-public-profile");
const AuthProvider_1 = require("./AuthProvider");
const PresenceContext = (0, react_1.createContext)(null);
/** How long the lamps wait for the live room before falling back to the stored record. */
const LIVE_WAIT_MS = 3000;
/** How often an open tab checks whether it has gone untouched long enough to be away. */
const IDLE_CHECK_MS = 15 * 1000;
/** Anything a person does at the keyboard or the screen: each one counts as being in use. */
const INPUT_EVENTS = ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart', 'scroll'];
/**
 * Presence for the whole site: who is around, and the heartbeat that keeps the
 * signed-in account's own record fresh.
 *
 * Mounted in `app/layout.tsx` under the auth provider, so it knows who is signed
 * in. Lamps are for people with a session: a visitor's tab hears nothing and draws
 * no lamp (`ready` stays false). A signed-in tab listens to the live room
 * (`subscribeLive`), which is what the lamps are judged on, and this provider also:
 *
 *   - while the account's lamp switch is on (SPEC-privacy-phase-1.md), tells the room whether this tab is in use: active, or away once it has
 *     gone unused for PRESENCE_AWAY_MS (40 minutes, in front or in the background alike), and active again on the
 *     first touch or look back;
 *   - writes "seen" as soon as they sign in, every minute after that, and every
 *     time the tab comes back to the front, which dates "LAST ONLINE ...";
 *   - writes "gone" and leaves the room when they sign out (closing the tab
 *     leaves the room by itself; the "gone" write is a best effort).
 *
 * Until the room has answered (or for LIVE_WAIT_MS, if it never does) no lamp is
 * drawn, so a stale stored record does not flash green first.
 */
function PresenceProvider({ children }) {
    const { user, status: authStatus } = (0, AuthProvider_1.useAuth)();
    // The id, not the object: auth hands over a fresh `user` on every token refresh and tab focus, and
    // re-running the heartbeat for each would leave the room and rejoin it (a red flash for everyone).
    const accountId = user?.id ?? null;
    const repository = (0, react_1.useMemo)(() => (0, repository_1.getProfileRepository)(), []);
    const [records, setRecords] = (0, react_1.useState)({});
    const [ready, setReady] = (0, react_1.useState)(false);
    // The clock the statuses are judged against: ticking means an open tab notices
    // when its own "online" window runs out, without needing another write.
    const [now, setNow] = (0, react_1.useState)(() => Date.now());
    const [live, setLive] = (0, react_1.useState)(null);
    const [liveWaitOver, setLiveWaitOver] = (0, react_1.useState)(false);
    const { profile } = (0, use_public_profile_1.usePublicProfile)(accountId);
    const shareOnline = accountId !== null && profile.visibility.showOnline;
    /** What this tab last said about itself. With the lamp off it says it to nobody, and this draws the account's own lamp. */
    const [ownState, setOwnState] = (0, react_1.useState)(null);
    const shareRef = (0, react_1.useRef)(shareOnline);
    const saidRef = (0, react_1.useRef)(null);
    const signedIn = accountId !== null;
    (0, react_1.useEffect)(() => {
        if (!signedIn)
            return;
        const unsubscribe = repository.subscribeLive(setLive);
        return () => {
            unsubscribe();
            setLive(null);
        };
    }, [repository, signedIn]);
    (0, react_1.useEffect)(() => {
        if (!signedIn)
            return;
        const timer = window.setTimeout(() => setLiveWaitOver(true), LIVE_WAIT_MS);
        return () => {
            window.clearTimeout(timer);
            setLiveWaitOver(false);
        };
    }, [signedIn]);
    // A visitor who signs in without a reload: the profiles this tab read with no session are read again, with one.
    const wasVisitor = (0, react_1.useRef)(false);
    (0, react_1.useEffect)(() => {
        if (accountId !== null && wasVisitor.current)
            (0, profile_cache_1.rereadProfiles)(repository);
        wasVisitor.current = accountId === null && authStatus !== 'loading';
    }, [repository, accountId, authStatus]);
    (0, react_1.useEffect)(() => {
        if (!signedIn)
            return;
        let cancelled = false;
        const apply = (snapshot) => {
            if (cancelled)
                return;
            setRecords(Object.fromEntries(snapshot.map((record) => [record.userId, record])));
            setReady(true);
        };
        const reread = () => repository
            .listPresence()
            .then(apply)
            .catch(() => {
            if (!cancelled)
                setReady(true);
        });
        const unsubscribe = repository.subscribePresence(apply);
        // A lamp switched off sends no goodbye (its stamp simply stops being readable), so the switch itself is what is heard.
        const unsubscribeSwitches = repository.subscribe((next) => {
            if (next.userId === accountId)
                return;
            if (next.visibility.showOnline) {
                void reread();
                return;
            }
            setRecords((held) => {
                if (held[next.userId] === undefined)
                    return held;
                const { [next.userId]: gone, ...rest } = held;
                void gone;
                return rest;
            });
        });
        void reread();
        return () => {
            cancelled = true;
            unsubscribe();
            unsubscribeSwitches();
            setRecords({});
            setReady(false);
        };
    }, [repository, signedIn, accountId]);
    (0, react_1.useEffect)(() => {
        const timer = window.setInterval(() => setNow(Date.now()), presence_1.PRESENCE_TICK_MS);
        return () => window.clearInterval(timer);
    }, []);
    // The lamp switch, as it is pressed: into the room with what this tab last said, or out of it.
    (0, react_1.useEffect)(() => {
        shareRef.current = shareOnline;
        if (accountId === null)
            return;
        if (!shareOnline)
            repository.untrackLive();
        else if (saidRef.current !== null)
            repository.trackLive(accountId, saidRef.current);
    }, [repository, accountId, shareOnline]);
    (0, react_1.useEffect)(() => {
        if (accountId === null)
            return;
        const beat = () => {
            void repository.markSeen(accountId).catch(() => undefined);
        };
        // What this tab last told the room, and when somebody last touched it.
        // (List 4: away only after 40 minutes unused, in front or behind; a tab opened in the background starts in use.)
        let state = null;
        let lastUse = Date.now();
        const say = (next) => {
            if (next === state)
                return;
            state = next;
            saidRef.current = next;
            setOwnState(next);
            if (shareRef.current)
                repository.trackLive(accountId, next);
        };
        const visible = () => document.visibilityState === 'visible';
        beat();
        say('active');
        // Not from a tab sent behind (PERF): the live room already says the account is here, and every stamp written makes
        // every other signed-in tab read the whole table again. Brought back to the front, it stamps at once (below).
        const timer = window.setInterval(() => {
            if (visible())
                beat();
        }, presence_1.PRESENCE_HEARTBEAT_MS);
        const idleTimer = window.setInterval(() => {
            say((0, presence_1.tabState)(Date.now() - lastUse));
        }, IDLE_CHECK_MS);
        const onInput = () => {
            lastUse = Date.now();
            if (visible())
                say('active');
        };
        const onVisibility = () => {
            // Sent behind or brought back: the reader was here a moment ago either way.
            lastUse = Date.now();
            say('active');
            if (visible())
                beat();
        };
        const goodbye = () => {
            void repository.markOffline(accountId).catch(() => undefined);
        };
        // Back from the back/forward cache: the socket was dropped meanwhile, so say it all again.
        const onPageShow = (event) => {
            if (!event.persisted)
                return;
            state = null;
            lastUse = Date.now();
            say('active');
            beat();
        };
        const inputOptions = { capture: true, passive: true };
        for (const event of INPUT_EVENTS)
            window.addEventListener(event, onInput, inputOptions);
        document.addEventListener('visibilitychange', onVisibility);
        window.addEventListener('pagehide', goodbye);
        window.addEventListener('pageshow', onPageShow);
        return () => {
            window.clearInterval(timer);
            window.clearInterval(idleTimer);
            for (const event of INPUT_EVENTS)
                window.removeEventListener(event, onInput, inputOptions);
            document.removeEventListener('visibilitychange', onVisibility);
            window.removeEventListener('pagehide', goodbye);
            window.removeEventListener('pageshow', onPageShow);
            // Signing out, or closing the tab: leave the room and say goodbye either way.
            repository.untrackLive();
            saidRef.current = null;
            setOwnState(null);
            goodbye();
        };
    }, [repository, accountId]);
    const value = (0, react_1.useMemo)(() => ({
        ready: ready && (live !== null || liveWaitOver),
        selfId: accountId,
        recordFor: (userId) => records[userId],
        statusFor: (userId) => {
            if (userId === accountId && !shareOnline)
                return ownState === 'active' ? 'online' : ownState === 'away' ? 'away' : 'offline';
            // No stamp to read is a lamp switched off, whatever anybody says on the live wire.
            return records[userId] === undefined && userId !== accountId ? 'offline' : (0, presence_1.presenceStatus)(records[userId], now, live, userId);
        },
        live,
    }), [ready, accountId, shareOnline, ownState, records, now, live, liveWaitOver]);
    return (0, jsx_runtime_1.jsx)(PresenceContext.Provider, { value: value, children: children });
}
/**
 * Every account's lamp state at once.
 *
 * The users page needs the whole board of them - to sort by who is around and to
 * count them - so it takes the context value itself rather than one hook per name.
 * The value is re-derived when a record lands and when the clock ticks, so a page
 * reading it re-renders exactly when a lamp would change colour.
 */
function usePresenceDirectory() {
    const value = (0, react_1.useContext)(PresenceContext);
    if (value === null)
        throw new Error('usePresenceDirectory must be used inside <PresenceProvider>.');
    return value;
}
/**
 * One account's lamp state.
 *
 * Guests pass `null` and get nothing back: presence is an account thing, and an
 * anonymous post has no account to be online with.
 */
function usePresence(userId) {
    const value = (0, react_1.useContext)(PresenceContext);
    if (value === null)
        throw new Error('usePresence must be used inside <PresenceProvider>.');
    if (userId === null)
        return { status: undefined, record: undefined, noLamp: true, lampPrivate: false };
    const record = value.recordFor(userId);
    const lampPrivate = value.selfId !== null && value.ready && record === undefined && userId !== value.selfId;
    const noLamp = value.selfId === null || lampPrivate;
    return {
        status: value.ready && !noLamp ? value.statusFor(userId) : undefined,
        record,
        noLamp,
        lampPrivate,
    };
}
