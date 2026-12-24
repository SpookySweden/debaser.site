"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.POOL_TOO_BIG = void 0;
exports.assemblePool = assemblePool;
const dedupe_1 = require("./dedupe");
const media_collections_1 = require("./media-collections");
const paging_1 = require("./paging");
/**
 * MEDIA's whole saved stream in one read (R1130-64 A, 2026-12-05): the same rows `listItems` gives page after page, made at
 * once from everything read. Measured from SERVER on the live site (344 rows): 7 pages one after another took 4.5 s, one read
 * 1.2 s (medians of 3). Pure, so the mock and the Supabase repository give the same rows.
 *
 * Only for a stream that fits: a repository that finds more than `max` rows (stream or media titles) refuses with
 * `POOL_TOO_BIG`, and the feed reads it page by page as before (use-feed-signals.ts `readStreamPool`).
 */
exports.POOL_TOO_BIG = 'POOL_TOO_BIG';
/**
 * The pool's rows from the whole stream and the whole media titles, newest first, at most `max`.
 * `siblings`: the stream rows a page's sibling read would find (dedupe.ts `collapsePage`); with the whole stream in hand
 * every copy is already here, so no second read is needed. A media title is never folded into a stream row.
 */
function assemblePool(stream, siblings, media, max) {
    const rows = (0, dedupe_1.collapsePage)(stream, siblings, siblings);
    const films = (0, media_collections_1.collapseCollections)(media, media).map((item) => ({ ...item, alsoOn: [] }));
    return [...rows, ...films].sort((0, paging_1.compareFor)('desc')).slice(0, max);
}
