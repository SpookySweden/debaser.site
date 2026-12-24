"use strict";
'use client';
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = AudioTagChooser;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const tags_1 = require("../lib/audio/tags");
const controls_1 = require("../lib/ui/controls");
const AudioTagPill_1 = __importDefault(require("./AudioTagPill"));
const explain_1 = require("../lib/ui/explain");
/**
 * The audio tags of one file, picked.
 *
 * One control for the two places a file is filed from - the browser's own window and the MP3
 * that rides with a post - so a tag is spelled, capped and coloured the same way wherever it is
 * chosen. The pills are the filter's own vocabulary (`../lib/audio/tags`), which is what makes
 * a tag picked here findable in the directory a moment later.
 */
function AudioTagChooser({ id, value, onChange, suggestions = tags_1.STARTER_AUDIO_TAGS }) {
    const [draft, setDraft] = (0, react_1.useState)('');
    const full = value.length >= tags_1.MAX_AUDIO_TAGS;
    function toggle(label) {
        const key = (0, tags_1.audioTagKey)(label);
        if (key.length === 0)
            return;
        if (value.some((tag) => (0, tags_1.audioTagKey)(tag) === key)) {
            onChange(value.filter((tag) => (0, tags_1.audioTagKey)(tag) !== key));
            return;
        }
        if (full)
            return;
        onChange((0, tags_1.normaliseAudioTags)([...value, label]));
    }
    /** The tags picked that are not already offered as pills. */
    const extra = value.filter((tag) => !suggestions.some((starter) => (0, tags_1.audioTagKey)(starter) === (0, tags_1.audioTagKey)(tag)));
    return ((0, jsx_runtime_1.jsxs)("div", { className: "mt-2", children: [(0, jsx_runtime_1.jsxs)("div", { className: "flex flex-wrap items-center gap-1 text-label font-bold text-ink", children: [(0, jsx_runtime_1.jsxs)("span", { children: ["TAGS (", value.length, "/", tags_1.MAX_AUDIO_TAGS, "):"] }), suggestions.map((tag) => ((0, jsx_runtime_1.jsx)(AudioTagPill_1.default, { tag: tag, compact: true, active: value.some((picked) => (0, tags_1.audioTagKey)(picked) === (0, tags_1.audioTagKey)(tag)), onToggle: () => toggle(tag) }, tag))), extra.map((tag) => ((0, jsx_runtime_1.jsx)(AudioTagPill_1.default, { tag: tag, compact: true, active: true, onToggle: () => toggle(tag) }, tag)))] }), (0, jsx_runtime_1.jsxs)("div", { className: "mt-1 flex flex-wrap items-center gap-2", children: [(0, jsx_runtime_1.jsx)("label", { htmlFor: `${id}-tag`, className: "text-label font-bold text-ink", children: "ANOTHER TAG:" }), (0, jsx_runtime_1.jsx)("input", { id: `${id}-tag`, value: draft, onChange: (event) => setDraft(event.target.value), onKeyDown: (event) => {
                            if (event.key !== 'Enter')
                                return;
                            event.preventDefault();
                            toggle(draft);
                            setDraft('');
                        }, placeholder: "e.g. DRONE", className: `${controls_1.FIELD_TIGHT} w-32 max-sm:w-full` }), (0, jsx_runtime_1.jsx)("button", { type: "button", onClick: () => {
                            toggle(draft);
                            setDraft('');
                        }, className: controls_1.PLATE, ...(0, explain_1.explain)('Picks the tag typed in the box for this file.', 'Kept when you save or file it. Enter does the same, and a tag already picked is unpicked instead.'), children: "[ + ADD ]" }), full ? (0, jsx_runtime_1.jsxs)("span", { className: "bg-bubble-pale px-1 text-label font-bold text-ink-bar", children: ["MAX ", tags_1.MAX_AUDIO_TAGS, "."] }) : null] })] }));
}
