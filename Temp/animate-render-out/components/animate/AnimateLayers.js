'use client';
"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.TagChip = TagChip;
exports.default = AnimateLayers;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const colours_1 = require("../../lib/animate/colours");
const layers_1 = require("../../lib/animate/layers");
const project_1 = require("../../lib/animate/project");
const store_1 = require("../../lib/animate/store");
const tags_1 = require("../../lib/animate/tags");
const controls_1 = require("../../lib/ui/controls");
const AnimateSlider_1 = __importDefault(require("./AnimateSlider"));
const explain_1 = require("../../lib/ui/explain");
const SMALL_KEY = 'key inline-flex h-6 w-5 shrink-0 cursor-pointer items-center justify-center text-key leading-none';
/** A tag's chip: its colour and short mark. Dotted when it's only passed down from a folder. */
function TagChip({ project, node }) {
    const tag = (0, tags_1.tagOf)(project, node);
    if (tag === null)
        return null;
    return ((0, jsx_runtime_1.jsx)("span", { title: node.tagId === null ? `${tag.name} (FROM ITS FOLDER)` : tag.name, "data-animate-chip": tag.id, className: `shrink-0 px-0.5 text-label leading-tight ${node.tagId === null ? 'opacity-70' : ''}`, style: { backgroundColor: tag.colour, color: (0, colours_1.inkOn)(tag.colour) }, children: tag.mark }));
}
function Toggle({ on, label, letter, off, onPress, words }) {
    return ((0, jsx_runtime_1.jsx)("button", { type: "button", className: on ? `${SMALL_KEY} key-on` : SMALL_KEY, "aria-pressed": on, "aria-label": label, title: label, onClick: onPress, ...(0, explain_1.explainFrom)(words), children: on ? letter : (off ?? '.') }));
}
function Row({ project, node, active, dropMark, onGrab }) {
    const depth = (0, project_1.depthOf)(project, node);
    return ((0, jsx_runtime_1.jsxs)("li", { "data-animate-row": node.id, "data-kind": node.kind, className: `flex items-center gap-1 border-b border-ink py-0.5 pr-1 text-key ${active ? 'bg-ink text-paper' : 'text-ink'} ${dropMark === 'above' ? 'border-t-thick border-t-bubble' : ''} ${dropMark === 'into' ? 'outline-2 outline-bubble' : ''}`, style: { paddingLeft: 4 + depth * 12 }, children: [node.label !== null && (0, jsx_runtime_1.jsx)("span", { "aria-hidden": "true", className: "h-4 w-1.5 shrink-0", style: { backgroundColor: node.label } }), node.kind === 'folder' && (0, jsx_runtime_1.jsx)(Toggle, { on: !node.collapsed, label: node.collapsed ? 'Open the folder' : 'Close the folder', letter: "-", off: "+", onPress: () => (0, layers_1.toggleRow)(node.id, 'collapsed'), words: { what: node.collapsed ? 'Opens the folder, so the layers inside are listed.' : 'Closes the folder, so the layers inside are tucked away in the list.', why: 'Nothing on the sheet changes.' } }), (0, jsx_runtime_1.jsx)(Toggle, { on: node.visible, label: `${node.visible ? 'Hide' : 'Show'} ${node.name}`, letter: "V", onPress: () => (0, layers_1.toggleRow)(node.id, 'visible'), words: { what: node.visible ? 'Hides this row from the sheet.' : 'Shows this row on the sheet again.', why: 'Nothing in it is changed.' } }), (0, jsx_runtime_1.jsx)(Toggle, { on: node.locked, label: `${node.locked ? 'Unlock' : 'Lock'} ${node.name}`, letter: "L", onPress: () => (0, layers_1.toggleRow)(node.id, 'locked'), words: { what: node.locked ? 'Unlocks this row, so it can be drawn on again.' : 'Locks this row, so nothing can be drawn on it.', why: 'For keeping finished work safe.' } }), (0, jsx_runtime_1.jsx)(Toggle, { on: node.solo, label: `Solo ${node.name}`, letter: "S", onPress: () => (0, layers_1.toggleRow)(node.id, 'solo'), words: { what: node.solo ? 'Ends solo on this row.' : 'Shows only this row, and any others set to solo.', why: 'For looking at one thing on its own without hiding the rest one by one.' } }), (0, jsx_runtime_1.jsx)("button", { type: "button", "aria-pressed": active, ...(0, explain_1.explain)('Picks this row to work on; drag it to move it in the list.', 'Drop it on the middle of a folder to put it inside.'), className: "min-w-0 flex-1 cursor-grab touch-none truncate text-left", onPointerDown: (event) => onGrab(event, node.id), onClick: (event) => {
                    if (event.detail === 0)
                        (0, layers_1.selectRow)(node.id);
                }, children: node.kind === 'folder' ? `${node.name} /` : node.name }), (0, jsx_runtime_1.jsx)(TagChip, { project: project, node: node })] }));
}
/** A Figure's two planes, under its row: pick one to draw on, and hide or lock each apart. */
function PlaneRows({ project, node, active }) {
    const plane = (0, store_1.useStudio)((state) => state.plane);
    const depth = (0, project_1.depthOf)(project, node) + 1;
    return ((0, jsx_runtime_1.jsx)(jsx_runtime_1.Fragment, { children: ['line', 'colour'].map((name) => ((0, jsx_runtime_1.jsxs)("li", { "data-animate-plane-row": name, className: "flex items-center gap-1 border-b border-ink py-0.5 pr-1 text-key text-ink", style: { paddingLeft: 4 + depth * 12 }, children: [(0, jsx_runtime_1.jsx)(Toggle, { on: !node.planeHidden[name], label: `${node.planeHidden[name] ? 'Show' : 'Hide'} the ${name} plane`, letter: "V", onPress: () => (0, layers_1.setRow)(node.id, { planeHidden: { ...node.planeHidden, [name]: !node.planeHidden[name] } }, 'PLANE'), words: { what: node.planeHidden[name] ? `Shows the ${name} plane of this layer again.` : `Hides the ${name} plane of this layer.`, why: 'Lines and colour can be looked at apart.' } }), (0, jsx_runtime_1.jsx)(Toggle, { on: node.planeLocked[name], label: `${node.planeLocked[name] ? 'Unlock' : 'Lock'} the ${name} plane`, letter: "L", onPress: () => (0, layers_1.setRow)(node.id, { planeLocked: { ...node.planeLocked, [name]: !node.planeLocked[name] } }, 'PLANE'), words: { what: node.planeLocked[name] ? `Unlocks the ${name} plane, so it can be drawn on again.` : `Locks the ${name} plane, so nothing can be drawn on it.`, why: 'One plane can be kept safe while you work on the other.' } }), (0, jsx_runtime_1.jsxs)("button", { type: "button", className: active && plane === name ? controls_1.PLATE_PRESSED : controls_1.PLATE_MEDIUM, "aria-pressed": active && plane === name, "data-animate-plane": name, ...(0, explain_1.explain)(`Picks the ${name} plane as the one you draw on.`, 'Line and colour are kept apart, so one can be changed without the other.'), onClick: () => {
                        (0, layers_1.selectRow)(node.id);
                        store_1.useStudio.setState({ plane: name });
                    }, children: ["[ ", name.toUpperCase(), " ]"] })] }, name))) }));
}
/** What's picked: its name, opacity, blend, label and tag. */
function Details({ project, node }) {
    return ((0, jsx_runtime_1.jsxs)("div", { className: "flex flex-col gap-1 p-1 text-key", children: [(0, jsx_runtime_1.jsxs)("label", { className: "flex flex-col gap-0.5", children: [(0, jsx_runtime_1.jsx)("span", { children: "NAME" }), (0, jsx_runtime_1.jsx)("input", { value: node.name, maxLength: 40, "aria-label": "Layer name", onChange: (event) => (0, layers_1.tweakRow)(node.id, { name: event.target.value }), className: "frame w-full bg-paper px-1 py-0.5 font-mono text-key text-ink outline-none focus:outline-2 focus:outline-dotted focus:outline-focus-ring" })] }), (0, jsx_runtime_1.jsx)(AnimateSlider_1.default, { label: "OPACITY", min: 0, max: 1, step: 0.05, value: node.opacity, percent: true, onChange: (value) => (0, layers_1.tweakRow)(node.id, { opacity: value }) }), (0, jsx_runtime_1.jsxs)("label", { className: "flex items-center justify-between gap-2", children: [(0, jsx_runtime_1.jsx)("span", { children: "BLEND" }), (0, jsx_runtime_1.jsx)("select", { value: node.blend, "aria-label": "Blend mode", onChange: (event) => (0, layers_1.setRow)(node.id, { blend: event.target.value }, 'BLEND'), className: "frame bg-paper px-1 py-0.5 font-mono text-key text-ink", children: Object.keys(layers_1.BLEND_LABELS).map((mode) => ((0, jsx_runtime_1.jsx)("option", { value: mode, children: layers_1.BLEND_LABELS[mode] }, mode))) })] }), (0, jsx_runtime_1.jsxs)("label", { className: "flex items-center justify-between gap-2", children: [(0, jsx_runtime_1.jsx)("span", { children: "TAG" }), (0, jsx_runtime_1.jsxs)("select", { value: node.tagId ?? '', "aria-label": "Tag", "data-animate-tag-select": true, onChange: (event) => (0, layers_1.applyTag)(node.id, event.target.value === '' ? null : event.target.value), className: "frame min-w-0 flex-1 bg-paper px-1 py-0.5 font-mono text-key text-ink", children: [(0, jsx_runtime_1.jsx)("option", { value: "", children: node.parent === null ? 'NONE' : 'FROM ITS FOLDER' }), project.tags.map((tag) => ((0, jsx_runtime_1.jsx)("option", { value: tag.id, children: tag.name }, tag.id)))] })] }), (0, jsx_runtime_1.jsxs)("div", { role: "group", "aria-label": "Colour label", className: "flex flex-wrap items-center gap-1", children: [(0, jsx_runtime_1.jsx)("button", { type: "button", className: SMALL_KEY, "aria-label": "No label", "aria-pressed": node.label === null, onClick: () => (0, layers_1.setRow)(node.id, { label: null }, 'LABEL'), ...(0, explain_1.explain)('Takes the colour label off this row.', 'The drawing is not changed.'), children: "X" }), colours_1.LABEL_COLOURS.map((colour) => ((0, jsx_runtime_1.jsx)("button", { type: "button", "aria-label": `Label ${colour}`, ...(0, explain_1.explain)('Gives this row this colour label.', 'A strip of it shows beside the name, for telling rows apart.'), "aria-pressed": node.label === colour, className: `h-5 w-5 cursor-pointer border-line ${node.label === colour ? 'border-bubble' : 'border-ink'}`, style: { backgroundColor: colour }, onClick: () => (0, layers_1.setRow)(node.id, { label: colour }, 'LABEL') }, colour)))] }), (0, jsx_runtime_1.jsxs)("button", { type: "button", className: controls_1.PLATE_MEDIUM, onClick: () => (0, layers_1.deleteRow)(node.id), title: "ALT + DELETE", ...(0, explain_1.explain)(node.kind === 'folder' ? 'Deletes this folder and everything inside it, at once.' : 'Deletes this layer and its drawings, at once.', 'UNDO brings it back. The last layer always stays.'), children: ["[ DELETE ", node.kind === 'folder' ? 'FOLDER' : 'LAYER', " ]"] })] }));
}
/** The layer list. Drag a name to reorder; drop on the middle of a folder to put it inside. */
function AnimateLayers() {
    const project = (0, store_1.useStudio)((state) => state.project);
    const layerId = (0, store_1.useStudio)((state) => state.layerId);
    const [drop, setDrop] = (0, react_1.useState)(null);
    const rows = (0, project_1.visibleRows)(project);
    const active = (0, project_1.findNode)(project, layerId);
    const grab = (event, id) => {
        const start = { x: event.clientX, y: event.clientY };
        const target = event.currentTarget;
        target.setPointerCapture(event.pointerId);
        let dragging = false;
        let aim = null;
        const onMove = (move) => {
            if (!dragging && Math.hypot(move.clientX - start.x, move.clientY - start.y) < 6)
                return;
            dragging = true;
            const under = document.elementFromPoint(move.clientX, move.clientY)?.closest('[data-animate-row]');
            if (under == null) {
                aim = null;
            }
            else {
                const box = under.getBoundingClientRect();
                const at = (move.clientY - box.top) / box.height;
                aim = { id: under.dataset.animateRow ?? '', mark: under.dataset.kind === 'folder' && at > 0.35 ? 'into' : 'above' };
            }
            setDrop(aim);
        };
        const onUp = (up) => {
            target.removeEventListener('pointermove', onMove);
            target.removeEventListener('pointerup', onUp);
            target.removeEventListener('pointercancel', onUp);
            setDrop(null);
            if (!dragging) {
                (0, layers_1.selectRow)(id);
                return;
            }
            if (up.type === 'pointercancel' || aim === null || aim.id === id)
                return;
            if (aim.mark === 'into') {
                (0, layers_1.dropRow)(id, null, aim.id);
            }
            else {
                const onto = (0, project_1.findNode)(store_1.useStudio.getState().project, aim.id);
                (0, layers_1.dropRow)(id, aim.id, onto?.parent ?? null);
            }
        };
        target.addEventListener('pointermove', onMove);
        target.addEventListener('pointerup', onUp);
        target.addEventListener('pointercancel', onUp);
    };
    return ((0, jsx_runtime_1.jsxs)("aside", { "aria-label": "Layers", className: "flex h-full w-60 max-w-full flex-col border-l-line border-ink bg-sun-pale text-key", children: [(0, jsx_runtime_1.jsxs)("div", { className: "flex flex-wrap items-center gap-1 p-1", children: [(0, jsx_runtime_1.jsx)("button", { type: "button", className: controls_1.PLATE_MEDIUM, onClick: () => (0, layers_1.newRow)('layer'), title: "SHIFT + N", ...(0, explain_1.explain)('Adds a new empty layer by the one you are on, and picks it (SHIFT + N).', 'For drawing something apart from what is already there.'), children: "[ + LAYER ]" }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: controls_1.PLATE_MEDIUM, onClick: () => (0, layers_1.newRow)('folder'), title: "SHIFT + G", ...(0, explain_1.explain)('Adds a new folder to the layer list (SHIFT + G).', 'For keeping related layers together.'), children: "[ + FOLDER ]" }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: controls_1.PLATE_MEDIUM, onClick: () => store_1.useStudio.setState({ panel: 'tags' }), title: "SHIFT + T", ...(0, explain_1.explain)('Opens the layer tags (SHIFT + T).', 'A tag gives a layer a colour mark and smart ways of behaving.'), children: "[ TAGS ]" })] }), (0, jsx_runtime_1.jsx)("ul", { className: "max-h-[50%] min-h-16 flex-1 overflow-y-auto border-y-line border-ink", children: rows.map((node) => ((0, jsx_runtime_1.jsxs)(react_1.Fragment, { children: [(0, jsx_runtime_1.jsx)(Row, { project: project, node: node, active: node.id === layerId, dropMark: drop?.id === node.id ? drop.mark : null, onGrab: grab }), node.kind === 'layer' && (0, tags_1.isFigure)(project, node) && (0, jsx_runtime_1.jsx)(PlaneRows, { project: project, node: node, active: node.id === layerId })] }, node.id))) }), active !== null && (0, jsx_runtime_1.jsx)("div", { className: "min-h-0 flex-1 overflow-y-auto", children: (0, jsx_runtime_1.jsx)(Details, { project: project, node: active }) })] }));
}
