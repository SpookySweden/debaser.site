"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SLIDING = exports.inked = void 0;
exports.waysOf = waysOf;
exports.standing = standing;
exports.slideAll = slideAll;
const slide_kernel_1 = require("./slide-kernel");
/**
 * Whether a speck has its own ink yet, `part` 256ths of its way (else its twin's): one after another, dealt by its number, so that the web's tones go over as its places do. All of them at once
 * was a tick of the whole web each time a set took over (at 44:43 of one hour 6,300 of 15,400 lit cells in one picture).
 */
const inked = (i, part) => Math.imul(i + 1, 0x9e3779b1) >>> 24 < part;
exports.inked = inked;
/** Only for two sets on one grid (nearly always): there every place on the way is a whole 256th. */
function waysOf(now, was) {
    if (was.wide !== now.wide || was.tall !== now.tall || now.pair === null || now.taken === null)
        return null;
    const { n, wide, tall, pair, taken } = now;
    const [x, dx, y, dy, late] = [0, 1, 2, 3, 4].map(() => new Int16Array(n));
    const had = now.ink.slice(0, n);
    for (let i = 0; i < n; i += 1) {
        const j = pair[i];
        if (j < 0) {
            x[i] = now.x[i];
            y[i] = now.y[i];
            late[i] = now.luck[i];
            continue;
        }
        late[i] = -1;
        had[i] = was.ink[j];
        x[i] = was.x[j];
        y[i] = was.y[j];
        const across = now.x[i] - was.x[j];
        const down = now.y[i] - was.y[j];
        dx[i] = across > wide / 2 ? across - wide : across < -wide / 2 ? across + wide : across;
        dy[i] = down > tall / 2 ? down - tall : down < -tall / 2 ? down + tall : down;
    }
    let many = 0;
    for (let j = 0; j < was.n; j += 1)
        many += 1 - taken[j];
    const gone = new Int32Array(many);
    for (let j = 0, k = 0; j < was.n; j += 1)
        if (taken[j] === 0)
            gone[k++] = j;
    return { x, dx, y, dy, late, gone, had };
}
/** The ways of a set with none before it (the first of a sky, which may stand for many seconds): every speck where it is. */
function standing(now) {
    const { n } = now;
    return { x: now.x.slice(0, n), dx: new Int16Array(n), y: now.y.slice(0, n), dy: new Int16Array(n), late: new Int16Array(n).fill(-1), gone: new Int32Array(0), had: now.ink.slice(0, n) };
}
/** The switch: false draws them one by one; and which way the last were drawn (the checks). */
exports.SLIDING = { kernel: true, last: '' };
/**
 * Every speck of the set, `part` 256ths of its way, on the cell it is over if none is there: `no` says where one may not be (a spare row above and below), `lit` its ink's look. How many were drawn.
 * Of two that come to one cell the first in the set has it.
 */
function slideAll(pixels, mark, no, lit, laid, ways, part, share, seen) {
    if (exports.SLIDING.kernel) {
        const drawn = byKernel(pixels, mark, no, lit, laid, ways, part, share, seen);
        exports.SLIDING.last = 'kernel';
        if (drawn >= 0)
            return drawn;
    }
    exports.SLIDING.last = 'plain';
    const { n, ink, luck, wide, tall } = laid;
    const { x, dx, y, dy, late, had } = ways;
    const { w, h, by, ox, oy, ws, hs } = seen;
    const [W256, H256] = [wide * 256, tall * 256];
    let drawn = 0;
    for (let i = 0; i < n; i += 1) {
        if (late[i] >= part || luck[i] >= share)
            continue;
        let Y = y[i] * 256 + dy[i] * part;
        if (Y < 0)
            Y += H256;
        else if (Y >= H256)
            Y -= H256;
        let cy = Math.floor((Y / 256 + 0.5) * by - oy);
        if (cy < 0)
            cy += hs;
        if (cy < 1 || cy >= h - 1)
            continue;
        let X = x[i] * 256 + dx[i] * part;
        if (X < 0)
            X += W256;
        else if (X >= W256)
            X -= W256;
        let cx = Math.floor((X / 256 + 0.5) * by - ox);
        if (cx < 0)
            cx += ws;
        if (cx < 1 || cx >= w - 1)
            continue;
        const at = (cy + 1) * w + cx;
        if (no[at] !== 0)
            continue;
        no[at] = 1;
        mark[at - w] = 1;
        pixels[at - w] = lit[(0, exports.inked)(i, part) ? ink[i] : had[i]];
        drawn += 1;
    }
    return drawn;
}
/** The kernel (null: none here), whose ways lie in it, for how many cells, and its lists there. */
let kernel;
const holds = { ways: null, cells: 0, no: new Uint8Array(0), found: new Int32Array(0) };
function kernelNow() {
    if (kernel !== undefined)
        return kernel;
    try {
        const bytes = Uint8Array.from(atob(slide_kernel_1.SLIDE), (c) => c.charCodeAt(0));
        kernel = new WebAssembly.Instance(new WebAssembly.Module(bytes)).exports;
    }
    catch {
        // (No WebAssembly, or none that takes four at a time: one by one.)
        kernel = null;
    }
    return kernel;
}
function byKernel(pixels, mark, no, lit, laid, ways, part, share, { w, h, by, ox, oy, ws, hs }) {
    const k = kernelNow();
    if (k === null)
        return -1;
    const { n, ink, wide, tall } = laid;
    if (holds.ways !== ways || holds.cells !== no.length) {
        const from = k.make(n, no.length);
        if (from === 0)
            return -1;
        // (As `slide.c` has them.)
        const [room, spots] = [(n + 15) & ~15, (no.length + 15) & ~15];
        const { buffer } = k.memory;
        [ways.x, ways.dx, ways.y, ways.dy, ways.late].forEach((list, q) => new Int16Array(buffer, from + q * room * 2, n).set(list));
        // (What is past the end of the last four is late for good.)
        new Int16Array(buffer, from + 4 * room * 2, room).fill(0x7fff, n);
        new Uint8Array(buffer, from + 10 * room, n).set(laid.luck.subarray(0, n));
        Object.assign(holds, { ways, cells: no.length, no: new Uint8Array(buffer, from + 11 * room, no.length), found: new Int32Array(buffer, from + 11 * room + spots, spots * 2) });
    }
    const { found } = holds;
    const { had } = ways;
    holds.no.set(no);
    const many = k.slide(n, part, share, wide, tall, w, h, by, ox, oy, ws, hs);
    for (let q = 0; q < many; q += 1) {
        const at = found[q * 2];
        const i = found[q * 2 + 1];
        no[at] = 1;
        mark[at - w] = 1;
        pixels[at - w] = lit[(0, exports.inked)(i, part) ? ink[i] : had[i]];
    }
    return many;
}
