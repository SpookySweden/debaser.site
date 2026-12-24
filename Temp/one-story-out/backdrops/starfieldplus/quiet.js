"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TONES = exports.QUIET = void 0;
exports.quietLook = quietLook;
exports.spotsOf = spotsOf;
exports.quietInks = quietInks;
exports.drawQuiet = drawQuiet;
/**
 * A SUN IN ITS LONG QUIET LIFE, CLOSE UP (Luke, 2026-12-23, told that it read as a striped planet). A white-hot body; what is seen on it has a cause:
 *
 * - ITS GRAIN. In a sun like ours the last of the way out heat is carried by gas: small cells well up bright, spread, and sink along darker lanes, each gone in minutes, so the
 *   whole face is fine and never still. One a third heavier than ours and up has no such skin: its light comes straight out, and its face is smooth.
 * - ITS RIM IS DARKER AND REDDER: there we look slantwise into its upper, cooler gas.
 * - A SPOT, now and then: where its field holds the gas down, less heat comes up. The lighter the sun, the more and the larger.
 * - A LOOP at its edge, now and then: gas held up by that same field, red against the dark.
 *
 * PURE but for a kept skin, as `giant.ts`: a formula of the sun and the moment, worked out on its ball a few rows a picture. No bands, no ring, no ray.
 */
const engine_1 = require("../engine");
const bloom_1 = require("./bloom");
const giant_1 = require("./giant");
const volume_1 = require("./nebula/volume");
exports.QUIET = {
    /** Places along a side of the ball unfolded, and the rows of it made a picture. */
    side: 160,
    rows: 6,
    /** How wide a cell of its grain is (its radius 1), and how long one lasts (seconds of the gas's own clock). */
    cell: 0.08,
    lasts: 9,
    /** How long a spot and a loop stand, from one to the next in its place. */
    spot: 90,
    loop: 46,
};
const BAYER = Float32Array.from([0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], (n) => (n + 0.5) / 16);
const clamp = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t);
const smooth = (a, b, x) => clamp((x - a) / (b - a)) ** 2 * (3 - 2 * clamp((x - a) / (b - a)));
/** What a sun of this weight (ours: 1) is like in its quiet life. */
function quietLook(seed, weight) {
    const carries = 1 - smooth(1.25, 1.75, weight);
    const small = 1 - smooth(0.35, 0.95, weight);
    return { seed, grain: carries, often: carries * (0.42 + 0.35 * small), large: 1 + 0.7 * small };
}
const skins = new Map();
const way = new Float32Array(3);
const stir = (a, b, c, d) => {
    let h = Math.imul(a, 0x9e3779b1) ^ Math.imul(b, 0x85ebca6b) ^ Math.imul(c, 0xc2b2ae35) ^ Math.imul(d, 0x27d4eb2f);
    h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
    h = Math.imul(h ^ (h >>> 13), 0x297a2d39);
    return (h ^ (h >>> 16)) >>> 0;
};
function spotsOf(look, clock) {
    const spots = [];
    for (let j = 0; j < 4; j += 1) {
        const t = clock / exports.QUIET.spot + (0, giant_1.lot)(look.seed, j, 60);
        const which = Math.floor(t);
        if ((0, giant_1.lot)(look.seed, j, which * 8 + 61) >= look.often)
            continue;
        const on = t - which;
        const dark = smooth(0, 0.18, on) * (1 - smooth(0.7, 1, on));
        if (dark <= 0)
            continue;
        // (In two belts, off its middle; each with a smaller one behind it.)
        const lat = ((0, giant_1.lot)(look.seed, j, which * 8 + 62) < 0.5 ? -1 : 1) * (0.12 + 0.42 * (0, giant_1.lot)(look.seed, j, which * 8 + 63));
        const lon = 6.283 * (0, giant_1.lot)(look.seed, j, which * 8 + 64);
        const wide = look.large * (0.06 + 0.075 * (0, giant_1.lot)(look.seed, j, which * 8 + 65));
        // (And a smaller one beside it.)
        for (let n = 0; n < 2; n += 1) {
            const off = n * wide * 2.4;
            spots.push({ x: Math.cos(lat) * Math.cos(lon + off), y: Math.sin(lat + off * 0.12), z: Math.cos(lat) * Math.sin(lon + off), wide: n === 0 ? wide : wide * 0.55, dark });
        }
    }
    return spots;
}
function rowOf(look, clock, spots, row, into) {
    const { side, cell, lasts } = exports.QUIET;
    const beat = clock / lasts;
    for (let i = 0; i < side; i += 1) {
        (0, giant_1.wayOf)(i, row, side, way);
        const [x, y, z] = way;
        let v = 0.5;
        if (look.grain > 0) {
            const [gx, gy, gz] = [x / cell + 50, y / cell + 50, z / cell + 50];
            const [ix, iy, iz] = [Math.floor(gx), Math.floor(gy), Math.floor(gz)];
            let near = 9;
            let next = 9;
            let strong = 0;
            for (let a = -1; a <= 1; a += 1)
                for (let b = -1; b <= 1; b += 1)
                    for (let c = -1; c <= 1; c += 1) {
                        // (Each cell is born, swells and is gone by itself; the next one stands a little elsewhere.)
                        const own = stir(ix + a, iy + b, iz + c, look.seed);
                        const t = beat + (own & 1023) / 1024;
                        const which = Math.floor(t);
                        const at = stir(own, which, 7, 11);
                        const live = 4 * (t - which) * (1 - t + which);
                        const dx = ix + a + (at & 1023) / 1024 - gx;
                        const dy = iy + b + ((at >>> 10) & 1023) / 1024 - gy;
                        const dz = iz + c + ((at >>> 20) & 1023) / 1024 - gz;
                        const d = Math.sqrt(dx * dx + dy * dy + dz * dz) + 0.55 * (1 - live);
                        if (d < near) {
                            next = near;
                            near = d;
                            strong = live;
                        }
                        else if (d < next)
                            next = d;
                    }
            const lane = smooth(0, 0.42, next - near);
            v = lane * (0.45 + 0.35 * strong + 0.3 * (1 - near) * strong) + 0.32 * ((0, volume_1.noise)(x * 2.1 + 9, y * 2.1, z * 2.1 + look.seed % 89) - 0.5);
            v = 0.5 + (clamp(v) - 0.5) * look.grain;
        }
        let held = 0;
        for (const s of spots) {
            const d = Math.hypot(x - s.x, y - s.y, z - s.z);
            if (d > s.wide * 1.5)
                continue;
            const e = d + s.wide * 0.6 * ((0, volume_1.noise)(x * 19 + 3, y * 19, z * 19 + look.seed % 61) - 0.5);
            held = Math.max(held, s.dark * (0.52 * (1 - smooth(s.wide * 0.86, s.wide, e)) + 0.48 * (1 - smooth(s.wide * 0.42, s.wide * 0.56, e))));
        }
        into[row * side + i] = v - 3 * held;
    }
}
function skinOf(look, clock, still) {
    const { side, rows } = exports.QUIET;
    let skin = skins.get(look.seed);
    if (skin === undefined) {
        if (skins.size > 5)
            skins.delete(skins.keys().next().value);
        const made = () => new Float32Array(side * side).fill(0.5);
        skin = { was: made(), is: made(), next: made(), now: made(), row: 0, beat: clock, made: 0 };
        skins.set(look.seed, skin);
        // (Held still, it is made whole at once; else its grain comes up in half a second, and no picture waits for it.)
        if (still) {
            const spots = spotsOf(look, clock);
            for (let row = 0; row < side; row += 1)
                rowOf(look, clock, spots, row, skin.is);
            skin.was.set(skin.is);
        }
    }
    // (Paused is paused: its clock stands, and so does a grain that has come in.)
    if (still || (skin.made > 1 && skin.beat === clock))
        return skin;
    skin.beat = clock;
    const spots = spotsOf(look, clock);
    for (let k = 0; k < rows && skin.row < side; k += 1, skin.row += 1)
        rowOf(look, clock, spots, skin.row, skin.next);
    if (skin.row >= side) {
        [skin.was, skin.is, skin.next] = [skin.is, skin.next, skin.was];
        skin.made += 1;
        skin.row = 0;
    }
    return skin;
}
/* ------------------------------------------------------------------ drawing it */
exports.TONES = 12;
const LIMB = Float32Array.from({ length: 64 }, (_, n) => 0.13 + 0.87 * ((n + 0.5) / 64) ** 1.05);
/** Its tones: two for its spots, its rim's (a cooler sun's colour), its own, and up to white. `sun`: a sun's colour by its heat, in the way of seeing that is on. */
function quietInks(sun, heat, ground) {
    const own = sun(heat);
    const deep = (0, bloom_1.deepOf)(own);
    const rim = (0, engine_1.mix)(sun(Math.max(0, heat - 0.15)), deep, 0.3);
    const white = (0, engine_1.pixel)(255, 253, 246);
    return Uint32Array.from([(0, engine_1.mix)(ground, deep, 0.62), (0, engine_1.mix)(rim, deep, 0.75), (0, engine_1.mix)(rim, deep, 0.3), rim, (0, engine_1.mix)(rim, own, 0.45), (0, engine_1.mix)(rim, own, 0.8), own, (0, engine_1.mix)(own, white, 0.28), (0, engine_1.mix)(own, white, 0.5), (0, engine_1.mix)(own, white, 0.68), (0, engine_1.mix)(own, white, 0.84), (0, engine_1.mix)(own, white, 0.96)]);
}
/** Draws one: `r` its radius on the picture (cells), `from` the radius it begins to show its grain at, `bright` how much of its light it shows (a newborn's comes up). */
function drawQuiet(pixels, w, h, cx, cy, r, from, look, inks, clock, bright, still = false) {
    const { side } = exports.QUIET;
    const skin = skinOf(look, clock, still);
    const { was, is, now } = skin;
    const part = skin.row / side;
    for (let n = 0; n < now.length; n += 1)
        now[n] = was[n] + (is[n] - was[n]) * part;
    const shows = 0.36 * smooth(from * 0.6, from * 2.6, r);
    const [x0, x1] = [Math.max(0, Math.floor(cx - r)), Math.min(w - 1, Math.ceil(cx + r))];
    const [y0, y1] = [Math.max(0, Math.floor(cy - r)), Math.min(h - 1, Math.ceil(cy + r))];
    const turn = clock * 0.004 + 6.283 * (0, giant_1.lot)(look.seed, 2, 2);
    const [ct, st] = [Math.cos(turn), Math.sin(turn)];
    const lean = 0.5 * ((0, giant_1.lot)(look.seed, 3, 7) - 0.5);
    const [cl, sl] = [Math.cos(lean), Math.sin(lean)];
    for (let y = y0; y <= y1; y += 1) {
        const vy = (y + 0.5 - cy) / r;
        const line = (y & 3) << 2;
        const room = 1 - vy * vy;
        if (room <= 0)
            continue;
        for (let x = x0; x <= x1; x += 1) {
            const vx = (x + 0.5 - cx) / r;
            const m2 = room - vx * vx;
            if (m2 <= 0)
                continue;
            const mu = Math.sqrt(m2);
            const bx = cl * vx + sl * vy;
            const v = (0, giant_1.atWay)(now, side, ct * bx + st * mu, cl * vy - sl * vx, ct * mu - st * bx);
            const tone = clamp(LIMB[(mu * 63.99) | 0] * (0.86 + shows * (v - 0.5) * 1.15) * bright) * (exports.TONES - 1);
            const low = tone | 0;
            pixels[y * w + x] = inks[Math.min(exports.TONES - 1, tone - low > 0.12 + 0.76 * BAYER[line + (x & 3)] ? low + 1 : low)];
        }
    }
    if (r >= 18)
        loops(pixels, w, h, cx, cy, r, look, inks, clock);
}
/** The loops of gas standing at its edge now: a few strands each, from one foot to the other, brightest at the feet. */
function loops(pixels, w, h, cx, cy, r, look, inks, clock) {
    for (let j = 0; j < 3; j += 1) {
        const t = clock / exports.QUIET.loop + (0, giant_1.lot)(look.seed, j, 70);
        const which = Math.floor(t);
        if ((0, giant_1.lot)(look.seed, j, which * 8 + 71) >= look.often * 0.8)
            continue;
        const on = t - which;
        const up = smooth(0, 0.3, on) * (1 - 0.35 * smooth(0.6, 1, on));
        const light = smooth(0, 0.12, on) * (1 - smooth(0.72, 1, on));
        const a = 6.283 * (0, giant_1.lot)(look.seed, j, which * 8 + 72);
        const half = 0.05 + 0.08 * (0, giant_1.lot)(look.seed, j, which * 8 + 73);
        const high = look.large * (0.07 + 0.13 * (0, giant_1.lot)(look.seed, j, which * 8 + 74)) * up;
        const lean = 0.6 * ((0, giant_1.lot)(look.seed, j, which * 8 + 75) - 0.5);
        const ink = (0, engine_1.mix)(inks[3], (0, engine_1.pixel)(238, 74, 52), 0.62);
        for (let strand = 0; strand < 3; strand += 1) {
            const [wide, tall] = [half * (1 - 0.24 * strand), high * (1 - 0.27 * strand)];
            const steps = Math.ceil(2.4 * r * (wide + tall)) + 3;
            let last = -1;
            for (let n = 0; n <= steps; n += 1) {
                const s = n / steps;
                const lift = Math.sin(Math.PI * s);
                const round = a + (2 * s - 1) * wide + lean * lift * tall;
                const out = r * (1 + tall * lift ** 0.8);
                const [x, y] = [Math.floor(cx + Math.cos(round) * out), Math.floor(cy + Math.sin(round) * out)];
                if (x < 0 || x >= w || y < 0 || y >= h || y * w + x === last)
                    continue;
                last = y * w + x;
                if ((x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 < r * r)
                    continue;
                const by = light * (1 - 0.45 * lift) * (1 - 0.2 * strand) * (0.7 + 0.5 * (0, volume_1.noise)(s * 9 + j * 5, clock * 0.25 + strand * 7, which % 97));
                if (by > 0.16 + 0.3 * BAYER[((y & 3) << 2) + (x & 3)])
                    pixels[last] = (0, engine_1.mix)(pixels[last] === 0 ? ink : pixels[last], ink, Math.min(1, by * 1.2));
            }
        }
    }
}
