"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ORIGIN = void 0;
exports.vec3 = vec3;
exports.cloneVec3 = cloneVec3;
exports.addVec3 = addVec3;
exports.subtractVec3 = subtractVec3;
exports.scaleVec3 = scaleVec3;
exports.lengthOf = lengthOf;
exports.worldPosition = worldPosition;
exports.ancestorsOf = ancestorsOf;
exports.childrenOf = childrenOf;
exports.descendantsOf = descendantsOf;
exports.addJoint = addJoint;
exports.setPosition = setPosition;
exports.jointFrames = jointFrames;
exports.bendJoint = bendJoint;
exports.stretchJoint = stretchJoint;
exports.validateRig = validateRig;
/**
 * The character's skeleton, as arithmetic.
 *
 * **A rig is a tree of joints, and every joint's position is relative to its parent.** That is what makes posing
 * behave: moving an elbow carries the wrist and the hand, because a child's position is an offset from its parent
 * rather than a point in the world. Store absolute positions instead and every parent drag has to walk its
 * descendants and rewrite each one.
 *
 * **Joints carry no shapes.** They used to - one primitive per joint - which meant a figure could never have two
 * ears, a nose, or a shape on a joint that already had one. Shapes are now a free list (`figure.ts`), and a shape
 * may be *pinned* to a joint. The skeleton is purely the thing shapes hang off and the thing a pose bends.
 *
 * **Plain `{x, y, z}` triples, never `THREE.Vector3`.** A `Vector3` is mutable: putting one in the store means a
 * drag mutates a value React has already compared, and the canvas does not redraw. Triples are values - they
 * compare, they copy, they serialise, and this file runs in plain Node.
 *
 * This file holds **no React and no rendering**, so the rules a figure obeys can be checked without a browser.
 */
const turns_1 = require("./turns");
exports.ORIGIN = { x: 0, y: 0, z: 0 };
function vec3(x, y, z) {
    return { x, y, z };
}
/** A copy. Every mutation in these files returns new objects, because the store compares by reference. */
function cloneVec3(value) {
    return { x: value.x, y: value.y, z: value.z };
}
function addVec3(a, b) {
    return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z };
}
function subtractVec3(a, b) {
    return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}
function scaleVec3(a, factor) {
    return { x: a.x * factor, y: a.y * factor, z: a.z * factor };
}
function lengthOf(a) {
    return Math.hypot(a.x, a.y, a.z);
}
/** A joint placed in the world: its own offset, its parent's, and so on up to the root. */
function worldPosition(skeleton, id) {
    let total = cloneVec3(exports.ORIGIN);
    let cursor = id;
    // A `Set` guard: a cycle is a bug worth surviving, not one worth hanging on.
    const seen = new Set();
    while (cursor !== null && !seen.has(cursor)) {
        seen.add(cursor);
        const joint = skeleton.joints[cursor];
        if (joint === undefined)
            break;
        total = addVec3(total, joint.position);
        cursor = joint.parentId;
    }
    return total;
}
/** Every joint between `id` and its root, nearest first. The root itself is not included. */
function ancestorsOf(skeleton, id) {
    const chain = [];
    let parentId = skeleton.joints[id]?.parentId ?? null;
    const seen = new Set();
    while (parentId !== null && !seen.has(parentId)) {
        seen.add(parentId);
        chain.push(parentId);
        parentId = skeleton.joints[parentId]?.parentId ?? null;
    }
    return chain;
}
/** The joints hung directly off `id`, in the order the rig declared them. */
function childrenOf(skeleton, id) {
    return Object.values(skeleton.joints).filter((joint) => joint.parentId === id);
}
/** Every joint below `id`, depth first, excluding `id` itself. */
function descendantsOf(skeleton, id) {
    const found = [];
    const seen = new Set([id]);
    const walk = (parentId) => {
        for (const child of childrenOf(skeleton, parentId)) {
            if (seen.has(child.id))
                continue;
            seen.add(child.id);
            found.push(child.id);
            walk(child.id);
        }
    };
    walk(id);
    return found;
}
/** Add a joint. The parent must exist (or be `null` for a first root); its rest pose is where it is put. */
function addJoint(skeleton, joint) {
    if (skeleton.joints[joint.id] !== undefined)
        return skeleton;
    if (skeleton.joints[joint.parentId] === undefined)
        return skeleton;
    return {
        ...skeleton,
        joints: {
            ...skeleton.joints,
            [joint.id]: {
                id: joint.id,
                parentId: joint.parentId,
                position: cloneVec3(joint.position),
                rest: cloneVec3(joint.position),
            },
        },
    };
}
/** Set a joint's position (parent-relative). Returns the skeleton unchanged when the id is unknown. */
function setPosition(skeleton, id, position) {
    const joint = skeleton.joints[id];
    if (joint === undefined)
        return skeleton;
    return { ...skeleton, joints: { ...skeleton.joints, [id]: { ...joint, position: cloneVec3(position) } } };
}
function jointFrames(skeleton) {
    const frames = {};
    const visit = (id, parentPosition, parentRotation, seen) => {
        const joint = skeleton.joints[id];
        if (joint === undefined || seen.has(id))
            return;
        seen.add(id);
        const position = addVec3(parentPosition, joint.position);
        const children = childrenOf(skeleton, id);
        const lead = children[0];
        let rotation = parentRotation;
        if (lead !== undefined && lengthOf(lead.rest) > 1e-6 && lengthOf(lead.position) > 1e-6) {
            rotation = (0, turns_1.quatSwing)(lead.rest, lead.position);
        }
        frames[id] = { position, rotation };
        for (const child of children)
            visit(child.id, position, rotation, seen);
    };
    visit(skeleton.rootId, exports.ORIGIN, turns_1.IDENTITY, new Set());
    return frames;
}
/**
 * Bend a limb: put joint `id` as near to `target` (a world point) as its bone allows, **keeping the bone's length**,
 * and carry everything below it round with it.
 *
 * This is what POSE does by default. The joint swings about its parent - an elbow dragged moves on a circle round
 * the shoulder - and every descendant's offset is turned by the same amount, so the forearm and hand come along
 * rigidly instead of staying pointed where they were. A joint sitting on its parent (zero-length bone) cannot
 * swing, and the root has no parent to swing about: both are left alone.
 */
function bendJoint(skeleton, id, target) {
    const joint = skeleton.joints[id];
    if (joint === undefined || joint.parentId === null)
        return skeleton;
    const length = lengthOf(joint.position);
    if (length < 1e-6)
        return skeleton;
    const parentWorld = worldPosition(skeleton, joint.parentId);
    const wanted = subtractVec3(target, parentWorld);
    if (lengthOf(wanted) < 1e-6)
        return skeleton;
    const turn = (0, turns_1.quatSwing)(joint.position, wanted);
    const joints = { ...skeleton.joints };
    joints[id] = { ...joint, position: scaleVec3(wanted, length / lengthOf(wanted)) };
    for (const below of descendantsOf(skeleton, id)) {
        const child = joints[below];
        joints[below] = { ...child, position: (0, turns_1.rotateVec)(turn, child.position) };
    }
    return { ...skeleton, joints };
}
/**
 * Stretch a limb: move joint `id` to `target` freely, changing the bone's length. Everything below it keeps its own
 * offsets and so travels with it. This is POSE with STRETCH switched on - for proportions rather than posture.
 */
function stretchJoint(skeleton, id, target) {
    const joint = skeleton.joints[id];
    if (joint === undefined)
        return skeleton;
    const parentWorld = joint.parentId === null ? exports.ORIGIN : worldPosition(skeleton, joint.parentId);
    return setPosition(skeleton, id, subtractVec3(target, parentWorld));
}
/** Exactly one root, every parent exists, no cycles. The two ways to corrupt a tree are both invisible until it hangs. */
function validateRig(skeleton) {
    const problems = [];
    const joints = Object.values(skeleton.joints);
    const roots = joints.filter((joint) => joint.parentId === null);
    if (roots.length !== 1)
        problems.push(`expected exactly one root, found ${roots.length}`);
    if (skeleton.joints[skeleton.rootId] === undefined)
        problems.push(`root joint "${skeleton.rootId}" is missing`);
    for (const joint of joints) {
        if (joint.parentId !== null && skeleton.joints[joint.parentId] === undefined) {
            problems.push(`joint "${joint.id}" points at a parent that does not exist ("${joint.parentId}")`);
        }
        if (ancestorsOf(skeleton, joint.id).includes(joint.id))
            problems.push(`joint "${joint.id}" is in a cycle`);
    }
    return problems;
}
