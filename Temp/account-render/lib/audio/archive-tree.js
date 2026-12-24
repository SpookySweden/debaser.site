"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.NO_FILTER = exports.ROOT_FOLDER_NAME = exports.SOURCE_LABEL = void 0;
exports.fileLabel = fileLabel;
exports.normaliseArchiveName = normaliseArchiveName;
exports.childFolderPath = childFolderPath;
exports.normaliseFolderPath = normaliseFolderPath;
exports.parentFolderPath = parentFolderPath;
exports.folderName = folderName;
exports.folderAncestors = folderAncestors;
exports.folderLabel = folderLabel;
exports.archiveDisplayName = archiveDisplayName;
exports.releaseFolderPath = releaseFolderPath;
exports.buildArchiveRows = buildArchiveRows;
exports.buildArchiveTree = buildArchiveTree;
exports.sortByTrackNumber = sortByTrackNumber;
exports.sortByDisplayName = sortByDisplayName;
exports.rowUploader = rowUploader;
exports.sortArchiveRows = sortArchiveRows;
exports.isFiltering = isFiltering;
exports.matchesQuery = matchesQuery;
exports.matchesTags = matchesTags;
exports.filterArchiveRows = filterArchiveRows;
exports.rowTagKeys = rowTagKeys;
const forum_tracks_1 = require("./forum-tracks");
const tags_1 = require("./tags");
exports.SOURCE_LABEL = {
    ARCHIVE: 'ARCHIVE',
    SHELF: 'SHELF',
    BOARD: 'BOARD',
};
/** The name the root of the archive is listed under, in a path line. */
exports.ROOT_FOLDER_NAME = 'MUSIC';
/** How long a folder or file name may be, so one name cannot fill a row. */
const MAX_NAME = 64;
/** The last path segment of a URL or archive path: what the file is called. */
function fileLabel(src) {
    const path = src.split('?')[0].split('#')[0];
    const last = path.split('/').pop() ?? path;
    try {
        return decodeURIComponent(last);
    }
    catch {
        return last;
    }
}
/**
 * A name as this archive spells it: one line, spaced, uppercase, and never a path separator.
 *
 * Folders and files are named by hand and the archive's own names are shouted, so what anybody
 * types comes out in the same voice as the catalogue - and the window that files a track shows
 * the result before it is filed, so nothing is a surprise.
 */
function normaliseArchiveName(raw) {
    return raw
        .replace(/[\\/]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .toUpperCase()
        .slice(0, MAX_NAME);
}
/** The whole path for a folder inside another: `HEXHAM` + `GRIDLOCK` -> `HEXHAM/GRIDLOCK`. */
function childFolderPath(parent, name) {
    const clean = normaliseArchiveName(name);
    const under = parent ?? '';
    if (under.length === 0)
        return clean;
    return clean.length === 0 ? under : `${under}/${clean}`;
}
/**
 * A whole path as this archive spells it, each segment normalised: `my artist / my release` ->
 * `MY ARTIST/MY RELEASE`. `null` when there is nothing left of it, which is what a store
 * refuses.
 */
function normaliseFolderPath(raw) {
    const parts = (raw ?? '')
        .split('/')
        .map((part) => normaliseArchiveName(part))
        .filter((part) => part.length > 0);
    return parts.length === 0 ? null : parts.join('/');
}
/** The folder a path sits in: `HEXHAM/GRIDLOCK` -> `HEXHAM`; a top-level folder -> the root. */
function parentFolderPath(path) {
    if (path === null)
        return null;
    const cut = path.lastIndexOf('/');
    return cut <= 0 ? null : path.slice(0, cut);
}
/** The last segment of a path: `HEXHAM/GRIDLOCK` -> `GRIDLOCK`. */
function folderName(path) {
    const cut = path.lastIndexOf('/');
    return cut === -1 ? path : path.slice(cut + 1);
}
/**
 * Every folder a path sits in, root-most first: `A/B/C` -> `['A', 'A/B', 'A/B/C']`.
 *
 * This is what makes a path exist: the listing is built from these rather than from folder
 * rows alone, so a file is never lost to a folder that was never written down.
 */
function folderAncestors(path) {
    const ancestors = [];
    for (const part of path.split('/').filter((piece) => piece.length > 0)) {
        const previous = ancestors[ancestors.length - 1];
        ancestors.push(previous === undefined ? part : `${previous}/${part}`);
    }
    return ancestors;
}
/** `MUSIC / HEXHAM / GRIDLOCK`, for a window that has to say where something is going. */
function folderLabel(path) {
    const under = path === null || path.length === 0 ? [] : path.split('/');
    return [exports.ROOT_FOLDER_NAME, ...under].join(' / ');
}
/**
 * A file's name: `[TRACK TITLE] - [ALBUM NAME] - [ARTIST NAME]`, read off where it is filed.
 *
 * The nearest folder is the album and the one behind it the artist, which is the order the
 * convention reads in - a path is written artist first, the way a directory is. A file at the
 * root has no release to name, so its title is its name; one filed straight into an artist's
 * folder is `[TITLE] - [ARTIST]`, which is all there is to say about it.
 */
function archiveDisplayName(title, folderPath) {
    const release = folderPath === undefined || folderPath === null ? [] : folderPath.split('/').reverse().filter((part) => part.length > 0);
    return [title, ...release].join(' - ');
}
/** The path a release filed in the code catalogue implies: `HEXHAM` + `GRIDLOCK`. */
function releaseFolderPath(artist, album) {
    const parts = [normaliseArchiveName(artist), album === undefined || album === null ? '' : normaliseArchiveName(album)].filter((part) => part.length > 0);
    return parts.length === 0 ? null : parts.join('/');
}
/**
 * The rows: the player's queue in its own order first - so the directory and the bar never
 * disagree about what the shelf holds - with anything posted to a thread and not on the
 * shelf appended after it, because a linked MP3 is playable without ever being copied onto
 * the site.
 *
 * A file that is both on the shelf and on a post is listed once, and the two halves are
 * taken from the half that knows: **the shelf's own record of the file** (which is what knows
 * where it is filed, so a track referenced in a thread stays in its folder instead of falling
 * out of the directory) with **the post's poster** (which is what a listing wants to print). A
 * file that only exists on a post has only the post to speak for it - and a post has no
 * folders, so it is listed at the root.
 */
function buildArchiveRows(queue, threads) {
    const filed = (0, forum_tracks_1.collectFiledTracks)(threads);
    const bySrc = new Map(filed.map((entry) => [entry.track.src, entry]));
    // `collectFiledTracks` is newest first, so the first entry for a file is when it was last posted,
    // and every entry is one more time it was filed.
    const newest = new Map();
    const filings = new Map();
    for (const entry of filed) {
        const src = entry.track.src;
        if (!newest.has(src))
            newest.set(src, entry.filedAt);
        filings.set(src, (filings.get(src) ?? 0) + 1);
    }
    /** When it was last posted and how many times: what the two orderings that ask are read from. */
    const dated = (src) => {
        const at = newest.get(src);
        return { filedCount: filings.get(src) ?? 0, ...(at === undefined ? {} : { filedAt: at }) };
    };
    const rows = [];
    const seen = new Set();
    const asBoardRow = (src, shelf) => {
        const entry = bySrc.get(src);
        if (entry === undefined)
            return undefined;
        const track = shelf ?? entry.track;
        return {
            track,
            poster: entry.poster,
            tags: track.tags ?? [],
            source: 'BOARD',
            folderPath: track.folderPath ?? null,
            href: entry.href,
            threadTitle: entry.threadTitle,
            ...dated(src),
        };
    };
    for (const track of queue) {
        seen.add(track.src);
        rows.push(asBoardRow(track.src, track) ?? {
            track,
            poster: track.credit.length === 0 ? 'DEBASER.SITE' : track.credit,
            tags: track.tags ?? [],
            source: track.shelf === 'bucket' ? 'SHELF' : 'ARCHIVE',
            folderPath: track.folderPath ?? null,
            ...dated(track.src),
        });
    }
    for (const entry of filed) {
        if (seen.has(entry.track.src))
            continue;
        seen.add(entry.track.src);
        rows.push({
            track: entry.track,
            poster: entry.poster,
            tags: entry.track.tags ?? [],
            source: 'BOARD',
            folderPath: entry.track.folderPath ?? null,
            href: entry.href,
            threadTitle: entry.threadTitle,
            ...dated(entry.track.src),
        });
    }
    return rows;
}
/**
 * The archive as a directory: folders, and the files filed in them.
 *
 * Both levels are built the same way - a folder exists because a path was mentioned, whether by
 * a folder row somebody created or by a file filed into it - so an empty folder shows (which is
 * the point of creating one) and a file never goes missing because its folder row was never
 * written. Each level reads folders A to Z, then files in running order, which is the order a
 * file browser draws them in.
 */
function buildArchiveTree(rows, folders = []) {
    const known = new Set();
    for (const folder of folders) {
        for (const path of folderAncestors(folder.path))
            known.add(path);
    }
    for (const row of rows) {
        if (row.folderPath === null)
            continue;
        for (const path of folderAncestors(row.folderPath))
            known.add(path);
    }
    const nodes = new Map();
    for (const path of known) {
        nodes.set(path, { path, name: folderName(path), folders: [], files: [], fileCount: 0 });
    }
    const root = { path: null, name: exports.ROOT_FOLDER_NAME, folders: [], files: [], fileCount: 0 };
    for (const node of nodes.values()) {
        const parent = parentFolderPath(node.path);
        const into = parent === null ? root : nodes.get(parent);
        // Every ancestor is in `known`, so a node always has somewhere to go.
        into?.folders.push(node);
    }
    for (const row of rows) {
        const into = row.folderPath === null ? root : nodes.get(row.folderPath);
        into?.files.push(row);
    }
    return { root: arrangeFolder(root), paths: [...known].sort((a, b) => a.localeCompare(b)) };
}
/** Folders A to Z, then files in running order, and the count kept up the way out. */
function arrangeFolder(folder) {
    const folders = folder.folders.sort((a, b) => a.name.localeCompare(b.name)).map(arrangeFolder);
    const files = sortByTrackNumber(folder.files);
    return {
        ...folder,
        folders,
        files,
        fileCount: files.length + folders.reduce((total, child) => total + child.fileCount, 0),
    };
}
/** Running order: the track's number, then its name for anything unnumbered. */
function sortByTrackNumber(rows) {
    return [...rows].sort((a, b) => (a.track.trackNumber ?? Number.MAX_SAFE_INTEGER) - (b.track.trackNumber ?? Number.MAX_SAFE_INTEGER) ||
        a.track.title.localeCompare(b.track.title));
}
/**
 * A flat run in the order the names read.
 *
 * This is what a search comes back as: `[TRACK TITLE] - [ALBUM NAME] - [ARTIST NAME]` sorts
 * a track under its own name, which is the only order a name that starts with the track can
 * honestly give - the tree is where the artist and the release do the sorting.
 */
function sortByDisplayName(rows) {
    return [...rows].sort((a, b) => a.track.title.localeCompare(b.track.title));
}
/** Who a file is filed under: the poster when the board knows one, else the track's own credit. */
function rowUploader(row) {
    const poster = row.poster.trim();
    return poster.length === 0 ? row.track.credit : poster;
}
/** The same rows in the order that was asked for. Ties always fall back to the name. */
function sortArchiveRows(rows, sort) {
    const byName = (a, b) => a.track.title.localeCompare(b.track.title);
    if (sort === 'recent') {
        // An ISO stamp compares as text, and the empty one sorts lowest - so a file with no post on it
        // lands after every file that has one, which is the honest place for it.
        return [...rows].sort((a, b) => (b.filedAt ?? '').localeCompare(a.filedAt ?? '') || byName(a, b));
    }
    if (sort === 'popular') {
        return [...rows].sort((a, b) => b.filedCount - a.filedCount || byName(a, b));
    }
    if (sort === 'uploader') {
        return [...rows].sort((a, b) => rowUploader(a).toLowerCase().localeCompare(rowUploader(b).toLowerCase()) || byName(a, b));
    }
    return sortByDisplayName(rows);
}
exports.NO_FILTER = { query: '', tagKeys: [], matchAll: false };
/** True when anything at all is being asked for, so the listing can say `n OF m`. */
function isFiltering(filter) {
    return filter.query.trim().length > 0 || filter.tagKeys.length > 0;
}
/**
 * Everything a typed word is looked in: the whole name (track, release, artist), where it is
 * filed, the poster, the year and the tags - so `idm`, `1998` and `hexham lock` all find the
 * same rows.
 */
function haystack(row) {
    const track = row.track;
    return [track.title, row.folderPath ?? '', track.credit, track.year ?? '', row.poster, ...row.tags]
        .join(' ')
        .toLowerCase();
}
/** Every word has to be found somewhere in the row, so more words narrow the list. */
function matchesQuery(row, query) {
    const words = query
        .trim()
        .toLowerCase()
        .split(/\s+/)
        .filter((word) => word.length > 0);
    if (words.length === 0)
        return true;
    const text = haystack(row);
    return words.every((word) => text.includes(word));
}
/** True when the row wears what the tag filter asks for; an empty choice takes everything. */
function matchesTags(row, keys, matchAll) {
    if (keys.length === 0)
        return true;
    const worn = keys.map((key) => (0, tags_1.trackHasTag)({ tags: row.tags }, key));
    return matchAll ? worn.every(Boolean) : worn.some(Boolean);
}
/** The rows a search and a tag choice leave behind, in the order they came in. */
function filterArchiveRows(rows, filter) {
    return rows.filter((row) => matchesQuery(row, filter.query) && matchesTags(row, filter.tagKeys, filter.matchAll));
}
/** Every tag a row wears, as keys, so a caller can compare a selection against the listing. */
function rowTagKeys(row) {
    return row.tags.map((tag) => (0, tags_1.audioTagKey)(tag));
}
