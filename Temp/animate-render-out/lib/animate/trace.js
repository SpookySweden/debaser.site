"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.toggleLightTable = toggleLightTable;
exports.snapBack = snapBack;
exports.installTrace = installTrace;
/**
 * The light table and Shift and Trace. Neither ever changes a drawing. The light table washes out every layer but the one in hand. Shift and Trace
 * moves, turns or scales the neighbouring drawing's onion so it can be traced where the new one needs it; SNAP BACK, or going to another frame, puts it
 * back.
 */
const actions_1 = require("./actions");
const engine_1 = require("./engine");
const pointer_1 = require("./pointer");
const project_1 = require("./project");
const store_1 = require("./store");
const timeline_1 = require("./timeline");
let trace = null;
let startPoint = null;
let startMatrix = null;
function toggleLightTable() {
    const lightTable = !store_1.useStudio.getState().lightTable;
    store_1.useStudio.setState({ lightTable, notice: { text: lightTable ? 'LIGHT TABLE ON' : 'LIGHT TABLE OFF', fault: false } });
    (0, engine_1.getEngine)().invalidate();
}
/** The neighbour being traced, on the layer in hand. */
function neighbourCelId(side) {
    const engine = (0, engine_1.getEngine)();
    const node = engine.activeLayer;
    if (node === null || node.kind !== 'layer')
        return null;
    return (0, project_1.onionNeighbours)(node, engine.frame, side === 'prev' ? -1 : 1, 1, false)[0]?.cel.id ?? null;
}
function snapBack() {
    trace = null;
    store_1.useStudio.setState({ shiftTraceOn: false });
    (0, engine_1.getEngine)().invalidate();
}
function matrixFor(mode, base, start, x, y) {
    const { project } = store_1.useStudio.getState();
    const cx = project.width / 2;
    const cy = project.height / 2;
    if (mode === 'move')
        return new DOMMatrix().translateSelf(x - start.x, y - start.y).multiplySelf(base);
    if (mode === 'turn') {
        const degrees = ((Math.atan2(y - cy, x - cx) - Math.atan2(start.y - cy, start.x - cx)) * 180) / Math.PI;
        return new DOMMatrix().translateSelf(cx, cy).rotateSelf(degrees).translateSelf(-cx, -cy).multiplySelf(base);
    }
    const from = Math.hypot(start.x - cx, start.y - cy) || 1;
    const scale = Math.max(0.05, Math.hypot(x - cx, y - cy) / from);
    return new DOMMatrix().translateSelf(cx, cy).scaleSelf(scale, scale).translateSelf(-cx, -cy).multiplySelf(base);
}
let installed = false;
/** Tell the engine about tracing: called once when the studio opens. */
function installTrace() {
    if (installed)
        return;
    installed = true;
    const engine = (0, engine_1.getEngine)();
    engine.onionShift = (celId) => (trace?.celId === celId ? trace.matrix : null);
    pointer_1.toolHandlers.set('shift', {
        penDown: (x, y) => {
            const state = store_1.useStudio.getState();
            const celId = neighbourCelId(state.traceSide);
            if (celId === null) {
                engine.notify(state.traceSide === 'prev' ? 'NO DRAWING BEFORE THIS ONE' : 'NO DRAWING AFTER THIS ONE');
                return false;
            }
            if (!state.project.onion.on)
                (0, timeline_1.setOnion)(true);
            if (trace?.celId !== celId)
                trace = { celId, matrix: new DOMMatrix() };
            store_1.useStudio.setState({ shiftTraceOn: true });
            startPoint = { x, y };
            startMatrix = trace.matrix;
            return true;
        },
        penMove: (x, y) => {
            if (trace === null || startPoint === null || startMatrix === null)
                return;
            trace.matrix = matrixFor(store_1.useStudio.getState().traceMode, startMatrix, startPoint, x, y);
            engine.paintBelow();
        },
        penUp: () => {
            startPoint = null;
            startMatrix = null;
            engine.invalidate();
        },
        penCancel: () => {
            if (trace !== null && startMatrix !== null)
                trace.matrix = startMatrix;
            startPoint = null;
            startMatrix = null;
            engine.invalidate();
        },
    });
    // A nudge belongs to the frame it was made for.
    store_1.useStudio.subscribe((state, previous) => {
        if (trace !== null && (state.frame !== previous.frame || state.layerId !== previous.layerId || state.project.id !== previous.project.id))
            snapBack();
    });
}
(0, actions_1.addActions)([
    { id: 'view.lighttable', label: 'LIGHT TABLE', group: 'ONION', key: 't', run: toggleLightTable },
    { id: 'tool.shift', label: 'SHIFT AND TRACE', group: 'ONION', key: 'j', run: () => (0, engine_1.getEngine)().setTool('shift') },
    { id: 'trace.back', label: 'SNAP BACK', group: 'ONION', key: 'shift+j', run: snapBack },
]);
