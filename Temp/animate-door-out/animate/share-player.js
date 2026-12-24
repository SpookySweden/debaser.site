"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.loadSharedDrawing = loadSharedDrawing;
exports.sharedFrameCount = sharedFrameCount;
exports.sharedFit = sharedFit;
exports.sharedScale = sharedScale;
exports.sharedGif = sharedGif;
exports.drawSharedFrame = drawSharedFrame;
/**
 * The SHARE LINK player's drawing (push 5 stage D): a shared version read through the visitor's door and drawn frame by frame with the
 * studio's own `composite`, so a shared drawing looks exactly as it does in ANIMATE's exports. No engine, no storage: nothing of a visitor's
 * is saved, and nothing is sent anywhere but the reads the link allows.
 */
const gifenc_1 = require("gifenc");
const composite_1 = require("./composite");
const pixel_export_1 = require("./pixel-export");
const server_sync_1 = require("./server-sync");
async function loadSharedDrawing(visitor, token) {
    const open = await visitor.open(token);
    if (open === null)
        return { kind: 'off' };
    if (open === 'busy')
        return { kind: 'busy' };
    const parts = await (0, server_sync_1.readVersionParts)((path) => visitor.readFile(path), open.manifest);
    if (!parts.ok)
        return { kind: 'broken', why: parts.why };
    const planes = new Map();
    for (const [key, bytes] of parts.value.planes) {
        try {
            const bitmap = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
            const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
            canvas.getContext('2d')?.drawImage(bitmap, 0, 0);
            bitmap.close();
            planes.set(key, canvas);
        }
        catch {
            // A plane that won't decode is left out, as a missing picture is in the studio.
        }
    }
    return { kind: 'ready', drawing: { open, project: parts.value.project, planes } };
}
function sharedFrameCount(drawing) {
    return Math.max(1, drawing.project.frames);
}
/**
 * The scale on the page: as many whole times as fit the room (2x, 3x: hard-edged, never blurred). One too big for the room shrinks to it,
 * except a pixel drawing, which stays 1x and scrolls.
 */
function sharedFit(drawing, across, down) {
    const { width, height } = drawing.project;
    const room = Math.min(across / width, down / height);
    if (room >= 1)
        return Math.floor(room);
    return drawing.project.pixel !== undefined ? 1 : Math.max(0.05, room);
}
/** The scale a download is made at: a pixel drawing grows by whole steps (never blurred), anything else to fit `fit` pixels across. */
function sharedScale(drawing, fit) {
    const { width, height } = drawing.project;
    const room = Math.max(1, fit) / Math.max(width, height);
    if (drawing.project.pixel !== undefined)
        return Math.max(1, Math.floor(room));
    return Math.min(1, room);
}
/**
 * DOWNLOAD GIF (only when the owner allows it): every frame at `scale`, as the studio's GIF export makes it (a pixel drawing's colours
 * kept exactly when there are 256 or fewer). Built on the page, on a click; small drawings only make sense here, which a share is.
 */
function sharedGif(drawing, scale) {
    const encoder = (0, gifenc_1.GIFEncoder)();
    const delay = Math.round(1000 / Math.max(1, drawing.project.fps));
    for (let frame = 0; frame < sharedFrameCount(drawing); frame += 1) {
        const sheet = drawSharedFrame(drawing, frame, scale);
        const pixels = sheet.getContext('2d')?.getImageData(0, 0, sheet.width, sheet.height).data;
        if (pixels === undefined)
            continue;
        const exact = (0, pixel_export_1.exactGifFrame)(pixels, false);
        if (exact !== null) {
            encoder.writeFrame(exact.index, sheet.width, sheet.height, { palette: exact.palette, delay });
        }
        else {
            const palette = (0, gifenc_1.quantize)(pixels, 256);
            encoder.writeFrame((0, gifenc_1.applyPalette)(pixels, palette), sheet.width, sheet.height, { palette, delay });
        }
    }
    encoder.finish();
    return new Blob([encoder.bytes().slice()], { type: 'image/gif' });
}
/** One frame's finished look, at `scale`. */
function drawSharedFrame(drawing, frame, scale) {
    const { project } = drawing;
    const w = Math.max(1, Math.round(project.width * scale));
    const h = Math.max(1, Math.round(project.height * scale));
    const sheet = new OffscreenCanvas(w, h);
    const ctx = sheet.getContext('2d');
    if (ctx === null)
        return sheet;
    ctx.scale(w / project.width, h / project.height);
    if (project.pixel !== undefined)
        ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = project.background;
    ctx.fillRect(0, 0, project.width, project.height);
    (0, composite_1.composite)(ctx, { project, frame, planes: (key) => drawing.planes.get(key) ?? null, exporting: true });
    return sheet;
}
