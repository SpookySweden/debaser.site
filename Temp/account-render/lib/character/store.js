"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.useCharacterStore = exports.NEW_NODE_OFFSET = exports.HISTORY_LIMIT = exports.DEFAULT_LIGHT = exports.TOOL_IDS = void 0;
exports.placingBlock = placingBlock;
exports.useKeptFigure = useKeptFigure;
exports.useBenchFigure = useBenchFigure;
/**
 * The character workbench's state: the figure, the tool in hand, what is selected, and the undo history.
 *
 * **The store holds authoring data - never Three.js objects.** A `Vector3` or `Quaternion` in here would be a mutable
 * object held across renders: a drag would mutate a value React has already compared, and the canvas would not
 * redraw. Plain triples go in (`figure.ts`); Three's types are built from them at the edge, once per render.
 *
 * Zustand rather than React context because dragging is *frame-rate* state: a shape being dragged writes on every
 * pointer move, and selectors let the views redraw while the shapes list and the panels do not.
 *
 * **Undo is a list of whole figures.** A figure is a few kilobytes of plain data, so keeping the last hundred is
 * cheap, and "put back exactly what was there" cannot be subtly wrong the way replaying inverse operations can.
 * Every edit goes through `commit`, which files the figure it replaces. A drag is one edit however many frames it
 * lasts: `beginGesture` remembers the starting figure, each frame recomputes from it, and `endGesture` files the
 * start once - and only if something actually changed, so a click is not an undo step.
 *
 * **Placing is one edit too.** ADD (a shape) and +NODE both start by picking a node (ADD skips that when a node is
 * already selected). A new node is then dragged and ✓'d. A new shape follows the pointer inside a ring round its node
 * (`place.ts`) and a click in the ring keeps it; on a touch screen it is dragged, then ✓'d. The figure from before
 * the flow is kept (`placing.base`); moves while placing file nothing; keeping files the base once, and ✗ (or ESC)
 * puts it back exactly.
 */
const zustand_1 = require("zustand");
const figure_1 = require("./figure");
const drag_1 = require("./drag");
const pixel_render_1 = require("./pixel-render");
const place_1 = require("./place");
const rig_1 = require("./rig");
const skeleton_1 = require("./skeleton");
const structure_1 = require("./structure");
exports.TOOL_IDS = ['select', 'add', 'move', 'turn', 'size', 'pose', 'delete'];
var pixel_render_2 = require("./pixel-render");
Object.defineProperty(exports, "DEFAULT_LIGHT", { enumerable: true, get: function () { return pixel_render_2.DEFAULT_LIGHT; } });
const DEFAULT_SECTIONS = { shape: true, colour: true, pin: true, numbers: false };
/** How many edits UNDO can walk back. */
exports.HISTORY_LIMIT = 100;
/**
 * Where a new node first appears, from the node picked as its parent: up and to the right, so it is clear of its
 * parent in both views and can be grabbed at once.
 */
exports.NEW_NODE_OFFSET = { x: 0.15, y: 0.15, z: 0 };
const OPENING_FIGURE = (0, rig_1.buildDefaultFigure)('base');
/** File `previous` in the history and clear the redo list - the bookkeeping every edit shares. */
function filed(state, previous) {
    return { past: [...state.past, previous].slice(-exports.HISTORY_LIMIT), future: [] };
}
/**
 * The one way an edit reaches the figure. An edit that changed nothing (an unknown id, a refused value) returns the
 * same figure object, and is not filed - so UNDO never has to step through edits that did nothing.
 */
function commit(state, next) {
    if (next === state.figure)
        return {};
    return { figure: next, ...filed(state, state.figure) };
}
/** Selections that point at things the figure no longer has are dropped. */
function tidySelection(figure, state) {
    return {
        selectedShapeId: figure.shapes.some((shape) => shape.id === state.selectedShapeId) ? state.selectedShapeId : null,
        selectedJointId: state.selectedJointId !== null && figure.skeleton.joints[state.selectedJointId] !== undefined
            ? state.selectedJointId
            : null,
    };
}
/** A placement abandoned: the figure from before it, the selection tidied, the strip back on SELECT after ADD. */
function abandoned(state) {
    const placing = state.placing;
    if (placing === null)
        return {};
    const figure = placing.stage === 'place' ? placing.base : state.figure;
    return {
        figure,
        placing: null,
        placingHover: null,
        gesture: null,
        tool: state.tool === 'add' ? 'select' : state.tool,
        ...tidySelection(figure, state),
    };
}
/** The node picked while placing: a new shape appears on its ring, pinned to it; a new node appears beside it. */
function nodePicked(state, nodeId) {
    const placing = state.placing;
    const frame = (0, skeleton_1.jointFrames)(state.figure.skeleton)[nodeId];
    if (placing === null || placing.stage !== 'node' || frame === undefined)
        return {};
    if (placing.what === 'shape') {
        const radius = (0, place_1.ringRadius)(state.figure, nodeId);
        const at = (0, place_1.ringStart)(state.figure, nodeId, radius) ?? frame.position;
        const result = (0, figure_1.addShape)(state.figure, { kind: placing.kind, at, pin: nodeId });
        if (result.id === null)
            return {};
        return {
            figure: result.figure,
            placing: { ...placing, stage: 'place', nodeId, id: result.id, base: state.figure, radius, touch: false },
            placingHover: null,
            selectedShapeId: result.id,
        };
    }
    const result = (0, figure_1.addNode)(state.figure, nodeId, (0, skeleton_1.addVec3)(frame.position, exports.NEW_NODE_OFFSET));
    if (result.id === null)
        return {};
    return {
        figure: result.figure,
        placing: { ...placing, stage: 'place', nodeId, id: result.id, base: state.figure },
        placingHover: null,
        selectedJointId: result.id,
    };
}
/**
 * Why ✓ is greyed out, or `null` when it can be pressed. A new shape must touch something valid - a node, or a shape
 * connected to one. A new node can always be kept: it is marked until a shape is put round it.
 */
function placingBlock(figure, placing) {
    if (placing === null || placing.stage !== 'place')
        return 'NOTHING TO PLACE YET';
    if (placing.what === 'node')
        return null;
    const structure = (0, structure_1.structureOf)(figure);
    if (structure.level[placing.id] !== undefined)
        return null;
    const kind = structure.touching[placing.id]?.length ? 'cut-off-shape' : 'loose-shape';
    return (0, structure_1.problemText)(figure, { kind, id: placing.id });
}
function freshState() {
    const figure = (0, rig_1.buildDefaultFigure)('base');
    return {
        figure,
        presetId: 'base',
        past: [],
        future: [],
        tool: 'select',
        addKind: 'sphere',
        selectedShapeId: null,
        selectedJointId: null,
        placing: null,
        placingHover: null,
        layers: { ...pixel_render_1.DEFAULT_LAYERS },
        lightOn: true,
        lightPadOpen: false,
        sections: { ...DEFAULT_SECTIONS },
        listOpen: false,
        showSkeleton: true,
        stretch: false,
        presetPickerOpen: false,
        light: { ...pixel_render_1.DEFAULT_LIGHT },
        gesture: null,
        pixels: null,
        keptFigure: (0, figure_1.fingerprint)(figure),
    };
}
exports.useCharacterStore = (0, zustand_1.create)((set) => ({
    ...freshState(),
    figure: OPENING_FIGURE,
    keptFigure: (0, figure_1.fingerprint)(OPENING_FIGURE),
    // Another tool abandons a placement in progress, as ✗ would.
    setTool: (tool) => set((state) => ({ ...abandoned(state), tool, gesture: null })),
    setAddKind: (kind) => set({ addKind: kind }),
    selectShape: (id) => set((state) => (state.placing === null ? { selectedShapeId: id } : state)),
    selectJoint: (id) => set({ selectedJointId: id }),
    toggleLayer: (id) => set((state) => ({ layers: { ...state.layers, [id]: !state.layers[id] } })),
    toggleLightOn: () => set((state) => ({ lightOn: !state.lightOn })),
    setLightPad: (open) => set({ lightPadOpen: open }),
    stepLight: (step) => set((state) => ({ light: (0, pixel_render_1.stepLight)(state.light, step) })),
    resetLight: () => set({ light: { ...pixel_render_1.DEFAULT_LIGHT } }),
    toggleSection: (id) => set((state) => ({ sections: { ...state.sections, [id]: !state.sections[id] } })),
    toggleList: () => set((state) => ({ listOpen: !state.listOpen })),
    toggleSkeleton: () => set((state) => ({ showSkeleton: !state.showSkeleton })),
    toggleStretch: () => set((state) => ({ stretch: !state.stretch })),
    setPresetPicker: (open) => set((state) => ({ ...(open ? abandoned(state) : {}), presetPickerOpen: open, lightPadOpen: false, gesture: null })),
    setPixels: (count) => set((state) => (state.pixels === count ? state : { pixels: count })),
    undo: () => set((state) => {
        const previous = state.past[state.past.length - 1];
        if (previous === undefined || state.gesture !== null || state.placing !== null)
            return state;
        return {
            figure: previous,
            past: state.past.slice(0, -1),
            future: [state.figure, ...state.future].slice(0, exports.HISTORY_LIMIT),
            ...tidySelection(previous, state),
        };
    }),
    redo: () => set((state) => {
        const next = state.future[0];
        if (next === undefined || state.gesture !== null || state.placing !== null)
            return state;
        return {
            figure: next,
            past: [...state.past, state.figure].slice(-exports.HISTORY_LIMIT),
            future: state.future.slice(1),
            ...tidySelection(next, state),
        };
    }),
    startPlacing: (request) => set((state) => {
        if (state.gesture !== null)
            return state;
        const clean = { ...state, ...abandoned(state) };
        if (request.what === 'shape' && clean.figure.shapes.length >= figure_1.MAX_SHAPES)
            return state;
        if (request.what === 'node' && Object.keys(clean.figure.skeleton.joints).length >= figure_1.MAX_NODES)
            return state;
        const started = {
            ...clean,
            placing: request.what === 'shape' ? { what: 'shape', kind: request.kind, stage: 'node' } : { what: 'node', stage: 'node' },
            placingHover: null,
            tool: request.what === 'shape' ? 'add' : clean.tool,
            addKind: request.what === 'shape' ? request.kind : state.addKind,
            selectedShapeId: null,
            lightPadOpen: false,
        };
        // A new shape with a node already selected goes straight to that node: there is nothing to pick.
        const node = clean.selectedJointId;
        if (request.what === 'shape' && node !== null && clean.figure.skeleton.joints[node] !== undefined) {
            return { ...started, ...nodePicked(started, node) };
        }
        return started;
    }),
    hoverPlacingNode: (id) => set((state) => (state.placingHover === id ? state : { placingHover: id })),
    pickPlacingNode: (nodeId) => set((state) => nodePicked(state, nodeId)),
    followPlacing: (view, point, touch) => set((state) => {
        const placing = state.placing;
        if (placing === null || placing.stage !== 'place' || placing.what !== 'shape')
            return state;
        const figure = (0, place_1.followTo)(state.figure, placing.id, placing.nodeId, placing.radius, view, point);
        return { figure, placing: touch && !placing.touch ? { ...placing, touch: true } : placing };
    }),
    confirmPlacing: () => set((state) => {
        const placing = state.placing;
        if (placing === null || placing.stage !== 'place' || state.gesture !== null)
            return state;
        if (placingBlock(state.figure, placing) !== null)
            return state;
        return {
            ...filed(state, placing.base),
            placing: null,
            placingHover: null,
            tool: 'select',
            ...(placing.what === 'shape' ? { selectedShapeId: placing.id } : { selectedJointId: placing.id }),
        };
    }),
    cancelPlacing: () => set((state) => abandoned(state)),
    deleteShape: (id) => set((state) => {
        const figure = (0, figure_1.removeShape)(state.figure, id);
        return { ...commit(state, figure), ...tidySelection(figure, state) };
    }),
    deleteNode: (id) => set((state) => {
        const figure = (0, figure_1.removeNode)(state.figure, id);
        return { ...commit(state, figure), ...tidySelection(figure, state) };
    }),
    duplicate: (id) => set((state) => {
        const result = (0, figure_1.duplicateShape)(state.figure, id);
        if (result.id === null)
            return state;
        return { ...commit(state, result.figure), selectedShapeId: result.id };
    }),
    rename: (id, name) => set((state) => commit(state, (0, figure_1.renameShape)(state.figure, id, name))),
    setKind: (id, kind) => set((state) => commit(state, (0, figure_1.setShapeKind)(state.figure, id, kind))),
    setColour: (id, colour) => set((state) => commit(state, (0, figure_1.setShapeColour)(state.figure, id, colour))),
    setHidden: (id, hidden) => set((state) => commit(state, (0, figure_1.setShapeHidden)(state.figure, id, hidden))),
    setPin: (id, pin) => set((state) => commit(state, (0, figure_1.pinShape)(state.figure, id, pin))),
    setNumbers: (id, numbers) => set((state) => commit(state, (0, figure_1.setShapeNumbers)(state.figure, id, numbers))),
    reorder: (id, step) => set((state) => commit(state, (0, figure_1.reorderShape)(state.figure, id, step))),
    beginGesture: (start) => set((state) => {
        // While placing, the only thing that can be dragged is the thing being placed.
        const placingNow = state.placing !== null && state.placing.stage === 'place';
        if ((start.kind === 'place') !== placingNow || (state.placing !== null && !placingNow))
            return state;
        if (start.kind === 'place')
            return { gesture: { ...start, base: state.figure } };
        return {
            gesture: { ...start, base: state.figure },
            ...(start.kind === 'pose' ? { selectedJointId: start.jointId } : { selectedShapeId: start.shapeId }),
        };
    }),
    updateGesture: (dx, dy) => set((state) => {
        const g = state.gesture;
        if (g === null)
            return state;
        switch (g.kind) {
            case 'move':
                return { figure: (0, drag_1.moveGesture)(g.base, g.shapeId, g.view, dx, dy, g.upp) };
            case 'turn':
                return { figure: (0, drag_1.turnGesture)(g.base, g.shapeId, g.view, g.grab, dx, dy, g.upp) };
            case 'size':
                return { figure: (0, drag_1.sizeGesture)(g.base, g.shapeId, g.view, g.handle, dx, dy, g.upp) };
            case 'pose':
                return { figure: (0, drag_1.poseGesture)(g.base, g.jointId, g.view, dx, dy, g.upp, state.stretch) };
            case 'place': {
                const placing = state.placing;
                if (placing === null || placing.stage !== 'place')
                    return state;
                if (placing.what === 'shape')
                    return { figure: (0, drag_1.moveGesture)(g.base, placing.id, g.view, dx, dy, g.upp) };
                const start = (0, skeleton_1.jointFrames)(g.base.skeleton)[placing.id];
                if (start === undefined)
                    return state;
                const target = (0, skeleton_1.addVec3)(start.position, (0, drag_1.dragOffset)(g.view, dx, dy, g.upp));
                const moved = (0, figure_1.addNode)(placing.base, placing.nodeId, target, placing.id);
                return moved.id === null ? state : { figure: moved.figure };
            }
        }
    }),
    endGesture: () => set((state) => {
        const g = state.gesture;
        if (g === null)
            return state;
        // A drag while placing is part of the placement: ✓ files it, with everything else, as one step.
        if (g.kind === 'place')
            return { gesture: null };
        // Compared as text: a drag that went out and came back to where it started is no edit at all.
        if ((0, figure_1.fingerprint)(state.figure) === (0, figure_1.fingerprint)(g.base))
            return { gesture: null, figure: g.base };
        return { gesture: null, ...filed(state, g.base) };
    }),
    /** A preset is a starting point, so it replaces the figure - as one undoable step. */
    applyPreset: (presetId) => set((state) => {
        const clean = { ...state, ...abandoned(state) };
        const figure = (0, rig_1.buildDefaultFigure)(presetId);
        return { ...abandoned(state), ...commit(clean, figure), presetId, selectedShapeId: null, selectedJointId: null };
    }),
    /** A figure off the shelf. Its own history starts here: undo does not walk back into the previous figure. */
    loadFigure: (figure, presetId) => {
        const arrived = JSON.parse(JSON.stringify(figure));
        set((state) => ({
            // A placement in progress ends with the figure it was placing into, and ADD lets go, as after ✗.
            tool: state.tool === 'add' ? 'select' : state.tool,
            figure: arrived,
            presetId,
            past: [],
            future: [],
            gesture: null,
            placing: null,
            placingHover: null,
            selectedShapeId: null,
            selectedJointId: null,
            keptFigure: (0, figure_1.fingerprint)(arrived),
        }));
    },
    markKept: () => set((state) => ({ keptFigure: (0, figure_1.fingerprint)(state.figure) })),
    /**
     * The kept figure is stored as text, so this is a fresh copy of it - nothing the bench does afterwards can reach
     * back into the record of what was kept. The history goes too: the prompt that leads here says there is no undo.
     * A placement in progress goes with everything else.
     */
    revert: () => set((state) => {
        const kept = (0, figure_1.readFigure)(JSON.parse(state.keptFigure));
        if (kept === null)
            return state;
        return {
            figure: kept,
            past: [],
            future: [],
            gesture: null,
            placing: null,
            placingHover: null,
            tool: state.tool === 'add' ? 'select' : state.tool,
            selectedShapeId: null,
            selectedJointId: null,
        };
    }),
    reset: () => set(freshState()),
}));
/** The kept figure, serialised, so the console can compare the bench against it. */
function useKeptFigure() {
    return (0, exports.useCharacterStore)((state) => state.keptFigure);
}
/** The bench figure, serialised the same way. Pair with `useKeptFigure` to ask whether anything is unsaved. */
function useBenchFigure() {
    return (0, exports.useCharacterStore)((state) => (0, figure_1.fingerprint)(state.figure));
}
