"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.KINO_SOURCES_MAX = exports.KINO_PAGE_PATH = exports.KINO_PAGE_HOST = void 0;
exports.kinoItem = kinoItem;
exports.seasonsLine = seasonsLine;
exports.kinoTitleKey = kinoTitleKey;
exports.parseKinoTitleKey = parseKinoTitleKey;
exports.freeCopyEmbed = freeCopyEmbed;
const media_titles_1 = require("./media-titles");
/**
 * KINO (Luke, 2026-11-02): the /web SOURCE that asks TMDB alone, a finder for films and shows. Pure and client-safe;
 * the search itself is the server-only provider (search/providers/kino.ts). `scripts/check-web-kino.cjs` holds it.
 *
 * A KINO row is TMDB's details only: title, year, overview, poster (hotlinked from TMDB's image host), runtime,
 * genres and a show's seasons with their episode counts, plus a link out to the title's TMDB page. It has no player:
 * a title one of the media servers holds plays from that server's own row, which takes this row's place when the
 * stream has it (the same id, live-merge.ts). Never a rating, vote count or popularity.
 */
exports.KINO_PAGE_HOST = 'www.themoviedb.org';
exports.KINO_PAGE_PATH = /^\/(?:movie|tv)\/[1-9][0-9]{0,9}$/;
/** A TMDB hit (and its details, where read) as a KINO row. Its id is the media-server title's id, on purpose. */
function kinoItem(hit, details, fetchedAt) {
    const key = `tmdb-${hit.type}-${hit.tmdbId}`;
    const page = `https://${exports.KINO_PAGE_HOST}/${hit.type}/${hit.tmdbId}`;
    const date = details?.date ?? hit.date;
    const shown = details ?? { title: hit.title, genres: [], ...(hit.date ? { date: hit.date } : {}), ...(hit.posterPath ? { posterPath: hit.posterPath } : {}) };
    const item = {
        id: `${media_titles_1.MEDIA_ID_PREFIX}${key}`,
        platform: 'kino',
        externalId: key,
        kind: 'video',
        url: page,
        canonicalUrl: page,
        title: shown.title || hit.title,
        // In release order with everything else (newest first); a title with no date, as found.
        publishedAt: date ? new Date(`${date.length === 4 ? `${date}-01-01` : date}T00:00:00.000Z`).toISOString() : fetchedAt,
        fetchedAt,
        media: { type: hit.type, tmdbId: hit.tmdbId, copies: [], details: shown },
    };
    if (shown.overview)
        item.description = shown.overview;
    const language = hit.language ?? details?.language;
    if (language)
        item.language = language;
    const thumbnail = (0, media_titles_1.posterUrl)(shown.posterPath ?? hit.posterPath);
    if (thumbnail)
        item.thumbnailUrl = thumbnail;
    if (shown.runtimeMinutes !== undefined)
        item.durationSeconds = shown.runtimeMinutes * 60;
    if (shown.genres.length > 0)
        item.tags = shown.genres.map((genre) => genre.toLowerCase());
    return item;
}
/** A show's seasons in words: `3 SEASONS · 30 EPISODES`, specials (season 0) not counted; null for a film or unknown. */
function seasonsLine(details) {
    const seasons = (details?.seasons ?? []).filter((season) => season.season >= 1);
    if (seasons.length === 0)
        return null;
    const episodes = seasons.reduce((sum, season) => sum + season.episodes, 0);
    return `${seasons.length} SEASON${seasons.length === 1 ? '' : 'S'} · ${episodes} EPISODE${episodes === 1 ? '' : 'S'}`;
}
exports.KINO_SOURCES_MAX = 20;
const TITLE_KEY = /^(movie|tv)-([1-9][0-9]{0,8})$/;
function kinoTitleKey(title) {
    return `${title.type}-${title.tmdbId}`;
}
function parseKinoTitleKey(value) {
    const match = TITLE_KEY.exec(value);
    return match ? { type: match[1], tmdbId: Number(match[2]) } : null;
}
/** A free copy's player address, unchecked: `officialEmbedUrl` checks it before anything is framed. */
function freeCopyEmbed(copy) {
    return copy.platform === 'youtube' ? `https://www.youtube-nocookie.com/embed/${copy.id}` : `https://archive.org/embed/${copy.id}`;
}
