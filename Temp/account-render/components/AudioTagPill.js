"use strict";
'use client';
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.audioTagHref = audioTagHref;
exports.default = AudioTagPill;
const jsx_runtime_1 = require("react/jsx-runtime");
const link_1 = __importDefault(require("next/link"));
const music_window_1 = require("../lib/audio/music-window");
const tags_1 = require("../lib/audio/tags");
const TagBadge_1 = require("./TagBadge");
const explain_1 = require("../lib/ui/explain");
/**
 * An audio tag, worn as the site's own chip.
 *
 * A track's tags are the same chips a post's tags are - same shape, same colour
 * rule, same square bevel - because they are the same kind of thing: a word
 * somebody put on a file so it can be found again. The only difference is what
 * pressing one does, and that is the caller's choice: on a player inside a thread
 * a pill is a link into the filtered directory, and on the directory's filter bar
 * it is the filter itself.
 */
/** The chip record a label is drawn as: the same shape the board uses. */
function asChip(label) {
    return {
        id: `audio-${(0, tags_1.audioTagKey)(label)}`,
        kind: 'user',
        label: (0, tags_1.audioTagLabel)(label),
        colour: (0, tags_1.audioTagColour)(label),
    };
}
/**
 * Where a tag badge leads: the archive, already filtered to it.
 *
 * On the board's own address, because the archive is a window over the board
 * (`lib/audio/music-window.ts`): a track's tag badge on a post opens the shelf beside the thread
 * instead of walking the reader off it, which is the whole reason the archive is docked now.
 */
function audioTagHref(label) {
    return `${music_window_1.MUSIC_HREF}&tag=${encodeURIComponent((0, tags_1.audioTagKey)(label))}`;
}
function AudioTagPill({ tag, onToggle, active = false, count, compact = false }) {
    const label = (0, tags_1.audioTagLabel)(tag);
    const mark = (0, TagBadge_1.tagMarkColour)(asChip(tag));
    const className = `${(0, TagBadge_1.tagChipClasses)(asChip(tag), compact)} ${active ? 'outline-2 outline-ink' : 'hover:bg-sun hover:text-ink-plate'}`;
    if (onToggle === undefined) {
        return ((0, jsx_runtime_1.jsxs)(link_1.default, { href: audioTagHref(tag), title: `Tracks tagged ${label}`, className: className, children: [(0, jsx_runtime_1.jsx)(TagBadge_1.TagMark, { colour: mark, compact: compact }), label, count === undefined || count === 0 ? null : ` (${count})`] }));
    }
    return ((0, jsx_runtime_1.jsxs)("button", { type: "button", onClick: () => onToggle((0, tags_1.audioTagKey)(tag)), "aria-pressed": active, title: active ? `Stop filtering by ${label}` : `Filter by ${label}`, className: `cursor-pointer ${className}`, ...(0, explain_1.explain)(active ? 'Unpicks this tag for the file.' : 'Picks this tag for the file.', active ? 'The file is not changed until you save or file it.' : 'Kept when you save or file it. Nothing happens once the most tags are picked.'), children: [(0, jsx_runtime_1.jsx)(TagBadge_1.TagMark, { colour: mark, compact: compact }), label, count === undefined || count === 0 ? null : ` (${count})`] }));
}
