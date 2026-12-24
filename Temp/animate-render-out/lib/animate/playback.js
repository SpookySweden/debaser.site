"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.clockHooks = void 0;
exports.loadFramePlanes = loadFramePlanes;
exports.stopPlaying = stopPlaying;
exports.startPlaying = startPlaying;
exports.togglePlaying = togglePlaying;
/**
 * Playing the shot. Every distinct frame is built once into a picture first, so playback is exact however heavy the drawing is; held
 * frames share one picture. Then a clock picks which picture is on screen, and a slow machine drops frames rather than slowing the time.
 */
const composite_1 = require("./composite");
const project_1 = require("./project");
const planes_1 = require("./planes");
const store_1 = require("./store");
/** How much memory playback's pictures may take, in bytes, before they are made smaller. */
const CACHE_BYTES = 900 * 1024 * 1024;
let cache = null;
let running = 0;
/** The sound follows the picture: started, restarted where the picture jumps, and stopped. */
exports.clockHooks = {
    start: () => undefined,
    stop: () => undefined,
};
function dropCache() {
    if (cache !== null)
        for (const picture of cache.pictures.values())
            picture.close();
    cache = null;
}
let dropTimer = null;
let hooked = false;
/** Playback's pictures are kept a minute after stopping, for a quick replay, and no longer: they can be most of a gigabyte. */
function dropCacheSoon() {
    if (dropTimer !== null)
        clearTimeout(dropTimer);
    dropTimer = setTimeout(dropCache, 60000);
}
/** Every plane a frame shows, ready to draw. */
async function loadFramePlanes(engine, project, frame) {
    const signature = (0, composite_1.frameSignature)(project, frame);
    if (signature === '')
        return;
    for (const drawingId of signature.split(',')) {
        for (const plane of ['colour', 'line']) {
            const key = (0, planes_1.planeKey)(drawingId, plane);
            if (engine.planes.peek(key) === null && (project.drawings[drawingId]?.planes[plane].length ?? 0) > 0)
                await engine.planes.load(key);
        }
    }
}
async function prepare(engine, token) {
    const state = store_1.useStudio.getState();
    const { project } = state;
    if (cache !== null && cache.project === project && cache.layerId === state.layerId && cache.lightTable === state.lightTable)
        return true;
    dropCache();
    const { start, end } = (0, project_1.playRange)(project);
    const distinct = new Set();
    for (let f = start; f <= end; f += 1)
        distinct.add((0, composite_1.frameSignature)(project, f));
    const scale = Math.min(1, Math.sqrt(CACHE_BYTES / Math.max(1, distinct.size * project.width * project.height * 4)));
    const w = Math.max(1, Math.round(project.width * scale));
    const h = Math.max(1, Math.round(project.height * scale));
    const pictures = new Map();
    let done = 0;
    const started = performance.now();
    for (let f = start; f <= end; f += 1) {
        if (running !== token) {
            for (const picture of pictures.values())
                picture.close();
            return false;
        }
        const signature = (0, composite_1.frameSignature)(project, f);
        if (pictures.has(signature))
            continue;
        await loadFramePlanes(engine, project, f);
        const sheet = new OffscreenCanvas(w, h);
        const ctx = sheet.getContext('2d');
        if (ctx === null) {
            for (const picture of pictures.values())
                picture.close();
            return false;
        }
        ctx.scale(scale, scale);
        (0, composite_1.composite)(ctx, {
            project,
            frame: f,
            planes: (key) => engine.planes.peek(key),
            activeLayerId: state.layerId,
            showOnion: false,
            lightTable: state.lightTable,
        });
        pictures.set(signature, await createImageBitmap(sheet));
        done += 1;
        // A short shot just starts; a long one says how far along it is.
        if (performance.now() - started > 150)
            store_1.useStudio.setState({ readying: done / distinct.size });
    }
    cache = { project, pictures, scale, layerId: state.layerId, lightTable: state.lightTable };
    store_1.useStudio.setState({ readying: null });
    return true;
}
function stopPlaying(engine) {
    running += 1;
    exports.clockHooks.stop();
    engine.playbackPicture = null;
    store_1.useStudio.setState({ playing: false, readying: null });
    engine.invalidate();
    dropCacheSoon();
}
async function startPlaying(engine) {
    if (store_1.useStudio.getState().playing || engine.live !== null)
        return;
    if (!hooked) {
        hooked = true;
        engine.onProjectSwap.push(() => {
            if (store_1.useStudio.getState().playing)
                stopPlaying(engine);
            dropCache();
        });
    }
    if (dropTimer !== null)
        clearTimeout(dropTimer);
    running += 1;
    const token = running;
    store_1.useStudio.setState({ playing: true });
    const ready = await prepare(engine, token);
    if (!ready || running !== token || cache === null)
        return;
    const { project } = store_1.useStudio.getState();
    const { start, end } = (0, project_1.playRange)(project);
    const here = store_1.useStudio.getState().frame;
    const from = here >= start && here <= end ? here : start;
    const pictures = cache.pictures;
    const began = performance.now();
    const offset = from - start;
    exports.clockHooks.start(from);
    let shown = from;
    let forwards = true;
    const step = () => {
        if (running !== token)
            return;
        const seconds = (performance.now() - began) / 1000;
        const tick = Math.floor(seconds * project.fps) + offset;
        const frame = (0, project_1.frameAtTick)(tick, start, end, project.playMode);
        if (frame === null) {
            store_1.useStudio.setState({ frame: end });
            stopPlaying(engine);
            return;
        }
        if (frame !== shown) {
            const goingForwards = frame > shown;
            // A loop jumps back and starts its sound again. Ping-pong plays its sound only on the way forward: sound doesn't run backwards.
            if (project.playMode === 'loop' && !goingForwards)
                exports.clockHooks.start(frame);
            if (project.playMode === 'pingpong' && goingForwards !== forwards) {
                if (goingForwards)
                    exports.clockHooks.start(frame);
                else
                    exports.clockHooks.stop();
            }
            forwards = goingForwards;
            shown = frame;
        }
        if (frame !== store_1.useStudio.getState().frame)
            store_1.useStudio.setState({ frame });
        const picture = pictures.get((0, composite_1.frameSignature)(project, frame)) ?? null;
        if (picture !== engine.playbackPicture) {
            engine.playbackPicture = picture;
            engine.paintBelow();
        }
        requestAnimationFrame(step);
    };
    step();
}
function togglePlaying(engine) {
    if (store_1.useStudio.getState().playing)
        stopPlaying(engine);
    else
        void startPlaying(engine);
}
