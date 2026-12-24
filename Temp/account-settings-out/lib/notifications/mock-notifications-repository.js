"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getMockNotificationsRepository = getMockNotificationsRepository;
const ids_1 = require("../forum/ids");
const feed_1 = require("./feed");
const mock_notify_settings_repository_1 = require("./mock-notify-settings-repository");
const prefs_1 = require("./prefs");
const types_1 = require("./types");
/**
 * The notification feed used while Supabase is not wired up.
 *
 * It lives in localStorage beside the board's rows, the profiles and the conversations, so tags
 * and replies survive navigation and reloads. `subscribe` mimics the Supabase channel: every
 * write and every read pushes this account's fresh feed to its listeners.
 *
 * `notify` applies the same rules the database does, which is the point of keeping them in
 * ./feed.ts: the actor is never told about their own words, and one account gets one row per
 * post however often it is named in it.
 */
// v1: the feed as it stands - one row per account told, per post they were told about.
const STORAGE_KEY = 'debaser.notifications.mock.v1';
const STORAGE_VERSION = 1;
let state = null;
const listeners = new Set();
function hasStorage() {
    return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}
function isNotificationShaped(value) {
    if (typeof value !== 'object' || value === null)
        return false;
    const row = value;
    return (typeof row.id === 'string' &&
        typeof row.userId === 'string' &&
        (0, types_1.isNotificationKind)(row.kind) &&
        typeof row.actorName === 'string' &&
        typeof row.threadTitle === 'string' &&
        typeof row.body === 'string' &&
        typeof row.createdAt === 'string');
}
/** Defensive read: an older or hand-edited payload still loads. */
function loadItems() {
    if (!hasStorage())
        return [];
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === null || raw.length === 0)
        return [];
    try {
        const parsed = JSON.parse(raw);
        if (typeof parsed !== 'object' || parsed === null)
            return [];
        const candidate = parsed;
        if (!Array.isArray(candidate.items))
            return [];
        return candidate.items.filter(isNotificationShaped).map((row) => ({
            ...row,
            actorId: typeof row.actorId === 'string' ? row.actorId : null,
            threadId: typeof row.threadId === 'string' ? row.threadId : null,
            gameId: row.gameId ?? null,
            inviteId: typeof row.inviteId === 'string' ? row.inviteId : null,
            recommendationId: typeof row.recommendationId === 'string' ? row.recommendationId : null,
            href: typeof row.href === 'string' ? row.href : null,
            roomId: typeof row.roomId === 'string' ? row.roomId : null,
            readAt: typeof row.readAt === 'string' ? row.readAt : null,
        }));
    }
    catch {
        return [];
    }
}
function ensureState() {
    if (state === null)
        state = loadItems();
    return state;
}
/** Only ever this account's rows: the same rule RLS keeps on the real thing. */
function feedFor(userId) {
    return (0, feed_1.sortNotificationsNewestFirst)(ensureState().filter((row) => row.userId === userId));
}
function persist() {
    if (!hasStorage())
        return;
    const payload = { version: STORAGE_VERSION, items: ensureState() };
    try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    }
    catch {
        // Storage disabled or full: the feed keeps working in memory.
    }
}
function emit() {
    for (const entry of listeners)
        entry.listener(feedFor(entry.userId));
}
/**
 * Another tab of this browser wrote the feed (the mock's stand-in for realtime): read it again and tell the listeners,
 * so a notification filed elsewhere lights the bell and the balloon here, as the database's channel does.
 */
let listeningToOtherTabs = false;
function listenToOtherTabs() {
    if (listeningToOtherTabs || typeof window === 'undefined')
        return;
    listeningToOtherTabs = true;
    window.addEventListener('storage', (event) => {
        if (event.key !== STORAGE_KEY)
            return;
        state = loadItems();
        emit();
    });
}
class MockNotificationsRepository {
    constructor() {
        this.source = 'mock';
    }
    async list(userId) {
        return feedFor(userId);
    }
    async notify(input) {
        // A switched-off kind is not filed, as the database's gate does (SPEC-notifications.md, 5B).
        const targets = (0, feed_1.dedupeTargets)(input.targets, input.actorId).filter((target) => (0, prefs_1.kindAllowed)((0, mock_notify_settings_repository_1.mockPrefsFor)(target.userId), target.kind));
        if (targets.length === 0)
            return;
        const createdAt = new Date().toISOString();
        const rows = targets.map((target) => ({
            id: (0, ids_1.createLocalId)('note'),
            userId: target.userId,
            kind: target.kind,
            actorId: input.actorId,
            actorName: input.actorName,
            threadId: input.threadId,
            threadTitle: input.threadTitle,
            body: (0, feed_1.snippet)(input.body),
            gameId: input.gameId ?? null,
            inviteId: input.inviteId ?? null,
            recommendationId: null,
            createdAt,
            readAt: null,
        }));
        ensureState().push(...rows);
        persist();
        emit();
    }
    async markRead(userId, id) {
        const row = ensureState().find((item) => item.id === id && item.userId === userId);
        // Already read: no write, so opening the menu cannot turn into a loop through the feed.
        if (row === undefined || row.readAt !== null)
            return;
        row.readAt = new Date().toISOString();
        persist();
        emit();
    }
    async markAllRead(userId) {
        const unread = ensureState().filter((item) => item.userId === userId && item.readAt === null);
        if (unread.length === 0)
            return;
        const readAt = new Date().toISOString();
        for (const row of unread)
            row.readAt = readAt;
        persist();
        emit();
    }
    subscribe(userId, listener) {
        const entry = { userId, listener };
        listeners.add(entry);
        listenToOtherTabs();
        listener(feedFor(userId));
        return () => {
            listeners.delete(entry);
        };
    }
    /** Local test tags and replies only; the seed data the app ships with is untouched. */
    async clearLocalNotifications() {
        state = [];
        persist();
        emit();
    }
}
let mockNotificationsRepository = null;
function getMockNotificationsRepository() {
    if (mockNotificationsRepository === null)
        mockNotificationsRepository = new MockNotificationsRepository();
    return mockNotificationsRepository;
}
