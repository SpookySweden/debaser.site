"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.useEffects = void 0;
exports.outline = outline;
exports.openReplace = openReplace;
exports.applyReplace = applyReplace;
exports.stopPreview = stopPreview;
exports.showPreview = showPreview;
exports.setShift = setShift;
exports.openHue = openHue;
exports.applyShift = applyShift;
exports.installPixelEffects = installPixelEffects;
/**
 * PIXEL MODE's OUTLINE, REPLACE COLOUR and HUE, LIGHTNESS. The sums are in `pixel.ts`; here they land on the stage as ordinary pixel marks,
 * one undo step each (REPLACE COLOUR over every frame of a layer too). A selection keeps them inside it, and a locked layer refuses as the
 * pencil does.
 */
const zustand_1 = require("zustand");
const actions_1 = require("./actions");
const engine_1 = require("./engine");
const history_1 = require("./history");
const paint_1 = require("./paint");
const pixel_1 = require("./pixel");
const pixel_select_1 = require("./pixel-select");
const pixel_tools_1 = require("./pixel-tools");
const planes_1 = require("./planes");
const project_1 = require("./project");
const store_1 = require("./store");
const NO_SHIFT = { hue: 0, strength: 0, lightness: 0 };
exports.useEffects = (0, zustand_1.create)(() => ({ from: '#000000', to: '#ffffff', under: null, everyFrame: false, swatchToo: false, shift: NO_SHIFT }));
// ── OUTLINE ────────────────────────────────────────────────────────────────────────────────
function outline() {
    const engine = (0, engine_1.getEngine)();
    const target = (0, pixel_tools_1.targetFor)(engine, false);
    if (target === null)
        return;
    const bytes = (0, pixel_tools_1.planeBytes)(engine, target.node, target.plane);
    if (bytes === null) {
        engine.notify('ONE MOMENT');
        return;
    }
    const { width, height } = engine.project;
    const selection = (0, pixel_select_1.pixelSelection)();
    const drawn = selection === null ? bytes.some((v, i) => i % 4 === 3 && v >= 128) : [...selection.indexes].some((i) => bytes[i * 4 + 3] >= 128);
    if (!drawn) {
        engine.notify(selection === null ? 'NOTHING TO OUTLINE: THIS DRAWING IS EMPTY' : 'NOTHING TO OUTLINE IN THE SELECTION');
        return;
    }
    const t = store_1.useStudio.getState().settings.pixelTools;
    const cells = (0, pixel_1.outlineCells)(bytes, width, height, selection, { inside: t.outlineInside, joined: t.outlineJoined, tiled: engine.project.pixel?.tiled === true });
    if (cells.size === 0) {
        engine.notify('NO ROOM FOR A LINE THERE');
        return;
    }
    (0, pixel_tools_1.commitMarks)(engine, target, 'OUTLINE', [{ colour: store_1.useStudio.getState().colour, runs: (0, pixel_1.cellsToRuns)(cells) }]);
}
function toggleOutline(which) {
    const { pixelTools } = store_1.useStudio.getState().settings;
    (0, store_1.updateSettings)({ pixelTools: { ...pixelTools, [which]: !pixelTools[which] } });
}
// ── REPLACE COLOUR ─────────────────────────────────────────────────────────────────────────
/** The colour of the pixel under the pen on the plane being drawn on, or null. */
function underThePen(engine) {
    const { layerId, plane } = store_1.useStudio.getState();
    const node = (0, project_1.findNode)(engine.project, layerId);
    if (engine.hover === null || node === null)
        return null;
    const x = Math.floor(engine.hover.x);
    const y = Math.floor(engine.hover.y);
    const { width, height } = engine.project;
    if (x < 0 || y < 0 || x >= width || y >= height)
        return null;
    const bytes = (0, pixel_tools_1.planeBytes)(engine, node, plane);
    return bytes === null ? null : (0, pixel_1.pixelHex)(bytes, width, x, y);
}
function openReplace() {
    const engine = (0, engine_1.getEngine)();
    if (store_1.useStudio.getState().panel === 'replace') {
        store_1.useStudio.setState({ panel: 'none' });
        return;
    }
    if ((0, pixel_tools_1.targetFor)(engine, true) === null)
        return;
    const under = underThePen(engine);
    const { colour, colour2 } = store_1.useStudio.getState();
    exports.useEffects.setState({ under, from: under ?? colour.toLowerCase(), to: colour2.toLowerCase() });
    store_1.useStudio.setState({ panel: 'replace', popup: null });
}
/** APPLY: every pixel of FROM becomes TO, on this drawing or on every drawing of this layer, in one undo step. */
async function applyReplace() {
    const engine = (0, engine_1.getEngine)();
    const target = (0, pixel_tools_1.targetFor)(engine, true);
    if (target === null)
        return;
    const { from, to, everyFrame, swatchToo } = exports.useEffects.getState();
    if (from.toLowerCase() === to.toLowerCase()) {
        engine.notify('THOSE ARE THE SAME COLOUR');
        return;
    }
    const here = engine.celForDrawing(target.node);
    if (here === null)
        return;
    const ids = everyFrame ? [...new Set(target.node.cels.map((cel) => cel.drawingId))] : [here.drawingId];
    const generation = engine.swapCount;
    const before = engine.project;
    const pictures = [];
    for (const id of ids) {
        const key = (0, planes_1.planeKey)(id, target.plane);
        // A drawing with nothing on this plane has nothing to replace.
        if ((before.drawings[id]?.planes[target.plane].length ?? 0) === 0)
            continue;
        pictures.push({ id, key, canvas: await engine.planes.open(key) });
    }
    // Waiting on storage: if anything changed meanwhile, do nothing rather than lay it on something else.
    if (generation !== engine.swapCount || engine.project !== before || engine.isBusy()) {
        engine.notify('ONE MOMENT, THEN APPLY AGAIN');
        return;
    }
    const { width, height } = before;
    const selection = (0, pixel_select_1.pixelSelection)();
    const patches = [];
    let after = before;
    let count = 0;
    const changed = [];
    for (const { id, key, canvas } of pictures) {
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (ctx === null)
            continue;
        const found = (0, pixel_1.replaceMarks)(ctx.getImageData(0, 0, width, height).data, width, height, selection, from, to);
        if (found.count === 0)
            continue;
        const bounds = (0, pixel_1.runsBounds)(found.marks.flatMap((mark) => mark.runs));
        if (bounds === null)
            continue;
        const ops = opsFor(found.marks, target.plane);
        if (engine.planes.peek(key) !== canvas)
            engine.planes.adopt(key, canvas);
        engine.planes.markDirty(key);
        const copyBefore = (0, history_1.copyRect)(canvas, bounds);
        for (const op of ops)
            (0, paint_1.paintPixelOp)(ctx, op);
        patches.push({ key, rect: bounds, before: copyBefore, after: (0, history_1.copyRect)(canvas, bounds) });
        for (const op of ops)
            after = (0, project_1.addOp)(after, id, target.plane, op);
        count += found.count;
        changed.push(id);
    }
    if (count === 0) {
        engine.notify('NO PIXEL HAS THAT COLOUR');
        return;
    }
    if (swatchToo)
        after = { ...after, palette: after.palette.map((s) => (s.colour.toLowerCase() === from.toLowerCase() ? { ...s, colour: to.toLowerCase() } : s)) };
    engine.pushStep('REPLACE COLOUR', before, after, patches);
    engine.paintNow();
    for (const id of changed)
        engine.afterStroke(target.node.id, id, target.plane);
    store_1.useStudio.setState({ panel: 'none' });
    engine.notify(`${count} PIXEL${count === 1 ? '' : 'S'} CHANGED${changed.length > 1 ? ` ON ${changed.length} DRAWINGS` : ''}`);
}
let opCount = 0;
function opsFor(marks, plane) {
    return marks.map((mark) => ({ kind: 'pixel', id: `fx_${Date.now().toString(36)}${(opCount++).toString(36)}`, plane, colour: mark.colour, runs: mark.runs }));
}
// ── HUE, LIGHTNESS ─────────────────────────────────────────────────────────────────────────
/** The preview standing in the stage's picture, so it can be taken away again without touching anyone else's. */
let preview = null;
let previewSelection = null;
function stopPreview() {
    const engine = (0, engine_1.getEngine)();
    if (preview === null)
        return;
    if (engine.previewOverrides === preview)
        engine.previewOverrides = null;
    preview = null;
    engine.invalidate();
}
/** Shows what APPLY would do, on the sheet, leaving the drawing itself alone. */
function showPreview() {
    const engine = (0, engine_1.getEngine)();
    const { panel, layerId, plane, playing } = store_1.useStudio.getState();
    const node = (0, project_1.findNode)(engine.project, layerId);
    const cel = node === null ? null : engine.celForDrawing(node);
    if (panel !== 'hue' || playing || node === null || cel === null || engine.refusal(node, plane) !== null) {
        stopPreview();
        return;
    }
    const key = (0, planes_1.planeKey)(cel.drawingId, plane);
    const base = engine.planes.openNow(key);
    const bytes = (0, pixel_tools_1.planeBytes)(engine, node, plane);
    if (base === null || bytes === null) {
        // The picture is still coming from storage: show it as it is, and the preview when it arrives.
        stopPreview();
        void engine.planes.open(key).then(showPreview);
        return;
    }
    const { width, height } = engine.project;
    previewSelection = (0, pixel_select_1.pixelSelection)();
    const canvas = new OffscreenCanvas(width, height);
    const ctx = canvas.getContext('2d');
    if (ctx === null)
        return;
    ctx.drawImage(base, 0, 0);
    for (const op of opsFor((0, pixel_1.shiftMarks)(bytes, width, height, previewSelection, exports.useEffects.getState().shift).marks, plane))
        (0, paint_1.paintPixelOp)(ctx, op);
    preview = new Map([[key, canvas]]);
    engine.previewOverrides = preview;
    engine.paintNow();
}
function setShift(change) {
    const limit = (v, most) => (Number.isFinite(v) ? Math.max(-most, Math.min(most, Math.round(v))) : 0);
    const next = { ...exports.useEffects.getState().shift, ...change };
    exports.useEffects.setState({ shift: { hue: limit(next.hue, 180), strength: limit(next.strength, 100), lightness: limit(next.lightness, 100) } });
    showPreview();
}
function openHue() {
    const engine = (0, engine_1.getEngine)();
    if (store_1.useStudio.getState().panel === 'hue') {
        store_1.useStudio.setState({ panel: 'none' });
        return;
    }
    if ((0, pixel_tools_1.targetFor)(engine, true) === null)
        return;
    exports.useEffects.setState({ shift: NO_SHIFT });
    store_1.useStudio.setState({ panel: 'hue', popup: null });
}
/** APPLY: the shift laid as one undo step. */
function applyShift() {
    const engine = (0, engine_1.getEngine)();
    stopPreview();
    const target = (0, pixel_tools_1.targetFor)(engine, true);
    if (target === null)
        return;
    const bytes = (0, pixel_tools_1.planeBytes)(engine, target.node, target.plane);
    if (bytes === null) {
        engine.notify('ONE MOMENT');
        return;
    }
    const { width, height } = engine.project;
    const found = (0, pixel_1.shiftMarks)(bytes, width, height, (0, pixel_select_1.pixelSelection)(), exports.useEffects.getState().shift);
    store_1.useStudio.setState({ panel: 'none' });
    if (found.count === 0) {
        engine.notify('NOTHING CHANGED');
        return;
    }
    (0, pixel_tools_1.commitMarks)(engine, target, 'HUE, LIGHTNESS', found.marks, () => engine.notify(`${found.count} PIXEL${found.count === 1 ? '' : 'S'} CHANGED`));
}
// ── the keys ───────────────────────────────────────────────────────────────────────────────
let installed = false;
/** Called once when the studio opens, after the selection. */
function installPixelEffects() {
    if (installed)
        return;
    installed = true;
    const engine = (0, engine_1.getEngine)();
    const px = (run) => () => {
        if (engine.isPixel)
            run();
    };
    (0, actions_1.addPixelActions)([
        { id: 'px.outline', label: 'OUTLINE', group: 'PIXEL EFFECTS', key: 'shift+p', run: px(outline) },
        {
            id: 'px.outline.side',
            get label() {
                return `OUTLINE GOES: ${store_1.useStudio.getState().settings.pixelTools.outlineInside ? 'INSIDE' : 'OUTSIDE'}`;
            },
            group: 'PIXEL EFFECTS',
            key: '',
            run: px(() => toggleOutline('outlineInside')),
        },
        {
            id: 'px.outline.corners',
            get label() {
                return `OUTLINE CORNERS: ${store_1.useStudio.getState().settings.pixelTools.outlineJoined ? 'JOINED' : 'OPEN'}`;
            },
            group: 'PIXEL EFFECTS',
            key: '',
            run: px(() => toggleOutline('outlineJoined')),
        },
        { id: 'px.replace', label: 'REPLACE COLOUR', group: 'PIXEL EFFECTS', key: 'shift+c', run: px(openReplace) },
        { id: 'px.hue', label: 'HUE, LIGHTNESS', group: 'PIXEL EFFECTS', key: 'ctrl+u', run: px(openHue) },
    ]);
    // The preview follows the drawing it stands in for, and goes with its panel.
    store_1.useStudio.subscribe((state, previous) => {
        if (previous.panel === 'hue' && state.panel !== 'hue')
            stopPreview();
        else if (state.panel === 'hue' && (previous.panel !== 'hue' || state.project !== previous.project || state.frame !== previous.frame || state.layerId !== previous.layerId || state.playing !== previous.playing))
            showPreview();
    });
    // A new selection while the panel is open moves the preview with it (the selection isn't in the store).
    engine.uiPainters.push(() => {
        if (store_1.useStudio.getState().panel === 'hue' && (0, pixel_select_1.pixelSelection)() !== previewSelection) {
            previewSelection = (0, pixel_select_1.pixelSelection)();
            queueMicrotask(showPreview);
        }
    });
    engine.onProjectSwap.push(() => {
        stopPreview();
        const { panel } = store_1.useStudio.getState();
        if (panel === 'hue' || panel === 'replace')
            store_1.useStudio.setState({ panel: 'none' });
    });
}
