'use client';
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = AnimateSlider;
const jsx_runtime_1 = require("react/jsx-runtime");
/** A labelled slider. Arrow keys work on it when it has focus, and its value is always written out. */
function AnimateSlider({ label, min, max, step, value, onChange, percent = false, curve = false, unit = '' }) {
    const toTrack = (v) => (curve ? Math.sqrt((v - min) / (max - min)) * 100 : v);
    const fromTrack = (t) => (curve ? min + (t / 100) ** 2 * (max - min) : t);
    const shown = percent ? `${Math.round(value * 100)}%` : `${Math.round(value * 100) / 100}${unit}`;
    return ((0, jsx_runtime_1.jsxs)("label", { className: "flex w-full min-w-32 flex-col gap-0.5 text-key", children: [(0, jsx_runtime_1.jsxs)("span", { className: "flex justify-between", children: [(0, jsx_runtime_1.jsx)("span", { children: label }), (0, jsx_runtime_1.jsx)("span", { children: shown })] }), (0, jsx_runtime_1.jsx)("input", { type: "range", min: curve ? 0 : min, max: curve ? 100 : max, step: curve ? 0.5 : step, value: toTrack(value), "aria-label": label, "aria-valuetext": shown, onChange: (event) => onChange(fromTrack(Number(event.target.value))), className: "h-5 w-full cursor-pointer accent-bubble" })] }));
}
