'use client';
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.StatusWords = StatusWords;
exports.PlayKey = PlayKey;
exports.FrameWords = FrameWords;
exports.FramesKey = FramesKey;
exports.ToolsKey = ToolsKey;
exports.LayersKey = LayersKey;
exports.MenuKey = MenuKey;
exports.WhenItApplies = WhenItApplies;
exports.FilePickers = FilePickers;
const jsx_runtime_1 = require("react/jsx-runtime");
const actions_1 = require("../../lib/animate/actions");
const brushes_1 = require("../../lib/animate/brushes");
const engine_1 = require("../../lib/animate/engine");
const playback_1 = require("../../lib/animate/playback");
const picture_1 = require("../../lib/animate/picture");
const project_file_1 = require("../../lib/animate/project-file");
const server_keeper_1 = require("../../lib/animate/server-keeper");
const smart_1 = require("../../lib/animate/smart");
const store_1 = require("../../lib/animate/store");
const trace_1 = require("../../lib/animate/trace");
const controls_1 = require("../../lib/ui/controls");
const explain_1 = require("../../lib/ui/explain");
const TOOL_WORD = {
    ...brushes_1.BRUSH_LABELS,
    lasso: 'LASSO',
    rect: 'BOX',
    pick: 'PICK',
    hand: 'HAND',
    shift: 'TRACE',
    pxpencil: 'PENCIL',
    pxeraser: 'ERASER',
    pxshade: 'SHADE',
    bucket: 'BUCKET',
    pxline: 'LINE',
    pxbox: 'BOX',
    pxoval: 'OVAL',
    pxselect: 'SELECT',
    pxlasso: 'LASSO',
    pxwand: 'WAND',
};
/** The current tool, colour and size, and the quiet word about saving: read, not pressed. */
function StatusWords() {
    const tool = (0, store_1.useStudio)((state) => state.tool);
    const colour = (0, store_1.useStudio)((state) => state.colour);
    const brushes = (0, store_1.useStudio)((state) => state.brushes);
    const saveState = (0, store_1.useStudio)((state) => state.saveState);
    const serverState = (0, store_1.useStudio)((state) => state.serverState);
    const serverKeptAt = (0, store_1.useStudio)((state) => state.serverKeptAt);
    const smartOn = (0, store_1.useStudio)((state) => state.smartOn);
    const pixelSize = (0, store_1.useStudio)((state) => state.settings.pixelTools.size);
    const colour2 = (0, store_1.useStudio)((state) => state.colour2);
    const pixel = (0, store_1.useStudio)((state) => state.project.pixel !== undefined);
    const brush = (0, engine_1.getEngine)().brushForTool(tool);
    return ((0, jsx_runtime_1.jsxs)("span", { className: "flex min-w-0 flex-wrap items-center gap-x-2 text-key text-ink", "data-animate-status": true, children: [(0, jsx_runtime_1.jsx)("span", { children: TOOL_WORD[tool] }), (0, jsx_runtime_1.jsx)("span", { "aria-label": `Colour ${colour}`, className: "inline-block h-4 w-4 border-line border-ink", style: { backgroundColor: colour } }), pixel && (0, jsx_runtime_1.jsx)("span", { "aria-label": `Second colour ${colour2}`, title: "X SWAPS THEM", className: "-ml-1 inline-block h-3 w-3 self-end border-line border-ink", style: { backgroundColor: colour2 } }), brush !== null && (0, jsx_runtime_1.jsx)("span", { children: Math.round(brushes[brush].size) }), (tool === 'pxpencil' || tool === 'pxeraser' || tool === 'pxline' || tool === 'pxshade') && (0, jsx_runtime_1.jsx)("span", { children: pixelSize }), !smartOn && (0, jsx_runtime_1.jsx)("span", { className: "bg-bubble-pale px-1 text-ink-bar", children: "SMART OFF" }), (0, jsx_runtime_1.jsx)("span", { role: "status", className: saveState === 'failed' ? 'bg-bubble-pale px-1 text-ink-bar' : 'text-ink', "data-animate-save": saveState, children: saveState === 'failed' ? 'NOT SAVING' : saveState === 'saved' ? 'SAVED HERE' : '' }), (saveState === 'saved' || saveState === 'failed') && (0, server_keeper_1.serverWords)(serverState, serverKeptAt) !== '' && (0, jsx_runtime_1.jsx)("span", { "aria-hidden": "true", children: "\u00B7" }), (0, jsx_runtime_1.jsx)("span", { className: serverState === 'full' || serverState === 'failed' ? 'bg-bubble-pale px-1 text-ink-bar' : 'text-ink', "data-animate-server-status": serverState, children: (0, server_keeper_1.serverWords)(serverState, serverKeptAt) })] }));
}
function PlayKey() {
    const playing = (0, store_1.useStudio)((state) => state.playing);
    return ((0, jsx_runtime_1.jsxs)("button", { type: "button", className: playing ? controls_1.PLATE_PRESSED : controls_1.PLATE_MEDIUM, "aria-pressed": playing, title: "ENTER", onClick: () => (0, playback_1.togglePlaying)((0, engine_1.getEngine)()), ...(0, explain_1.explain)(playing ? 'Stops the playback (ENTER).' : 'Plays the animation (ENTER).', 'For checking how the movement reads.'), children: ["[ ", playing ? 'STOP' : 'PLAY', " ]"] }));
}
/** Where we are, and for a long shot, how far along getting it ready is. */
function FrameWords() {
    const frame = (0, store_1.useStudio)((state) => state.frame);
    const frames = (0, store_1.useStudio)((state) => state.project.frames);
    const readying = (0, store_1.useStudio)((state) => state.readying);
    if (readying !== null)
        return (0, jsx_runtime_1.jsxs)("span", { role: "status", className: "whitespace-nowrap text-key text-ink", children: [Math.round(readying * 100), "%"] });
    return (0, jsx_runtime_1.jsx)("span", { className: "whitespace-nowrap text-key text-ink", "data-animate-frame": frame, children: `${frame + 1}/${frames}` });
}
function FramesKey() {
    const open = (0, store_1.useStudio)((state) => state.panel === 'frames');
    return ((0, jsx_runtime_1.jsx)("button", { type: "button", className: open ? controls_1.PLATE_PRESSED : controls_1.PLATE_MEDIUM, "aria-pressed": open, title: "SHIFT + F", onClick: actions_1.toggleFramesMenu, "data-animate-frames-key": true, ...(0, explain_1.explain)('Opens or closes the timeline menu: drawings, holds, range, onion and sound (SHIFT + F).', 'Everything to do with frames is in it.'), children: "[ FRAMES ]" }));
}
function ToolsKey() {
    return ((0, jsx_runtime_1.jsx)("button", { type: "button", className: controls_1.PLATE_MEDIUM, title: "X, OR THE PEN'S RIGHT BUTTON", onClick: actions_1.toggleTools, "data-animate-tools-key": true, ...(0, explain_1.explain)('Opens the tool pop-up: tools, undo, colours and brush size (X).', "The pen's right button opens it too, where the pen is."), children: "[ TOOLS ]" }));
}
function LayersKey() {
    const shown = (0, store_1.useStudio)((state) => state.settings.showLayers);
    return ((0, jsx_runtime_1.jsx)("button", { type: "button", className: shown ? controls_1.PLATE_PRESSED : controls_1.PLATE_MEDIUM, "aria-pressed": shown, title: "L", onClick: () => (0, store_1.updateSettings)({ showLayers: !shown }), "data-animate-layers-key": true, ...(0, explain_1.explain)(shown ? 'Hides the layer list (L).' : 'Shows the layer list (L).', 'For more room to draw, or for working with layers.'), children: "[ LAYERS ]" }));
}
function MenuKey() {
    return ((0, jsx_runtime_1.jsx)("button", { type: "button", className: controls_1.PLATE_MEDIUM, title: "?", onClick: actions_1.toggleMenu, "data-animate-menu-key": true, ...(0, explain_1.explain)('Opens or closes the menu of everything the studio can do, with its keys (?).', 'For finding anything that has no key of its own on screen.'), children: "[ MENU ]" }));
}
/** Keys that only mean something now: Shift and Trace's options with its tool in hand, MAKE SMART with something selected. */
function WhenItApplies() {
    const tool = (0, store_1.useStudio)((state) => state.tool);
    const hasSelection = (0, store_1.useStudio)((state) => state.hasSelection);
    const mode = (0, store_1.useStudio)((state) => state.traceMode);
    const side = (0, store_1.useStudio)((state) => state.traceSide);
    const on = (0, store_1.useStudio)((state) => state.shiftTraceOn);
    const uiScale = (0, store_1.useStudio)((state) => state.settings.uiScale);
    // A pixel selection has its own keys in the tools pop-up; MAKE SMART is for ANIMATE's drawn colour.
    const pixel = (0, store_1.useStudio)((state) => state.project.pixel !== undefined);
    if (tool !== 'shift' && (!hasSelection || pixel))
        return null;
    return ((0, jsx_runtime_1.jsxs)("div", { className: "absolute bottom-1 left-1 z-20 flex max-w-full flex-wrap gap-x-1 bg-paper", style: { zoom: uiScale }, children: [tool === 'shift' && ((0, jsx_runtime_1.jsxs)("div", { role: "group", "aria-label": "Shift and Trace", className: "flex flex-wrap gap-x-1", "data-animate-trace-keys": true, children: [['prev', 'next'].map((value) => ((0, jsx_runtime_1.jsxs)("button", { type: "button", className: side === value ? controls_1.PLATE_PRESSED : controls_1.PLATE_MEDIUM, "aria-pressed": side === value, onClick: () => store_1.useStudio.setState({ traceSide: value }), ...(0, explain_1.explain)(value === 'prev' ? 'Picks the drawing before this one as the one you move about.' : 'Picks the drawing after this one as the one you move about.', 'Only where it shows on screen moves; the drawing is not changed.'), children: ["[ ", value === 'prev' ? 'BEFORE' : 'AFTER', " ]"] }, value))), ['move', 'turn', 'scale'].map((value) => ((0, jsx_runtime_1.jsxs)("button", { type: "button", className: mode === value ? controls_1.PLATE_PRESSED : controls_1.PLATE_MEDIUM, "aria-pressed": mode === value, onClick: () => store_1.useStudio.setState({ traceMode: value }), ...(0, explain_1.explain)(value === 'move' ? 'Makes dragging slide the traced drawing.' : value === 'turn' ? 'Makes dragging turn the traced drawing.' : 'Makes dragging make the traced drawing bigger or smaller.', 'For lining it up under what you are drawing.'), children: ["[ ", value.toUpperCase(), " ]"] }, value))), (0, jsx_runtime_1.jsx)("button", { type: "button", className: controls_1.PLATE_MEDIUM, disabled: !on, onClick: trace_1.snapBack, title: "SHIFT + J", ...(0, explain_1.explain)('Puts the shifted drawings back where they belong (SHIFT + J).', 'Greyed out until one has been shifted. No drawing is changed.'), children: "[ SNAP BACK ]" })] })), hasSelection && ((0, jsx_runtime_1.jsx)("button", { type: "button", className: controls_1.PLATE_MEDIUM, onClick: () => void (0, smart_1.makeSmart)(), title: "SHIFT + Q", "data-animate-make-smart": true, ...(0, explain_1.explain)("Treats the selected colour as if it had been drawn with this layer tag's smarts (SHIFT + Q).", 'The layer needs a tag with smarts. UNDO takes it back.'), children: "[ MAKE SMART ]" }))] }));
}
/** The browser's file pickers, which OPEN A FILE and IMPORT A PICTURE press from the menu or the keyboard. */
function FilePickers() {
    return ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("input", { id: "animate-open-file", type: "file", accept: `${project_file_1.FILE_EXTENSION},.zip,.aseprite,.ase`, className: "sr-only", tabIndex: -1, "aria-label": "Open a project or Aseprite file", onChange: (event) => {
                    const file = event.target.files?.[0];
                    event.target.value = '';
                    if (file !== undefined)
                        void (0, engine_1.getEngine)().openFile(file);
                } }), (0, jsx_runtime_1.jsx)("input", { id: "animate-import-picture", type: "file", accept: "image/*", className: "sr-only", tabIndex: -1, "aria-label": "Import a picture", onChange: (event) => {
                    const file = event.target.files?.[0];
                    event.target.value = '';
                    if (file !== undefined)
                        void (0, picture_1.importPicture)(file);
                } })] }));
}
