"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.FILED_ON_BOARD = exports.TRACK_TARGET_GROUP = void 0;
exports.forumTrackFromArchive = forumTrackFromArchive;
exports.trackAnchor = trackAnchor;
exports.trackTargetKey = trackTargetKey;
exports.trackTargets = trackTargets;
exports.authorName = authorName;
exports.postedTrackAsAudio = postedTrackAsAudio;
exports.collectFiledTracks = collectFiledTracks;
exports.groupFiledTracks = groupFiledTracks;
exports.filedFileUploader = filedFileUploader;
exports.sortFiledFiles = sortFiledFiles;
const anchors_1 = require("../forum/anchors");
const music_window_1 = require("./music-window");
const tags_1 = require("./tags");
const web_audio_1 = require("../web/web-audio");
/**
 * Tracks filed on the board, as the rest of the site reads them.
 *
 * A track attached to a post is two things at once: something to play (the
 * player's own `AudioTrack`, the same shape the shelf and the profile songs
 * use) and something to find again (which post it came from, and who put it
 * there). Both are settled here rather than in the two components that need
 * them, so the inline player in a thread and the /music directory can never
 * disagree about what a posted track is called.
 */
/**
 * A file the archive holds, as the record a post carries.
 *
 * Nothing is copied and nothing is re-titled: the post keeps the file's own name, credit, tags and
 * running time, so a track pulled from the shelf and the same row in the directory on `/music` are
 * one file with one name. This is the only conversion of its kind - the picker inside a composer and
 * the directory's own `[ ♪ TO A POST ]` both come through here - so the two cannot attach records
 * that differ in shape.
 */
function forumTrackFromArchive(track) {
    return {
        src: track.src,
        title: track.title,
        credit: track.credit,
        tags: (0, tags_1.normaliseAudioTags)(track.tags),
        ...(track.length.length === 0 ? {} : { length: track.length }),
    };
}
/**
 * A track as a *subject*: the thing a post can be filed under, the way a concept sheet is.
 *
 * Attaching a file to a post says the post carries it; filing the post under the track says
 * the post is *about* it, so everything written about one song is found in one place (Luke,
 * 2026-10-24: music as something a comment can be assigned to). The id is the file's own
 * address, which is the one key a track keeps across the shelf, the bucket and a post's copy
 * (`music_tracks.src` is unique), so the same song is the same subject wherever it is met.
 */
function trackAnchor(track) {
    return {
        kind: 'track',
        id: trackTargetKey(track),
        label: `TRACK // ${track.title.toUpperCase()}`,
        href: music_window_1.MUSIC_HREF,
    };
}
/** The composer's key for that destination, and the anchor's id: `track:<address>`. */
function trackTargetKey(track) {
    return `track:${track.src}`;
}
/** The folder the composer's FILE UNDER tree keeps the shelf in. */
exports.TRACK_TARGET_GROUP = 'MUSIC ARCHIVE';
/** The archive's tracks as destinations in that tree, by title. */
function trackTargets(tracks) {
    return [...tracks]
        .sort((a, b) => a.title.localeCompare(b.title))
        .map((track) => ({ key: trackTargetKey(track), group: exports.TRACK_TARGET_GROUP, anchor: trackAnchor(track) }));
}
/** What the player calls a track that was filed from the board. */
exports.FILED_ON_BOARD = 'FILED ON THE BOARD';
function authorName(author) {
    return author.displayName.length > 0 ? author.displayName : 'Anonymous';
}
/**
 * A posted track as the player's own kind.
 *
 * `shelf: 'bucket'` on purpose: the file is where the shelf's files are (the
 * `mp3` bucket, or `assets/audio/` without a backend), so the bar's caption says
 * `UPLOADED`, which is true, rather than inventing a third shelf for it.
 *
 * The one exception: a WEB song attached from its song panel (ATTACH TO POST) stays a web track - the id
 * its likes and lists use, the WEB caption, and no repeat of its own (app/lib/web/web-audio.ts).
 */
function postedTrackAsAudio(posted, poster) {
    const webId = (0, web_audio_1.webTrackIdFromSrc)(posted.src);
    return {
        id: webId ?? posted.src,
        title: posted.title,
        credit: posted.credit.trim().length === 0 ? poster : posted.credit,
        kind: exports.FILED_ON_BOARD,
        src: posted.src,
        length: posted.length ?? '--:--',
        tags: posted.tags ?? [],
        shelf: webId === null ? 'bucket' : 'web',
    };
}
/**
 * Every track the board holds, newest post first.
 *
 * The board is read rather than a table of its own: a track is filed *with* a
 * post, so the post is what says it exists. A reply's track is listed with the
 * replies of its own thread, which is the order somebody reading the thread
 * would meet them in.
 */
function collectFiledTracks(threads) {
    const filed = [];
    for (const thread of threads) {
        const poster = authorName(thread.author);
        if (thread.track !== undefined) {
            filed.push({
                track: postedTrackAsAudio(thread.track, poster),
                poster,
                threadId: thread.id,
                threadTitle: thread.title,
                href: `/forum#${(0, anchors_1.threadDomId)(thread.id)}`,
                filedAt: thread.createdAt,
                origin: 'POST',
            });
        }
        for (const comment of thread.comments) {
            if (comment.track === undefined)
                continue;
            const commenter = authorName(comment.author);
            filed.push({
                track: postedTrackAsAudio(comment.track, commenter),
                poster: commenter,
                threadId: thread.id,
                threadTitle: thread.title,
                href: `/forum#${(0, anchors_1.threadDomId)(thread.id)}`,
                filedAt: comment.createdAt,
                origin: 'REPLY',
            });
        }
    }
    return filed.sort((a, b) => Date.parse(b.filedAt) - Date.parse(a.filedAt));
}
function groupFiledTracks(filed) {
    const files = new Map();
    for (const entry of filed) {
        const existing = files.get(entry.track.src);
        if (existing === undefined) {
            files.set(entry.track.src, {
                track: entry.track,
                count: 1,
                posters: [entry.poster],
                newest: entry.filedAt,
                filings: [
                    {
                        poster: entry.poster,
                        threadId: entry.threadId,
                        threadTitle: entry.threadTitle,
                        href: entry.href,
                        filedAt: entry.filedAt,
                        origin: entry.origin,
                    },
                ],
            });
            continue;
        }
        existing.count += 1;
        if (!existing.posters.includes(entry.poster))
            existing.posters.push(entry.poster);
        existing.filings.push({
            poster: entry.poster,
            threadId: entry.threadId,
            threadTitle: entry.threadTitle,
            href: entry.href,
            filedAt: entry.filedAt,
            origin: entry.origin,
        });
    }
    return [...files.values()];
}
/** Who a file is filed under: the first name it arrived with, or the site for an unsigned file. */
function filedFileUploader(file) {
    return file.posters[0] ?? (file.track.credit.length === 0 ? 'DEBASER.SITE' : file.track.credit);
}
/** The same files in the order that was asked for. Ties always fall back to the title. */
function sortFiledFiles(files, sort) {
    const byTitle = (a, b) => a.track.title.localeCompare(b.track.title);
    if (sort === 'popular')
        return [...files].sort((a, b) => b.count - a.count || byTitle(a, b));
    if (sort === 'uploader') {
        return [...files].sort((a, b) => filedFileUploader(a).toLowerCase().localeCompare(filedFileUploader(b).toLowerCase()) || byTitle(a, b));
    }
    if (sort === 'name')
        return [...files].sort(byTitle);
    // Recent: an ISO stamp compares as text, newest first.
    return [...files].sort((a, b) => b.newest.localeCompare(a.newest) || byTitle(a, b));
}
