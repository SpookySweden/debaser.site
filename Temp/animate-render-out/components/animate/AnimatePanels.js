'use client';
"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AnimatePanelFrame = AnimatePanelFrame;
exports.default = AnimatePanels;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const engine_1 = require("../../lib/animate/engine");
const project_1 = require("../../lib/animate/project");
const format_1 = require("../../lib/forum/format");
const pixel_export_1 = require("../../lib/animate/pixel-export");
const store_1 = require("../../lib/animate/store");
const controls_1 = require("../../lib/ui/controls");
const AnimateExportPanel_1 = __importDefault(require("./AnimateExportPanel"));
const AnimateHuePanel_1 = __importDefault(require("./AnimateHuePanel"));
const AnimateReplacePanel_1 = __importDefault(require("./AnimateReplacePanel"));
const AnimateNewPixel_1 = __importDefault(require("./AnimateNewPixel"));
const AnimateMenu_1 = __importDefault(require("./AnimateMenu"));
const AnimateOnionPanel_1 = __importDefault(require("./AnimateOnionPanel"));
const AnimatePalettePanel_1 = __importDefault(require("./AnimatePalettePanel"));
const AnimateSettings_1 = __importDefault(require("./AnimateSettings"));
const AnimateServerPanel_1 = __importDefault(require("./AnimateServerPanel"));
const AnimateSoundPanel_1 = __importDefault(require("./AnimateSoundPanel"));
const AnimateTagPanel_1 = __importDefault(require("./AnimateTagPanel"));
const explain_1 = require("../../lib/ui/explain");
/** The panel that floats over the studio. Esc-free: its key or `[ CLOSE ]` shuts it; the studio's keys still work behind it. */
function AnimatePanelFrame({ title, children, wide = false }) {
    const uiScale = (0, store_1.useStudio)((state) => state.settings.uiScale);
    return (
    // Held inside the studio's own box, so at any interface size it's all reachable and nothing hides behind the site's strips.
    (0, jsx_runtime_1.jsx)("div", { className: "pointer-events-none absolute inset-1 z-40 flex justify-end", children: (0, jsx_runtime_1.jsxs)("div", { role: "dialog", "aria-label": title, className: `pointer-events-auto flex h-fit max-h-full max-w-full flex-col frame bg-paper p-3 text-key text-ink ${wide ? 'w-[44rem]' : 'w-[28rem]'}`, style: { zoom: uiScale }, children: [(0, jsx_runtime_1.jsxs)("div", { className: "mb-2 flex items-center justify-between gap-2", children: [(0, jsx_runtime_1.jsx)("h2", { className: controls_1.TITLE_BAR, children: title }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: controls_1.PLATE_MEDIUM, onClick: () => store_1.useStudio.setState({ panel: 'none' }), ...(0, explain_1.explain)('Closes this panel again.', 'For getting back to the whole sheet.'), children: "[ CLOSE ]" })] }), (0, jsx_runtime_1.jsx)("div", { className: "min-h-0 overflow-y-auto", children: children })] }) }));
}
function SizeField({ label, value, min, max, onChange }) {
    return ((0, jsx_runtime_1.jsxs)("label", { className: "flex flex-col gap-0.5", children: [label, (0, jsx_runtime_1.jsx)("input", { type: "number", value: value, min: min, max: max, "aria-label": label, onChange: (event) => onChange(Math.max(min, Math.min(max, Math.round(Number(event.target.value)) || min))), className: "frame w-20 bg-paper px-1 py-0.5 font-mono text-key text-ink outline-none focus:outline-2 focus:outline-dotted focus:outline-focus-ring" })] }));
}
/** What the Aseprite file just opened held that ANIMATE can't. */
function OpenedNotes() {
    const notes = (0, store_1.useStudio)((state) => state.openedNotes);
    if (notes.length === 0)
        return null;
    return ((0, jsx_runtime_1.jsxs)("div", { className: "mb-2 flex flex-col gap-1 text-title", "data-animate-opened": true, children: [(0, jsx_runtime_1.jsx)("p", { children: "OPENED, BUT:" }), (0, jsx_runtime_1.jsx)("ul", { className: "flex list-disc flex-col gap-1 pl-5", children: notes.map((note) => ((0, jsx_runtime_1.jsx)("li", { children: note }, note))) })] }));
}
/**
 * PIXEL MODE on a big drawing (SPEC-pixel-mode.md, "The pixel switch on a big drawing"): from 513 to 2048 on the long side it asks once,
 * MAKE A PIXEL COPY (half, quarter, eighth, hard-edged) or KEEP THIS SIZE; over 2048 only the copy.
 */
function PixelModePanel() {
    const width = (0, store_1.useStudio)((state) => state.project.width);
    const height = (0, store_1.useStudio)((state) => state.project.height);
    const rule = (0, pixel_export_1.switchRule)(width, height);
    const close = () => store_1.useStudio.setState({ panel: 'none' });
    return ((0, jsx_runtime_1.jsxs)(AnimatePanelFrame, { title: "PIXEL MODE", children: [(0, jsx_runtime_1.jsx)(OpenedNotes, {}), (0, jsx_runtime_1.jsxs)("div", { className: "flex flex-col gap-2", "data-animate-pixel-mode": true, children: [(0, jsx_runtime_1.jsxs)("p", { children: ["THIS DRAWING IS BIG FOR PIXEL ART (", width, " x ", height, ")."] }), (0, jsx_runtime_1.jsx)("div", { className: "flex flex-wrap items-center gap-2", children: pixel_export_1.COPY_DIVISORS.map((divisor) => {
                            const size = (0, pixel_export_1.copySize)(width, height, divisor);
                            return ((0, jsx_runtime_1.jsxs)("button", { type: "button", className: controls_1.PLATE_MEDIUM, onClick: () => {
                                    close();
                                    void (0, engine_1.getEngine)().pixelCopy(divisor);
                                }, ...(0, explain_1.explain)(`Makes a new pixel project at 1/${divisor} of this size (${size.width} x ${size.height}), every pixel hard-edged.`, 'This drawing stays as it is. The layers and timing come along; the sound stays here.'), children: ["[ MAKE A PIXEL COPY 1/", divisor, " ]"] }, divisor));
                        }) }), rule === 'ask' ? ((0, jsx_runtime_1.jsx)("button", { type: "button", className: controls_1.PLATE_MEDIUM, onClick: () => {
                            close();
                            (0, engine_1.getEngine)().setPixelMode(true);
                        }, ...(0, explain_1.explain)('Turns PIXEL MODE on for this drawing at its own size.', 'It works; the grid shows from 4x, and fills and exports are slower at this size.'), children: "[ KEEP THIS SIZE ]" })) : ((0, jsx_runtime_1.jsx)("p", { children: "OVER 2048 A SIDE, PIXEL MODE NEEDS A SMALLER COPY." }))] })] }));
}
function ProjectsPanel() {
    const currentId = (0, store_1.useStudio)((state) => state.project.id);
    const [list, setList] = (0, react_1.useState)(null);
    const [confirming, setConfirming] = (0, react_1.useState)(null);
    const [versions, setVersions] = (0, react_1.useState)([]);
    const [size, setSize] = (0, react_1.useState)({ width: project_1.DEFAULT_WIDTH, height: project_1.DEFAULT_HEIGHT, fps: project_1.DEFAULT_FPS });
    const [kind, setKind] = (0, react_1.useState)('drawing');
    (0, react_1.useEffect)(() => {
        let live = true;
        void (0, engine_1.getEngine)()
            .autosave()
            .then(() => (0, engine_1.getEngine)().listProjects())
            .then((rows) => {
            if (live)
                setList(rows);
        });
        void (0, engine_1.getEngine)()
            .versions()
            .then((rows) => {
            if (live)
                setVersions(rows);
        });
        return () => {
            live = false;
        };
    }, [currentId]);
    const reload = () => void (0, engine_1.getEngine)().listProjects().then(setList);
    return ((0, jsx_runtime_1.jsxs)(AnimatePanelFrame, { title: "PROJECTS", children: [(0, jsx_runtime_1.jsxs)("div", { className: "mb-2 flex flex-wrap items-center gap-1", role: "group", "aria-label": "New project kind", children: [(0, jsx_runtime_1.jsx)("span", { children: "NEW:" }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: kind === 'drawing' ? controls_1.PLATE_PRESSED : controls_1.PLATE_MEDIUM, "aria-pressed": kind === 'drawing', onClick: () => setKind('drawing'), ...(0, explain_1.explain)('A new drawing project: ANIMATE\'s brushes, at any size.', 'For drawn animation.'), children: "[ DRAWING ]" }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: kind === 'pixel' ? controls_1.PLATE_PRESSED : controls_1.PLATE_MEDIUM, "aria-pressed": kind === 'pixel', "data-animate-kind": "pixel", onClick: () => setKind('pixel'), ...(0, explain_1.explain)('A new pixel project: whole pixels, hard edges, a grid, up to 512 a side.', 'For pixel art, and for drawing for the site\'s slots.'), children: "[ PIXEL ]" })] }), kind === 'pixel' && (0, jsx_runtime_1.jsx)(AnimateNewPixel_1.default, { onMade: reload }), (0, jsx_runtime_1.jsxs)("form", { className: `mb-2 flex-wrap items-end gap-2 ${kind === 'drawing' ? 'flex' : 'hidden'}`, onSubmit: (event) => {
                    event.preventDefault();
                    void (0, engine_1.getEngine)().newProject(undefined, size.width, size.height, size.fps).then(reload);
                }, children: [(0, jsx_runtime_1.jsx)(SizeField, { label: "WIDE", value: size.width, min: 16, max: 7680, onChange: (width) => setSize({ ...size, width }) }), (0, jsx_runtime_1.jsx)(SizeField, { label: "TALL", value: size.height, min: 16, max: 7680, onChange: (height) => setSize({ ...size, height }) }), (0, jsx_runtime_1.jsx)(SizeField, { label: "FPS", value: size.fps, min: 1, max: 60, onChange: (fps) => setSize({ ...size, fps }) }), (0, jsx_runtime_1.jsx)("button", { type: "submit", className: controls_1.PLATE_MEDIUM, ...(0, explain_1.explain)('Starts a new project at the size and speed typed beside it.', 'The one you are in is saved in this browser first; if it cannot be, nothing new is started.'), children: "[ NEW ]" })] }), list === null && (0, jsx_runtime_1.jsx)("p", { children: "LOOKING..." }), list !== null && list.length === 0 && (0, jsx_runtime_1.jsx)("p", { children: "NO PROJECTS SAVED IN THIS BROWSER YET." }), (0, jsx_runtime_1.jsx)("ul", { className: "flex flex-col gap-1", children: list?.map((row) => ((0, jsx_runtime_1.jsxs)("li", { className: "flex flex-wrap items-center gap-2", children: [(0, jsx_runtime_1.jsx)("span", { className: `min-w-0 flex-1 truncate ${row.id === currentId ? 'text-accent-ink' : ''}`, children: row.name }), row.id !== currentId && ((0, jsx_runtime_1.jsx)("button", { type: "button", className: controls_1.PLATE_MEDIUM, onClick: () => void (0, engine_1.getEngine)().switchProject(row.id), ...(0, explain_1.explain)('Opens this project in place of the one you are in.', 'The one you are in is saved in this browser first.'), children: "[ OPEN ]" })), confirming === row.id ? ((0, jsx_runtime_1.jsx)("button", { type: "button", className: controls_1.PLATE_MEDIUM, ...(0, explain_1.explain)('Deletes this project and its drawings from this browser.', 'A file you saved from it is not touched.', explain_1.NOTE.undo), onClick: () => {
                                setConfirming(null);
                                void (0, engine_1.getEngine)().deleteProject(row.id).then(reload);
                            }, children: "[ REALLY DELETE ]" })) : ((0, jsx_runtime_1.jsx)("button", { type: "button", className: controls_1.PLATE_MEDIUM, onClick: () => setConfirming(row.id), ...(0, explain_1.explain)('Asks whether to delete this project: the key changes and wants a second press.', 'For clearing out projects you no longer want.', explain_1.NOTE.asks), children: "[ DELETE ]" }))] }, row.id))) }), versions.length > 0 && ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("h3", { className: "mt-3 text-accent-ink", children: "OLDER VERSIONS OF THIS ONE" }), (0, jsx_runtime_1.jsx)("ul", { className: "flex flex-col gap-1", children: versions.map((version) => ((0, jsx_runtime_1.jsxs)("li", { className: "flex items-center gap-2", children: [(0, jsx_runtime_1.jsx)("span", { className: "min-w-0 flex-1 truncate", children: (0, format_1.formatStamp)(new Date(version.time).toISOString()) }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: controls_1.PLATE_MEDIUM, onClick: () => void (0, engine_1.getEngine)().openVersion(version.name), ...(0, explain_1.explain)('Opens this older version as a new project of its own.', 'The project you have now stays as it is.'), children: "[ OPEN A COPY ]" })] }, version.name))) })] }))] }));
}
/** Whichever floating panel is open. */
function AnimatePanels() {
    const panel = (0, store_1.useStudio)((state) => state.panel);
    if (panel === 'menu')
        return (0, jsx_runtime_1.jsx)(AnimateMenu_1.default, {});
    if (panel === 'palette')
        return (0, jsx_runtime_1.jsx)(AnimatePalettePanel_1.default, {});
    if (panel === 'projects')
        return (0, jsx_runtime_1.jsx)(ProjectsPanel, {});
    if (panel === 'onion')
        return (0, jsx_runtime_1.jsx)(AnimateOnionPanel_1.default, {});
    if (panel === 'export')
        return (0, jsx_runtime_1.jsx)(AnimateExportPanel_1.default, {});
    if (panel === 'settings')
        return (0, jsx_runtime_1.jsx)(AnimateSettings_1.default, {});
    if (panel === 'tags')
        return (0, jsx_runtime_1.jsx)(AnimateTagPanel_1.default, {});
    if (panel === 'sound')
        return (0, jsx_runtime_1.jsx)(AnimateSoundPanel_1.default, {});
    if (panel === 'pixelmode')
        return (0, jsx_runtime_1.jsx)(PixelModePanel, {});
    if (panel === 'server')
        return (0, jsx_runtime_1.jsx)(AnimateServerPanel_1.default, {});
    if (panel === 'replace')
        return (0, jsx_runtime_1.jsx)(AnimateReplacePanel_1.default, {});
    if (panel === 'hue')
        return (0, jsx_runtime_1.jsx)(AnimateHuePanel_1.default, {});
    if (panel === 'opened')
        return ((0, jsx_runtime_1.jsx)(AnimatePanelFrame, { title: "OPENED", wide: true, children: (0, jsx_runtime_1.jsx)(OpenedNotes, {}) }));
    return null;
}
