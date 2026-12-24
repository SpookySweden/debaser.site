'use client';
"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = AnimateSoundPanel;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const sound_1 = require("../../lib/animate/sound");
const store_1 = require("../../lib/animate/store");
const controls_1 = require("../../lib/ui/controls");
const AnimatePanels_1 = require("./AnimatePanels");
const AnimateSlider_1 = __importDefault(require("./AnimateSlider"));
const explain_1 = require("../../lib/ui/explain");
/** The sound for this shot: one file, where it starts, how loud, and whether stepping through frames plays it. */
function AnimateSoundPanel() {
    const track = (0, store_1.useStudio)((state) => state.project.audio);
    const scrub = (0, store_1.useStudio)((state) => state.settings.scrubSound);
    (0, store_1.useStudio)((state) => state.soundReady);
    const file = (0, react_1.useRef)(null);
    const buffer = (0, sound_1.soundBuffer)(track);
    return ((0, jsx_runtime_1.jsx)(AnimatePanels_1.AnimatePanelFrame, { title: "SOUND", children: (0, jsx_runtime_1.jsxs)("div", { className: "flex flex-col gap-2", children: [(0, jsx_runtime_1.jsxs)("div", { className: "flex flex-wrap items-center gap-2", children: [(0, jsx_runtime_1.jsxs)("button", { type: "button", className: controls_1.PLATE_MEDIUM, onClick: () => file.current?.click(), ...(0, explain_1.explain)(track === null ? 'Picks an audio file to play along with this shot.' : 'Picks another audio file in place of this sound.', 'It is kept in this browser with the project.'), children: ["[ ", track === null ? 'ADD A SOUND' : 'CHANGE THE SOUND', " ]"] }), track !== null && ((0, jsx_runtime_1.jsx)("button", { type: "button", className: controls_1.PLATE_MEDIUM, onClick: sound_1.removeSound, ...(0, explain_1.explain)('Takes the sound out of this shot.', 'UNDO brings it back.'), children: "[ REMOVE ]" })), (0, jsx_runtime_1.jsx)("input", { ref: file, id: "animate-sound-file", type: "file", accept: "audio/*", className: "sr-only", tabIndex: -1, "aria-label": "Sound file", onChange: (event) => {
                                const chosen = event.target.files?.[0];
                                event.target.value = '';
                                if (chosen !== undefined)
                                    void (0, sound_1.loadSound)(chosen);
                            } })] }), track !== null && ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsxs)("p", { className: "truncate", title: track.name, children: [track.name, buffer !== null ? ` (${Math.round(buffer.duration * 10) / 10} S)` : ''] }), (0, jsx_runtime_1.jsxs)("label", { className: "flex items-center gap-2", children: ["STARTS ON FRAME", (0, jsx_runtime_1.jsx)("input", { type: "number", min: 1, value: track.frame + 1, "aria-label": "The frame the sound starts on", onChange: (event) => (0, sound_1.changeSound)({ frame: Math.max(0, (Math.round(Number(event.target.value)) || 1) - 1) }), className: "frame w-20 bg-paper px-1 py-0.5 font-mono text-key text-ink outline-none focus:outline-2 focus:outline-dotted focus:outline-focus-ring" })] }), (0, jsx_runtime_1.jsx)(AnimateSlider_1.default, { label: "VOLUME", min: 0, max: 1, step: 0.05, value: track.volume, percent: true, onChange: (volume) => (0, sound_1.changeSound)({ volume }) })] })), (0, jsx_runtime_1.jsxs)("label", { className: "flex items-center gap-2", children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: scrub, onChange: (event) => (0, store_1.updateSettings)({ scrubSound: event.target.checked }) }), "STEPPING THROUGH FRAMES PLAYS THE SOUND"] })] }) }));
}
