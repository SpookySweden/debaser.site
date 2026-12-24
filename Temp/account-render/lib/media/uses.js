"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.pictureTiles = pictureTiles;
exports.previewOf = previewOf;
exports.previewFor = previewFor;
exports.itemForSrc = itemForSrc;
exports.recordUses = recordUses;
exports.postUse = postUse;
exports.replyUse = replyUse;
const anchors_1 = require("../forum/anchors");
const repository_1 = require("./repository");
/**
 * Pointing at a catalogued file from the rest of the site, and saying so.
 *
 * A post keeps its own copy of what it shows (a `ForumPreview`, a `ForumTrack`); the catalogue keeps
 * the file. These helpers go between: what the picker offers, the preview a chosen item becomes, and
 * the *use* recorded once the post is filed - the row the catalogue page lists under WHERE IT IS USED.
 */
/** A picker's tile for every picture in the catalogue: the sheets first, then uploads, newest first. */
function pictureTiles(items) {
    return items
        .filter((item) => item.kind === 'image')
        .sort((a, b) => Number(b.source === 'sheet') - Number(a.source === 'sheet') || b.createdAt.localeCompare(a.createdAt))
        .map((item) => ({ id: item.id, label: item.title, preview: previewOf(item) }));
}
/** What a post stores for a picture it carries. */
function previewOf(item) {
    return { src: item.src, alt: item.title, width: item.width ?? 352, height: item.height ?? 352 };
}
/** The preview for a chosen picker tile, or undefined when nothing (or nothing known) was chosen. */
function previewFor(items, id) {
    const item = items.find((candidate) => candidate.id === id);
    return item === undefined ? undefined : previewOf(item);
}
/** The catalogued file behind an address, if the catalogue holds it. */
function itemForSrc(items, src) {
    return src === undefined ? undefined : items.find((item) => item.src === src);
}
/**
 * Records that a post, reply or profile now carries these files. Never throws and never waits for
 * anything the caller needs: a use is a note beside the thing, and the thing is already filed.
 *
 * A sheet still read off the manifest (`sheet:` id, no row) cannot be recorded until the migration
 * gives it one; the migration rebuilds every use from the posts anyway.
 */
function recordUses(items, site, carried) {
    const ids = new Set();
    if (carried.mediaId !== undefined && !carried.mediaId.startsWith('sheet:') && carried.mediaId.length > 0) {
        ids.add(carried.mediaId);
    }
    const picture = itemForSrc(items, carried.preview?.src);
    if (picture !== undefined && picture.source !== 'sheet')
        ids.add(picture.id);
    const track = itemForSrc(items, carried.track?.src);
    if (track !== undefined)
        ids.add(track.id);
    // A guest cannot record a use (the table takes them from accounts only); the migration script
    // rebuilds every use from the posts themselves, so nothing is lost for good.
    if (site.addedBy === null)
        return;
    const repository = (0, repository_1.getMediaRepository)();
    for (const mediaId of ids) {
        void repository.addUse({ mediaId, ...site }).catch(() => undefined);
    }
}
/** The use a post records: the thread, by its anchor on the board. */
function postUse(thread, addedBy) {
    return { useKind: 'post', useId: thread.id, href: `/forum#${(0, anchors_1.threadDomId)(thread.id)}`, label: thread.title, addedBy };
}
/** The use a reply records: the reply, inside its thread. */
function replyUse(comment, thread, addedBy) {
    return {
        useKind: 'reply',
        useId: comment.id,
        href: `/forum#comment-${comment.id}`,
        label: `REPLY ON ${thread.title}`,
        addedBy,
    };
}
