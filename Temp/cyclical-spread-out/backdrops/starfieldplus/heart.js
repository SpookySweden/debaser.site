"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.KNOT_WHITE = exports.KNOT_DARK = exports.HEART_LEAST = exports.HEART_REACH = exports.HEART_MOST = void 0;
exports.drawHeart = drawHeart;
/**
 * THE HEART (CYCLICAL OMEGA, R1207-02; Luke, 2026-12-07: "some black holes like galactic centre supermassive ones to feel
 * truly supermassive"): how a giant black hole (`Hole.giant`) is drawn, as `r`, its black disc's radius on the screen, grows:
 * - under a cell and a bit: one bright cell in a warm dithered glow, the one thing seen from anywhere in its galaxy;
 * - a few cells: a warm smudge with a dark middle;
 * - bigger: a black disc with a thin bright rim, round it up to five nested dotted rings of hot matter, the inner ones faster,
 *   each brighter on the side coming toward you, its far half behind the disc and its near half across it; and a dithered glow
 *   over about the disc's own radius, on empty sky alone.
 * The rings lie in one plane of their own in space, so they open and close as you go round it. What bends the sky round it is
 * `bendRim` (`lensing.ts`), before this is drawn. Dots and dithers only (the art rule).
 */
const engine_1 = require("../engine");
const on_page_1 = require("./on-page");
/** The biggest its disc's radius gets, as a part of the screen's height: a close pass shows rim and rings, not a black screen. */
exports.HEART_MOST = 0.3;
/** How far from its middle anything of it is drawn, in disc radii (and at least HEART_LEAST cells). */
exports.HEART_REACH = 3.3;
exports.HEART_LEAST = 14;
/** Each ring: how far out (disc radii), and the disc radius (cells) it is whole at. Nearest the disc first. */
const RINGS = [
    { out: 1.45, from: 5 },
    { out: 1.85, from: 12 },
    { out: 2.3, from: 2.4 },
    { out: 2.75, from: 8 },
    { out: 3.2, from: 20 },
];
/** The plane the rings turn in: tipped this much from the galaxy's own. */
const TIP = 0.42;
const P = { x: Math.cos(0.7), y: 0, z: Math.sin(0.7) };
const Q = { x: -Math.sin(0.7) * Math.cos(TIP), y: Math.sin(TIP), z: Math.cos(0.7) * Math.cos(TIP) };
/** How fast the ring at two radii goes round (radians a second); the others by Kepler's law. */
const SPEED = 0.5;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((n) => (n + 0.5) / 16);
const clamp01 = (v) => (v > 0 ? (v < 1 ? v : 1) : 0);
/** How far a knot (`HeartLook.knot`) reaches before the one dark cell shows in its middle. */
exports.KNOT_DARK = 5;
/** How far a knot's white reaches from its middle, in cells: five cells across, and what is past it dithered gold. */
exports.KNOT_WHITE = 2.3;
/** A disc this many cells in radius and smaller gives way to a knot's white, whole at the second (the disc's rim was there). */
const KNOT_FROM = 1.2;
const KNOT_WHOLE = 0.6;
/** A number from 0 to 1 for a dot, the same every frame. */
const SPECKS = Float32Array.from({ length: 1024 }, (_, n) => {
    const v = Math.sin(n * 12.9898 + 4.1414) * 43758.5453;
    return v - Math.floor(v);
});
const speck = (n) => SPECKS[n & 1023];
/** How many shades a ring's dots, and the glow, are drawn in (worked out once a frame, not once a dot). */
const SHADES = 32;
const ringShades = new Uint32Array(SHADES + 1);
const glowShades = new Uint32Array(SHADES + 1);
/** The part of a ring of `size` cells' radius that shows at a disc of `r` cells: 0 none, 1 whole. */
const ringShown = (from, r) => clamp01((r - from * 0.7) / (from * 0.3));
/** Draws a giant hole's heart over `pixels` (its far side first). `ink`, when given, is filled with every colour it put down. */
function drawHeart(pixels, w, h, look, ink) {
    const { cx, cy, r, camera, clock, colour, white, black } = look;
    if (!(r > 0))
        return;
    const put = (x, y, c) => {
        if (x < 0 || x >= w || y < 0 || y >= h)
            return;
        pixels[y * w + x] = c;
        ink?.add(c);
    };
    // Seen from outside its galaxy: white-hot gold, its middle over whatever is there, one dark cell in it.
    const knot = look.knot ?? 0;
    const risen = clamp01(look.risen ?? 1);
    const gold = knot > 0 ? (0, engine_1.mix)(colour, white, 0.25 * risen) : colour;
    // The glow: over about its own radius (a couple of cells at the least), on empty sky alone.
    const hot = (0, engine_1.mix)(colour, white, 0.3);
    // Far off it is spread wider and brighter for its size: the galaxy's lighthouse, found from anywhere.
    const beacon = 1 - clamp01((r - 3) / 9);
    const glowTo = Math.max(r * 2, r + 2 + 8 * beacon, knot);
    const glowOver = glowTo - r;
    // Big, only every other cell of every other row is lit, as a nebula's are; coming up to that size the others go out.
    const sparse = clamp01((r - 14) / 12);
    const step = sparse >= 1 ? 2 : 1;
    // Four shades and a little, so it is told from whatever else is drawn.
    for (let k = 0; k <= SHADES; k += 1)
        glowShades[k] = (0, on_page_1.overPage)(black, gold, 0.16 + 0.12 * Math.floor((k / SHADES) * 4) + 0.3 * beacon * (k / SHADES));
    const y0 = Math.max(0, Math.floor(cy - glowTo));
    const y1 = Math.min(h - 1, Math.ceil(cy + glowTo));
    for (let y = step === 2 ? (y0 + 1) & ~1 : y0; y <= y1; y += step) {
        const dy = y + 0.5 - cy;
        const half = Math.sqrt(Math.max(0, glowTo * glowTo - dy * dy));
        const x0 = Math.max(0, Math.floor(cx - half));
        const x1 = Math.min(w - 1, Math.ceil(cx + half));
        const shift = step === 2 ? (y >> 1) & 1 : 0;
        for (let x = step === 2 ? ((x0 + 1) & ~1) + shift : x0; x <= x1; x += step) {
            const i = y * w + x;
            if (pixels[i] !== 0)
                continue;
            const dx = x + 0.5 - cx;
            const d2 = dx * dx + dy * dy;
            if (d2 <= r * r || d2 >= glowTo * glowTo)
                continue;
            const near = 1 - (Math.sqrt(d2) - r) / glowOver;
            // Falling off as it goes: near to the power 1.6, or so.
            const fall = near * (0.35 + 0.65 * near);
            let lit = fall;
            if (step === 1 && sparse > 0 && ((y & 1) !== 0 || ((x - ((y >> 1) & 1)) & 1) !== 0))
                lit *= 1 - sparse;
            const bayer = step === 2 ? BAYER[((x >> 1) & 3) + (((y >> 1) & 3) << 2)] : BAYER[(x & 3) + ((y & 3) << 2)];
            if (lit * (1.1 + 0.2 * beacon) <= bayer)
                continue;
            put(x, y, glowShades[Math.floor(fall * SHADES)]);
        }
    }
    if (r < 1.2) {
        // One bright cell, and the arms of its light.
        const [x, y] = [Math.floor(cx), Math.floor(cy)];
        const arm = (0, on_page_1.overPage)(black, hot, 0.8);
        put(x - 1, y, arm);
        put(x + 1, y, arm);
        put(x, y - 1, arm);
        put(x, y + 1, arm);
        if (knot > 0) {
            // Its white, as far as `KNOT_WHITE`: out of the rim of the disc that was there, whitening as that shrinks away.
            const solid = Math.min(exports.KNOT_WHITE, Math.max(1, knot * 0.4));
            const whole = risen * clamp01((KNOT_FROM - r) / (KNOT_FROM - KNOT_WHOLE));
            const hottest = (0, engine_1.mix)(gold, white, 0.8 * whole);
            for (let oy = -2; oy <= 2; oy += 1)
                for (let ox = -2; ox <= 2; ox += 1) {
                    const far = Math.hypot(ox, oy);
                    if (far <= solid)
                        put(x + ox, y + oy, (0, on_page_1.overPage)(black, hottest, 0.82 + 0.18 * whole));
                }
        }
        put(x, y, knot >= exports.KNOT_DARK && look.undark !== true ? black : (0, engine_1.mix)(hot, white, 0.6 + 0.4 * clamp01(look.light)));
        return;
    }
    // The rings' plane as this camera sees it (the hole is far enough that a ring is an ellipse).
    const px = P.x * camera.rx + P.y * camera.ry + P.z * camera.rz;
    const py = -(P.x * camera.ux + P.y * camera.uy + P.z * camera.uz);
    const pz = P.x * camera.fx + P.y * camera.fy + P.z * camera.fz;
    const qx = Q.x * camera.rx + Q.y * camera.ry + Q.z * camera.rz;
    const qy = -(Q.x * camera.ux + Q.y * camera.uy + Q.z * camera.uz);
    const qz = Q.x * camera.fx + Q.y * camera.fy + Q.z * camera.fz;
    const ringDots = (far) => {
        for (let k = 0; k < RINGS.length; k += 1) {
            const { out, from } = RINGS[k];
            const shown = ringShown(from, r);
            if (shown <= 0.04)
                continue;
            const size = r * out;
            const dots = Math.max(14, Math.min(900, Math.round(size * 4)));
            const turn = clock * SPEED * Math.pow(2 / out, 1.5) + k * 1.9;
            const base = (0, engine_1.mix)(colour, white, 0.45 * (1 - k / RINGS.length));
            for (let n = 0; n <= SHADES; n += 1)
                ringShades[n] = (0, on_page_1.overPage)(black, base, n / SHADES);
            // Round it a dot at a time, each turned a step on from the last.
            const [stepC, stepS] = [Math.cos((Math.PI * 2) / dots), Math.sin((Math.PI * 2) / dots)];
            let [nextC, nextS] = [Math.cos(turn), Math.sin(turn)];
            for (let d = 0; d < dots; d += 1) {
                const [c, s] = [nextC, nextS];
                nextC = c * stepC - s * stepS;
                nextS = s * stepC + c * stepS;
                if (pz * c + qz * s > 0 !== far)
                    continue;
                // Each dot a little in or out of its ring's line, so a big ring is a band of matter and not a wire.
                const stray = size * (0.95 + 0.1 * speck(d * 5 + k));
                // Coming toward you (the way it goes round, against the way you look): brighter; clumps of it, brighter and fainter.
                const toward = pz * s - qz * c;
                const come = 0.5 + 0.5 * toward;
                const clump = 0.7 + 0.2 * Math.sin((d / dots) * Math.PI * 10 + k * 4.1) + 0.1 * speck(d * 3 + k);
                const shine = (0.3 + 0.7 * come * (0.35 + 0.65 * come)) * clump * shown;
                // (One with no light yet is no dot.)
                const shade = Math.round(shine * SHADES);
                if (shade > 0)
                    put(Math.floor(cx + (px * c + qx * s) * stray), Math.floor(cy + (py * c + qy * s) * stray), ringShades[shade]);
            }
        }
    };
    ringDots(true);
    // The disc, true black, and its rim, brightest on the side the hot matter comes toward you.
    const rimCol = (0, engine_1.mix)((0, engine_1.mix)(colour, white, 0.2), white, 0.8 * clamp01(look.light));
    const lean = Math.hypot(pz, qz) || 1;
    const tx = (-px * qz + qx * pz) / lean;
    const ty = (-py * qz + qy * pz) / lean;
    const edge = r + 1;
    const dy0 = Math.max(0, Math.floor(cy - edge));
    const dy1 = Math.min(h - 1, Math.ceil(cy + edge));
    for (let y = dy0; y <= dy1; y += 1) {
        const dy = y + 0.5 - cy;
        const outer = Math.sqrt(Math.max(0, edge * edge - dy * dy));
        const inner = Math.abs(dy) < r ? Math.sqrt(r * r - dy * dy) : -1;
        const from = Math.max(0, inner < 0 ? w : Math.ceil(cx - inner - 0.5));
        const to = inner < 0 ? -1 : Math.min(w - 1, Math.floor(cx + inner - 0.5));
        if (to >= from)
            pixels.fill(black, y * w + from, y * w + to + 1);
        for (let x = Math.max(0, Math.ceil(cx - outer - 0.5)); x <= Math.min(w - 1, Math.floor(cx + outer - 0.5)); x += 1) {
            if (x >= from && x <= to) {
                x = to;
                continue;
            }
            const side = (x + 0.5 - cx) * tx + dy * ty;
            put(x, y, (0, on_page_1.overPage)(black, rimCol, 0.82 + 0.18 * Math.max(-1, Math.min(1, side / r))));
        }
    }
    ink?.add(black);
    ringDots(false);
}
