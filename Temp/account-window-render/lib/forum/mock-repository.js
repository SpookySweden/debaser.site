"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getMockForumRepository = getMockForumRepository;
const anchors_1 = require("./anchors");
const mock_auth_1 = require("../auth/mock-auth");
const builtin_account_1 = require("../auth/builtin-account");
const ids_1 = require("./ids");
const pins_1 = require("./pins");
const private_record_1 = require("./private-record");
const mock_watch_repository_1 = require("../watch/mock-watch-repository");
const rules_1 = require("../watch/rules");
const tag_vocabulary_1 = require("./tag-vocabulary");
const tags_1 = require("./tags");
const post_format_1 = require("./post-format");
/**
 * In-memory / localStorage repository used while Supabase is not wired up.
 *
 * The board ships empty: every row here came from someone using the site, is
 * tagged `origin: 'user'` and is persisted to localStorage, so a post made
 * under an asset on the home page still shows up on /forum after navigation or
 * a reload.
 *
 * The storage key is versioned, so anything written by an older,
 * placeholder-seeded build is ignored instead of being resurrected.
 *
 * - `subscribe` mimics Supabase Realtime: every mutation pushes a fresh
 *   snapshot to all listeners, which is what keeps several comment boxes on one
 *   page in sync.
 */
const STORAGE_KEY = 'debaser.forum.ugc.v2';
const STORAGE_VERSION = 2;
let state = null;
let pinState = null;
const listeners = new Set();
/**
 * Test only: how long the board's read takes on this store, so a local drive can see the board kept from last time
 * before the fresh one lands (R1130-65, scripts/drive-kept-board.cjs). Unset, as everywhere but such a drive, it is 0.
 * Read only in the mock stores (here; the mock COMMS store with R1130-52), never in a Supabase store or a component
 * (Temp/check-kept.cjs).
 */
const MOCK_DELAY_MS = Math.max(0, Number(process.env.NEXT_PUBLIC_MOCK_DELAY_MS ?? 0) || 0);
const pinListeners = new Set();
function hasStorage() {
    return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}
function isThreadShaped(value) {
    if (typeof value !== 'object' || value === null)
        return false;
    const row = value;
    return (typeof row.id === 'string' &&
        typeof row.title === 'string' &&
        typeof row.body === 'string' &&
        typeof row.createdAt === 'string' &&
        typeof row.anchor === 'object' &&
        row.anchor !== null &&
        Array.isArray(row.comments));
}
/** Defensive read: a pin row that no longer makes sense is dropped rather than drawn. */
function isPinShaped(value) {
    if (typeof value !== 'object' || value === null)
        return false;
    const row = value;
    return typeof row.threadId === 'string' && typeof row.pinnedAt === 'string';
}
function readPersisted() {
    if (!hasStorage())
        return null;
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === null || raw.length === 0)
        return null;
    try {
        const parsed = JSON.parse(raw);
        if (typeof parsed !== 'object' || parsed === null)
            return null;
        const candidate = parsed;
        return {
            version: STORAGE_VERSION,
            threads: Array.isArray(candidate.threads) ? candidate.threads.filter(isThreadShaped) : [],
            pins: Array.isArray(candidate.pins) ? candidate.pins.filter(isPinShaped) : [],
        };
    }
    catch {
        return null;
    }
}
function loadThreads() {
    return readPersisted()?.threads ?? [];
}
function loadPins() {
    return readPersisted()?.pins ?? [];
}
function ensureState() {
    if (state === null)
        state = loadThreads();
    return state;
}
function ensurePins() {
    if (pinState === null)
        pinState = loadPins();
    return pinState;
}
function sortNewestFirst(threads) {
    return [...threads].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
}
function snapshot() {
    const banned = (0, mock_auth_1.locallyBannedAccountIds)();
    if (banned.length === 0)
        return sortNewestFirst(ensureState());
    // A banned account's posts and replies stop being shown, exactly as the readable
    // policies in supabase/schema.sql hide them on the real store. Guests write with
    // no author id, so their rows are never caught by this.
    return sortNewestFirst(ensureState())
        .filter((thread) => thread.author.id === null || !banned.includes(thread.author.id))
        .map((thread) => ({
        ...thread,
        comments: thread.comments.filter((comment) => comment.author.id === null || !banned.includes(comment.author.id)),
    }));
}
/** The mock's stand-in for the database refusing a banned account's writes. */
function assertNotBanned(author) {
    if (author.id !== null && (0, mock_auth_1.locallyBannedAccountIds)().includes(author.id)) {
        throw new Error('THIS ACCOUNT IS BANNED.');
    }
}
function persist() {
    if (!hasStorage())
        return;
    const payload = {
        version: STORAGE_VERSION,
        threads: ensureState(),
        pins: ensurePins(),
    };
    try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    }
    catch {
        // Storage disabled or full: the board keeps working in memory.
    }
}
function notify() {
    const next = snapshot();
    // A private stream's record is its members' on this store too, so what goes out to the page is read through the same rule.
    if (next.some((thread) => thread.stampedPrivate === true)) {
        void visibleThreads().then((seen) => {
            for (const listener of listeners)
                listener(seen);
        });
        return;
    }
    for (const listener of listeners)
        listener(next);
}
/** The database's rule, kept by hand: a private stream's record is its members'. Everybody else gets a day and a count. */
function visibleThreads() {
    return Promise.all(snapshot().map(async (thread) => {
        const roomId = (0, rules_1.streamRoomId)(thread.anchor);
        if (roomId === null || thread.stampedPrivate !== true)
            return thread;
        const watch = (0, mock_watch_repository_1.getMockWatchRepository)();
        const door = await watch.readDoor(roomId);
        if (door.member)
            return thread;
        const outline = await watch.readRoomOutline(roomId);
        return (0, private_record_1.privateRecordThread)(thread.id, thread.createdAt, outline?.messages.length ?? 0);
    }));
}
function notifyPins() {
    const next = pinSnapshot();
    for (const listener of pinListeners)
        listener(next);
}
/** The pins as read: newest first, lapsed ones left in so a screen can say when they went. */
function pinSnapshot() {
    return [...ensurePins()].sort((left, right) => Date.parse(right.pinnedAt) - Date.parse(left.pinnedAt));
}
function commit(next) {
    state = next;
    persist();
    notify();
}
function commitPins(next) {
    pinState = next;
    persist();
    notifyPins();
}
function findThreadByAnchor(threads, anchor) {
    return threads.find((thread) => thread.anchor.kind === anchor.kind && thread.anchor.id === anchor.id);
}
/**
 * Folds chosen spellings onto tags the board already uses, so "lores" lands on
 * "LORE" (and keeps its colour) instead of creating a near-duplicate tag.
 */
function canonicalUserTags(labels, threads) {
    const known = (0, tag_vocabulary_1.collectTagLabels)(threads);
    return labels
        .map((label) => (0, tag_vocabulary_1.canonicalTagLabel)(label, known))
        .filter((label) => label.length > 0);
}
function makeComment(thread, body, author, createdAt, userTags, media, track, parentId) {
    return {
        id: (0, ids_1.createLocalId)('comment'),
        threadId: thread.id,
        body,
        author: { ...author },
        createdAt,
        tags: (0, tags_1.mergeTags)(userTags, (0, tags_1.deriveTags)({ text: body, anchor: thread.anchor, maxTags: 3 })),
        ...(media === undefined ? {} : { media }),
        ...(track === undefined ? {} : { track }),
        ...(parentId === undefined ? {} : { parentId }),
    };
}
class MockForumRepository {
    constructor() {
        this.source = 'mock';
    }
    async listThreads() {
        if (MOCK_DELAY_MS > 0)
            await new Promise((resolve) => setTimeout(resolve, MOCK_DELAY_MS));
        return visibleThreads();
    }
    async createThread(input) {
        assertNotBanned(input.author);
        const existing = ensureState();
        // The database's stamp: a record is as private as its room was when it was filed, whatever the room does later.
        const recordOf = (0, rules_1.streamRoomId)(input.anchor);
        const filedPrivate = recordOf !== null && (await (0, mock_watch_repository_1.getMockWatchRepository)().readDoor(recordOf)).privacy !== 'open';
        const thread = {
            ...(filedPrivate ? { stampedPrivate: true } : {}),
            id: (0, ids_1.createLocalId)('thread'),
            title: input.title,
            body: input.body,
            author: { ...input.author },
            createdAt: new Date().toISOString(),
            anchor: { ...input.anchor },
            tags: (0, tags_1.mergeTags)(canonicalUserTags([...(input.userTags ?? []), ...(0, post_format_1.hashTagsIn)(input.body)], existing), (0, tags_1.deriveTags)({ text: `${input.title}\n${input.body}`, anchor: input.anchor })),
            comments: [],
            origin: 'user',
            ...(input.media === undefined ? {} : { media: input.media }),
            ...(input.track === undefined ? {} : { track: input.track }),
        };
        commit([thread, ...existing]);
        return thread;
    }
    async addComment(input) {
        assertNotBanned(input.author);
        const threads = ensureState();
        // The database's `forum_thread_may_reply`: nobody outside replies under a private record.
        const recordOf = input.threadId !== undefined
            ? threads.find((thread) => thread.id === input.threadId)
            : input.anchor !== undefined
                ? findThreadByAnchor(threads, input.anchor)
                : undefined;
        const recordRoom = recordOf === undefined || recordOf.stampedPrivate !== true ? null : (0, rules_1.streamRoomId)(recordOf.anchor);
        if (recordRoom !== null && !(await (0, mock_watch_repository_1.getMockWatchRepository)().readDoor(recordRoom)).member) {
            throw new Error('ONLY THE PEOPLE IN THIS STREAM CAN REPLY.');
        }
        const body = input.body.trim();
        const author = { ...input.author };
        const createdAt = new Date().toISOString();
        // `#tag` words in the reply are filed as its tags, beside the ones picked in the chooser.
        const userTags = canonicalUserTags([...(input.userTags ?? []), ...(0, post_format_1.hashTagsIn)(body)], threads);
        const existing = input.threadId !== undefined
            ? threads.find((thread) => thread.id === input.threadId)
            : input.anchor !== undefined
                ? findThreadByAnchor(threads, input.anchor)
                : undefined;
        if (existing !== undefined) {
            // A reply to a comment only makes sense if that comment is still there.
            if (input.parentId !== undefined) {
                const parentExists = existing.comments.some((comment) => comment.id === input.parentId);
                if (!parentExists)
                    throw new Error('The comment being replied to is no longer on this thread.');
            }
            const comment = makeComment(existing, body, author, createdAt, userTags, input.media, input.track, input.parentId);
            const nextThread = { ...existing, comments: [...existing.comments, comment] };
            commit(threads.map((thread) => (thread.id === existing.id ? nextThread : thread)));
            return { thread: nextThread, comment, createdThread: false };
        }
        if (input.anchor === undefined) {
            throw new Error('addComment needs either a threadId or an anchor.');
        }
        const anchor = input.anchor;
        const title = (0, anchors_1.autoThreadTitle)(anchor);
        const draft = {
            id: (0, ids_1.createLocalId)('thread'),
            title,
            body: anchors_1.AUTO_FILED_BODY,
            author,
            createdAt,
            anchor: { ...anchor },
            tags: (0, tags_1.mergeTags)(userTags, (0, tags_1.deriveTags)({ text: `${title}\n${anchors_1.AUTO_FILED_BODY}\n${body}`, anchor })),
            comments: [],
            origin: 'user',
        };
        const comment = makeComment(draft, body, author, createdAt, userTags, input.media, input.track, undefined);
        const nextThread = { ...draft, comments: [comment] };
        commit([nextThread, ...threads]);
        return { thread: nextThread, comment, createdThread: true };
    }
    subscribe(listener) {
        listeners.add(listener);
        return () => {
            listeners.delete(listener);
        };
    }
    async listPins() {
        return pinSnapshot();
    }
    /**
     * Pins a post, as a moderator.
     *
     * The same rule the database's `is_admin()` policies keep: only the house account may pin,
     * because a pin is the archive speaking rather than a post. Pinning a post that is already
     * pinned replaces the pin - which is how a deadline is extended without unpinning first.
     */
    async pinThread(input) {
        if (!(0, builtin_account_1.isSiteAccount)(input.moderator.id)) {
            throw new Error('ONLY A MODERATOR MAY PIN A POST.');
        }
        if (!ensureState().some((thread) => thread.id === input.threadId)) {
            throw new Error('THAT POST IS NOT ON THE BOARD.');
        }
        const pin = {
            threadId: input.threadId,
            pinnedById: input.moderator.id,
            pinnedByName: input.moderator.displayName,
            pinnedAt: new Date().toISOString(),
            expiresAt: (0, pins_1.pinExpiry)(input.duration),
        };
        commitPins([pin, ...ensurePins().filter((entry) => entry.threadId !== input.threadId)]);
        return pinSnapshot();
    }
    async unpinThread(threadId) {
        commitPins(ensurePins().filter((entry) => entry.threadId !== threadId));
        return pinSnapshot();
    }
    subscribePins(listener) {
        pinListeners.add(listener);
        return () => {
            pinListeners.delete(listener);
        };
    }
    async updateThread(threadId, patch) {
        const threads = ensureState();
        const thread = threads.find((item) => item.id === threadId);
        if (thread === undefined)
            throw new Error('THAT POST IS NOT ON THE BOARD.');
        const title = patch.title === undefined ? thread.title : patch.title.trim();
        const body = patch.body === undefined ? thread.body : patch.body.trim();
        if (title.length === 0)
            throw new Error('A POST NEEDS A TITLE.');
        // The housekeeping tags are read back out of the new text, exactly as they are
        // when the post is first filed.
        const next = {
            ...thread,
            title,
            body,
            tags: (0, tags_1.mergeTags)(canonicalUserTags(thread.tags.map((tag) => tag.label), threads), (0, tags_1.deriveTags)({ text: `${title}\n${body}`, anchor: thread.anchor })),
        };
        commit(threads.map((item) => (item.id === threadId ? next : item)));
        return next;
    }
    async deleteThread(threadId) {
        // Replies to the post go with it, the way the foreign key cascades in Supabase.
        commit(ensureState().filter((item) => item.id !== threadId));
    }
    async updateComment(commentId, patch) {
        const threads = ensureState();
        const thread = threads.find((item) => item.comments.some((comment) => comment.id === commentId));
        if (thread === undefined)
            throw new Error('THAT REPLY IS NOT ON THE BOARD.');
        const body = (patch.body ?? '').trim();
        if (body.length === 0)
            throw new Error('A REPLY NEEDS SOMETHING IN IT.');
        const next = {
            ...thread,
            comments: thread.comments.map((comment) => comment.id === commentId
                ? {
                    ...comment,
                    body,
                    tags: (0, tags_1.mergeTags)(comment.tags.map((tag) => tag.label), (0, tags_1.deriveTags)({ text: body, anchor: thread.anchor, maxTags: 3 })),
                }
                : comment),
        };
        commit(threads.map((item) => (item.id === thread.id ? next : item)));
        return next;
    }
    async deleteComment(commentId) {
        // The replies that answered this one go too, as they do in Supabase.
        commit(ensureState().map((thread) => ({
            ...thread,
            comments: thread.comments.filter((comment) => comment.id !== commentId && comment.parentId !== commentId),
        })));
    }
    async clearLocalPosts() {
        if (hasStorage()) {
            try {
                window.localStorage.removeItem(STORAGE_KEY);
            }
            catch {
                // Nothing to clean up.
            }
        }
        state = [];
        notify();
        // A pin only means something while the post it marks is there, so clearing the local board
        // clears its pins with it - the same cascade the table keeps with `on delete cascade`.
        commitPins([]);
    }
}
let mockRepository = null;
function getMockForumRepository() {
    if (mockRepository === null)
        mockRepository = new MockForumRepository();
    return mockRepository;
}
