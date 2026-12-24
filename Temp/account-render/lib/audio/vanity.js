"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UNKNOWN_ARTIST = void 0;
exports.placeOf = placeOf;
exports.topUploader = topUploader;
exports.vanitySongs = vanitySongs;
exports.byAlbum = byAlbum;
exports.byArtist = byArtist;
exports.bySongPlays = bySongPlays;
exports.playsLabel = playsLabel;
exports.albumPlaylistName = albumPlaylistName;
const library_1 = require("./library");
exports.UNKNOWN_ARTIST = 'UNKNOWN';
/** Where a song sits: its artist and album. `poster` is set for a board attachment. */
function placeOf(track, poster) {
    if (poster !== undefined)
        return { artist: poster.trim() || exports.UNKNOWN_ARTIST, album: null };
    const parts = (track.folderPath ?? '')
        .split('/')
        .map((part) => part.trim())
        .filter((part) => part.length > 0);
    if (parts.length === 0)
        return { artist: track.credit.trim() || exports.UNKNOWN_ARTIST, album: null };
    return { artist: parts[0], album: parts[1] ?? null };
}
/** Whoever filed most of these songs, or null when nobody did (files that came with the site). */
function topUploader(songs) {
    const counts = new Map();
    let best = null;
    for (const { uploaderId } of songs) {
        if (uploaderId === null)
            continue;
        const count = (counts.get(uploaderId) ?? 0) + 1;
        counts.set(uploaderId, count);
        if (best === null || count > (counts.get(best) ?? 0))
            best = uploaderId;
    }
    return best;
}
/**
 * Every song once: the archive's own record first, then board attachments the archive does not hold
 * (matched by file address). `uploaderOf` reads the account from a file's address.
 */
function vanitySongs(shelf, filed, counts, uploaderOf) {
    const seen = new Set();
    const songs = [];
    const add = (track, poster) => {
        if (seen.has(track.src))
            return;
        seen.add(track.src);
        songs.push({ track, ...placeOf(track, poster), uploaderId: uploaderOf(track.src), plays: counts.get(track.src) ?? 0 });
    };
    for (const track of shelf)
        add(track);
    for (const { track, poster } of filed)
        add(track, poster);
    return songs;
}
const byPlaysThenName = (a, b) => b.plays - a.plays || a.name.localeCompare(b.name);
const runningOrder = (a, b) => (a.track.trackNumber ?? Number.MAX_SAFE_INTEGER) - (b.track.trackNumber ?? Number.MAX_SAFE_INTEGER) ||
    a.track.title.localeCompare(b.track.title);
const sum = (songs) => songs.reduce((total, song) => total + song.plays, 0);
/** Artists keyed case-blind, so `hexham` and `HEXHAM` are one artist; the first spelling met is kept. */
const artistKey = (name) => name.toUpperCase();
/** Every album, most played first (then A to Z). */
function byAlbum(songs) {
    const albums = new Map();
    for (const song of songs) {
        if (song.album === null)
            continue;
        const key = `${artistKey(song.artist)}/${song.album.toUpperCase()}`;
        const album = albums.get(key) ?? { key, artist: song.artist, name: song.album, songs: [], plays: 0, uploaderId: null };
        album.songs.push(song);
        albums.set(key, album);
    }
    return [...albums.values()]
        .map((album) => ({ ...album, songs: [...album.songs].sort(runningOrder), plays: sum(album.songs), uploaderId: topUploader(album.songs) }))
        .sort(byPlaysThenName);
}
/** Every artist with their albums and singles, most played first (then A to Z). */
function byArtist(songs) {
    const artists = new Map();
    for (const song of songs) {
        const key = artistKey(song.artist);
        const artist = artists.get(key) ?? { name: song.artist, songs: [] };
        artist.songs.push(song);
        artists.set(key, artist);
    }
    return [...artists.entries()]
        .map(([key, artist]) => ({
        key,
        name: artist.name,
        albums: byAlbum(artist.songs),
        singles: artist.songs.filter((song) => song.album === null).sort(bySongPlays),
        plays: sum(artist.songs),
        uploaderId: topUploader(artist.songs),
        songCount: artist.songs.length,
    }))
        .sort(byPlaysThenName);
}
/** Songs most played first, then A to Z. */
function bySongPlays(a, b) {
    return b.plays - a.plays || a.track.title.localeCompare(b.track.title);
}
/** `214 PLAYS`, `1 PLAY`, or '' while nobody has listened (no zeros on screen). */
function playsLabel(plays) {
    if (plays <= 0)
        return '';
    return `${plays} PLAY${plays === 1 ? '' : 'S'}`;
}
/** The list SAVE AS PLAYLIST makes from an album: `ARTIST - ALBUM`, cut to fit a playlist name. */
function albumPlaylistName(artist, album) {
    const name = `${artist} - ${album}`;
    return name.length <= library_1.MAX_PLAYLIST_NAME ? name : name.slice(0, library_1.MAX_PLAYLIST_NAME).trimEnd();
}
