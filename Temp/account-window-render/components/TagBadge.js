"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.tagChipClasses = tagChipClasses;
exports.TagMark = TagMark;
exports.tagMarkColour = tagMarkColour;
exports.tagMarkColourFromColour = tagMarkColourFromColour;
exports.default = TagBadge;
exports.TagRow = TagRow;
exports.TagLink = TagLink;
const jsx_runtime_1 = require("react/jsx-runtime");
const link_1 = __importDefault(require("next/link"));
const tag_vocabulary_1 = require("../lib/forum/tag-vocabulary");
const colour_1 = require("../lib/ui/colour");
/**
 * Retro tag chips.
 *
 * A tag is a neutral bevelled chip with a small colour **key** in front of its label - the way a list
 * box of this era marked a category - rather than a chip painted wall-to-wall in its colour. Three
 * things come out of that one decision: a board full of tags reads as one board instead of a bag of
 * sweets, the same tag is still the same colour everywhere it appears (the key is the colour, so
 * DESIGN is DESIGN on a post, in the chooser and on a profile), and a colour nobody would have chosen
 * as a *fill* still works as a mark - which is what lets the picker offer sixteen hues without
 * shouting.
 *
 * The project's hard rule is 0px border-radius, so these are square-edged bevelled chips (the Win95
 * tag look), never rounded capsules - `rounded-none` is explicit on purpose.
 */
const CHIP_BASE = 'inline-flex items-center rounded-none border px-1.5 py-0.25 text-label font-bold uppercase tracking-tag';
/**
 * The gap between a chip's mark and its words: one per size, never both on one chip. With both, the sort
 * order of the stylesheet picks the winner rather than the size asked for (docs/theming.md, Traps).
 */
const CHIP_GAP = 'gap-1';
/**
 * The chip itself. The coloured kinds are flat Rose chips; `source` is the retired
 * housekeeping tag and is only outlined, which is how a reader can still tell the two apart at a glance.
 */
const KIND_CLASSES = {
    user: 'bg-bubble-pale text-ink-bar border-bubble-pale',
    category: 'bg-bubble-pale text-ink-bar border-bubble-pale',
    content: 'bg-bubble-pale text-ink-bar border-bubble-pale',
    source: 'bg-sun-pale text-ink border-ink',
};
/** Smaller chip for dense rows (post meta lines, left-hand columns). */
const CHIP_COMPACT = 'gap-0.75 px-1 py-0 text-label tracking-0';
/** Shared chip styling, so the chooser and the badges look identical. */
function tagChipClasses(tag, compact = false) {
    return `${CHIP_BASE} ${KIND_CLASSES[tag.kind]} ${compact ? CHIP_COMPACT : CHIP_GAP}`;
}
/** The key: a small square of the tag's colour, at the weight a mark wears. */
function TagMark({ colour, compact = false }) {
    if (colour === undefined)
        return null;
    return ((0, jsx_runtime_1.jsx)("span", { "aria-hidden": "true", className: `${compact ? 'h-[6px] w-[6px]' : 'h-[8px] w-[8px]'} shrink-0 border border-ena-deep`, style: { backgroundColor: colour } }));
}
/**
 * The colour a tag's key wears: the colour chosen for the label, else the one its label hashes to,
 * at the weight a mark wears. Undefined for the retired housekeeping tags, which carry no colour.
 */
function tagMarkColour(tag) {
    if (tag.kind === 'source')
        return undefined;
    return (0, colour_1.markColour)(tag.colour ?? (0, tag_vocabulary_1.tagColour)(tag.label));
}
/** The same, straight from a colour: what the pickers preview before a tag exists. */
function tagMarkColourFromColour(colour) {
    return (0, colour_1.markColour)(colour);
}
function TagBadge({ tag, count, compact = false }) {
    return ((0, jsx_runtime_1.jsxs)(link_1.default, { href: `/forum#tag-${(0, tag_vocabulary_1.tagKey)(tag.label)}`, title: `Show every post tagged ${tag.label}`, className: `${tagChipClasses(tag, compact)} hover:bg-sun hover:text-ink-plate`, children: [(0, jsx_runtime_1.jsx)(TagMark, { colour: tagMarkColour(tag), compact: compact }), tag.label, count === undefined || count === 0 ? null : ` (${count})`] }));
}
function TagRow({ tags, className, emptyLabel, compact = false, limit }) {
    if (tags.length === 0) {
        return emptyLabel === undefined ? null : ((0, jsx_runtime_1.jsx)("span", { className: "text-label text-ink", children: emptyLabel }));
    }
    const shown = limit === undefined ? tags : tags.slice(0, limit);
    const hidden = tags.length - shown.length;
    return ((0, jsx_runtime_1.jsxs)("div", { className: `flex flex-wrap items-center gap-1 ${className ?? ''}`, children: [shown.map((tag) => ((0, jsx_runtime_1.jsx)(TagBadge, { tag: tag, compact: compact }, tag.id))), hidden > 0 ? (0, jsx_runtime_1.jsxs)("span", { className: "text-label font-bold text-ink", children: ["+", hidden] }) : null] }));
}
/**
 * The same tag, written as one token in a list: `theme:design`.
 *
 * A chip is a button with a border and a label; a token is what a tag list is made of when the list
 * itself is the point - the way a gallery of this kind files `artist:name` and lets a row of ten tags
 * stay one row. The namespace is the first half of what the word means, so it is drawn in the quiet
 * grey and the name keeps the ink; the colour that stands for the tag is the small key in front of
 * it, unchanged. Clicking one filters the board to it, exactly as a chip did.
 */
function TagLink({ tag, className }) {
    return ((0, jsx_runtime_1.jsxs)(link_1.default, { href: `/forum#tag-${(0, tag_vocabulary_1.tagKey)(tag.label)}`, title: `Show every post tagged ${tag.label}`, className: `hit inline-flex items-center gap-0.75 hover:underline ${className ?? ''}`, children: [(0, jsx_runtime_1.jsx)(TagMark, { colour: tagMarkColour(tag), compact: true }), (0, jsx_runtime_1.jsxs)("span", { className: "text-ink", children: [(0, tag_vocabulary_1.tagNamespace)(tag), ":"] }), (0, jsx_runtime_1.jsx)("span", { className: "font-bold", children: (0, tag_vocabulary_1.tagKey)(tag.label) })] }));
}
