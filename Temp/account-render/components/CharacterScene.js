"use strict";
'use client';
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.FIGURE_CENTRE_Y = exports.VIEW_WIDTH = exports.VIEW_HEIGHT = void 0;
exports.fitZoom = fitZoom;
exports.toPane = toPane;
exports.default = CharacterScene;
const jsx_runtime_1 = require("react/jsx-runtime");
/**
 * One view of the figure: a flat (orthographic) camera, the grid, the shapes, their handles and the skeleton.
 *
 * **Every drag goes through `startDrag`, which listens on the window, not on the mesh.** A pointer that leaves the
 * view mid-drag - off the edge, over the side panel - still moves the shape and still ends the gesture when it is
 * released, so a drag is always exactly one undo step and never a half-finished one stuck to the pointer.
 *
 * **The camera zoom is fitted to the pane**, and the same number is what turns pixels into model units for every
 * drag (`upp`, units per pixel). They are one fact: a shape follows the pointer exactly only when the drag and the
 * camera agree on how big a pixel is. `fitZoom` is that fact, shared with the ✓ / ✗ placed over the view.
 *
 * Handles and joints are drawn on top of everything (`depthTest` off), at a constant size in pixels, so they can
 * always be seen and grabbed however the figure is posed.
 *
 * **The figure itself is drawn by the live pixel render** (`CharacterPixelRender.tsx`): the scene is three groups -
 * the grid behind, the figure, the overlays in front - and the render draws each in its own pass. The shapes are
 * still real meshes in the scene, so a press picks the real shape under the pointer, never a pixel. Each shape is
 * drawn where sag tips it (`sag.ts`); what it is built as is never changed by that.
 *
 * **While placing** (ADD or +NODE) a sheet in front of everything takes every press: first to pick the node nearest
 * the pointer, then to drag the new node from anywhere in the view - or, for a new shape, to have it follow the
 * pointer inside the dotted ring round its node (`place.ts`) until a click in the ring keeps it. Nothing else can be
 * grabbed meanwhile.
 */
const drei_1 = require("@react-three/drei");
const fiber_1 = require("@react-three/fiber");
const react_1 = require("react");
const THREE = __importStar(require("three"));
const drag_1 = require("../lib/character/drag");
const palette_1 = require("../lib/character/palette");
const geometry_1 = require("../lib/character/geometry");
const sag_1 = require("../lib/character/sag");
const skeleton_1 = require("../lib/character/skeleton");
const store_1 = require("../lib/character/store");
const place_1 = require("../lib/character/place");
const structure_1 = require("../lib/character/structure");
const CharacterPixelRender_1 = require("./CharacterPixelRender");
/** How much of the world a view shows, in model units: every preset (2.08 tall at most, GUY) with room above and
 * around it for shapes a reader adds. */
exports.VIEW_HEIGHT = 2.8;
exports.VIEW_WIDTH = 1.9;
/**
 * Where the views are centred vertically: halfway between the floor every preset stands on (-1.36, `FLOOR_Y`) and the
 * tallest crown (GUY, 0.72), so all of them fit without the view moving when a preset is picked.
 */
exports.FIGURE_CENTRE_Y = -0.32;
/** Screen-sized things, in pixels. Larger on a touch screen, where a fingertip is the pointer. */
const HANDLE_PX = { fine: 10, coarse: 28 };
const JOINT_PX = { fine: 6, coarse: 15 };
const KNOB_GAP_PX = 26;
/** How far from a node a press may land and still pick it, while placing: a thumb's width across on a phone. */
const PICK_PX = { fine: 14, coarse: 24 };
/** The camera's zoom (pixels per model unit) for a pane, so the whole frame fits. */
function fitZoom(width, height) {
    return Math.max(20, Math.min(height / exports.VIEW_HEIGHT, width / exports.VIEW_WIDTH));
}
/** A world point's position in a pane of this size, in CSS pixels from the pane's top-left corner. */
function toPane(view, width, height, point) {
    const zoom = fitZoom(width, height);
    const { right, up } = drag_1.VIEW_BASIS[view];
    const across = point.x * right.x + point.y * right.y + point.z * right.z;
    const upward = point.x * up.x + point.y * up.y + point.z * up.z - exports.FIGURE_CENTRE_Y;
    return { x: width / 2 + across * zoom, y: height / 2 - upward * zoom };
}
const ViewInfo = (0, react_1.createContext)({ view: 'front', upp: 1 / 150, coarse: false });
function CharacterScene({ view }) {
    const tool = (0, store_1.useCharacterStore)((state) => state.tool);
    const stage = (0, store_1.useCharacterStore)((state) => state.placing?.stage ?? null);
    const following = (0, store_1.useCharacterStore)((state) => state.placing?.stage === 'place' && state.placing.what === 'shape');
    return ((0, jsx_runtime_1.jsx)(fiber_1.Canvas, { frameloop: "always", gl: { antialias: false }, 
        // No tone mapping, so the overlays drawn with three's own materials (skeleton, wires, transform box, marks)
        // land on their palette values exactly. The pixel figure's passes are shaders that were never tone-mapped.
        flat: true, className: stage === 'node' ? 'cursor-pointer' : following ? 'cursor-crosshair' : stage === 'place' ? 'cursor-move' : CURSOR_FOR_TOOL[tool], children: (0, jsx_runtime_1.jsx)(Fitted, { view: view, children: (0, jsx_runtime_1.jsx)(Layered, {}) }) }));
}
/** The scene in its three groups, and the render that draws them. See `CharacterPixelRender.tsx` for the order. */
function Layered() {
    const { view } = (0, react_1.useContext)(ViewInfo);
    const under = (0, react_1.useRef)(null);
    const figure = (0, react_1.useRef)(null);
    const over = (0, react_1.useRef)(null);
    const groups = (0, react_1.useMemo)(() => ({ under, figure, over }), []);
    return ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsxs)("group", { ref: under, children: [(0, jsx_runtime_1.jsx)(Grid, { view: view }), (0, jsx_runtime_1.jsx)(Backdrop, {}), (0, jsx_runtime_1.jsx)(PlacingSheet, {})] }), (0, jsx_runtime_1.jsx)("group", { ref: figure, children: (0, jsx_runtime_1.jsx)(Shapes, {}) }), (0, jsx_runtime_1.jsxs)("group", { ref: over, children: [(0, jsx_runtime_1.jsx)(PickedWire, {}), (0, jsx_runtime_1.jsx)(SelectionBox, {}), (0, jsx_runtime_1.jsx)(Bones, {}), (0, jsx_runtime_1.jsx)(BrokenMarks, {}), (0, jsx_runtime_1.jsx)(PlacingRing, {})] }), (0, jsx_runtime_1.jsx)(CharacterPixelRender_1.PixelRender, { groups: groups, countPixels: view === 'front' })] }));
}
const CURSOR_FOR_TOOL = {
    select: 'cursor-default',
    add: 'cursor-default',
    move: 'cursor-move',
    turn: 'cursor-grab',
    size: 'cursor-nwse-resize',
    pose: 'cursor-pointer',
    delete: 'cursor-crosshair',
};
/**
 * The view's camera, fitted to the pane, and the matching units-per-pixel handed to everything inside.
 *
 * The rotation is explicit: left unset, a camera is aimed at the origin, which tilts one raised to the figure's
 * centre - and a tilted camera is no longer a flat view.
 */
function Fitted({ view, children }) {
    const size = (0, fiber_1.useThree)((state) => state.size);
    const zoom = fitZoom(size.width, size.height);
    const coarse = useCoarsePointer();
    const value = (0, react_1.useMemo)(() => ({ view, upp: 1 / zoom, coarse }), [view, zoom, coarse]);
    return ((0, jsx_runtime_1.jsxs)(ViewInfo.Provider, { value: value, children: [(0, jsx_runtime_1.jsx)(drei_1.OrthographicCamera, { makeDefault: true, position: view === 'front' ? [0, exports.FIGURE_CENTRE_Y, 10] : [-10, exports.FIGURE_CENTRE_Y, 0], rotation: view === 'front' ? [0, 0, 0] : [0, -Math.PI / 2, 0], zoom: zoom, near: -20, far: 20 }), children] }));
}
function useCoarsePointer() {
    return (0, react_1.useMemo)(() => typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches === true, []);
}
/** A tile grid behind the figure, 0.2 units a square, in the plane the view looks at. */
function Grid({ view }) {
    return ((0, jsx_runtime_1.jsx)("gridHelper", { args: [8, 40, palette_1.MODEL_GRID, palette_1.MODEL_GRID], position: view === 'front' ? [0, 0, -4] : [4, 0, 0], rotation: view === 'front' ? [Math.PI / 2, 0, 0] : [0, 0, Math.PI / 2], raycast: IGNORE_POINTER }));
}
/**
 * Start a drag: tell the store, then follow the pointer on the window until it is let go.
 *
 * The store is handed the pointer's *total* travel each time, never a step, so the gesture is recomputed from where
 * it began (see `drag.ts`) and cannot drift.
 */
function startDrag(event, start) {
    const store = store_1.useCharacterStore.getState();
    // One drag at a time: a second finger landing mid-drag would restart the gesture from a half-dragged figure,
    // and UNDO would then stop halfway instead of where the drag began.
    if (store.gesture !== null)
        return;
    const originX = event.nativeEvent.clientX;
    const originY = event.nativeEvent.clientY;
    store.beginGesture(start);
    // Refused (something is being placed): nothing to follow.
    if (store_1.useCharacterStore.getState().gesture === null)
        return;
    const move = (pointer) => {
        store_1.useCharacterStore.getState().updateGesture(pointer.clientX - originX, pointer.clientY - originY);
    };
    const end = () => {
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', end);
        window.removeEventListener('pointercancel', end);
        store_1.useCharacterStore.getState().endGesture();
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
}
/** A world point's distance from `centre`, in the view's screen directions. */
function screenOffset(view, point, centre) {
    const basis = drag_1.VIEW_BASIS[view];
    const d = { x: point.x - centre.x, y: point.y - centre.y, z: point.z - centre.z };
    return {
        right: d.x * basis.right.x + d.y * basis.right.y + d.z * basis.right.z,
        up: d.x * basis.up.x + d.y * basis.up.y + d.z * basis.up.z,
    };
}
/** A large invisible plane behind the figure, so a press on empty space lets go of the selection. */
function Backdrop() {
    const { view } = (0, react_1.useContext)(ViewInfo);
    return ((0, jsx_runtime_1.jsxs)("mesh", { position: view === 'front' ? [0, 0, -6] : [6, 0, 0], rotation: view === 'front' ? [0, 0, 0] : [0, -Math.PI / 2, 0], onPointerDown: (event) => {
            event.stopPropagation();
            const store = store_1.useCharacterStore.getState();
            if (store.tool === 'pose')
                store.selectJoint(null);
            else
                store.selectShape(null);
        }, children: [(0, jsx_runtime_1.jsx)("planeGeometry", { args: [40, 40] }), (0, jsx_runtime_1.jsx)("meshBasicMaterial", { visible: false })] }));
}
/**
 * While placing: an invisible sheet in front of everything, so nothing behind it can be grabbed. Picking a node, it
 * lights the node nearest the pointer (within a thumb's reach) and a press picks it; once the new thing is out, a
 * drag from anywhere in the view moves it - a new shape is small, and a thumb could not find it otherwise.
 */
function PlacingSheet() {
    const { view, upp, coarse } = (0, react_1.useContext)(ViewInfo);
    const placing = (0, store_1.useCharacterStore)((state) => state.placing !== null);
    if (!placing)
        return null;
    const nearestNode = (point) => {
        const frames = (0, skeleton_1.jointFrames)(store_1.useCharacterStore.getState().figure.skeleton);
        const reach = (coarse ? PICK_PX.coarse : PICK_PX.fine) * upp;
        let best = null;
        let bestDistance = Infinity;
        for (const [id, frame] of Object.entries(frames)) {
            const offset = screenOffset(view, frame.position, point);
            const distance = Math.hypot(offset.right, offset.up);
            if (distance <= reach && distance < bestDistance) {
                best = id;
                bestDistance = distance;
            }
        }
        return best;
    };
    return ((0, jsx_runtime_1.jsxs)("mesh", { position: view === 'front' ? [0, 0, 6] : [-6, 0, 0], rotation: view === 'front' ? [0, 0, 0] : [0, -Math.PI / 2, 0], onPointerMove: (event) => {
            const store = store_1.useCharacterStore.getState();
            if (store.placing?.stage === 'node')
                store.hoverPlacingNode(nearestNode(event.point));
            // A new shape follows a mouse as it moves, and a finger (or pen) only while it is down.
            const mouse = event.nativeEvent.pointerType === 'mouse';
            if (store.gesture === null && (mouse || event.nativeEvent.buttons !== 0)) {
                store.followPlacing(view, event.point, !mouse);
            }
        }, onPointerOut: () => store_1.useCharacterStore.getState().hoverPlacingNode(null), onPointerDown: (event) => {
            event.stopPropagation();
            const store = store_1.useCharacterStore.getState();
            const placing = store.placing;
            if (placing?.stage === 'node') {
                const id = nearestNode(event.point);
                if (id !== null)
                    store.pickPlacingNode(id);
                return;
            }
            if (placing?.stage === 'place' && placing.what === 'shape') {
                // A finger puts the shape under it and drags it; ✓ keeps it. A click inside the ring keeps it there (unless
                // it touches nothing valid there, when ✓ would be refused too); a click outside the ring does nothing.
                const mouse = event.nativeEvent.pointerType === 'mouse';
                if (mouse && event.nativeEvent.button !== 0)
                    return;
                if (!mouse) {
                    store.followPlacing(view, event.point, true);
                    return;
                }
                const node = (0, skeleton_1.jointFrames)(store.figure.skeleton)[placing.nodeId]?.position;
                if (node === undefined || !(0, place_1.insideRing)(view, event.point, node, placing.radius))
                    return;
                store.followPlacing(view, event.point, false);
                store.confirmPlacing();
                return;
            }
            startDrag(event, { kind: 'place', view, upp });
        }, children: [(0, jsx_runtime_1.jsx)("planeGeometry", { args: [40, 40] }), (0, jsx_runtime_1.jsx)("meshBasicMaterial", { visible: false })] }));
}
/**
 * ADD's ring: a dotted circle round the node a new shape is being placed on, which the shape cannot leave. A guide,
 * not artwork - dashes of the highlight pink, drawn over everything at the ring's real size.
 */
function PlacingRing() {
    const { view } = (0, react_1.useContext)(ViewInfo);
    const placing = (0, store_1.useCharacterStore)((state) => state.placing);
    const skeleton = (0, store_1.useCharacterStore)((state) => state.figure.skeleton);
    const ring = placing !== null && placing.stage === 'place' && placing.what === 'shape' ? placing : null;
    const node = ring === null ? undefined : (0, skeleton_1.jointFrames)(skeleton)[ring.nodeId]?.position;
    if (ring === null || node === undefined)
        return null;
    const { right, up } = drag_1.VIEW_BASIS[view];
    const at = (angle) => {
        const h = Math.cos(angle) * ring.radius;
        const v = Math.sin(angle) * ring.radius;
        return { x: node.x + right.x * h + up.x * v, y: node.y + right.y * h + up.y * v, z: node.z + right.z * h + up.z * v };
    };
    const points = [];
    for (let i = 0; i < RING_DASHES; i += 1) {
        const step = (Math.PI * 2) / RING_DASHES;
        points.push(at(i * step), at((i + 0.5) * step));
    }
    return (0, jsx_runtime_1.jsx)(Segments, { points: points, colour: palette_1.MODEL_HIGHLIGHT });
}
/** How many dashes make the ring. */
const RING_DASHES = 40;
function Shapes() {
    const figure = (0, store_1.useCharacterStore)((state) => state.figure);
    const placements = (0, sag_1.sagOf)(figure).placements;
    return ((0, jsx_runtime_1.jsx)(jsx_runtime_1.Fragment, { children: figure.shapes.map((shape) => shape.hidden || placements[shape.id] === undefined ? null : ((0, jsx_runtime_1.jsx)(ShapeMesh, { shape: shape, placement: placements[shape.id] }, shape.id))) }));
}
function ShapeMesh({ shape, placement }) {
    const { view, upp } = (0, react_1.useContext)(ViewInfo);
    const geometry = (0, geometry_1.unitGeometry)(shape.kind);
    const onPointerDown = (event) => {
        const store = store_1.useCharacterStore.getState();
        // POSE reaches through shapes to the joints inside them; ADD does nothing in the views until it is placing.
        if (store.tool === 'pose' || store.tool === 'add')
            return;
        event.stopPropagation();
        switch (store.tool) {
            case 'delete':
                store.deleteShape(shape.id);
                return;
            case 'select':
            case 'move':
                startDrag(event, { kind: 'move', shapeId: shape.id, view, upp });
                return;
            case 'size':
                startDrag(event, { kind: 'size', shapeId: shape.id, view, upp, handle: { h: 1, v: 1 } });
                return;
            case 'turn': {
                let grab = screenOffset(view, event.point, placement.position);
                // Pressed near the middle: there is no angle to measure yet, so act as if the knob above were grabbed.
                if (Math.hypot(grab.right, grab.up) < 20 * upp)
                    grab = { right: 0, up: 40 * upp };
                startDrag(event, { kind: 'turn', shapeId: shape.id, view, upp, grab });
            }
        }
    };
    const position = placement.position;
    const q = placement.rotation;
    return ((0, jsx_runtime_1.jsx)("mesh", { geometry: geometry, material: (0, CharacterPixelRender_1.flatMaterial)(shape.colour ?? palette_1.MODEL_INK), position: [position.x, position.y, position.z], quaternion: [q.x, q.y, q.z, q.w], scale: [shape.size.x, shape.size.y, shape.size.z], onPointerDown: onPointerDown }));
}
/** A shape's wireframe in the overlay, where the shape is drawn, a hair larger so it sits just outside the surface. */
function Wire({ shape, placement, colour }) {
    const position = placement.position;
    const q = placement.rotation;
    return ((0, jsx_runtime_1.jsx)("mesh", { geometry: (0, geometry_1.unitGeometry)(shape.kind), position: [position.x, position.y, position.z], quaternion: [q.x, q.y, q.z, q.w], scale: [shape.size.x * 1.01, shape.size.y * 1.01, shape.size.z * 1.01], raycast: IGNORE_POINTER, children: (0, jsx_runtime_1.jsx)("meshBasicMaterial", { color: colour, wireframe: true }) }));
}
/**
 * The picked shape's wireframe, in the overlay: crisp over the pixel figure, and hidden where another shape is in
 * front of it (the render puts the figure's depth down first).
 */
function PickedWire() {
    const figure = (0, store_1.useCharacterStore)((state) => state.figure);
    const selectedShapeId = (0, store_1.useCharacterStore)((state) => state.selectedShapeId);
    const shape = figure.shapes.find((candidate) => candidate.id === selectedShapeId);
    const placement = shape === undefined ? undefined : (0, sag_1.sagOf)(figure).placements[shape.id];
    if (shape === undefined || shape.hidden || placement === undefined)
        return null;
    return (0, jsx_runtime_1.jsx)(Wire, { shape: shape, placement: placement, colour: palette_1.MODEL_HIGHLIGHT });
}
/**
 * What blocks saving, marked in rose: a wire round each broken shape, a square on each node with no shape round it.
 * The squares show whether or not the skeleton is shown, so a bare node is never invisible.
 */
function BrokenMarks() {
    const { coarse } = (0, react_1.useContext)(ViewInfo);
    const figure = (0, store_1.useCharacterStore)((state) => state.figure);
    const broken = (0, react_1.useMemo)(() => (0, structure_1.brokenShapes)(figure), [figure]);
    const bare = (0, react_1.useMemo)(() => (0, structure_1.bareNodes)(figure), [figure]);
    const frames = (0, react_1.useMemo)(() => (0, skeleton_1.jointFrames)(figure.skeleton), [figure.skeleton]);
    const placements = (0, sag_1.sagOf)(figure).placements;
    return ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [figure.shapes.map((shape) => broken[shape.id] === undefined || placements[shape.id] === undefined ? null : ((0, jsx_runtime_1.jsx)(Wire, { shape: shape, placement: placements[shape.id], colour: palette_1.MODEL_BROKEN }, shape.id))), bare.map((id) => frames[id] === undefined ? null : ((0, jsx_runtime_1.jsx)(Square, { at: frames[id].position, px: (coarse ? JOINT_PX.coarse : JOINT_PX.fine) * 2 + 2, colour: palette_1.MODEL_BROKEN }, id)))] }));
}
/** For things drawn as guides only: pointer rays pass straight through them. */
const IGNORE_POINTER = () => undefined;
/** A flat square facing the camera, drawn over everything. */
function Square({ at, px, colour, onPointerDown }) {
    const { view, upp } = (0, react_1.useContext)(ViewInfo);
    const side = px * upp;
    return ((0, jsx_runtime_1.jsxs)("mesh", { position: [at.x, at.y, at.z], rotation: view === 'front' ? [0, 0, 0] : [0, -Math.PI / 2, 0], renderOrder: 30, onPointerDown: onPointerDown, 
        // Always a function: handing R3F `undefined` after a no-op leaves the no-op in place, so a joint that was
        // only a guide would stay unclickable after switching to POSE.
        raycast: onPointerDown === undefined ? IGNORE_POINTER : THREE.Mesh.prototype.raycast, children: [(0, jsx_runtime_1.jsx)("planeGeometry", { args: [side, side] }), (0, jsx_runtime_1.jsx)("meshBasicMaterial", { color: colour, depthTest: false })] }));
}
/**
 * Lines between world points (pairs: each two points are one segment), drawn over everything. The geometry is
 * rebuilt only when the points actually change, and the old one is released, so a drag does not leak a buffer a frame.
 */
function Segments({ points, colour }) {
    const key = points.map((p) => `${p.x},${p.y},${p.z}`).join(';');
    const geometry = (0, react_1.useMemo)(() => {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(points.flatMap((p) => [p.x, p.y, p.z]), 3));
        return g;
    }, [key]); // eslint-disable-line react-hooks/exhaustive-deps -- `key` is `points`, by value
    (0, react_1.useEffect)(() => () => geometry.dispose(), [geometry]);
    return ((0, jsx_runtime_1.jsx)("lineSegments", { geometry: geometry, renderOrder: 25, raycast: IGNORE_POINTER, children: (0, jsx_runtime_1.jsx)("lineBasicMaterial", { color: colour, depthTest: false }) }));
}
/**
 * SELECT's transform box round the picked shape (where it is drawn): drag an edge or corner square to size it, the
 * knob above to turn it. Dragging the shape's body (inside the box) moves it - that is the shape's own handler.
 */
function SelectionBox() {
    const { view, upp, coarse } = (0, react_1.useContext)(ViewInfo);
    const figure = (0, store_1.useCharacterStore)((state) => state.figure);
    const tool = (0, store_1.useCharacterStore)((state) => state.tool);
    const selectedShapeId = (0, store_1.useCharacterStore)((state) => state.selectedShapeId);
    const hidden = figure.shapes.find((shape) => shape.id === selectedShapeId)?.hidden ?? true;
    const drawn = selectedShapeId === null ? undefined : (0, sag_1.sagOf)(figure).placements[selectedShapeId];
    const box = selectedShapeId === null || hidden ? null : (0, drag_1.screenBox)(figure, selectedShapeId, view, drawn);
    if (box === null || selectedShapeId === null || tool !== 'select')
        return null;
    const { right, up, toward } = drag_1.VIEW_BASIS[view];
    const point = (h, v, extraUp = 0) => ({
        x: box.centre.x + right.x * h * box.halfRight + up.x * (v * box.halfUp + extraUp) + toward.x * 3,
        y: box.centre.y + right.y * h * box.halfRight + up.y * (v * box.halfUp + extraUp) + toward.y * 3,
        z: box.centre.z + right.z * h * box.halfRight + up.z * (v * box.halfUp + extraUp) + toward.z * 3,
    });
    const px = coarse ? HANDLE_PX.coarse : HANDLE_PX.fine;
    const handles = [
        { h: -1, v: -1 }, { h: 0, v: -1 }, { h: 1, v: -1 },
        { h: -1, v: 0 }, { h: 1, v: 0 },
        { h: -1, v: 1 }, { h: 0, v: 1 }, { h: 1, v: 1 },
    ];
    const knobLift = KNOB_GAP_PX * upp;
    const corners = [point(-1, -1), point(1, -1), point(1, 1), point(-1, 1)];
    const outline = corners.flatMap((corner, index) => [corner, corners[(index + 1) % 4]]);
    return ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)(Segments, { points: outline, colour: palette_1.MODEL_HIGHLIGHT }), (0, jsx_runtime_1.jsx)(Segments, { points: [point(0, 1), point(0, 1, knobLift)], colour: palette_1.MODEL_HIGHLIGHT }), handles.map((handle) => ((0, jsx_runtime_1.jsx)(Square, { at: point(handle.h, handle.v), px: px, colour: palette_1.MODEL_HANDLE_ACTIVE, onPointerDown: (event) => {
                    event.stopPropagation();
                    startDrag(event, { kind: 'size', shapeId: selectedShapeId, view, upp, handle });
                } }, `${handle.h}${handle.v}`))), (0, jsx_runtime_1.jsx)(Square, { at: point(0, 1, knobLift), px: px + 2, colour: palette_1.MODEL_HANDLE, onPointerDown: (event) => {
                    event.stopPropagation();
                    startDrag(event, {
                        kind: 'turn',
                        shapeId: selectedShapeId,
                        view,
                        upp,
                        grab: { right: 0, up: box.halfUp + knobLift },
                    });
                } })] }));
}
/**
 * The skeleton: bones as lines, nodes as squares. Grabbable only with POSE; otherwise drawn small, as a guide, and
 * clicks pass straight through to the shapes. While placing it always shows, finger-sized, with the node under the
 * pointer (or the new node) lit. A node sitting exactly on its parent gets no square of its own - there would be two
 * on one spot, and the one underneath could never be reached.
 */
function Bones() {
    const { view, upp, coarse } = (0, react_1.useContext)(ViewInfo);
    const skeleton = (0, store_1.useCharacterStore)((state) => state.figure.skeleton);
    const tool = (0, store_1.useCharacterStore)((state) => state.tool);
    const showSkeleton = (0, store_1.useCharacterStore)((state) => state.showSkeleton);
    const selectedJointId = (0, store_1.useCharacterStore)((state) => state.selectedJointId);
    const placing = (0, store_1.useCharacterStore)((state) => state.placing);
    const hover = (0, store_1.useCharacterStore)((state) => state.placingHover);
    const frames = (0, react_1.useMemo)(() => (0, skeleton_1.jointFrames)(skeleton), [skeleton]);
    const posing = tool === 'pose' && placing === null;
    const lines = (0, react_1.useMemo)(() => {
        const points = [];
        for (const joint of Object.values(skeleton.joints)) {
            for (const child of (0, skeleton_1.childrenOf)(skeleton, joint.id)) {
                const a = frames[joint.id];
                const b = frames[child.id];
                if (a !== undefined && b !== undefined)
                    points.push(a.position, b.position);
            }
        }
        return points;
    }, [skeleton, frames]);
    if (!posing && !showSkeleton && placing === null)
        return null;
    // Finger-sized when they can be grabbed or picked; as a guide (and while dragging a new shape or node, which is
    // dragged from anywhere in the view) they stay small so they do not hide the figure.
    const px = posing || placing?.stage === 'node' ? (coarse ? JOINT_PX.coarse : JOINT_PX.fine) * 2 : JOINT_PX.fine;
    const lit = placing === null ? selectedJointId : placing.stage === 'node' ? hover : placing.what === 'node' ? placing.id : null;
    return ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)(Segments, { points: lines, colour: palette_1.MODEL_WIRE }), Object.values(skeleton.joints).map((joint) => {
                const frame = frames[joint.id];
                if (frame === undefined || (joint.parentId !== null && (0, skeleton_1.lengthOf)(joint.position) < 1e-6))
                    return null;
                const id = joint.id;
                return ((0, jsx_runtime_1.jsx)(Square, { at: frame.position, px: lit === id && placing !== null ? px + 6 : px, colour: lit === id ? palette_1.MODEL_HANDLE_ACTIVE : palette_1.MODEL_HANDLE, onPointerDown: posing
                        ? (event) => {
                            event.stopPropagation();
                            startDrag(event, { kind: 'pose', jointId: id, view, upp });
                        }
                        : undefined }, id));
            })] }));
}
