'use client';
"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = ProfileCustomiserPictureTab;
const jsx_runtime_1 = require("react/jsx-runtime");
const avatar_catalogue_1 = require("../lib/profile/avatar-catalogue");
const visibility_1 = require("../lib/profile/visibility");
const controls_1 = require("../lib/ui/controls");
const ProfileAvatar_1 = __importDefault(require("./ProfileAvatar"));
const ProfileCustomiserOptionsTabs_1 = require("./ProfileCustomiserOptionsTabs");
const ProfilePictureSearch_1 = __importDefault(require("./ProfilePictureSearch"));
const SheetImage_1 = __importDefault(require("./SheetImage"));
const TimeStamp_1 = __importDefault(require("./TimeStamp"));
const avatar_crop_1 = require("../lib/profile/avatar-crop");
const AvatarCropEditor_1 = __importDefault(require("./AvatarCropEditor"));
const ChooseFileKey_1 = __importDefault(require("./ChooseFileKey"));
const explain_1 = require("../lib/ui/explain");
/**
 * The picture tab: choose the drawing, describe the change, file it as a version.
 *
 * Filing never overwrites: the new drawing becomes the next version and the old
 * ones stay in the history with the comments that were written against them.
 */
function ProfileCustomiserPictureTab({ profile, pendingSrc, cataloguePictures = [], onSelectSrc, note, onNoteChange, onUpload, onFileVersion, onRestore, onCropChange, busy, uploadMessage, }) {
    /** debaser.site's picture is never cut, so it has no crop to set. */
    const crop = (0, avatar_crop_1.displayCrop)(profile);
    const current = (0, visibility_1.currentAvatarVersion)(profile);
    const versions = (0, visibility_1.avatarVersionsNewestFirst)(profile);
    /** The site's sheets, then the catalogue's pictures that are not those same sheets. */
    const offered = [
        ...avatar_catalogue_1.SITE_PICTURES,
        ...cataloguePictures
            .filter((tile) => !avatar_catalogue_1.SITE_PICTURES.some((picture) => picture.src === tile.preview.src))
            .map((tile) => ({ id: tile.id, label: tile.label, src: tile.preview.src, alt: tile.preview.alt, width: tile.preview.width, height: tile.preview.height })),
    ];
    const nextVersion = profile.avatar.versions.length + 1;
    return ((0, jsx_runtime_1.jsxs)("div", { className: "space-y-3", children: [(0, jsx_runtime_1.jsx)("div", { className: "p-3", children: (0, jsx_runtime_1.jsxs)("div", { className: "flex flex-wrap items-start gap-3", children: [(0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsx)("p", { className: ProfileCustomiserOptionsTabs_1.CUSTOMISER_NOTE, children: "CURRENT" }), (0, jsx_runtime_1.jsx)(ProfileAvatar_1.default, { version: current, displayName: profile.displayName, size: 140, crop: (0, avatar_crop_1.displayCrop)(profile) })] }), (0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsx)("p", { className: ProfileCustomiserOptionsTabs_1.CUSTOMISER_NOTE, children: "NEW" }), pendingSrc === null ? ((0, jsx_runtime_1.jsx)("div", { className: "flex aspect-square w-[140px] items-center justify-center frame bg-ice-pale p-2 text-center", children: (0, jsx_runtime_1.jsx)("span", { className: "text-label font-bold text-ink", children: "NOTHING CHOSEN" }) })) : ((0, jsx_runtime_1.jsx)(ProfileAvatar_1.default, { version: {
                                        id: 'pending',
                                        version: nextVersion,
                                        src: pendingSrc,
                                        alt: 'Pending profile picture',
                                        note,
                                        createdAt: new Date().toISOString(),
                                    }, displayName: profile.displayName, size: 140, crop: (0, avatar_crop_1.versionCrop)(profile, 'pending') }))] }), (0, jsx_runtime_1.jsxs)("div", { className: "min-w-0 flex-1 basis-64 space-y-2", children: [(0, jsx_runtime_1.jsxs)("p", { className: ProfileCustomiserOptionsTabs_1.CUSTOMISER_NOTE, children: ["UPLOAD (MAX ", Math.round(avatar_catalogue_1.MAX_AVATAR_BYTES / (1024 * 1024)), "MB)"] }), (0, jsx_runtime_1.jsx)(ChooseFileKey_1.default, { id: "customise-upload", accept: avatar_catalogue_1.AVATAR_ACCEPT, label: `Choose a picture to upload, up to ${Math.round(avatar_catalogue_1.MAX_AVATAR_BYTES / (1024 * 1024))}MB`, onChoose: onUpload }), uploadMessage === null ? null : (0, jsx_runtime_1.jsx)("p", { className: "text-label font-bold text-ink", children: uploadMessage })] })] }) }), (0, jsx_runtime_1.jsxs)("div", { className: "p-3", children: [(0, jsx_runtime_1.jsx)("p", { className: ProfileCustomiserOptionsTabs_1.CUSTOMISER_NOTE, children: "OR PICK ONE:" }), offered.length === 0 ? ((0, jsx_runtime_1.jsx)("p", { className: "mt-2 text-label text-ink", children: "NONE YET." })) : ((0, jsx_runtime_1.jsx)("ul", { className: "mt-2 flex flex-wrap gap-2", children: offered.map((picture) => ((0, jsx_runtime_1.jsx)("li", { children: (0, jsx_runtime_1.jsxs)("button", { type: "button", onClick: () => onSelectSrc(picture.src), ...(0, explain_1.explain)('Picks this picture as your next profile picture, shown above as a preview.', 'Nothing changes until you press FILE AS. Pictures here are the site\'s own and ones people filed.'), className: `flex cursor-pointer items-center gap-2 p-1 text-label ${pendingSrc === picture.src
                                    ? 'key key-fill [--key-fill:var(--color-ink)] text-paper'
                                    : 'key'}`, children: [(0, jsx_runtime_1.jsx)("span", { className: "inline-flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-none border border-ink-plate bg-paper", children: (0, jsx_runtime_1.jsx)(SheetImage_1.default, { src: picture.src, alt: picture.alt, width: picture.width, height: picture.height, sizes: "48px" }) }), picture.label] }) }, picture.id))) })), (0, jsx_runtime_1.jsx)(ProfilePictureSearch_1.default, { pendingSrc: pendingSrc, onSelectSrc: onSelectSrc }), (0, jsx_runtime_1.jsx)("label", { className: `${ProfileCustomiserOptionsTabs_1.CUSTOMISER_NOTE} mt-3 block`, htmlFor: "customise-note", children: "NOTE" }), (0, jsx_runtime_1.jsx)("textarea", { id: "customise-note", value: note, onChange: (event) => onNoteChange(event.target.value), rows: 2, placeholder: "what changed?", className: controls_1.FIELD }), (0, jsx_runtime_1.jsx)("div", { className: "mt-2 flex flex-wrap items-center gap-2", children: (0, jsx_runtime_1.jsx)("span", { children: (0, jsx_runtime_1.jsx)("button", { type: "button", onClick: onFileVersion, disabled: busy || pendingSrc === null, className: controls_1.PLATE_LARGE, ...(0, explain_1.explain)(`Files the picture you picked or uploaded as your profile picture, numbered P${nextVersion}.`, 'Earlier pictures stay under HISTORY, where USE THIS ONE brings one back.', explain_1.NOTE.others), children: busy ? '[ WORKING... ]' : `[ FILE AS P${nextVersion} ]` }) }) })] }), current === undefined || crop === null || crop === undefined ? null : ((0, jsx_runtime_1.jsxs)("div", { className: "p-3", children: [(0, jsx_runtime_1.jsx)("p", { className: ProfileCustomiserOptionsTabs_1.CUSTOMISER_NOTE, children: "CROP" }), (0, jsx_runtime_1.jsx)("div", { className: "mt-1", children: (0, jsx_runtime_1.jsx)(AvatarCropEditor_1.default, { src: current.src, crop: crop, onChange: onCropChange, disabled: busy }) })] })), versions.length === 0 ? null : ((0, jsx_runtime_1.jsxs)("div", { className: "p-3", children: [(0, jsx_runtime_1.jsx)("p", { className: ProfileCustomiserOptionsTabs_1.CUSTOMISER_NOTE, children: "HISTORY" }), (0, jsx_runtime_1.jsx)("ul", { className: "mt-2 space-y-2", children: versions.map((version) => ((0, jsx_runtime_1.jsxs)("li", { className: "flex flex-wrap items-start gap-3 p-2", children: [(0, jsx_runtime_1.jsx)(ProfileAvatar_1.default, { version: version, displayName: profile.displayName, size: 80, hideVersionLabel: true, crop: (0, avatar_crop_1.versionCrop)(profile, version.id) }), (0, jsx_runtime_1.jsxs)("div", { className: "min-w-0 flex-1 text-label text-ink", children: [(0, jsx_runtime_1.jsxs)("p", { className: "font-bold", children: ["P", version.version, version.id === profile.avatar.currentVersionId ? ' (CURRENT)' : '', " ::", ' ', (0, jsx_runtime_1.jsx)(TimeStamp_1.default, { at: version.createdAt }), " :: ", (0, visibility_1.commentCountForVersion)(profile, version), " COMMENTS"] }), version.note.length === 0 ? null : (0, jsx_runtime_1.jsx)("p", { className: "mt-1", children: version.note }), version.restoredFromVersion === undefined ? null : ((0, jsx_runtime_1.jsxs)("p", { className: "mt-1", children: ["COPIED FROM P", version.restoredFromVersion] }))] }), version.id === profile.avatar.currentVersionId ? null : ((0, jsx_runtime_1.jsx)("button", { type: "button", onClick: () => onRestore(version.id), disabled: busy, className: controls_1.PLATE_LARGE, ...(0, explain_1.explain)('Makes this earlier picture your profile picture again.', 'Nothing is lost: the others stay in HISTORY.', explain_1.NOTE.others), children: "[ USE THIS ONE ]" }))] }, version.id))) })] }))] }));
}
