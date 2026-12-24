"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.WEB_SOURCE_COLUMNS = exports.WEB_ITEM_POOL_COLUMNS = exports.WEB_ITEM_COLUMNS = exports.WEB_ITEM_TAG_COLUMNS = exports.WEB_SOURCES_TABLE = exports.WEB_ITEMS_TABLE = void 0;
exports.canonicalIso = canonicalIso;
exports.rowToItem = rowToItem;
exports.itemToRow = itemToRow;
exports.rowToSource = rowToSource;
const dedupe_1 = require("./dedupe");
const language_1 = require("./language");
/**
 * The `web_items` / `web_sources` rows (supabase/migrations/*_web_items.sql) and their mapping to the WEB
 * types. Client-safe: the repository reads with it in the browser, the ingest route writes with it.
 *
 * The column lists are the whole of what is ever selected: metadata only, no engagement field
 * (`scripts/check-web-db.cjs` holds that line).
 */
exports.WEB_ITEMS_TABLE = 'web_items';
exports.WEB_SOURCES_TABLE = 'web_sources';
/** Claude's words for an item (`web_item_tags`): only ever orders a list. */
exports.WEB_ITEM_TAG_COLUMNS = 'item_id, words';
exports.WEB_ITEM_COLUMNS = 'id, platform, external_id, kind, url, canonical_url, title, creator, description, thumbnail_url, embed_url, license_url, duration_seconds, tags, published_at, fetched_at, language';
/** The stream's columns with its stored fingerprint: MEDIA's one pool read (R1130-64 A) finds each copy by it, as a page's sibling read does. */
exports.WEB_ITEM_POOL_COLUMNS = `${exports.WEB_ITEM_COLUMNS}, dedupe_key`;
exports.WEB_SOURCE_COLUMNS = 'id, platform, ref, label, enabled, last_checked_at, last_error';
const KINDS = ['audio', 'video', 'image', 'text', 'other'];
/** Postgres answers `2026-10-31T12:00:00+00:00`; the cursor and the page compare canonical ISO strings. */
function canonicalIso(value) {
    const time = Date.parse(value);
    return Number.isFinite(time) ? new Date(time).toISOString() : value;
}
function rowToItem(row) {
    const language = (0, language_1.normaliseLanguage)(row.language);
    return {
        id: row.id,
        platform: row.platform,
        externalId: row.external_id,
        kind: KINDS.includes(row.kind) ? row.kind : 'other',
        url: row.url,
        canonicalUrl: row.canonical_url,
        title: row.title,
        creator: row.creator ?? undefined,
        description: row.description ?? undefined,
        thumbnailUrl: row.thumbnail_url ?? undefined,
        embedUrl: row.embed_url ?? undefined,
        licenseUrl: row.license_url ?? undefined,
        durationSeconds: row.duration_seconds ?? undefined,
        tags: row.tags ?? undefined,
        publishedAt: canonicalIso(row.published_at),
        fetchedAt: canonicalIso(row.fetched_at),
        ...(language ? { language } : {}),
    };
}
/** For the ingest's upsert. `enabled` is left out on purpose, so a re-read never undoes a takedown. */
function itemToRow(item) {
    return {
        id: item.id,
        platform: item.platform,
        external_id: item.externalId,
        kind: item.kind,
        url: item.url,
        canonical_url: item.canonicalUrl,
        title: item.title,
        creator: item.creator ?? null,
        description: item.description ?? null,
        thumbnail_url: item.thumbnailUrl ?? null,
        embed_url: item.embedUrl ?? null,
        license_url: item.licenseUrl ?? null,
        duration_seconds: item.durationSeconds ?? null,
        tags: item.tags ?? null,
        published_at: item.publishedAt,
        fetched_at: item.fetchedAt,
        language: (0, language_1.normaliseLanguage)(item.language),
        dedupe_key: (0, dedupe_1.dedupeKey)(item),
    };
}
function rowToSource(row) {
    return {
        id: row.id,
        platform: row.platform,
        ref: row.ref,
        label: row.label,
        enabled: row.enabled,
        lastCheckedAt: row.last_checked_at ? canonicalIso(row.last_checked_at) : undefined,
        lastError: row.last_error ?? undefined,
    };
}
