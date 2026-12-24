"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.VIEW_BASIS = void 0;
exports.dragOffset = dragOffset;
exports.moveGesture = moveGesture;
exports.turnGesture = turnGesture;
exports.shapeAxisAlong = shapeAxisAlong;
exports.sizeGesture = sizeGesture;
exports.poseGesture = poseGesture;
exports.screenBox = screenBox;
/**
 * The two views, as directions in the world, and what a pointer drag in each one means.
 *
 * **Each view is flat (orthographic), and that is a requirement rather than a preference.** Every drag below turns
 * pixels into model units with one number per view, which is only true when a unit is the same number of pixels
 * everywhere on screen. A perspective camera would make it vary with depth, and a dragged shape would slide away
 * from the pointer.
 *
 * **A view edits only the two directions it can see.** FRONT shows left/right and up/down, so a drag there never
 * changes depth; SIDE shows forward/back and up/down, so it never changes width. That is what makes two flat views a
 * complete editor: anything you cannot do in one, you can do in the other.
 *
 * **Every gesture is computed from the figure as it was when the drag began**, plus the pointer's *total* travel -
 * never by adding up small per-frame steps. Adding steps drifts (a bent elbow creeps off the pointer), and a gesture
 * computed from its start is also exactly one undo step: the start is what UNDO puts back.
 */
const figure_1 = require("./figure");
const skeleton_1 = require("./skeleton");
const turns_1 = require("./turns");
exports.VIEW_BASIS = {
    front: { right: { x: 1, y: 0, z: 0 }, up: { x: 0, y: 1, z: 0 }, toward: { x: 0, y: 0, z: 1 }, axes: ['x', 'y'] },
    side: { right: { x: 0, y: 0, z: 1 }, up: { x: 0, y: 1, z: 0 }, toward: { x: -1, y: 0, z: 0 }, axes: ['z', 'y'] },
};
/** A pointer's travel in pixels, as a world-space offset in the view's plane. Screen y runs down; world y runs up. */
function dragOffset(view, dxPixels, dyPixels, unitsPerPixel) {
    const basis = exports.VIEW_BASIS[view];
    if (!Number.isFinite(dxPixels) || !Number.isFinite(dyPixels) || !Number.isFinite(unitsPerPixel)) {
        return { x: 0, y: 0, z: 0 };
    }
    const h = dxPixels * unitsPerPixel;
    const v = -dyPixels * unitsPerPixel;
    return {
        x: basis.right.x * h + basis.up.x * v,
        y: basis.right.y * h + basis.up.y * v,
        z: basis.right.z * h + basis.up.z * v,
    };
}
function dot(a, b) {
    return a.x * b.x + a.y * b.y + a.z * b.z;
}
/** MOVE: slide a shape with the pointer, in the view's plane. */
function moveGesture(base, shapeId, view, dx, dy, upp) {
    const shape = (0, figure_1.findShape)(base, shapeId);
    if (shape === undefined)
        return base;
    const start = (0, figure_1.placementOf)(base, shape);
    return (0, figure_1.placeShape)(base, shapeId, { ...start, position: (0, skeleton_1.addVec3)(start.position, dragOffset(view, dx, dy, upp)) });
}
/**
 * TURN: spin a shape about the axis pointing out of the view, by the angle the pointer has swept round its centre.
 *
 * `grab` is where the pointer went down, measured from the shape's centre in screen units (right, up). The angle is
 * between that and where the pointer is now, so the shape follows the pointer round like a dial. A grab right on the
 * centre has no angle yet; the turn starts once the pointer has moved off it.
 */
function turnGesture(base, shapeId, view, grab, dx, dy, upp) {
    const shape = (0, figure_1.findShape)(base, shapeId);
    if (shape === undefined)
        return base;
    const nowRight = grab.right + dx * upp;
    const nowUp = grab.up - dy * upp;
    if (Math.hypot(grab.right, grab.up) < 1e-6 || Math.hypot(nowRight, nowUp) < 1e-6)
        return base;
    const angle = Math.atan2(nowUp, nowRight) - Math.atan2(grab.up, grab.right);
    const start = (0, figure_1.placementOf)(base, shape);
    const spin = (0, turns_1.quatFromAxisAngle)(exports.VIEW_BASIS[view].toward, angle);
    return (0, figure_1.placeShape)(base, shapeId, { ...start, rotation: (0, turns_1.quatMultiply)(spin, start.rotation) });
}
/**
 * Which of a shape's own axes (0 = width, 1 = height, 2 = depth) lines up best with a world direction, given how the
 * shape is turned. SIZE uses it so dragging sideways always widens what *looks* like the width, however the shape is
 * turned.
 */
function shapeAxisAlong(base, shapeId, direction) {
    const shape = (0, figure_1.findShape)(base, shapeId);
    if (shape === undefined)
        return 'x';
    const local = (0, turns_1.rotateVec)((0, turns_1.quatInvert)((0, figure_1.placementOf)(base, shape).rotation), direction);
    const ax = Math.abs(local.x);
    const ay = Math.abs(local.y);
    const az = Math.abs(local.z);
    if (ax >= ay && ax >= az)
        return 'x';
    return ay >= az ? 'y' : 'z';
}
/**
 * SIZE: grow or shrink a shape, about its centre.
 *
 * `handle` says which way each screen direction grows: `{h: 1, v: 0}` is the right-hand edge handle (drag right to
 * widen), `{h: -1, v: 1}` the top-left corner. Dragging a shape's body with the SIZE tool is `{h: 1, v: 1}`: right
 * widens, up heightens. The shape grows on both sides at once, so it stays centred on whatever it is pinned to.
 */
function sizeGesture(base, shapeId, view, handle, dx, dy, upp) {
    const shape = (0, figure_1.findShape)(base, shapeId);
    if (shape === undefined)
        return base;
    const basis = exports.VIEW_BASIS[view];
    const size = { ...shape.size };
    const growRight = handle.h * dx * upp * 2;
    const growUp = handle.v * -dy * upp * 2;
    if (handle.h !== 0)
        size[shapeAxisAlong(base, shapeId, basis.right)] += growRight;
    if (handle.v !== 0)
        size[shapeAxisAlong(base, shapeId, basis.up)] += growUp;
    return { ...base, shapes: base.shapes.map((s) => (s.id === shapeId ? { ...s, size: (0, figure_1.clampSize)(size) } : s)) };
}
/**
 * POSE: drag a joint. By default it bends - the joint swings round its parent, the bone keeps its length, and the
 * limb below comes with it. With `stretch` it moves freely and the bone changes length. The root (the hips) has
 * nothing to swing round, so dragging it always moves the whole figure.
 */
function poseGesture(base, jointId, view, dx, dy, upp, stretch) {
    const joint = base.skeleton.joints[jointId];
    if (joint === undefined)
        return base;
    const target = (0, skeleton_1.addVec3)((0, skeleton_1.worldPosition)(base.skeleton, jointId), dragOffset(view, dx, dy, upp));
    const skeleton = stretch || joint.parentId === null
        ? (0, skeleton_1.stretchJoint)(base.skeleton, jointId, target)
        : (0, skeleton_1.bendJoint)(base.skeleton, jointId, target);
    return skeleton === base.skeleton ? base : { ...base, skeleton };
}
/**
 * Where a shape's handles go in a view: its centre, and its half-width and half-height as the view sees them. Pass
 * `drawn` to measure the shape where it is drawn (tipped by sag) rather than where it is built.
 */
function screenBox(base, shapeId, view, drawn) {
    const shape = (0, figure_1.findShape)(base, shapeId);
    if (shape === undefined)
        return null;
    const placement = drawn ?? (0, figure_1.placementOf)(base, shape);
    const basis = exports.VIEW_BASIS[view];
    const axes = [
        (0, turns_1.rotateVec)(placement.rotation, { x: shape.size.x / 2, y: 0, z: 0 }),
        (0, turns_1.rotateVec)(placement.rotation, { x: 0, y: shape.size.y / 2, z: 0 }),
        (0, turns_1.rotateVec)(placement.rotation, { x: 0, y: 0, z: shape.size.z / 2 }),
    ];
    return {
        centre: placement.position,
        halfRight: axes.reduce((sum, axis) => sum + Math.abs(dot(axis, basis.right)), 0),
        halfUp: axes.reduce((sum, axis) => sum + Math.abs(dot(axis, basis.up)), 0),
    };
}
