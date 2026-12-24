"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.strokePad = strokePad;
exports.strokeBounds = strokeBounds;
exports.fillStroke = fillStroke;
exports.paintStroke = paintStroke;
exports.paintPixelRuns = paintPixelRuns;
exports.paintPixelOp = paintPixelOp;
exports.paintMaskFill = paintMaskFill;
/**
 * Laying an operation on a plane's picture. The same code draws the live stroke and the finished one, so what you see while drawing is
 * what lands.
 */
const brushes_1 = require("./brushes");
const GRAIN_TILE = 128;
const grainCache = new Map();
/** The pencil's grain, a repeating tile. A seeded pattern, so a stroke replayed from its data comes out the same. */
function grainTile(colour) {
    const cached = grainCache.get(colour);
    if (cached !== undefined)
        return cached;
    const tile = new OffscreenCanvas(GRAIN_TILE, GRAIN_TILE);
    const ctx = tile.getContext('2d');
    if (ctx === null)
        return tile;
    const n = parseInt(colour.replace('#', ''), 16);
    const image = ctx.createImageData(GRAIN_TILE, GRAIN_TILE);
    let seed = 90210;
    for (let i = 0; i < image.data.length; i += 4) {
        seed = (seed * 16807) % 2147483647;
        const noise = (seed & 255) / 255;
        image.data[i] = (n >> 16) & 255;
        image.data[i + 1] = (n >> 8) & 255;
        image.data[i + 2] = n & 255;
        image.data[i + 3] = Math.round(255 * (0.45 + 0.55 * noise));
    }
    ctx.putImageData(image, 0, 0);
    grainCache.set(colour, tile);
    return tile;
}
/** How far a stroke's mark can reach past its outline. */
function strokePad(stroke) {
    return 2 + Math.ceil(stroke.size * brushes_1.BRUSH_SHAPES[stroke.brush].soft * 2);
}
function strokeBounds(stroke, width, height) {
    return (0, brushes_1.boundsOf)((0, brushes_1.outlineOf)(stroke), strokePad(stroke), width, height);
}
/**
 * Fill a stroke's shape, in the context's own coordinates. The erasing brushes cut, unless `solid` asks for the shape itself, which is
 * how an eraser is kept inside a mask: its shape is built solid, masked, and only then cut.
 */
function fillStroke(ctx, stroke, options = {}) {
    const outline = (0, brushes_1.outlineOf)(stroke, options.last ?? true);
    if (outline.length < 3)
        return;
    const path = (0, brushes_1.pathFromOutline)(outline);
    const shape = brushes_1.BRUSH_SHAPES[stroke.brush];
    const cuts = shape.erases && options.solid !== true;
    ctx.save();
    ctx.globalAlpha = stroke.opacity;
    ctx.globalCompositeOperation = cuts ? 'destination-out' : 'source-over';
    if (shape.soft > 0)
        ctx.filter = `blur(${Math.max(0.5, stroke.size * shape.soft)}px)`;
    if (shape.grain) {
        ctx.fillStyle = ctx.createPattern(grainTile(stroke.colour), 'repeat') ?? stroke.colour;
    }
    else {
        ctx.fillStyle = shape.erases ? '#000000' : stroke.colour;
    }
    ctx.fill(path);
    ctx.restore();
}
let scratch = null;
function scratchFor(w, h) {
    if (scratch === null || scratch.width < w || scratch.height < h) {
        scratch = new OffscreenCanvas(Math.max(w, scratch?.width ?? 0), Math.max(h, scratch?.height ?? 0));
    }
    const ctx = scratch.getContext('2d');
    if (ctx === null)
        return null;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, w, h);
    return ctx;
}
/** A stroke onto a plane, through a mask if it has one. */
function paintStroke(ctx, stroke, bounds, mask) {
    if (mask === null) {
        fillStroke(ctx, stroke);
        return;
    }
    const temp = scratchFor(bounds.w, bounds.h);
    if (temp === null || scratch === null)
        return;
    temp.translate(-bounds.x, -bounds.y);
    fillStroke(temp, { ...stroke, opacity: 1 }, { solid: true });
    temp.globalCompositeOperation = 'destination-in';
    temp.drawImage(mask.canvas, mask.x, mask.y);
    temp.setTransform(1, 0, 0, 1, 0, 0);
    ctx.save();
    ctx.globalAlpha = stroke.opacity;
    ctx.globalCompositeOperation = brushes_1.BRUSH_SHAPES[stroke.brush].erases ? 'destination-out' : 'source-over';
    ctx.drawImage(scratch, 0, 0, bounds.w, bounds.h, bounds.x, bounds.y, bounds.w, bounds.h);
    ctx.restore();
}
/**
 * A PIXEL MODE mark: each row run a whole-pixel rectangle, fully solid in its colour, or cleared. Integer rectangles with no transform
 * land on exact pixels with nothing blended (the rule `paintRunsOnBytes` in pixel.ts writes on bytes, which the check holds).
 */
function paintPixelRuns(ctx, runs, colour, erase) {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.filter = 'none';
    ctx.fillStyle = colour;
    for (let i = 0; i + 2 < runs.length; i += 3) {
        const w = runs[i + 2] - runs[i + 1] + 1;
        if (erase)
            ctx.clearRect(runs[i + 1], runs[i], w, 1);
        else
            ctx.fillRect(runs[i + 1], runs[i], w, 1);
    }
    ctx.restore();
}
function paintPixelOp(ctx, op) {
    paintPixelRuns(ctx, op.runs, op.colour, op.erase === true);
}
/** A region's picture laid down (a fill), or taken away (`clear`). */
function paintMaskFill(ctx, colour, mask, clear) {
    const temp = scratchFor(mask.canvas.width, mask.canvas.height);
    if (temp === null || scratch === null)
        return;
    temp.drawImage(mask.canvas, 0, 0);
    temp.globalCompositeOperation = 'source-in';
    temp.fillStyle = colour;
    temp.fillRect(0, 0, mask.canvas.width, mask.canvas.height);
    ctx.save();
    ctx.globalCompositeOperation = clear ? 'destination-out' : 'source-over';
    ctx.drawImage(scratch, 0, 0, mask.canvas.width, mask.canvas.height, mask.x, mask.y, mask.canvas.width, mask.canvas.height);
    ctx.restore();
}
