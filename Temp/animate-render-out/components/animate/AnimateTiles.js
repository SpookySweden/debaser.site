'use client';
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.useTileColumns = useTileColumns;
exports.Tile = Tile;
exports.TileGrid = TileGrid;
exports.Stepper = Stepper;
const jsx_runtime_1 = require("react/jsx-runtime");
const engine_1 = require("../../lib/animate/engine");
const store_1 = require("../../lib/animate/store");
const controls_1 = require("../../lib/ui/controls");
const explain_1 = require("../../lib/ui/explain");
/** A word in a pop-up block: big, readable with very poor eyesight, and hit with a pen. */
const TILE = `key cursor-pointer whitespace-nowrap px-2 py-1.5 text-center text-heading leading-tight disabled:cursor-not-allowed ${controls_1.KEY_FOCUS}`;
const TILE_ON = `${TILE} key-fill key-on [--key-fill:var(--color-ink)] text-paper`;
/** About the widest word, FILL ERASER, at the interface's own size. */
const TILE_WIDTH = 152;
/** How many tiles fit across what's left of the sheet: a narrow or zoomed window gets fewer, never a block cut off. */
function useTileColumns(most) {
    const uiScale = (0, store_1.useStudio)((state) => state.settings.uiScale);
    return Math.max(2, Math.min(most, Math.floor(((0, engine_1.getEngine)().stageSize().w - 16) / uiScale / TILE_WIDTH)));
}
function Tile({ item, onPress }) {
    return ((0, jsx_runtime_1.jsx)("button", { type: "button", className: item.on === true ? TILE_ON : TILE, "aria-pressed": item.on, "aria-label": item.name, disabled: item.disabled, "data-animate-tile": item.label, onClick: () => onPress(item), ...(0, explain_1.explainFrom)(item.words), children: item.label }));
}
function TileGrid({ items, columns, onPress }) {
    return ((0, jsx_runtime_1.jsx)("div", { className: "grid gap-1", style: { gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }, children: items.map((item) => ((0, jsx_runtime_1.jsx)(Tile, { item: item, onPress: onPress }, item.label))) }));
}
/** A value changed by steps, with the pop-up left open so the result can be watched. Two keys and its reading, no slider to aim at. */
function Stepper({ label, value, less, more, canLess = true, canMore = true, lessWords, moreWords }) {
    const words = label.toLowerCase();
    return ((0, jsx_runtime_1.jsxs)("div", { className: "flex items-center justify-between gap-2 text-heading text-ink", "data-animate-stepper": label, children: [(0, jsx_runtime_1.jsx)("span", { className: "whitespace-nowrap", children: label }), (0, jsx_runtime_1.jsxs)("span", { className: "flex items-center gap-1", children: [(0, jsx_runtime_1.jsx)("button", { type: "button", className: TILE, "aria-label": `${words} down`, disabled: !canLess, onClick: less, ...(0, explain_1.explainFrom)(lessWords), children: "[ - ]" }), (0, jsx_runtime_1.jsx)("span", { "aria-live": "polite", className: "min-w-14 whitespace-nowrap text-center", children: value }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: TILE, "aria-label": `${words} up`, disabled: !canMore, onClick: more, ...(0, explain_1.explainFrom)(moreWords), children: "[ + ]" })] })] }));
}
