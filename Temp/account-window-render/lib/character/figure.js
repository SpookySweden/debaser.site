"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.NEW_SHAPE_SIZE = exports.MAX_NAME_LENGTH = exports.MAX_NODES = exports.MAX_SHAPES = exports.MAX_REACH = exports.MAX_EXTENT = exports.MIN_EXTENT = void 0;
exports.clampSize = clampSize;
exports.placementOf = placementOf;
exports.findShape = findShape;
exports.placeShape = placeShape;
exports.pinShape = pinShape;
exports.setShapeNumbers = setShapeNumbers;
exports.setShapeKind = setShapeKind;
exports.setShapeColour = setShapeColour;
exports.setShapeHidden = setShapeHidden;
exports.renameShape = renameShape;
exports.removeShape = removeShape;
exports.reorderShape = reorderShape;
exports.nextShapeId = nextShapeId;
exports.nextShapeName = nextShapeName;
exports.addShape = addShape;
exports.duplicateShape = duplicateShape;
exports.nextNodeId = nextNodeId;
exports.addNode = addNode;
exports.nodesRemovedWith = nodesRemovedWith;
exports.shapesLosingNode = shapesLosingNode;
exports.removeNode = removeNode;
exports.fingerprint = fingerprint;
exports.readFigure = readFigure;
/**
 * A figure: a skeleton, and a free list of shapes that may be pinned to its joints.
 *
 * **Free shapes rather than one per joint.** The workbench used to hang exactly one primitive off each joint, so a
 * figure could not have two ears, a nose, or anything a joint did not already own. Now a figure is up to `MAX_SHAPES`
 * shapes, each of which may be **pinned** to a joint. A pinned shape is placed in its joint's frame, so posing the
 * skeleton carries it along *and turns it with the bone* - like a sticker on a bone. An unpinned shape stays where
 * it was put.
 *
 * **Pinning never moves a shape.** Pinning, unpinning and re-pinning all convert the shape's numbers between frames
 * so it stays exactly where it is on screen; only what it follows afterwards changes. A control that made a shape
 * jump across the figure when you changed what it was attached to would be a control nobody trusts.
 *
 * Everything here is pure - plain data in, new plain data out, no React, no Three - so the rules can be checked in
 * Node, and every function returns a new figure rather than editing the one it was given (the store compares by
 * reference, and the undo history keeps old figures alive).
 */
const palette_1 = require("./palette");
const shapes_1 = require("./shapes");
const skeleton_1 = require("./skeleton");
const turns_1 = require("./turns");
/** The smallest and largest a shape may be along one axis. Zero-size shapes have nothing left to click. */
exports.MIN_EXTENT = 0.03;
exports.MAX_EXTENT = 2.4;
/** How far from the origin a shape may be put, so a stray drag cannot fling one out of every view. */
exports.MAX_REACH = 3;
/** A simple figure: five shapes to start, seven at most (SPEC-simple-figures.md). */
exports.MAX_SHAPES = 7;
/** Nodes, likewise: the base skeleton is three, and seven is the most a figure may have. */
exports.MAX_NODES = 7;
exports.MAX_NAME_LENGTH = 20;
function clampExtent(value) {
    if (!Number.isFinite(value))
        return exports.MIN_EXTENT;
    return Math.min(exports.MAX_EXTENT, Math.max(exports.MIN_EXTENT, value));
}
function clampReach(value) {
    if (!Number.isFinite(value))
        return 0;
    return Math.min(exports.MAX_REACH, Math.max(-exports.MAX_REACH, value));
}
function clampSize(size) {
    return { x: clampExtent(size.x), y: clampExtent(size.y), z: clampExtent(size.z) };
}
function clampPosition(position) {
    return { x: clampReach(position.x), y: clampReach(position.y), z: clampReach(position.z) };
}
/**
 * A shape's world placement.
 *
 * Pass `frames` when placing many shapes in one render, so the skeleton is walked once rather than once per shape.
 * A pin naming a joint that does not exist is treated as no pin, so a damaged figure still draws.
 */
function placementOf(figure, shape, frames) {
    const local = { position: (0, skeleton_1.cloneVec3)(shape.position), rotation: (0, turns_1.quatFromEuler)(shape.rotation) };
    if (shape.pin === null)
        return local;
    const frame = (frames ?? (0, skeleton_1.jointFrames)(figure.skeleton))[shape.pin];
    if (frame === undefined)
        return local;
    return {
        position: (0, skeleton_1.addVec3)(frame.position, (0, turns_1.rotateVec)(frame.rotation, local.position)),
        rotation: (0, turns_1.quatMultiply)(frame.rotation, local.rotation),
    };
}
/** The inverse of `placementOf`: the numbers a shape pinned to `pin` needs to sit at `placement`. */
function localFor(figure, pin, placement) {
    const frame = pin === null ? undefined : (0, skeleton_1.jointFrames)(figure.skeleton)[pin];
    if (frame === undefined) {
        return { position: clampPosition(placement.position), rotation: (0, turns_1.eulerFromQuat)(placement.rotation) };
    }
    const undo = (0, turns_1.quatInvert)(frame.rotation);
    return {
        position: (0, turns_1.rotateVec)(undo, (0, skeleton_1.subtractVec3)(placement.position, frame.position)),
        rotation: (0, turns_1.eulerFromQuat)((0, turns_1.quatMultiply)(undo, placement.rotation)),
    };
}
function replaceShape(figure, id, change) {
    let found = false;
    const shapes = figure.shapes.map((shape) => {
        if (shape.id !== id)
            return shape;
        found = true;
        return change(shape);
    });
    return found ? { ...figure, shapes } : figure;
}
function findShape(figure, id) {
    if (id === null)
        return undefined;
    return figure.shapes.find((shape) => shape.id === id);
}
/** Put a shape at a world placement, keeping whatever it is pinned to. */
function placeShape(figure, id, placement) {
    return replaceShape(figure, id, (shape) => ({ ...shape, ...localFor(figure, shape.pin, placement) }));
}
/**
 * Pin a shape to a joint, or unpin it with `null`, **without moving it**.
 *
 * The shape's world placement is read in its old frame and written back in its new one, so the only thing that
 * changes is what it follows from now on.
 */
function pinShape(figure, id, pin) {
    const shape = findShape(figure, id);
    if (shape === undefined)
        return figure;
    if (pin !== null && figure.skeleton.joints[pin] === undefined)
        return figure;
    const placement = placementOf(figure, shape);
    return replaceShape(figure, id, (current) => ({ ...current, pin, ...localFor(figure, pin, placement) }));
}
/** Set the shape's numbers directly, in its own frame - what the properties panel's boxes do. */
function setShapeNumbers(figure, id, numbers) {
    return replaceShape(figure, id, (shape) => ({
        ...shape,
        position: numbers.position === undefined ? shape.position : clampPosition(numbers.position),
        rotation: numbers.rotation === undefined ? shape.rotation : (0, skeleton_1.cloneVec3)(numbers.rotation),
        size: numbers.size === undefined ? shape.size : clampSize(numbers.size),
    }));
}
function setShapeKind(figure, id, kind) {
    return replaceShape(figure, id, (shape) => ({ ...shape, kind }));
}
function setShapeColour(figure, id, colour) {
    if (!(0, palette_1.isMassDye)(colour))
        return figure;
    return replaceShape(figure, id, (shape) => ({ ...shape, colour }));
}
function setShapeHidden(figure, id, hidden) {
    return replaceShape(figure, id, (shape) => ({ ...shape, hidden }));
}
/** Rename. Blank names are refused rather than saved, so every row in the list can be told apart. */
function renameShape(figure, id, name) {
    const clean = name.trim().toUpperCase().slice(0, exports.MAX_NAME_LENGTH);
    if (clean.length === 0)
        return figure;
    return replaceShape(figure, id, (shape) => ({ ...shape, name: clean }));
}
function removeShape(figure, id) {
    const shapes = figure.shapes.filter((shape) => shape.id !== id);
    return shapes.length === figure.shapes.length ? figure : { ...figure, shapes };
}
/** Move a shape one place up (-1) or down (+1) the list. */
function reorderShape(figure, id, step) {
    const index = figure.shapes.findIndex((shape) => shape.id === id);
    const target = index + step;
    if (index < 0 || target < 0 || target >= figure.shapes.length)
        return figure;
    const shapes = [...figure.shapes];
    [shapes[index], shapes[target]] = [shapes[target], shapes[index]];
    return { ...figure, shapes };
}
/** A fresh id that no shape on this figure already has. */
function nextShapeId(figure) {
    const taken = new Set(figure.shapes.map((shape) => shape.id));
    let index = figure.shapes.length + 1;
    while (taken.has(`s${index}`))
        index += 1;
    return `s${index}`;
}
/** "SPHERE 3": the kind's label and the first number not already used by a shape of that name. */
function nextShapeName(figure, kind) {
    const taken = new Set(figure.shapes.map((shape) => shape.name));
    const label = shapes_1.MASS_SHAPES[kind].label;
    let index = 1;
    while (taken.has(`${label} ${index}`))
        index += 1;
    return `${label} ${index}`;
}
/** The default size a new shape arrives at: visible at the views' zoom, small enough to be a part, not a body. */
exports.NEW_SHAPE_SIZE = { x: 0.24, y: 0.24, z: 0.24 };
/**
 * Add a shape at a world point, pinned to `pin` (or unpinned with `null`), at the default size and square to the
 * world. Returns the figure and the new shape's id, so the caller can select it. Refused past `MAX_SHAPES`.
 */
function addShape(figure, input) {
    if (figure.shapes.length >= exports.MAX_SHAPES)
        return { figure, id: null };
    const id = nextShapeId(figure);
    const unpinned = {
        id,
        name: nextShapeName(figure, input.kind),
        kind: input.kind,
        colour: null,
        hidden: false,
        pin: null,
        position: clampPosition(input.at),
        rotation: { x: 0, y: 0, z: 0 },
        size: (0, skeleton_1.cloneVec3)(exports.NEW_SHAPE_SIZE),
    };
    const withShape = { ...figure, shapes: [unpinned, ...figure.shapes] };
    const pin = input.pin !== null && figure.skeleton.joints[input.pin] !== undefined ? input.pin : null;
    return { figure: pin === null ? withShape : pinShape(withShape, id, pin), id };
}
/** A copy of a shape, nudged sideways so it does not hide exactly behind the original, and put above it in the list. */
function duplicateShape(figure, id) {
    const original = findShape(figure, id);
    if (original === undefined || figure.shapes.length >= exports.MAX_SHAPES)
        return { figure, id: null };
    const copyId = nextShapeId(figure);
    const copy = {
        ...original,
        id: copyId,
        name: `${original.name.slice(0, exports.MAX_NAME_LENGTH - 2)} +`,
        position: (0, skeleton_1.cloneVec3)(original.position),
        rotation: (0, skeleton_1.cloneVec3)(original.rotation),
        size: (0, skeleton_1.cloneVec3)(original.size),
    };
    const index = figure.shapes.indexOf(original);
    const shapes = [...figure.shapes.slice(0, index), copy, ...figure.shapes.slice(index)];
    const placed = placementOf(figure, original);
    return {
        figure: placeShape({ ...figure, shapes }, copyId, {
            ...placed,
            position: (0, skeleton_1.addVec3)(placed.position, { x: 0.12, y: 0, z: 0 }),
        }),
        id: copyId,
    };
}
/**
 * The figure with a new skeleton, and every shape re-expressed in the new skeleton's frames so that it stays exactly
 * where it was. A shape whose node is gone is unpinned where it stands.
 *
 * Adding or removing a node can change a node's frame (a node's bone points at its *first* child), and on a posed
 * figure that would swing the shapes pinned to it. Re-expressing them keeps every edit to the skeleton from moving a
 * shape - the same promise pinning makes.
 */
function keepShapesInPlace(before, skeleton) {
    const framesBefore = (0, skeleton_1.jointFrames)(before.skeleton);
    const after = { ...before, skeleton };
    const shapes = before.shapes.map((shape) => {
        const world = placementOf(before, shape, framesBefore);
        const pin = shape.pin !== null && skeleton.joints[shape.pin] !== undefined ? shape.pin : null;
        return { ...shape, pin, ...localFor(after, pin, world) };
    });
    return { skeleton, shapes };
}
/** "node-4": the first free id from the node count up, so it reads as a number on screen ("NODE 4"). */
function nextNodeId(figure) {
    let index = Object.keys(figure.skeleton.joints).length + 1;
    while (figure.skeleton.joints[`node-${index}`] !== undefined)
        index += 1;
    return `node-${index}`;
}
/**
 * Add a node under `parentId` at a world point (or move the node `id`, if this figure was built without it, to there).
 *
 * Its rest is set so its bone starts unturned: posing measures from here. Refused past `MAX_NODES` or for an unknown
 * parent.
 */
function addNode(figure, parentId, at, id) {
    const count = Object.keys(figure.skeleton.joints).length;
    const frames = (0, skeleton_1.jointFrames)(figure.skeleton);
    const parent = frames[parentId];
    if (parent === undefined || count >= exports.MAX_NODES)
        return { figure, id: null };
    const nodeId = id ?? nextNodeId(figure);
    if (figure.skeleton.joints[nodeId] !== undefined)
        return { figure, id: null };
    const position = clampPosition((0, skeleton_1.subtractVec3)(at, parent.position));
    const skeleton = {
        ...figure.skeleton,
        joints: {
            ...figure.skeleton.joints,
            // The rest is the position seen from the parent's own turn, so the parent's frame does not move.
            [nodeId]: { id: nodeId, parentId, position, rest: (0, turns_1.rotateVec)((0, turns_1.quatInvert)(parent.rotation), position) },
        },
    };
    return { figure: keepShapesInPlace(figure, skeleton), id: nodeId };
}
/** The nodes removing `id` takes with it: itself and everything below it. The root cannot go. */
function nodesRemovedWith(figure, id) {
    if (figure.skeleton.joints[id] === undefined || id === figure.skeleton.rootId)
        return [];
    return [id, ...(0, skeleton_1.descendantsOf)(figure.skeleton, id)];
}
/** The shapes pinned to a node that removing `id` would take away: they are unpinned, where they stand. */
function shapesLosingNode(figure, id) {
    const doomed = new Set(nodesRemovedWith(figure, id));
    return figure.shapes.filter((shape) => shape.pin !== null && doomed.has(shape.pin));
}
/** Remove a node and every node below it. Shapes pinned to them stay where they are, unpinned. */
function removeNode(figure, id) {
    const doomed = new Set(nodesRemovedWith(figure, id));
    if (doomed.size === 0)
        return figure;
    const joints = Object.fromEntries(Object.entries(figure.skeleton.joints).filter(([jointId]) => !doomed.has(jointId)));
    return keepShapesInPlace(figure, { ...figure.skeleton, joints });
}
/** The figure as one string, for "is this the one that was kept?" - the same form the shelf stores. */
function fingerprint(figure) {
    return JSON.stringify(figure);
}
function readVec(value) {
    if (typeof value !== 'object' || value === null)
        return null;
    const v = value;
    if (typeof v.x !== 'number' || typeof v.y !== 'number' || typeof v.z !== 'number')
        return null;
    if (!Number.isFinite(v.x) || !Number.isFinite(v.y) || !Number.isFinite(v.z))
        return null;
    return { x: v.x, y: v.y, z: v.z };
}
/**
 * A figure read back from somewhere untrusted (browser storage), or `null` if it is not one.
 *
 * Joints that are damaged are dropped; shapes that are damaged are dropped; a shape pinned to a joint that no longer
 * exists is kept and unpinned rather than lost. Sizes and positions are clamped into range. What comes out is
 * always something the renderer can draw.
 */
function readFigure(value) {
    if (typeof value !== 'object' || value === null)
        return null;
    const raw = value;
    const rawSkeleton = raw.skeleton;
    if (typeof rawSkeleton !== 'object' || rawSkeleton === null)
        return null;
    if (typeof rawSkeleton.rootId !== 'string')
        return null;
    if (typeof rawSkeleton.joints !== 'object' || rawSkeleton.joints === null)
        return null;
    const joints = {};
    for (const [id, entry] of Object.entries(rawSkeleton.joints)) {
        if (typeof entry !== 'object' || entry === null)
            continue;
        const joint = entry;
        const position = readVec(joint.position);
        const rest = readVec(joint.rest);
        if (joint.id !== id || position === null || rest === null)
            continue;
        if (joint.parentId !== null && typeof joint.parentId !== 'string')
            continue;
        joints[id] = { id, parentId: joint.parentId, position, rest };
    }
    if (joints[rawSkeleton.rootId] === undefined)
        return null;
    // More nodes than a figure may have: not one this workbench made, so it is dropped rather than trimmed.
    if (Object.keys(joints).length > exports.MAX_NODES)
        return null;
    const shapes = [];
    const seenIds = new Set();
    for (const entry of Array.isArray(raw.shapes) ? raw.shapes.slice(0, exports.MAX_SHAPES) : []) {
        if (typeof entry !== 'object' || entry === null)
            continue;
        const shape = entry;
        const position = readVec(shape.position);
        const rotation = readVec(shape.rotation);
        const size = readVec(shape.size);
        if (typeof shape.id !== 'string' || seenIds.has(shape.id))
            continue;
        if (typeof shape.kind !== 'string' || !(0, shapes_1.isMassShapeId)(shape.kind))
            continue;
        if (position === null || rotation === null || size === null)
            continue;
        seenIds.add(shape.id);
        const name = typeof shape.name === 'string' ? shape.name.trim().toUpperCase().slice(0, exports.MAX_NAME_LENGTH) : '';
        const colour = typeof shape.colour === 'string' && (0, palette_1.isMassDye)(shape.colour) ? shape.colour : null;
        const pin = typeof shape.pin === 'string' && joints[shape.pin] !== undefined ? shape.pin : null;
        shapes.push({
            id: shape.id,
            name: name.length > 0 ? name : shapes_1.MASS_SHAPES[shape.kind].label,
            kind: shape.kind,
            colour,
            hidden: shape.hidden === true,
            pin,
            position: clampPosition(position),
            rotation,
            size: clampSize(size),
        });
    }
    return { skeleton: { joints, rootId: rawSkeleton.rootId }, shapes };
}
