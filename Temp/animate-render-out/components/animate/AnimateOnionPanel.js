'use client';
"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = AnimateOnionPanel;
const jsx_runtime_1 = require("react/jsx-runtime");
const engine_1 = require("../../lib/animate/engine");
const project_1 = require("../../lib/animate/project");
const store_1 = require("../../lib/animate/store");
const timeline_1 = require("../../lib/animate/timeline");
const controls_1 = require("../../lib/ui/controls");
const AnimatePanels_1 = require("./AnimatePanels");
const AnimateSlider_1 = __importDefault(require("./AnimateSlider"));
const explain_1 = require("../../lib/ui/explain");
function change(patch) {
    (0, engine_1.getEngine)().tweak((project) => ({ ...project, onion: { ...project.onion, ...patch } }));
}
function Side({ title, which }) {
    const side = (0, store_1.useStudio)((state) => state.project.onion[which]);
    const set = (patch) => change({ [which]: { ...side, ...patch } });
    return ((0, jsx_runtime_1.jsxs)("fieldset", { className: "flex flex-col gap-1", children: [(0, jsx_runtime_1.jsx)("legend", { className: "text-accent-ink", children: title }), (0, jsx_runtime_1.jsxs)("div", { className: "flex flex-wrap items-center gap-3", children: [(0, jsx_runtime_1.jsx)(AnimateSlider_1.default, { label: "HOW MANY", min: 0, max: project_1.MAX_ONION, step: 1, value: side.count, onChange: (count) => set({ count }) }), (0, jsx_runtime_1.jsxs)("label", { className: "flex items-center gap-2", children: ["TINT", (0, jsx_runtime_1.jsx)("input", { type: "color", "aria-label": `${title} tint`, value: side.colour, onChange: (event) => set({ colour: event.target.value }), className: "h-8 w-12 cursor-pointer border-line border-ink bg-paper p-0" })] })] }), side.opacities.slice(0, side.count).map((opacity, i) => ((0, jsx_runtime_1.jsx)(AnimateSlider_1.default, { label: `${i + 1} AWAY`, min: 0, max: 1, step: 0.05, value: opacity, percent: true, onChange: (value) => set({ opacities: side.opacities.map((old, at) => (at === i ? value : old)) }) }, i)))] }));
}
/** Onion skin's settings: counts, tints, an opacity for each neighbour, and how it draws. */
function AnimateOnionPanel() {
    const onion = (0, store_1.useStudio)((state) => state.project.onion);
    return ((0, jsx_runtime_1.jsx)(AnimatePanels_1.AnimatePanelFrame, { title: "ONION SKIN", children: (0, jsx_runtime_1.jsxs)("div", { className: "flex flex-col gap-3", children: [(0, jsx_runtime_1.jsxs)("button", { type: "button", className: onion.on ? controls_1.PLATE_PRESSED : controls_1.PLATE_MEDIUM, "aria-pressed": onion.on, onClick: () => (0, timeline_1.setOnion)(!onion.on), ...(0, explain_1.explain)(onion.on ? 'Turns onion skin off.' : 'Turns onion skin on: the drawings either side show faintly.', 'For lining a drawing up with its neighbours.'), children: ["[ ONION ", onion.on ? 'ON' : 'OFF', " ]"] }), (0, jsx_runtime_1.jsxs)("div", { role: "group", "aria-label": "How it draws", className: "flex flex-wrap items-center gap-1", children: [(0, jsx_runtime_1.jsx)("button", { type: "button", className: onion.mode === 'tint' ? controls_1.PLATE_PRESSED : controls_1.PLATE_MEDIUM, "aria-pressed": onion.mode === 'tint', onClick: () => change({ mode: 'tint' }), ...(0, explain_1.explain)('Shows the neighbouring drawings washed in a tint colour.', 'BEFORE and AFTER each have their own colour below.'), children: "[ TINT ]" }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: onion.mode === 'outline' ? controls_1.PLATE_PRESSED : controls_1.PLATE_MEDIUM, "aria-pressed": onion.mode === 'outline', onClick: () => change({ mode: 'outline' }), ...(0, explain_1.explain)('Shows the neighbouring drawings as outlines.', 'Less cluttered when colour is in the way.'), children: "[ OUTLINE ]" })] }), (0, jsx_runtime_1.jsxs)("label", { className: "flex items-center gap-2", children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: onion.keysOnly, onChange: (event) => change({ keysOnly: event.target.checked }) }), "KEYS ONLY"] }), (0, jsx_runtime_1.jsxs)("label", { className: "flex items-center gap-2", children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: onion.includeCurrent, onChange: (event) => change({ includeCurrent: event.target.checked }) }), "TINT THE CURRENT FRAME TOO"] }), (0, jsx_runtime_1.jsx)(Side, { title: "BEFORE", which: "prev" }), (0, jsx_runtime_1.jsx)(Side, { title: "AFTER", which: "next" })] }) }));
}
