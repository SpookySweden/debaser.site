"use strict";
'use client';
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ProfileTagsTab = ProfileTagsTab;
const jsx_runtime_1 = require("react/jsx-runtime");
const tag_vocabulary_1 = require("../lib/forum/tag-vocabulary");
const controls_1 = require("../lib/ui/controls");
const ProfileCustomiserOptionsTabs_1 = require("./ProfileCustomiserOptionsTabs");
const ProfileName_1 = __importDefault(require("./ProfileName"));
const TagBadge_1 = require("./TagBadge");
const explain_1 = require("../lib/ui/explain");
/**
 * The tags other users gave you, and which of them visitors may see.
 *
 * The global switch (the PRIVACY tab's) is said once, at the top, and only when it is hiding them.
 * Each tag's own key says what it will do, so there is no visible/hidden readback beside it.
 */
function ProfileTagsTab({ profile, busy, onSetHidden, onRemove, onSetAllHidden }) {
    return ((0, jsx_runtime_1.jsxs)("div", { className: "p-3", children: [profile.visibility.showTags ? null : (0, jsx_runtime_1.jsx)("p", { className: `${ProfileCustomiserOptionsTabs_1.CUSTOMISER_NOTE} mb-2`, children: "HIDDEN FROM VISITORS" }), profile.tags.length === 0 ? ((0, jsx_runtime_1.jsx)("p", { className: "text-label font-bold text-ink", children: "NONE YET." })) : ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsxs)("div", { className: "flex flex-wrap gap-1", children: [(0, jsx_runtime_1.jsx)("button", { type: "button", onClick: () => onSetAllHidden(false), disabled: busy, className: controls_1.PLATE_LARGE, ...(0, explain_1.explain)('Shows every tag people gave you on your profile.', 'Saved at once. The TAGS switch in PRIVACY still hides them all while it is off.', explain_1.NOTE.others), children: "[ SHOW ALL ]" }), (0, jsx_runtime_1.jsx)("button", { type: "button", onClick: () => onSetAllHidden(true), disabled: busy, className: controls_1.PLATE_LARGE, ...(0, explain_1.explain)('Hides every tag people gave you from your profile.', 'Saved at once. The tags stay here, and SHOW brings any back.'), children: "[ HIDE ALL ]" })] }), (0, jsx_runtime_1.jsx)("ul", { className: "mt-2 space-y-2", children: profile.tags.map((tag) => ((0, jsx_runtime_1.jsxs)("li", { className: "rule-pixel p-2", children: [(0, jsx_runtime_1.jsx)("div", { className: "flex flex-wrap items-center justify-between gap-2", children: (0, jsx_runtime_1.jsxs)("span", { className: (0, TagBadge_1.tagChipClasses)({ id: tag.id, kind: 'user', label: tag.label }), children: [(0, jsx_runtime_1.jsx)(TagBadge_1.TagMark, { colour: (0, TagBadge_1.tagMarkColourFromColour)(tag.colour ?? (0, tag_vocabulary_1.tagColour)(tag.label)) }), tag.label] }) }), (0, jsx_runtime_1.jsxs)("p", { className: "mt-1 text-label text-ink", children: ["FROM ", (0, jsx_runtime_1.jsx)(ProfileName_1.default, { author: tag.givenBy, children: tag.givenBy.displayName.toUpperCase() })] }), (0, jsx_runtime_1.jsxs)("div", { className: "mt-1 flex flex-wrap gap-1", children: [(0, jsx_runtime_1.jsx)("button", { type: "button", onClick: () => onSetHidden(tag.id, !tag.hidden), disabled: busy, className: controls_1.PLATE_LARGE, ...(0, explain_1.explain)(tag.hidden ? 'Shows this tag on your profile.' : 'Hides this tag from your profile; it stays here.', 'Saved at once.'), children: tag.hidden ? '[ SHOW ]' : '[ HIDE ]' }), (0, jsx_runtime_1.jsx)("button", { type: "button", onClick: () => onRemove(tag.id), disabled: busy, className: controls_1.PLATE_LARGE, ...(0, explain_1.explain)('Removes this tag from your profile altogether.', 'To get it back, somebody would have to give it again.', explain_1.NOTE.undo), children: "[ REMOVE ]" })] })] }, tag.id))) })] }))] }));
}
