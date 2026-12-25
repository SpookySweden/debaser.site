"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PASSING_TOLD = void 0;
exports.dustPassing = dustPassing;
/**
 * THE NEAR WAYS, 3: THE NEAREST CRUMBS GO BY. In the dust of the worlds' plane, what comets and belts leave close to the camera: on every scale so many to a box, where the dust is as thick as that, each in its own place
 * about its sun and lit by it, the more the nearer it stands before it. A roll brings one through them: those a box away go by, and the next smaller ones come up.
 *
 * Pure: no clock, no chance. (The even light and the far grains: `system-dust.ts`; the suns on the way, laid the same way: `one-light.ts`.)
 */
const system_dust_1 = require("./system-dust");
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** A box's own numbers, the same for everybody: 0 to 1. */
const placed = (a, b, c, d) => {
    let h = Math.imul(a, 0x9e3779b1) ^ Math.imul(b, 0x85ebca6b) ^ Math.imul(c, 0xc2b2ae35) ^ Math.imul(d, 0x27d4eb2f);
    h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
    h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
    return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
};
/** To a box so many at the most; seen from so many boxes off, whole from `whole`; the brightest is so bright. */
const CRUMBS = { box: 14, from: 2.1, whole: 1.4, light: 0.85 };
/** For a check: how many were laid in the last picture. */
exports.PASSING_TOLD = { laid: 0 };
/** (sx, sy, sz): the dust's sun from the camera. `goal`: how far off what one goes to is. Never on a world (`kept`: a mark for every cell, or null). */
function dustPassing(pixels, w, h, dust, camera, sx, sy, sz, goal, share, ink, kept) {
    exports.PASSING_TOLD.laid = 0;
    if (dust.system === null || dust.far <= 0 || !(goal > 0))
        return;
    const { far, plane } = dust, inside = share * (1 - smooth(0.6, system_dust_1.FINE, Math.hypot(sx, sy, sz) / far));
    if (inside <= 0)
        return;
    const { fx, fy, fz, rx, ry, rz, ux, uy, uz, focal } = camera;
    const thin = dust.soft[1], top = Math.floor(Math.log2(goal)), rungs = system_dust_1.RUNGS / far, first = 1 / Math.max(1e-6, dust.much), crowd = Math.min(1, 0.3 + dust.much ** 0.4);
    const ir = ink & 255, ig = (ink >>> 8) & 255, ib = (ink >>> 16) & 255;
    const lay = (at, l) => {
        const was = pixels[at];
        if (kept !== null && kept[at] === 1)
            return;
        pixels[at] = (0xff000000 | (Math.max((was >>> 16) & 255, ib * l) << 16) | (Math.max((was >>> 8) & 255, ig * l) << 8) | Math.max(was & 255, ir * l)) >>> 0;
    };
    for (let level = top - 3; level <= top + 1; level += 1) {
        const box = 2 ** level, part = inside * CRUMBS.light * smooth(0.08, 0.2, box / goal) * (1 - smooth(1.4, 3, box / goal));
        if (part <= 0.02)
            continue;
        const bx = Math.floor(-sx / box), by = Math.floor(-sy / box), bz = Math.floor(-sz / box);
        for (let i = bx - 2; i <= bx + 2; i += 1)
            for (let j = by - 2; j <= by + 2; j += 1)
                for (let k = bz - 2; k <= bz + 2; k += 1) {
                    // (A box wholly behind one, or too far off, has none to be seen.)
                    const mx = (i + 0.5) * box + sx, my = (j + 0.5) * box + sy, mz = (k + 0.5) * box + sz, reach = CRUMBS.from + 0.87;
                    if (mx * fx + my * fy + mz * fz < -0.87 * box || mx * mx + my * my + mz * mz > reach * reach * box * box)
                        continue;
                    for (let one = 0; one < CRUMBS.box; one += 1) {
                        const salt = level * 1024 + one * 8, x = (i + placed(i, j, k, salt)) * box, y = (j + placed(i, j, k, salt + 1)) * box, z = (k + placed(i, j, k, salt + 2)) * box;
                        const dx = x + sx, dy = y + sy, dz = z + sz, depth = dx * fx + dy * fy + dz * fz;
                        if (depth < box * 0.04)
                            continue;
                        const px = Math.floor(w / 2 + ((dx * rx + dy * ry + dz * rz) / depth) * focal), py = Math.floor(h / 2 - ((dx * ux + dy * uy + dz * uz) / depth) * focal);
                        if (px < 1 || py < 1 || px >= w - 1 || py >= h - 1)
                            continue;
                        const r = Math.sqrt(x * x + y * y + z * z), n = (r * rungs) | 0, m = n * 3;
                        if (n >= system_dust_1.RUNGS)
                            continue;
                        const over = (x * plane[m] + y * plane[m + 1] + z * plane[m + 2]) / Math.max(1e-9, r) / system_dust_1.HIGH;
                        if (placed(i, j, k, salt + 3) > Math.min(1, 0.25 + 0.6 * thin[n] * first) * crowd * Math.exp(-over * over * 0.25))
                            continue;
                        const near = Math.sqrt(dx * dx + dy * dy + dz * dz) / box, before = (x * dx + y * dy + z * dz) / Math.max(1e-12, r * near * box);
                        const light = part * (1 - smooth(CRUMBS.whole, CRUMBS.from, near)) * Math.min(1, 0.3 / near + 0.12) * (0.55 + 0.45 * Math.max(0, -before));
                        if (light < 0.06)
                            continue;
                        exports.PASSING_TOLD.laid += 1;
                        const at = py * w + px;
                        lay(at, light);
                        if (near < 0.4) {
                            lay(at + 1, light * 0.8);
                            lay(at + w, light * 0.8);
                            lay(at + w + 1, light * 0.65);
                        }
                    }
                }
    }
}
