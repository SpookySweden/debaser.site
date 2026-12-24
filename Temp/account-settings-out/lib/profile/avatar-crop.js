"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DEFAULT_AVATAR_CROP = void 0;
exports.cropPosition = cropPosition;
exports.normalizeAvatarCrop = normalizeAvatarCrop;
exports.mergeAvatarCrop = mergeAvatarCrop;
exports.displayCrop = displayCrop;
exports.versionCrop = versionCrop;
const builtin_account_1 = require("../auth/builtin-account");
/** Every account starts cropped to the middle. */
exports.DEFAULT_AVATAR_CROP = { on: true, x: 50, y: 50 };
/** A position the store will keep: a whole percentage, 0 to 100. */
function cropPosition(value) {
    const number = typeof value === 'number' && Number.isFinite(value) ? value : 50;
    return Math.min(100, Math.max(0, Math.round(number)));
}
/** Whatever a store handed back, as a crop: anything missing or odd reads as the default. */
function normalizeAvatarCrop(value) {
    if (typeof value !== 'object' || value === null)
        return { ...exports.DEFAULT_AVATAR_CROP };
    const row = value;
    return { on: row.on !== false, x: cropPosition(row.x), y: cropPosition(row.y) };
}
/** A patch laid over what is stored, so moving the square never switches the crop off. */
function mergeAvatarCrop(current, patch) {
    return normalizeAvatarCrop({ ...current, ...patch });
}
/**
 * The crop a profile's picture is drawn with, or `null` for "as it always was" - which is what the
 * site's own account (debaser.site) keeps: its picture is never cut.
 */
function displayCrop(profile) {
    if (profile === null || profile === undefined)
        return undefined;
    if (profile.userId === builtin_account_1.SITE_ACCOUNT_ID)
        return null;
    return profile.avatarCrop;
}
/**
 * The same for one picture in the history. The square was placed on the picture on display, so an
 * older drawing is cut to its own middle; the on/off choice holds for every picture.
 */
function versionCrop(profile, versionId) {
    const crop = displayCrop(profile);
    if (crop === null || crop === undefined || versionId === profile?.avatar.currentVersionId)
        return crop;
    return { ...crop, x: exports.DEFAULT_AVATAR_CROP.x, y: exports.DEFAULT_AVATAR_CROP.y };
}
