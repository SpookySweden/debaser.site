"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PASTE_INSTEAD = exports.MAX_IMPORT_SONGS = void 0;
exports.pageLinkOf = pageLinkOf;
exports.clean = clean;
exports.clockToSeconds = clockToSeconds;
exports.splitArtists = splitArtists;
exports.songFromLine = songFromLine;
exports.readLines = readLines;
exports.importRead = importRead;
exports.parseDelimited = parseDelimited;
exports.readTable = readTable;
exports.readImport = readImport;
exports.songFromVideoTitle = songFromVideoTitle;
const series_1 = require("../watch/series");
const library_1 = require("../audio/library");
/**
 * What the IMPORT window was given, read (SPEC-downloads-playlists.md part 3, step 1): pasted lines ("Artist - Title",
 * one per line; also "Title by Artist", tab-separated columns, numbered lists and `.m3u` files), a CSV with a header row
 * (Exportify, TuneMyMusic, Soundiiz and the like; RFC 4180 quotes), or a YouTube / YouTube Music playlist link, which is
 * read by the series route (`/api/web/series?list=`), or a Spotify / Apple Music playlist or album link, which SERVER
 * reads from the platform's public page (`/api/playlists/read`, build 6). Pure and client-safe.
 */
/** The most songs one import takes; the rest are left off and the window says so. */
exports.MAX_IMPORT_SONGS = 500;
/** The longest title or artist kept from a line. */
const MAX_FIELD = 200;
const SPOTIFY_OR_APPLE = /^https?:\/\/(?:open\.spotify\.com|music\.apple\.com|spotify\.link|spotify\.app\.link)\//i;
/** Said wherever a Spotify or Apple Music page cannot be read: the way that always works. */
exports.PASTE_INSTEAD = 'PASTE THE SONGS INSTEAD (ONE A LINE: ARTIST - TITLE), OR UPLOAD A CSV (EXPORTIFY MAKES ONE FROM A SPOTIFY PLAYLIST).';
const SPOTIFY_ID = /^[A-Za-z0-9]{22}$/;
const APPLE_PLAYLIST_ID = /^pl\.[A-Za-z0-9-]{8,64}$/;
const APPLE_ALBUM_ID = /^\d{4,15}$/;
/**
 * A Spotify or Apple Music playlist or album link (or a `spotify:playlist:` address) as its parts, checked; null for
 * anything else. Only these parts reach the server, which builds the page's address from them.
 */
function pageLinkOf(text) {
    const uri = /^spotify:(playlist|album):([A-Za-z0-9]{22})$/.exec(text);
    if (uri)
        return { platform: 'spotify', what: uri[1], id: uri[2] };
    let url;
    try {
        url = new URL(text);
    }
    catch {
        return null;
    }
    if (url.protocol !== 'https:' && url.protocol !== 'http:')
        return null;
    const parts = url.pathname.split('/').filter(Boolean);
    if (url.hostname === 'open.spotify.com') {
        const rest = parts.filter((part, index) => !(index === 0 && /^intl-[a-z]{2}(?:-[a-z]{2})?$/i.test(part)) && part !== 'embed');
        if (rest.length === 2 && (rest[0] === 'playlist' || rest[0] === 'album') && SPOTIFY_ID.test(rest[1]))
            return { platform: 'spotify', what: rest[0], id: rest[1] };
        return null;
    }
    if (url.hostname === 'music.apple.com' || url.hostname === 'embed.music.apple.com') {
        const [storefront = '', what = '', ...tail] = parts;
        if (!/^[a-z]{2}$/i.test(storefront) || (what !== 'playlist' && what !== 'album'))
            return null;
        const id = tail[tail.length - 1] ?? '';
        if (tail.length < 1 || tail.length > 2)
            return null;
        if (what === 'playlist' ? APPLE_PLAYLIST_ID.test(id) : APPLE_ALBUM_ID.test(id))
            return { platform: 'apple', what: what, id, storefront: storefront.toLowerCase() };
    }
    return null;
}
/** A field as plain one-line text. */
function clean(value) {
    return value.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, MAX_FIELD).trim();
}
/** `3:45` or `1:02:03` as seconds, or undefined. */
function clockToSeconds(text) {
    const match = /^(?:(\d{1,2}):)?(\d{1,3}):(\d{2})$/.exec(text.trim());
    if (!match)
        return undefined;
    const seconds = Number(match[1] ?? 0) * 3600 + Number(match[2]) * 60 + Number(match[3]);
    return seconds > 0 ? seconds : undefined;
}
/** "A, B & C feat. D" as ["A", "B", "C", "D"]. */
function splitArtists(text) {
    return text
        .split(/\s*(?:;|,|&|\s\/\s|\sx\s|\s(?:feat\.?|ft\.?|featuring)\s)\s*/i)
        .map(clean)
        .filter((artist) => artist.length > 0)
        .slice(0, 8);
}
const TRAILING_CLOCK = /\s*[([]?\s*((?:\d{1,2}:)?\d{1,3}:\d{2})\s*[)\]]?\s*$/;
const LEADING_NUMBER = /^\d{1,4}[.)]\s+/;
const DASHES = /\s+[-–—]\s+/;
/** One pasted line as a song, or null when it has nothing to search by. */
function songFromLine(line, seconds) {
    let text = line.replace(LEADING_NUMBER, '').trim();
    let durationSeconds = seconds;
    const clock = TRAILING_CLOCK.exec(text);
    if (clock && clock.index > 0) {
        durationSeconds ?? (durationSeconds = clockToSeconds(clock[1]));
        text = text.slice(0, clock.index).trim();
    }
    if (text.includes('\t')) {
        // Copied from a spreadsheet or a music app: title, artist, album, length (iTunes' order).
        const [title = '', artist = '', album = '', time = ''] = text.split('\t').map(clean);
        if (!title)
            return null;
        const fromTime = clockToSeconds(time) ?? (/^\d{2,5}$/.test(time) ? Number(time) : undefined);
        return withOptional({ title, artists: splitArtists(artist) }, album, durationSeconds ?? fromTime);
    }
    const dash = DASHES.exec(text);
    if (dash) {
        const artist = clean(text.slice(0, dash.index));
        const title = clean(text.slice(dash.index + dash[0].length));
        if (title)
            return withOptional({ title, artists: splitArtists(artist) }, '', durationSeconds);
    }
    const by = /^(.+?)\s+by\s+(.+)$/i.exec(text);
    if (by) {
        const title = clean(by[1]);
        if (title)
            return withOptional({ title, artists: splitArtists(by[2]) }, '', durationSeconds);
    }
    const title = clean(text);
    return title ? withOptional({ title, artists: [] }, '', durationSeconds) : null;
}
function withOptional(song, album, durationSeconds) {
    const out = { ...song };
    if (album)
        out.album = album;
    if (durationSeconds !== undefined && Number.isFinite(durationSeconds) && durationSeconds > 0 && durationSeconds < 6 * 3600)
        out.durationSeconds = Math.round(durationSeconds);
    return out;
}
/** Pasted lines (or an `.m3u` file's text) read as songs. */
function readLines(text, name = '') {
    const songs = [];
    let dropped = 0;
    let listName = clean(name);
    let pendingSeconds;
    let pendingFromExtinf = false;
    for (const raw of text.replace(/^﻿/, '').split(/\r?\n/)) {
        const line = raw.trim();
        if (!line)
            continue;
        if (line.startsWith('#')) {
            const playlist = /^#PLAYLIST:(.+)$/i.exec(line);
            if (playlist && !listName)
                listName = clean(playlist[1]);
            const extinf = /^#EXTINF:(-?\d+)[^,]*,(.*)$/i.exec(line);
            if (extinf) {
                const seconds = Number(extinf[1]);
                const song = songFromLine(extinf[2], seconds > 0 ? seconds : undefined);
                if (song)
                    songs.push(song);
                else
                    dropped += 1;
                pendingFromExtinf = true;
            }
            continue;
        }
        // In an .m3u, the line after #EXTINF is the file's path: the song was already read from #EXTINF.
        if (pendingFromExtinf && /[\\/]|\.(?:mp3|m4a|flac|ogg|opus|wav|aac)$/i.test(line)) {
            pendingFromExtinf = false;
            continue;
        }
        pendingFromExtinf = false;
        const song = songFromLine(line, pendingSeconds);
        pendingSeconds = undefined;
        if (song)
            songs.push(song);
        else
            dropped += 1;
    }
    return importRead(listName, songs, dropped);
}
/** A list's name and songs as one read: the name tidied, the songs capped at `MAX_IMPORT_SONGS`. */
function importRead(name, songs, dropped) {
    return {
        name: (clean(name) || 'IMPORTED PLAYLIST').slice(0, library_1.MAX_PLAYLIST_NAME).trim(),
        songs: songs.slice(0, exports.MAX_IMPORT_SONGS),
        dropped,
        cut: songs.length > exports.MAX_IMPORT_SONGS,
    };
}
/** RFC 4180 records: quoted fields may hold the delimiter, newlines and doubled quotes. */
function parseDelimited(text, delimiter) {
    const rows = [];
    let row = [];
    let field = '';
    let quoted = false;
    for (let i = 0; i < text.length; i += 1) {
        const char = text[i];
        if (quoted) {
            if (char === '"') {
                if (text[i + 1] === '"') {
                    field += '"';
                    i += 1;
                }
                else
                    quoted = false;
            }
            else
                field += char;
            continue;
        }
        if (char === '"' && field.length === 0)
            quoted = true;
        else if (char === delimiter) {
            row.push(field);
            field = '';
        }
        else if (char === '\n' || char === '\r') {
            if (char === '\r' && text[i + 1] === '\n')
                i += 1;
            row.push(field);
            if (row.some((value) => value.trim().length > 0))
                rows.push(row);
            row = [];
            field = '';
        }
        else
            field += char;
    }
    row.push(field);
    if (row.some((value) => value.trim().length > 0))
        rows.push(row);
    return rows;
}
/** The delimiter of a table's first line: the most common of comma, semicolon and tab outside quotes. */
function delimiterOf(text) {
    const firstLine = text.split(/\r?\n/, 1)[0].replace(/"[^"]*"/g, '');
    const counts = [',', ';', '\t'].map((d) => [d, firstLine.split(d).length - 1]);
    return counts.sort((a, b) => b[1] - a[1])[0][1] > 0 ? counts[0][0] : ',';
}
const key = (header) => header.toLowerCase().replace(/[^a-z]/g, '');
const TITLE_KEYS = ['trackname', 'songname', 'title', 'name', 'track', 'song', 'tracktitle'];
const ARTIST_KEYS = ['artistnames', 'artistname', 'artists', 'artist', 'trackartist', 'performer'];
const ALBUM_KEYS = ['albumname', 'album', 'albumtitle'];
const DURATION_KEYS = ['durationms', 'duration', 'time', 'length', 'tracklength'];
const EXPLICIT_KEYS = ['explicit'];
const PLAYLIST_KEYS = ['playlistname', 'playlist'];
function column(headers, keys) {
    for (const wanted of keys) {
        const index = headers.indexOf(wanted);
        if (index >= 0)
            return index;
    }
    return -1;
}
/** A table's length field as seconds: Exportify's `Duration (ms)`, a clock, or plain seconds. */
function durationOf(value, header) {
    const text = value.trim();
    if (!text)
        return undefined;
    const clock = clockToSeconds(text);
    if (clock !== undefined)
        return clock;
    const number = Number(text);
    if (!Number.isFinite(number) || number <= 0)
        return undefined;
    return header === 'durationms' || number > 10000 ? number / 1000 : number;
}
/** A CSV (or tab- or semicolon-separated) file with a header row, read as songs. */
function readTable(text, fileName = '') {
    const body = text.replace(/^﻿/, '');
    const rows = parseDelimited(body, delimiterOf(body));
    if (rows.length === 0)
        return { words: 'THAT FILE IS EMPTY.' };
    const headers = rows[0].map(key);
    const title = column(headers, TITLE_KEYS);
    if (title < 0)
        return { words: 'NO TITLE COLUMN FOUND. THE FIRST LINE NEEDS HEADINGS, SUCH AS TRACK NAME AND ARTIST NAME.' };
    const artist = column(headers, ARTIST_KEYS);
    const album = column(headers, ALBUM_KEYS);
    const duration = column(headers, DURATION_KEYS);
    const explicit = column(headers, EXPLICIT_KEYS);
    const playlist = column(headers, PLAYLIST_KEYS);
    const songs = [];
    let dropped = 0;
    let listName = '';
    for (const row of rows.slice(1)) {
        const name = clean(row[title] ?? '');
        if (!name) {
            dropped += 1;
            continue;
        }
        if (!listName && playlist >= 0)
            listName = clean(row[playlist] ?? '');
        const song = withOptional({ title: name, artists: artist >= 0 ? splitArtists(row[artist] ?? '') : [] }, album >= 0 ? clean(row[album] ?? '') : '', duration >= 0 ? durationOf(row[duration] ?? '', headers[duration]) : undefined);
        const flag = explicit >= 0 ? (row[explicit] ?? '').trim().toLowerCase() : '';
        if (flag === 'true' || flag === 'false')
            song.explicit = flag === 'true';
        songs.push(song);
    }
    const fromFile = fileName.replace(/\.[a-z0-9]{1,5}$/i, '').replace(/[_]+/g, ' ');
    return importRead(listName || fromFile, songs, dropped);
}
/** What was pasted or dropped, read. `fileName` is set for an uploaded file. */
function readImport(text, fileName) {
    const trimmed = text.trim();
    if (!trimmed)
        return { kind: 'refused', words: 'NOTHING TO READ YET: PASTE A LINK OR SONGS, OR CHOOSE A FILE.' };
    if (fileName !== undefined) {
        if (/\.m3u8?$/i.test(fileName) || /^#EXTM3U/i.test(trimmed))
            return { kind: 'songs', read: readLines(trimmed, fileName.replace(/\.m3u8?$/i, '')) };
        if (/\.txt$/i.test(fileName))
            return { kind: 'songs', read: readLines(trimmed, fileName.replace(/\.txt$/i, '')) };
        const table = readTable(trimmed, fileName);
        return 'words' in table ? { kind: 'refused', words: table.words } : { kind: 'songs', read: table };
    }
    const single = !/\s/.test(trimmed);
    if (single && (SPOTIFY_OR_APPLE.test(trimmed) || trimmed.startsWith('spotify:'))) {
        const link = pageLinkOf(trimmed);
        if (link !== null)
            return { kind: 'page', link };
        if (/^https?:\/\/spotify\.(?:app\.)?link\//i.test(trimmed))
            return { kind: 'refused', words: `THAT IS A SHORT SPOTIFY LINK: OPEN IT, THEN COPY THE FULL OPEN.SPOTIFY.COM/PLAYLIST/... ADDRESS. OR ${exports.PASTE_INSTEAD}` };
        return { kind: 'refused', words: `ONLY A SPOTIFY OR APPLE MUSIC PLAYLIST OR ALBUM LINK CAN BE READ. OR ${exports.PASTE_INSTEAD}` };
    }
    if (single && /^https?:\/\//i.test(trimmed)) {
        const target = (0, series_1.seriesTargetOf)(trimmed);
        if (target?.source === 'youtube')
            return { kind: 'youtube', list: target.list };
        return { kind: 'refused', words: 'THAT LINK IS NOT A PLAYLIST THIS CAN READ. A YOUTUBE OR YOUTUBE MUSIC PLAYLIST LINK (PLAYLIST?LIST=...) WORKS.' };
    }
    return { kind: 'songs', read: readLines(trimmed) };
}
/**
 * A YouTube video title as a song ("Artist - Title (Official Video)" -> artist and title), for a YouTube playlist's
 * section heads. The video itself is the section's first pick.
 */
function songFromVideoTitle(title, seconds, channel = '') {
    const tidy = title.replace(/\s*[([](?:official|lyric|lyrics|audio|video|hd|hq|4k|visualizer|music video)[^)\]]*[)\]]/gi, '').trim();
    const song = songFromLine(tidy) ?? { title: clean(title) || 'UNTITLED', artists: [] };
    if (song.artists.length === 0 && channel)
        song.artists = [clean(channel.replace(/\s+-\s+topic$/i, '').replace(/vevo$/i, ''))].filter(Boolean);
    if (seconds !== null && seconds > 0)
        song.durationSeconds = Math.round(seconds);
    return song;
}
