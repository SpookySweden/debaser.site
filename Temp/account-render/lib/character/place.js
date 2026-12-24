"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RING_MIN = void 0;
exports.ringRadius = ringRadius;
exports.insideRing = insideRing;
exports.followTo = followTo;
exports.ringStart = ringStart;
/**
 * ADD's ring: where a new shape may go once its node is picked.
 *
 * **The ring is sized from the node's own shapes.** Its radius reaches just past the farthest outline already pinned
 * to the node, plus half a new shape, so a big torso node gets a big ring and a bare hand node a small one - never
 * smaller than one new shape across (`RING_MIN`). The same radius is drawn in both views.
 *
 * **The shape follows the pointer in the view it is over, held inside the ring.** Only the two directions that view
 * can see change (as for every drag, see `drag.ts`); the hidden one keeps what it had, trimmed only so the shape's
 * centre stays within the radius of the node (so it is inside the ring in the other view too). A point outside the
 * ring puts the shape on the ring's edge, nearest the pointer.
 *
 * Pure arithmetic over plain data, so a check can drive all of it in Node.
 */
const figure_1 = require("./figure");
const drag_1 = require("./drag");
const skeleton_1 = require("./skeleton");
const structure_1 = require("./structure");
const touch_1 = require("./touch");
/** The smallest ring: one new shape across. */
exports.RING_MIN = figure_1.NEW_SHAPE_SIZE.x;
/** Directions an outline's reach is sampled along: the 26 neighbours of a cube's centre. */
const DIRECTIONS = [];
for (const x of [-1, 0, 1]) {
    for (const y of [-1, 0, 1]) {
        for (const z of [-1, 0, 1]) {
            const length = Math.hypot(x, y, z);
            if (length > 0)
                DIRECTIONS.push({ x: x / length, y: y / length, z: z / length });
        }
    }
}
/** The ring's radius round a node, in model units. `skip` is a shape left out (the one being placed). */
function ringRadius(figure, nodeId, skip = null) {
    const node = (0, skeleton_1.jointFrames)(figure.skeleton)[nodeId]?.position;
    if (node === undefined)
        return exports.RING_MIN;
    const { solids } = (0, structure_1.structureOf)(figure);
    let reach = 0;
    for (const shape of figure.shapes) {
        if (shape.id === skip || shape.pin !== nodeId || solids[shape.id] === undefined)
            continue;
        for (const d of DIRECTIONS) {
            const p = (0, touch_1.solidSupport)(solids[shape.id], d);
            reach = Math.max(reach, Math.hypot(p.x - node.x, p.y - node.y, p.z - node.z));
        }
    }
    return Math.max(exports.RING_MIN, reach + figure_1.NEW_SHAPE_SIZE.x / 2);
}
/** A point's offset from the node in the view's screen directions (right, up), in model units. */
function inPlane(view, point, node) {
    const { right, up } = drag_1.VIEW_BASIS[view];
    const d = { x: point.x - node.x, y: point.y - node.y, z: point.z - node.z };
    return { right: d.x * right.x + d.y * right.y + d.z * right.z, up: d.x * up.x + d.y * up.y + d.z * up.z };
}
/** Whether a point (seen in this view) lands inside the ring. A hair of slack, so a click on the line counts. */
function insideRing(view, point, node, radius) {
    const { right, up } = inPlane(view, point, node);
    return Math.hypot(right, up) <= radius * 1.001;
}
/**
 * The figure with the shape moved to follow `point` in this view, held inside the ring round `nodeId`. The shape's
 * centre goes under the pointer; its depth in the view (the direction the view cannot see) is kept.
 */
function followTo(figure, shapeId, nodeId, radius, view, point) {
    const shape = (0, figure_1.findShape)(figure, shapeId);
    const node = (0, skeleton_1.jointFrames)(figure.skeleton)[nodeId]?.position;
    if (shape === undefined || node === undefined)
        return figure;
    let { right, up } = inPlane(view, point, node);
    const distance = Math.hypot(right, up);
    if (distance > radius) {
        right = (right / distance) * radius;
        up = (up / distance) * radius;
    }
    const current = (0, figure_1.placementOf)(figure, shape);
    const basis = drag_1.VIEW_BASIS[view];
    // The hidden direction is kept, but never so far that the shape would sit outside the ring in the other view.
    const room = Math.sqrt(Math.max(0, radius * radius - right * right - up * up));
    const depth = Math.max(-room, Math.min(room, inPlaneDepth(view, current.position, node)));
    const position = {
        x: node.x + basis.right.x * right + basis.up.x * up + basis.toward.x * depth,
        y: node.y + basis.right.y * right + basis.up.y * up + basis.toward.y * depth,
        z: node.z + basis.right.z * right + basis.up.z * up + basis.toward.z * depth,
    };
    return (0, figure_1.placeShape)(figure, shapeId, { ...current, position });
}
/** How far a point sits from the node along the view's `toward` axis: the part a drag in that view keeps. */
function inPlaneDepth(view, point, node) {
    const { toward } = drag_1.VIEW_BASIS[view];
    return (point.x - node.x) * toward.x + (point.y - node.y) * toward.y + (point.z - node.z) * toward.z;
}
/**
 * Where a new shape starts: on the ring, pointing away from the figure's root (outward from the body), seen from the
 * front - so it never starts buried in the node's own shapes. Straight right when the node is the root itself.
 */
function ringStart(figure, nodeId, radius) {
    const frames = (0, skeleton_1.jointFrames)(figure.skeleton);
    const node = frames[nodeId]?.position;
    if (node === undefined)
        return null;
    const root = Object.values(figure.skeleton.joints).find((joint) => joint.parentId === null);
    const from = root === undefined ? undefined : frames[root.id]?.position;
    let dx = from === undefined ? 0 : node.x - from.x;
    let dy = from === undefined ? 0 : node.y - from.y;
    const length = Math.hypot(dx, dy);
    if (length < 1e-6) {
        dx = 1;
        dy = 0;
    }
    else {
        dx /= length;
        dy /= length;
    }
    return { x: node.x + dx * radius, y: node.y + dy * radius, z: node.z };
}
