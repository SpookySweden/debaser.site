"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SONG_NOTE_MAX = void 0;
exports.songOwner = songOwner;
exports.cleanNote = cleanNote;
exports.pictureRefusal = pictureRefusal;
exports.songPicturePath = songPicturePath;
const rules_1 = require("../media/rules");
/** The database holds the same limit. */
exports.SONG_NOTE_MAX = 600;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** Whose song a bucket track is, from its id (`<account id>/...`); null for a hand-filed or root file. */
function songOwner(trackId) {
    const first = trackId.split('/')[0] ?? '';
    return trackId.includes('/') && UUID.test(first) ? first.toLowerCase() : null;
}
/** The description as it is kept: spaces tidied, cut to the limit, null for nothing. */
function cleanNote(text) {
    const tidy = text.replace(/\s+/g, ' ').trim().slice(0, exports.SONG_NOTE_MAX).trim();
    return tidy.length === 0 ? null : tidy;
}
/** Why a picture is refused (the catalogue's image rules: type and size), or undefined. */
function pictureRefusal(file) {
    return (0, rules_1.validateMediaFile)('image', file);
}
/** `<owner>/song-cover-<stamp>.<ext>`: under the owner's own folder, which the `images` bucket's rule reads. */
function songPicturePath(ownerId, file, at) {
    const stamp = at.toISOString().replace(/[^0-9]/g, '').slice(0, 14);
    return `${ownerId}/song-cover-${stamp}${(0, rules_1.mediaExtension)('image', file) ?? '.png'}`;
}
