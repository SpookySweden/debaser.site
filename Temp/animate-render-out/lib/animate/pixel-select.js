"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.nudge = exports.turnLeft = exports.turnRight = exports.flipUpDown = exports.flipSideways = void 0;
exports.pixelSelection = pixelSelection;
exports.selectNone = selectNone;
exports.selectAll = selectAll;
exports.deletePixels = deletePixels;
exports.copyPixels = copyPixels;
exports.cutPixels = cutPixels;
exports.pastePixels = pastePixels;
exports.swapColours = swapColours;
exports.installPixelSelect = installPixelSelect;
/**
 * PIXEL MODE's selection (SPEC-pixel-mode.md, push 2): SELECT (a box), LASSO and WAND pick whole pixels; dragging inside the selection
 * moves it by whole pixels; the arrows nudge it one pixel (Shift: eight); FLIP, TURN, COPY, CUT, PASTE and DELETE. Every change is laid
 * as ordinary pixel marks (`liftAndPlace`, `pasteMarks`) in one undo step, so nothing is ever blended and the save format is the same as
 * for any project. Nothing selected, FLIP and TURN work on the whole canvas, as Aseprite's do.
 */
const actions_1 = require("./actions");
const engine_1 = require("./engine");
const pixel_1 = require("./pixel");
const pixel_tools_1 = require("./pixel-tools");
const planes_1 = require("./planes");
const pointer_1 = require("./pointer");
const colours_1 = require("./colours");
const paint_1 = require("./paint");
const store_1 = require("./store");
let selected = null;
let edges = [];
let clip = null;
/** A paste still floating: the layer as it was before it, and where its pixels are now. Let go by any new selection or another drawing. */
let floating = null;
let gesture = null;
/** What is selected now, for the drive and the pop-up. */
function pixelSelection() {
    return selected;
}
function setSelected(next, keepFloat = false) {
    if (!keepFloat)
        floating = null;
    selected = next !== null && next.size > 0 ? next : null;
    edges = selected === null ? [] : (0, pixel_1.cellEdges)(selected);
    store_1.useStudio.setState({ hasSelection: selected !== null });
    (0, engine_1.getEngine)().paintUi();
}
function selectNone() {
    setSelected(null);
}
function selectAll() {
    const { width, height } = (0, engine_1.getEngine)().project;
    setSelected((0, pixel_1.allCells)(width, height));
}
/** The plane to work on and its bytes now, or null with the reason said. */
function working(engine) {
    const target = (0, pixel_tools_1.targetFor)(engine, true);
    if (target === null)
        return null;
    const bytes = (0, pixel_tools_1.planeBytes)(engine, target.node, target.plane);
    if (bytes === null) {
        engine.notify('ONE MOMENT');
        return null;
    }
    return { target, bytes };
}
/** Lift the selection (or the whole canvas) and put it down through a map, as one undo step; the selection follows. */
function transform(label, mapFor) {
    const engine = (0, engine_1.getEngine)();
    const ready = working(engine);
    if (ready === null)
        return;
    const { width, height } = engine.project;
    // A floating paste moves on its own; what was under it comes back. If anything was drawn over it since, it has landed for good.
    const f = floating;
    if (f !== null && selected !== null && (0, pixel_1.floatIntact)(ready.bytes, width, height, f.cells)) {
        const map = mapFor(boundsOf(f.cells));
        const result = (0, pixel_1.moveFloating)(f.base, width, height, f.cells, map);
        (0, pixel_tools_1.commitMarks)(engine, ready.target, label, result.marks, () => {
            floating = map === null ? null : { base: f.base, cells: result.cells };
            setSelected(map === null ? null : result.covered, true);
        });
        return;
    }
    floating = null;
    const cells = selected ?? (0, pixel_1.allCells)(width, height);
    const box = (0, pixel_1.cellBounds)(cells);
    if (box === null)
        return;
    const map = mapFor(box);
    const marks = (0, pixel_1.liftAndPlace)(ready.bytes, width, height, cells, map);
    const wasSelected = selected !== null;
    (0, pixel_tools_1.commitMarks)(engine, ready.target, label, marks, () => setSelected(wasSelected && map !== null ? (0, pixel_1.mapCells)(cells, map) : null));
}
const flipSideways = () => transform('FLIP', (box) => (0, pixel_1.boxMap)('flipX', box));
exports.flipSideways = flipSideways;
const flipUpDown = () => transform('FLIP', (box) => (0, pixel_1.boxMap)('flipY', box));
exports.flipUpDown = flipUpDown;
const turnRight = () => transform('TURN', (box) => (0, pixel_1.boxMap)('turnRight', box));
exports.turnRight = turnRight;
const turnLeft = () => transform('TURN', (box) => (0, pixel_1.boxMap)('turnLeft', box));
exports.turnLeft = turnLeft;
const nudge = (dx, dy) => {
    if (selected !== null)
        transform('MOVE', () => (0, pixel_1.slideMap)(dx, dy));
};
exports.nudge = nudge;
/** The box round a list of cells, past the canvas edge too (for flipping or turning a floating paste). */
function boundsOf(cells) {
    let x0 = Infinity;
    let y0 = Infinity;
    let x1 = -Infinity;
    let y1 = -Infinity;
    for (const { x, y } of cells) {
        x0 = Math.min(x0, x);
        y0 = Math.min(y0, y);
        x1 = Math.max(x1, x);
        y1 = Math.max(y1, y);
    }
    return cells.length === 0 ? { x: 0, y: 0, w: 0, h: 0 } : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}
/** The marks a move would lay: the floating paste alone, or the selected pixels lifted. */
function moveMarks(bytes, width, height, map) {
    if (floating !== null && (0, pixel_1.floatIntact)(bytes, width, height, floating.cells))
        return (0, pixel_1.moveFloating)(floating.base, width, height, floating.cells, map).marks;
    return selected === null ? [] : (0, pixel_1.liftAndPlace)(bytes, width, height, selected, map);
}
function deletePixels() {
    if (selected !== null)
        transform('DELETE', () => null);
}
function copyPixels() {
    const engine = (0, engine_1.getEngine)();
    if (selected === null)
        return false;
    const ready = working(engine);
    if (ready === null)
        return false;
    clip = (0, pixel_1.copyCells)(ready.bytes, engine.project.width, engine.project.height, selected);
    engine.notify(`COPIED ${clip.cells.length} PIXELS`);
    return true;
}
function cutPixels() {
    if (copyPixels())
        deletePixels();
}
/** PASTE at the place it was copied from; what was pasted becomes the selection, ready to drag. */
function pastePixels() {
    const engine = (0, engine_1.getEngine)();
    if (clip === null || clip.cells.length === 0) {
        engine.notify('NOTHING COPIED');
        return;
    }
    const target = (0, pixel_tools_1.targetFor)(engine, false);
    if (target === null)
        return;
    const base = (0, pixel_tools_1.planeBytes)(engine, target.node, target.plane);
    if (base === null) {
        engine.notify('ONE MOMENT');
        return;
    }
    const pasted = clip;
    const { marks, covered } = (0, pixel_1.pasteMarks)(pasted, engine.project.width, engine.project.height);
    (0, pixel_tools_1.commitMarks)(engine, target, 'PASTE', marks, () => {
        floating = { base, cells: pasted.cells.map((cell) => ({ ...cell })) };
        setSelected(covered, true);
    });
}
/** X: swap the colour in hand and the second colour. */
function swapColours() {
    const { colour, colour2 } = store_1.useStudio.getState();
    store_1.useStudio.setState({ colour: colour2, colour2: colour });
}
const cellOf = (x, y) => [Math.floor(x), Math.floor(y)];
function showMove(engine, g) {
    if (selected === null)
        return;
    const { width, height } = engine.project;
    const ctx = g.working.canvas.getContext('2d');
    if (ctx === null)
        return;
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(g.working.base, 0, 0);
    for (const mark of moveMarks(g.bytes, width, height, (0, pixel_1.slideMap)(g.dx, g.dy))) {
        (0, paint_1.paintPixelOp)(ctx, { kind: 'pixel', id: 'live', plane: g.target.plane, colour: mark.colour, runs: mark.runs, ...(mark.erase ? { erase: true } : {}) });
    }
    engine.previewOverrides = new Map([[g.working.key, g.working.canvas]]);
    engine.paintNow();
}
function endMove(engine) {
    engine.previewOverrides = null;
    engine.invalidate();
}
const selectHandlers = (shape) => ({
    penDown: (x, y, event) => {
        const engine = (0, engine_1.getEngine)();
        const { width, height } = engine.project;
        const [cx, cy] = cellOf(x, y);
        // A press on what is selected (without Shift) picks it up to move it.
        if (selected !== null && !event.shiftKey && selected.has(cx, cy)) {
            const ready = working(engine);
            if (ready === null)
                return false;
            const cel = engine.celForDrawing(ready.target.node);
            const base = cel === null ? null : engine.planes.openNow((0, planes_1.planeKey)(cel.drawingId, ready.target.plane));
            if (cel === null || base === null)
                return false;
            gesture = { kind: 'move', start: [x, y], dx: 0, dy: 0, target: ready.target, bytes: ready.bytes, working: { key: (0, planes_1.planeKey)(cel.drawingId, ready.target.plane), base, canvas: new OffscreenCanvas(width, height) } };
            return true;
        }
        if (shape === 'pxwand') {
            const ready = working(engine);
            if (ready === null)
                return false;
            const t = store_1.useStudio.getState().settings.pixelTools;
            const picked = (0, pixel_1.bucketCells)(ready.bytes, width, height, cx, cy, t.tolerance, !t.every);
            setSelected(event.shiftKey && selected !== null ? (0, pixel_1.joinCells)(selected, picked) : picked);
            return true;
        }
        gesture = shape === 'pxselect' ? { kind: 'box', from: [cx, cy], to: [cx, cy], add: event.shiftKey } : { kind: 'lasso', points: [[x, y]], add: event.shiftKey };
        if (!event.shiftKey)
            setSelected(null);
        return true;
    },
    penMove: (x, y) => {
        const engine = (0, engine_1.getEngine)();
        if (gesture === null)
            return;
        if (gesture.kind === 'box')
            gesture.to = cellOf(x, y);
        else if (gesture.kind === 'lasso')
            gesture.points.push([x, y]);
        else {
            const dx = Math.round(x - gesture.start[0]);
            const dy = Math.round(y - gesture.start[1]);
            if (dx === gesture.dx && dy === gesture.dy)
                return;
            gesture.dx = dx;
            gesture.dy = dy;
            showMove(engine, gesture);
            return;
        }
        engine.paintUi();
    },
    penUp: () => {
        const engine = (0, engine_1.getEngine)();
        const g = gesture;
        gesture = null;
        if (g === null)
            return;
        const { width, height } = engine.project;
        if (g.kind === 'move') {
            endMove(engine);
            if ((g.dx === 0 && g.dy === 0) || selected === null)
                return;
            transform('MOVE', () => (0, pixel_1.slideMap)(g.dx, g.dy));
            return;
        }
        const picked = g.kind === 'box' ? (0, pixel_1.rectCells)(g.from[0], g.from[1], g.to[0], g.to[1], width, height) : (0, pixel_1.polygonCells)(g.points, width, height);
        setSelected(g.add && selected !== null ? (0, pixel_1.joinCells)(selected, picked) : picked);
    },
    penCancel: () => {
        if (gesture?.kind === 'move')
            endMove((0, engine_1.getEngine)());
        gesture = null;
        (0, engine_1.getEngine)().paintUi();
    },
});
/** The marching line round the selection (and the box or lasso being drawn), one screen pixel wide at any zoom. */
function paintPixelSelection(ctx) {
    const engine = (0, engine_1.getEngine)();
    if (!engine.isPixel)
        return;
    const { zoom } = engine.view;
    const line = 1.5 / zoom;
    const offset = gesture?.kind === 'move' ? [gesture.dx, gesture.dy] : [0, 0];
    const path = new Path2D();
    for (let i = 0; i + 3 < edges.length; i += 4) {
        path.moveTo(edges[i] + offset[0], edges[i + 1] + offset[1]);
        path.lineTo(edges[i + 2] + offset[0], edges[i + 3] + offset[1]);
    }
    if (gesture?.kind === 'box') {
        const x0 = Math.min(gesture.from[0], gesture.to[0]);
        const y0 = Math.min(gesture.from[1], gesture.to[1]);
        path.rect(x0, y0, Math.abs(gesture.to[0] - gesture.from[0]) + 1, Math.abs(gesture.to[1] - gesture.from[1]) + 1);
    }
    else if (gesture?.kind === 'lasso' && gesture.points.length > 1) {
        gesture.points.forEach(([px, py], i) => (i === 0 ? path.moveTo(px, py) : path.lineTo(px, py)));
    }
    ctx.save();
    ctx.lineWidth = line;
    ctx.setLineDash([]);
    ctx.strokeStyle = '#ffffff';
    ctx.stroke(path);
    ctx.setLineDash([4 / zoom, 4 / zoom]);
    ctx.strokeStyle = colours_1.SELECTION_INK;
    ctx.stroke(path);
    ctx.restore();
}
let installed = false;
/** Called once when the studio opens. */
function installPixelSelect() {
    if (installed)
        return;
    installed = true;
    const engine = (0, engine_1.getEngine)();
    pointer_1.toolHandlers.set('pxselect', selectHandlers('pxselect'));
    pointer_1.toolHandlers.set('pxlasso', selectHandlers('pxlasso'));
    pointer_1.toolHandlers.set('pxwand', selectHandlers('pxwand'));
    engine.uiPainters.push(paintPixelSelection);
    // Drawing with something selected stays inside it, mirrored twins too.
    (0, pixel_tools_1.setSelectionMask)(() => selected);
    engine.onProjectSwap.push(() => {
        selected = null;
        floating = null;
        edges = [];
        gesture = null;
    });
    // A selection belongs to one drawing: another frame or layer lets it go.
    store_1.useStudio.subscribe((state, previous) => {
        if (selected !== null && (state.frame !== previous.frame || state.layerId !== previous.layerId))
            setSelected(null);
    });
}
const px = (fn) => () => {
    if ((0, engine_1.getEngine)().isPixel)
        fn();
};
/** An arrow nudges a selection; with nothing selected it keeps ANIMATE's own meaning (stepping frames, and the like). */
const nudgeOr = (key, dx, dy) => (selected !== null ? (0, exports.nudge)(dx, dy) : (0, actions_1.runDrawingKey)(key));
(0, actions_1.addPixelActions)([
    { id: 'px.select', label: 'SELECT (A BOX)', group: 'PIXEL SELECTION', key: 'm', run: () => (0, engine_1.getEngine)().setTool('pxselect') },
    { id: 'px.lasso', label: 'LASSO', group: 'PIXEL SELECTION', key: 'q', run: () => (0, engine_1.getEngine)().setTool('pxlasso') },
    { id: 'px.wand', label: 'MAGIC WAND', group: 'PIXEL SELECTION', key: 'w', run: () => (0, engine_1.getEngine)().setTool('pxwand') },
    { id: 'px.all', label: 'SELECT ALL', group: 'PIXEL SELECTION', key: 'ctrl+a', run: px(selectAll) },
    { id: 'px.none', label: 'SELECT NOTHING', group: 'PIXEL SELECTION', key: 'ctrl+d', run: px(selectNone) },
    { id: 'px.delete', label: 'DELETE WHAT IS SELECTED', group: 'PIXEL SELECTION', key: 'delete', run: px(() => (selected !== null ? deletePixels() : (0, actions_1.runDrawingKey)('delete'))) },
    { id: 'px.delete2', label: 'DELETE WHAT IS SELECTED (2ND KEY)', group: 'PIXEL SELECTION', key: 'backspace', run: px(() => (selected !== null ? deletePixels() : (0, actions_1.runDrawingKey)('backspace'))) },
    { id: 'px.copy', label: 'COPY', group: 'PIXEL SELECTION', key: 'ctrl+c', run: px(() => (selected !== null ? void copyPixels() : (0, actions_1.runDrawingKey)('ctrl+c'))) },
    { id: 'px.cut', label: 'CUT', group: 'PIXEL SELECTION', key: 'ctrl+x', run: px(cutPixels) },
    { id: 'px.paste', label: 'PASTE', group: 'PIXEL SELECTION', key: 'ctrl+v', run: px(() => (clip !== null ? pastePixels() : (0, actions_1.runDrawingKey)('ctrl+v'))) },
    { id: 'px.flipx', label: 'FLIP SIDEWAYS', group: 'PIXEL SELECTION', key: 'shift+h', run: px(exports.flipSideways) },
    { id: 'px.flipy', label: 'FLIP UPSIDE DOWN', group: 'PIXEL SELECTION', key: 'shift+v', run: px(exports.flipUpDown) },
    { id: 'px.turnr', label: 'TURN RIGHT', group: 'PIXEL SELECTION', key: 'shift+r', run: px(exports.turnRight) },
    { id: 'px.turnl', label: 'TURN LEFT', group: 'PIXEL SELECTION', key: 'shift+l', run: px(exports.turnLeft) },
    { id: 'px.left', label: 'NUDGE LEFT', group: 'PIXEL SELECTION', key: 'arrowleft', run: px(() => nudgeOr('arrowleft', -1, 0)) },
    { id: 'px.right', label: 'NUDGE RIGHT', group: 'PIXEL SELECTION', key: 'arrowright', run: px(() => nudgeOr('arrowright', 1, 0)) },
    { id: 'px.up', label: 'NUDGE UP', group: 'PIXEL SELECTION', key: 'arrowup', run: px(() => nudgeOr('arrowup', 0, -1)) },
    { id: 'px.down', label: 'NUDGE DOWN', group: 'PIXEL SELECTION', key: 'arrowdown', run: px(() => nudgeOr('arrowdown', 0, 1)) },
    { id: 'px.left8', label: 'NUDGE LEFT 8', group: 'PIXEL SELECTION', key: 'shift+arrowleft', run: px(() => nudgeOr('shift+arrowleft', -8, 0)) },
    { id: 'px.right8', label: 'NUDGE RIGHT 8', group: 'PIXEL SELECTION', key: 'shift+arrowright', run: px(() => nudgeOr('shift+arrowright', 8, 0)) },
    { id: 'px.up8', label: 'NUDGE UP 8', group: 'PIXEL SELECTION', key: 'shift+arrowup', run: px(() => nudgeOr('shift+arrowup', 0, -8)) },
    { id: 'px.down8', label: 'NUDGE DOWN 8', group: 'PIXEL SELECTION', key: 'shift+arrowdown', run: px(() => nudgeOr('shift+arrowdown', 0, 8)) },
    { id: 'px.swap', label: 'SWAP THE TWO COLOURS', group: 'PIXEL COLOURS', key: 'x', run: px(swapColours) },
]);
