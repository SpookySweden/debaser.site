"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SAG = void 0;
exports.sagOf = sagOf;
exports.drawnPlacement = drawnPlacement;
const structure_1 = require("./structure");
const touch_1 = require("./touch");
const turns_1 = require("./turns");
/**
 * Every number sag uses, in one place, for tuning by eye.
 *
 *   baseDegrees    how far a level-2 shape of `weightPixels` pixels, sticking straight out sideways, tips
 *   weightPixels   the pixel count that tips by exactly `baseDegrees`; twice the pixels, twice the tip
 *   perLevel       each level further down the chain multiplies the tip by this
 *   perSibling     each other sagger at the same level on the same support adds this share (0.25: 125%, 150%...)
 *   supportDrag    the share of a sagger's tip passed on to the shape it hangs from
 *   firstLevel     the first level that sags
 */
exports.SAG = {
    baseDegrees: 20,
    weightPixels: 10,
    perLevel: 2,
    perSibling: 0.25,
    supportDrag: 0.25,
    firstLevel: 2,
};
const NONE = { rotation: turns_1.IDENTITY, offset: { x: 0, y: 0, z: 0 } };
const add = (a, b) => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z });
const sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
/** `outer` after `inner`: the point moved by `inner`, then by `outer`. */
function compose(outer, inner) {
    return {
        rotation: (0, turns_1.quatMultiply)(outer.rotation, inner.rotation),
        offset: add((0, turns_1.rotateVec)(outer.rotation, inner.offset), outer.offset),
    };
}
/** A point moved by a turn. */
function moved(turn, point) {
    return add((0, turns_1.rotateVec)(turn.rotation, point), turn.offset);
}
/** How far a rotation turns, in radians (0 to pi). */
function turnAngle(rotation) {
    return 2 * Math.acos(Math.min(1, Math.abs(rotation.w)));
}
/** A turn of `angle` about `axis`, through `pivot`. */
function turnAbout(pivot, axis, angle) {
    const rotation = (0, turns_1.quatFromAxisAngle)(axis, angle);
    return { rotation, offset: sub(pivot, (0, turns_1.rotateVec)(rotation, pivot)) };
}
const MEASURED = new WeakMap();
function sagOf(figure) {
    const known = MEASURED.get(figure);
    if (known !== undefined)
        return known;
    const { solids, touching, level } = (0, structure_1.structureOf)(figure);
    const ids = figure.shapes.map((shape) => shape.id).filter((id) => solids[id] !== undefined);
    const connected = ids.filter((id) => level[id] !== undefined);
    // Each connected shape above level 0 hangs from the nearest touching shape one level up.
    const support = {};
    for (const id of connected) {
        if (level[id] === 0)
            continue;
        const centre = solids[id].position;
        const candidates = touching[id].filter((other) => level[other] === level[id] - 1);
        let best;
        let bestDistance = Infinity;
        for (const other of candidates) {
            const d = sub(solids[other].position, centre);
            const distance = Math.hypot(d.x, d.y, d.z);
            if (distance < bestDistance - 1e-12) {
                best = other;
                bestDistance = distance;
            }
        }
        if (best !== undefined)
            support[id] = best;
    }
    // Where each hanging shape meets its support (as built), how far it is from hanging, and how sideways it sticks out.
    const pivot = {};
    const fromHanging = {};
    const sideways = {};
    for (const id of Object.keys(support)) {
        const contact = (0, touch_1.contactPoint)(solids[id], solids[support[id]]);
        const out = sub(solids[id].position, contact);
        const length = Math.hypot(out.x, out.y, out.z);
        pivot[id] = contact;
        fromHanging[id] = length < 1e-6 ? 0 : Math.acos(Math.max(-1, Math.min(1, -out.y / length)));
        sideways[id] = length < 1e-6 ? 0 : Math.hypot(out.x, out.z) / length;
    }
    // Each sagger's own tip.
    const saggersOn = {};
    for (const id of Object.keys(support)) {
        if (level[id] < exports.SAG.firstLevel)
            continue;
        const key = `${support[id]}@${level[id]}`;
        saggersOn[key] = (saggersOn[key] ?? 0) + 1;
    }
    const own = {};
    for (const id of Object.keys(support)) {
        if (level[id] < exports.SAG.firstLevel)
            continue;
        const siblings = saggersOn[`${support[id]}@${level[id]}`] - 1;
        own[id] =
            ((exports.SAG.baseDegrees * Math.PI) / 180) *
                ((0, touch_1.outlinePixels)(solids[id]) / exports.SAG.weightPixels) *
                sideways[id] *
                exports.SAG.perLevel ** (level[id] - exports.SAG.firstLevel) *
                (1 + exports.SAG.perSibling * siblings);
    }
    // Deepest first: how far each shape wants to tip - its own sag, plus the drag of everything hanging off it (each
    // one's share capped at its own way to hanging).
    const wanted = {};
    const deepestFirst = [...Object.keys(support)].sort((a, b) => level[b] - level[a]);
    for (const id of deepestFirst) {
        const dragged = deepestFirst
            .filter((other) => support[other] === id)
            .reduce((sum, other) => sum + exports.SAG.supportDrag * Math.min(fromHanging[other], wanted[other]), 0);
        wanted[id] = (own[id] ?? 0) + dragged;
    }
    // Shallowest first: a shape is carried by its support's turn, then tips about where it now meets it - never past
    // hanging straight down *as it now points*, so a chain of tips cannot swing a shape back under the figure.
    const tip = {};
    const turns = {};
    const shallowestFirst = [...connected].sort((a, b) => level[a] - level[b]);
    for (const id of shallowestFirst) {
        const carried = support[id] === undefined ? NONE : turns[support[id]] ?? NONE;
        let mine = NONE;
        if (support[id] !== undefined) {
            const contact = moved(carried, pivot[id]);
            const out = sub(moved(carried, solids[id].position), contact);
            const length = Math.hypot(out.x, out.y, out.z);
            const across = Math.hypot(out.x, out.z);
            const left = length < 1e-6 ? 0 : Math.acos(Math.max(-1, Math.min(1, -out.y / length)));
            tip[id] = across < 1e-9 ? 0 : Math.min(left, wanted[id]);
            // The turn that swings `out` towards straight down: about out x down.
            if (tip[id] > 0)
                mine = turnAbout(contact, { x: out.z, y: 0, z: -out.x }, tip[id]);
        }
        turns[id] = compose(mine, carried);
    }
    const placements = {};
    for (const id of ids) {
        const solid = solids[id];
        const turn = turns[id] ?? NONE;
        placements[id] = {
            position: add((0, turns_1.rotateVec)(turn.rotation, solid.position), turn.offset),
            rotation: (0, turns_1.quatMultiply)(turn.rotation, solid.rotation),
        };
    }
    // Each shape's whole turn - its own tip and everything it was carried by - is what the reader sees it turn by.
    let share = 0;
    for (const id of Object.keys(turns))
        share = Math.max(share, turnAngle(turns[id].rotation) / (Math.PI / 2));
    const measured = { placements, support, own, tip, share: Math.min(1, share) };
    MEASURED.set(figure, measured);
    return measured;
}
/** Where a shape is drawn: tipped by sag when it is shown, as built when it is hidden. */
function drawnPlacement(figure, shapeId) {
    return sagOf(figure).placements[shapeId];
}
