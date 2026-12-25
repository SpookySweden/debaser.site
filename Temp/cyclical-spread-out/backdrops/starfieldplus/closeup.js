"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.onDay = exports.RUN = exports.TWO_TINT = exports.litShare = exports.BURN = exports.CLOSE = void 0;
exports.groundAt = groundAt;
exports.sunClose = sunClose;
exports.airOf = airOf;
exports.bandedDisc = bandedDisc;
exports.cloudDisc = cloudDisc;
/**
 * STARFIELDPLUS-2 step 3, CLOSE UP (SPEC-backgrounds.md, Luke 2026-11-30: "lets make it the best it can be"): what a sun and a
 * planet look like once they are big on the screen. Only drawn when a body is big (a sun more than `CLOSE.sun` cells across
 * its radius, a planet more than `CLOSE.planet`; the check sets them to Infinity to see the old sky), so every far view is cell for cell what it was.
 *
 * A sun (R1201-27; Luke, 2026-12-01: "im not a huge fan of the texture on the stars when up close"): a few big flat shapes in
 * three or four of its own tones, edges stepped, never grained or dithered; the heat deepening toward the edge in two hard
 * steps; a bright hard rim; two or three big dark spots; all turning with the sun's spin; and a clean halo in stepped rings
 * with chunky streamers, dithered only where it fades into the dark. A planet:
 * bands (some), or dark patches that turn (the rest). All made from one noise map on a sphere, drawn once, and a handful of
 * numbers: nothing is made anew while drawing.
 */
const veil_1 = require("./veil");
const engine_1 = require("../engine");
const on_page_1 = require("./on-page");
const universe_1 = require("./universe");
/** A sun bigger than this (radius in cells) gets a surface; a planet bigger than this gets bands or patches, and rings three. */
exports.CLOSE = { sun: 8, planet: 5 };
/** OMEGA's suns close up burn (`suns.ts`); off, they are STARFIELDPLUS's, for the checks that hold OMEGA's picture to its dot for dot (`cover`: that nothing is drawn where the planet followed covers it). */
exports.BURN = { on: true, cover: true };
/** How bright a side is that a sun of `rel` times the brightest one's light there shines on: an eye tells light by its ratio, so a 30th of it is still 0.43. */
const litShare = (rel) => Math.min(1, Math.max(0, rel)) ** 0.25;
exports.litShare = litShare;
exports.TWO_TINT = 0.3;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((n) => (n + 0.5) / 16);
/* ------------------------------------------------------------------ the noise map: longitude across, latitude down */
const MAP_W = 128;
const MAP_H = 64;
/** Smoother and bigger, for a planet's patches. */
const patches = new Float32Array(MAP_W * MAP_H);
/** TURNS: the patch map's columns to a turn of longitude; and how much a belt's own pace differs from its world's, either way. */
const PER_TURN = MAP_W / (Math.PI * 2);
const BELT_PACE = 0.15;
/** atan2 within a thousandth of a radian, for every cell of a disc (TURNS). */
function atanOf(y, x) {
    const ax = Math.abs(x);
    const ay = Math.abs(y);
    if (ax + ay === 0)
        return 0;
    const a = Math.min(ax, ay) / Math.max(ax, ay);
    const s = a * a;
    let r = ((-0.0464964749 * s + 0.15931422) * s - 0.327622764) * s * a + a;
    if (ay > ax)
        r = Math.PI / 2 - r;
    if (x < 0)
        r = Math.PI - r;
    return y < 0 ? -r : r;
}
function noiseMap(into, cells, seed) {
    const random = (0, universe_1.seeded)(seed);
    const lattice = new Float32Array(cells * cells);
    for (let n = 0; n < lattice.length; n += 1)
        lattice[n] = random();
    for (let y = 0; y < MAP_H; y += 1) {
        for (let x = 0; x < MAP_W; x += 1) {
            const fx = (x / MAP_W) * cells;
            const fy = (y / MAP_H) * (cells - 1);
            const [ix, iy] = [Math.floor(fx), Math.floor(fy)];
            const [tx, ty] = [fx - ix, fy - iy];
            const [sx, sy] = [tx * tx * (3 - 2 * tx), ty * ty * (3 - 2 * ty)];
            const at = (cx, cy) => lattice[(cy % cells) * cells + (cx % cells)];
            const top = at(ix, iy) * (1 - sx) + at(ix + 1, iy) * sx;
            const bottom = at(ix, iy + 1) * (1 - sx) + at(ix + 1, iy + 1) * sx;
            into[y * MAP_W + x] = top * (1 - sy) + bottom * sy;
        }
    }
}
noiseMap(patches, 6, 31415);
(() => {
    const fine = new Float32Array(MAP_W * MAP_H);
    noiseMap(fine, 17, 14142);
    for (let n = 0; n < patches.length; n += 1)
        patches[n] = patches[n] * 0.62 + fine[n] * 0.38;
})();
/**
 * The ground of planet `which` (as `bandedDisc` turns it: `which` its own shift round) at `angle` radians round from where its
 * map starts and latitude `lat`: the patch map's value there, low where `bandedDisc` draws its dark patches (seas, for the
 * weather: `climate.ts`).
 */
function groundAt(which, angle, lat) {
    const row = Math.min(MAP_H - 1, Math.max(0, Math.floor(((lat + Math.PI / 2) / Math.PI) * MAP_H)));
    const u = ((Math.floor((angle / (Math.PI * 2)) * MAP_W + hash(which) * MAP_W) % MAP_W) + MAP_W) % MAP_W;
    return patches[row * MAP_W + u];
}
/* ------------------------------------------------------------------ the sun's shapes (R1201-27) */
const SUN_W = 512;
const SUN_H = 256;
/** Per cell of the sun's map: its shape's tone step (0 to 2), plus SEAM on the line between two shapes, or SPOT. */
const sunMap = new Uint8Array(SUN_W * SUN_H);
const SEAM = 8;
const SPOT = 16;
/** The point on the unit sphere for a cell of the map (longitude across, latitude down). */
function sphereAt(x, y) {
    const lon = ((x + 0.5) / SUN_W) * Math.PI * 2;
    const lat = ((y + 0.5) / SUN_H) * Math.PI - Math.PI / 2;
    return [Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon)];
}
/** Makes the sun's map, once: middling convection cells with a thin darker seam between them (Luke's pick, A). */
function makeSunMap() {
    const random = (0, universe_1.seeded)(27182);
    const point = () => {
        const z = random() * 2 - 1;
        const a = random() * Math.PI * 2;
        const q = Math.sqrt(1 - z * z);
        return [q * Math.cos(a), z, q * Math.sin(a)];
    };
    const centres = Array.from({ length: 48 }, () => ({ at: point(), tone: Math.floor(random() * 3) }));
    // Their places in one flat row: read for every cell of the map (6 million times), they are a tenth of the wait as that.
    const places = Float64Array.from(centres.flatMap((centre) => centre.at));
    // Two or three big dark spots, in the middle latitudes.
    const spots = Array.from({ length: 3 }, () => {
        const lon = random() * Math.PI * 2;
        const lat = (random() < 0.5 ? -1 : 1) * (0.25 + random() * 0.35);
        return { at: [Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon)], size: Math.cos(0.11 + random() * 0.07) };
    });
    for (let y = 0; y < SUN_H; y += 1) {
        for (let x = 0; x < SUN_W; x += 1) {
            const spot = sphereAt(x, y);
            const px = spot[0], py = spot[1], pz = spot[2];
            // The nearest two centres: the nearest gives the shape, a near tie draws the seam between them.
            let best = -2, next = -2, nearest = 0;
            for (let c = 0; c < places.length; c += 3) {
                const dot = px * places[c] + py * places[c + 1] + pz * places[c + 2];
                if (dot > best) {
                    next = best;
                    best = dot;
                    nearest = c;
                }
                else if (dot > next)
                    next = dot;
            }
            const tone = centres[nearest / 3].tone;
            let value = best - next < 0.008 ? tone | SEAM : tone;
            if (spots.some((spot) => px * spot.at[0] + py * spot.at[1] + pz * spot.at[2] > spot.size))
                value = SPOT;
            sunMap[y * SUN_W + x] = value;
        }
    }
}
makeSunMap();
/** A tiny number from a number: which sun, which planet, so each one is turned and flipped its own way. */
function hash(n) {
    const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
}
/** Corona streamers by pseudo-angle: how bright the haze is in each direction (256 slots round). */
const STREAMERS = 256;
const streamers = new Float32Array(STREAMERS);
(() => {
    const random = (0, universe_1.seeded)(8675);
    const lobes = Array.from({ length: 7 }, () => ({ at: random() * STREAMERS, wide: 3 + random() * 7, size: 0.5 + random() * 0.5 }));
    for (let n = 0; n < STREAMERS; n += 1) {
        let k = 0;
        for (const lobe of lobes) {
            let d = Math.abs(n - lobe.at);
            d = Math.min(d, STREAMERS - d);
            k = Math.max(k, lobe.size * Math.max(0, 1 - d / lobe.wide));
        }
        streamers[n] = k;
    }
})();
const SHADES = 5;
/** How bright a cell is (its three channels added). */
const shineOf = (p) => (p & 255) + ((p >>> 8) & 255) + ((p >>> 16) & 255);
const shade = new Uint32Array(SHADES);
const ring = new Uint32Array(3);
/**
 * A big sun: the disc with its surface, then the halo. `core` is its brightest tone; `spin` its turn in radians; `which` makes
 * each sun turned and flipped its own way. The halo only lands on empty cells, and `glow` (the GLOW knob) is how far it
 * reaches: none at 0. From `CLOSE.sun` to twice that the shapes come in (no seams and fewer steps while it is small), so a
 * sun growing on the screen does not jump from the plain disc to the shapes.
 */
function sunClose(pixels, w, h, cx, cy, r, glow, colour, core, spin, which) {
    const black = (0, engine_1.pixel)(0, 0, 0);
    // Brightest to darkest: the hot middle, the colour lifted, the colour, then two deeper.
    shade[0] = core;
    shade[1] = (0, engine_1.mix)(colour, core, 0.45);
    shade[2] = colour;
    shade[3] = (0, engine_1.mix)(black, colour, 0.74);
    shade[4] = (0, engine_1.mix)(black, colour, 0.52);
    ring[0] = (0, engine_1.mix)(black, colour, 0.55);
    ring[1] = (0, engine_1.mix)(black, colour, 0.42);
    ring[2] = (0, engine_1.mix)(black, colour, 0.3);
    const flip = hash(which) < 0.5 ? 1 : -1;
    const shift = hash(which + 7) * SUN_W;
    const turn = (spin / (Math.PI * 2)) * SUN_W * flip;
    const grown = Math.min(1, Math.max(0, (r - exports.CLOSE.sun) / exports.CLOSE.sun));
    // A seam is about 0.03 of a turn of the sphere wide: drawn only once that is a cell or more on the screen, so it never
    // breaks into dots.
    const seamsOn = grown >= 0.5 && r >= 40;
    const stepMost = grown >= 0.25 ? 2 : 1;
    const rimFrom = grown >= 0.25 ? r - Math.max(1, r * 0.05) : r + 1;
    // The halo's reach is held to the screen's width (its cost), never under the disc: the box drawn is the reach round the
    // middle, and a sun bigger than the screen was cut by it in a straight vertical line (B11, Luke's shot of 2026-12-06).
    const outer = glow > 0 ? Math.max(r, Math.min(w, r * (1.5 + glow * 1.1) + glow * 6)) : r;
    // Big on the screen the map's cells (SUN_H rows down the sphere) are many dots each and their stairs show as hard straight
    // edges: from a cell 2 dots tall to 4 the read is shifted by up to a cell, in the dither, so a shape's edge breaks up.
    const jitter = Math.min(1, Math.max(0, (r * Math.PI) / SUN_H / 2 - 1));
    // A flat collar of stepped rings close round the disc; beyond it the haze, dithered as it fades into the dark.
    const stepped = Math.min(outer, r * 1.25);
    const x0 = Math.max(0, Math.floor(cx - outer));
    const x1 = Math.min(w - 1, Math.ceil(cx + outer));
    const y0 = Math.max(0, Math.floor(cy - outer));
    const y1 = Math.min(h - 1, Math.ceil(cy + outer));
    const rr = r * r;
    const slow = Math.floor(spin * 6);
    for (let y = y0; y <= y1; y += 1) {
        const ddy = y + 0.5 - cy;
        const ny = ddy / r;
        // Down the sphere at this row: the map row, and how wide a turn is here.
        const lat = Math.asin(Math.max(-1, Math.min(1, ny)));
        const row = Math.min(SUN_H - 1, Math.floor(((lat + Math.PI / 2) / Math.PI) * SUN_H)) * SUN_W;
        const across = Math.sqrt(Math.max(0.0001, 1 - ny * ny));
        for (let x = x0; x <= x1; x += 1) {
            const ddx = x + 0.5 - cx;
            const d2 = ddx * ddx + ddy * ddy;
            const i = y * w + x;
            if (d2 <= rr) {
                const d = Math.sqrt(d2);
                // The rim: a hard bright line round the edge.
                if (d >= rimFrom) {
                    pixels[i] = shade[0];
                    continue;
                }
                const mu = Math.sqrt(Math.max(0, 1 - d2 / rr));
                const lon = Math.asin(Math.max(-1, Math.min(1, ddx / r / across)));
                const nudge = jitter > 0 ? (BAYER[(x & 3) + ((y & 3) << 2)] - 0.5) * jitter : 0;
                const u = (((Math.floor(((lon + Math.PI / 2) / Math.PI) * (SUN_W / 2) + shift + turn + nudge) % SUN_W) + SUN_W) % SUN_W) | 0;
                const at = jitter > 0 ? Math.min(SUN_H - 1, Math.max(0, Math.floor(((lat + Math.PI / 2) / Math.PI) * SUN_H + (BAYER[((x + 2) & 3) + (((y + 1) & 3) << 2)] - 0.5) * jitter))) * SUN_W : row;
                const cell = sunMap[at + u];
                // The heat deepening toward the edge in two hard steps; the shape's own step on top; a seam or spot darker still.
                // (each step two shades deep, so the edge reads darker than the middle whatever cells lie on it)
                const limb = mu > 0.62 ? 0 : mu > 0.3 ? 2 : 3;
                const step = cell === SPOT ? 4 : seamsOn && (cell & SEAM) !== 0 ? limb + 2 : limb + Math.min(stepMost, cell & 7);
                pixels[i] = shade[Math.min(SHADES - 1, step)];
                continue;
            }
            if (glow <= 0)
                continue;
            const d = Math.sqrt(d2);
            if (d >= outer)
                continue;
            const under = pixels[i];
            // The halo: thinning outward in streamers by direction (a pseudo-angle: no arctangent), turning slowly. The collar
            // takes the streamers in chunky wedges, three flat tones; the haze beyond is the collar's last tone, thinning in a dither.
            const pa = ddy / (Math.abs(ddx) + Math.abs(ddy));
            const dir = ddx >= 0 ? 1 + pa : 3 - pa;
            if (d < stepped) {
                const slot = Math.floor((dir * 64 + slow) / 8) * 8;
                const lobe = streamers[((slot % STREAMERS) + STREAMERS) % STREAMERS];
                const k = (1 - (d - r) / (stepped - r)) * (0.5 + 0.6 * lobe);
                const tone = k > 0.6 ? ring[0] : k > 0.3 ? ring[1] : ring[2];
                // The collar is flat and lit: faint dust and far stars behind it are covered (no holes in it), brighter things stay.
                if (under === 0 || shineOf(under) < shineOf(tone))
                    pixels[i] = tone;
                continue;
            }
            if (under !== 0)
                continue;
            const lobe = streamers[((Math.floor(dir * 64 + slow) % STREAMERS) + STREAMERS) % STREAMERS];
            const k = (1 - (d - r) / (outer - r)) ** 2 * (0.55 + 0.9 * lobe);
            if (k > BAYER[(x & 3) + ((y & 3) << 2)] * 1.15)
                pixels[i] = ring[2];
        }
    }
}
/**
 * ATMOSPHERES (R1201-40 push 3; Luke, 2026-12-02, to "how thick should planet atmospheres look?": "Thin, thicker on giants
 * (Recommended)"): how thick a planet's air is, as a share of its radius. Giants (radius over 0.5) the thickest, the middling
 * banded ones thinner, the small rocky ones a hairline or none at all (about half of them have no air).
 */
function airOf(radius, tone) {
    if (radius > 0.5)
        return 0.03 + (radius - 0.5) * 0.05;
    if (radius > 0.36)
        return 0.017;
    return (tone * 37.1) % 1 < 0.45 ? 0 : 0.008;
}
/** An atmosphere thinner than this many cells is not drawn (a planet just past `CLOSE.planet` looks as it did). */
const AIR_LEAST = 0.75;
/**
 * How a disc is lit when less than half the ball can be seen (SKYLINE: from 1.1 radii out only a cap about 25 degrees across):
 * the cap is spread over the whole disc, so a point that far from its middle is lit as the true ground there is. Per share of the
 * disc's radius squared, `sin(a) / d` and `cos(a)` of the true angle `a` from the middle of what is seen; made for one `cap`
 * at a time.
 */
const CAP_BINS = 512;
const capSin = new Float32Array(CAP_BINS + 1);
const capCos = new Float32Array(CAP_BINS + 1);
let capMade = -1;
/** The most the two tables change from one step to the next, at any step up to this one (they are steepest at the edge): how far a cell's place can jump for it (`RUN`). */
const capStep = new Float32Array(CAP_BINS + 1);
function makeCap(cap) {
    if (cap === capMade)
        return;
    capMade = cap;
    const k = cap / (Math.PI / 2);
    for (let b = 0; b <= CAP_BINS; b += 1) {
        const d = Math.sqrt(Math.min(1, (b + 0.5) / CAP_BINS));
        const a = Math.asin(d) * k;
        capSin[b] = Math.sin(a) / d;
        capCos[b] = Math.cos(a);
    }
    for (let b = 1; b <= CAP_BINS; b += 1)
        capStep[b] = Math.max(capStep[b - 1], Math.abs(capSin[b] - capSin[b - 1]) + Math.abs(capCos[b] - capCos[b - 1]));
}
/**
 * RUNS: on a planet far bigger than the screen a square of the patch map is a hundred cells wide, and a belt more, so the cells of a run are nearly always one
 * colour. Both ends of a run are asked; where nothing can change between them (the day, the haze, the belt and its edge, the map's square: each with room to
 * spare) the run is filled, else each of its cells is worked out as ever. The picture is the same, cell for cell. `from`: the least radius it is worth it at.
 */
exports.RUN = { cells: 8, from: 200 };
const ends = [{ d2: 0, light: 0, second: -1, north: 0, lon: 0 }, { d2: 0, light: 0, second: -1, north: 0, lon: 0 }];
/** Each belt's own pace, worked out once a picture (it was a sine for every cell of a giant filling the screen). */
const belts = new Float64Array(64);
/**
 * A big planet, lit on the side facing its sun (`lx, ly, lz`, as `litDisc`): `bands` stripes across it, tipped by `tilt`
 * (0 for none: then dark patches turning with `spin`, like seas and land). Same lit and night sides and dithered edge as `litDisc`.
 * With `air` (a share of the radius, `airOf`): a lit haze inside the edge on the sunny side, a dim twilight band where day turns
 * to night, and outside the edge a rim against space in three stepped shades, dithered only where it fades into the dark. All
 * in the planet's own colour paled, and the rim only on empty cells, the stars behind showing through.
 * With `cap` (the angle from the middle of what is seen to its edge, under a right angle when closer than a few radii): lit as
 * that much of the ball, so close up the ground under the camera is lit when it is day there.
 */
function bandedDisc(pixels, w, h, cx, cy, r, lx, ly, lz, colour, night, bands, tilt, spin, which, white, air = 0, cap = Math.PI / 2, frame, two, veil = null) {
    const black = (0, engine_1.pixel)(0, 0, 0);
    const dark = (0, engine_1.mix)(black, colour, 0.74);
    const darker = (0, engine_1.mix)(black, colour, 0.55);
    const paleBand = (0, engine_1.mix)(colour, white, 0.2);
    const tones = [colour, darker, paleBand, dark];
    // (TWO SUNS: each tone on the other sun's side, and on the first's where that is the dimmer of the two.)
    const theirs = two === undefined ? tones : tones.map((tone) => (0, engine_1.mix)(night, (0, engine_1.mix)(tone, two.ink, exports.TWO_TINT), two.lit2));
    const ours = two === undefined || two.lit1 >= 1 ? tones : tones.map((tone) => (0, engine_1.mix)(night, tone, two.lit1));
    const theirHaze = two === undefined ? 0 : (0, engine_1.mix)(night, (0, engine_1.mix)((0, engine_1.mix)(colour, white, 0.5), two.ink, exports.TWO_TINT), two.lit2);
    const theirRim = two === undefined ? 0 : (0, engine_1.mix)((0, engine_1.mix)(colour, white, 0.5), two.ink, exports.TWO_TINT);
    const [ct, st] = [Math.cos(tilt), Math.sin(tilt)];
    const shift = hash(which) * MAP_W;
    const turn = (spin / (Math.PI * 2)) * MAP_W;
    // The air, when it is thick enough on the screen to be seen: how far out it reaches, and its shades.
    const thick = air * r >= AIR_LEAST ? air : 0;
    const reach = r * (1 + thick);
    const haze = (0, engine_1.mix)(colour, white, 0.5);
    const airShades = [haze, (0, engine_1.mix)(black, haze, 0.62), (0, engine_1.mix)(black, haze, 0.34)];
    const dusk = (0, engine_1.mix)(night, haze, 0.25);
    // Seen whole (half the ball) unless `cap` says less; then its edge is lit as the true edge, and the rest by the table.
    const capped = cap < Math.PI / 2 - 1e-9;
    if (capped)
        makeCap(cap);
    const edgeSin = capped ? Math.sin(cap) : 1;
    const edgeCos = capped ? Math.cos(cap) : 0;
    // Nearer the middle than this (its square; a hair to spare) no cell is in the haze along the edge, so its root is not asked for.
    const inside = thick > 0 ? Math.max(0, 1 - thick * 0.6) ** 2 - 1e-6 : 2;
    // (And farther out than this there is no air either.)
    const beyond = (1 + thick) ** 2 + 1e-6;
    const topRow = on_page_1.PAGE.on ? 0 : -MAP_W;
    const paceOf = (belt) => spin * BELT_PACE * (hash(which * 31 + belt) * 2 - 1);
    if (frame !== undefined)
        for (let n = 0; n < belts.length && n <= bands + 1; n += 1)
            belts[n] = paceOf(n);
    const x0 = Math.max(0, Math.floor(cx - reach));
    const x1 = Math.min(w - 1, Math.ceil(cx + reach));
    const y0 = Math.max(0, Math.floor(cy - reach));
    const y1 = Math.min(h - 1, Math.ceil(cy + reach));
    const runs = frame !== undefined && bands > 0 && r >= exports.RUN.from;
    let [near, far] = ends;
    // Nearer the middle than this, a cell is on the disc and out of the haze.
    const whole = Math.min(1 - 1e-6, inside);
    const nightFrom = -0.12 - thick * 1.2;
    // (`runOf`'s bend: three times what the ball can turn, and of a cap of it as much less as less of it is seen.)
    const turns = (3 * Math.min(1, (1.2 * cap) / (Math.PI / 2)) * (exports.RUN.cells / r) ** 2) / 8;
    let runEven = 0;
    let runOdd = 0;
    const endOf = (end, nx, ny) => {
        const d2 = nx * nx + ny * ny;
        end.d2 = d2;
        if (!(d2 < whole) || frame === undefined)
            return;
        const bin = capped ? Math.min(CAP_BINS, (d2 * CAP_BINS) | 0) : 0;
        const out = capped ? capSin[bin] : 1;
        const gz = capped ? -capCos[bin] : -Math.sqrt(1 - d2);
        end.light = out * (nx * lx + ny * ly) + gz * lz;
        end.second = two === undefined ? -1 : out * (nx * two.x + ny * two.y) + gz * two.z;
        const gx = nx * out;
        const gy = ny * out;
        end.north = frame[3] * gx + frame[4] * gy + frame[5] * gz;
        end.lon = atanOf(frame[0] * gx + frame[1] * gy + frame[2] * gz, frame[6] * gx + frame[7] * gy + frame[8] * gz);
    };
    /** What a whole run between two ends is: 1 night, 2 a belt's tone (`runEven`, `runOdd` by the dither), 0 it may change on the way. */
    const runOf = (a, b) => {
        // How far what lies between two ends can stray from the line between them: the ball bends away under the run (`bend`: the run's length squared over
        // eight, times the most a place on it can turn there, which grows without end toward the rim), and the light table goes in steps (twice over).
        const out = Math.max(a.d2, b.d2);
        const bend = turns / Math.max(1e-9, 1 - out) ** 1.5;
        const jump = bend + (capped ? 2 * capStep[Math.min(CAP_BINS, ((out * CAP_BINS) | 0) + 1)] : 0) + 1e-4;
        // Whose side all of it is: the first sun's (`one`), the second's (`other`), or nobody's. Where either may be on its line into night, no run.
        const room = jump + 0.3 * Math.abs(a.light - b.light);
        const room2 = jump + 0.3 * Math.abs(a.second - b.second);
        const one = Math.min(a.light, b.light) > 0.12 + room;
        const other = Math.min(a.second, b.second) > 0.12 + room2;
        if (!other && Math.max(a.second, b.second) > -0.12 - room2)
            return 0;
        if (!one && Math.max(a.light, b.light) > -0.12 - room)
            return 0;
        // (By night the first sun's twilight lies along the line: farther in than that it is all dark.)
        if (!one && !other)
            return Math.max(a.light, b.light) < nightFrom - room ? 1 : 0;
        const side = other && (!one || (two !== undefined && two.lit2 > two.lit1)) ? theirs : ours;
        const stray = jump + 0.3 * Math.abs(a.north - b.north);
        const low = Math.min(a.north, b.north) - stray;
        const high = Math.max(a.north, b.north) + stray;
        const along = ALONG[asinAt(-low)];
        if (along !== ALONG[asinAt(-high)])
            return 0;
        const belt = Math.floor((1 - high) * 0.5 * bands);
        if (belt !== Math.floor((1 - low) * 0.5 * bands) || belt < 0 || belt >= belts.length || belt > bands + 1)
            return 0;
        const ua = (a.lon + belts[belt]) * PER_TURN + shift;
        const ub = (b.lon + belts[belt]) * PER_TURN + shift;
        // (Round a pole a small step is a long way round; and `atanOf` is a hair out where its halves meet.)
        const girth = Math.sqrt(Math.max(0, 1 - Math.max(high * high, low * low)));
        if (girth < 0.1)
            return 0;
        const aside = 0.02 + (jump / girth + (2 * bend) / girth ** 2) * PER_TURN + 0.3 * Math.abs(ua - ub);
        const column = Math.floor(Math.min(ua, ub) - aside);
        if (column !== Math.floor(Math.max(ua, ub) + aside))
            return 0;
        const wobble = (patches[along + (column & (MAP_W - 1))] - 0.5) * 0.7;
        const top = (1 - high) * 0.5 * bands + wobble;
        const v = Math.floor(top);
        const f = top - v;
        const g = (1 - low) * 0.5 * bands + wobble - v;
        if (f > 0.14 && g < 0.86)
            runEven = runOdd = side[((v % 4) + 4) % 4];
        else if (g < 0.14 || (f > 0.86 && g < 1)) {
            runEven = side[(((v + (g < 0.14 ? -1 : 1)) % 4) + 4) % 4];
            runOdd = side[((v % 4) + 4) % 4];
        }
        else
            return 0;
        return 2;
    };
    for (let y = y0; y <= y1; y += 1) {
        let tryAt = x0;
        const ny = (y + 0.5 - cy) / r;
        const lat = Math.asin(Math.max(-1, Math.min(1, ny)));
        const row = Math.min(MAP_H - 1, Math.floor(((lat + Math.PI / 2) / Math.PI) * MAP_H)) * MAP_W;
        const across = Math.sqrt(Math.max(0.0001, 1 - ny * ny));
        let known = -1; // (The cell `far` was asked at: the next run's near end.)
        // (Only as far as the disc and its air go in this row, and a cell over.)
        const half = r * Math.sqrt(Math.max(0, beyond - ny * ny)) + 1.5;
        const xEnd = Math.min(x1, Math.ceil(cx + half));
        for (let x = Math.max(x0, Math.floor(cx - half)); x <= xEnd; x += 1) {
            // (Under a storm's thick cloud one row of each square is enough: `veil.ts`.)
            if (veil !== null && (y & 7) !== 0 && (0, veil_1.under)(veil, x, y)) {
                x |= 7;
                continue;
            }
            const nx = (x + 0.5 - cx) / r;
            const d2 = nx * nx + ny * ny;
            if (runs && d2 < whole && x >= tryAt && x + exports.RUN.cells <= x1) {
                if (known !== x)
                    endOf(near, nx, ny);
                else
                    [near, far] = [far, near];
                endOf(far, (x + exports.RUN.cells + 0.5 - cx) / r, ny);
                known = x + exports.RUN.cells;
                const fill = far.d2 < whole ? runOf(near, far) : 0;
                if (fill !== 0) {
                    const at = y * w + x;
                    for (let n = 0; n < exports.RUN.cells; n += 1)
                        pixels[at + n] = fill === 1 ? night : BAYER[((x + n) & 3) + ((y & 3) << 2)] < 0.5 ? runEven : runOdd;
                    x += exports.RUN.cells - 1;
                    continue;
                }
                tryAt = x + exports.RUN.cells;
            }
            if (d2 > 1) {
                if (thick === 0)
                    continue;
                if (d2 > beyond)
                    continue;
                // The rim against space: on the side toward the sun (a little round the edge, as air scatters), fading outward.
                const d = Math.sqrt(d2);
                const out = (d - 1) / thick;
                if (out >= 1)
                    continue;
                const i = y * w + x;
                if (pixels[i] !== 0)
                    continue;
                const sun = Math.min(1, Math.max(0, ((edgeSin * (nx * lx + ny * ly)) / d - edgeCos * lz + 0.18) / 0.5)) * (two === undefined ? 1 : two.lit1);
                const far = two === undefined ? 0 : Math.min(1, Math.max(0, ((edgeSin * (nx * two.x + ny * two.y)) / d - edgeCos * two.z + 0.18) / 0.5)) * two.lit2;
                const k = (1 - out) * Math.max(sun, far);
                if (k <= 0)
                    continue;
                const bayer = BAYER[(x & 3) + ((y & 3) << 2)];
                if (far > sun) {
                    if (k > bayer * 0.34)
                        pixels[i] = (0, engine_1.mix)(black, theirRim, k > 0.62 ? 1 : k > 0.34 ? 0.62 : 0.34);
                }
                else if (k > 0.62)
                    pixels[i] = airShades[0];
                else if (k > 0.34)
                    pixels[i] = airShades[1];
                else if (k > bayer * 0.34)
                    pixels[i] = airShades[2];
                continue;
            }
            const bin = capped ? Math.min(CAP_BINS, (d2 * CAP_BINS) | 0) : 0;
            const one = capped ? capSin[bin] * (nx * lx + ny * ly) - capCos[bin] * lz : nx * lx + ny * ly - Math.sqrt(1 - d2) * lz;
            const bayer = BAYER[(x & 3) + ((y & 3) << 2)];
            const second = two === undefined ? -1 : capped ? capSin[bin] * (nx * two.x + ny * two.y) - capCos[bin] * two.z : nx * two.x + ny * two.y - Math.sqrt(1 - d2) * two.z;
            // Whose side it is: the brighter one's of those that light it.
            const other = two !== undefined && (0, exports.onDay)(second, bayer) && (two.lit2 > two.lit1 || !(0, exports.onDay)(one, bayer));
            const brightness = other ? second : one;
            if (thick > 0) {
                // Inside the edge on the sunny side, the air seen edge-on: a lit haze band, its inner edge dithered.
                const inward = d2 > inside ? (1 - Math.sqrt(d2)) / (thick * 0.6) : 1;
                if (inward < 1 && brightness > 0.12 && (inward < 0.7 || bayer < 0.5)) {
                    pixels[y * w + x] = other ? theirHaze : haze;
                    continue;
                }
                // Where day turns to night: a dim, thin band in the air's colour, dithered on both sides.
                const band = brightness < -0.12 ? (-0.12 - brightness) / (thick * 1.2) : 0;
                if (band > 0 && band < 1 && (band > 0.2 && band < 0.8 ? true : bayer < 0.5)) {
                    pixels[y * w + x] = dusk;
                    continue;
                }
            }
            // (By night what lies there is not seen, so it is not looked up.)
            if (!(brightness > 0.12 || (brightness > -0.12 && bayer < 0.5))) {
                pixels[y * w + x] = night;
                continue;
            }
            // (Which of the four tones it is, on that side.)
            const side = other ? theirs : ours;
            let body = 0;
            if (frame !== undefined) {
                // TURNS (T1): the ground under this cell in the world's own frame (turns.ts): its latitude round its true axis and its
                // longitude as far as it has turned. (Under a cap, the true ground there, as it is lit.)
                const out = capped ? capSin[bin] : 1;
                const gx = nx * out;
                const gy = ny * out;
                const gz = capped ? -capCos[bin] : -Math.sqrt(1 - d2);
                const north = frame[3] * gx + frame[4] * gy + frame[5] * gz;
                const lon = atanOf(frame[0] * gx + frame[1] * gy + frame[2] * gz, frame[6] * gx + frame[7] * gy + frame[8] * gz);
                const along = Math.max(topRow, ALONG[asinAt(-north)]);
                if (bands > 0) {
                    // Stripes round its axis, each belt going round at a pace of its own (`spin`: how far the world has turned).
                    const v0 = (1 - north) * 0.5 * bands;
                    const belt = Math.floor(v0);
                    const pace = belt >= 0 && belt < belts.length && belt <= bands + 1 ? belts[belt] : paceOf(belt);
                    const v = v0 + (patches[along + (Math.floor((lon + pace) * PER_TURN + shift) & (MAP_W - 1))] - 0.5) * 0.7;
                    const f = v - Math.floor(v);
                    const edge = bayer < 0.5 ? (f < 0.14 ? -1 : f > 0.86 ? 1 : 0) : 0;
                    body = (((Math.floor(v) + edge) % 4) + 4) % 4;
                }
                else {
                    const p = patches[along + (Math.floor((lon + Math.PI / 2) * PER_TURN + shift) & (MAP_W - 1))] + (bayer - 0.5) * 0.12;
                    body = p < 0.36 ? 1 : p < 0.46 ? 3 : 0;
                }
            }
            else if (bands > 0) {
                // Stripes across the planet's tipped axis, their edges wobbling a little and dithered.
                const v = (ny * ct - nx * st + 1) * 0.5 * bands + (patches[row + ((Math.floor((nx / across + 1) * 20 + shift) % MAP_W) + MAP_W) % MAP_W] - 0.5) * 0.7;
                const f = v - Math.floor(v);
                const index = Math.floor(v);
                // Edges dithered into the next stripe's tone.
                const edge = bayer < 0.5 ? (f < 0.14 ? -1 : f > 0.86 ? 1 : 0) : 0;
                body = (((index + edge) % 4) + 4) % 4;
            }
            else {
                const lon = Math.asin(Math.max(-1, Math.min(1, nx / across)));
                const u = (((Math.floor(((lon + Math.PI / 2) / Math.PI) * (MAP_W / 2) + shift + turn) % MAP_W) + MAP_W) % MAP_W) | 0;
                const p = patches[row + u] + (bayer - 0.5) * 0.12;
                body = p < 0.36 ? 1 : p < 0.46 ? 3 : 0;
            }
            pixels[y * w + x] = side[body];
        }
    }
}
/** Whether a cell facing a sun by `facing` is lit, dithered over the line into night. */
const onDay = (facing, bayer) => facing > 0.12 || (facing > -0.12 && bayer < 0.5);
exports.onDay = onDay;
/** asin from -1 to 1 by table (the clouds ask it for every cell of a planet filling the screen). */
const ASIN_STEPS = 2048;
const ASIN = Float32Array.from({ length: ASIN_STEPS + 1 }, (_, n) => Math.asin(-1 + (2 * n) / ASIN_STEPS));
const asinAt = (v) => Math.round(((v < -1 ? -1 : v > 1 ? 1 : v) + 1) * (ASIN_STEPS / 2));
const asinOf = (v) => ASIN[asinAt(v)];
/**
 * The patch map's row (where it starts) at each of the table's latitudes. (A hair of rounding makes the very first one row -1, where there is no map: a banded world
 * had a hole of a few empty cells at its north pole. OMEGA's reads row 0 there; STARFIELDPLUS, frozen, keeps it.)
 */
const ROW_AT = Int32Array.from(ASIN, (lat) => Math.min(MAP_H - 1, Math.floor(((lat + Math.PI / 2) / Math.PI) * MAP_H)));
const ALONG = ROW_AT.map((row) => row * MAP_W);
/** A cloud's edge: clear under EDGE_LOW cover, solid from EDGE_LOW + 1 / EDGE_SPAN, dithered between. */
const EDGE_LOW = 0.12;
const EDGE_SPAN = 1 / 0.28;
/** The clouds read their grid once for each BLOCK x BLOCK dots (each dot keeps its own dither). */
const BLOCK = 2;
/** The least of the dither's steps among the dots of a block, by where the block lies: with less cloud than that none of its dots has any. */
const LEAST = (x, y) => Math.min(BAYER[(x & 3) + ((y & 3) << 2)], BAYER[((x + 1) & 3) + ((y & 3) << 2)], BAYER[(x & 3) + (((y + 1) & 3) << 2)], BAYER[((x + 1) & 3) + (((y + 1) & 3) << 2)]);
const LEASTS = Float64Array.from({ length: 16 }, (_, n) => LEAST(n & 3, n >> 2));
/**
 * CLIMATE AND WEATHER (DESCENT push 5, `climate.ts`): a planet's clouds and storms over its disc, as `bandedDisc` drew it (same
 * middle, radius, light, `cap` and, for a banded world, `tilt`). `cloud` and `storm` are its climate grid (`rows` of latitude by
 * `cols` round), `sunAt` the longitude its sun is over on that grid: the grid is turned so its sun sits where this disc is lit,
 * so the cloud that forms by day is on the lit side, the cloud of the cooling evening along the line into night. Each cell is
 * covered or not by a dither on how cloudy it is there (ragged at the edges by the patch map), in the planet's colour paled
 * toward white by day, faint on the night side; a storm darker, its core solid. Only over the disc (the air's rim stays).
 */
function cloudDisc(pixels, w, h, cx, cy, r, lx, ly, lz, colour, night, white, tilt, cap, cloud, storm, rows, cols, sunAt, frame, two, veil = null) {
    const black = (0, engine_1.pixel)(0, 0, 0);
    const lit = (0, engine_1.mix)(colour, white, 0.72);
    const shade = (0, engine_1.mix)(colour, white, 0.42);
    const dusk = (0, engine_1.mix)(night, lit, 0.35);
    const dark = (0, engine_1.mix)(night, white, 0.1);
    const stormLit = (0, engine_1.mix)(black, lit, 0.6);
    const stormCore = (0, engine_1.mix)(black, colour, 0.42);
    const stormDark = (0, engine_1.mix)(black, night, 0.75);
    // (TWO SUNS: the same on the other sun's side, in its colour and as bright as that side is.)
    const theirs = (tone, unlit) => (two === undefined ? 0 : (0, engine_1.mix)(unlit, (0, engine_1.mix)(tone, two.ink, exports.TWO_TINT), two.lit2));
    const [litTheirs, shadeTheirs, stormTheirs] = [theirs(lit, dark), theirs(shade, dark), theirs(stormLit, stormDark)];
    const [ct, st] = [Math.cos(tilt), Math.sin(tilt)];
    // Where the sun is over this disc, round the tipped axis: the grid's `sunAt` goes there.
    // (TURNS: with the world's own frame, round its true axis: the sun's longitude in it.)
    const turn = sunAt - (frame === undefined ? Math.atan2(lx * ct + ly * st, -lz) : Math.atan2(frame[0] * lx + frame[1] * ly + frame[2] * lz, frame[6] * lx + frame[7] * ly + frame[8] * lz));
    const perLon = cols / (Math.PI * 2);
    const perLat = rows / Math.PI;
    const capped = cap < Math.PI / 2 - 1e-9;
    if (capped)
        makeCap(cap);
    const x0 = Math.max(0, Math.floor(cx - r));
    const x1 = Math.min(w - 1, Math.ceil(cx + r));
    const y0 = Math.max(0, Math.floor(cy - r));
    const y1 = Math.min(h - 1, Math.ceil(cy + r));
    // The grid is read once for each block of BLOCK x BLOCK dots: a grid cell spans dozens of dots up close, and read for every
    // dot the clouds cost SKYLINE 5.5 ms a frame on SERVER (push 5's frame budget). Each dot keeps its own dither, its own test
    // against the disc's edge and its own lit-or-night side; only where it sits on the grid is shared with its block.
    const r2 = r * r;
    for (let by = y0; by <= y1; by += BLOCK) {
        const yEnd = Math.min(y1, by + BLOCK - 1);
        // The block row's nearest line to the middle: past the disc, the whole row is.
        const dyNear = cy < by ? by - cy : cy > yEnd + 1 ? cy - (yEnd + 1) : 0;
        if (dyNear * dyNear > r2)
            continue;
        const ny = ((by + yEnd + 1) / 2 - cy) / r;
        for (let bx = x0; bx <= x1; bx += BLOCK) {
            const xEnd = Math.min(x1, bx + BLOCK - 1);
            const veiled = veil !== null && by >> 3 === yEnd >> 3 && (0, veil_1.under)(veil, bx, by) && (0, veil_1.under)(veil, xEnd, by);
            if (veiled && (by & 7) !== 0)
                continue;
            const yLast = veiled ? by : yEnd;
            const dxNear = cx < bx ? bx - cx : cx > xEnd + 1 ? cx - (xEnd + 1) : 0;
            if (dxNear * dxNear + dyNear * dyNear > r2)
                continue;
            const nx = ((bx + xEnd + 1) / 2 - cx) / r;
            // Latitude and longitude on the grid at the block's middle, round the tipped axis, turned so the grid's sun is over
            // the lit side. (A block on the rim may have its middle just off the disc: asinOf and `across` hold it.)
            let latAt;
            let lon;
            if (frame === undefined) {
                const ty = ny * ct - nx * st;
                const tx = nx * ct + ny * st;
                latAt = asinAt(ty);
                const across = Math.sqrt(Math.max(0.0001, 1 - ty * ty));
                lon = asinOf(tx / across) + turn;
            }
            else {
                // (The ground at the block's middle, as bandedDisc finds it.)
                const d2 = Math.min(1, nx * nx + ny * ny);
                const bin = capped ? Math.min(CAP_BINS, (d2 * CAP_BINS) | 0) : 0;
                const out = capped ? capSin[bin] : 1;
                const gx = nx * out;
                const gy = ny * out;
                const gz = capped ? -capCos[bin] : -Math.sqrt(1 - d2);
                latAt = asinAt(-(frame[3] * gx + frame[4] * gy + frame[5] * gz));
                lon = atanOf(frame[0] * gx + frame[1] * gy + frame[2] * gz, frame[6] * gx + frame[7] * gy + frame[8] * gz) + turn;
            }
            let row = (ASIN[latAt] + Math.PI / 2) * perLat - 0.5;
            row = row < 0 ? 0 : row > rows - 1 ? rows - 1 : row;
            let col = lon * perLon - 0.5;
            col -= Math.floor(col / cols) * cols;
            // A hair below zero wraps to exactly `cols` in doubles: the seam itself, column 0.
            if (col >= cols)
                col = 0;
            const r0 = row | 0;
            const r1 = r0 + 1 < rows ? r0 + 1 : r0;
            const c0 = col | 0;
            const c1 = c0 + 1 < cols ? c0 + 1 : 0;
            const fr = row - r0;
            const fc = col - c0;
            const a = cloud[r0 * cols + c0] * (1 - fc) + cloud[r0 * cols + c1] * fc;
            const b = cloud[r1 * cols + c0] * (1 - fc) + cloud[r1 * cols + c1] * fc;
            const cover = a * (1 - fr) + b * fr;
            if (cover <= 0.02)
                continue;
            // Ragged: the patch map (turning with the grid) takes a bite out of thin cloud and fills in thick.
            const u = Math.floor((lon / (Math.PI * 2)) * MAP_W * 2) & (MAP_W - 1);
            const vrow = Math.max(on_page_1.PAGE.on ? 0 : -1, ROW_AT[latAt]);
            const ragged = cover + (patches[vrow * MAP_W + u] - 0.5) * 0.6 * Math.min(1, cover * 2);
            const solid = (ragged - EDGE_LOW) * EDGE_SPAN;
            if (solid <= LEASTS[(bx & 3) + ((by & 3) << 2)])
                continue;
            const sa = storm[r0 * cols + c0] * (1 - fc) + storm[r0 * cols + c1] * fc;
            const sb = storm[r1 * cols + c0] * (1 - fc) + storm[r1 * cols + c1] * fc;
            const fury = sa * (1 - fr) + sb * fr;
            // Billows: a finer turn of the patch map shades the hollows between the tops of thick cloud.
            const fine = cover > 0.35 ? patches[Math.min(MAP_H - 1, vrow * 2 % MAP_H) * MAP_W + ((u * 3) % MAP_W)] : 1;
            for (let y = by; y <= yLast; y += 1) {
                const py = (y + 0.5 - cy) / r;
                for (let x = bx; x <= xEnd; x += 1) {
                    const bayer = BAYER[(x & 3) + ((y & 3) << 2)];
                    // Banks, not a haze of dots: solid where it is cloudy, dithered only across the edge from clear to covered.
                    if (bayer >= solid)
                        continue;
                    const px = (x + 0.5 - cx) / r;
                    const d2 = px * px + py * py;
                    if (d2 > 1)
                        continue;
                    const bin = capped ? Math.min(CAP_BINS, (d2 * CAP_BINS) | 0) : 0;
                    const brightness = capped ? capSin[bin] * (px * lx + py * ly) - capCos[bin] * lz : px * lx + py * ly - Math.sqrt(1 - d2) * lz;
                    const day = brightness > 0.12 ? 2 : brightness > -0.12 ? (bayer < 0.5 ? 1 : 0) : 0;
                    // (TWO SUNS: lit where the disc under it is, on the other sun's side as bright as that is, in its colour.)
                    if (two !== undefined && (day === 0 || two.lit2 > two.lit1)) {
                        const second = capped ? capSin[bin] * (px * two.x + py * two.y) - capCos[bin] * two.z : px * two.x + py * two.y - Math.sqrt(1 - d2) * two.z;
                        if ((0, exports.onDay)(second, bayer)) {
                            pixels[y * w + x] = fury > 0.05 && bayer < fury * 1.2 ? stormTheirs : fine + (bayer - 0.5) * 0.2 < 0.42 ? shadeTheirs : litTheirs;
                            continue;
                        }
                    }
                    if (fury > 0.05 && bayer < fury * 1.2)
                        pixels[y * w + x] = day === 0 ? stormDark : fury > 0.55 && bayer < fury * 0.6 ? stormCore : stormLit;
                    else if (day === 2)
                        pixels[y * w + x] = fine + (bayer - 0.5) * 0.2 < 0.42 ? shade : lit;
                    else
                        pixels[y * w + x] = day === 1 ? dusk : dark;
                }
            }
        }
    }
}
