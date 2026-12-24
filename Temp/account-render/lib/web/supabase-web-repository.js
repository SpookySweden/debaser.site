"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createSupabaseWebRepository = createSupabaseWebRepository;
exports.getSupabaseWebRepository = getSupabaseWebRepository;
const client_1 = require("../supabase/client");
const dedupe_1 = require("./dedupe");
const pool_read_1 = require("./pool-read");
const search_1 = require("./search");
const media_collections_1 = require("./media-collections");
const media_merge_1 = require("./media-merge");
const media_rows_1 = require("./media-rows");
const paging_1 = require("./paging");
const rows_1 = require("./rows");
/**
 * The WEB stream in Supabase: reads `web_items` / `web_sources` with the public key. Row Level Security
 * shows only enabled rows and refuses every write; the ingest route is the only writer.
 *
 * Paging is the same opaque keyset cursor as the mock (`paging.ts`). After a cursor, a page is two reads
 * built with supabase-js's own filters (never by pasting the cursor into an `.or()` string): the rows at
 * the cursor's moment with a smaller id, then the rows before that moment. Both are ranges on
 * `web_items_stream_idx`, and `id` has collation "C", so ties order like the mock's string comparison.
 * A search read oldest first (SPEC-web-sort.md) is the mirror image: a larger id, then the rows after that moment,
 * both ascending (the same index, read the other way).
 */
const MAX_SOURCES = 200;
/** Thrown with a plain-words message; the page shows its own error state either way. */
const READ_FAILED = 'Media could not be read.';
/** Enough copies of one fingerprint to decide its group: one more than a group may hold (dedupe.ts). */
const COPIES_PER_KEY = dedupe_1.MAX_GROUP_SIZE + 1;
/** The text-search column and its configuration (supabase/migrations/*_web_search_dedupe.sql). */
const SEARCH_COLUMN = 'search_tsv';
const SEARCH_CONFIG = { config: 'simple', type: 'plain' };
const itemsQuery = (client) => client.from(rows_1.WEB_ITEMS_TABLE).select(rows_1.WEB_ITEM_COLUMNS);
const NO_SEARCH = { text: null, author: null };
/** VIBE: the words joined by `|` for to_tsquery. Each is letters and digits only (`searchText`), so none is syntax. */
const ANY_WORD_CONFIG = { config: 'simple' };
/**
 * The stream, or a search of it: `searchText` (search.ts: letters, digits and spaces only) is passed as
 * the one value of a plainto_tsquery filter on `search_tsv`, never pasted into a filter string; a
 * `from:` is the one value of an `imatch` (case-blind regex) on `creator`, built from letters and digits.
 */
function stream(client, search) {
    return () => {
        let query = itemsQuery(client);
        if (search.text !== null && search.anyWord)
            query = query.textSearch(SEARCH_COLUMN, search.text.split(' ').join(' | '), ANY_WORD_CONFIG);
        else if (search.text !== null)
            query = query.textSearch(SEARCH_COLUMN, search.text, SEARCH_CONFIG);
        if (search.author !== null)
            query = query.regexIMatch('creator', search.author);
        return query;
    };
}
/**
 * One page of rows: the raw keyset page, then its copies on other platforms (dedupe.ts), merged with the media
 * servers' titles after the same cursor (media-merge.ts, SPEC-media-servers.md).
 */
async function listRows(getClient, cursor, limit, search) {
    const client = getClient();
    if (!client)
        throw new Error(READ_FAILED);
    const [stream, media] = await Promise.all([listStreamRows(client, cursor, limit, search), listMedia(client, cursor, limit, search)]);
    return (0, media_merge_1.mergeStreamPages)(stream, media, limit, search.direction ?? 'desc');
}
const mediaQuery = (client) => client.from(media_rows_1.WEB_MEDIA_TITLES_TABLE).select(media_rows_1.WEB_MEDIA_COLUMNS);
/**
 * The media servers' titles after a cursor, in stream order: the same two keyset reads as the stream. A search is
 * every word in the title (`ilike`, the words letters and digits only, from `searchText`) and a `from:` the same
 * `imatch` on the creator. Readable by signed-in people only: for anyone else, or on any failure, this is an empty
 * page, so the stream itself still shows.
 */
async function listMedia(client, cursor, limit, search) {
    const size = (0, paging_1.clampLimit)(limit);
    const base = () => {
        let query = mediaQuery(client);
        // Every word in the title OR in the film series' name (so "star wars" finds the series whatever its films are
        // called). The one `.or()` string in WEB: each word is letters and digits only (`searchText`, checked again
        // here), so nothing typed can add a filter, a comma or a bracket to it.
        const words = search.text?.split(' ').filter((part) => /^[\p{L}\p{N}]+$/u.test(part)) ?? [];
        // VIBE: any one of the words, in one `.or()` (the same letters-and-digits words).
        if (search.anyWord && words.length > 0)
            query = query.or(words.map((word) => `title.ilike.*${word}*,${SERIES_NAME}.ilike.*${word}*`).join(','));
        else
            for (const word of words) {
                query = query.or(`title.ilike.*${word}*,${SERIES_NAME}.ilike.*${word}*`);
            }
        if (search.author !== null)
            query = query.regexIMatch('creator', search.author);
        return query;
    };
    const toItems = (data) => (data ?? []).flatMap((row) => {
        const item = (0, media_rows_1.mediaRowToItem)(row);
        return item === null ? [] : [item];
    });
    const ascending = search.direction === 'asc';
    const readRaw = async (after) => {
        if (after == null) {
            const { data, error } = await base().order('published_at', { ascending }).order('id', { ascending }).limit(size + 1);
            if (error)
                return { items: [], nextCursor: null };
            return (0, paging_1.assemblePage)([], toItems(data), size);
        }
        const at = (0, paging_1.decodeCursor)(after);
        if (!at)
            return { items: [], nextCursor: null };
        const [same, beyond] = await Promise.all([
            (ascending ? base().eq('published_at', at.publishedAt).gt('id', at.id) : base().eq('published_at', at.publishedAt).lt('id', at.id)).order('id', { ascending }).limit(size + 1),
            (ascending ? base().gt('published_at', at.publishedAt) : base().lt('published_at', at.publishedAt)).order('published_at', { ascending }).order('id', { ascending }).limit(size + 1),
        ]);
        if (same.error || beyond.error)
            return { items: [], nextCursor: null };
        return (0, paging_1.assemblePage)(toItems(same.data), toItems(beyond.data), size);
    };
    // A film series' other films (media-collections.ts), under the same search: whole numbers only reach the filter.
    // Usually one read; a read that fills its limit (a long series crowding the others out) is redone one series at a
    // time with room for a whole series, so the FILM picker always holds every film of it (as dedupe's readCopies does).
    const readSiblings = async (collections) => {
        const ids = collections.filter((id) => Number.isInteger(id) && id > 0).slice(0, MAX_COLLECTIONS);
        if (ids.length === 0)
            return [];
        const read = (query, cap) => query.order('published_at', { ascending: false }).order('id', { ascending: false }).limit(cap);
        const together = await read(base().in('collection_id', ids), ids.length * FILMS_PER_COLLECTION);
        if (together.error)
            throw new Error(READ_FAILED);
        if ((together.data ?? []).length < ids.length * FILMS_PER_COLLECTION)
            return toItems(together.data);
        const each = await Promise.all(ids.map((id) => read(base().eq('collection_id', id), MAX_FILMS_IN_SERIES)));
        if (each.some((result) => result.error))
            throw new Error(READ_FAILED);
        return each.flatMap((result) => toItems(result.data));
    };
    try {
        return await (0, media_collections_1.readMediaPage)(readRaw, readSiblings, cursor ?? null);
    }
    catch {
        return { items: [], nextCursor: null };
    }
}
/** A page holds at most 50 rows, so at most 50 collections; a film series rarely has more than a few dozen films. */
const MAX_COLLECTIONS = 50;
const FILMS_PER_COLLECTION = 40;
/** The film series' name inside TMDB's details (media-titles.ts `MediaDetails.collection`). */
const SERIES_NAME = 'details->collection->>name';
/** One series read on its own: TMDB's longest collections are far shorter, so this is every film of it. */
const MAX_FILMS_IN_SERIES = 500;
function listStreamRows(client, cursor, limit, search) {
    return (0, dedupe_1.readStreamPage)((at) => listItems(stream(client, search), at, limit, search.direction ?? 'desc'), async (keys) => {
        const safeKeys = keys.filter((key) => dedupe_1.DEDUPE_KEY_SHAPE.test(key));
        if (safeKeys.length === 0)
            return { siblings: [], rivals: [] };
        const [siblings, rivals] = await Promise.all([
            readCopies(stream(client, NO_SEARCH), safeKeys),
            search === NO_SEARCH ? null : readCopies(stream(client, search), safeKeys),
        ]);
        return { siblings, rivals: rivals ?? siblings };
    }, cursor ?? null);
}
/**
 * MEDIA's feed pool in one read (R1130-64 A, pool-read.ts): every stream row with its stored fingerprint, and every media
 * title, one read each, side by side. The rows are the ones `listItems` gives page after page: a page's sibling read finds
 * the rows whose stored `dedupe_key` is one of the page's shaped fingerprints, and with the whole stream in hand those are
 * already here. More than `max` of either: POOL_TOO_BIG, and the feed reads page by page.
 */
async function listPoolRows(client, max) {
    const cap = Math.max(1, Math.floor(max));
    const [stream, media] = await Promise.all([
        client.from(rows_1.WEB_ITEMS_TABLE).select(rows_1.WEB_ITEM_POOL_COLUMNS, { count: 'exact' }).order('published_at', { ascending: false }).order('id', { ascending: false }).limit(cap + 1),
        client.from(media_rows_1.WEB_MEDIA_TITLES_TABLE).select(media_rows_1.WEB_MEDIA_COLUMNS, { count: 'exact' }).order('published_at', { ascending: false }).order('id', { ascending: false }).limit(cap + 1),
    ]);
    if (stream.error)
        throw new Error(READ_FAILED);
    const rows = (stream.data ?? []);
    // Media titles are readable by signed-in people only (as listMedia): for anyone else, or on any failure, none.
    const mediaRows = media.error ? [] : (media.data ?? []);
    // The exact count says whether every row came: the server may answer fewer than asked (its own row cap), and a pool
    // cut short would be taken as whole. Fewer than the count, an unknown count or more than max: the pages, as before.
    const cut = (got, count) => count === null || count > got;
    if (rows.length > cap || mediaRows.length > cap || cut(rows.length, stream.count) || (!media.error && cut(mediaRows.length, media.count)))
        throw new Error(pool_read_1.POOL_TOO_BIG);
    const items = rows.map(rows_1.rowToItem);
    const keys = new Set(items.map((item) => (0, dedupe_1.dedupeKey)(item)).filter((key) => key !== null && dedupe_1.DEDUPE_KEY_SHAPE.test(key)));
    const siblings = items.filter((_, at) => rows[at].dedupe_key !== null && keys.has(rows[at].dedupe_key));
    const films = mediaRows.flatMap((row) => {
        const film = (0, media_rows_1.mediaRowToItem)(row);
        return film === null ? [] : [film];
    });
    return (0, pool_read_1.assemblePool)(items, siblings, films, cap);
}
/**
 * Every copy of these fingerprints, up to `COPIES_PER_KEY` each. Usually one read; but one read has one
 * limit, and a fingerprint with many copies could crowd another's out of it, so a read that fills its
 * limit is redone one fingerprint at a time (at most one read per item on the page, all at once). Every
 * page then sees a group the same way, which is what keeps each copy on exactly one row.
 */
async function readCopies(base, keys) {
    const read = (query, limit) => query.order('published_at', { ascending: false }).order('id', { ascending: false }).limit(limit);
    const toItems = (data) => (data ?? []).map(rows_1.rowToItem);
    const limit = keys.length * COPIES_PER_KEY;
    const together = await read(base().in('dedupe_key', keys), limit);
    if (together.error)
        throw new Error(READ_FAILED);
    if ((together.data ?? []).length < limit)
        return toItems(together.data);
    const each = await Promise.all(keys.map((key) => read(base().eq('dedupe_key', key), COPIES_PER_KEY)));
    if (each.some((result) => result.error))
        throw new Error(READ_FAILED);
    return each.flatMap((result) => toItems(result.data));
}
async function listItems(base, cursor, limit, direction = 'desc') {
    const size = (0, paging_1.clampLimit)(limit);
    const ascending = direction === 'asc';
    if (cursor == null) {
        const { data, error } = await base()
            .order('published_at', { ascending })
            .order('id', { ascending })
            .limit(size + 1);
        if (error)
            throw new Error(READ_FAILED);
        return (0, paging_1.assemblePage)([], (data ?? []).map(rows_1.rowToItem), size);
    }
    const at = (0, paging_1.decodeCursor)(cursor);
    if (!at)
        return { items: [], nextCursor: null };
    // Newest first: the rest of the cursor's moment (smaller ids), then older moments. Oldest first: the mirror image.
    const [same, older] = await Promise.all([
        (ascending ? base().eq('published_at', at.publishedAt).gt('id', at.id) : base().eq('published_at', at.publishedAt).lt('id', at.id))
            .order('id', { ascending })
            .limit(size + 1),
        (ascending ? base().gt('published_at', at.publishedAt) : base().lt('published_at', at.publishedAt))
            .order('published_at', { ascending })
            .order('id', { ascending })
            .limit(size + 1),
    ]);
    if (same.error || older.error)
        throw new Error(READ_FAILED);
    return (0, paging_1.assemblePage)((same.data ?? []).map(rows_1.rowToItem), (older.data ?? []).map(rows_1.rowToItem), size);
}
function createSupabaseWebRepository(getClient) {
    return {
        source: 'supabase',
        listItems({ cursor, limit }) {
            return listRows(getClient, cursor, limit, NO_SEARCH);
        },
        listPool(max) {
            const client = getClient();
            if (!client)
                return Promise.reject(new Error(READ_FAILED));
            return listPoolRows(client, max);
        },
        async searchItems({ query, from, cursor, limit, anyWord, oldestFirst }) {
            const text = (0, search_1.searchText)(query);
            const authors = (0, search_1.authorList)(from);
            if (text === null && authors === null)
                return { items: [], nextCursor: null };
            return listRows(getClient, cursor, limit, { text, author: authors === null ? null : (0, search_1.authorPattern)(authors), ...(anyWord ? { anyWord: true } : {}), ...(oldestFirst ? { direction: 'asc' } : {}) });
        },
        async itemWords(ids) {
            const client = getClient();
            if (!client || ids.length === 0)
                return new Map();
            const { data, error } = await client
                .from('web_item_tags')
                .select(rows_1.WEB_ITEM_TAG_COLUMNS)
                .in('item_id', [...ids])
                .limit(ids.length);
            if (error)
                throw new Error(READ_FAILED);
            return new Map((data ?? []).map((row) => [row.item_id, row.words ?? []]));
        },
        async listSources() {
            const client = getClient();
            if (!client)
                throw new Error(READ_FAILED);
            const { data, error } = await client
                .from(rows_1.WEB_SOURCES_TABLE)
                .select(rows_1.WEB_SOURCE_COLUMNS)
                .order('label', { ascending: true })
                .limit(MAX_SOURCES);
            if (error)
                throw new Error(READ_FAILED);
            return (data ?? []).map(rows_1.rowToSource);
        },
        async getItem(id) {
            const client = getClient();
            if (!client)
                throw new Error(READ_FAILED);
            // Row Level Security hides a disabled row, so a hidden item reads as no row: gone, like a deleted one.
            const { data, error } = await client.from(rows_1.WEB_ITEMS_TABLE).select(rows_1.WEB_ITEM_COLUMNS).eq('id', id).limit(1);
            if (error)
                throw new Error(READ_FAILED);
            const row = (data ?? [])[0];
            return row === undefined ? null : (0, rows_1.rowToItem)(row);
        },
        async mediaTitles(ids) {
            const client = getClient();
            if (!client)
                throw new Error(READ_FAILED);
            if (ids.length === 0)
                return [];
            const { data, error } = await client.from(media_rows_1.WEB_MEDIA_TITLES_TABLE).select(media_rows_1.WEB_MEDIA_COLUMNS).in('id', [...ids]);
            if (error)
                throw new Error(READ_FAILED);
            return (data ?? []).flatMap((row) => {
                const item = (0, media_rows_1.mediaRowToItem)(row);
                return item === null ? [] : [item];
            });
        },
        async getItemByExternal(platform, externalId) {
            const client = getClient();
            if (!client)
                throw new Error(READ_FAILED);
            const { data, error } = await client.from(rows_1.WEB_ITEMS_TABLE).select(rows_1.WEB_ITEM_COLUMNS).eq('platform', platform).eq('external_id', externalId).limit(1);
            if (error)
                throw new Error(READ_FAILED);
            const row = (data ?? [])[0];
            return row === undefined ? null : (0, rows_1.rowToItem)(row);
        },
    };
}
let instance = null;
function getSupabaseWebRepository() {
    instance ?? (instance = createSupabaseWebRepository(client_1.getSupabaseBrowserClient));
    return instance;
}
