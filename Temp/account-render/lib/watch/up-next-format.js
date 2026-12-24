"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.YOUTUBE_MUSIC_CATEGORY = void 0;
exports.readFormat = readFormat;
exports.sameFormat = sameFormat;
exports.cluesFromEntry = cluesFromEntry;
exports.cluesFromTrack = cluesFromTrack;
exports.cluesFromItem = cluesFromItem;
const types_1 = require("../web/types");
const web_audio_1 = require("../web/web-audio");
/** YouTube's Music category (Builder's default in the SPEC). */
exports.YOUTUBE_MUSIC_CATEGORY = '10';
const AUDIOBOOK_TITLE = /audio[\s_-]?book/i;
const BOOK_REF = /^(books|edition|shadow|ipfs):/;
/** The site's own songs: its audio folder, and the `mp3` bucket uploads land in. */
const SITE_SONG = /^(\/assets\/audio\/|https:\/\/[^/]+\/storage\/v1\/object\/public\/mp3\/)/;
/** The platform a thing came from: by its web audio address, else by its ref. */
function platformOf(clues) {
    const played = clues.src ? (0, web_audio_1.parseWebAudioSrc)(clues.src) : null;
    if (played)
        return played.platform;
    const ref = clues.ref ?? '';
    return (0, web_audio_1.parseWebTrackId)(ref)?.platform ?? ref.split(':')[0];
}
function readFormat(clues) {
    const ref = clues.ref ?? '';
    const platform = platformOf(clues);
    const collections = (clues.collections ?? []).map((name) => name.toLowerCase());
    const filed = (names) => names.some((name) => collections.includes(name));
    if (clues.inReader || BOOK_REF.test(ref) || clues.kind === 'text')
        return 'book';
    if (platform === 'podcast')
        return 'podcast';
    if (platform === 'audiobooks' || filed(types_1.ARCHIVE_AUDIOBOOK_COLLECTIONS) || AUDIOBOOK_TITLE.test(clues.title ?? ''))
        return 'audiobook';
    const sound = clues.linkKind === 'audio' || clues.kind === 'audio' || (clues.src ? (0, web_audio_1.parseWebAudioSrc)(clues.src) !== null : false);
    if (SITE_SONG.test(clues.src ?? '') || (clues.siteFile === true && sound))
        return 'music';
    if ((platform === 'openverse' && sound) || filed(types_1.ARCHIVE_MUSIC_COLLECTIONS) || clues.youtubeCategory === exports.YOUTUBE_MUSIC_CATEGORY)
        return 'music';
    return sound ? 'audio' : 'video';
}
const isSound = (format) => format === 'music' || format === 'podcast' || format === 'audiobook' || format === 'audio';
function sameName(a, b) {
    const one = (a ?? '').trim().toLowerCase();
    return one.length > 0 && one === (b ?? '').trim().toLowerCase();
}
/**
 * May `next` be offered when `ended` has just finished, by format alone? The same format, never mixed. After sound
 * that can't be told: only sound from the same maker or the same source. Sound that can't be told never follows a
 * format that is known.
 */
function sameFormat(ended, next) {
    const before = readFormat(ended);
    const after = readFormat(next);
    if (before !== 'audio')
        return before === after;
    return isSound(after) && (sameName(ended.maker, next.maker) || sameName(ended.source, next.source));
}
/**
 * A room's queue row. `more`: what the row itself doesn't hold (a catalogue file's kind, collections, a category).
 *
 * MEDIA queues Archive sound as the Archive's own player (an `embed` link and `internet_archive:<id>`), which looks
 * the same as an Archive video: such a row reads right only with the item's `kind` and `collections` in `more`.
 */
function cluesFromEntry(entry, more = {}) {
    const played = entry.link ? (0, web_audio_1.parseWebAudioSrc)(entry.link.url) : null;
    return {
        ref: entry.webRef ?? null,
        src: entry.link?.url ?? null,
        title: entry.link?.title ?? null,
        linkKind: entry.link?.kind ?? null,
        siteFile: entry.mediaItemId !== null,
        source: played ? `${played.platform}:${played.externalId}` : (entry.webRef ?? null),
        ...more,
    };
}
/**
 * A track in the player bar. Its `kind` field is words for a list, not a media kind, and its `shelf` says `bucket` for
 * any address nothing else knows (`trackForSong`), so the address is what tells a site song.
 */
function cluesFromTrack(track, more = {}) {
    const web = (0, web_audio_1.parseWebTrackId)(track.id);
    return {
        ref: track.id,
        src: track.src,
        title: track.title,
        kind: 'audio',
        siteFile: track.shelf === 'archive',
        maker: track.credit,
        source: web ? `${web.platform}:${web.externalId}` : null,
        ...more,
    };
}
/** A WEB item (a search result, a stream row, a queue search's pick). */
function cluesFromItem(item, more = {}) {
    return { ref: item.id, src: item.url, title: item.title, kind: item.kind, maker: item.creator ?? null, source: item.id, collections: item.collections ?? null, ...more };
}
