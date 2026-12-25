"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TONES = exports.SKIN = void 0;
exports.lot = lot;
exports.wayOf = wayOf;
exports.atWay = atWay;
exports.drawGiant = drawGiant;
exports.inksOf = inksOf;
/**
 * A SWOLLEN SUN CLOSE UP (Luke, 2026-12-23, of the first film: it "needs lots of work"). What is seen has a cause:
 *
 * - IT BOILS. Heat is carried up in cells: gas wells up hot in a cell's middle, spreads, cools and sinks along dark lanes. The bigger and thinner the sun, the
 *   fewer and larger its cells (a sun like ours swollen has some dozens, the greatest a handful: Schwarzschild 1975). Each cell is born, swells and fades by itself.
 * - ITS LIMB IS DARK. There we look slantwise into its cooler, upper gas.
 * - IT HAS NO EDGE. Its outer gas thins away, so its rim comes apart in dots and its light goes on outside it.
 * - IT ISN'T ROUND, the less so the fewer its cells, and it lets go of dust in one place at a time, which darkens a part of it.
 *
 * PURE but for a kept skin: a formula of the sun and the moment. A cell's look is worked out on the sun's own ball a few rows a picture (`SKIN.rows`), never for
 * each dot of the screen. No outline, no ring, no ray is drawn.
 */
const engine_1 = require("../engine");
const bloom_1 = require("./bloom");
const volume_1 = require("./nebula/volume");
exports.SKIN = {
    /** Places along a side of the ball unfolded. */
    side: 112,
    /** Rows made a picture, of the skin that comes in while the last one goes out. */
    rows: 4,
};
const BAYER = Float32Array.from([0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], (n) => (n + 0.5) / 16);
const clamp = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t);
const smooth = (a, b, x) => {
    const t = clamp((x - a) / (b - a));
    return t * t * (3 - 2 * t);
};
/** A number 0 to 1 from whole ones. */
function lot(seed, a, b) {
    let h = Math.imul(seed ^ Math.imul(a + 1, 0x9e3779b1), 0x85ebca6b) ^ Math.imul(b + 1, 0x27d4eb2f);
    h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
    h = Math.imul(h ^ (h >>> 13), 0x297a2d39);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
/* ------------------------------------------------------------------ the ball unfolded (eight faces to a square: no poles, no arctangent) */
/** The direction of place (i, j) of a square `n` wide. */
function wayOf(i, j, n, out) {
    let x = ((i + 0.5) / n) * 2 - 1;
    let y = ((j + 0.5) / n) * 2 - 1;
    const z = 1 - Math.abs(x) - Math.abs(y);
    if (z < 0)
        [x, y] = [(1 - Math.abs(y)) * (x < 0 ? -1 : 1), (1 - Math.abs(x)) * (y < 0 ? -1 : 1)];
    const l = 1 / Math.sqrt(x * x + y * y + z * z);
    out[0] = x * l;
    out[1] = y * l;
    out[2] = z * l;
}
/** What `field` (n x n) holds in a direction, blended between its places. */
function atWay(field, n, x, y, z) {
    const s = 1 / (Math.abs(x) + Math.abs(y) + Math.abs(z));
    let u = x * s;
    let v = y * s;
    if (z < 0) {
        const a = (1 - Math.abs(v)) * (u < 0 ? -1 : 1);
        v = (1 - Math.abs(u)) * (v < 0 ? -1 : 1);
        u = a;
    }
    const fx = Math.max(0, Math.min(n - 1.001, (u + 1) * 0.5 * n - 0.5));
    const fy = Math.max(0, Math.min(n - 1.001, (v + 1) * 0.5 * n - 0.5));
    const i = fx | 0;
    const j = fy | 0;
    const p = fx - i;
    const q = fy - j;
    const at = j * n + i;
    return (field[at] * (1 - p) + field[at + 1] * p) * (1 - q) + (field[at + n] * (1 - p) + field[at + n + 1] * p) * q;
}
const skins = new Map();
/** How long a cell lives (the clock's own seconds), the longer the fewer there are. */
const lifeOfCell = (cells) => 26 + 900 / (cells + 6);
const way = new Float32Array(3);
/** The cells' middles at `clock`: x, y, z and how strong each is. */
function middles(look, clock, out) {
    const n = Math.min(90, Math.max(5, Math.round(look.cells)));
    const lasts = lifeOfCell(n);
    for (let k = 0; k < n; k += 1) {
        const t = clock / lasts + lot(look.seed, k, 1);
        const which = Math.floor(t);
        const on = t - which;
        // (Spread evenly, then pushed about: two never lie on each other.)
        const zz = 1 - (2 * (k + 0.5)) / n;
        const turn = k * 2.39996 + which * 1.7;
        const flat = Math.sqrt(1 - zz * zz);
        const push = 1.5 / Math.sqrt(n);
        const x = flat * Math.cos(turn) + push * (lot(look.seed, k, which * 4 + 2) - 0.5);
        const y = zz + push * (lot(look.seed, k, which * 4 + 3) - 0.5);
        const z = flat * Math.sin(turn) + push * (lot(look.seed, k, which * 4 + 4) - 0.5);
        const l = 1 / Math.sqrt(x * x + y * y + z * z);
        out.set([x * l, y * l, z * l, Math.sin(Math.PI * on) ** 0.8 * (0.55 + 0.45 * lot(look.seed, k, which * 4 + 5))], k * 4);
    }
    return n;
}
function rowOf(look, at, n, row, into, side = exports.SKIN.side) {
    const wide = 2.1 / Math.sqrt(n); // how far a cell reaches, on a ball of radius 1
    const ox = (look.seed % 97) * 0.61;
    for (let i = 0; i < side; i += 1) {
        wayOf(i, row, side, way);
        const [x, y, z] = way;
        // (The gas is stirred: no cell's edge is a clean line.)
        const by = wide * 0.95;
        const f = 1.5 / wide;
        const px = x + by * ((0, volume_1.noise)(x * f + ox, y * f, z * f + 7) - 0.5) + by * 0.5 * ((0, volume_1.noise)(x * f * 2.7 + 3, y * f * 2.7 + ox, z * f * 2.7) - 0.5);
        const py = y + by * ((0, volume_1.noise)(x * f + 21, y * f + ox, z * f) - 0.5) + by * 0.5 * ((0, volume_1.noise)(x * f * 2.7, y * f * 2.7 + 9, z * f * 2.7 + ox) - 0.5);
        const pz = z + by * ((0, volume_1.noise)(x * f, y * f + 33, z * f + ox) - 0.5) + by * 0.5 * ((0, volume_1.noise)(x * f * 2.7 + ox, y * f * 2.7, z * f * 2.7 + 5) - 0.5);
        let near = 9;
        let next = 9;
        let strong = 0;
        for (let k = 0; k < n; k += 1) {
            const [dx, dy, dz] = [px - at[k * 4], py - at[k * 4 + 1], pz - at[k * 4 + 2]];
            const d = Math.sqrt(dx * dx + dy * dy + dz * dz) + wide * 1.15 * (1 - at[k * 4 + 3]);
            if (d < near) {
                next = near;
                near = d;
                strong = at[k * 4 + 3];
            }
            else if (d < next)
                next = d;
        }
        // (Its lanes are of every width, and lost here and there: gas sinks where it happens to.)
        const loose = (0, volume_1.noise)(x * 2.3 + 40, y * 2.3 + ox, z * 2.3);
        const lane = 1 - (1 - smooth(0, wide * (0.3 + 0.75 * loose), next - near)) * (0.35 + 0.65 * smooth(0.25, 0.6, 1 - loose));
        const up = 1 - smooth(0, wide * 1.2, near);
        const side1 = (0, volume_1.many)(x * 0.9 + ox, y * 0.9 + 5, z * 0.9, 2) - 0.5;
        const fine = (0, volume_1.many)(x * 7 / wide * 0.45 + ox, y * 7 / wide * 0.45, z * 7 / wide * 0.45 + 11, 3) - 0.5;
        // (Soft: a giant is thin gas, and no cell of it has an edge.)
        const v = 0.02 + lane * (0.16 + 0.34 * strong) + 0.5 * up ** 1.5 * lane * strong + 0.4 * fine * (0.35 + lane) + 0.55 * side1;
        into[row * side + i] = clamp(0.4 + (v - 0.4) * 0.74);
    }
}
const FEW = exports.SKIN.side / 4;
const few = new Float32Array(FEW * FEW);
/** Its skin at once, from every fourth place each way. */
function skinCoarse(look, at, n, into) {
    const { side } = exports.SKIN;
    for (let row = 0; row < FEW; row += 1)
        rowOf(look, at, n, row, few, FEW);
    for (let j = 0; j < side; j += 1)
        for (let i = 0; i < side; i += 1) {
            wayOf(i, j, side, way);
            into[j * side + i] = atWay(few, FEW, way[0], way[1], way[2]);
        }
}
/** The skin of sun `which` now. */
function skinOf(look, clock, still) {
    const which = look.seed; // (its own, not its place in a list: the next galaxy's seventh sun is another)
    const { side, rows } = exports.SKIN;
    let skin = skins.get(which);
    if (skin === undefined || Math.abs(skin.beat - clock) > 60) {
        if (skins.size > 5)
            skins.delete(skins.keys().next().value);
        skin = { was: new Float32Array(side * side), is: new Float32Array(side * side), next: new Float32Array(side * side), now: new Float32Array(side * side), row: 0, beat: clock, made: 0, x: new Float32Array(90 * 4) };
        const n = middles(look, clock, skin.x);
        if (still)
            for (let row = 0; row < side; row += 1)
                rowOf(look, skin.x, n, row, skin.is);
        else
            skinCoarse(look, skin.x, n, skin.is); // (Never whole in one picture: every fourth place now, and the full one dissolves in over the next half second.)
        skin.was.set(skin.is);
        skins.set(which, skin);
        middles(look, clock, skin.x);
    }
    // (Paused is paused: its clock stands, and so does a skin that has come in, in the middle of whatever it was doing.)
    if (still || (skin.made > 1 && skin.beat === clock))
        return skin;
    const n = Math.min(90, Math.max(5, Math.round(look.cells)));
    if (skin.row === 0)
        middles(look, clock, skin.x);
    for (let k = 0; k < rows && skin.row < side; k += 1, skin.row += 1)
        rowOf(look, skin.x, n, skin.row, skin.next);
    if (skin.row >= side) {
        [skin.was, skin.is, skin.next] = [skin.is, skin.next, skin.was];
        skin.made += 1;
        skin.row = 0;
    }
    skin.beat = clock;
    return skin;
}
/* ------------------------------------------------------------------ drawing it */
const WAYS = 128;
/** How bright its light is at each slant, from its edge to its middle. */
const LIMB = Float32Array.from({ length: 64 }, (_, n) => 0.05 + 0.95 * ((n + 0.5) / 64) ** 0.72);
const rim = new Float32Array(WAYS + 1);
/** How far out its rim is that way. (Which way round, without an arctangent: a quarter of the table for a quarter of the way.) */
function rimAt(vx, vy, d) {
    const part = d < 1e-6 ? 0 : vy / (Math.abs(vx) + Math.abs(vy));
    const round = ((vx >= 0 ? (vy >= 0 ? part : 4 + part) : 2 - part) * WAYS) / 4;
    const k = round | 0;
    const at = k & (WAYS - 1);
    return rim[at] + (rim[at + 1] - rim[at]) * (round - k);
}
/** Two lines of what it is like some cells apart (how far out, how hot, how bright), and the picture's own line between them. */
let soften = new Float32Array(0);
/** Its tones, from the darkest of its limb to the hottest of its middle. */
exports.TONES = 10;
/**
 * Draws one: `r` its radius on the picture (cells), `inks` its TONES, `bright` how much of them it shows (a pulse, or its last dimming), `turn` how far it has turned.
 * Its last gas is thinner than a dot: there the picture shows through.
 */
function drawGiant(pixels, w, h, cx, cy, r, look, inks, clock, turn, bright, still = false, shows = 1) {
    const { side } = exports.SKIN;
    const skin = skinOf(look, clock, still);
    const part = skin.row / side;
    const { was, is, now } = skin;
    for (let n = 0; n < now.length; n += 1)
        now[n] = was[n] + (is[n] - was[n]) * part;
    // How far its rim is, each way round: low slow swells, and a point toward a partner that draws it out.
    const u = look.uneven;
    let most = 1;
    for (let k = 0; k <= WAYS; k += 1) {
        const quarter = (k * 4) / WAYS;
        const [side4, on4] = [Math.floor(quarter) & 3, quarter % 1];
        const a = side4 === 0 ? Math.atan2(on4, 1 - on4) : side4 === 1 ? Math.atan2(1 - on4, -on4) : side4 === 2 ? Math.atan2(-on4, on4 - 1) : Math.atan2(on4 - 1, on4);
        let out = 1;
        for (let m = 1; m <= 5; m += 1)
            out += ((0.05 * u) / (0.5 + 0.5 * m)) * Math.sin(m * a + 6.28 * lot(look.seed, m, 91) + clock * (0.05 + 0.03 * lot(look.seed, m, 92)) * (m % 2 === 0 ? 1 : -1));
        if (look.drawn > 0)
            out += look.drawn * 0.42 * Math.max(0, Math.cos(a - look.toward)) ** 5;
        rim[k] = out;
        most = Math.max(most, out);
    }
    const soft = 0.1 + 0.12 * u; // how thick the thin outer gas is
    const far = r * (most + soft * 1.4);
    const x0 = Math.max(0, Math.floor(cx - far));
    const x1 = Math.min(w - 1, Math.ceil(cx + far));
    const y0 = Math.max(0, Math.floor(cy - far));
    const y1 = Math.min(h - 1, Math.ceil(cy + far));
    const [ct, st] = [Math.cos(turn), Math.sin(turn)];
    const lean = 0.35 * (lot(look.seed, 3, 7) - 0.5);
    const [cl, sl] = [Math.cos(lean), Math.sin(lean)];
    // Its dust: a cloud of it before one side, slowly passing.
    const da = 6.28 * lot(look.seed, 5, 5) + clock * 0.004;
    const [dx0, dy0] = [0.48 * Math.cos(da), 0.48 * Math.sin(da)];
    const outer = (most + soft * 1.4) ** 2;
    const breaks = 1 - soft * 1.55;
    const steps = (exports.TONES - 1) * bright;
    const dusty = look.dust > 0;
    /** How hot it is there, on its skin: a place on the disc, as it is seen, 1 at its rim. */
    const heatAt = (ax, ay, mu) => {
        // Into the sun's own frame: leant, then turned.
        const bx = cl * ax + sl * ay;
        return atWay(now, side, ct * bx + st * mu, cl * ay - sl * ax, ct * mu - st * bx);
    };
    const dimmed = (vx, vy) => 1 - 0.74 * look.dust * (1 - smooth(0.24, 0.78, Math.hypot(vx - dx0, vy - dy0) + 0.5 * ((0, volume_1.noise)(vx * 2.6 + 5 + clock * 0.01, vy * 2.6, look.seed % 31) - 0.5)));
    // IT IS SOFT ALL THROUGH, so how far out, how hot and how bright it is are worked out some cells apart each way, and drawn between them; its dots, and where its rim
    // comes apart, are as fine as ever. (Never farther apart than its skin's own places are, as big as it is now. Small, it is worked out at each.)
    const by = r < 24 ? 1 : Math.max(2, Math.min(5, Math.floor(r / 56)));
    const less = 1 / by;
    const [gx0, gy0] = [x0 - (x0 % by), y0 - (y0 % by)];
    const wide = Math.floor((x1 - gx0) / by) + 2;
    if (soften.length < wide * 3 * 3)
        soften = new Float32Array(wide * 3 * 3);
    const beyond = (most + soft * 1.4 + (by * 3) / r) ** 2;
    const spot = { q: 0, heat: 0, light: 0 };
    /** What it is like at a place of the picture. */
    const askAt = (vx, vy, d2) => {
        const d = Math.sqrt(d2);
        const q = d / rimAt(vx, vy, d);
        const mu = q < 1 ? Math.sqrt(1 - q * q) : 0;
        const s = d > 1e-6 ? (q < 1 ? q : 1) / d : 0;
        spot.q = q;
        spot.heat = heatAt(vx * s, vy * s, mu);
        spot.light = LIMB[(mu * 63.99) | 0] * (0.34 + 0.98 * spot.heat) * (dusty ? dimmed(vx, vy) : 1);
    };
    /** A line of them. */
    const lineOf = (j, at) => {
        const vy = (gy0 + j * by + 0.5 - cy) / r;
        for (let i = 0, o = at; i < wide; i += 1, o += 3) {
            const vx = (gx0 + i * by + 0.5 - cx) / r;
            const d2 = vx * vx + vy * vy;
            if (d2 > beyond) {
                soften[o] = 9;
                soften[o + 1] = soften[o + 2] = 0;
                continue;
            }
            askAt(vx, vy, d2);
            soften[o] = spot.q;
            soften[o + 1] = spot.heat;
            soften[o + 2] = spot.light;
        }
    };
    let upper = 0;
    let lower = wide * 3;
    const own = wide * 6;
    let have = -9;
    for (let y = y0; y <= y1; y += 1) {
        const vy = (y + 0.5 - cy) / r;
        const line = (y & 3) << 2;
        const j = Math.floor((y - gy0) * less + 1e-6);
        if (have !== j) {
            if (have === j - 1) {
                const was1 = upper;
                upper = lower;
                lower = was1;
            }
            else
                lineOf(j, upper);
            lineOf(j + 1, lower);
            have = j;
        }
        const room = outer - vy * vy;
        if (room <= 0)
            continue;
        // The picture's own line of them, then along that.
        const down = (y - gy0 - j * by) * less;
        for (let o = 0; o < wide * 3; o += 1)
            soften[own + o] = soften[upper + o] + (soften[lower + o] - soften[upper + o]) * down;
        const half = Math.sqrt(room) * r;
        const from = Math.max(x0, Math.floor(cx - half - 0.5));
        const to = Math.min(x1, Math.ceil(cx + half - 0.5));
        for (let x = from; x <= to; x += 1) {
            const dither = BAYER[line + (x & 3)];
            // (Coming up over the sun it was, dot by dot.)
            if (shows < 1 && shows <= dither)
                continue;
            const across = x - gx0;
            const i = (across * less + 1e-6) | 0;
            const p = (across - i * by) * less;
            const o = own + i * 3;
            const q = soften[o] + (soften[o + 3] - soften[o]) * p;
            const heat = soften[o + 1] + (soften[o + 4] - soften[o + 1]) * p;
            const light = soften[o + 2] + (soften[o + 5] - soften[o + 2]) * p;
            if (q > 1 + soft * 1.4)
                continue;
            let least = 0;
            if (q > breaks) {
                // Coming apart: the hotter the gas under it the farther it stands out.
                const thin = (1 + soft * (0.35 + 1.1 * heat) - q) / (soft * 1.9);
                if (thin < dither)
                    continue;
                // (That thin gas glows: were it darker than the light round it, it would be an outline.)
                least = Math.round(2 * Math.min(1, bright));
            }
            const tone = Math.min(exports.TONES - 1, light * steps);
            const low = tone | 0;
            // (Steps with a narrow dithered seam: clear tones, never a smear.)
            const n = Math.max(least, Math.min(exports.TONES - 1, tone - low > 0.16 + 0.68 * dither ? low + 1 : low));
            pixels[y * w + x] = inks[n];
        }
    }
}
/**
 * The tones a swollen sun of this heat is drawn in, asked of whatever way of seeing is on (`sun`: a sun's colour by its heat): its dark places the same light sunk
 * toward red and the night, its hot ones the colour of a hotter sun. `deep`: how much further into red the coolest great ones go.
 */
function inksOf(sun, heat, deep, ground) {
    const own = sun(heat);
    const low = (0, bloom_1.deepOf)(own);
    const red = (0, engine_1.mix)(low, (0, engine_1.pixel)(150, 22, 18), 0.45 + 0.4 * deep);
    const inks = new Uint32Array(exports.TONES);
    const gold = (0, engine_1.pixel)(255, 176, 74);
    const at = [(0, engine_1.mix)(ground, red, 0.42), (0, engine_1.mix)(ground, red, 0.72), red, (0, engine_1.mix)(red, (0, engine_1.pixel)(214, 58, 26), 0.7), (0, engine_1.mix)(low, (0, engine_1.pixel)(236, 88, 36), 0.6), (0, engine_1.mix)(own, (0, engine_1.pixel)(250, 116, 44), 0.6), (0, engine_1.mix)(own, gold, 0.45), (0, engine_1.mix)(sun(Math.min(1, heat + 0.12)), gold, 0.6), (0, engine_1.mix)(sun(Math.min(1, heat + 0.26)), (0, engine_1.pixel)(255, 214, 122), 0.65), (0, engine_1.mix)(sun(Math.min(1, heat + 0.4)), (0, engine_1.pixel)(255, 244, 206), 0.6)];
    // (That is a cool one. While it is still hot its shades are its own: the red comes as it cools.)
    const white = (0, engine_1.pixel)(255, 252, 240);
    const hot = Math.max(0, Math.min(1, (heat - 0.08) / 0.3));
    const still = [0.3, 0.5, 0.68, 0.82, 0.92, 1].map((k) => (0, engine_1.mix)(low, own, k)).concat([(0, engine_1.mix)(own, white, 0.2), (0, engine_1.mix)(own, white, 0.45), (0, engine_1.mix)(own, white, 0.7), (0, engine_1.mix)(own, white, 0.9)]);
    for (let n = 0; n < exports.TONES; n += 1)
        inks[n] = (0, engine_1.mix)(deep > 0 && n > 3 ? (0, engine_1.mix)(at[n], at[n - 1], 0.7 * deep) : at[n], still[n], hot);
    return inks;
}
