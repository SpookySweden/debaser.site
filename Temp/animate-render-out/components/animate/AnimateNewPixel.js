'use client';
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = AnimateNewPixel;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const engine_1 = require("../../lib/animate/engine");
const pixel_1 = require("../../lib/animate/pixel");
const on_disk_1 = require("../../lib/ui/art/on-disk");
const slots_1 = require("../../lib/ui/art/slots");
const controls_1 = require("../../lib/ui/controls");
const explain_1 = require("../../lib/ui/explain");
/** What the build knows of a slot's file: there (true), looked for and missing (false), or not watched (null). */
function onDisk(path) {
    const served = `/${path}`;
    if ((0, on_disk_1.artOnDisk)(served))
        return true;
    if ((0, on_disk_1.artNotDrawn)(served))
        return false;
    return null;
}
function SideField({ label, value, onChange }) {
    return ((0, jsx_runtime_1.jsxs)("label", { className: "flex flex-col gap-0.5", children: [label, (0, jsx_runtime_1.jsx)("input", { type: "number", value: value, min: 1, max: pixel_1.MAX_PIXEL_SIDE, "aria-label": `${label} in pixels`, onChange: (event) => onChange(Math.max(1, Math.min(pixel_1.MAX_PIXEL_SIDE, Math.round(Number(event.target.value)) || 1))), className: "frame w-20 bg-paper px-1 py-0.5 font-mono text-key text-ink outline-none focus:outline-2 focus:outline-dotted focus:outline-focus-ring" })] }));
}
/**
 * NEW PROJECT's PIXEL side (SPEC-pixel-mode.md): a square size in one press, any width and height up to 512, or DRAW FOR A SLOT, which
 * makes a canvas at exactly the size `npm run art` checks that slot's file against and names it after the slot. It only makes an empty
 * canvas: the drawing is the person's, and placing the file in the site stays a session's job.
 */
function AnimateNewPixel({ onMade }) {
    const [size, setSize] = (0, react_1.useState)({ width: 64, height: 64, square: null });
    const [slotsOpen, setSlotsOpen] = (0, react_1.useState)(false);
    const slots = (0, react_1.useMemo)(() => (slotsOpen ? (0, pixel_1.slotChoices)(slots_1.ART_SLOTS, slots_1.naturalSize, onDisk) : []), [slotsOpen]);
    const make = (name, width, height, slot = null) => void (0, engine_1.getEngine)().newPixelProject(name, width, height, slot).then(onMade);
    return ((0, jsx_runtime_1.jsxs)("div", { className: "mb-2 flex flex-col gap-2", "data-animate-new-pixel": true, children: [(0, jsx_runtime_1.jsx)("div", { className: "flex flex-wrap items-center gap-1", children: pixel_1.PIXEL_SIZES.map((n) => ((0, jsx_runtime_1.jsxs)("button", { type: "button", className: size.square === n ? controls_1.PLATE_PRESSED : controls_1.PLATE_MEDIUM, "aria-pressed": size.square === n, "data-animate-pixel-size": n, onClick: () => {
                        setSize((0, pixel_1.chooseSquare)(n));
                        make(`PIXEL ${n}`, n, n);
                    }, ...(0, explain_1.explain)(`Starts a new pixel project ${n} by ${n} pixels.`, 'The one you are in is saved in this browser first.'), children: ["[ ", n, " ]"] }, n))) }), (0, jsx_runtime_1.jsxs)("form", { className: "flex flex-wrap items-end gap-2", onSubmit: (event) => {
                    event.preventDefault();
                    make(`PIXEL ${size.width} X ${size.height}`, size.width, size.height);
                }, children: [(0, jsx_runtime_1.jsx)(SideField, { label: "WIDE", value: size.width, onChange: (width) => setSize((0, pixel_1.typeSide)(size, 'width', width)) }), (0, jsx_runtime_1.jsx)(SideField, { label: "TALL", value: size.height, onChange: (height) => setSize((0, pixel_1.typeSide)(size, 'height', height)) }), (0, jsx_runtime_1.jsx)("button", { type: "submit", className: controls_1.PLATE_MEDIUM, ...(0, explain_1.explain)('Starts a new pixel project at the width and height typed beside it, up to 512 a side.', 'The one you are in is saved in this browser first.'), children: "[ NEW PIXEL ]" })] }), (0, jsx_runtime_1.jsx)("div", { children: (0, jsx_runtime_1.jsx)("button", { type: "button", className: slotsOpen ? controls_1.PLATE_PRESSED : controls_1.PLATE_MEDIUM, "aria-pressed": slotsOpen, "aria-expanded": slotsOpen, onClick: () => setSlotsOpen(!slotsOpen), ...(0, explain_1.explain)('Lists the places on the site that take a drawing of yours, each with the exact size its file must be.', 'Choosing one opens a canvas at that size, named after it.'), children: "[ DRAW FOR A SLOT ]" }) }), slotsOpen && ((0, jsx_runtime_1.jsx)("ul", { className: "flex max-h-72 flex-col gap-1 overflow-y-auto", "data-animate-slot-list": true, children: slots.map((slot) => ((0, jsx_runtime_1.jsxs)("li", { className: "flex flex-wrap items-center gap-2", "data-animate-slot": slot.id, children: [(0, jsx_runtime_1.jsxs)("span", { className: "min-w-0 flex-1", children: [(0, jsx_runtime_1.jsxs)("span", { className: "block truncate", children: [slot.label.toUpperCase(), slot.waiting === true && (0, jsx_runtime_1.jsx)("span", { className: "text-accent-ink", children: " WAITING" })] }), (0, jsx_runtime_1.jsxs)("span", { className: "block truncate font-mono text-label", children: [slot.file, " ", slot.width, " x ", slot.height] })] }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: controls_1.PLATE_MEDIUM, onClick: () => make(slot.label.toUpperCase(), slot.width, slot.height, { id: slot.id, file: (0, pixel_1.slotFileName)(slot.file) }), ...(0, explain_1.explain)(`Opens a new ${slot.width} by ${slot.height} pixel canvas for ${slot.label.toLowerCase()}.`, `Its file is ${slot.file}; once drawn, a session places it in the site.`), children: "[ DRAW ]" })] }, slot.id))) }))] }));
}
