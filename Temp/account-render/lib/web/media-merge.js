"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.mergeStreamPages = mergeStreamPages;
const paging_1 = require("./paging");
/**
 * The /web stream with the media servers' titles in it (SPEC-media-servers.md): one list, newest first, from
 * two reads after the same cursor - the stream's page (deduped, dedupe.ts) and the media titles' page (film series
 * collapsed, media-collections.ts). Pure, so the mock and the Supabase repository merge the same way;
 * `scripts/check-web-media.cjs` holds it.
 *
 * The cursor is a position in the one shared order (`publishedAt`, then `id`), so both reads can start from it.
 * Each read has looked at everything down to its own next cursor (its "frontier"), but may hand back fewer rows
 * than that, because rows riding on an earlier row are left off. So a row older than the frontier of a source that
 * has more is NOT shown yet: that source may hold newer rows it has not read. The page keeps the first `limit` rows
 * no older than the newest such frontier; the next cursor is the last row kept (or that frontier, if none is).
 * Re-reading from there is safe: a row riding on an earlier one is left off again.
 *
 * A media title is never deduped against the stream's items (it has its own SERVER buttons, not ALSO ON).
 * Oldest first (`direction` 'asc', SPEC-web-sort.md) is the same with the order reversed: the "newest frontier" is
 * then the frontier that comes first in that order.
 */
function mergeStreamPages(stream, media, limit, direction = 'desc') {
    const compareItems = (0, paging_1.compareFor)(direction);
    const size = (0, paging_1.clampLimit)(limit);
    const all = [...stream.items, ...media.items.map((item) => ({ ...item, alsoOn: [] }))].sort(compareItems);
    const frontiers = [stream.nextCursor, media.nextCursor].flatMap((cursor) => {
        const at = cursor === null ? null : (0, paging_1.decodeCursor)(cursor);
        return at === null ? [] : [{ ...at, cursor: cursor }];
    });
    // The newest frontier: nothing older than it is known to be complete.
    const frontier = frontiers.sort((a, b) => compareItems(a, b))[0];
    const complete = frontier ? all.filter((row) => compareItems(row, frontier) <= 0) : all;
    const kept = complete.slice(0, size);
    const last = kept[kept.length - 1];
    const more = all.length > kept.length || frontier !== undefined;
    if (!more)
        return { items: kept, nextCursor: null };
    if (last === undefined)
        return { items: [], nextCursor: frontier ? frontier.cursor : null };
    return { items: kept, nextCursor: (0, paging_1.encodeCursor)({ publishedAt: last.publishedAt, id: last.id }) };
}
