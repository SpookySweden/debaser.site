"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SUN_TOLD = exports.HAZE = exports.raysAt = exports.glareAt = void 0;
exports.raysOf = raysOf;
exports.passingSuns = passingSuns;
/** The veil's radius on a picture `WIDE` cells wide, for our sun at the earth's distance. */
const VEIL = 80;
const WIDE = 600;
/** How many cells of veil a sun of `light` Suns has at `au` earth-distances, on a picture `w` wide. */
const glareAt = (light, au, w) => VEIL * (w / WIDE) * Math.min(3, (light / Math.max(1e-6, au * au)) ** 0.25);
exports.glareAt = glareAt;
/**
 * How far its rays go (cells). A bright point on a plate grows with the LOGARITHM of its light (that is how suns' brightness was first measured from photographs): so much for every ten times as much.
 * So it grows by the same with every roll, from the first one a thousand light-years off to the last; close by, the eye's own veil comes on top. The first is past the brightest far star's, for the picture is
 * exposed for the one one goes to.
 */
const raysAt = (light, au, w) => (w / WIDE) * Math.max(7, RAYS.first + RAYS.ten * (Math.log10(light / Math.max(1e-6, au * au)) + RAYS.from)) + 0.5 * (0, exports.glareAt)(light, au, w);
exports.raysAt = raysAt;
const RAYS = { first: 14, ten: 4.4, from: 10.2 };
/** A sun is a hard point, never a ball of mist: its light in its own colour reaches so far round it, as a share of its rays. */
exports.HAZE = 0.22;
/** For a check: the light that came from it in the last picture (Suns, the earth's distance), and how far its rays went. */
exports.SUN_TOLD = { light: 0, au: 0, rays: 0 };
/** The rays of a sun at a cell: four long, four short between them, each fading outward. `put`: a cell from the sun's own, and how much of its light. */
function raysOf(long, put) {
    for (let s = 1; s <= long; s += 1) {
        const share = Math.min(1, long - s + 0.2) * (1 - s / (long + 1)) ** 1.7;
        put(s, 0, share);
        put(-s, 0, share);
        put(0, s, share);
        put(0, -s, share);
    }
    const between = long * 0.3;
    for (let s = 1; s <= between; s += 1) {
        const share = 0.55 * Math.min(1, between - s + 0.2) * (1 - s / (between + 1)) ** 1.7;
        put(s, s, share);
        put(-s, s, share);
        put(s, -s, share);
        put(-s, -s, share);
    }
}
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** A number of a place's own (0 to 1), the same for everybody. */
const placed = (a, b, c, d, salt) => {
    let h = Math.imul(a, 0x9e3779b1) ^ Math.imul(b, 0x85ebca6b) ^ Math.imul(c, 0xc2b2ae35) ^ Math.imul(d + 77, 0x27d4eb2f) ^ Math.imul(salt + 1, 0x165667b1);
    h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
    h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
    return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
};
/** Suns stand no nearer each other than this (the galaxy's units). */
const APART = 0.12;
/**
 * THE SUNS ON THE WAY. A galaxy has a thousand million times as many suns as can be gone to; from so far off only the great ones are seen, from nearer lesser ones too, and there are the more of a
 * kind the less it shines: so on every scale about as many are bright enough to see. Laid so: at each scale a sun to a box of space (fewer where the galaxy's suns are thin), as bright as makes it plain from
 * across its box. Each stands where it stands, for everybody; one goes by those at one's own distance from the goal, and the greater ones farther off hang back. None nearer the goal than a quarter of a box.
 */
function passingSuns(pixels, w, h, camera, seed, crowd, goal, share, inks, kept) {
    if (share <= 0 || crowd <= 0)
        return;
    const { focal } = camera;
    const away = Math.hypot(goal.x - camera.x, goal.y - camera.y, goal.z - camera.z);
    const top = Math.log2(Math.max(1e-6, away));
    const lay = (px, py, ink, light) => {
        if (px < 0 || py < 0 || px >= w || py >= h)
            return;
        const at = py * w + px, was = pixels[at];
        if (kept !== null && kept[at] === 1)
            return;
        pixels[at] = (0xff000000 | (Math.max((was >>> 16) & 255, ((ink >>> 16) & 255) * light) << 16) | (Math.max((was >>> 8) & 255, ((ink >>> 8) & 255) * light) << 8) | Math.max(was & 255, (ink & 255) * light)) >>> 0;
    };
    for (let level = Math.floor(top) - 4; level <= Math.floor(top) + 2; level += 1) {
        const box = 2 ** level;
        const part = share * smooth(0.07, 0.18, box / away) * (1 - smooth(2, 4, box / away)) * smooth(APART, APART * 2, box);
        if (part <= 0.02)
            continue;
        const bx = Math.floor(camera.x / box), by = Math.floor(camera.y / box), bz = Math.floor(camera.z / box);
        for (let i = bx - 2; i <= bx + 2; i += 1)
            for (let j = by - 2; j <= by + 2; j += 1)
                for (let k = bz - 2; k <= bz + 2; k += 1) {
                    if (placed(i, j, k, level, seed) > crowd)
                        continue;
                    const x = (i + placed(i, j, k, level, seed + 1)) * box, y = (j + placed(i, j, k, level, seed + 2)) * box, z = (k + placed(i, j, k, level, seed + 3)) * box;
                    const dx = x - camera.x, dy = y - camera.y, dz = z - camera.z;
                    const depth = dx * camera.fx + dy * camera.fy + dz * camera.fz;
                    if (depth < box * 0.03)
                        continue;
                    if (Math.hypot(x - goal.x, y - goal.y, z - goal.z) < box * 0.25)
                        continue;
                    const sx = Math.floor(w / 2 + ((dx * camera.rx + dy * camera.ry + dz * camera.rz) / depth) * focal), sy = Math.floor(h / 2 - ((dx * camera.ux + dy * camera.uy + dz * camera.uz) / depth) * focal);
                    if (sx < -6 || sy < -6 || sx > w + 6 || sy > h + 6)
                        continue;
                    const near = Math.hypot(dx, dy, dz) / box;
                    const strong = 0.5 + placed(i, j, k, level, seed + 4);
                    const light = part * (1 - smooth(1.5, 2.1, near)) * Math.min(0.8, (0.42 * strong) / near + 0.25);
                    if (light < 0.05)
                        continue;
                    const ink = inks[Math.floor(placed(i, j, k, level, seed + 5) * inks.length)];
                    lay(sx, sy, ink, light);
                    // (None as bright as the one one goes to.)
                    const arm = Math.min(3, (0.8 * strong) / near);
                    for (let s = 1; s <= arm; s += 1) {
                        const fades = light * 0.75 * (1 - s / (arm + 1));
                        lay(sx - s, sy, ink, fades);
                        lay(sx + s, sy, ink, fades);
                        lay(sx, sy - s, ink, fades);
                        lay(sx, sy + s, ink, fades);
                    }
                }
    }
}
