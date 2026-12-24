"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GUEST_ACCOUNT = void 0;
exports.instantOf = instantOf;
exports.loadMarks = loadMarks;
exports.saveThreadRead = saveThreadRead;
exports.replaceAccountMarks = replaceAccountMarks;
exports.subscribeToMergedMarks = subscribeToMergedMarks;
exports.accountOf = accountOf;
exports.postIsRead = postIsRead;
exports.replyIsRead = replyIsRead;
/**
 * What this reader has already read on the board, and what still counts as new.
 *
 * A post is read once it has been opened, and a reply is read once it was *there* the last time the
 * post was opened. One instant per post answers both questions - the marker is when the reader last
 * opened it, so a reply filed after that instant is still white while the post around it has gone
 * quiet. That is the classic "new since your last visit" reading of a forum, and it is why the two
 * states are independent: a post can be read while its newest replies are not, and a reply can only
 * count as read because the post it answers has been opened at least once.
 *
 * **`localStorage`, per account, and not a table.** A read marker is this browser's memory of what
 * this reader has looked at - it is not part of what was written, and nothing anybody else can see
 * depends on it. The character shelf (`app/lib/character/library.ts`) and the tag colours beside this
 * file are kept the same way, one browser and one account at a time; the same reader on a second
 * machine starts with nothing read, which is a smaller wrong than a write per post open. What is
 * *not* kept here is anything the archive has to agree about.
 *
 * Everything in the file is a plain function over the map, so the rules can be driven without React
 * and without a browser (`Temp/check-board-read.cjs` installs a fake `localStorage` and does exactly
 * that). The provider holds the map for the account that is signed in and writes through
 * `saveThreadRead`.
 *
 * **Signed in, the marks also follow the account** (SPEC-forum-v3.md, F1B, 2026-11-18): this browser's copy is still
 * what the board reads, and `../settings/account-settings.ts` merges the account's copy into it on sign-in and saves it
 * back in a batch, so NEW and the quiet rows match on both machines. The paragraph above is the signed-out reader's case.
 */
const settings_bus_1 = require("../settings/settings-bus");
/** The account a signed-out reader's marks belong to, so a guest is not "everybody". */
exports.GUEST_ACCOUNT = 'guest';
const STORAGE_KEY = 'debaser.forum.read.v1';
/**
 * How many posts one account remembers.
 *
 * A mark is a few dozen bytes and a board visitor collects one per post they open, so the list would
 * grow forever and every read would parse all of it. The newest few hundred are what a reader can
 * still recognise as "I read that"; older rows are old enough that "read" says nothing. The oldest go
 * first, so the newest reading survives the pruning.
 */
const MAX_MARKS = 300;
const LOOKS_LIKE_AN_INSTANT = /^\d{4}-\d\d-\d\d[T ]\d\d:\d\d/;
let cache = null;
function hasStorage() {
    return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}
/** One instant, as a number, however the store spelled it; null when it is not a date at all. */
function instantOf(value) {
    const parsed = Date.parse(value.includes(' ') ? value.replace(' ', 'T') : value);
    return Number.isNaN(parsed) ? null : parsed;
}
/**
 * The stored marks, as they are, with anything unrecognisable dropped.
 *
 * `localStorage` is the one input this module cannot trust: a value in it is a value a user can edit,
 * so a row that is not a post id pointing at an instant is dropped rather than carried around. A
 * storage that cannot be read at all answers "nothing read yet", which is the honest answer.
 */
function readStore() {
    const empty = { version: 1, accounts: {} };
    if (cache !== null)
        return cache;
    if (!hasStorage()) {
        cache = empty;
        return cache;
    }
    try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw === null || raw.length === 0) {
            cache = empty;
            return cache;
        }
        const parsed = JSON.parse(raw);
        if (typeof parsed !== 'object' || parsed === null) {
            cache = empty;
            return cache;
        }
        const accounts = {};
        const stored = parsed.accounts;
        if (typeof stored === 'object' && stored !== null) {
            for (const [accountId, marks] of Object.entries(stored)) {
                if (accountId.length === 0 || typeof marks !== 'object' || marks === null)
                    continue;
                const clean = {};
                for (const [threadId, at] of Object.entries(marks)) {
                    if (threadId.length === 0 || typeof at !== 'string' || !LOOKS_LIKE_AN_INSTANT.test(at))
                        continue;
                    clean[threadId] = at;
                }
                accounts[accountId] = clean;
            }
        }
        cache = { version: 1, accounts };
        return cache;
    }
    catch {
        cache = empty;
        return cache;
    }
}
function writeStore(store) {
    cache = store;
    if (!hasStorage())
        return;
    try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    }
    catch {
        // Storage full or disabled: the marks still apply for this session.
    }
}
/** Drops the oldest marks once the list is over its cap, so a board visit does not cost forever. */
function prune(marks) {
    const entries = Object.entries(marks);
    if (entries.length <= MAX_MARKS)
        return marks;
    const newest = entries
        .sort((left, right) => (instantOf(right[1]) ?? 0) - (instantOf(left[1]) ?? 0))
        .slice(0, MAX_MARKS);
    return Object.fromEntries(newest);
}
/** Everything one account has read. A fresh reader gets an empty map, never null. */
function loadMarks(accountId) {
    return readStore().accounts[accountId] ?? {};
}
/**
 * Marks a post read as of `at`, and hands back the account's marks as they now stand.
 *
 * The caller keeps the returned map - it is what React re-renders from - so the store and the screen
 * cannot come out different: there is one write and one answer.
 */
function saveThreadRead(accountId, threadId, at) {
    if (accountId.length === 0 || threadId.length === 0 || instantOf(at) === null)
        return loadMarks(accountId);
    const store = readStore();
    const marks = prune({ ...(store.accounts[accountId] ?? {}), [threadId]: at });
    writeStore({ version: 1, accounts: { ...store.accounts, [accountId]: marks } });
    (0, settings_bus_1.noteReadMarkSaved)();
    return marks;
}
const mergeListeners = new Set();
/**
 * The account's marks, merged in on sign-in (F1B): the marks given replace this browser's for that account, and the board
 * is told to read them again. The merging itself (the later opening wins) is `mergeReadMarks` in settings-rules.ts.
 */
function replaceAccountMarks(accountId, marks) {
    if (accountId.length === 0)
        return;
    const store = readStore();
    writeStore({ version: 1, accounts: { ...store.accounts, [accountId]: prune(marks) } });
    for (const listener of mergeListeners)
        listener();
}
/** The board's own copy: read the marks again, the account's have been merged in. */
function subscribeToMergedMarks(listener) {
    mergeListeners.add(listener);
    return () => void mergeListeners.delete(listener);
}
/** How the board's own copy of the marks is asked for: by account, from the signed-in author. */
function accountOf(author) {
    return author.id === null || author.id.length === 0 ? exports.GUEST_ACCOUNT : author.id;
}
/** Whether the post has ever been opened by this reader. */
function postIsRead(marks, threadId) {
    return marks[threadId] !== undefined;
}
/**
 * Whether a reply was already there the last time its post was opened.
 *
 * A reply with no readable date counts as unread: white is the state that says "there is something
 * here", and a row that is wrong about that is worse than one that is cautious.
 */
function replyIsRead(marks, threadId, createdAt) {
    const seenAt = marks[threadId];
    if (seenAt === undefined)
        return false;
    const seen = instantOf(seenAt);
    const written = instantOf(createdAt);
    if (seen === null || written === null)
        return false;
    return written <= seen;
}
