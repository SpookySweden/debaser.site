"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MAX_PLAYLIST_NAME = void 0;
exports.validatePlaylistName = validatePlaylistName;
exports.playlistId = playlistId;
exports.resolveLikes = resolveLikes;
exports.resolvePlaylistItems = resolvePlaylistItems;
exports.likedIds = likedIds;
exports.playlistIds = playlistIds;
exports.isLiked = isLiked;
exports.isInPlaylist = isInPlaylist;
/** Longest a playlist name may be, shared by the form and the store. */
exports.MAX_PLAYLIST_NAME = 40;
function validatePlaylistName(name) {
    const trimmed = name.trim();
    if (trimmed.length === 0)
        return 'A PLAYLIST NEEDS A NAME.';
    if (trimmed.length > exports.MAX_PLAYLIST_NAME)
        return `PLAYLIST NAMES ARE ${exports.MAX_PLAYLIST_NAME} CHARACTERS OR FEWER.`;
    return undefined;
}
/**
 * The id a new list gets.
 *
 * Derived from the owner and the name, which is what makes adding a second list with the same name an
 * *edit* rather than a duplicate - the same reasoning the welcome tag uses for its own derived id. Two
 * accounts may both have a `LATE NIGHT` and they are different rows, because the owner is in the key.
 */
function playlistId(ownerId, name) {
    const slug = name
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
    return `${ownerId}:${slug}`;
}
function resolveLikes(likes, shelf) {
    const byId = new Map(shelf.map((track) => [track.id, track]));
    let missing = 0;
    const rows = [];
    for (const like of likes) {
        const track = byId.get(like.trackId);
        if (track === undefined) {
            missing += 1;
            continue;
        }
        rows.push({ ...track, likedAt: like.likedAt });
    }
    return { rows, missing };
}
/**
 * The same, for a playlist's items - in the order the *list* holds them, because that is its point.
 *
 * Reports its drops for the same reason `resolveLikes` does, and `addedAt` is the field name so a
 * caller can sort a playlist by when each track went in without a second pass.
 */
function resolvePlaylistItems(playlist, shelf) {
    const byId = new Map(shelf.map((track) => [track.id, track]));
    let missing = 0;
    const rows = [];
    for (const item of playlist.items) {
        // A video from a stored room queue plays only in a room: not a missing song.
        if (item.link !== undefined && item.link.kind !== 'audio')
            continue;
        const track = byId.get(item.trackId);
        if (track === undefined) {
            missing += 1;
            continue;
        }
        rows.push({ ...track, likedAt: item.addedAt });
    }
    return { rows, missing };
}
/**
 * The ids in a set of likes, as a `Set` - built once per render rather than scanned once per row.
 *
 * `isLiked(likes, id)` is a linear scan, and a row asks it for its own id, so answering every row that
 * way is quadratic in the length of the list. A `Set` is the same answer in constant time, and it is
 * built once: the screen makes one, hands it to every row, and the whole list costs one pass.
 */
function likedIds(likes) {
    return new Set(likes.map((like) => like.trackId));
}
/** The same, for one playlist's items. */
function playlistIds(playlist) {
    return new Set((playlist?.items ?? []).map((item) => item.trackId));
}
/** Whether a track is in the liked set, for a caller that has not built the `Set`. */
function isLiked(likes, trackId) {
    return likes.some((like) => like.trackId === trackId);
}
/** Whether a track is in a particular list, for a caller that has not built the `Set`. */
function isInPlaylist(playlist, trackId) {
    return playlist.items.some((item) => item.trackId === trackId);
}
