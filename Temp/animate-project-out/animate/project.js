"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PIXEL_FRAMES = exports.PIXEL_FPS = exports.MAX_ONION = exports.DEFAULT_FRAMES = exports.DEFAULT_FPS = exports.DEFAULT_HEIGHT = exports.DEFAULT_WIDTH = void 0;
exports.falloff = falloff;
exports.newId = newId;
exports.blankNode = blankNode;
exports.createProject = createProject;
exports.createPixelProject = createPixelProject;
exports.findNode = findNode;
exports.celAt = celAt;
exports.lastFrameOf = lastFrameOf;
exports.blankDrawing = blankDrawing;
exports.addDrawing = addDrawing;
exports.setExposure = setExposure;
exports.setHolds = setHolds;
exports.setCelMark = setCelMark;
exports.insertFrames = insertFrames;
exports.removeFrames = removeFrames;
exports.deleteCel = deleteCel;
exports.moveCel = moveCel;
exports.placeCel = placeCel;
exports.copyDrawing = copyDrawing;
exports.addOp = addOp;
exports.setOps = setOps;
exports.unusedDrawings = unusedDrawings;
exports.onionNeighbours = onionNeighbours;
exports.neighbourFrame = neighbourFrame;
exports.playRange = playRange;
exports.frameAtTick = frameAtTick;
exports.blockOf = blockOf;
exports.depthOf = depthOf;
exports.visibleRows = visibleRows;
exports.addNode = addNode;
exports.updateNode = updateNode;
exports.deleteNode = deleteNode;
exports.isInside = isInside;
exports.moveNode = moveNode;
exports.nudgeNode = nudgeNode;
exports.isShown = isShown;
exports.isLocked = isLocked;
exports.firstLayer = firstLayer;
exports.readProject = readProject;
/**
 * Everything that changes a project's timeline and layers, as pure functions: a project goes in, a new one comes out, and the old one
 * is untouched, so undo can keep it. `Temp/check-animate-project.cjs` drives these without a browser.
 */
const colours_1 = require("./colours");
const tags_1 = require("./tags");
exports.DEFAULT_WIDTH = 1920;
exports.DEFAULT_HEIGHT = 1080;
exports.DEFAULT_FPS = 24;
exports.DEFAULT_FRAMES = 48;
exports.MAX_ONION = 8;
/** Opacity falling off with distance: the nearest neighbour strongest. */
function falloff(nearest = 0.5, step = 0.7) {
    return Array.from({ length: exports.MAX_ONION }, (_, i) => Math.round(nearest * step ** i * 100) / 100);
}
function onionSide(count, colour) {
    return { count, colour, opacities: falloff() };
}
function newId(project, prefix) {
    return [{ ...project, nextId: project.nextId + 1 }, `${prefix}_${project.nextId}`];
}
function blankNode(id, kind, name, parent = null) {
    return {
        id,
        kind,
        parent,
        name,
        visible: true,
        locked: false,
        solo: false,
        opacity: 1,
        blend: 'normal',
        label: null,
        tagId: null,
        collapsed: false,
        cels: [],
        planeHidden: { line: false, colour: false },
        planeLocked: { line: false, colour: false },
    };
}
function createProject(id, name = 'UNTITLED', width = exports.DEFAULT_WIDTH, height = exports.DEFAULT_HEIGHT, fps = exports.DEFAULT_FPS) {
    return {
        format: 1,
        id,
        name,
        width,
        height,
        fps,
        background: colours_1.DEFAULT_BACKGROUND,
        safeArea: false,
        frames: exports.DEFAULT_FRAMES,
        range: null,
        playMode: 'loop',
        nodes: [blankNode('n_1', 'layer', 'LAYER 1')],
        drawings: {},
        tags: (0, tags_1.builtinTags)(),
        palette: colours_1.DEFAULT_PALETTE,
        onion: {
            on: false,
            prev: onionSide(2, colours_1.ONION_PREV),
            next: onionSide(2, colours_1.ONION_NEXT),
            mode: 'tint',
            keysOnly: false,
            includeCurrent: false,
        },
        audio: null,
        nextId: 2,
    };
}
/** A new pixel project's frame speed and length (SPEC-pixel-mode.md, settled: 12 frames a second). */
exports.PIXEL_FPS = 12;
exports.PIXEL_FRAMES = 12;
/**
 * A PIXEL project (SPEC-pixel-mode.md): small, whole pixels, a see-through sheet (the stage shows a checkerboard behind it), and a slot
 * to save under when it was made for one.
 */
function createPixelProject(id, name, width, height, slot = null) {
    return { ...createProject(id, name, width, height, exports.PIXEL_FPS), frames: exports.PIXEL_FRAMES, pixel: { tileGrid: 0, slot } };
}
// ── finding ──────────────────────────────────────────────────────────────────────────────
function findNode(project, id) {
    return project.nodes.find((node) => node.id === id) ?? null;
}
/** The cel exposed on this frame, or null when the frame is empty on this layer. */
function celAt(node, frame) {
    for (const cel of node.cels) {
        if (cel.frame <= frame && frame < cel.frame + cel.length)
            return cel;
        if (cel.frame > frame)
            return null;
    }
    return null;
}
function lastFrameOf(project) {
    let last = 0;
    for (const node of project.nodes) {
        const cel = node.cels[node.cels.length - 1];
        if (cel !== undefined)
            last = Math.max(last, cel.frame + cel.length);
    }
    return last;
}
function withNode(project, id, change) {
    return { ...project, nodes: project.nodes.map((node) => (node.id === id ? change(node) : node)) };
}
/** A project's length grows to hold what is on it, and never shrinks by itself. */
function fit(project) {
    const last = lastFrameOf(project);
    return last > project.frames ? { ...project, frames: last } : project;
}
function sorted(cels) {
    return [...cels].sort((a, b) => a.frame - b.frame);
}
// ── drawings and cels ────────────────────────────────────────────────────────────────────
function blankDrawing(id) {
    return { id, planes: { line: [], colour: [] } };
}
/**
 * A new drawing on this frame. Inside a held cel it cuts the hold there, which is how a drawing is added between two others; on an empty
 * frame it runs for `length` frames, or up to the next cel if that is sooner.
 */
function addDrawing(project, layerId, frame, length = 1, mark = 'key') {
    const node = findNode(project, layerId);
    if (node === null || node.kind !== 'layer')
        throw new Error('not a layer');
    const [p1, celId] = newId(project, 'c');
    const [p2, drawingId] = newId(p1, 'd');
    const holding = celAt(node, frame);
    let cels = node.cels;
    let runs = length;
    if (holding !== null && holding.frame === frame) {
        // Already a cel starting here: the new one takes its place in the row, and the old drawing is dropped from it.
        runs = holding.length;
        cels = cels.filter((cel) => cel.id !== holding.id);
    }
    else if (holding !== null) {
        runs = holding.frame + holding.length - frame;
        cels = cels.map((cel) => (cel.id === holding.id ? { ...cel, length: frame - cel.frame } : cel));
    }
    else {
        const next = cels.find((cel) => cel.frame > frame);
        if (next !== undefined)
            runs = Math.min(length, next.frame - frame);
    }
    const cel = { id: celId, frame, length: runs, drawingId, mark };
    const updated = withNode(p2, layerId, (n) => ({ ...n, cels: sorted([...cels, cel]) }));
    return { project: fit({ ...updated, drawings: { ...updated.drawings, [drawingId]: blankDrawing(drawingId) } }), cel };
}
/**
 * Drag a drawing's end: `length` is held at 1 or more and stops at the next cel, unless `push` moves everything after it along, as
 * extending an exposure on a real sheet does.
 */
function setExposure(project, layerId, celId, length, push = false) {
    const node = findNode(project, layerId);
    const cel = node?.cels.find((c) => c.id === celId);
    if (node == null || cel === undefined)
        return project;
    const wanted = Math.max(1, Math.round(length));
    const delta = wanted - cel.length;
    if (delta === 0)
        return project;
    const next = node.cels.find((c) => c.frame > cel.frame);
    if (push) {
        return fit(withNode(project, layerId, (n) => ({
            ...n,
            cels: n.cels.map((c) => {
                if (c.id === celId)
                    return { ...c, length: wanted };
                return c.frame > cel.frame ? { ...c, frame: c.frame + delta } : c;
            }),
        })));
    }
    const room = next !== undefined ? next.frame - cel.frame : Number.POSITIVE_INFINITY;
    const capped = Math.min(wanted, room);
    return fit(withNode(project, layerId, (n) => ({ ...n, cels: n.cels.map((c) => (c.id === celId ? { ...c, length: capped } : c)) })));
}
/** Every cel on the layer on 1s, 2s or 3s: each drawing exposed that many frames, one after the other. */
function setHolds(project, layerId, hold) {
    const node = findNode(project, layerId);
    if (node === null || node.cels.length === 0)
        return project;
    const step = Math.max(1, Math.round(hold));
    let frame = node.cels[0].frame;
    const cels = node.cels.map((cel) => {
        const moved = { ...cel, frame, length: step };
        frame += step;
        return moved;
    });
    return fit(withNode(project, layerId, (n) => ({ ...n, cels })));
}
function setCelMark(project, layerId, celId, mark) {
    return withNode(project, layerId, (n) => ({ ...n, cels: n.cels.map((c) => (c.id === celId ? { ...c, mark } : c)) }));
}
/** Empty frames pushed in at `frame`: everything from there on moves along; a hold across the spot gets longer. */
function insertFrames(project, layerId, frame, count = 1) {
    return fit(withNode(project, layerId, (n) => ({
        ...n,
        cels: n.cels.map((c) => {
            if (c.frame >= frame)
                return { ...c, frame: c.frame + count };
            return c.frame + c.length > frame ? { ...c, length: c.length + count } : c;
        }),
    })));
}
/** Frames taken out at `frame`: what is after moves back; a hold across the spot gets shorter, and a cel left with none is gone. */
function removeFrames(project, layerId, frame, count = 1) {
    return withNode(project, layerId, (n) => {
        const cels = [];
        for (const c of n.cels) {
            const end = c.frame + c.length;
            const gone = Math.max(0, Math.min(end, frame + count) - Math.max(c.frame, frame));
            const length = c.length - gone;
            if (length <= 0)
                continue;
            cels.push({ ...c, length, frame: c.frame >= frame + count ? c.frame - count : Math.min(c.frame, frame) });
        }
        return { ...n, cels };
    });
}
function deleteCel(project, layerId, celId) {
    return withNode(project, layerId, (n) => ({ ...n, cels: n.cels.filter((c) => c.id !== celId) }));
}
/** Move a cel to another start frame, stopped short of its neighbours. */
function moveCel(project, layerId, celId, frame) {
    const node = findNode(project, layerId);
    const cel = node?.cels.find((c) => c.id === celId);
    if (node == null || cel === undefined)
        return project;
    const before = [...node.cels].reverse().find((c) => c.frame < cel.frame);
    const after = node.cels.find((c) => c.frame > cel.frame);
    let target = Math.max(0, Math.round(frame));
    if (before !== undefined)
        target = Math.max(target, before.frame + before.length);
    if (after !== undefined)
        target = Math.min(target, after.frame - cel.length);
    if (target < 0)
        return project;
    return fit(withNode(project, layerId, (n) => ({ ...n, cels: n.cels.map((c) => (c.id === celId ? { ...c, frame: target } : c)) })));
}
/**
 * The same drawing exposed again on another layer or frame: a paste. A drawing reused like this is one drawing, so a stroke on either
 * shows on both (`copyDrawing` makes a separate one). Whatever already starts in the way is shortened or replaced.
 */
function placeCel(project, layerId, frame, drawingId, length, mark = 'key') {
    const node = findNode(project, layerId);
    if (node === null || node.kind !== 'layer')
        return project;
    const [p1, celId] = newId(project, 'c');
    const end = frame + length;
    const cels = [];
    for (const c of node.cels) {
        const cEnd = c.frame + c.length;
        if (cEnd <= frame || c.frame >= end) {
            cels.push(c);
        }
        else if (c.frame < frame) {
            cels.push({ ...c, length: frame - c.frame });
            if (cEnd > end)
                cels.push({ ...c, id: `${c.id}x${p1.nextId}`, frame: end, length: cEnd - end });
        }
        else if (cEnd > end) {
            cels.push({ ...c, frame: end, length: cEnd - end });
        }
    }
    cels.push({ id: celId, frame, length, drawingId, mark });
    return fit(withNode(p1, layerId, (n) => ({ ...n, cels: sorted(cels) })));
}
/** A separate copy of a drawing's operations under a new id. The caller copies the pictures. */
function copyDrawing(project, drawingId) {
    const source = project.drawings[drawingId];
    const [p1, id] = newId(project, 'd');
    const copy = source === undefined ? blankDrawing(id) : { id, planes: { line: source.planes.line, colour: source.planes.colour } };
    return { project: { ...p1, drawings: { ...p1.drawings, [id]: copy } }, drawingId: id };
}
function addOp(project, drawingId, plane, op) {
    const drawing = project.drawings[drawingId];
    if (drawing === undefined)
        return project;
    return {
        ...project,
        drawings: { ...project.drawings, [drawingId]: { ...drawing, planes: { ...drawing.planes, [plane]: [...drawing.planes[plane], op] } } },
    };
}
function setOps(project, drawingId, plane, ops) {
    const drawing = project.drawings[drawingId];
    if (drawing === undefined)
        return project;
    return { ...project, drawings: { ...project.drawings, [drawingId]: { ...drawing, planes: { ...drawing.planes, [plane]: ops } } } };
}
/** The drawing ids no cel on any layer exposes any more. Undo may still bring them back, so they go only when a project is saved. */
function unusedDrawings(project) {
    const used = new Set();
    for (const node of project.nodes)
        for (const cel of node.cels)
            used.add(cel.drawingId);
    return Object.keys(project.drawings).filter((id) => !used.has(id));
}
// ── the next and previous drawing ────────────────────────────────────────────────────────
/** The neighbouring cels the onion shows: up to `count`, nearest first, keys only if asked. */
function onionNeighbours(node, frame, direction, count, keysOnly) {
    const out = [];
    const here = celAt(node, frame);
    const list = direction === 1 ? node.cels : [...node.cels].reverse();
    let distance = 0;
    for (const cel of list) {
        if (here !== null && cel.id === here.id)
            continue;
        const isAhead = direction === 1 ? cel.frame > frame : cel.frame + cel.length <= frame;
        if (!isAhead)
            continue;
        if (keysOnly && cel.mark !== 'key')
            continue;
        distance += 1;
        out.push({ cel, distance });
        if (distance >= count)
            break;
    }
    return out;
}
/** The start of the next or previous cel on a layer, for stepping drawing by drawing. */
function neighbourFrame(node, frame, direction) {
    if (direction === 1) {
        const next = node.cels.find((c) => c.frame > frame);
        return next === undefined ? null : next.frame;
    }
    const here = celAt(node, frame);
    if (here !== null && here.frame < frame)
        return here.frame;
    const prev = [...node.cels].reverse().find((c) => c.frame < frame);
    return prev === undefined ? null : prev.frame;
}
// ── playback ─────────────────────────────────────────────────────────────────────────────
/** The range playback runs over, clamped to the shot. */
function playRange(project) {
    const last = Math.max(0, project.frames - 1);
    if (project.range === null)
        return { start: 0, end: last };
    const start = Math.min(Math.max(0, project.range.in), last);
    return { start, end: Math.max(start, Math.min(project.range.out, last)) };
}
/**
 * Which frame is on screen after `tick` frames of playing. Pure, so loop and ping-pong can be proved without a clock: `null` when a
 * once-through has finished.
 */
function frameAtTick(tick, start, end, mode) {
    const span = end - start + 1;
    if (mode === 'once')
        return tick < span ? start + tick : null;
    if (mode === 'loop' || span === 1)
        return start + (tick % span);
    const period = 2 * (span - 1);
    const at = tick % period;
    return start + (at < span ? at : period - at);
}
// ── layers and folders (a flat list, top first; a folder's rows follow it) ────────────────
/** A row and everything under it, as indices from its own position: what moves together. */
function blockOf(project, id) {
    const start = project.nodes.findIndex((n) => n.id === id);
    if (start < 0)
        return [];
    const block = [project.nodes[start]];
    const inside = new Set([id]);
    for (let i = start + 1; i < project.nodes.length; i += 1) {
        const node = project.nodes[i];
        if (node.parent === null || !inside.has(node.parent))
            break;
        block.push(node);
        inside.add(node.id);
    }
    return block;
}
function depthOf(project, node) {
    let depth = 0;
    let at = node.parent;
    while (at !== null) {
        depth += 1;
        at = findNode(project, at)?.parent ?? null;
    }
    return depth;
}
/** The rows to show: a collapsed folder hides what is under it. */
function visibleRows(project) {
    const out = [];
    const hidden = new Set();
    for (const node of project.nodes) {
        if (node.parent !== null && hidden.has(node.parent)) {
            hidden.add(node.id);
            continue;
        }
        out.push(node);
        if (node.kind === 'folder' && node.collapsed)
            hidden.add(node.id);
    }
    return out;
}
function addNode(project, kind, aboveId, name) {
    const [p1, id] = newId(project, 'n');
    const above = aboveId === null ? null : findNode(p1, aboveId);
    const count = p1.nodes.filter((n) => n.kind === kind).length + 1;
    // Next to the row it was asked for, in the same folder; a folder asked for takes it inside.
    const parent = above === null ? null : above.kind === 'folder' ? above.id : above.parent;
    const node = blankNode(id, kind, name ?? (kind === 'folder' ? `FOLDER ${count}` : `LAYER ${count}`), parent);
    const nodes = [...p1.nodes];
    const at = above === null ? 0 : above.kind === 'folder' ? nodes.indexOf(above) + 1 : nodes.indexOf(above);
    nodes.splice(at, 0, node);
    return { project: { ...p1, nodes }, id };
}
function updateNode(project, id, change) {
    return withNode(project, id, (n) => ({ ...n, ...change }));
}
/** A row, and a folder's rows with it, removed. The last layer always stays. */
function deleteNode(project, id) {
    const gone = new Set(blockOf(project, id).map((n) => n.id));
    const nodes = project.nodes.filter((n) => !gone.has(n.id));
    if (!nodes.some((n) => n.kind === 'layer'))
        return project;
    return { ...project, nodes };
}
/** Is `id` the folder itself, or inside it? A folder cannot be moved into itself. */
function isInside(project, id, folderId) {
    let at = id;
    while (at !== null) {
        if (at === folderId)
            return true;
        at = findNode(project, at)?.parent ?? null;
    }
    return false;
}
/**
 * Move a row (and what is under it) to just above `beforeId`, or to the bottom of the list when null, into `parent`. Refused when that
 * would put a folder inside itself; the folder-follows-its-rows rule holds afterwards.
 */
function moveNode(project, id, beforeId, parent) {
    if (parent !== null && isInside(project, parent, id))
        return project;
    const block = blockOf(project, id);
    if (block.length === 0)
        return project;
    const inBlock = new Set(block.map((n) => n.id));
    if (beforeId !== null && inBlock.has(beforeId))
        return project;
    const rest = project.nodes.filter((n) => !inBlock.has(n.id));
    const moved = block.map((n) => (n.id === id ? { ...n, parent } : n));
    let at = beforeId === null ? rest.length : rest.findIndex((n) => n.id === beforeId);
    if (at < 0)
        at = rest.length;
    if (beforeId === null && parent !== null) {
        // The bottom of a folder: after its last row.
        const folderAt = rest.findIndex((n) => n.id === parent);
        if (folderAt >= 0) {
            const folderBlock = blockOf({ ...project, nodes: rest }, parent);
            at = folderAt + folderBlock.length;
        }
    }
    const nodes = [...rest.slice(0, at), ...moved, ...rest.slice(at)];
    return { ...project, nodes };
}
/** One step up or down among the rows beside it, for the keyboard. */
function nudgeNode(project, id, direction) {
    const node = findNode(project, id);
    if (node === null)
        return project;
    const siblings = project.nodes.filter((n) => n.parent === node.parent);
    const at = siblings.findIndex((n) => n.id === id);
    if (direction === -1) {
        const before = siblings[at - 1];
        return before === undefined ? project : moveNode(project, id, before.id, node.parent);
    }
    const after = siblings[at + 1];
    if (after === undefined)
        return project;
    const afterBlock = blockOf(project, after.id);
    const beyond = project.nodes[project.nodes.indexOf(afterBlock[afterBlock.length - 1]) + 1];
    const insideSameParent = beyond !== undefined && beyond.parent === node.parent;
    return moveNode(project, id, insideSameParent ? beyond.id : null, node.parent);
}
/** Is this row drawn at all, counting its folders being hidden and anything being soloed? */
function isShown(project, node) {
    let at = node;
    while (at !== null) {
        if (!at.visible)
            return false;
        at = at.parent === null ? null : findNode(project, at.parent);
    }
    const anySolo = project.nodes.some((n) => n.solo);
    if (!anySolo)
        return true;
    at = node;
    while (at !== null) {
        if (at.solo)
            return true;
        at = at.parent === null ? null : findNode(project, at.parent);
    }
    return false;
}
function isLocked(project, node) {
    let at = node;
    while (at !== null) {
        if (at.locked)
            return true;
        at = at.parent === null ? null : findNode(project, at.parent);
    }
    return false;
}
/** The first drawable layer in the list. */
function firstLayer(project) {
    return project.nodes.find((n) => n.kind === 'layer') ?? null;
}
/** A project read from a file or storage: refuse what isn't one, and fill what an older version left out. */
function readProject(raw) {
    if (typeof raw !== 'object' || raw === null)
        return null;
    const p = raw;
    if (p.format !== 1 || typeof p.id !== 'string' || !Array.isArray(p.nodes) || typeof p.width !== 'number' || typeof p.height !== 'number')
        return null;
    if (!p.nodes.some((n) => n.kind === 'layer'))
        return null;
    const base = createProject(p.id, p.name, p.width, p.height, p.fps);
    return { ...base, ...p, tags: p.tags ?? base.tags, palette: p.palette ?? base.palette, onion: { ...base.onion, ...p.onion }, drawings: p.drawings ?? {} };
}
