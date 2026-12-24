"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BOARD_ACTIVITY_STEP = void 0;
exports.boardActivityRows = boardActivityRows;
const anchors_1 = require("../forum/anchors");
const news_feed_1 = require("../forum/news-feed");
const site_author_1 = require("../forum/site-author");
/** How many rows the list opens with, and how many `[ MORE ]` adds. */
exports.BOARD_ACTIVITY_STEP = 8;
/** A reply's words in the list: shorter than the wire's line, because the post's title follows them. */
const REPLY_WORDS = 70;
function boardActivityRows(threads, userId) {
    const rows = [];
    for (const thread of threads) {
        // A private stream's record has no title and no words of its own to lead to.
        if (thread.privateRecord !== undefined)
            continue;
        const title = (0, site_author_1.displayTitle)(thread);
        // An item's own thread (`COMMENTS ON ...`) is opened by whoever commented first, but it is the item's, and the
        // board credits it to the site: their part in it is the comment, which is listed as a reply below.
        if (thread.author.id === userId && !(0, site_author_1.isItemOwnedThread)(thread)) {
            rows.push({ id: `post:${thread.id}`, kind: 'post', at: thread.createdAt, title, href: (0, anchors_1.boardThreadHref)(thread.id) });
        }
        for (const comment of thread.comments) {
            if (comment.author.id !== userId)
                continue;
            rows.push({
                id: `reply:${comment.id}`,
                kind: 'reply',
                at: comment.createdAt,
                title,
                words: (0, news_feed_1.clipForNews)(comment.body, REPLY_WORDS),
                href: (0, anchors_1.boardCommentHref)(comment.id),
            });
        }
    }
    return rows.sort((left, right) => Date.parse(right.at) - Date.parse(left.at));
}
