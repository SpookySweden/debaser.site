'use client';
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = AnimateHuePanel;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const pixel_effects_1 = require("../../lib/animate/pixel-effects");
const store_1 = require("../../lib/animate/store");
const controls_1 = require("../../lib/ui/controls");
const explain_1 = require("../../lib/ui/explain");
const AnimatePanels_1 = require("./AnimatePanels");
const ROWS = [
    { key: 'hue', label: 'HUE', most: 180, what: 'Turns every colour round the colour wheel, in degrees. Greys stay grey.' },
    { key: 'strength', label: 'STRENGTH', most: 100, what: 'Makes colours stronger or weaker: -100 is grey.' },
    { key: 'lightness', label: 'LIGHTNESS', most: 100, what: 'Makes colours lighter or darker: -100 is black, 100 is white.' },
];
const close = () => store_1.useStudio.setState({ panel: 'none' });
/** The typed number. What is being typed is held as typed, so a minus sign on its own isn't written over with 0. */
function NumberBox({ label, most, value, onNumber }) {
    const [typed, setTyped] = (0, react_1.useState)(null);
    return ((0, jsx_runtime_1.jsx)("input", { type: "number", "aria-label": `${label} number`, min: -most, max: most, value: typed ?? value, onChange: (event) => {
            setTyped(event.target.value);
            if (event.target.value !== '')
                onNumber(Number(event.target.value));
        }, onBlur: () => setTyped(null), className: "frame w-24 bg-paper px-1 py-0.5 font-mono text-title text-ink outline-none focus:outline-2 focus:outline-dotted focus:outline-focus-ring" }));
}
/** HUE, LIGHTNESS: three sliders, each with its typed number, seen on the sheet as they move; APPLY lays it, CANCEL leaves every pixel. */
function AnimateHuePanel() {
    const shift = (0, pixel_effects_1.useEffects)((state) => state.shift);
    const selected = (0, store_1.useStudio)((state) => state.hasSelection);
    return ((0, jsx_runtime_1.jsx)(AnimatePanels_1.AnimatePanelFrame, { title: "HUE, LIGHTNESS", children: (0, jsx_runtime_1.jsxs)("div", { className: "flex flex-col gap-3 text-title", "data-animate-hue": true, 
            // The studio's keys leave a typed box alone, so Esc is heard here too.
            onKeyDown: (event) => {
                if (event.key === 'Escape') {
                    event.stopPropagation();
                    close();
                }
            }, children: [(0, jsx_runtime_1.jsx)("p", { children: selected ? 'ONLY WHAT IS SELECTED.' : 'THE WHOLE DRAWING.' }), ROWS.map((row) => ((0, jsx_runtime_1.jsxs)("div", { className: "flex items-end gap-2", children: [(0, jsx_runtime_1.jsxs)("label", { className: "flex min-w-0 flex-1 flex-col gap-1", children: [(0, jsx_runtime_1.jsx)("span", { children: row.label }), (0, jsx_runtime_1.jsx)("input", { type: "range", "aria-label": row.label, min: -row.most, max: row.most, step: 1, value: shift[row.key], onChange: (event) => (0, pixel_effects_1.setShift)({ [row.key]: Number(event.target.value) }), className: "h-6 w-full cursor-pointer accent-bubble", ...(0, explain_1.explain)(row.what, 'Seen on the sheet as you drag.') })] }), (0, jsx_runtime_1.jsx)(NumberBox, { label: row.label, most: row.most, value: shift[row.key], onNumber: (value) => (0, pixel_effects_1.setShift)({ [row.key]: value }) })] }, row.key))), (0, jsx_runtime_1.jsxs)("div", { className: "flex flex-wrap gap-2", children: [(0, jsx_runtime_1.jsx)("button", { type: "button", className: controls_1.PLATE_LARGE, onClick: pixel_effects_1.applyShift, ...(0, explain_1.explain)('Lays these colours on the drawing.', 'One UNDO takes it back.'), children: "[ APPLY ]" }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: controls_1.PLATE_LARGE, onClick: close, ...(0, explain_1.explain)('Closes this and leaves every pixel as it was (ESC).', 'Nothing is changed.'), children: "[ CANCEL ]" })] })] }) }));
}
