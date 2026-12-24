"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SORT_STORAGE_KEY = exports.TOP_FRAMES = exports.BOARD_SORTS = exports.DEFAULT_TOP_FRAME = exports.DEFAULT_SORT = void 0;
exports.isBoardSort = isBoardSort;
exports.isTopFrame = isTopFrame;
exports.sortLabel = sortLabel;
exports.frameLabel = frameLabel;
exports.hotScore = hotScore;
exports.topRepliers = topRepliers;
exports.frameStart = frameStart;
exports.sortBoard = sortBoard;
exports.readSortParams = readSortParams;
exports.writeSortParams = writeSortParams;
exports.parseStoredSort = parseStoredSort;
const board_query_1 = require("./board-query");
const site_author_1 = require("./site-author");
exports.DEFAULT_SORT = 'hot';
exports.DEFAULT_TOP_FRAME = 'week';
/** The sorts as the menu offers them. BY TAG is drawn only while tags are picked. */
exports.BOARD_SORTS = [
    { value: 'hot', label: 'HOT' },
    { value: 'new', label: 'NEW' },
    { value: 'top', label: 'TOP' },
    { value: 'replies', label: 'MOST REPLIES' },
    { value: 'title', label: 'TITLE A-Z' },
    { value: 'tags', label: 'BY TAG' },
];
const HOUR_MS = 3600000;
exports.TOP_FRAMES = [
    { value: 'hour', label: 'PAST HOUR', ms: HOUR_MS },
    { value: 'day', label: 'TODAY', ms: 24 * HOUR_MS },
    { value: 'week', label: 'THIS WEEK', ms: 7 * 24 * HOUR_MS },
    { value: 'month', label: 'THIS MONTH', ms: 30 * 24 * HOUR_MS },
    { value: 'year', label: 'THIS YEAR', ms: 365 * 24 * HOUR_MS },
    { value: 'all', label: 'ALL TIME', ms: null },
];
/**
 * How many seconds of age one step of activity is worth: Reddit's 45000 (12.5 hours). Ten times the
 * activity buys a post 12.5 hours; a hundred times, 25.
 */
const HOT_SECONDS_PER_STEP = 45000;
function isBoardSort(value) {
    return exports.BOARD_SORTS.some((option) => option.value === value);
}
function isTopFrame(value) {
    return exports.TOP_FRAMES.some((option) => option.value === value);
}
function sortLabel(sort) {
    return exports.BOARD_SORTS.find((option) => option.value === sort)?.label ?? 'HOT';
}
function frameLabel(frame) {
    return exports.TOP_FRAMES.find((option) => option.value === frame)?.label ?? 'THIS WEEK';
}
/** One account, by id when both sides have one, else by name. */
function sameAccount(left, right) {
    if (left.id !== null && right.id !== null)
        return left.id === right.id;
    return left.displayName.trim().toLowerCase() === right.displayName.trim().toLowerCase();
}
function accountKey(author) {
    return author.id ?? `name:${author.displayName.trim().toLowerCase()}`;
}
/** The replies by anybody but the person the post is credited to, filed at or after `since`. */
function otherReplies(thread, since) {
    const owner = (0, site_author_1.postCredit)(thread);
    return thread.comments.filter((comment) => !sameAccount(comment.author, owner) && (since === null || Date.parse(comment.createdAt) >= since));
}
function distinctAuthors(comments) {
    return new Set(comments.map((comment) => accountKey(comment.author))).size;
}
/**
 * HOT: `log10(max(1, otherReplies + 2 * distinctRepliers)) + createdAtSeconds / 45000`.
 *
 * Reddit's shape with replies standing in for votes: activity on a log scale, plus a bonus for being
 * new, so a post that draws people rises and then fades as newer posts arrive. Different people count
 * double, so a crowd beats one long back-and-forth; replies by the post's own author count for nothing.
 * Age works only through the creation time, as on Reddit, so no clock is needed.
 */
function hotScore(thread) {
    const others = otherReplies(thread, null);
    const activity = others.length + 2 * distinctAuthors(others);
    return Math.log10(Math.max(1, activity)) + Date.parse(thread.createdAt) / 1000 / HOT_SECONDS_PER_STEP;
}
/** TOP's measure: how many different people (not the author) replied inside the frame. */
function topRepliers(thread, since) {
    return distinctAuthors(otherReplies(thread, since));
}
/** The start of a TOP frame, or null for ALL TIME. */
function frameStart(frame, now) {
    const ms = exports.TOP_FRAMES.find((option) => option.value === frame)?.ms ?? null;
    return ms === null ? null : now - ms;
}
/** Numbers before letters, case ignored, `2` before `10`. */
const TITLE_ORDER = new Intl.Collator('en', { sensitivity: 'base', numeric: true });
const newestFirst = (left, right) => Date.parse(right.createdAt) - Date.parse(left.createdAt);
/**
 * The threads in the chosen order. TOP also narrows: like Reddit, it lists only posts *created*
 * inside the frame.
 */
function sortBoard(threads, options) {
    const now = options.now ?? Date.now();
    const list = [...threads];
    switch (options.sort) {
        case 'hot': {
            const scores = new Map(list.map((thread) => [thread.id, hotScore(thread)]));
            return list.sort((left, right) => (scores.get(right.id) ?? 0) - (scores.get(left.id) ?? 0) || newestFirst(left, right));
        }
        case 'top': {
            const since = frameStart(options.frame ?? exports.DEFAULT_TOP_FRAME, now);
            const inFrame = since === null ? list : list.filter((thread) => Date.parse(thread.createdAt) >= since);
            const repliesInFrame = (thread) => since === null ? thread.comments.length : thread.comments.filter((comment) => Date.parse(comment.createdAt) >= since).length;
            return inFrame.sort((left, right) => topRepliers(right, since) - topRepliers(left, since) ||
                repliesInFrame(right) - repliesInFrame(left) ||
                newestFirst(left, right));
        }
        case 'replies':
            return list.sort((left, right) => right.comments.length - left.comments.length || newestFirst(left, right));
        case 'title':
            return list.sort((left, right) => TITLE_ORDER.compare((0, site_author_1.displayTitle)(left), (0, site_author_1.displayTitle)(right)) || newestFirst(left, right));
        case 'tags': {
            const keys = options.tagKeys ?? [];
            return list.sort((left, right) => (0, board_query_1.countTagHits)(right, keys) - (0, board_query_1.countTagHits)(left, keys) || newestFirst(left, right));
        }
        case 'new':
        default:
            return list.sort(newestFirst);
    }
}
/**
 * The sort an address asks for (`?sort=top&t=week`), or null when it names none (or names junk).
 * A TOP without a usable `t` is THIS WEEK.
 */
function readSortParams(params) {
    const sort = params.get('sort');
    if (!isBoardSort(sort))
        return null;
    const frame = params.get('t');
    return { sort, frame: isTopFrame(frame) ? frame : exports.DEFAULT_TOP_FRAME };
}
/** Writes the choice into the address's params, leaving every other param (`arcade=1` ...) alone. */
function writeSortParams(params, choice) {
    params.set('sort', choice.sort);
    if (choice.sort === 'top')
        params.set('t', choice.frame);
    else
        params.delete('t');
    return params;
}
/** Where the choice is remembered in this browser. */
exports.SORT_STORAGE_KEY = 'debaser.forum.sort';
/** The remembered choice, or null for nothing (or something that no longer reads). */
function parseStoredSort(raw) {
    if (raw === null)
        return null;
    try {
        const value = JSON.parse(raw);
        if (typeof value !== 'object' || value === null)
            return null;
        const { sort, frame } = value;
        if (!isBoardSort(sort))
            return null;
        return { sort, frame: isTopFrame(frame) ? frame : exports.DEFAULT_TOP_FRAME };
    }
    catch {
        return null;
    }
}
