"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.leastOf = exports.CORE = exports.CRADLE = void 0;
exports.drawCradle = drawCradle;
/**
 * A SUN'S BIRTH, CLOSE UP (Luke, 2026-12-23, told that its first light looked like a rock with a violet glow). A clump of cold gas falls in on itself. Falling makes it warm, so it glows
 * from the inside, dim and red, through its own dust. It was turning a little; drawn in, it turns faster, and what turns too fast to fall lies round it as a flat ring. Then the
 * sun lights, and its own light and wind clear that away from the inside out.
 *
 * PURE: a formula of the sun and the moment (`sun-now.ts` `gathers` and `clears`). Everything is laid dot by dot; it hides what is behind it, as dust does, and is never darker than the sky.
 */
const engine_1 = require("../engine");
const volume_1 = require("./nebula/volume");
/** How far out its ring lies, how wide the clump is at first and at last (in the sun's own radii), and the least such radius it is drawn by (cells) for the sun you are at. (Another's is as small as it is.) */
exports.CRADLE = { ring: 8.5, wide: 4.6, close: 1.9, least: 2.6 };
const BAYER = Float32Array.from([0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], (n) => (n + 0.5) / 16);
const clamp = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t);
const smooth = (a, b, x) => clamp((x - a) / (b - a)) ** 2 * (3 - 2 * clamp((x - a) / (b - a)));
/** The light of its core as the sun comes out of it. */
exports.CORE = (0, engine_1.pixel)(255, 222, 160);
/**
 * The least radius (cells) the cradle of the sun you are at is drawn by, its own being `radius` and its worlds going `way` cells out from it: enough to be seen, but its ring is never wider than their ways, for they are
 * made of it. (Held at `CRADLE.least` however far off you were, it stood as a red oval over the whole galaxy when a sun lit up as you rolled out, 2026-12-25.)
 */
const leastOf = (way) => Math.min(exports.CRADLE.least, way / exports.CRADLE.ring);
exports.leastOf = leastOf;
/** `least`: `leastOf`, for the sun you are at. `half`: what lies behind the sun, before it, or all (there is no sun yet). `axis`: what its worlds go round, so its ring lies as their orbits do. */
function drawCradle(pixels, w, h, cx, cy, radius, ways, axis, seed, gathers, clears, clock, ground, half, least = 0) {
    const r = Math.max(least, radius);
    if (r * exports.CRADLE.ring < 1.5)
        return;
    const lit = half === 'all' ? gathers : 1;
    const inks = [(0, engine_1.mix)(ground, (0, engine_1.pixel)(74, 26, 28), 0.7), (0, engine_1.pixel)(92, 32, 30), (0, engine_1.pixel)(134, 46, 34), (0, engine_1.pixel)(184, 72, 40), (0, engine_1.pixel)(230, 116, 58), (0, engine_1.pixel)(255, 176, 96), (0, engine_1.pixel)(255, 226, 168)];
    // The ring's plane, as it is seen: its axis in the picture's frame (right, down, toward you), never quite edge on.
    let [nx, ny, nz] = [axis[0] * ways.rx + axis[1] * ways.ry + axis[2] * ways.rz, -(axis[0] * ways.ux + axis[1] * ways.uy + axis[2] * ways.uz), -(axis[0] * ways.fx + axis[1] * ways.fy + axis[2] * ways.fz)];
    if (nz < 0)
        [nx, ny, nz] = [-nx, -ny, -nz];
    nz = Math.max(0.24, nz);
    const flat = Math.hypot(nx, ny);
    const keep = flat > 1e-6 ? Math.sqrt(Math.max(0, 1 - nz * nz)) / flat : 0;
    [nx, ny] = [nx * keep, ny * keep];
    // (Drawn in, it spreads into its ring; once lit, the sun clears it from the inside out.)
    const ring = half === 'all' ? smooth(0.15, 0.95, gathers) : smooth(0, 0.55, clears);
    const inner = half === 'all' ? 1.5 : 1.25 + 5.6 * (1 - clears) ** 1.3;
    const outer = exports.CRADLE.ring * (half === 'all' ? 0.55 + 0.45 * gathers : 1);
    const clump = half === 'all' ? exports.CRADLE.wide + (exports.CRADLE.close - exports.CRADLE.wide) * gathers : exports.CRADLE.close + 2.4 * (1 - clears);
    const wrap = half === 'all' ? 1 : smooth(0.4, 0.98, clears);
    const far = Math.max(outer, clump * 1.3) * r;
    const [x0, x1] = [Math.max(0, Math.floor(cx - far)), Math.min(w - 1, Math.ceil(cx + far))];
    const [y0, y1] = [Math.max(0, Math.floor(cy - far)), Math.min(h - 1, Math.ceil(cy + far))];
    const own = (seed % 89) * 0.7;
    for (let y = y0; y <= y1; y += 1) {
        const v = (y + 0.5 - cy) / r;
        for (let x = x0; x <= x1; x += 1) {
            const u = (x + 0.5 - cx) / r;
            const dither = BAYER[((y & 3) << 2) + (x & 3)];
            const toward = -(nx * u + ny * v) / nz;
            let [cover, warm] = [0, 0];
            const out = Math.sqrt(u * u + v * v + toward * toward);
            if (ring > 0 && out > inner && out < outer && (half === 'all' || (toward > 0) === (half === 'front'))) {
                // (Its lanes run round it; it goes round, the whole of it slowly.)
                const [cu, cv] = [u / out, v / out];
                const lanes = (0, volume_1.noise)(out * 2.3 + own, cu * 1.3 + clock * 0.02, cv * 1.3 + 7);
                const fine = (0, volume_1.noise)(out * 6.5 + own, cu * 4 + 3, cv * 4 - clock * 0.05);
                cover = ring * smooth(inner, inner * 1.25 + 0.2, out) * (1 - smooth(outer * 0.55, outer, out)) * (0.25 + 1.25 * lanes) * (0.72 + 0.56 * fine);
                warm = lit * (1.5 / out) ** 0.95 * (0.55 + 0.75 * lanes);
            }
            // The clump itself: thick in its middle, ragged at its edge, lit from within. (Once the sun has lit it lies behind it, so the sun grows out of its light.)
            const d = Math.sqrt(u * u + v * v);
            if (wrap > 0 && half !== 'front' && d < clump * 1.3) {
                const q = (d / clump) * (0.6 + 0.8 * (0, volume_1.many)(u * 0.55 + own, v * 0.55 + clock * 0.015, 3.3 + clock * 0.01, 4));
                if (q < 1) {
                    const thick = wrap * (1 - q) ** 0.8 * 1.5;
                    const inside = lit * (1.3 * (1 - q) ** 1.7 + 0.1);
                    warm = cover > 0 ? Math.max(warm * 0.8, inside) : inside;
                    cover = Math.max(cover, thick);
                }
            }
            if (cover <= 0.06 + 0.86 * dither)
                continue;
            const tone = clamp(warm) * (inks.length - 1);
            const low = tone | 0;
            pixels[y * w + x] = inks[Math.min(inks.length - 1, tone - low > dither ? low + 1 : low)];
        }
    }
}
