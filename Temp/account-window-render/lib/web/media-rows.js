"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.WEB_MEDIA_COLUMNS = exports.WEB_MEDIA_TITLES_TABLE = void 0;
exports.readDetails = readDetails;
exports.mediaRowToItem = mediaRowToItem;
const media_servers_1 = require("./media-servers");
const media_titles_1 = require("./media-titles");
const rows_1 = require("./rows");
const language_1 = require("./language");
const urls_1 = require("./urls");
/**
 * The `web_media_titles` / `web_media_copies` rows (supabase/migrations/*_web_media.sql) and their mapping to a
 * stream row. Client-safe: the Supabase repository reads with it in the browser. Signed-in readers only: Row
 * Level Security returns nothing to a visitor.
 *
 * Every value is checked again on the way in, as the stream's own rows are: a copy on a server no longer in
 * media-servers.ts is dropped (and a title with no copy left is no row), episodes must be pairs of whole
 * numbers, and TMDB's details must have the shape the update writes. The column list is the whole of what is
 * ever selected: no rating, vote count or popularity exists to select.
 */
exports.WEB_MEDIA_TITLES_TABLE = 'web_media_titles';
exports.WEB_MEDIA_COLUMNS = 'id, media_type, tmdb_id, title, creator, description, thumbnail_url, duration_seconds, released_at, details, collection_id, published_at, fetched_at, web_media_copies!inner(server, local_id, episodes)';
const MEDIA_ID = /^media:([A-Za-z0-9][A-Za-z0-9._-]{0,199})$/;
const TYPES = ['movie', 'tv', 'other'];
const isWhole = (value, min, max) => typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max;
const text = (value, max) => (typeof value === 'string' && value.length > 0 ? value.slice(0, max) : undefined);
function readEpisodes(value) {
    if (!Array.isArray(value))
        return undefined;
    return value.flatMap((pair) => Array.isArray(pair) && pair.length === 2 && isWhole(pair[0], 0, 999) && isWhole(pair[1], 0, 9999) ? [[pair[0], pair[1]]] : []);
}
/** TMDB's details as the update saved them, or undefined when the shape is not that. */
function readDetails(value) {
    if (typeof value !== 'object' || value === null || Array.isArray(value))
        return undefined;
    const d = value;
    const title = text(d.title, 300);
    if (title === undefined)
        return undefined;
    const details = {
        title,
        genres: (Array.isArray(d.genres) ? d.genres : []).flatMap((genre) => (typeof genre === 'string' && genre.length > 0 ? [genre.slice(0, 40)] : [])).slice(0, 6),
    };
    if (typeof d.date === 'string' && /^\d{4}(-\d{2}-\d{2})?$/.test(d.date))
        details.date = d.date;
    const overview = text(d.overview, 1000);
    if (overview)
        details.overview = overview;
    if (typeof d.posterPath === 'string')
        details.posterPath = d.posterPath;
    const language = (0, language_1.normaliseLanguage)(d.language);
    if (language)
        details.language = language;
    if (isWhole(d.runtimeMinutes, 1, 6000))
        details.runtimeMinutes = d.runtimeMinutes;
    const showType = text(d.showType, media_titles_1.SHOW_TYPE_MAX);
    if (showType)
        details.showType = showType;
    if (Array.isArray(d.keywords)) {
        const keywords = d.keywords.flatMap((keyword) => text(keyword, media_titles_1.KEYWORD_MAX_LENGTH) ?? []).slice(0, media_titles_1.KEYWORDS_MAX);
        if (keywords.length > 0)
            details.keywords = keywords;
    }
    if (isWhole(d.lastEpisodeMinutes, 1, 6000))
        details.lastEpisodeMinutes = d.lastEpisodeMinutes;
    const c = typeof d.collection === 'object' && d.collection !== null ? d.collection : null;
    const cName = c ? text(c.name, 300) : undefined;
    if (c && isWhole(c.id, 1, 999999999) && cName) {
        details.collection = { id: c.id, name: cName };
        if (typeof c.posterPath === 'string')
            details.collection.posterPath = c.posterPath;
    }
    if (Array.isArray(d.seasons)) {
        details.seasons = d.seasons.flatMap((season) => {
            const s = season;
            return isWhole(s?.season, 0, 999) && isWhole(s?.episodes, 0, 9999) ? [{ season: s.season, episodes: s.episodes }] : [];
        });
    }
    return details;
}
/** One stream row, or null when nothing playable is left (no copy on a listed server) or the row is malformed. */
function mediaRowToItem(row) {
    const key = MEDIA_ID.exec(row.id)?.[1];
    const title = text(row.title, 300);
    if (key === undefined || title === undefined)
        return null;
    const type = TYPES.includes(row.media_type) ? row.media_type : 'other';
    const order = (server) => media_servers_1.MEDIA_SERVERS.findIndex((candidate) => candidate.id === server);
    const copies = (row.web_media_copies ?? [])
        .filter((copy) => (0, media_servers_1.isMediaServerId)(copy.server))
        .sort((a, b) => order(a.server) - order(b.server))
        .map((copy) => {
        const out = { server: copy.server };
        if ((0, urls_1.isSafeIdentifier)(copy.local_id, 100))
            out.localId = copy.local_id;
        if (type === 'tv') {
            out.episodes = readEpisodes(copy.episodes) ?? [];
            // A show's copy with no episodes can only come from a whole-show entry in the list (media-titles.ts).
            if (out.episodes.length === 0)
                out.series = true;
        }
        return out;
    });
    if (copies.length === 0)
        return null;
    const media = { id: row.id, key, type, title, copies };
    if (isWhole(row.tmdb_id, 1, 999999999))
        media.tmdbId = row.tmdb_id;
    const creator = text(row.creator, 200);
    if (creator)
        media.creator = creator;
    const description = text(row.description, 1000);
    if (description)
        media.description = description;
    if (isWhole(row.duration_seconds, 1, 360000))
        media.durationSeconds = row.duration_seconds;
    // A list's own picture: the page checks it again against the server's host (row-addresses.ts) before drawing.
    const thumbnail = text(row.thumbnail_url, 600);
    if (thumbnail)
        media.thumbnailUrl = thumbnail;
    return (0, media_titles_1.titleToItem)(media, { publishedAt: (0, rows_1.canonicalIso)(row.published_at), fetchedAt: (0, rows_1.canonicalIso)(row.fetched_at) }, readDetails(row.details));
}
