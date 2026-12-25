"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.KERNEL = void 0;
exports.drawComing = drawComing;
const hearth_coming_kernel_1 = require("./hearth-coming-kernel");
/** The switch: false, and it is never asked; and which way it was drawn last (the checks). */
exports.KERNEL = { on: true, last: '' };
let kernel;
let rooms = null;
const [HEARTS, LEVELS, PLACES] = [1024, 512, 16];
function kernelNow() {
    if (kernel !== undefined)
        return kernel;
    try {
        const bytes = Uint8Array.from(atob(hearth_coming_kernel_1.COMING), (c) => c.charCodeAt(0));
        kernel = new WebAssembly.Instance(new WebAssembly.Module(bytes)).exports;
    }
    catch {
        // (No WebAssembly here, or none that takes four at a time.)
        kernel = null;
    }
    return kernel;
}
function roomsFor(k, n, cells, pattern) {
    if (rooms !== null && rooms.n === n && rooms.cells === cells)
        return rooms;
    const at = k.make(n, cells);
    if (at === 0)
        return null;
    const { buffer } = k.memory;
    const [table, step] = [at + 64 * 8, at + 64 * 8 + HEARTS * 16];
    rooms = { n, cells, numbers: new Float64Array(buffer, at, 64), table: new Float32Array(buffer, table, HEARTS * 4), step: new Float32Array(buffer, step, LEVELS * PLACES), dress: new Uint32Array(buffer, k.dress(), n * n), picture: new Uint32Array(buffer, k.picture(), cells), heart: null };
    // (The page's pattern has a place's levels together; here a level's places are, four beside each other.)
    for (let q = 0; q < PLACES; q += 1)
        for (let level = 0; level < LEVELS; level += 1)
            rooms.step[level * PLACES + q] = pattern[q * LEVELS + level];
    return rooms;
}
/** Draws it (with no dress, a giant's glow alone); whether it did. `box`: how wide the dress is, in the galaxy's radii; `edge`: how far out the disc goes, squared. */
function drawComing(pixels, w, h, camera, unit, d, heart, by, ground, pattern, box, edge) {
    exports.KERNEL.last = 'plain';
    const k = exports.KERNEL.on ? kernelNow() : null;
    if (k === null)
        return false;
    const n = d === null ? 2 : d.n;
    const r = roomsFor(k, n, w * h, pattern);
    if (r === null)
        return false;
    if (heart !== null && r.heart !== heart.a) {
        for (let i = 0; i < HEARTS; i += 1)
            for (let c = 0; c < 3; c += 1)
                r.table[i * 4 + c] = heart.a[i * 3 + c];
        r.heart = heart.a;
    }
    const inv = 1 / camera.focal;
    r.numbers.set([
        camera.x / unit, camera.y / unit, camera.z / unit, camera.fx, camera.fy, camera.fz, camera.rx * inv, camera.ry * inv, camera.rz * inv, camera.ux * inv, camera.uy * inv, camera.uz * inv,
        heart === null ? 0 : heart.flat, heart === null ? 1 : heart.reach, by, ground, box, d === null ? 0 : edge,
    ]);
    if (d !== null)
        r.dress.set(d.cells);
    r.picture.set(pixels);
    k.draw(w, h, n);
    pixels.set(r.picture);
    exports.KERNEL.last = 'kernel';
    return true;
}
