'use client';
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = MapKey;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const map_key_1 = require("../../lib/backdrops/cyclical/map-key");
const sim_1 = require("../../lib/backdrops/cyclical/sim");
const seen_in_1 = require("../../lib/backdrops/seeing/seen-in");
/**
 * A KEY TO THE MARKS (GALAXY MEANING, Luke 12-12): a row of SANDBOX's strip, opened by its `[ KEY ]` key. What the universe
 * map's marks mean: the kinds, the colours fresh to spent (`RAMP`, the map's own stops, in the page's own dyes so a theme
 * changes the card as it changes the map) and the rings. Plain dots, dotted rings and discs only: nothing is drawn that the
 * map does not draw. The words are `map-key.ts`'s.
 */
function Sample({ row }) {
    const size = row.sample === 'kind' ? 6 + (row.size ?? 1) * 4 : 14;
    const ink = row.ink !== undefined ? `var(--dye-${row.ink})` : 'var(--dye-white)';
    if (row.sample === 'ring') {
        const rings = row.size ?? 1;
        return ((0, jsx_runtime_1.jsx)("span", { className: "inline-flex items-center justify-center", style: { width: 22, height: 22 }, "aria-hidden": "true", children: (0, jsx_runtime_1.jsx)("span", { style: { width: 8 + rings * 6, height: 8 + rings * 6, border: `2px dotted ${ink}`, borderRadius: '50%', opacity: rings === 1 ? 0.6 : 1 } }) }));
    }
    if (row.sample === 'ticks') {
        // Four short faint dotted corner ticks: a bracket, not a ring (`map-marks.ts` TICK).
        const tick = { width: 6, height: 6, opacity: 0.6, borderColor: ink };
        const corner = 'absolute border-dotted';
        return ((0, jsx_runtime_1.jsxs)("span", { className: "relative inline-block", style: { width: 22, height: 22 }, "aria-hidden": "true", children: [(0, jsx_runtime_1.jsx)("span", { className: `${corner} left-0.5 top-0.5 border-l-line border-t-line`, style: tick }), (0, jsx_runtime_1.jsx)("span", { className: `${corner} right-0.5 top-0.5 border-r-line border-t-line`, style: tick }), (0, jsx_runtime_1.jsx)("span", { className: `${corner} bottom-0.5 left-0.5 border-b-line border-l-line`, style: tick }), (0, jsx_runtime_1.jsx)("span", { className: `${corner} bottom-0.5 right-0.5 border-b-line border-r-line`, style: tick })] }));
    }
    if (row.sample === 'hatch') {
        return (0, jsx_runtime_1.jsx)("span", { className: "inline-block", style: { width: 22, height: 14, backgroundImage: `repeating-linear-gradient(45deg, ${ink} 0 1px, transparent 1px 4px)` }, "aria-hidden": "true" });
    }
    const hole = row.id === 'hole';
    return ((0, jsx_runtime_1.jsx)("span", { className: "inline-flex items-center justify-center", style: { width: 22, height: 22 }, "aria-hidden": "true", children: (0, jsx_runtime_1.jsx)("span", { style: { width: size, height: size, borderRadius: '50%', background: hole ? 'var(--dye-black)' : ink, border: hole ? '1px solid var(--dye-white)' : undefined } }) }));
}
function MapKey() {
    const seenIn = (0, react_1.useSyncExternalStore)(seen_in_1.subscribeToSeenIn, seen_in_1.seenInNow, () => 'natural');
    return ((0, jsx_runtime_1.jsx)("div", { className: "sandbox-scenes", "data-sandbox-key-card": "", role: "group", "aria-label": "KEY TO THE MARKS", children: (0, map_key_1.keyRows)(sim_1.RAMP, seenIn === 'natural').map((group) => ((0, jsx_runtime_1.jsxs)("div", { className: "sandbox-row", children: [(0, jsx_runtime_1.jsx)("span", { className: "text-ink-bar", children: group.title }), group.rows.map((row) => ((0, jsx_runtime_1.jsxs)("span", { className: "inline-flex items-center gap-1", title: row.says, "data-key-row": row.id, children: [(0, jsx_runtime_1.jsx)(Sample, { row: row }), (0, jsx_runtime_1.jsx)("span", { children: row.word })] }, row.id)))] }, group.title))) }));
}
