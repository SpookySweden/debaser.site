"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.postTagKeys = postTagKeys;
exports.replyTagKeys = replyTagKeys;
exports.threadTagKeys = threadTagKeys;
exports.threadTagMatches = threadTagMatches;
exports.threadAccountNames = threadAccountNames;
exports.countTagHits = countTagHits;
exports.matchesTagFilter = matchesTagFilter;
exports.threadTracks = threadTracks;
exports.carriesMusic = carriesMusic;
exports.carriesImage = carriesImage;
exports.matchesMusicTags = matchesMusicTags;
exports.onMainBoard = onMainBoard;
exports.isActivityThread = isActivityThread;
exports.onFeed = onFeed;
exports.selectBoardThreads = selectBoardThreads;
const tag_vocabulary_1 = require("./tag-vocabulary");
const site_author_1 = require("./site-author");
const rules_1 = require("../watch/rules");
const board_sort_1 = require("./board-sort");
const made_1 = require("./made");
/** Canonical keys of the tags on the post itself. */
function postTagKeys(thread) {
    return thread.tags.map((tag) => (0, tag_vocabulary_1.tagKey)(tag.label));
}
/** Canonical keys of every tag on the post's replies. */
function replyTagKeys(thread) {
    return thread.comments.flatMap((comment) => comment.tags.map((tag) => (0, tag_vocabulary_1.tagKey)(tag.label)));
}
/**
 * Canonical keys of every tag on the thread, the replies included.
 *
 * Every tag is kept, `source` and the retired housekeeping badges with them, because a hand-written
 * `#tag-board` still has to find the posts that wear one even though the badge itself is no longer
 * drawn.
 */
function threadTagKeys(thread) {
    return [...new Set([...postTagKeys(thread), ...replyTagKeys(thread)])];
}
/**
 * Every tag on the thread that the selected keys include, in the order the thread holds them.
 *
 * Duplicates are kept: two replies tagged SPOILER are two matches, and the card has two replies to
 * point at.
 */
function threadTagMatches(thread, tagKeys) {
    const keys = normaliseKeys(tagKeys);
    if (keys.length === 0)
        return [];
    const wanted = new Set(keys);
    const matches = [];
    for (const tag of thread.tags) {
        if (wanted.has((0, tag_vocabulary_1.tagKey)(tag.label)))
            matches.push({ tag });
    }
    for (const comment of thread.comments) {
        for (const tag of comment.tags) {
            if (wanted.has((0, tag_vocabulary_1.tagKey)(tag.label)))
                matches.push({ tag, comment });
        }
    }
    return matches;
}
/**
 * Every account name that shows on a post.
 *
 * That is whoever the post is credited to (the site, for a thread an item's
 * comment box opened) plus everybody who replied - so searching an account finds
 * the posts it started and the conversations it joined.
 */
function threadAccountNames(thread) {
    const names = new Set();
    const credit = (0, site_author_1.postCredit)(thread);
    if (credit.displayName.length > 0)
        names.add(credit.displayName);
    for (const comment of thread.comments) {
        if (comment.author.displayName.length > 0)
            names.add(comment.author.displayName);
    }
    return [...names];
}
/**
 * Selected keys are normalised and de-duplicated here, so a hand-written hash
 * like `#tag-LORE` behaves exactly like `#tag-lore`.
 */
function normaliseKeys(tagKeys) {
    return [...new Set(tagKeys.map((key) => (0, tag_vocabulary_1.tagKey)(key)).filter((key) => key.length > 0))];
}
/** How many of the selected tags this thread includes, replies counted. */
function countTagHits(thread, tagKeys) {
    const keys = normaliseKeys(tagKeys);
    if (keys.length === 0)
        return 0;
    const threadKeys = threadTagKeys(thread);
    return keys.filter((key) => threadKeys.includes(key)).length;
}
function matchesTagFilter(thread, tagKeys, mode) {
    const keys = normaliseKeys(tagKeys);
    if (keys.length === 0)
        return true;
    const hits = countTagHits(thread, keys);
    return mode === 'all' ? hits === keys.length : hits > 0;
}
/**
 * Every track filed on a thread: the post's own first, then those of its replies, in the order a
 * reader meets them.
 */
function threadTracks(thread) {
    const tracks = [];
    if (thread.track !== undefined)
        tracks.push(thread.track);
    for (const comment of thread.comments)
        if (comment.track !== undefined)
            tracks.push(comment.track);
    return tracks;
}
/** True when a post carries music at all - its own track, or one a reply came with. */
function carriesMusic(thread) {
    return thread.track !== undefined || thread.comments.some((comment) => comment.track !== undefined);
}
/**
 * True when a post carries a picture of its own - attached to the post, or to one of its replies.
 *
 * Written as the twin of `carriesMusic` on purpose: both answer "does this thread have one of these
 * in it", both count a reply's attachment, and both are read by a filter rather than by a drawing.
 * The item's own artwork is not counted (see `BoardQuery.imageOnly`).
 */
function carriesImage(thread) {
    return thread.media !== undefined || thread.comments.some((comment) => comment.media !== undefined);
}
/**
 * True when the thread's tracks wear any of the chosen music tags; no choice takes everything.
 *
 * A track's tags are written in the site's one tag grammar (`app/lib/audio/tags.ts`), so they are
 * compared by canonical key here exactly as the board's own tags are - `LO-FI` in a tag list and
 * `lo fi` in a filter are the same tag.
 */
function matchesMusicTags(thread, musicTagKeys = []) {
    const wanted = normaliseKeys(musicTagKeys);
    if (wanted.length === 0)
        return true;
    return threadTracks(thread).some((track) => (track.tags ?? []).some((tag) => wanted.includes((0, tag_vocabulary_1.tagKey)(tag))));
}
/**
 * Whether a post belongs on the main board (ALL SOURCES). An auto-made stream record (`STREAM :: <host> :: <day>`)
 * waits under STREAMS until somebody replies to it, then it is back on the main board (Luke's 4A, 2026-11-17: the
 * board was flooded with them).
 */
function onMainBoard(thread) {
    return !(0, rules_1.isStreamThread)(thread) || thread.comments.length > 0;
}
/**
 * A row the site filed by itself rather than a post somebody wrote: a `[ MADE ]` row, or an item's own COMMENTS ON
 * thread (the thread a comment on a lore page, a song or a profile opens). These are the ACTIVITY tab (Luke,
 * 2026-11-30: "A new ACTIVITY tab").
 *
 * How an item's own thread is told from a person's post FILED UNDER the same item (`isItemOwnedThread`): the site makes
 * it with the auto-filed body (empty, or the old placeholder line) and puts the person's words in its first reply, while
 * a person's post cannot be sent with a body under four letters (NewPostForm). So the body tells them apart, not the
 * anchor or the title.
 */
function isActivityThread(thread) {
    return (0, made_1.isMadeThread)(thread) || (0, site_author_1.isItemOwnedThread)(thread);
}
/** Whether a row is on FEED: on the main board, and a post somebody wrote (not an ACTIVITY row). */
function onFeed(thread) {
    return onMainBoard(thread) && !isActivityThread(thread);
}
function selectBoardThreads(threads, options) {
    const needle = options.query.trim().toLowerCase();
    // One MADE row a person a day, however many racing tabs filed (SPEC-forum-v3.md, M4A).
    const filtered = (0, made_1.dropDuplicateMade)(threads).filter((thread) => {
        if (options.postsOnly === true && isActivityThread(thread))
            return false;
        if (options.sourceFilter === 'activity') {
            if (!isActivityThread(thread))
                return false;
        }
        else if (options.sourceFilter === 'stream') {
            if (!(0, rules_1.isStreamThread)(thread))
                return false;
        }
        else if (options.sourceFilter === 'all') {
            if (!onMainBoard(thread))
                return false;
        }
        else if (thread.anchor.kind !== options.sourceFilter)
            return false;
        // BOARD THREADS is a narrower ALL: an unanswered stream record waits under STREAMS there too (SPEC-forum-v2.md, 4A).
        else if (options.sourceFilter === 'board' && !onMainBoard(thread))
            return false;
        if (!matchesTagFilter(thread, options.tagKeys, options.tagMatchMode))
            return false;
        if (options.musicOnly === true && !carriesMusic(thread))
            return false;
        if (options.imageOnly === true && !carriesImage(thread))
            return false;
        if (!matchesMusicTags(thread, options.musicTagKeys))
            return false;
        if (needle.length === 0)
            return true;
        return ((0, site_author_1.displayTitle)(thread).toLowerCase().includes(needle) ||
            thread.body.toLowerCase().includes(needle) ||
            thread.anchor.label.toLowerCase().includes(needle) ||
            thread.tags.some((tag) => tag.label.toLowerCase().includes(needle) || (0, tag_vocabulary_1.tagKey)(tag.label).includes(needle)) ||
            threadAccountNames(thread).some((name) => name.toLowerCase().includes(needle)));
    });
    return (0, board_sort_1.sortBoard)(filtered, {
        // BY TAG means nothing with no tags picked: the board reads as HOT until some are.
        sort: options.sortMode === 'tags' && options.tagKeys.length === 0 ? 'hot' : options.sortMode,
        frame: options.topFrame,
        now: options.now,
        tagKeys: options.tagKeys,
    });
}
