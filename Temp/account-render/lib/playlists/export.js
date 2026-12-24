"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SONG_TITLE_MAX = exports.ZIP_MAX_SONGS = void 0;
exports.songTitle = songTitle;
exports.sourceOf = sourceOf;
exports.exportSongs = exportSongs;
exports.songAddress = songAddress;
exports.playlistFile = playlistFile;
exports.plainList = plainList;
exports.zipParts = zipParts;
exports.zipAsk = zipAsk;
exports.songFileName = songFileName;
exports.zipPlaylistFile = zipPlaylistFile;
exports.missingText = missingText;
const links_1 = require("../watch/links");
const music_rooms_1 = require("../watch/music-rooms");
const web_audio_1 = require("../web/web-audio");
/**
 * 50 songs a zip: fetched one at a time on SERVER, a song is about 5 to 15 seconds and 3 to 10 MB as it comes (M4A, no
 * re-encoding), so a full zip is about 5 to 12 minutes and well under 1 GB: inside the server's 30-minute job limit and
 * its 20 GB folder, and one press can't hold the downloader for an hour. A longer list is zipped in parts.
 */
exports.ZIP_MAX_SONGS = 50;
exports.SONG_TITLE_MAX = 200;
const tidy = (text) => text.replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim();
/** A song's title as the file and the list show it: "Artist - Title", the original's when it was imported. */
function songTitle(item, link) {
    const from = item.from;
    const said = from ? (tidy(from.artist) ? `${tidy(from.artist)} - ${tidy(from.title)}` : tidy(from.title)) : tidy(link?.title ?? '');
    return (said || 'UNTITLED').slice(0, exports.SONG_TITLE_MAX);
}
/** Where a stored link's sound comes from. */
function sourceOf(link) {
    const id = (0, links_1.youtubeIdOf)(link);
    if (id !== null)
        return { kind: 'youtube', id };
    if (link.kind === 'audio') {
        const web = (0, web_audio_1.parseWebAudioSrc)(link.url);
        if (web !== null)
            return { kind: 'web', platform: web.platform, externalId: web.externalId, index: web.index };
        return { kind: 'site', url: link.url };
    }
    return { kind: 'link', url: link.url };
}
/**
 * The playlist's songs in order. A song only on the shelf (a list made by hand) is found by `trackById`, as the queue's
 * playlists find it; a FILES item or a song the shelf no longer holds is left out.
 */
function exportSongs(list, trackById) {
    return list.items.flatMap((item) => {
        if (item.link !== undefined)
            return [{ title: songTitle(item, item.link), source: sourceOf(item.link) }];
        if (item.trackId.startsWith(music_rooms_1.FILE_ITEM))
            return [];
        const track = trackById(item.trackId);
        if (track === undefined)
            return [];
        const title = track.credit && tidy(track.credit) ? `${tidy(track.credit)} - ${tidy(track.title)}` : tidy(track.title);
        const link = { url: track.src, kind: 'audio', title };
        return [{ title: songTitle(item, link), source: sourceOf(link) }];
    });
}
/** A song's address for a player: the platform's own page, or the site's own address for a MEDIA file. */
function songAddress(source, origin) {
    if (source.kind === 'youtube')
        return (0, links_1.youtubeWatchUrl)(source.id);
    if (source.kind === 'web')
        return `${origin}${(0, web_audio_1.webAudioFilePath)(source.platform, source.externalId, source.index)}`;
    return source.url.startsWith('/') ? `${origin}${source.url}` : source.url;
}
/** The `.m3u8`: the list's name, then each song's title and address. Lengths aren't kept, so each says -1 (unknown). */
function playlistFile(name, songs, origin) {
    const lines = ['#EXTM3U', `#PLAYLIST:${tidy(name)}`];
    for (const song of songs)
        lines.push(`#EXTINF:-1,${tidy(song.title)}`, songAddress(song.source, origin));
    return `${lines.join('\n')}\n`;
}
/** The same as a list a person reads. */
function plainList(name, songs, origin) {
    const lines = [tidy(name), ''];
    songs.forEach((song, at) => lines.push(`${at + 1}. ${tidy(song.title)}`, `   ${songAddress(song.source, origin)}`));
    return `${lines.join('\n')}\n`;
}
/** The zip's parts: songs 1-50, 51-100... (`from` counts from 1). */
function zipParts(count) {
    const parts = [];
    for (let from = 1; from <= count; from += exports.ZIP_MAX_SONGS)
        parts.push({ from, to: Math.min(count, from + exports.ZIP_MAX_SONGS - 1) });
    return parts;
}
/**
 * One part's songs as the zip asks for them, with the songs no server can fetch named as missing already (their place in
 * the list kept, so MISSING.txt counts from the list's own numbers).
 */
function zipAsk(songs, part) {
    const asked = [];
    const missing = [];
    songs.slice(part.from - 1, part.to).forEach((song, at) => {
        const n = part.from + at;
        if (song.source.kind === 'link')
            missing.push({ n, title: song.title, why: 'A VIDEO LINK THE SERVER CAN ONLY FETCH FROM YOUTUBE: IT IS IN THE PLAYLIST FILE.' });
        else
            asked.push({ n, title: song.title, source: song.source });
    });
    return { songs: asked, missing };
}
/** A song's name inside the zip: its number in the list, then its title: `07 Artist - Title.m4a`. */
function songFileName(n, width, title, extension) {
    const ext = /^[a-z0-9]{1,5}$/i.test(extension) ? extension.toLowerCase() : 'bin';
    const base = title
        .normalize('NFKD')
        .replace(/[̀-ͯ]/g, '')
        .replace(/[^A-Za-z0-9 ,'()&!_-]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .replace(/^[.\s-]+/, '')
        .slice(0, 100)
        .trim();
    return `${String(n).padStart(width, '0')} ${base || 'song'}.${ext}`;
}
/** The `.m3u8` inside the zip: the songs it holds, by their names beside it, so a player opens the folder as the list. */
function zipPlaylistFile(name, files) {
    const lines = ['#EXTM3U', `#PLAYLIST:${tidy(name)}`];
    for (const each of files)
        lines.push(`#EXTINF:-1,${tidy(each.title)}`, each.file);
    return `${lines.join('\n')}\n`;
}
/** MISSING.txt: each song that isn't in the zip, by its number in the list, and why, in one plain line. */
function missingText(name, missing) {
    const lines = [`${tidy(name)}: ${missing.length} ${missing.length === 1 ? 'SONG' : 'SONGS'} NOT IN THIS ZIP`, ''];
    for (const each of [...missing].sort((a, b) => a.n - b.n))
        lines.push(`${each.n}. ${tidy(each.title)}`, `   ${each.why}`);
    return `${lines.join('\n')}\n`;
}
