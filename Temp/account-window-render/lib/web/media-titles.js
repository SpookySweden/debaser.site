"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MAX_TMDB_EPISODES = exports.MEDIA_ID_PREFIX = exports.TMDB_POSTER_FILE = exports.TMDB_POSTER_SIZE = exports.TMDB_IMAGE_HOST = exports.MAX_LIST_ENTRIES = exports.KEYWORD_MAX_LENGTH = exports.DECIDING_KEYWORD = exports.KEYWORDS_MAX = exports.SHOW_TYPE_MAX = void 0;
exports.serverPicture = serverPicture;
exports.mediaKey = mediaKey;
exports.readEntry = readEntry;
exports.parseList = parseList;
exports.groupTitles = groupTitles;
exports.posterUrl = posterUrl;
exports.withTmdbEpisodes = withTmdbEpisodes;
exports.titleToItem = titleToItem;
exports.copyHolds = copyHolds;
exports.mediaPlayUrl = mediaPlayUrl;
exports.heldEpisodes = heldEpisodes;
const media_servers_1 = require("./media-servers");
const sanitise_1 = require("./sanitise");
const urls_1 = require("./urls");
exports.SHOW_TYPE_MAX = 40;
/** Kept small: the saved details have a size limit in the database. */
exports.KEYWORDS_MAX = 30;
/** The keywords UP NEXT's rule reads: kept first, so the cut above never loses one. */
exports.DECIDING_KEYWORD = /^(sitcom|anthology( series)?|game[ -]?show)$/i;
exports.KEYWORD_MAX_LENGTH = 50;
/** A list may hold a whole library; the reader stops here (a show is one entry per episode). */
exports.MAX_LIST_ENTRIES = 20000;
const MAX_TMDB_ID = 999999999;
const MAX_SEASON = 999;
const MAX_EPISODE = 9999;
/** TMDB's poster sizes are fixed; the stream asks for one. */
exports.TMDB_IMAGE_HOST = 'image.tmdb.org';
exports.TMDB_POSTER_SIZE = 'w342';
exports.TMDB_POSTER_FILE = /^\/[A-Za-z0-9]{8,64}\.(?:jpg|jpeg|png|webp)$/;
/** A picture path on a server: plain characters, no `..`, no query (the host check is separate). */
const SERVER_PICTURE_PATH = /^\/(?!.*\.\.)[A-Za-z0-9._~/-]{1,300}$/;
/** Every media item id starts with this: `media:tmdb-movie-157336`, `media:server_1-abc`. */
exports.MEDIA_ID_PREFIX = 'media:';
/** A whole number from a number or a digits-only string, within bounds; anything else is undefined. */
function wholeNumber(value, min, max) {
    const n = typeof value === 'number' ? value : typeof value === 'string' && /^\s*\d{1,10}\s*$/.test(value) ? Number(value) : NaN;
    return Number.isInteger(n) && n >= min && n <= max ? n : undefined;
}
function readType(value) {
    const word = typeof value === 'string' ? value.trim().toLowerCase() : '';
    if (word === 'movie' || word === 'film')
        return 'movie';
    if (word === 'tv' || word === 'show' || word === 'series' || word === 'episode')
        return 'tv';
    return 'other';
}
/** A server's picture address, kept only on that server's own host (the podcast-style exception). */
function serverPicture(value, server) {
    // `..` is refused as written: the address reader would tidy it away, but a list writing one is not to be trusted.
    if (!(0, urls_1.isAllowedUrl)(value, [(0, media_servers_1.serverHost)(server)]) || value.includes('..'))
        return undefined;
    const url = new URL(value);
    return url.search === '' && url.hash === '' && url.port === '' && SERVER_PICTURE_PATH.test(url.pathname) ? url.toString() : undefined;
}
/** The title an entry belongs to: one key across servers for a TMDB number, one server's own id otherwise. */
function mediaKey(server, type, tmdbId, localId) {
    if (tmdbId !== undefined && type !== 'other')
        return `tmdb-${type}-${tmdbId}`;
    if (localId !== undefined)
        return `${server}-${localId}`;
    return null;
}
/** One entry of a list file, or null when it is unusable (no title, a show with no season and episode...). */
function readEntry(raw, server, notAfter) {
    if (typeof raw !== 'object' || raw === null || Array.isArray(raw))
        return null;
    const doc = raw;
    const title = (0, sanitise_1.sanitiseText)(doc.title, 300);
    if (title.length === 0)
        return null;
    const type = readType(doc.type);
    const tmdbId = wholeNumber(doc.tmdb_id, 1, MAX_TMDB_ID);
    const localId = (0, urls_1.isSafeIdentifier)(doc.id, 100) ? doc.id : undefined;
    const season = wholeNumber(doc.season, 0, MAX_SEASON);
    const episode = wholeNumber(doc.episode, 0, MAX_EPISODE);
    // An episode needs both numbers: the pickers and the player are built from them. A show with neither (and a TMDB
    // number) is the whole show, for the server's whole-series player; one number without the other is unusable.
    const wholeSeries = type === 'tv' && season === undefined && episode === undefined && tmdbId !== undefined;
    if (type === 'tv' && !wholeSeries && (season === undefined || episode === undefined))
        return null;
    const key = mediaKey(server, type, tmdbId, localId);
    if (key === null)
        return null;
    const entry = { server, key, type, title };
    if (tmdbId !== undefined && type !== 'other')
        entry.tmdbId = tmdbId;
    if (localId !== undefined)
        entry.localId = localId;
    const creator = (0, sanitise_1.sanitiseText)(doc.creator, 200);
    if (creator)
        entry.creator = creator;
    const description = (0, sanitise_1.sanitiseText)(doc.description, 1000);
    if (description)
        entry.description = description;
    const date = (0, sanitise_1.plausibleIsoDate)(doc.date, notAfter);
    if (date)
        entry.date = date;
    const duration = wholeNumber(doc.duration, 1, 100 * 3600);
    if (duration !== undefined)
        entry.durationSeconds = duration;
    const thumbnail = serverPicture(doc.thumbnail, (0, media_servers_1.mediaServer)(server));
    if (thumbnail)
        entry.thumbnailUrl = thumbnail;
    if (wholeSeries)
        entry.wholeSeries = true;
    else if (type === 'tv') {
        entry.season = season;
        entry.episode = episode;
    }
    return entry;
}
/** A whole list file. Anything that is not an array of entries reads as nothing, never as an error page. */
function parseList(body, server, notAfter) {
    if (!Array.isArray(body))
        return [];
    return body.slice(0, exports.MAX_LIST_ENTRIES).flatMap((raw) => {
        const entry = readEntry(raw, server, notAfter);
        return entry === null ? [] : [entry];
    });
}
const byPair = (a, b) => a[0] - b[0] || a[1] - b[1];
/**
 * Every server's entries folded into titles (spec decision 2): one title per TMDB number (a show: all its
 * episodes), whichever servers hold it; a title with no TMDB number only ever within its own server. A title's
 * words come from the first server, in MEDIA_SERVERS order, that lists it; each copy keeps its own episodes.
 */
function groupTitles(entries) {
    const order = (server) => media_servers_1.MEDIA_SERVERS.findIndex((candidate) => candidate.id === server);
    const sorted = [...entries].sort((a, b) => order(a.server) - order(b.server));
    const titles = new Map();
    const episodes = new Map();
    for (const entry of sorted) {
        let title = titles.get(entry.key);
        if (title === undefined) {
            title = { id: `${exports.MEDIA_ID_PREFIX}${entry.key}`, key: entry.key, type: entry.type, title: entry.title, copies: [] };
            if (entry.tmdbId !== undefined)
                title.tmdbId = entry.tmdbId;
            for (const field of ['creator', 'description', 'date', 'durationSeconds', 'thumbnailUrl']) {
                if (entry[field] !== undefined)
                    title[field] = entry[field];
            }
            titles.set(entry.key, title);
            episodes.set(entry.key, new Map());
        }
        if (!title.copies.some((copy) => copy.server === entry.server)) {
            title.copies.push(entry.localId === undefined ? { server: entry.server } : { server: entry.server, localId: entry.localId });
        }
        if (entry.wholeSeries)
            title.copies.find((copy) => copy.server === entry.server).series = true;
        if (entry.type === 'tv' && entry.season !== undefined && entry.episode !== undefined) {
            const held = episodes.get(entry.key);
            const set = held.get(entry.server) ?? new Set();
            set.add(`${entry.season}:${entry.episode}`);
            held.set(entry.server, set);
        }
    }
    for (const title of titles.values()) {
        if (title.type !== 'tv')
            continue;
        const held = episodes.get(title.key);
        for (const copy of title.copies) {
            copy.episodes = [...(held.get(copy.server) ?? [])].map((pair) => pair.split(':').map(Number)).sort(byPair);
        }
    }
    return [...titles.values()];
}
/** TMDB's poster on TMDB's own image host, or undefined when the file name is not one TMDB writes. */
function posterUrl(posterPath) {
    return posterPath !== undefined && exports.TMDB_POSTER_FILE.test(posterPath) ? `https://${exports.TMDB_IMAGE_HOST}/t/p/${exports.TMDB_POSTER_SIZE}${posterPath}` : undefined;
}
/** The most episodes a whole-show copy is given from TMDB's season list (a long soap stays a sane size). */
exports.MAX_TMDB_EPISODES = 3000;
/**
 * A show's copies with TMDB's episodes filled in for every copy its list names as the whole show (an entry with no
 * season and episode): the server says it holds the show, so each season and episode TMDB lists is offered on it
 * (Luke, 2026-11-02: a friend's series on TMDB showed only season 1 episode 1). Specials (season 0) are left out.
 * A copy whose list names its episodes keeps exactly those. New copies; the ones passed in are not changed.
 */
function withTmdbEpisodes(copies, details) {
    const all = [];
    for (const { season, episodes } of details?.seasons ?? []) {
        if (season < 1)
            continue;
        for (let episode = 1; episode <= episodes && all.length < exports.MAX_TMDB_EPISODES; episode += 1)
            all.push([season, episode]);
    }
    if (all.length === 0)
        return copies.map((copy) => ({ ...copy }));
    return copies.map((copy) => {
        if (copy.series !== true)
            return { ...copy };
        const held = new Set((copy.episodes ?? []).map(([season, episode]) => `${season}:${episode}`));
        const extra = all.filter(([season, episode]) => !held.has(`${season}:${episode}`));
        return { ...copy, episodes: [...(copy.episodes ?? []), ...extra].sort(byPair) };
    });
}
/**
 * A title as a stream row. TMDB's details, where it has them, win over the list's words; the list's own
 * fields fill in for a title TMDB does not know (spec decision 6). `publishedAt` is when the title first
 * appeared on a server, so it sits in the stream by arrival, not by release date (a 1968 film added today is new).
 */
function titleToItem(title, times, details) {
    const first = title.copies[0]?.server ?? media_servers_1.MEDIA_SERVERS[0].id;
    const server = (0, media_servers_1.mediaServer)(first);
    const runtime = details?.runtimeMinutes;
    const item = {
        id: title.id,
        platform: first,
        externalId: title.key,
        kind: 'video',
        // No page of its own: the row draws no link (hosts.ts: pagePath NEVER); its players are per server.
        url: server.base,
        canonicalUrl: server.base,
        title: details?.title || title.title,
        publishedAt: times.publishedAt,
        fetchedAt: times.fetchedAt,
        media: details === undefined
            ? { type: title.type, copies: title.copies }
            : { type: title.type, copies: title.type === 'tv' ? withTmdbEpisodes(title.copies, details) : title.copies, details },
    };
    if (title.tmdbId !== undefined)
        item.media.tmdbId = title.tmdbId;
    if (title.creator)
        item.creator = title.creator;
    const description = details?.overview || title.description;
    if (description)
        item.description = description;
    const thumbnail = posterUrl(details?.posterPath) ?? title.thumbnailUrl;
    if (thumbnail)
        item.thumbnailUrl = thumbnail;
    const seconds = runtime !== undefined ? runtime * 60 : title.durationSeconds;
    if (seconds !== undefined)
        item.durationSeconds = seconds;
    if (details?.language)
        item.language = details.language;
    return item;
}
/**
 * Whether this server's copy holds what is asked for: a film, any copy; an episode, that very episode; the whole
 * show, a copy its list calls whole or that holds any episode of it (the server's series player shows what it has).
 */
function copyHolds(copy, choice) {
    if (choice.whole)
        return copy.series === true || (copy.episodes ?? []).length > 0;
    if (choice.season === undefined || choice.episode === undefined)
        return true;
    return (copy.episodes ?? []).some(([season, episode]) => season === choice.season && episode === choice.episode);
}
/**
 * The address of one server's player for this title, built from the server's `play` pattern (media-servers.ts)
 * with checked numbers and ids only, and held to the server's own host. Null when that server cannot play it
 * (no copy, not that episode, no whole-series player, no pattern for a video with no TMDB number).
 */
function mediaPlayUrl(server, media, choice = {}) {
    const copy = media.copies.find((candidate) => candidate.server === server.id);
    if (copy === undefined || !copyHolds(copy, media.type === 'tv' ? choice : {}))
        return null;
    let path;
    const fill = {};
    if (media.type === 'movie' && media.tmdbId !== undefined) {
        path = server.play.movie;
        fill.tmdb = String(media.tmdbId);
    }
    else if (media.type === 'tv' && media.tmdbId !== undefined && choice.whole) {
        path = server.play.series;
        fill.tmdb = String(media.tmdbId);
    }
    else if (media.type === 'tv' && media.tmdbId !== undefined && choice.season !== undefined && choice.episode !== undefined) {
        path = server.play.tv;
        fill.tmdb = String(media.tmdbId);
        fill.season = String(choice.season);
        fill.episode = String(choice.episode);
    }
    else if (copy.localId !== undefined && (0, urls_1.isSafeIdentifier)(copy.localId, 100)) {
        path = server.play.other;
        fill.id = copy.localId;
    }
    if (path === undefined)
        return null;
    const filled = path.replace(/\{(tmdb|season|episode|id)\}/g, (_whole, name) => encodeURIComponent(fill[name] ?? ''));
    if (/\{|\}/.test(filled) || Object.values(fill).some((value) => value === ''))
        return null;
    let url;
    try {
        url = new URL(filled, server.base);
    }
    catch {
        return null;
    }
    return url.protocol === 'https:' && url.hostname === (0, media_servers_1.serverHost)(server) && url.port === '' ? url.toString() : null;
}
/** Every season with the episodes any server holds, for the pickers. */
function heldEpisodes(media) {
    const seasons = new Map();
    for (const copy of media.copies) {
        for (const [season, episode] of copy.episodes ?? []) {
            const set = seasons.get(season) ?? new Set();
            set.add(episode);
            seasons.set(season, set);
        }
    }
    return new Map([...seasons.entries()].sort((a, b) => a[0] - b[0]).map(([season, set]) => [season, [...set].sort((a, b) => a - b)]));
}
