'use client';
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = AnimateExportPanel;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const export_1 = require("../../lib/animate/export");
const pixel_1 = require("../../lib/animate/pixel");
const pixel_export_1 = require("../../lib/animate/pixel-export");
const store_1 = require("../../lib/animate/store");
const controls_1 = require("../../lib/ui/controls");
const AnimatePanels_1 = require("./AnimatePanels");
const explain_1 = require("../../lib/ui/explain");
const SCALES = [
    { scale: 1, label: '100%' },
    { scale: 0.5, label: '50%' },
    { scale: 0.25, label: '25%' },
];
/** A pixel project grows in whole steps only, so each pixel is an exact square block (PIXEL MODE push 4). */
const PIXEL_SIZES = pixel_export_1.PIXEL_SCALES.map((scale) => ({ scale, label: `${scale}X` }));
/** Exports. Built in this browser and saved where the person says. */
function AnimateExportPanel() {
    const project = (0, store_1.useStudio)((state) => state.project);
    const pixel = project.pixel !== undefined;
    const slot = project.pixel?.slot ?? null;
    const [scale, setScale] = (0, react_1.useState)(pixel ? 1 : 0.5);
    const [rangeOnly, setRangeOnly] = (0, react_1.useState)(project.range !== null);
    // A pixel drawing's sheet is see-through (the stage shows a checkerboard behind it), so its exports are too unless asked otherwise.
    const [transparent, setTransparent] = (0, react_1.useState)(pixel);
    const progress = (0, store_1.useStudio)((state) => state.exportProgress);
    const sizes = pixel ? PIXEL_SIZES : SCALES;
    const shown = sizes.some((item) => item.scale === scale) ? scale : sizes[0].scale;
    const { w, h } = (0, export_1.exportSize)(project, shown);
    const run = (kind) => void (0, export_1.startExport)(kind, { scale: shown, rangeOnly, transparent });
    const key = (kind, label, what, more) => ((0, jsx_runtime_1.jsxs)("button", { type: "button", className: controls_1.PLATE_MEDIUM, disabled: progress !== null, onClick: () => run(kind), ...(0, explain_1.explain)(what, more), children: ["[ ", label, " ]"] }));
    return ((0, jsx_runtime_1.jsx)(AnimatePanels_1.AnimatePanelFrame, { title: "EXPORT", children: (0, jsx_runtime_1.jsxs)("div", { className: "flex flex-col gap-2", children: [(0, jsx_runtime_1.jsxs)("div", { role: "group", "aria-label": "Size", className: "flex flex-wrap items-center gap-1", children: [(0, jsx_runtime_1.jsx)("span", { children: "SIZE" }), sizes.map((item) => ((0, jsx_runtime_1.jsxs)("button", { type: "button", className: shown === item.scale ? controls_1.PLATE_PRESSED : controls_1.PLATE_MEDIUM, "aria-pressed": shown === item.scale, onClick: () => setScale(item.scale), ...(pixel
                                ? (0, explain_1.explain)(`Exports each pixel as a ${item.scale} by ${item.scale} square.`, 'Hard edges at every size: nothing is blurred. The size in pixels shows beside the keys.')
                                : (0, explain_1.explain)(`Exports at ${item.label.replace('%', ' percent')} of the sheet's size.`, 'Smaller makes a lighter file. The size in pixels shows beside the keys.')), children: ["[ ", item.label, " ]"] }, item.scale))), (0, jsx_runtime_1.jsxs)("span", { "data-animate-export-size": true, children: [w, " x ", h] })] }), (0, jsx_runtime_1.jsxs)("label", { className: "flex items-center gap-2", children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: rangeOnly, disabled: project.range === null, onChange: (event) => setRangeOnly(event.target.checked) }), "ONLY THE IN/OUT RANGE"] }), (0, jsx_runtime_1.jsxs)("label", { className: "flex items-center gap-2", children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: transparent, onChange: (event) => setTransparent(event.target.checked) }), pixel ? 'SEE-THROUGH (PNG, GIF, SHEET)' : 'PNG WITH NO PAPER'] }), (0, jsx_runtime_1.jsxs)("div", { className: "flex flex-wrap items-center gap-2", children: [pixel && key('still', 'PNG', 'Saves the frame on screen as one PNG picture.', 'At the size picked above, every pixel a hard square.'), key('gif', 'GIF', 'Builds an animated GIF and saves it where you choose.', pixel ? 'In the drawing’s exact colours when it has 256 or fewer; see-through when ticked.' : 'It has the paper behind it and no sound.'), pixel && key('sheet', 'SPRITE SHEET', 'Saves every different frame side by side in one PNG, with a JSON file saying where each sits and how long it shows.', 'In the shape Aseprite’s sheet export writes, so game tools read it. Both come in one zip.'), key('png', 'PNG FRAMES', 'Builds one PNG picture per frame, in a zip, and saves it where you choose.', pixel ? 'At the size picked above.' : 'Tick PNG WITH NO PAPER for a see-through background.'), key('mp4', 'MP4', 'Builds an MP4 video and saves it where you choose.', 'With the sound if this browser can; if not, it says so.'), key('webm', 'WEBM', 'Builds a WebM video and saves it where you choose.', 'With the sound if this browser can; if not, it says so.'), progress !== null && ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("span", { role: "status", children: progress }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: controls_1.PLATE_MEDIUM, onClick: export_1.stopExport, ...(0, explain_1.explain)('Stops the export that is being built.', 'Your project is not changed.'), children: "[ STOP ]" })] }))] }), slot !== null && ((0, jsx_runtime_1.jsxs)("div", { className: "flex flex-wrap items-center gap-2", "data-animate-export-slot": true, children: [key('slot', 'EXPORT FOR SLOT', `Saves the frame on screen as ${(0, pixel_1.slotFileName)(slot.file)}, at exactly ${project.width} x ${project.height}, see-through.`, `That is the file and size the art slot waits for. Put it in place as ${slot.file}.`), (0, jsx_runtime_1.jsxs)("span", { children: [(0, pixel_1.slotFileName)(slot.file), " AT ", project.width, " x ", project.height] })] }))] }) }));
}
