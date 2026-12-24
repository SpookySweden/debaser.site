"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MAX_PAGE_SIZE = exports.DEFAULT_PAGE_SIZE = void 0;
exports.encodeCursor = encodeCursor;
exports.decodeCursor = decodeCursor;
exports.compareItems = compareItems;
exports.compareFor = compareFor;
exports.clampLimit = clampLimit;
exports.assemblePage = assemblePage;
exports.pageOf = pageOf;
/**
 * Keyset paging for the stream: newest first by `publishedAt`, ties broken by `id` (descending).
 *
 * A cursor is the last item's `(publishedAt, id)`, base64url-encoded so callers treat it as opaque. Keyset
 * rather than offset, so an item arriving at the top while someone reads does not shift the next page
 * under them, and so Phase 2's `web_items` query is an index range instead of a growing OFFSET.
 */
exports.DEFAULT_PAGE_SIZE = 10;
exports.MAX_PAGE_SIZE = 50;
/** An item id: `platform:identifier`, the identifier by the `isSafeIdentifier` rule. */
const CURSOR_ID = /^[a-z][a-z0-9_]{0,40}:[A-Za-z0-9][A-Za-z0-9._-]{0,199}$/;
function toBase64Url(text) {
    return btoa(text).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function fromBase64Url(text) {
    const padded = text.replace(/-/g, '+').replace(/_/g, '/');
    return atob(padded + '='.repeat((4 - (padded.length % 4)) % 4));
}
function encodeCursor(cursor) {
    // Both parts are ASCII (ISO dates, validated ids), which is all btoa takes.
    return toBase64Url(`${cursor.publishedAt}|${cursor.id}`);
}
/** The cursor, or null when it is not one this module made. */
function decodeCursor(value) {
    if (typeof value !== 'string' || value.length === 0 || value.length > 400)
        return null;
    let text;
    try {
        text = fromBase64Url(value);
    }
    catch {
        return null;
    }
    const bar = text.indexOf('|');
    if (bar <= 0)
        return null;
    const publishedAt = text.slice(0, bar);
    const id = text.slice(bar + 1);
    // Exactly what this module writes: a canonical ISO date and a `platform:identifier` id. Anything else
    // is refused rather than passed on, so a cursor can never carry text into a database filter.
    if (!CURSOR_ID.test(id))
        return null;
    const time = Date.parse(publishedAt);
    if (!Number.isFinite(time) || new Date(time).toISOString() !== publishedAt)
        return null;
    return { publishedAt, id };
}
/** Newest first, then id descending. */
function compareItems(a, b) {
    if (a.publishedAt !== b.publishedAt)
        return a.publishedAt < b.publishedAt ? 1 : -1;
    if (a.id === b.id)
        return 0;
    return a.id < b.id ? 1 : -1;
}
/** The stream order for a direction: `compareItems`, or its exact reverse. */
function compareFor(direction) {
    return direction === 'desc' ? compareItems : (a, b) => compareItems(b, a);
}
/** True when `item` comes after the cursor in stream order (that direction's). */
function isAfter(item, cursor, direction = 'desc') {
    if (direction === 'asc')
        return item.publishedAt > cursor.publishedAt || (item.publishedAt === cursor.publishedAt && item.id > cursor.id);
    return item.publishedAt < cursor.publishedAt || (item.publishedAt === cursor.publishedAt && item.id < cursor.id);
}
function clampLimit(limit) {
    const n = typeof limit === 'number' && Number.isFinite(limit) ? Math.floor(limit) : exports.DEFAULT_PAGE_SIZE;
    return Math.min(Math.max(n, 1), exports.MAX_PAGE_SIZE);
}
/**
 * One page from the database's two keyset reads (the Supabase repository): `sameMoment` is the rows at the
 * cursor's `publishedAt` with a smaller id, `older` the rows before it, each already in stream order and
 * each asked for `size + 1` rows. Every `sameMoment` row comes before every `older` row, so the page is
 * the two joined; the extra row only says whether there is a next page.
 */
function assemblePage(sameMoment, older, limit) {
    const size = clampLimit(limit);
    const rest = [...sameMoment, ...older];
    const items = rest.slice(0, size);
    const last = items[items.length - 1];
    const nextCursor = rest.length > size && last ? encodeCursor({ publishedAt: last.publishedAt, id: last.id }) : null;
    return { items, nextCursor };
}
/** One page of an in-memory list (the mock repository). An unreadable cursor yields an empty page. */
function pageOf(all, cursor, limit, direction = 'desc') {
    const size = clampLimit(limit);
    let rest = [...all].sort(compareFor(direction));
    if (cursor != null) {
        const at = decodeCursor(cursor);
        if (!at)
            return { items: [], nextCursor: null };
        rest = rest.filter((item) => isAfter(item, at, direction));
    }
    const items = rest.slice(0, size);
    const last = items[items.length - 1];
    const nextCursor = rest.length > size && last ? encodeCursor({ publishedAt: last.publishedAt, id: last.id }) : null;
    return { items, nextCursor };
}
