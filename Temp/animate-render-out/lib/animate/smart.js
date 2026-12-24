"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.regionSources = regionSources;
exports.toggleSmarts = toggleSmarts;
exports.makeSmart = makeSmart;
exports.carryForward = carryForward;
exports.installSmarts = installSmarts;
/**
 * Smart Figure: colour under line art, without leaks (the plan's pipeline). The region worker reads the lines whenever they change; a colour
 * stroke is held to the area its first point lands in, tucked under the line, and remembers that it was. Change the lines later and smart strokes
 * are laid down again to the new areas; raw strokes stay exactly as drawn.
 */
const actions_1 = require("./actions");
const brushes_1 = require("./brushes");
const colours_1 = require("./colours");
const engine_1 = require("./engine");
const history_1 = require("./history");
const paint_1 = require("./paint");
const planes_1 = require("./planes");
const pointer_1 = require("./pointer");
const project_1 = require("./project");
const regions_core_1 = require("./regions-core");
const selection_1 = require("./selection");
const store_1 = require("./store");
const tags_1 = require("./tags");
const workers_1 = require("./workers");
const MAPS_KEPT = 8;
const MASKS_KEPT = 16;
const maps = [];
const masks = new Map();
const waiting = new Map();
const pendingJobs = new Map();
let worker = null;
let nextJob = 1;
/** What a re-laying pass reads from. */
let replayMap = null;
let replayBelow = null;
/** The drawing each region map was last laid to, so a change of lines is noticed. */
const laidWith = new Map();
/** Drawings re-laid since their undo patches were made: an undo there has to re-lay too. */
const relaid = new Set();
/** Re-lays that came while a stroke or an undo was under way, to run as soon as it's done. */
const relaysWaiting = new Map();
function regionWorker() {
    if (worker !== null)
        return worker;
    worker = (0, workers_1.startWorker)('regions');
    if (worker !== null) {
        worker.onmessage = (event) => {
            const job = pendingJobs.get(event.data.id);
            pendingJobs.delete(event.data.id);
            if (job === undefined)
                return;
            const map = event.data.map ?? null;
            if (map !== null)
                remember(job.key, map);
            for (const told of waiting.get(job.key) ?? [])
                told(map);
            waiting.delete(job.key);
            if (map !== null)
                afterMap(job, map);
        };
        worker.onerror = () => {
            for (const list of waiting.values())
                for (const told of list)
                    told(null);
            waiting.clear();
            pendingJobs.clear();
            worker?.terminate();
            worker = null;
        };
    }
    return worker;
}
function remember(key, map) {
    maps.push({ key, map });
    while (maps.length > MAPS_KEPT) {
        const gone = maps.shift();
        if (gone === undefined)
            break;
        for (const mask of masks.keys())
            if (mask.startsWith(`${gone.key}#`))
                masks.delete(mask);
    }
}
function celFor(project, node, frame) {
    return (0, tags_1.tagBehaviours)(project, node)?.holdWholeShot === true ? (node.cels[0] ?? null) : (0, project_1.celAt)(node, frame);
}
/**
 * Which planes' pixels bound this layer's fills on this frame. A Figure's own lines; another layer's own pixels; a Shade reads the Figure
 * under it. Any layer marked as a fill reference adds its lines to all of those, and one marked Ignored never does.
 */
function regionSources(project, node, frame) {
    const keys = [];
    const add = (other) => {
        const cel = celFor(project, other, frame);
        if (cel !== null)
            keys.push((0, planes_1.planeKey)(cel.drawingId, 'line'));
    };
    const behaviours = (0, tags_1.tagBehaviours)(project, node);
    const figure = (0, tags_1.isFigure)(project, node);
    // A layer that keeps inside someone else's lines doesn't read its own pixels: its own strokes aren't walls for it.
    if (figure || (behaviours?.ignoredByFills !== true && behaviours?.stayInsideLines !== true))
        add(node);
    if (behaviours?.stayInsideLines === true && !figure) {
        const at = project.nodes.indexOf(node);
        const below = project.nodes.slice(at + 1).find((other) => other.kind === 'layer' && (0, tags_1.isFigure)(project, other));
        if (below !== undefined)
            add(below);
    }
    for (const other of project.nodes) {
        if (other.id === node.id || other.kind !== 'layer')
            continue;
        const tag = (0, tags_1.tagBehaviours)(project, other);
        if (tag?.isFillReference === true && tag.ignoredByFills !== true && (0, project_1.isShown)(project, other))
            add(other);
    }
    return [...new Set(keys)];
}
function gapFor(project, node, smartOn) {
    const live = (0, tags_1.liveBehaviours)(project, node, smartOn);
    return live?.closeGaps.on === true ? live.closeGaps.maxGapPx : 0;
}
function mapKeyFor(project, node, frame, gap) {
    const engine = (0, engine_1.getEngine)();
    const sources = regionSources(project, node, frame);
    const parts = sources.filter((key) => {
        const [drawingId, plane] = key.split('.');
        return (project.drawings[drawingId]?.planes[plane].length ?? 0) > 0;
    });
    const linesKey = parts.map((key) => `${key}@${engine.planes.version(key)}`).join(',');
    return { key: `${project.id}|${gap}|${linesKey}`, linesKey, sources: parts };
}
/** The map for here and now, if it's ready. */
function readyMap(node) {
    const state = store_1.useStudio.getState();
    const { key } = mapKeyFor(state.project, node, state.frame, gapFor(state.project, node, state.smartOn));
    return maps.find((entry) => entry.key === key) ?? null;
}
/**
 * Read the lines for this layer and frame, unless they've been read already. The answer arrives when it arrives. The key is settled here, before
 * any waiting, so an answer can never be filed under the frame the person has since moved to.
 */
function readMap(node, frame, gap) {
    const { project } = store_1.useStudio.getState();
    const { key, linesKey, sources } = mapKeyFor(project, node, frame, gap);
    const found = maps.find((entry) => entry.key === key);
    if (found !== undefined)
        return Promise.resolve(found);
    return new Promise((resolve) => {
        const list = waiting.get(key);
        if (list !== undefined) {
            list.push(resolve);
            return;
        }
        waiting.set(key, [resolve]);
        const w = regionWorker();
        if (w === null) {
            waiting.delete(key);
            resolve(null);
            return;
        }
        const engine = (0, engine_1.getEngine)();
        const cel = celFor(project, node, frame);
        const id = nextJob;
        nextJob += 1;
        pendingJobs.set(id, {
            key,
            linesKey,
            drawingId: cel?.drawingId ?? null,
            projectId: project.id,
            gap,
            smartGap: gapFor(project, node, true),
            plane: (0, tags_1.isFigure)(project, node) ? 'colour' : 'line',
        });
        void (async () => {
            const pictures = [];
            try {
                for (const source of sources)
                    pictures.push(await createImageBitmap(await engine.planes.open(source)));
                w.postMessage({ id, width: project.width, height: project.height, maxGap: gap, pictures }, pictures);
            }
            catch {
                // Nothing could be read. Whoever was waiting hears so, or a stroke waiting on this would never land.
                for (const picture of pictures)
                    picture.close();
                pendingJobs.delete(id);
                for (const told of waiting.get(key) ?? [])
                    told(null);
                waiting.delete(key);
            }
        })();
    }).then((map) => (map === null ? null : { key, map }));
}
function labelAt(map, x, y) {
    const px = Math.max(0, Math.min(map.width - 1, Math.round(x)));
    const py = Math.max(0, Math.min(map.height - 1, Math.round(y)));
    return map.labels[py * map.width + px];
}
function maskOf(mapKey, map, region, tuck) {
    const key = `${mapKey}#${region}#${tuck ? 1 : 0}`;
    const cached = masks.get(key);
    if (cached !== undefined) {
        masks.delete(key);
        masks.set(key, cached);
        return cached;
    }
    const pixels = (0, regions_core_1.regionMaskPixels)(map, region, tuck);
    if (pixels === null)
        return null;
    const canvas = new OffscreenCanvas(pixels.w, pixels.h);
    canvas.getContext('2d')?.putImageData(new ImageData(pixels.rgba, pixels.w, pixels.h), 0, 0);
    const mask = { canvas, x: pixels.x, y: pixels.y };
    masks.set(key, mask);
    if (masks.size > MASKS_KEPT) {
        const oldest = masks.keys().next().value;
        if (oldest !== undefined)
            masks.delete(oldest);
    }
    return mask;
}
// ── what strokes are held to ─────────────────────────────────────────────────────────────
/** A stroke, its smarts and its layer: is it one that keeps inside the lines? */
function clipsStroke(stroke, figure) {
    return stroke.smartAtDrawTime.includes('stayInsideLines') && !(figure && stroke.plane === 'line');
}
function maskForStroke(stroke, entry, x, y) {
    const region = labelAt(entry.map, x, y);
    stroke.regionId = region;
    return maskOf(entry.key, entry.map, region, stroke.smartAtDrawTime.includes('tuckUnder'));
}
/** The layer this one sits on: the next drawable row down that's showing. */
function layerBelow(project, node) {
    const at = project.nodes.findIndex((n) => n.id === node.id);
    return project.nodes.slice(at + 1).find((n) => n.kind === 'layer' && (0, project_1.isShown)(project, n)) ?? null;
}
/** Everything the layer below has on this frame, as a mask. Null when nothing there is drawn yet: nothing can land. */
async function belowMask(project, node, frame) {
    const below = layerBelow(project, node);
    if (below === null)
        return null;
    const cel = celFor(project, below, frame);
    if (cel === null)
        return null;
    const engine = (0, engine_1.getEngine)();
    const out = new OffscreenCanvas(project.width, project.height);
    const ctx = out.getContext('2d');
    if (ctx === null)
        return null;
    for (const plane of ['colour', 'line']) {
        if ((project.drawings[cel.drawingId]?.planes[plane].length ?? 0) > 0)
            ctx.drawImage(await engine.planes.open((0, planes_1.planeKey)(cel.drawingId, plane)), 0, 0);
    }
    return out;
}
/** A stroke's mask cut down to the layer below. With no region mask, it's the layer below alone. */
function cutToBelow(mask, below) {
    const out = new OffscreenCanvas(below?.width ?? 1, below?.height ?? 1);
    const ctx = out.getContext('2d');
    if (ctx !== null && below !== null) {
        if (mask === null) {
            ctx.drawImage(below, 0, 0);
        }
        else {
            ctx.drawImage(mask.canvas, mask.x, mask.y);
            ctx.globalCompositeOperation = 'destination-in';
            ctx.drawImage(below, 0, 0);
        }
    }
    return { canvas: out, x: 0, y: 0 };
}
/** A re-lay's mask for an operation: where it's seeded, on the map being laid to, and cut to the layer below if it remembers that. */
function replayMask(op) {
    if (replayMap === null)
        return null;
    if (op.kind !== 'stroke' && op.kind !== 'fill')
        return null;
    const [x, y] = op.kind === 'stroke' ? op.points[0] : op.seed;
    const inside = op.smartAtDrawTime.includes('stayInsideLines') ? maskOf(replayMap.key, replayMap.map, labelAt(replayMap.map, x, y), op.smartAtDrawTime.includes('tuckUnder')) : null;
    if (op.smartAtDrawTime.includes('clipToLayerBelow') && replayBelow !== null)
        return cutToBelow(inside, replayBelow);
    return inside;
}
/** A raw fill keeps the exact shape it filled: smarts off means it never moves. */
function runsMask(runs) {
    if (runs.length < 3)
        return null;
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (let i = 0; i < runs.length; i += 3) {
        minY = Math.min(minY, runs[i]);
        maxY = Math.max(maxY, runs[i]);
        minX = Math.min(minX, runs[i + 1]);
        maxX = Math.max(maxX, runs[i + 2]);
    }
    const canvas = new OffscreenCanvas(maxX - minX + 1, maxY - minY + 1);
    const ctx = canvas.getContext('2d');
    if (ctx === null)
        return null;
    ctx.fillStyle = '#000000';
    for (let i = 0; i < runs.length; i += 3)
        ctx.fillRect(runs[i + 1] - minX, runs[i] - minY, runs[i + 2] - runs[i + 1] + 1, 1);
    return { canvas, x: minX, y: minY };
}
function runsOfRegion(map, region) {
    const runs = [];
    const pixels = (0, regions_core_1.regionMaskPixels)(map, region, false);
    if (pixels === null)
        return runs;
    for (let y = 0; y < pixels.h; y += 1) {
        let start = -1;
        for (let x = 0; x <= pixels.w; x += 1) {
            const on = x < pixels.w && pixels.rgba[(y * pixels.w + x) * 4 + 3] !== 0;
            if (on && start < 0)
                start = x;
            if (!on && start >= 0) {
                runs.push(pixels.y + y, pixels.x + start, pixels.x + x - 1);
                start = -1;
            }
        }
    }
    return runs;
}
function paintFillOp(ctx, op) {
    const mask = op.runs !== undefined ? runsMask(op.runs) : replayMask(op);
    if (mask !== null)
        (0, paint_1.paintMaskFill)(ctx, op.colour, mask, op.clear === true);
}
function layerSmartOps(ops) {
    return ops !== undefined && ops.some((op) => (op.kind === 'stroke' || op.kind === 'fill') && op.smartAtDrawTime.includes('stayInsideLines'));
}
/**
 * Lay a drawing's plane down again from what it remembers, to the current lines. Raw strokes land exactly as they did. While a stroke or an undo
 * is under way it waits: both are about to change this same plane and its data, and the two have to go on agreeing.
 */
async function relay(drawingId, plane, entry) {
    const engine = (0, engine_1.getEngine)();
    const swap = engine.swapCount;
    const key = (0, planes_1.planeKey)(drawingId, plane);
    if (!layerSmartOps(engine.project.drawings[drawingId]?.planes[plane]))
        return;
    const target = await engine.planes.open(key);
    if (swap !== engine.swapCount)
        return;
    if (engine.isBusy()) {
        relaysWaiting.set(drawingId, { plane, entry });
        return;
    }
    // Read now, after the wait: a stroke may have landed during it.
    const ops = engine.project.drawings[drawingId]?.planes[plane];
    if (ops === undefined)
        return;
    const fresh = new OffscreenCanvas(target.width, target.height);
    replayMap = entry;
    // Clip to Layer Below is judged against the layer below as it is now.
    const owner = engine.project.nodes.find((node) => node.cels.some((cel) => cel.drawingId === drawingId));
    const ownerCel = owner?.cels.find((cel) => cel.drawingId === drawingId);
    replayBelow = owner !== undefined && ownerCel !== undefined && ops.some((op) => (op.kind === 'stroke' || op.kind === 'fill') && op.smartAtDrawTime.includes('clipToLayerBelow')) ? await belowMask(engine.project, owner, ownerCel.frame) : null;
    if (swap !== engine.swapCount || engine.isBusy()) {
        replayBelow = null;
        return;
    }
    engine.replayOps(fresh, engine.project.drawings[drawingId]?.planes[plane] ?? ops);
    replayMap = null;
    replayBelow = null;
    (0, history_1.restoreRect)(target, { x: 0, y: 0, w: target.width, h: target.height }, fresh);
    engine.planes.markDirty(key);
    relaid.add(drawingId);
    engine.invalidate();
}
function flushRelays() {
    if ((0, engine_1.getEngine)().isBusy())
        return;
    const list = [...relaysWaiting.entries()];
    relaysWaiting.clear();
    for (const [drawingId, { plane, entry }] of list)
        void relay(drawingId, plane, entry);
}
function afterMap(job, map) {
    const engine = (0, engine_1.getEngine)();
    // A late answer for a project that has since been left.
    if (job.projectId !== engine.project.id)
        return;
    if (job.drawingId !== null && job.gap === job.smartGap) {
        const before = laidWith.get(job.drawingId);
        laidWith.set(job.drawingId, job.linesKey);
        // A first reading just learns the lines; the picture already matches them. Only a change of lines moves smart colour.
        if (before !== undefined && before !== job.linesKey)
            void relay(job.drawingId, job.plane, { key: job.key, map });
    }
    engine.paintUi();
}
/** Keep the current layer's reading fresh whenever what it reads could have changed: at the gap in force, and at its smart gap, which is what moves colour. */
function refresh() {
    const engine = (0, engine_1.getEngine)();
    const node = engine.activeLayer;
    if (node === null || node.kind !== 'layer')
        return;
    const state = store_1.useStudio.getState();
    const gap = gapFor(state.project, node, state.smartOn);
    const smartGap = gapFor(state.project, node, true);
    void readMap(node, state.frame, gap);
    if (smartGap !== gap)
        void readMap(node, state.frame, smartGap);
}
// ── the bucket, the fill brush, the fill eraser ──────────────────────────────────────────
/** Fill these seeds' areas, as one undo step. */
async function commitFills(node, seeds, clear) {
    const engine = (0, engine_1.getEngine)();
    const state = store_1.useStudio.getState();
    const plane = (0, tags_1.isFigure)(state.project, node) ? 'colour' : 'line';
    const refused = engine.refusal(node, plane);
    if (refused !== null) {
        engine.notify(refused, true);
        return;
    }
    const live = (0, tags_1.liveBehaviours)(state.project, node, state.smartOn);
    const smarts = (0, tags_1.smartsForStroke)(live);
    const projectId = state.project.id;
    // The fill belongs to the frame it was pressed on, even if the person has stepped on by the time the lines are read.
    const { frame } = state;
    const entry = await readMap(node, frame, gapFor(state.project, node, state.smartOn));
    if (entry === null || engine.project.id !== projectId)
        return;
    const { map, key: mapKey } = entry;
    // One operation per area, however many times the brush crossed it.
    const regions = new Map();
    for (const seed of seeds) {
        const region = labelAt(map, seed[0], seed[1]);
        if (region > 0 && !regions.has(region))
            regions.set(region, seed);
    }
    if (regions.size === 0)
        return;
    if (engine.isBusy()) {
        engine.notify('ONE MOMENT');
        return;
    }
    const before = engine.project;
    let after = before;
    const fresh = (0, project_1.findNode)(before, node.id);
    if (fresh === null)
        return;
    let cel = celFor(before, fresh, frame);
    if (cel === null) {
        if (clear)
            return;
        const made = (0, project_1.addDrawing)(after, node.id, frame, state.settings.defaultHold);
        after = made.project;
        cel = made.cel;
    }
    const key = (0, planes_1.planeKey)(cel.drawingId, plane);
    const canvas = await engine.planes.open(key);
    const ctx = canvas.getContext('2d');
    if (ctx === null)
        return;
    const tuck = smarts.includes('tuckUnder');
    const smart = smarts.includes('stayInsideLines');
    let bounds = null;
    const ready = [];
    for (const [region, seed] of regions) {
        const mask = maskOf(mapKey, map, region, tuck);
        if (mask === null)
            continue;
        const op = {
            kind: 'fill',
            id: `f_${Date.now().toString(36)}${region}`,
            plane,
            colour: state.colour,
            clear: clear || undefined,
            seed,
            smartAtDrawTime: smarts,
            regionId: region,
            maxGapPx: live?.closeGaps.maxGapPx,
            runs: smart ? undefined : runsOfRegion(map, region),
        };
        ready.push({ op, mask });
        bounds = (0, brushes_1.unionRect)(bounds, (0, brushes_1.boundsOf)([[mask.x, mask.y], [mask.x + mask.canvas.width, mask.y + mask.canvas.height]], 0, before.width, before.height));
    }
    if (bounds === null)
        return;
    const copy = (0, history_1.copyRect)(canvas, bounds);
    for (const { op, mask } of ready) {
        (0, paint_1.paintMaskFill)(ctx, op.colour, mask, clear);
        after = (0, project_1.addOp)(after, cel.drawingId, plane, op);
    }
    const patches = [{ key, rect: bounds, before: copy, after: (0, history_1.copyRect)(canvas, bounds) }];
    engine.planes.markDirty(key);
    engine.pushStep(clear ? 'CLEAR AREA' : 'FILL', before, after, patches);
    engine.paintNow();
    flushRelays();
}
// ── hover preview and helper lines ───────────────────────────────────────────────────────
let fillTrail = null;
function paintOverlays(ctx) {
    const engine = (0, engine_1.getEngine)();
    const state = store_1.useStudio.getState();
    const node = engine.activeLayer;
    if (node === null || node.kind !== 'layer' || state.playing)
        return;
    const entry = readyMap(node);
    if (entry === null)
        return;
    const brush = engine.brushForTool(state.tool);
    const live = (0, tags_1.liveBehaviours)(state.project, node, state.smartOn);
    if (live?.showClosures === true && entry.map.closures.length > 0 && (brush === null || !['eraser'].includes(brush))) {
        ctx.save();
        ctx.strokeStyle = colours_1.CLOSURE_COLOUR;
        ctx.lineWidth = Math.max(1, 1.5 / engine.view.zoom);
        ctx.beginPath();
        for (const [x0, y0, x1, y1] of entry.map.closures) {
            ctx.moveTo(x0 + 0.5, y0 + 0.5);
            ctx.lineTo(x1 + 0.5, y1 + 0.5);
        }
        ctx.stroke();
        ctx.restore();
    }
    // What a fill would cover, tinted, before the pen comes down.
    const preview = new Set(fillTrail?.regions ?? []);
    if (engine.hover !== null && (state.tool === 'fill' || state.tool === 'fillbrush' || state.tool === 'filleraser')) {
        const here = labelAt(entry.map, engine.hover.x, engine.hover.y);
        if (here > 0)
            preview.add(here);
    }
    for (const region of preview) {
        const mask = maskOf(entry.key, entry.map, region, false);
        if (mask === null)
            continue;
        ctx.save();
        ctx.globalAlpha = 0.35;
        const sheet = new OffscreenCanvas(mask.canvas.width, mask.canvas.height);
        const sheetCtx = sheet.getContext('2d');
        if (sheetCtx !== null) {
            sheetCtx.drawImage(mask.canvas, 0, 0);
            sheetCtx.globalCompositeOperation = 'source-in';
            sheetCtx.fillStyle = state.tool === 'filleraser' ? '#ffffff' : colours_1.FILL_PREVIEW;
            sheetCtx.fillRect(0, 0, sheet.width, sheet.height);
            ctx.drawImage(sheet, mask.x, mask.y);
        }
        ctx.restore();
    }
}
function fillHandlers(mode, clear) {
    return {
        penDown: (x, y) => {
            const engine = (0, engine_1.getEngine)();
            const node = engine.activeLayer;
            if (node === null || node.kind !== 'layer') {
                engine.notify('PICK A LAYER', true);
                return false;
            }
            noteStroke();
            fillTrail = { seeds: [[x, y]], regions: new Set() };
            const entry = readyMap(node);
            if (entry !== null)
                fillTrail.regions.add(labelAt(entry.map, x, y));
            engine.paintUi();
            return true;
        },
        penMove: (x, y) => {
            if (fillTrail === null || mode === 'bucket')
                return;
            const node = (0, engine_1.getEngine)().activeLayer;
            if (node === null)
                return;
            const entry = readyMap(node);
            if (entry === null)
                return;
            const region = labelAt(entry.map, x, y);
            if (!fillTrail.regions.has(region)) {
                fillTrail.regions.add(region);
                fillTrail.seeds.push([x, y]);
                (0, engine_1.getEngine)().paintUi();
            }
        },
        penUp: () => {
            const trail = fillTrail;
            fillTrail = null;
            const node = (0, engine_1.getEngine)().activeLayer;
            if (trail !== null && node !== null)
                void commitFills(node, trail.seeds, clear);
            (0, engine_1.getEngine)().paintUi();
        },
        penCancel: () => {
            fillTrail = null;
            (0, engine_1.getEngine)().paintUi();
        },
    };
}
// ── the master toggle ────────────────────────────────────────────────────────────────────
let heldQ = false;
let strokeWhileHeld = false;
/** Told when a stroke or fill begins: a Q held at that moment is a Q held for that stroke, even if it's let go before the pen lifts. */
function noteStroke() {
    if (heldQ)
        strokeWhileHeld = true;
}
function toggleSmarts() {
    const smartOn = !store_1.useStudio.getState().smartOn;
    store_1.useStudio.setState({ smartOn, notice: { text: smartOn ? 'SMARTS ON' : 'SMARTS OFF', fault: false } });
    refresh();
    (0, engine_1.getEngine)().paintUi();
}
/** "Make smart": what's selected on the colour plane is treated as if it had been drawn with this tag's smarts. */
async function makeSmart() {
    const engine = (0, engine_1.getEngine)();
    const state = store_1.useStudio.getState();
    const node = engine.activeLayer;
    if (node === null || node.kind !== 'layer')
        return;
    const cel = engine.celForDrawing(node);
    if (cel === null)
        return;
    const live = (0, tags_1.liveBehaviours)(state.project, node, true);
    if (live === null) {
        engine.notify('THIS LAYER HAS NO SMART TAG', true);
        return;
    }
    const ids = new Set((0, selection_1.selectedStrokeIds)());
    const smarts = (0, tags_1.smartsForStroke)(live);
    const entry = await readMap(node, state.frame, gapFor(state.project, node, true));
    if (entry === null || engine.project.id !== state.project.id)
        return;
    const key = (0, planes_1.planeKey)(cel.drawingId, 'colour');
    const canvas = await engine.planes.open(key);
    const drawing = engine.project.drawings[cel.drawingId];
    if (drawing === undefined || engine.isBusy())
        return;
    let changed = 0;
    const ops = drawing.planes.colour.map((op) => {
        if (op.kind !== 'stroke' || !ids.has(op.id) || op.smartAtDrawTime.includes('stayInsideLines'))
            return op;
        changed += 1;
        return { ...op, smartAtDrawTime: smarts };
    });
    if (changed === 0) {
        engine.notify('NOTHING RAW SELECTED');
        return;
    }
    const full = { x: 0, y: 0, w: canvas.width, h: canvas.height };
    const copy = (0, history_1.copyRect)(canvas, full);
    const fresh = new OffscreenCanvas(canvas.width, canvas.height);
    replayMap = entry;
    engine.replayOps(fresh, ops);
    replayMap = null;
    (0, history_1.restoreRect)(canvas, full, fresh);
    engine.planes.markDirty(key);
    engine.pushStep('MAKE SMART', engine.project, (0, project_1.setOps)(engine.project, cel.drawingId, 'colour', ops), [{ key, rect: full, before: copy, after: (0, history_1.copyRect)(canvas, full) }]);
    engine.notify(`MADE ${changed} SMART`);
}
/** The colour most of this region's pixels hold on a plane, if most of it is coloured at all. */
function regionColours(map, plane) {
    const ctx = plane.getContext('2d', { willReadFrequently: true });
    if (ctx === null)
        return new Map();
    const { data } = ctx.getImageData(0, 0, map.width, map.height);
    const tallies = new Map();
    const areas = new Int32Array(map.count + 1);
    for (let i = 0; i < map.labels.length; i += 1) {
        if (map.isLine[i] !== 0)
            continue;
        const region = map.labels[i];
        areas[region] += 1;
        const o = i * 4;
        if (data[o + 3] < 128)
            continue;
        const colour = (data[o] << 16) | (data[o + 1] << 8) | data[o + 2];
        let tally = tallies.get(region);
        if (tally === undefined) {
            tally = new Map();
            tallies.set(region, tally);
        }
        tally.set(colour, (tally.get(colour) ?? 0) + 1);
    }
    const out = new Map();
    for (const [region, tally] of tallies) {
        let best = 0;
        let count = 0;
        for (const [colour, n] of tally) {
            if (n > count) {
                best = colour;
                count = n;
            }
        }
        if (count * 2 > areas[region])
            out.set(region, `#${best.toString(16).padStart(6, '0')}`);
    }
    return out;
}
/**
 * Carry colour forward: each area of the next drawing takes the colour that lies under most of it on this one. The lines have usually moved a little
 * between drawings, and most of an area still sits over the colour it should have.
 */
async function carryForward() {
    const engine = (0, engine_1.getEngine)();
    const state = store_1.useStudio.getState();
    const node = engine.activeLayer;
    if (node === null || node.kind !== 'layer' || !(0, tags_1.isFigure)(state.project, node)) {
        engine.notify('CARRYING COLOUR NEEDS A FIGURE LAYER', true);
        return false;
    }
    const here = celFor(state.project, node, state.frame);
    const next = here === null ? undefined : node.cels.find((c) => c.frame > here.frame);
    if (here === null || next === undefined) {
        engine.notify('NO DRAWING AFTER THIS ONE', true);
        return false;
    }
    const entry = await readMap(node, next.frame, gapFor(state.project, node, true));
    if (entry === null || engine.project.id !== state.project.id || engine.isBusy())
        return false;
    const source = await engine.planes.open((0, planes_1.planeKey)(here.drawingId, 'colour'));
    const target = await engine.planes.open((0, planes_1.planeKey)(next.drawingId, 'colour'));
    const ctx = target.getContext('2d');
    if (ctx === null)
        return false;
    const colours = regionColours(entry.map, source);
    if (colours.size === 0) {
        engine.notify('NO COLOUR TO CARRY', true);
        return false;
    }
    // A pixel inside each area to seed it from, so a re-lay can find it again.
    const seeds = new Map();
    for (let i = 0; i < entry.map.labels.length && seeds.size < colours.size; i += 1) {
        const region = entry.map.labels[i];
        if (entry.map.isLine[i] === 0 && colours.has(region) && !seeds.has(region))
            seeds.set(region, [i % entry.map.width, Math.floor(i / entry.map.width)]);
    }
    const smarts = (0, tags_1.smartsForStroke)((0, tags_1.liveBehaviours)(state.project, node, true));
    const before = engine.project;
    let after = before;
    const full = { x: 0, y: 0, w: target.width, h: target.height };
    const copy = (0, history_1.copyRect)(target, full);
    for (const [region, colour] of colours) {
        const mask = maskOf(entry.key, entry.map, region, smarts.includes('tuckUnder'));
        const seed = seeds.get(region);
        if (mask === null || seed === undefined)
            continue;
        (0, paint_1.paintMaskFill)(ctx, colour, mask, false);
        const op = { kind: 'fill', id: `c_${Date.now().toString(36)}${region}`, plane: 'colour', colour, seed, smartAtDrawTime: smarts, regionId: region };
        after = (0, project_1.addOp)(after, next.drawingId, 'colour', op);
    }
    const key = (0, planes_1.planeKey)(next.drawingId, 'colour');
    engine.planes.markDirty(key);
    engine.pushStep('CARRY COLOUR', before, after, [{ key, rect: full, before: copy, after: (0, history_1.copyRect)(target, full) }]);
    engine.goToFrame(next.frame);
    engine.notify(`CARRIED ${colours.size} COLOURS FORWARD`);
    return true;
}
const smartActions = [
    { id: 'smart.carry', label: 'CARRY COLOUR TO THE NEXT DRAWING', group: 'SMARTS', key: 'c', run: () => void carryForward() },
    {
        id: 'smart.toggle',
        label: 'SMARTS ON / OFF (HOLD FOR ONE STROKE)',
        group: 'SMARTS',
        key: 'q',
        run: () => {
            heldQ = true;
            strokeWhileHeld = false;
            toggleSmarts();
        },
        release: () => {
            heldQ = false;
            // Held through a stroke: that was the one stroke, so back they come. A tap just flips.
            if (strokeWhileHeld)
                toggleSmarts();
            strokeWhileHeld = false;
        },
    },
    { id: 'smart.make', label: 'MAKE WHAT IS SELECTED SMART', group: 'SMARTS', key: 'shift+q', run: () => void makeSmart() },
    { id: 'tool.fill', label: 'BUCKET', group: 'TOOLS', key: 'g', run: () => (0, engine_1.getEngine)().setTool('fill') },
    { id: 'tool.fillbrush', label: 'FILL BRUSH', group: 'TOOLS', key: 'y', run: () => (0, engine_1.getEngine)().setTool('fillbrush') },
    { id: 'tool.filleraser', label: 'FILL ERASER', group: 'TOOLS', key: 'shift+y', run: () => (0, engine_1.getEngine)().setTool('filleraser') },
];
(0, actions_1.addActions)(smartActions);
/** Drawings the Carry behaviour has already tried: once each, whatever came of it. */
const carryTried = new Set();
function autoCarry(frame, from) {
    const engine = (0, engine_1.getEngine)();
    const { project, layerId } = store_1.useStudio.getState();
    const node = (0, project_1.findNode)(project, layerId);
    if (node === null || node.kind !== 'layer' || frame <= from)
        return;
    if ((0, tags_1.tagBehaviours)(project, node)?.carryColourForward !== true)
        return;
    const old = celFor(project, node, from);
    const now = celFor(project, node, frame);
    if (old === null || now === null || old.id === now.id || node.cels.find((c) => c.frame > old.frame)?.id !== now.id)
        return;
    const had = project.drawings[old.drawingId]?.planes;
    const has = project.drawings[now.drawingId]?.planes;
    if (had === undefined || has === undefined || had.colour.length === 0 || has.colour.length > 0 || has.line.length === 0)
        return;
    if (carryTried.has(now.id) || !(0, tags_1.isFigure)(project, node))
        return;
    carryTried.add(now.id);
    // Carry from where the person just was: back a moment, then on again, would flash; the function goes to the next drawing itself.
    store_1.useStudio.setState({ frame: from });
    void carryForward().then(() => engine.goToFrame(frame));
}
let installed = false;
/** Tell the engine about smarts: called once when the studio opens. */
function installSmarts() {
    if (installed)
        return;
    installed = true;
    const engine = (0, engine_1.getEngine)();
    pointer_1.toolHandlers.set('fill', fillHandlers('bucket', false));
    pointer_1.toolHandlers.set('fillbrush', fillHandlers('brush', false));
    pointer_1.toolHandlers.set('filleraser', fillHandlers('brush', true));
    engine.uiPainters.push(paintOverlays);
    engine.maskForOp = replayMask;
    engine.opPainters.fill = (ctx, op) => {
        if (op.kind === 'fill')
            paintFillOp(ctx, op);
    };
    engine.liveMaskFor = (live, x, y) => {
        noteStroke();
        const { stroke, layerId } = live;
        const { project } = store_1.useStudio.getState();
        const node = (0, project_1.findNode)(project, layerId);
        if (node === null)
            return null;
        const figure = (0, tags_1.isFigure)(project, node);
        // An eraser and a stroke on the lines themselves go where the pen goes; they have nothing to stay inside.
        if (BRUSH_ERASES.has(stroke.brush) || (figure && stroke.plane === 'line'))
            stroke.smartAtDrawTime = [];
        if (!clipsStroke(stroke, figure))
            return null;
        stroke.maxGapPx = gapFor(project, node, store_1.useStudio.getState().smartOn);
        const entry = readyMap(node);
        if (entry === null)
            return null;
        return maskForStroke(stroke, entry, x, y);
    };
    // Lines changed a moment ago and aren't read yet: the stroke showed free, and is held to its area as it lands.
    engine.commitMask = (live) => {
        const { stroke, layerId } = live;
        const state = store_1.useStudio.getState();
        const { project, frame } = state;
        const node = (0, project_1.findNode)(project, layerId);
        if (node === null)
            return null;
        const clipsBelow = stroke.smartAtDrawTime.includes('clipToLayerBelow');
        const clips = clipsStroke(stroke, (0, tags_1.isFigure)(project, node));
        if (!clipsBelow && (live.mask !== null || !clips))
            return null;
        const [x, y] = stroke.points[0];
        return (async () => {
            let mask = live.mask;
            if (mask === null && clips) {
                const entry = await readMap(node, frame, gapFor(project, node, state.smartOn));
                mask = entry === null ? null : maskForStroke(stroke, entry, x, y);
            }
            return clipsBelow ? cutToBelow(mask, await belowMask(project, node, frame)) : mask;
        })();
    };
    // A plane's picture is gone from storage and has to be drawn from its data: smart operations need the lines first.
    engine.beforeRebuild = async (drawingId, plane) => {
        const { project } = store_1.useStudio.getState();
        if (!layerSmartOps(project.drawings[drawingId]?.planes[plane]))
            return null;
        for (const node of project.nodes) {
            const cel = node.cels.find((c) => c.drawingId === drawingId);
            if (cel === undefined)
                continue;
            replayMap = await readMap(node, cel.frame, gapFor(project, node, true));
            return () => {
                replayMap = null;
            };
        }
        return null;
    };
    engine.afterStroke = (layerId, drawingId, plane) => {
        flushRelays();
        if (plane !== 'line')
            return;
        // Everything that reads these lines hears about it, not only the layer being drawn on: an Ink layer's strokes move a Figure's colour.
        const { project, frame } = store_1.useStudio.getState();
        const key = (0, planes_1.planeKey)(drawingId, 'line');
        for (const node of project.nodes) {
            if (node.kind === 'layer' && (node.id === layerId || regionSources(project, node, frame).includes(key)))
                void readMap(node, frame, gapFor(project, node, true));
        }
    };
    engine.afterMove = refresh;
    engine.onIdle = flushRelays;
    engine.afterHistory = () => {
        refresh();
        // An undo patch knows the colour as it was when it was made. If colour has been re-laid since, lay it again to match.
        const node = engine.activeLayer;
        const cel = node !== null && node.kind === 'layer' ? engine.celForDrawing(node) : null;
        if (node !== null && cel !== null && relaid.has(cel.drawingId)) {
            const state = store_1.useStudio.getState();
            void readMap(node, state.frame, gapFor(state.project, node, true)).then((entry) => {
                if (entry !== null)
                    void relay(cel.drawingId, (0, tags_1.isFigure)(state.project, node) ? 'colour' : 'line', entry);
            });
        }
    };
    engine.onProjectSwap.push(() => {
        maps.length = 0;
        masks.clear();
        laidWith.clear();
        relaid.clear();
        relaysWaiting.clear();
        carryTried.clear();
        fillTrail = null;
    });
    store_1.useStudio.subscribe((state, previous) => {
        if (state.frame !== previous.frame || state.layerId !== previous.layerId || state.project !== previous.project) {
            if (!state.playing)
                refresh();
        }
        // The Carry Colour Forward behaviour: stepping on from a coloured drawing to one with lines and no colour yet.
        if (state.frame !== previous.frame && !state.playing)
            autoCarry(state.frame, previous.frame);
    });
}
const BRUSH_ERASES = new Set(['eraser', 'filleraser']);
