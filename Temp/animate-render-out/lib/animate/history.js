"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.History = void 0;
exports.copyRect = copyRect;
exports.restoreRect = restoreRect;
const MAX_STEPS = 200;
/** Picture patches kept for undo, in bytes. Past this the oldest steps go. */
const MAX_BYTES = 400 * 1024 * 1024;
function stepBytes(step) {
    return step.patches.reduce((sum, patch) => sum + patch.rect.w * patch.rect.h * 8, 0);
}
class History {
    constructor() {
        this.undone = [];
        this.done = [];
        this.bytes = 0;
    }
    push(step) {
        this.done.push(step);
        this.bytes += stepBytes(step);
        for (const gone of this.undone)
            this.bytes -= stepBytes(gone);
        this.undone = [];
        while (this.done.length > 1 && (this.done.length > MAX_STEPS || this.bytes > MAX_BYTES)) {
            const oldest = this.done.shift();
            if (oldest !== undefined)
                this.bytes -= stepBytes(oldest);
        }
    }
    takeUndo() {
        const step = this.done.pop() ?? null;
        if (step !== null)
            this.undone.push(step);
        return step;
    }
    takeRedo() {
        const step = this.undone.pop() ?? null;
        if (step !== null)
            this.done.push(step);
        return step;
    }
    get canUndo() {
        return this.done.length > 0;
    }
    get canRedo() {
        return this.undone.length > 0;
    }
    clear() {
        this.done = [];
        this.undone = [];
        this.bytes = 0;
    }
}
exports.History = History;
/** A copy of part of a picture. */
function copyRect(source, rect) {
    const out = new OffscreenCanvas(rect.w, rect.h);
    if (source !== null)
        out.getContext('2d')?.drawImage(source, -rect.x, -rect.y);
    return out;
}
/** Put a patch back: that part of the picture becomes exactly what the patch holds. */
function restoreRect(target, rect, patch) {
    const ctx = target.getContext('2d');
    if (ctx === null)
        return;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(rect.x, rect.y, rect.w, rect.h);
    ctx.drawImage(patch, rect.x, rect.y);
    ctx.restore();
}
