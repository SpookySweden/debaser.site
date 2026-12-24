"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.targetFor = targetFor;
exports.commitMarks = commitMarks;
exports.planeBytes = planeBytes;
exports.placementOf = placementOf;
exports.setSelectionMask = setSelectionMask;
exports.cycleSymmetry = cycleSymmetry;
exports.moveAxis = moveAxis;
exports.centreAxes = centreAxes;
exports.toggleTiled = toggleTiled;
exports.installPixelTools = installPixelTools;
/**
 * PIXEL MODE's tools on the stage (SPEC-pixel-mode.md, push 1): PENCIL, ERASER, BUCKET, LINE, BOX and OVAL lay whole pixels, each press one
 * undo step. The cells come from `pixel.ts`; what lands is a PixelOp (its exact row runs) painted by `paintPixelOp`, so a replay or a
 * reload gives the same pixels. The tools register like the selection and the bucket do (`toolHandlers`). Push 3 adds SHADE, DITHER,
 * SYMMETRY's twins and TILED's wrap: still ordinary pixel marks, so the save format is the same.
 */
const engine_1 = require("./engine");
const history_1 = require("./history");
const paint_1 = require("./paint");
const actions_1 = require("./actions");
const pixel_1 = require("./pixel");
const planes_1 = require("./planes");
const pointer_1 = require("./pointer");
const project_1 = require("./project");
const tags_1 = require("./tags");
const store_1 = require("./store");
/** The layer and plane a pixel tool works on, or null (with the reason said) when it can't. */
function targetFor(engine, needsDrawing) {
    const state = store_1.useStudio.getState();
    if (state.playing)
        return null;
    if (engine.isBusy()) {
        engine.notify(state.exportProgress !== null ? 'EXPORTING. STOP IT TO DRAW.' : 'ONE MOMENT');
        return null;
    }
    const node = (0, project_1.findNode)(state.project, state.layerId);
    const plane = node !== null && (0, tags_1.isFigure)(state.project, node) ? state.plane : 'line';
    const refused = engine.refusal(node, plane);
    if (refused !== null || node === null) {
        engine.notify(refused ?? 'PICK A LAYER', true);
        return null;
    }
    if (engine.celForDrawing(node) === null && needsDrawing) {
        engine.notify('NOTHING HERE');
        return null;
    }
    return { node, plane };
}
let opCount = 0;
const opId = () => `x_${Date.now().toString(36)}${(opCount++).toString(36)}`;
/**
 * Pixel marks as one undo step (a stroke, its twins and a dither's two colours; a selection moved, flipped, pasted or deleted), laid in
 * order: a new drawing on this frame if there is none, the picture painted, its before and after kept.
 */
function commitMarks(engine, target, label, marks, landed) {
    let bounds = null;
    for (const mark of marks) {
        const b = (0, pixel_1.runsBounds)(mark.runs);
        if (b === null)
            continue;
        if (bounds === null)
            bounds = b;
        else {
            const x = Math.min(bounds.x, b.x);
            const y = Math.min(bounds.y, b.y);
            bounds = { x, y, w: Math.max(bounds.x + bounds.w, b.x + b.w) - x, h: Math.max(bounds.y + bounds.h, b.y + b.h) - y };
        }
    }
    if (bounds === null)
        return;
    const rect = bounds;
    const before = engine.project;
    const node = (0, project_1.findNode)(before, target.node.id);
    if (node === null)
        return;
    let after = before;
    let cel = engine.celForDrawing(node);
    if (cel === null) {
        const made = (0, project_1.addDrawing)(after, node.id, engine.frame, store_1.useStudio.getState().settings.defaultHold);
        after = made.project;
        cel = made.cel;
    }
    const ops = marks.map((mark) => ({ kind: 'pixel', id: opId(), plane: target.plane, colour: mark.colour, runs: mark.runs, ...(mark.erase ? { erase: true } : {}) }));
    const key = (0, planes_1.planeKey)(cel.drawingId, target.plane);
    const drawingId = cel.drawingId;
    const generation = engine.swapCount;
    const land = (canvas) => {
        const ctx = canvas.getContext('2d');
        if (ctx === null)
            return;
        const copyBefore = (0, history_1.copyRect)(canvas, rect);
        for (const op of ops)
            (0, paint_1.paintPixelOp)(ctx, op);
        const patches = [{ key, rect, before: copyBefore, after: (0, history_1.copyRect)(canvas, rect) }];
        engine.planes.markDirty(key);
        let next = after;
        for (const op of ops)
            next = (0, project_1.addOp)(next, drawingId, target.plane, op);
        engine.pushStep(label, before, next, patches);
        engine.paintNow();
        engine.afterStroke(node.id, drawingId, target.plane);
        landed?.();
    };
    const canvas = engine.planes.openNow(key);
    if (canvas !== null) {
        land(canvas);
        return;
    }
    void engine.planes.open(key).then((opened) => {
        if (generation === engine.swapCount)
            land(opened);
    });
}
/** The plane's picture as RGBA bytes, for the bucket. A frame with no drawing yet is all clear. */
function planeBytes(engine, node, plane) {
    const { width, height } = engine.project;
    const cel = engine.celForDrawing(node);
    if (cel === null)
        return new Uint8ClampedArray(width * height * 4);
    const canvas = engine.planes.openNow((0, planes_1.planeKey)(cel.drawingId, plane));
    if (canvas === null)
        return null;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    return ctx === null ? null : ctx.getImageData(0, 0, width, height).data;
}
/** Where marks land in this project: SYMMETRY's twins and TILED's wrap (push 3), the mirror lines in the middle unless moved. */
function placementOf(project) {
    const pixel = project.pixel;
    return {
        symmetry: pixel?.symmetry ?? null,
        axisX2: pixel?.axisX2 ?? project.width,
        axisY2: pixel?.axisY2 ?? project.height,
        tiled: pixel?.tiled === true,
    };
}
/** The selection the tools keep inside, told by `pixel-select.ts` (which imports this file, so it hands it over rather than being imported). */
let selectionMask = () => null;
function setSelectionMask(read) {
    selectionMask = read;
}
let drag = null;
const BRUSHED = ['pxpencil', 'pxeraser', 'pxshade'];
/** The cells the drag would lay now: where the tool went, mirrored and wrapped (or clipped) by `placeCells`, then kept inside a selection. */
function dragCells(engine, d) {
    return (0, pixel_1.clipCells)(toolCells(engine, d), selectionMask());
}
function toolCells(engine, d) {
    const { width, height } = engine.project;
    const t = store_1.useStudio.getState().settings.pixelTools;
    const place = placementOf(engine.project);
    if (BRUSHED.includes(d.tool))
        return (0, pixel_1.placeCells)((0, pixel_1.strokeDabs)(d.points, { size: t.size, shape: t.shape, perfect: t.perfect }), width, height, place);
    const [x0, y0] = d.start;
    let [x1, y1] = d.end;
    if (d.tool === 'pxline') {
        if (d.shift)
            [x1, y1] = (0, pixel_1.constrainLine)(x0, y0, x1, y1);
        // A line is drawn with the brush, so a size-3 line is three pixels thick.
        return (0, pixel_1.placeCells)((0, pixel_1.dabsAlong)((0, pixel_1.lineCells)(x0, y0, x1, y1), t.size, t.shape), width, height, place);
    }
    const [bx0, by0, bx1, by1] = (0, pixel_1.spanBox)(x0, y0, x1, y1, d.shift);
    return (0, pixel_1.placeCells)(d.tool === 'pxbox' ? (0, pixel_1.boxCells)(bx0, by0, bx1, by1, t.filled) : (0, pixel_1.ovalCells)(bx0, by0, bx1, by1, t.filled), width, height, place);
}
/** What a set of cells lays in MAIN: one solid mark, or MAIN and SECOND through DITHER's pattern. */
function solidOrDither(set, colour, colour2) {
    const t = store_1.useStudio.getState().settings.pixelTools;
    if (t.dither !== null)
        return (0, pixel_1.ditherMarks)(set, t.dither, t.mix, colour, colour2);
    return [{ colour, runs: (0, pixel_1.cellsToRuns)(set) }];
}
/** The marks the drag would lay now. SHADE steps toward the strip's end; with Shift held, toward its start. */
function dragMarks(engine, d) {
    const set = dragCells(engine, d);
    if (d.tool === 'pxeraser')
        return [{ colour: d.colour, runs: (0, pixel_1.cellsToRuns)(set), erase: true }];
    if (d.tool === 'pxshade') {
        if (d.bytes === null)
            return [];
        const strip = store_1.useStudio.getState().project.palette.map((swatch) => swatch.colour);
        return (0, pixel_1.shadeMarks)(d.bytes, engine.project.width, set, strip, d.shift ? -1 : 1);
    }
    return solidOrDither(set, d.colour, d.colour2);
}
function showDrag(engine, d) {
    const marks = dragMarks(engine, d);
    if (d.working === null) {
        engine.drawLiveMarks(marks);
        return;
    }
    const ctx = d.working.canvas.getContext('2d');
    if (ctx === null)
        return;
    ctx.clearRect(0, 0, d.working.canvas.width, d.working.canvas.height);
    ctx.drawImage(d.working.base, 0, 0);
    for (const mark of marks)
        (0, paint_1.paintPixelOp)(ctx, { kind: 'pixel', id: 'live', plane: d.target.plane, colour: mark.colour, runs: mark.runs, ...(mark.erase ? { erase: true } : {}) });
    engine.previewOverrides = new Map([[d.working.key, d.working.canvas]]);
    engine.paintNow();
}
function endDrag(engine) {
    if (drag?.working != null) {
        engine.previewOverrides = null;
        engine.paintNow();
    }
    else {
        engine.drawLiveMarks(null);
    }
    drag = null;
}
const cellOf = (x, y) => [Math.floor(x), Math.floor(y)];
function dragHandlers(tool) {
    const label = { pxpencil: 'PENCIL', pxeraser: 'ERASE', pxshade: 'SHADE', bucket: 'BUCKET', pxline: 'LINE', pxbox: 'BOX', pxoval: 'OVAL' }[tool] ?? tool.toUpperCase();
    return {
        penDown: (x, y, event) => {
            const engine = (0, engine_1.getEngine)();
            // The eraser and SHADE change what is there, so they need a drawing on this frame.
            const onPicture = tool === 'pxeraser' || tool === 'pxshade';
            const target = targetFor(engine, onPicture);
            if (target === null)
                return false;
            let working = null;
            let bytes = null;
            if (onPicture) {
                const cel = engine.celForDrawing(target.node);
                if (cel === null)
                    return false;
                const key = (0, planes_1.planeKey)(cel.drawingId, target.plane);
                const base = engine.planes.openNow(key);
                if (base === null) {
                    engine.notify('ONE MOMENT');
                    return false;
                }
                working = { key, base, canvas: new OffscreenCanvas(base.width, base.height) };
                if (tool === 'pxshade') {
                    bytes = planeBytes(engine, target.node, target.plane);
                    if (bytes === null)
                        return false;
                    bytes = Uint8ClampedArray.from(bytes);
                }
            }
            const state = store_1.useStudio.getState();
            drag = { target, tool, colour: state.colour, colour2: state.colour2, points: [{ x, y }], start: cellOf(x, y), end: cellOf(x, y), shift: event.shiftKey, working, bytes };
            showDrag(engine, drag);
            return true;
        },
        penMove: (x, y, event) => {
            if (drag === null)
                return;
            const engine = (0, engine_1.getEngine)();
            // Every point the pen made since the last screen update, so a fast stroke keeps its shape.
            const coalesced = typeof event.getCoalescedEvents === 'function' ? event.getCoalescedEvents() : [];
            if (coalesced.length > 1 && engine.stage !== null) {
                const rect = engine.stage.root.getBoundingClientRect();
                for (const e of coalesced)
                    drag.points.push(engine.toSheet(e.clientX - rect.left, e.clientY - rect.top));
            }
            else {
                drag.points.push({ x, y });
            }
            drag.end = cellOf(x, y);
            drag.shift = event.shiftKey;
            showDrag(engine, drag);
        },
        penUp: () => {
            if (drag === null)
                return;
            const engine = (0, engine_1.getEngine)();
            const d = drag;
            const marks = dragMarks(engine, d);
            endDrag(engine);
            commitMarks(engine, d.target, label, marks);
        },
        penCancel: () => {
            if (drag !== null)
                endDrag((0, engine_1.getEngine)());
        },
    };
}
/**
 * BUCKET: one press fills the pixels it reaches, TOUCHING or EVERY, within its TOLERANCE. With SYMMETRY on, each twin of the pressed
 * pixel fills too; TILED brings a twin off the canvas back in. DITHER lays the fill in MAIN and SECOND.
 */
const bucketHandlers = {
    penDown: (x, y) => {
        const engine = (0, engine_1.getEngine)();
        const target = targetFor(engine, false);
        if (target === null)
            return false;
        const { width, height } = engine.project;
        const place = placementOf(engine.project);
        const wrap = (v, n) => ((v % n) + n) % n;
        const [px, py] = cellOf(x, y);
        const seeds = (0, pixel_1.mirrorCell)(place.tiled ? wrap(px, width) : px, place.tiled ? wrap(py, height) : py, place)
            .map(([cx, cy]) => (place.tiled ? [wrap(cx, width), wrap(cy, height)] : [cx, cy]))
            .filter(([cx, cy]) => cx >= 0 && cy >= 0 && cx < width && cy < height);
        if (seeds.length === 0)
            return false;
        const bytes = planeBytes(engine, target.node, target.plane);
        if (bytes === null) {
            engine.notify('ONE MOMENT');
            return false;
        }
        const t = store_1.useStudio.getState().settings.pixelTools;
        let filled = new pixel_1.CellSet(width, height);
        for (const [cx, cy] of seeds)
            filled = (0, pixel_1.joinCells)(filled, (0, pixel_1.bucketCells)(bytes, width, height, cx, cy, t.tolerance, !t.every));
        const state = store_1.useStudio.getState();
        commitMarks(engine, target, 'BUCKET', solidOrDither((0, pixel_1.clipCells)(filled, selectionMask()), state.colour, state.colour2));
        return false;
    },
};
// ── SYMMETRY and TILED: project settings, saved with it, not undo steps ──────────────────────
const SYMMETRY_ORDER = [null, 'x', 'y', 'both'];
function setPixel(change) {
    const engine = (0, engine_1.getEngine)();
    engine.tweak((p) => (p.pixel === undefined ? p : { ...p, pixel: change(p.pixel, p) }));
    engine.paintNow();
}
/** SYMMETRY: OFF, X, Y, BOTH, OFF... (SHIFT + S). */
function cycleSymmetry() {
    setPixel((pixel) => {
        const next = SYMMETRY_ORDER[(SYMMETRY_ORDER.indexOf(pixel.symmetry ?? null) + 1) % SYMMETRY_ORDER.length];
        // Off is the field left out (undefined is not written to the saved file).
        return { ...pixel, symmetry: next ?? undefined };
    });
}
/** Moves a mirror line by half a pixel (by is in half pixels), kept on the canvas. */
function moveAxis(which, by) {
    setPixel((pixel, project) => {
        const side = which === 'x' ? project.width : project.height;
        const now = (which === 'x' ? pixel.axisX2 : pixel.axisY2) ?? side;
        const next = Math.max(1, Math.min(side * 2 - 1, now + by));
        return which === 'x' ? { ...pixel, axisX2: next } : { ...pixel, axisY2: next };
    });
}
/** Puts both mirror lines back in the middle. */
function centreAxes() {
    setPixel((pixel) => ({ ...pixel, axisX2: undefined, axisY2: undefined }));
}
/** TILED: the drawing 3 by 3, marks wrapping round the edges (SHIFT + X). */
function toggleTiled() {
    setPixel((pixel) => ({ ...pixel, tiled: pixel.tiled === true ? undefined : true }));
}
const px = (run) => () => {
    if (store_1.useStudio.getState().project.pixel !== undefined)
        run();
};
const PIXEL_VIEW_ACTIONS = [
    { id: 'px.symmetry', label: 'SYMMETRY (OFF, X, Y, BOTH)', group: 'PIXEL DRAWING', key: 'shift+s', run: px(cycleSymmetry) },
    { id: 'px.tiled', label: 'TILED VIEW', group: 'PIXEL DRAWING', key: 'shift+x', run: px(toggleTiled) },
];
let installed = false;
/** Put the pixel tools on the stage: called once when the studio opens. */
function installPixelTools() {
    if (installed)
        return;
    installed = true;
    for (const tool of ['pxpencil', 'pxeraser', 'pxshade', 'pxline', 'pxbox', 'pxoval'])
        pointer_1.toolHandlers.set(tool, dragHandlers(tool));
    pointer_1.toolHandlers.set('bucket', bucketHandlers);
    (0, actions_1.addPixelActions)(PIXEL_VIEW_ACTIONS);
    // A new project, or one opened: a drag in the hand belongs to the old one.
    (0, engine_1.getEngine)().onProjectSwap.push(() => {
        if (drag !== null)
            endDrag((0, engine_1.getEngine)());
    });
}
