"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.NEWS_REPLY_LIMIT = exports.NEWS_DEFAULT_LIMIT = exports.NEWS_SLICE = void 0;
exports.clipForNews = clipForNews;
exports.newsHref = newsHref;
exports.newsTag = newsTag;
exports.buildNewsFeed = buildNewsFeed;
exports.buildReplyNews = buildReplyNews;
const site_author_1 = require("./site-author");
const anchors_1 = require("./anchors");
const board_query_1 = require("./board-query");
const pins_1 = require("./pins");
const song_link_1 = require("./song-link");
const post_format_1 = require("./post-format");
const made_1 = require("./made");
/** How much of one item the strip prints before it becomes noise. */
exports.NEWS_SLICE = 110;
/** Newest first, which is the only order a wire is ever read in. */
exports.NEWS_DEFAULT_LIMIT = 14;
/** One line's worth of somebody's writing, the formatting stars taken out (post-format.ts), for a post or a reply alike. */
function clipForNews(body, limit = exports.NEWS_SLICE) {
    const oneLine = (0, post_format_1.postWords)(body).replace(/\s+/g, ' ').trim();
    return oneLine.length > limit ? `${oneLine.slice(0, limit).trimEnd()}...` : oneLine;
}
/** The wire's own link back to a post, which is the same anchor the board's links use. */
function newsHref(threadId) {
    return `/forum#${(0, anchors_1.threadDomId)(threadId)}`;
}
/** What an item is stamped with in the strip: `POST` or `REPLY`. */
function newsTag(item) {
    return item.kind === 'post' ? 'POST' : 'REPLY';
}
/**
 * The wire: the pinned posts, then (when asked for) the newest posts and replies.
 *
 * Each live pin becomes one row - its post, marked and stamped with how long is left - so the
 * announcements lead whatever part of the run a reader catches. Newest pin first. A pin whose
 * post is no longer on the board is skipped.
 */
function buildNewsFeed(threads, limit = exports.NEWS_DEFAULT_LIMIT, options = {}) {
    const at = options.at ?? new Date();
    const live = (0, pins_1.livePins)(options.pins, at);
    const items = [];
    for (const pin of live) {
        const thread = threads.find((entry) => entry.id === pin.threadId);
        if (thread === undefined)
            continue;
        items.push({
            id: `news-post-${thread.id}`,
            kind: 'post',
            tag: 'POST',
            author: thread.author,
            text: clipForNews(thread.body.length === 0 || (0, made_1.isMadeThread)(thread) ? (0, site_author_1.displayTitle)(thread) : (0, song_link_1.bodyWords)(thread.body)),
            createdAt: thread.createdAt,
            href: newsHref(thread.id),
            hrefTitle: `Open "${(0, site_author_1.displayTitle)(thread)}"`,
            threadId: thread.id,
            threadTitle: (0, site_author_1.displayTitle)(thread),
            pinned: true,
            pinLabel: (0, pins_1.pinLabel)(pin, at),
        });
    }
    const newest = options.newest ?? 0;
    if (newest > 0) {
        const pinnedIds = new Set(items.map((item) => item.threadId));
        const recent = [];
        for (const thread of threads) {
            if (!(0, board_query_1.onMainBoard)(thread))
                continue;
            const title = (0, site_author_1.displayTitle)(thread);
            if (!pinnedIds.has(thread.id)) {
                recent.push({
                    id: `news-post-${thread.id}`,
                    kind: 'post',
                    tag: 'POST',
                    author: thread.author,
                    text: clipForNews(thread.body.length === 0 || (0, made_1.isMadeThread)(thread) ? title : (0, song_link_1.bodyWords)(thread.body)),
                    createdAt: thread.createdAt,
                    href: newsHref(thread.id),
                    hrefTitle: `Open "${title}"`,
                    threadId: thread.id,
                    threadTitle: title,
                });
            }
            for (const comment of thread.comments) {
                recent.push({
                    id: `news-reply-${comment.id}`,
                    kind: 'reply',
                    tag: 'REPLY',
                    author: comment.author,
                    text: clipForNews((0, song_link_1.bodyWords)(comment.body)),
                    createdAt: comment.createdAt,
                    href: `/forum#${(0, anchors_1.commentDomId)(comment.id)}`,
                    hrefTitle: `Open the reply in "${title}"`,
                    threadId: thread.id,
                    threadTitle: title,
                });
            }
        }
        recent.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
        items.push(...recent.slice(0, newest));
    }
    return items.slice(0, Math.max(0, limit));
}
/** How many of a post's replies the strip beside a collapsed row carries. */
exports.NEWS_REPLY_LIMIT = 6;
/**
 * One post's replies, as the wire's rows: the conversation beside a collapsed row.
 *
 * The band down the right of a collapsed board row carries the post's own words and, under them,
 * its replies going past. Those replies are built *here*, out of the wire's own row shape, rather
 * than in the panel that draws them: a reply met beside a post is then drawn exactly as the same
 * reply is on the newswire at the top of the board and on a profile's feed - the little picture,
 * the name, `[ REPLY ]`, the stamp and the words (`./components/NewsCrawl.tsx` draws them all
 * with one crawl, which is the point of building the rows here).
 *
 * Newest first, like every wire, one line each, and **no `href`**: a strip hanging beside the row
 * a reader is about to click is not a place to press, and the band it lives in takes no pointer at
 * all (`./components/PostRowDetails.tsx`). Pure, like the rest of this file, so the order and the
 * clipping can be reasoned about without a browser.
 */
function buildReplyNews(comments, limit = exports.NEWS_REPLY_LIMIT) {
    return [...comments]
        .sort((left, right) => Date.parse(right.createdAt) - Date.parse(left.createdAt))
        .slice(0, Math.max(0, limit))
        .map((comment) => ({
        id: `news-reply-${comment.id}`,
        tag: newsTag({ kind: 'reply' }),
        author: comment.author,
        text: clipForNews(comment.body),
        createdAt: comment.createdAt,
    }));
}
