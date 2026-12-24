'use client';
"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = AnimateTagPanel;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const colours_1 = require("../../lib/animate/colours");
const engine_1 = require("../../lib/animate/engine");
const layers_1 = require("../../lib/animate/layers");
const project_1 = require("../../lib/animate/project");
const project_file_1 = require("../../lib/animate/project-file");
const store_1 = require("../../lib/animate/store");
const tags_1 = require("../../lib/animate/tags");
const controls_1 = require("../../lib/ui/controls");
const AnimatePanels_1 = require("./AnimatePanels");
const AnimateSlider_1 = __importDefault(require("./AnimateSlider"));
const explain_1 = require("../../lib/ui/explain");
const TEXT_FIELD = 'frame min-w-0 bg-paper px-1 py-0.5 font-mono text-key text-ink outline-none focus:outline-2 focus:outline-dotted focus:outline-focus-ring';
function Switch({ label, on, onChange }) {
    return ((0, jsx_runtime_1.jsxs)("label", { className: "flex items-center gap-2", children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: on, onChange: (event) => onChange(event.target.checked), "data-animate-behaviour": label }), label] }));
}
function change(id, patch) {
    (0, engine_1.getEngine)().edit('TAG', (project) => ({ ...project, tags: project.tags.map((tag) => (tag.id === id ? { ...tag, ...patch } : tag)) }));
}
function changeBehaviours(tag, patch) {
    change(tag.id, { behaviours: { ...tag.behaviours, ...patch } });
}
/** One tag's whole bundle: every behaviour has its own switch and setting. */
function TagEditor({ tag }) {
    const b = tag.behaviours;
    const set = (patch) => changeBehaviours(tag, patch);
    const defaults = b.layerDefaults;
    return ((0, jsx_runtime_1.jsxs)("div", { className: "flex flex-col gap-1.5", "data-animate-tag-editor": tag.id, children: [(0, jsx_runtime_1.jsxs)("div", { className: "flex flex-wrap items-center gap-2", children: [(0, jsx_runtime_1.jsxs)("label", { className: "flex items-center gap-1", children: ["NAME", (0, jsx_runtime_1.jsx)("input", { "aria-label": "Tag name", value: tag.name, maxLength: 24, className: `${TEXT_FIELD} w-32`, onChange: (event) => change(tag.id, { name: event.target.value.toUpperCase() }) })] }), (0, jsx_runtime_1.jsxs)("label", { className: "flex items-center gap-1", children: ["MARK", (0, jsx_runtime_1.jsx)("input", { "aria-label": "Tag mark", value: tag.mark, maxLength: 4, className: `${TEXT_FIELD} w-16`, onChange: (event) => change(tag.id, { mark: event.target.value.toUpperCase() }) })] }), (0, jsx_runtime_1.jsxs)("label", { className: "flex items-center gap-1", children: ["COLOUR", (0, jsx_runtime_1.jsx)("input", { type: "color", "aria-label": "Tag colour", value: tag.colour, className: "h-8 w-12 cursor-pointer border-line border-ink bg-paper p-0", onChange: (event) => change(tag.id, { colour: event.target.value }) })] })] }), (0, jsx_runtime_1.jsx)("h4", { className: "text-accent-ink", children: "COLOUR UNDER LINES" }), (0, jsx_runtime_1.jsx)(Switch, { label: "PAINT BEHIND LINES", on: b.paintBehindLines, onChange: (on) => set({ paintBehindLines: on }) }), (0, jsx_runtime_1.jsx)(Switch, { label: "STAY INSIDE LINES", on: b.stayInsideLines, onChange: (on) => set({ stayInsideLines: on }) }), (0, jsx_runtime_1.jsx)(Switch, { label: "CLOSE GAPS", on: b.closeGaps.on, onChange: (on) => set({ closeGaps: { ...b.closeGaps, on } }) }), b.closeGaps.on && (0, jsx_runtime_1.jsx)(AnimateSlider_1.default, { label: "GAP SIZE", min: 1, max: 40, step: 1, value: b.closeGaps.maxGapPx, unit: " PX", onChange: (maxGapPx) => set({ closeGaps: { ...b.closeGaps, maxGapPx } }) }), (0, jsx_runtime_1.jsx)(Switch, { label: "SHOW CLOSURES", on: b.showClosures, onChange: (on) => set({ showClosures: on }) }), (0, jsx_runtime_1.jsx)(Switch, { label: "TUCK UNDER", on: b.tuckUnder, onChange: (on) => set({ tuckUnder: on }) }), (0, jsx_runtime_1.jsx)(Switch, { label: "PROTECT LINES", on: b.protectLines, onChange: (on) => set({ protectLines: on }) }), (0, jsx_runtime_1.jsx)(Switch, { label: "CLIP TO LAYER BELOW", on: b.clipToLayerBelow, onChange: (on) => set({ clipToLayerBelow: on }) }), (0, jsx_runtime_1.jsx)(Switch, { label: "CARRY COLOUR FORWARD", on: b.carryColourForward, onChange: (on) => set({ carryColourForward: on }) }), (0, jsx_runtime_1.jsx)("h4", { className: "text-accent-ink", children: "FILLS AND RENDERS" }), (0, jsx_runtime_1.jsx)(Switch, { label: "IS FILL REFERENCE", on: b.isFillReference, onChange: (on) => set({ isFillReference: on }) }), (0, jsx_runtime_1.jsx)(Switch, { label: "IGNORED BY FILLS", on: b.ignoredByFills, onChange: (on) => set({ ignoredByFills: on }) }), (0, jsx_runtime_1.jsx)(Switch, { label: "SKIP ON EXPORT", on: b.skipOnExport, onChange: (on) => set({ skipOnExport: on }) }), (0, jsx_runtime_1.jsx)("h4", { className: "text-accent-ink", children: "ON THE SHEET" }), (0, jsx_runtime_1.jsx)(Switch, { label: "ONION SKIN", on: b.onionSkin.on, onChange: (on) => set({ onionSkin: { ...b.onionSkin, on } }) }), b.onionSkin.on && ((0, jsx_runtime_1.jsxs)("div", { role: "group", "aria-label": "Onion for this tag", className: "flex items-center gap-1", children: [(0, jsx_runtime_1.jsx)("button", { type: "button", className: b.onionSkin.mode === 'tint' ? controls_1.PLATE_PRESSED : controls_1.PLATE_MEDIUM, "aria-pressed": b.onionSkin.mode === 'tint', onClick: () => set({ onionSkin: { ...b.onionSkin, mode: 'tint' } }), ...(0, explain_1.explain)('Shows onion skin as a tint on layers with this tag.', 'Each tag can show its neighbours its own way.'), children: "[ TINT ]" }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: b.onionSkin.mode === 'outline' ? controls_1.PLATE_PRESSED : controls_1.PLATE_MEDIUM, "aria-pressed": b.onionSkin.mode === 'outline', onClick: () => set({ onionSkin: { ...b.onionSkin, mode: 'outline' } }), ...(0, explain_1.explain)('Shows onion skin as outlines on layers with this tag.', 'Each tag can show its neighbours its own way.'), children: "[ OUTLINE ]" })] })), (0, jsx_runtime_1.jsx)(Switch, { label: "DIM WHEN INACTIVE", on: b.dimWhenInactive.on, onChange: (on) => set({ dimWhenInactive: { ...b.dimWhenInactive, on } }) }), b.dimWhenInactive.on && ((0, jsx_runtime_1.jsxs)("div", { className: "flex items-center gap-2", children: [(0, jsx_runtime_1.jsx)(Switch, { label: "TINT WHILE DIMMED", on: b.dimWhenInactive.tint !== null, onChange: (on) => set({ dimWhenInactive: { ...b.dimWhenInactive, tint: on ? (b.dimWhenInactive.tint ?? tag.colour) : null } }) }), b.dimWhenInactive.tint !== null && ((0, jsx_runtime_1.jsx)("input", { type: "color", "aria-label": "Dim tint", value: b.dimWhenInactive.tint, className: "h-8 w-12 cursor-pointer border-line border-ink bg-paper p-0", onChange: (event) => set({ dimWhenInactive: { ...b.dimWhenInactive, tint: event.target.value } }) }))] })), (0, jsx_runtime_1.jsx)(Switch, { label: "HOLD FOR WHOLE SHOT", on: b.holdWholeShot, onChange: (on) => set({ holdWholeShot: on }) }), (0, jsx_runtime_1.jsx)(Switch, { label: "AUTO-NEW DRAWING", on: b.autoNewDrawing, onChange: (on) => set({ autoNewDrawing: on }) }), (0, jsx_runtime_1.jsx)(Switch, { label: "ALWAYS ON TOP", on: b.alwaysOnTop, onChange: (on) => set({ alwaysOnTop: on }) }), (0, jsx_runtime_1.jsx)("h4", { className: "text-accent-ink", children: "A NEW LAYER STARTS WITH" }), (0, jsx_runtime_1.jsxs)("label", { className: "flex items-center justify-between gap-2", children: ["BLEND", (0, jsx_runtime_1.jsx)("select", { "aria-label": "Starting blend", value: defaults.blend, onChange: (event) => set({ layerDefaults: { ...defaults, blend: event.target.value } }), className: "frame bg-paper px-1 py-0.5 font-mono text-key text-ink", children: Object.keys(layers_1.BLEND_LABELS).map((mode) => ((0, jsx_runtime_1.jsx)("option", { value: mode, children: layers_1.BLEND_LABELS[mode] }, mode))) })] }), (0, jsx_runtime_1.jsx)(AnimateSlider_1.default, { label: "OPACITY", min: 0, max: 1, step: 0.05, value: defaults.opacity, percent: true, onChange: (opacity) => set({ layerDefaults: { ...defaults, opacity } }) }), (0, jsx_runtime_1.jsx)(Switch, { label: "ITS OWN STEADINESS", on: defaults.stabiliser !== null, onChange: (on) => set({ layerDefaults: { ...defaults, stabiliser: on ? 0.5 : null } }) }), defaults.stabiliser !== null && (0, jsx_runtime_1.jsx)(AnimateSlider_1.default, { label: "STEADY", min: 0, max: 1, step: 0.05, value: defaults.stabiliser, percent: true, onChange: (stabiliser) => set({ layerDefaults: { ...defaults, stabiliser } }) }), (0, jsx_runtime_1.jsx)(Switch, { label: "STARTS LOCKED", on: b.startLocked, onChange: (on) => set({ startLocked: on }) })] }));
}
/** The tag editor: every tag, its switch, and its behaviours. Tags save with the project and travel as a small file. */
function AnimateTagPanel() {
    const tags = (0, store_1.useStudio)((state) => state.project.tags);
    const layerId = (0, store_1.useStudio)((state) => state.layerId);
    const gap = (0, store_1.useStudio)((state) => state.settings.defaultGap);
    const node = (0, store_1.useStudio)((state) => (0, project_1.findNode)(state.project, state.layerId));
    const [openId, setOpenId] = (0, react_1.useState)(null);
    const file = (0, react_1.useRef)(null);
    const engine = (0, engine_1.getEngine)();
    const open = tags.find((tag) => tag.id === openId) ?? null;
    const makeTag = (from) => {
        let id = '';
        engine.edit('NEW TAG', (project) => {
            id = `t_${project.nextId}`;
            const count = project.tags.length + 1;
            const behaviours = from === null ? { ...(0, tags_1.blankBehaviours)(), closeGaps: { on: false, maxGapPx: gap } } : from.behaviours;
            const tag = { id, name: from === null ? `TAG ${count}` : `${from.name} 2`.slice(0, 24), colour: from?.colour ?? colours_1.TAG_COLOURS.ink, mark: from?.mark ?? `T${count}`, builtin: false, on: true, behaviours };
            return { ...project, nextId: project.nextId + 1, tags: [...project.tags, tag] };
        });
        setOpenId(id);
    };
    return ((0, jsx_runtime_1.jsxs)(AnimatePanels_1.AnimatePanelFrame, { title: "TAGS", wide: true, children: [(0, jsx_runtime_1.jsxs)("div", { className: "mb-2 flex flex-wrap gap-1", children: [(0, jsx_runtime_1.jsx)("button", { type: "button", className: controls_1.PLATE_MEDIUM, onClick: () => makeTag(null), ...(0, explain_1.explain)('Makes a new blank tag and opens it for setting up.', 'For a way of behaving that none of the tags has yet.'), children: "[ NEW TAG ]" }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: controls_1.PLATE_MEDIUM, ...(0, explain_1.explain)('Saves your own tags, and the one that is open, to a file (animate-tags.json).', 'For carrying them to another project.'), onClick: () => void (0, project_file_1.saveBlobAs)(new Blob([(0, tags_1.exportTagPreset)(tags.filter((tag) => !tag.builtin || tag.id === openId))], { type: 'application/json' }), 'animate-tags.json', 'Tag preset', ['.json']), children: "[ SAVE TAGS ]" }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: controls_1.PLATE_MEDIUM, onClick: () => file.current?.click(), ...(0, explain_1.explain)('Adds the tags from a tag file to this project.', 'The tags already here stay.'), children: "[ LOAD TAGS ]" }), (0, jsx_runtime_1.jsx)("input", { ref: file, id: "animate-tag-file", type: "file", accept: ".json", className: "sr-only", tabIndex: -1, "aria-label": "Tag preset file", onChange: (event) => {
                            const chosen = event.target.files?.[0];
                            event.target.value = '';
                            if (chosen === undefined)
                                return;
                            void chosen.text().then((text) => {
                                const read = (0, tags_1.readTagPreset)(text);
                                if (read.length === 0) {
                                    engine.notify('THAT IS NOT A TAG FILE', true);
                                    return;
                                }
                                engine.edit('LOAD TAGS', (project) => {
                                    let next = project.nextId;
                                    const added = read.map((tag) => {
                                        next += 1;
                                        return { ...tag, id: `t_${next}` };
                                    });
                                    return { ...project, nextId: next + 1, tags: [...project.tags, ...added] };
                                });
                                engine.notify(`LOADED ${read.length} ${read.length === 1 ? 'TAG' : 'TAGS'}`);
                            });
                        } })] }), (0, jsx_runtime_1.jsx)("ul", { className: "mb-3 flex flex-col gap-1", children: tags.map((tag, index) => ((0, jsx_runtime_1.jsxs)("li", { className: "flex flex-wrap items-center gap-1 border-b border-ink pb-1", "data-animate-tag-row": tag.id, children: [(0, jsx_runtime_1.jsx)("span", { className: "px-0.5 text-label", style: { backgroundColor: tag.colour, color: (0, colours_1.inkOn)(tag.colour) }, children: tag.mark }), (0, jsx_runtime_1.jsx)("span", { className: "min-w-24 flex-1 truncate", title: tag.name, children: tag.name }), index < 9 && (0, jsx_runtime_1.jsxs)("span", { title: "A new layer with this tag", children: ["CTRL + ", index + 1] }), (0, jsx_runtime_1.jsxs)("button", { type: "button", className: tag.on ? controls_1.PLATE_PRESSED : controls_1.PLATE_MEDIUM, "aria-pressed": tag.on, "aria-label": `${tag.name} smarts ${tag.on ? 'on' : 'off'}`, onClick: () => change(tag.id, { on: !tag.on }), ...(0, explain_1.explain)(tag.on ? "Switches this tag's smarts off." : "Switches this tag's smarts on.", 'The tag stays on its layers either way.'), children: ["[ ", tag.on ? 'ON' : 'OFF', " ]"] }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: openId === tag.id ? controls_1.PLATE_PRESSED : controls_1.PLATE_MEDIUM, "aria-pressed": openId === tag.id, "aria-label": `Edit ${tag.name}`, onClick: () => setOpenId(openId === tag.id ? null : tag.id), ...(0, explain_1.explain)(openId === tag.id ? "Closes this tag's settings." : "Opens this tag's settings below the list.", 'Its name, mark, colour and every way it behaves.'), children: "[ EDIT ]" }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: controls_1.PLATE_MEDIUM, "aria-label": `Copy ${tag.name}`, onClick: () => makeTag(tag), ...(0, explain_1.explain)('Makes a new tag that behaves like this one, and opens it.', 'For a variation without changing the original.'), children: "[ COPY ]" }), !tag.builtin && ((0, jsx_runtime_1.jsx)("button", { type: "button", className: controls_1.PLATE_MEDIUM, "aria-label": `Delete ${tag.name}`, ...(0, explain_1.explain)('Deletes this tag and takes it off its layers, at once.', 'The layers and drawings stay, and UNDO brings the tag back.'), onClick: () => {
                                engine.edit('DELETE TAG', (project) => ({
                                    ...project,
                                    tags: project.tags.filter((t) => t.id !== tag.id),
                                    nodes: project.nodes.map((n) => (n.tagId === tag.id ? { ...n, tagId: null } : n)),
                                }));
                                if (openId === tag.id)
                                    setOpenId(null);
                            }, children: "[ DELETE ]" })), node !== null && ((0, jsx_runtime_1.jsx)("button", { type: "button", className: node.tagId === tag.id ? controls_1.PLATE_PRESSED : controls_1.PLATE_MEDIUM, "aria-pressed": node.tagId === tag.id, "aria-label": `Put ${tag.name} on ${node.name}`, onClick: () => (0, layers_1.applyTag)(layerId, node.tagId === tag.id ? null : tag.id), ...(0, explain_1.explain)(node.tagId === tag.id ? 'Takes this tag off the row you have picked.' : 'Puts this tag on the row you have picked.', "A layer takes the tag's starting settings; a folder passes the tag down."), children: "[ PUT ON ]" }))] }, tag.id))) }), open !== null && (0, jsx_runtime_1.jsx)(TagEditor, { tag: open })] }));
}
