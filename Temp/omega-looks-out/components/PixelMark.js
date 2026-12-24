"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = PixelMark;
const jsx_runtime_1 = require("react/jsx-runtime");
const pixel_marks_1 = require("../lib/ui/art/pixel-marks");
/**
 * A pixel-block mark (THE MARKS, SPEC-dock.md step 2; `.claude/rules/art.md`, "The window keys' and the dock's pixel-block
 * marks"): the grid from `pixel-marks.ts` laid out as hard-edged squares. The ink is the key's own colour (`currentColor`),
 * the glint and the shadow come from the theme and the constitution (`.pixel-mark` in globals.css and constitution.css), so the
 * same mark is glass in GLASS, a misprint in RISO and a glow in PHOSPHOR.
 *
 * It is the stand-in of an art slot: callers put it as `ArtMark`'s fallback, so Luke's drawing replaces it the day it lands.
 */
function PixelMark({ grid, blocks }) {
    const mark = (0, pixel_marks_1.buildMark)(grid, blocks);
    const px = mark.size * pixel_marks_1.BLOCK_PX;
    const rects = (name, cells, width, height) => cells.map(([x, y]) => (0, jsx_runtime_1.jsx)("rect", { x: x * pixel_marks_1.BLOCK_PX, y: y * pixel_marks_1.BLOCK_PX, width: width, height: height }, `${name}${x},${y}`));
    return ((0, jsx_runtime_1.jsxs)("svg", { "aria-hidden": "true", className: "pixel-mark", width: px, height: px, viewBox: `0 0 ${px} ${px}`, shapeRendering: "crispEdges", "data-pixel-mark": "", children: [(0, jsx_runtime_1.jsx)("g", { className: "pixel-mark-shade", children: rects('s', mark.shade, pixel_marks_1.BLOCK_PX, pixel_marks_1.BLOCK_PX) }), (0, jsx_runtime_1.jsx)("g", { className: "pixel-mark-ink", children: rects('i', mark.ink, pixel_marks_1.BLOCK_PX, pixel_marks_1.BLOCK_PX) }), (0, jsx_runtime_1.jsxs)("g", { className: "pixel-mark-glint", children: [rects('t', mark.glintTop, pixel_marks_1.BLOCK_PX, 1), rects('l', mark.glintLeft, 1, pixel_marks_1.BLOCK_PX)] })] }));
}
