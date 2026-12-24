"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.THEME_TRACK_ID = exports.LOCAL_TRACKS = exports.AUDIO_FOLDER = void 0;
exports.titleFromFileName = titleFromFileName;
exports.buildQueue = buildQueue;
exports.tracksFromStorage = tracksFromStorage;
exports.trackCaption = trackCaption;
const archive_tree_1 = require("./archive-tree");
const tracks_1 = require("../projects/tracks");
/** The folder the archive's own audio lives in, served by app/assets/[...path]. */
exports.AUDIO_FOLDER = '/assets/audio';
/**
 * The hand-filed shelf: the project's catalogue, read as the directory sees it.
 *
 * Each catalogue release sits in a folder of its own - `SLEEP STATIC/TAPE DECK SUMMER` - and its
 * files are named the archive's way from where they are, so the catalogue and the files anybody
 * files from the page are the same kind of thing in the same listing.
 */
exports.LOCAL_TRACKS = tracks_1.TRACKS.map((track) => {
    const folderPath = (0, archive_tree_1.releaseFolderPath)(track.artist, track.album);
    return {
        id: track.id,
        title: (0, archive_tree_1.archiveDisplayName)(track.title, folderPath),
        credit: track.artist,
        kind: `${track.album} :: ${track.year}`,
        src: track.src,
        length: track.length,
        tags: track.tags,
        folderPath,
        year: track.year,
        trackNumber: track.trackNumber,
        shelf: 'archive',
    };
});
/** The track the player starts on: the theme, which is the manifest's first entry. */
exports.THEME_TRACK_ID = tracks_1.TRACKS[0]?.id ?? '';
/**
 * A name for a file nobody has described: `band-demo-02.mp3` -> `BAND DEMO 02`.
 *
 * The bucket is the shelf anybody can drop a file onto, so a track without a row in
 * `music_tracks` still gets a title worth reading in the display rather than a URL.
 */
function titleFromFileName(path) {
    const file = path.split('/').pop() ?? path;
    const stem = file.replace(/\.[a-z0-9]+$/i, '');
    const words = stem.replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();
    return words.length === 0 ? file.toUpperCase() : words.toUpperCase();
}
/**
 * What the player queues up.
 *
 * The bucket comes first - it is the shelf somebody just put something on - and the
 * archive's own hand-filed shelf follows, so the theme still plays when the bucket is
 * empty. A track that is in both (the same file uploaded and also filed by hand) is
 * listed once: the bucket's copy wins, because that is the one whose path was just
 * checked.
 */
function buildQueue(bucket, local = exports.LOCAL_TRACKS) {
    const seen = new Set();
    const queue = [];
    for (const track of [...bucket, ...local]) {
        if (seen.has(track.src))
            continue;
        seen.add(track.src);
        queue.push(track);
    }
    return queue;
}
/**
 * The bucket's files as playable tracks.
 *
 * A file with a row in `music_tracks` is described by it (title, credit, what kind of
 * cue it is); a file without one still plays - it is titled from its own name - which
 * is the whole point of reading the bucket rather than a list: a track dropped in by
 * hand is on the shelf the moment it lands.
 */
function tracksFromStorage(objects, described) {
    const bySrc = new Map(described.map((row) => [row.src, row]));
    return objects.map((object) => {
        const row = bySrc.get(object.src);
        return {
            id: object.path,
            title: row === undefined || row.title.trim().length === 0 ? titleFromFileName(object.path) : row.title,
            credit: row === undefined || row.credit.trim().length === 0 ? 'DEBASER.SITE' : row.credit,
            kind: row === undefined || row.kind.trim().length === 0 ? 'UPLOADED TO THE SHELF' : row.kind,
            src: object.src,
            length: row?.length ?? '--:--',
            tags: row?.tags ?? [],
            folderPath: row?.folderPath ?? null,
            shelf: 'bucket',
        };
    });
}
/** One line under the display: where the track came from, and what it is. */
function trackCaption(track) {
    if (track === undefined)
        return 'NOTHING QUEUED';
    // A WEB track was found on the MEDIA page (WEB, then ARCHIVE, until 2026-11-04), so it reads MEDIA.
    const shelf = track.shelf === 'bucket' ? 'UPLOADED' : track.shelf === 'web' ? 'MEDIA' : 'ARCHIVE';
    return track.kind.length === 0 ? `${shelf} :: ${track.credit}` : `${shelf} :: ${track.kind} :: ${track.credit}`;
}
