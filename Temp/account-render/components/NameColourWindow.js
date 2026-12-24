"use strict";
'use client';
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.nameInkStyle = nameInkStyle;
exports.NameColourChooser = NameColourChooser;
exports.default = NameColourWindow;
const jsx_runtime_1 = require("react/jsx-runtime");
const name_colours_1 = require("../lib/profile/name-colours");
const controls_1 = require("../lib/ui/controls");
const PopoutWindow_1 = __importDefault(require("./PopoutWindow"));
const explain_1 = require("../lib/ui/explain");
const NOTE = 'text-label font-bold text-ink';
/**
 * A choice of name colour is a whole row: a tick, a block of the colour, its name in the window's own ink, then
 * the reader's own name in that colour on the window itself. It doesn't fill under the pointer as a key does,
 * because the fill would cover the very thing the row is showing.
 */
const COLOUR_ROW = `${controls_1.KEY_FOCUS} flex w-full cursor-pointer flex-wrap items-center gap-x-2 gap-y-1 px-1 py-1 text-left text-prose text-ink min-h-9 active:translate-y-press pointer-coarse:min-h-tap`;
/** The two groups the arithmetic produces (see app/lib/profile/name-colours.ts). */
const NAME_COLOUR_GROUPS = [
    { label: 'READS ON ITS OWN', colours: name_colours_1.NAME_COLOURS_THAT_READ },
    { label: 'OUTLINED ON BRIGHT THEMES', colours: name_colours_1.NAME_COLOURS_THAT_GLOW },
];
/** The same eight hard copies `.name-edge` draws (globals.css), for a line shown in another theme's colours than the one in use. */
function edgeShadow(edge) {
    return [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]].map(([x, y]) => `${x}px ${y}px 0 ${edge}`).join(', ');
}
/** The pair `.name-ink` picks between (globals.css), so this draws exactly what the board draws. */
function nameInkStyle(hex) {
    return { '--name-ink': hex, '--name-ink-dark': (0, name_colours_1.nameColourDark)(hex) };
}
function NameColourRow({ hex, label, sample, chosen, onChoose }) {
    // No swatch means the theme's own ink, which has no pair to pick between.
    const ink = hex.length === 0 ? { className: 'text-ink', style: undefined } : { className: 'name-ink', style: nameInkStyle(hex) };
    // The block shows what the name is drawn in. An outlined colour takes its dark reading on every theme.
    const edged = (0, name_colours_1.nameColourWearsEdge)(hex);
    const dark = (0, name_colours_1.nameColourDark)(hex);
    const blockStyle = edged ? { '--name-ink': dark, '--name-ink-dark': dark } : ink.style;
    return ((0, jsx_runtime_1.jsxs)("button", { type: "button", onClick: () => onChoose(hex), "aria-pressed": chosen, "aria-label": label, ...(0, explain_1.explain)(`Picks ${label} as the colour your name is written in.`, 'It shows at once in the lines above; the editor\'s SAVE keeps it.'), className: `${COLOUR_ROW} ${chosen ? 'outline-2 -outline-offset-2 outline-ink' : 'hover:outline-2 hover:-outline-offset-2 hover:outline-dotted hover:outline-ink'}`, children: [(0, jsx_runtime_1.jsx)("span", { "aria-hidden": "true", className: "w-12 shrink-0 whitespace-pre", children: chosen ? '[ ✓ ]' : '[   ]' }), (0, jsx_runtime_1.jsx)("span", { "aria-hidden": "true", className: `${ink.className} h-6 w-6 shrink-0 border-line border-ink bg-current`, style: blockStyle }), (0, jsx_runtime_1.jsx)("span", { className: "w-52 shrink-0", children: label }), (0, jsx_runtime_1.jsx)("span", { "aria-hidden": "true", className: "min-w-0 flex-1 basis-40 truncate text-title", children: (0, jsx_runtime_1.jsx)("span", { className: `${ink.className} ${edged ? 'name-edge' : ''}`, style: ink.style, children: sample }) })] }));
}
/** The choice on every theme, each line in that theme's own window colour. Says so in words if one ever fails. */
function NameOnEveryTheme({ hex, sample }) {
    return ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("p", { className: NOTE, children: "YOUR PICK ON EVERY THEME" }), (0, jsx_runtime_1.jsx)("ul", { className: "mt-1 border-line border-ink", children: (0, name_colours_1.nameOnThemes)(hex).map((theme) => ((0, jsx_runtime_1.jsxs)("li", { className: "flex min-h-8 flex-wrap items-center gap-x-2 px-2 py-1 text-key", style: { backgroundColor: theme.field, color: theme.ink }, children: [(0, jsx_runtime_1.jsx)("span", { className: "w-24 shrink-0", children: theme.label }), (0, jsx_runtime_1.jsx)("span", { className: "min-w-0 flex-1 basis-40 truncate text-title", children: (0, jsx_runtime_1.jsx)("span", { style: { color: theme.value, textShadow: theme.edge === null ? undefined : edgeShadow(theme.edge) }, children: sample }) }), theme.readable ? null : (0, jsx_runtime_1.jsx)("span", { className: "shrink-0", children: "HARD TO READ" })] }, theme.id))) })] }));
}
/** The chooser itself, apart from its window. The theme lines stay in view while the list scrolls under them. */
function NameColourChooser({ hex, sample, onChoose }) {
    return ((0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsx)("div", { className: "sticky top-0 z-10 bg-sun-pale pb-2", children: (0, jsx_runtime_1.jsx)(NameOnEveryTheme, { hex: hex, sample: sample }) }), (0, jsx_runtime_1.jsx)("p", { className: NOTE, children: "NO COLOUR OF YOUR OWN" }), (0, jsx_runtime_1.jsx)("div", { className: "mt-1", children: (0, jsx_runtime_1.jsx)(NameColourRow, { hex: "", label: name_colours_1.SITE_COLOUR_LABEL, sample: sample, chosen: hex.length === 0, onChoose: onChoose }) }), NAME_COLOUR_GROUPS.map((group) => ((0, jsx_runtime_1.jsxs)("div", { className: "mt-2", children: [(0, jsx_runtime_1.jsx)("p", { className: NOTE, children: group.label }), (0, jsx_runtime_1.jsx)("div", { className: "mt-1", children: group.colours.map((colour) => ((0, jsx_runtime_1.jsx)(NameColourRow, { hex: colour.hex, label: (0, name_colours_1.nameColourPairLabel)(colour), sample: sample, chosen: hex === colour.hex, onChoose: onChoose }, colour.id))) })] }, group.label)))] }));
}
/**
 * The `[ CHANGE COLOUR ]` window (Luke, 2026-11-07). A pick is a draft like every other field in the editor: it shows at
 * once, and the editor's `[ SAVE ]` is what keeps it, so the unsaved-changes prompt still covers it.
 */
function NameColourWindow({ hex, sample, onChoose, onClose }) {
    return ((0, jsx_runtime_1.jsx)(PopoutWindow_1.default, { title: "NAME COLOUR", onClose: onClose, status: "", maxWidth: "max-w-3xl", actions: (0, jsx_runtime_1.jsx)("button", { type: "button", onClick: onClose, className: controls_1.PLATE_MAIN, ...(0, explain_1.explain)('Closes the colour chooser with your pick in place.', "It isn't saved yet: press SAVE in the profile editor to keep it."), children: "[ DONE ]" }), children: (0, jsx_runtime_1.jsx)(NameColourChooser, { hex: hex, sample: sample, onChoose: onChoose }) }));
}
