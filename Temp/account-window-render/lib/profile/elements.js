"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.elementPrefix = elementPrefix;
exports.elementTag = elementTag;
exports.elementNoun = elementNoun;
exports.profileElements = profileElements;
exports.currentProfileElement = currentProfileElement;
exports.profileElementById = profileElementById;
exports.commentElementKind = commentElementKind;
exports.commentTag = commentTag;
exports.elementComments = elementComments;
exports.visibleElementComments = visibleElementComments;
exports.commentsForElement = commentsForElement;
exports.commentCountForElement = commentCountForElement;
exports.canCommentOnElement = canCommentOnElement;
const visibility_1 = require("./visibility");
/** The one letter a version is counted with: pictures P, tracks M. */
function elementPrefix(kind) {
    return kind === 'picture' ? 'P' : 'M';
}
/** `P2`, `M1`: what a version is called and what a comment is stamped with. */
function elementTag(kind, version) {
    return `${elementPrefix(kind)}${version}`;
}
/** The word for the thing itself, for headings and buttons. */
function elementNoun(kind) {
    return kind === 'picture' ? 'PICTURE' : 'TRACK';
}
function pictureElement(version, currentId) {
    return {
        kind: 'picture',
        id: version.id,
        version: version.version,
        tag: elementTag('picture', version.version),
        title: 'PROFILE PICTURE',
        src: version.src,
        credit: version.alt,
        note: version.note,
        createdAt: version.createdAt,
        current: version.id === currentId,
        ...(version.restoredFromVersion === undefined ? {} : { restoredFromVersion: version.restoredFromVersion }),
    };
}
function trackElement(version, displayName, currentId) {
    return {
        kind: 'track',
        id: version.id,
        version: version.version,
        tag: elementTag('track', version.version),
        title: version.title.length === 0 ? `${displayName}'s TRACK` : version.title,
        src: version.src,
        credit: version.credit.length === 0 ? displayName : version.credit,
        note: version.note,
        createdAt: version.createdAt,
        current: version.id === currentId,
        ...(version.restoredFromVersion === undefined ? {} : { restoredFromVersion: version.restoredFromVersion }),
    };
}
/** One kind's versions, newest first - the order the history and the page read in. */
function profileElements(profile, kind) {
    if (kind === 'picture') {
        return profile.avatar.versions
            .slice()
            .sort((a, b) => a.version - b.version)
            .map((version) => pictureElement(version, profile.avatar.currentVersionId))
            .reverse();
    }
    return profile.song.versions
        .slice()
        .sort((a, b) => a.version - b.version)
        .map((version) => trackElement(version, profile.displayName, profile.song.currentVersionId))
        .reverse();
}
/** The version on display, whichever element is being read. */
function currentProfileElement(profile, kind) {
    const currentId = kind === 'picture' ? profile.avatar.currentVersionId : profile.song.currentVersionId;
    return profileElements(profile, kind).find((element) => element.id === currentId);
}
/** The version somebody picked, or nothing while they have not picked one. */
function profileElementById(profile, kind, versionId) {
    if (versionId === undefined || versionId.length === 0)
        return undefined;
    return profileElements(profile, kind).find((element) => element.id === versionId);
}
/** Which element a stored comment belongs to. */
function commentElementKind(comment) {
    if (comment.kind === 'avatar')
        return 'picture';
    if (comment.kind === 'song')
        return 'track';
    return undefined;
}
/**
 * What a comment is stamped with: `P2` for the second drawing, `M1` for the first track.
 *
 * A comment on the profile itself has no tag - there is only one profile to talk about -
 * so it answers nothing and its row prints no chip.
 */
function commentTag(comment) {
    const kind = commentElementKind(comment);
    if (kind === undefined)
        return undefined;
    const version = kind === 'picture' ? comment.avatarVersionNumber : comment.songVersionNumber;
    return version === undefined ? undefined : elementTag(kind, version);
}
/** Every comment on that kind of element, owner's view: hidden ones included. */
function elementComments(profile, kind) {
    return kind === 'picture' ? (0, visibility_1.avatarComments)(profile) : (0, visibility_1.songComments)(profile);
}
/** The same, as a visitor sees them: nothing while the owner has them switched off. */
function visibleElementComments(profile, kind) {
    const visibility = (0, visibility_1.withVisibilityDefaults)(profile.visibility);
    return canCommentOnElement(false, visibility, kind) ? elementComments(profile, kind) : [];
}
/** The thread of one version. */
function commentsForElement(profile, element) {
    return elementComments(profile, element.kind).filter((comment) => element.kind === 'picture' ? comment.avatarVersionId === element.id : comment.songVersionId === element.id);
}
function commentCountForElement(profile, element) {
    return commentsForElement(profile, element).length;
}
/** Whether that element's thread may be written to: the owner's switch, or the owner. */
function canCommentOnElement(owner, visibility, kind) {
    if (owner)
        return true;
    return kind === 'picture' ? visibility.showAvatarComments : visibility.showSongComments;
}
