"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.newDrawing = newDrawing;
exports.duplicateDrawing = duplicateDrawing;
exports.deleteDrawing = deleteDrawing;
exports.exposureBy = exposureBy;
exports.holdsOn = holdsOn;
exports.insertFrame = insertFrame;
exports.removeFrame = removeFrame;
exports.cycleMark = cycleMark;
exports.setRangeEnd = setRangeEnd;
exports.clearRange = clearRange;
exports.setPlayMode = setPlayMode;
exports.setOnion = setOnion;
exports.copyCel = copyCel;
exports.pasteCel = pasteCel;
/**
 * What the timeline's keys do: the pure edits in `project.ts`, made undoable, with the pictures looked after.
 */
const actions_1 = require("./actions");
const engine_1 = require("./engine");
const history_1 = require("./history");
const playback_1 = require("./playback");
const planes_1 = require("./planes");
const project_1 = require("./project");
const store_1 = require("./store");
function here() {
    const engine = (0, engine_1.getEngine)();
    const node = engine.activeLayer;
    if (node === null || node.kind !== 'layer')
        return null;
    const { frame } = store_1.useStudio.getState();
    return { layerId: node.id, frame, cel: (0, project_1.celAt)(node, frame) };
}
/** A blank drawing on this frame; inside a hold it starts a new one here. */
function newDrawing() {
    const at = here();
    if (at === null)
        return;
    (0, engine_1.getEngine)().edit('NEW DRAWING', (project) => (0, project_1.addDrawing)(project, at.layerId, at.frame, store_1.useStudio.getState().settings.defaultHold).project);
    store_1.useStudio.setState({ notice: { text: 'NEW DRAWING', fault: false } });
}
/** The pictures of one drawing, copied to another. */
function copyPictures(fromId, toId) {
    const engine = (0, engine_1.getEngine)();
    for (const plane of ['line', 'colour']) {
        const source = engine.planes.peek((0, planes_1.planeKey)(fromId, plane));
        if (source === null)
            continue;
        const rect = { x: 0, y: 0, w: source.width, h: source.height };
        const key = (0, planes_1.planeKey)(toId, plane);
        engine.planes.adopt(key, (0, history_1.copyRect)(source, rect));
        engine.planes.markDirty(key);
    }
}
/** A copy of this drawing right after it, to redraw from. */
async function duplicateDrawing() {
    const engine = (0, engine_1.getEngine)();
    const at = here();
    if (at === null || at.cel === null) {
        engine.notify('NO DRAWING TO COPY');
        return;
    }
    const { cel, layerId } = at;
    for (const plane of ['line', 'colour'])
        await engine.planes.open((0, planes_1.planeKey)(cel.drawingId, plane));
    engine.edit('COPY DRAWING', (project) => {
        const copied = (0, project_1.copyDrawing)(project, cel.drawingId);
        copyPictures(cel.drawingId, copied.drawingId);
        return (0, project_1.placeCel)(copied.project, layerId, cel.frame + cel.length, copied.drawingId, cel.length, cel.mark);
    });
    engine.goToFrame(cel.frame + cel.length);
}
function deleteDrawing() {
    const at = here();
    if (at === null || at.cel === null)
        return;
    const { cel, layerId } = at;
    (0, engine_1.getEngine)().edit('DELETE DRAWING', (project) => (0, project_1.deleteCel)(project, layerId, cel.id));
}
function exposureBy(delta, push = true) {
    const at = here();
    if (at === null || at.cel === null)
        return;
    const { cel, layerId } = at;
    (0, engine_1.getEngine)().edit('EXPOSURE', (project) => (0, project_1.setExposure)(project, layerId, cel.id, cel.length + delta, push));
}
function holdsOn(hold) {
    const at = here();
    if (at === null)
        return;
    (0, engine_1.getEngine)().edit(`ON ${hold}S`, (project) => (0, project_1.setHolds)(project, at.layerId, hold));
    store_1.useStudio.setState({ notice: { text: `LAYER ON ${hold}S`, fault: false } });
}
function insertFrame() {
    const at = here();
    if (at === null)
        return;
    (0, engine_1.getEngine)().edit('INSERT FRAME', (project) => (0, project_1.insertFrames)(project, at.layerId, at.frame, 1));
}
function removeFrame() {
    const at = here();
    if (at === null)
        return;
    (0, engine_1.getEngine)().edit('REMOVE FRAME', (project) => (0, project_1.removeFrames)(project, at.layerId, at.frame, 1));
}
const MARKS = ['key', 'breakdown', 'inbetween'];
function cycleMark() {
    const at = here();
    if (at === null || at.cel === null)
        return;
    const { cel, layerId } = at;
    const next = MARKS[(MARKS.indexOf(cel.mark) + 1) % MARKS.length];
    (0, engine_1.getEngine)().edit('MARK', (project) => (0, project_1.setCelMark)(project, layerId, cel.id, next));
    store_1.useStudio.setState({ notice: { text: next === 'inbetween' ? 'IN-BETWEEN' : next.toUpperCase(), fault: false } });
}
function setRangeEnd(which) {
    const { frame } = store_1.useStudio.getState();
    (0, engine_1.getEngine)().tweak((project) => {
        const last = project.frames - 1;
        const range = project.range ?? { in: 0, out: last };
        if (which === 'in')
            return { ...project, range: { in: frame, out: Math.max(frame, range.out) } };
        return { ...project, range: { in: Math.min(frame, range.in), out: frame } };
    });
}
function clearRange() {
    (0, engine_1.getEngine)().tweak((project) => ({ ...project, range: null }));
}
const MODES = ['loop', 'pingpong', 'once'];
function setPlayMode(mode) {
    (0, engine_1.getEngine)().tweak((project) => ({ ...project, playMode: mode }));
}
function cyclePlayMode() {
    const { playMode } = store_1.useStudio.getState().project;
    setPlayMode(MODES[(MODES.indexOf(playMode) + 1) % MODES.length]);
}
function setOnion(on) {
    (0, engine_1.getEngine)().tweak((project) => ({ ...project, onion: { ...project.onion, on } }));
}
// ── copy and paste of whole drawings ─────────────────────────────────────────────────────
let clipboard = null;
function copyCel() {
    const at = here();
    if (at === null || at.cel === null)
        return;
    clipboard = { drawingId: at.cel.drawingId, length: at.cel.length, mark: at.cel.mark };
    store_1.useStudio.setState({ notice: { text: 'DRAWING COPIED', fault: false } });
}
/** A separate copy on this layer and frame, so drawing on it leaves the original alone. */
async function pasteCel() {
    const at = here();
    const engine = (0, engine_1.getEngine)();
    if (at === null || clipboard === null)
        return;
    const { drawingId, length, mark } = clipboard;
    for (const plane of ['line', 'colour'])
        await engine.planes.open((0, planes_1.planeKey)(drawingId, plane));
    engine.edit('PASTE DRAWING', (project) => {
        const copied = (0, project_1.copyDrawing)(project, drawingId);
        copyPictures(drawingId, copied.drawingId);
        return (0, project_1.placeCel)(copied.project, at.layerId, at.frame, copied.drawingId, length, mark);
    });
}
function goBy(delta) {
    const engine = (0, engine_1.getEngine)();
    engine.goToFrame(Math.max(0, engine.frame + delta));
}
(0, actions_1.addActions)([
    { id: 'time.play', label: 'PLAY / STOP', group: 'TIMELINE', key: 'enter', run: () => (0, playback_1.togglePlaying)((0, engine_1.getEngine)()) },
    { id: 'time.next', label: 'NEXT FRAME', group: 'TIMELINE', key: '.', run: () => goBy(1) },
    { id: 'time.prev', label: 'PREVIOUS FRAME', group: 'TIMELINE', key: ',', run: () => goBy(-1) },
    { id: 'time.next2', label: 'NEXT FRAME (2ND KEY)', group: 'TIMELINE', key: 'arrowright', run: () => goBy(1) },
    { id: 'time.prev2', label: 'PREVIOUS FRAME (2ND KEY)', group: 'TIMELINE', key: 'arrowleft', run: () => goBy(-1) },
    { id: 'time.nextdrawing', label: 'NEXT DRAWING', group: 'TIMELINE', key: 's', run: () => (0, engine_1.getEngine)().stepDrawing(1) },
    { id: 'time.prevdrawing', label: 'PREVIOUS DRAWING', group: 'TIMELINE', key: 'a', run: () => (0, engine_1.getEngine)().stepDrawing(-1) },
    { id: 'time.start', label: 'GO TO THE START', group: 'TIMELINE', key: 'home', run: () => (0, engine_1.getEngine)().goToFrame(0) },
    { id: 'time.end', label: 'GO TO THE END', group: 'TIMELINE', key: 'end', run: () => (0, engine_1.getEngine)().goToFrame(store_1.useStudio.getState().project.frames - 1) },
    { id: 'cel.new', label: 'NEW DRAWING', group: 'TIMELINE', key: 'd', run: newDrawing },
    { id: 'cel.copy', label: 'COPY DRAWING AFTER THIS ONE', group: 'TIMELINE', key: 'shift+d', run: () => void duplicateDrawing() },
    { id: 'cel.delete', label: 'DELETE DRAWING', group: 'TIMELINE', key: 'shift+delete', run: deleteDrawing },
    { id: 'cel.longer', label: 'HOLD LONGER', group: 'TIMELINE', key: 'alt+.', run: () => exposureBy(1) },
    { id: 'cel.shorter', label: 'HOLD SHORTER', group: 'TIMELINE', key: 'alt+,', run: () => exposureBy(-1) },
    { id: 'cel.ones', label: 'LAYER ON 1S', group: 'TIMELINE', key: 'alt+1', run: () => holdsOn(1) },
    { id: 'cel.twos', label: 'LAYER ON 2S', group: 'TIMELINE', key: 'alt+2', run: () => holdsOn(2) },
    { id: 'cel.threes', label: 'LAYER ON 3S', group: 'TIMELINE', key: 'alt+3', run: () => holdsOn(3) },
    { id: 'cel.mark', label: 'KEY / BREAKDOWN / IN-BETWEEN', group: 'TIMELINE', key: 'u', run: cycleMark },
    { id: 'cel.copyclip', label: 'COPY DRAWING', group: 'TIMELINE', key: 'ctrl+c', run: copyCel },
    { id: 'cel.paste', label: 'PASTE DRAWING', group: 'TIMELINE', key: 'ctrl+v', run: () => void pasteCel() },
    { id: 'frame.insert', label: 'INSERT A FRAME', group: 'TIMELINE', key: 'insert', run: insertFrame },
    { id: 'frame.remove', label: 'REMOVE A FRAME', group: 'TIMELINE', key: 'delete', run: removeFrame },
    { id: 'range.in', label: 'RANGE STARTS HERE', group: 'TIMELINE', key: 'b', run: () => setRangeEnd('in') },
    { id: 'range.out', label: 'RANGE ENDS HERE', group: 'TIMELINE', key: 'n', run: () => setRangeEnd('out') },
    { id: 'range.clear', label: 'CLEAR THE RANGE', group: 'TIMELINE', key: 'shift+b', run: clearRange },
    { id: 'range.mode', label: 'LOOP / PING-PONG / ONCE', group: 'TIMELINE', key: 'shift+l', run: cyclePlayMode },
    { id: 'onion.toggle', label: 'ONION SKIN', group: 'ONION', key: 'o', run: () => setOnion(!store_1.useStudio.getState().project.onion.on) },
    { id: 'onion.panel', label: 'ONION SETTINGS', group: 'ONION', key: 'shift+o', run: () => store_1.useStudio.setState({ panel: store_1.useStudio.getState().panel === 'onion' ? 'none' : 'onion' }) },
    { id: 'export.panel', label: 'EXPORT', group: 'FILE', key: 'ctrl+e', run: () => store_1.useStudio.setState({ panel: store_1.useStudio.getState().panel === 'export' ? 'none' : 'export' }) },
]);
