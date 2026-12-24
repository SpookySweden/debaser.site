"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.groundLights = exports.LOWLAND = exports.SEA = exports.NIGHT_KEEP = exports.GROUND_FROM = exports.GROUND = void 0;
exports.noise3 = noise3;
exports.nightTexture = nightTexture;
exports.groundView = groundView;
/**
 * LOW ACROSS THE GROUND (STARFIELD DESCENT push 7a, R1204-02, SPEC-starfield-descent.md section 7; Luke, 2026-12-04: "Low,
 * across the ground", "Lights and trails only (Recommended)"; R1202-08 folded in: "Fold into DESCENT (Recommended)").
 * - NIGHT TEXTURE (R1202-08): a planet drawn close keeps its patches or bands on its night side, very dim, instead of one flat
 *   colour, so a skyline seen at night is not a plain dark mass. Read from the same map, the same way, as `closeup.ts`
 *   bandedDisc draws its day side (through `groundAt`), so the patches run on across the line into night.
 * - THE GROUND: at the bottom of the descent (`GROUND_FROM` down, a rung, so it ripples in from the planet's middle out to the
 *   horizon) a rocky or metal world's ground is drawn looking across it: its map's seas and land, with swells at the ground's
 *   own scale where the map nears its shore (coasts, islands, lakes), hills shaded by their slope against the sun, a pale
 *   dotted surf along the coasts, the land fading into the air's haze toward the horizon. The clouds are drawn after it, so
 *   the weather lies over it.
 * - With MAN-MADE on, its night side has CITY LIGHTS (single warm cells on land, thickest along low coasts, none at sea or on
 *   the heights) and BOAT WAKES (a moving light on the sea near a coast with a short dotted trail behind it). Lights only:
 *   never the shape of a city, a building or a boat. Both are fixed to the ground, so they turn with the planet.
 * Everything comes from the planet's own map and seed and the sky's steady clock: the same moment, the same ground.
 * Gated by `GROUND.on` (as AIR.on, WEATHER.on and SKY.on): off, the picture is as push 6 left it.
 */
const veil_1 = require("./veil");
const engine_1 = require("../engine");
const closeup_1 = require("./closeup");
/** The gate: off, nothing here happens (the pinned pictures predate it). */
exports.GROUND = { on: true };
/** How far down into the air (`air.ts` descentOf) the ground comes in: the rung at the bottom of the descent. */
exports.GROUND_FROM = 0.85;
/** How much of its day tone the night side keeps (R1202-08: "very dim"). */
exports.NIGHT_KEEP = 0.16;
/** Where the map turns from sea to land (`closeup.ts` bandedDisc draws under this its darkest patches). */
exports.SEA = 0.36;
/** The map's middling patches (bandedDisc's second tone) start here. */
exports.LOWLAND = 0.46;
/** How finely the coasts and hills are made, in waves round the planet (a planet's radius is 1). */
const SWELL_WAVES = 30;
const HILL_WAVES = 70;
const ROCK_WAVES = 230;
/** City lights: how many sites round the planet, and the waves of the stretches they gather in. */
const CITY_SITES = 900;
const CITY_WAVES = 34;
/** Boats: how many places round the planet one may sail, how fast (a share of its place a second). */
const BOAT_PLACES = 170;
const BOAT_SPEED = 0.035;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((n) => (n + 0.5) / 16);
/** asin by table (read for every block of a planet filling the screen). */
const ASIN_STEPS = 2048;
const ASIN = Float32Array.from({ length: ASIN_STEPS + 1 }, (_, n) => Math.asin(-1 + (2 * n) / ASIN_STEPS));
const asinOf = (v) => ASIN[Math.round(((v < -1 ? -1 : v > 1 ? 1 : v) + 1) * (ASIN_STEPS / 2))];
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
/* ------------------------------------------------------------------ value noise on the sphere (no seams, no pole) */
const PERM = new Uint8Array(512);
const VALUE = new Float32Array(256);
(() => {
    let s = 0x9e3779b9;
    const next = () => {
        s = (s ^ (s << 13)) >>> 0;
        s = (s ^ (s >>> 17)) >>> 0;
        s = (s ^ (s << 5)) >>> 0;
        return s / 4294967296;
    };
    const order = Array.from({ length: 256 }, (_, n) => n);
    for (let n = 255; n > 0; n -= 1) {
        const k = Math.floor(next() * (n + 1));
        [order[n], order[k]] = [order[k], order[n]];
    }
    for (let n = 0; n < 512; n += 1)
        PERM[n] = order[n & 255];
    for (let n = 0; n < 256; n += 1)
        VALUE[n] = next();
})();
const lattice = (x, y, z) => VALUE[PERM[PERM[PERM[x & 255] + (y & 255)] + (z & 255)]];
/** Smooth value noise, 0 to 1, at a point in space (a planet's point times its waves). */
function noise3(x, y, z) {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const iz = Math.floor(z);
    let fx = x - ix;
    let fy = y - iy;
    let fz = z - iz;
    fx = fx * fx * (3 - 2 * fx);
    fy = fy * fy * (3 - 2 * fy);
    fz = fz * fz * (3 - 2 * fz);
    const a = lattice(ix, iy, iz) + (lattice(ix + 1, iy, iz) - lattice(ix, iy, iz)) * fx;
    const b = lattice(ix, iy + 1, iz) + (lattice(ix + 1, iy + 1, iz) - lattice(ix, iy + 1, iz)) * fx;
    const c = lattice(ix, iy, iz + 1) + (lattice(ix + 1, iy, iz + 1) - lattice(ix, iy, iz + 1)) * fx;
    const d = lattice(ix, iy + 1, iz + 1) + (lattice(ix + 1, iy + 1, iz + 1) - lattice(ix, iy + 1, iz + 1)) * fx;
    const near = a + (b - a) * fy;
    const far = c + (d - c) * fy;
    return near + (far - near) * fz;
}
/** A whole number for a lattice cell and a planet: 0 to 1. */
const cellHash = (x, y, z, which) => {
    let h = (Math.imul(x, 0x8da6b343) ^ Math.imul(y, 0xd8163841) ^ Math.imul(z, 0xcb1ab31f) ^ Math.imul(which + 1, 0x165667b1)) >>> 0;
    h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0;
    h = Math.imul(h ^ (h >>> 12), 0x297a2d39) >>> 0;
    return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
};
/** The tones bandedDisc gives a planet's ground or bands, in its order (`closeup.ts`). */
function dayTones(colour, white) {
    const black = (0, engine_1.pixel)(0, 0, 0);
    return [colour, (0, engine_1.mix)(black, colour, 0.55), (0, engine_1.mix)(colour, white, 0.2), (0, engine_1.mix)(black, colour, 0.74)];
}
/**
 * NIGHT TEXTURE (R1202-08): over a close planet's disc (as bandedDisc drew it: same middle, radius, bands, tilt, spin and
 * `which`), each cell it left in the flat `night` colour takes its own patch's or band's tone at `NIGHT_KEEP` of the way from
 * night, read just as bandedDisc reads its day side. The map is read once for each 2 x 2 block (each dot keeps its own dither).
 */
function nightTexture(pixels, w, h, cx, cy, r, colour, night, bands, tilt, spin, which, white, veil = null) {
    if (r < 4)
        return;
    const day = dayTones(colour, white);
    const tones = day.map((tone) => (0, engine_1.mix)(night, tone, exports.NIGHT_KEEP));
    // Rocky worlds: bandedDisc's three patch tones (darker under 0.36, dark under 0.46, else its colour).
    const [deep, mid, high] = [tones[1], tones[3], tones[0]];
    const [ct, st] = [Math.cos(tilt), Math.sin(tilt)];
    const x0 = Math.max(0, Math.floor(cx - r));
    const x1 = Math.min(w - 1, Math.ceil(cx + r));
    const y0 = Math.max(0, Math.floor(cy - r));
    const y1 = Math.min(h - 1, Math.ceil(cy + r));
    for (let by = y0; by <= y1; by += 2) {
        for (let bx = x0; bx <= x1; bx += 2) {
            if (veil !== null && (by & 7) > 1 && (0, veil_1.under)(veil, bx, by))
                continue;
            // Only blocks with a night cell in them.
            let any = false;
            for (let y = by; y <= Math.min(y1, by + 1) && !any; y += 1)
                for (let x = bx; x <= Math.min(x1, bx + 1); x += 1)
                    if (pixels[y * w + x] === night)
                        any = true;
            if (!any)
                continue;
            const ny = (by + 1 - cy) / r;
            const nx = (bx + 1 - cx) / r;
            if (nx * nx + ny * ny > 1.02)
                continue;
            const lat = asinOf(ny);
            const across = Math.sqrt(Math.max(0.0001, 1 - ny * ny));
            // bandedDisc's own reading: a banded world's wobble from the patch map at (nx / across + 1) * 20 round, a rocky world's
            // patch at its longitude turned by its spin (groundAt adds the planet's own shift, as bandedDisc does).
            const value = bands > 0 ? (0, closeup_1.groundAt)(which, ((nx / across + 1) * 20 * Math.PI * 2) / 128, lat) : (0, closeup_1.groundAt)(which, asinOf(nx / across) + Math.PI / 2 + spin, lat);
            const band = bands > 0 ? (ny * ct - nx * st + 1) * 0.5 * bands + (value - 0.5) * 0.7 : 0;
            for (let y = by; y <= Math.min(y1, by + 1); y += 1) {
                for (let x = bx; x <= Math.min(x1, bx + 1); x += 1) {
                    const i = y * w + x;
                    if (pixels[i] !== night)
                        continue;
                    const bayer = BAYER[(x & 3) + ((y & 3) << 2)];
                    if (bands > 0) {
                        const f = band - Math.floor(band);
                        const edge = bayer < 0.5 ? (f < 0.14 ? -1 : f > 0.86 ? 1 : 0) : 0;
                        pixels[i] = tones[(((Math.floor(band) + edge) % 4) + 4) % 4];
                    }
                    else {
                        const p = value + (bayer - 0.5) * 0.12;
                        pixels[i] = p < exports.SEA ? deep : p < exports.LOWLAND ? mid : high;
                    }
                }
            }
        }
    }
}
/** How many cells apart the ground is read (its grid; the cells between are read off the corners). */
const GRID = 4;
/** The reused grid of the ground's heights, city stretches and places (grown as needed): nothing made anew while drawing. */
let gridE = new Float32Array(0);
let gridG = new Float32Array(0);
let gridP = new Float32Array(0);
/**
 * Where cities gather at grid corner `g` (stretches of the coast), read from its place the first time a night light on low land
 * asks for it and kept for the rest of the frame: by day, at sea and on the heights it is never read (the budget).
 */
function gatherAt(g) {
    let v = gridG[g];
    if (v < 0) {
        const p = g * 3;
        v = clamp01((noise3(gridP[p] * CITY_WAVES + 11.3, gridP[p + 1] * CITY_WAVES, gridP[p + 2] * CITY_WAVES) - 0.48) * 3);
        gridG[g] = v;
    }
    return v;
}
/** A dot's own place on the ground (`nightLight` reads it). */
const dotPlace = new Float64Array(3);
/** How far along the ground one dot across (0 to 2) and one dot down (3 to 5) the screen go there (`nightLight` reads it). */
const dotStep = new Float64Array(6);
/** How many city lights and boat lights the last ground drew (for the check). */
exports.groundLights = { city: 0, boat: 0 };
/**
 * THE GROUND: over the disc of the followed planet (middle cx, cy and radius r in cells, as bandedDisc drew it), out to `part`
 * of the way from its middle to the farthest cell on screen (the rung's ripple; 1 is all of it), the ground seen across. Cells
 * bandedDisc drew in the planet's night colour stay on the night side (dim ground, and with MAN-MADE the lights); its dusk band
 * is kept; the rest is the lit ground.
 */
function groundView(pixels, w, h, cx, cy, r, part, look) {
    exports.groundLights.city = 0;
    exports.groundLights.boat = 0;
    if (r < 8 || part <= 0)
        return;
    const { colour, night, which, spin, white } = look;
    const black = (0, engine_1.pixel)(0, 0, 0);
    const haze = (0, engine_1.mix)(colour, white, 0.5);
    const dusk = (0, engine_1.mix)(night, haze, 0.25);
    const thick = clamp01(look.air / 0.017);
    const hazeCol = (0, engine_1.mix)(black, haze, 0.3 + 0.7 * look.day);
    // The lit ground's tones: sea deep and shallow, the land in shade, plain, lit and its heights.
    const deepSea = (0, engine_1.mix)(black, colour, 0.42);
    const sea = (0, engine_1.mix)(black, colour, 0.55);
    const shade = (0, engine_1.mix)(black, colour, 0.66);
    const plain = (0, engine_1.mix)(black, colour, 0.84);
    const lit = colour;
    const peak = (0, engine_1.mix)(colour, white, 0.28);
    const surf = (0, engine_1.mix)(colour, white, 0.55);
    const nightLand = (0, engine_1.mix)(night, colour, exports.NIGHT_KEEP);
    const nightSea = (0, engine_1.mix)(night, sea, exports.NIGHT_KEEP);
    const city = (0, engine_1.pixel)(255, 214, 160);
    const cityWhite = (0, engine_1.pixel)(255, 238, 214);
    const boatHead = (0, engine_1.pixel)(255, 244, 228);
    const boatTrail = (0, engine_1.mix)(night, (0, engine_1.pixel)(210, 220, 235), 0.55);
    // The sun's way across the screen (for the hills' shading): a slope facing it is lit.
    const lLen = Math.hypot(look.lx, look.ly) || 1;
    const [sx, sy] = [look.lx / lLen, look.ly / lLen];
    const x0 = Math.max(0, Math.floor(cx - r));
    const x1 = Math.min(w - 1, Math.ceil(cx + r));
    const y0 = Math.max(0, Math.floor(cy - r));
    const y1 = Math.min(h - 1, Math.ceil(cy + r));
    if (x1 < x0 || y1 < y0)
        return;
    // The ripple: cells nearer the middle than `ring` are drawn.
    const far = Math.hypot(Math.max(cx - x0, x1 + 1 - cx), Math.max(cy - y0, y1 + 1 - cy));
    const nearest = Math.hypot(Math.max(x0 - cx, 0, cx - x1 - 1), Math.max(y0 - cy, 0, cy - y1 - 1));
    const ring = part >= 1 ? Infinity : nearest + part * (far - nearest);
    const seam = ring - Math.max(1, (far - nearest) / 80);
    // The ground is read on a grid every GRID cells (its heights, its places and its city stretches), and each cell between read
    // off its grid square's four corners: far fewer reads of the noise than cells (the budget), and coasts smooth at the cell.
    const cols = Math.floor((x1 - x0) / GRID) + 2;
    const rows = Math.floor((y1 - y0) / GRID) + 2;
    if (gridE.length < cols * rows) {
        gridE = new Float32Array(cols * rows);
        gridG = new Float32Array(cols * rows);
        gridP = new Float32Array(cols * rows * 3);
    }
    for (let j = 0; j < rows; j += 1) {
        for (let k = 0; k < cols; k += 1) {
            let nx = (x0 + k * GRID + 0.5 - cx) / r;
            let ny = (y0 + j * GRID + 0.5 - cy) / r;
            // Corners past the rim are read at the rim (the cells beyond it are not drawn).
            const d2 = nx * nx + ny * ny;
            if (d2 > 0.9999) {
                const pull = Math.sqrt(0.9999 / d2);
                nx *= pull;
                ny *= pull;
            }
            // The point on the planet, fixed to its ground (bandedDisc's longitude, turned with the planet).
            // (Math.asin, not the table: low over the ground a dot is far finer than the table's step near the disc's edge.)
            const across = Math.sqrt(Math.max(0.0001, 1 - ny * ny));
            const angle = Math.asin(Math.max(-1, Math.min(1, nx / across))) + Math.PI / 2 + spin;
            const px = across * Math.cos(angle);
            const py = ny;
            const pz = across * Math.sin(angle);
            const g = j * cols + k;
            gridP[g * 3] = px;
            gridP[g * 3 + 1] = py;
            gridP[g * 3 + 2] = pz;
            const swell = noise3(px * SWELL_WAVES + 7.3, py * SWELL_WAVES, pz * SWELL_WAVES) - 0.5;
            const hills = noise3(px * HILL_WAVES, py * HILL_WAVES, pz * HILL_WAVES) - 0.5;
            const rocks = noise3(px * ROCK_WAVES, py * ROCK_WAVES, pz * ROCK_WAVES) - 0.5;
            // The map's seas and land, its coasts broken up by a nudge in space (the swells' and hills' own values: no more reads).
            const qx = px + swell * 0.05;
            const qy = py + hills * 0.05;
            const qz = pz - (swell + hills) * 0.035;
            const base = (0, closeup_1.groundAt)(which, Math.atan2(qz, qx), asinOf(qy / (Math.hypot(qx, qy, qz) || 1)));
            // Low down the view spans less than one patch of the map (and looks across its pole, where the map's rows close up), so
            // land and sea get swells at the ground's own scale: where the map is anywhere near its shore, coasts, islands and lakes;
            // deep in a patch, open sea or land with its hills.
            gridE[g] = base + swell * 0.8 + hills * 0.2 + rocks * 0.05;
            // Where cities gather: not read yet (`gatherAt` reads it the first time a night light on low land asks).
            gridG[g] = -1;
        }
    }
    const r2 = r * r;
    const fogReach = h * 0.12;
    // Rising toward the sun, a slope is lit (the height's change across two cells against the sun's way on screen).
    const [shadeX, shadeY] = [(sx * -18) / GRID, (sy * -18) / GRID];
    const nightHaze = (0, engine_1.mix)(night, hazeCol, 0.25);
    let stepOf = -1;
    let step = 1;
    for (let y = y0; y <= y1; y += 1) {
        const dy = y + 0.5 - cy;
        if (dy * dy > r2)
            continue;
        const j = ((y - y0) / GRID) | 0;
        const ty = (y - y0 - j * GRID) / GRID;
        for (let x = x0; x <= x1; x += 1) {
            const dx = x + 0.5 - cx;
            const d2 = dx * dx + dy * dy;
            if (d2 > r2)
                continue;
            const reach = Math.sqrt(d2);
            if (reach >= ring)
                continue;
            const i = y * w + x;
            const was = pixels[i];
            if (was === dusk)
                continue;
            const k = ((x - x0) / GRID) | 0;
            const tx = (x - x0 - k * GRID) / GRID;
            const g = j * cols + k;
            const e00 = gridE[g];
            const e10 = gridE[g + 1];
            const e01 = gridE[g + cols];
            const e11 = gridE[g + cols + 1];
            const top = e00 + (e10 - e00) * tx;
            const e = top + (e01 + (e11 - e01) * tx - top) * ty;
            const land = e >= exports.SEA;
            const bayer = BAYER[(x & 3) + ((y & 3) << 2)];
            // Toward the horizon the ground fades into the air's haze (thicker air, more).
            const fog = thick > 0 ? clamp01(1 - (r - reach) / fogReach) * (0.35 + 0.65 * thick) : 0;
            let out;
            if (was === night) {
                out = land ? nightLand : nightSea;
                // Lights only where one can be: low land in a stretch where cities gather, or the sea near a coast.
                let gather = 0;
                if (look.manmade && land && e <= 0.62) {
                    const g00 = gatherAt(g);
                    const g10 = gatherAt(g + 1);
                    const g01 = gatherAt(g + cols);
                    const g11 = gatherAt(g + cols + 1);
                    const gTop = g00 + (g10 - g00) * tx;
                    gather = gTop + (g01 + (g11 - g01) * tx - gTop) * ty;
                }
                if (look.manmade && reach < r - 1 && (land ? gather > 0 : e >= exports.SEA - 0.05)) {
                    const p = g * 3;
                    const c = (g + cols) * 3;
                    // How far one dot across and one down go on the ground there (the grid square's own, worked out once for it).
                    if (g !== stepOf) {
                        stepOf = g;
                        for (let n = 0; n < 3; n += 1) {
                            dotStep[n] = (gridP[p + 3 + n] - gridP[p + n]) / GRID;
                            dotStep[n + 3] = (gridP[c + n] - gridP[p + n]) / GRID;
                        }
                        step = Math.max(1e-6, Math.hypot(dotStep[0], dotStep[1], dotStep[2]), Math.hypot(dotStep[3], dotStep[4], dotStep[5]));
                    }
                    // Far off, only the dither's lowest quarter can hold a city light, and no boat shows (as nightLight says): the rest
                    // need not find their place.
                    const could = land ? step * CITY_SITES < 0.8 || bayer < 0.25 : step * BOAT_PLACES < 0.8;
                    // The dot's own place on the ground (read off the grid square's corners).
                    if (could) {
                        for (let n = 0; n < 3; n += 1) {
                            const pTop = gridP[p + n] + (gridP[p + 3 + n] - gridP[p + n]) * tx;
                            dotPlace[n] = pTop + (gridP[c + n] + (gridP[c + 3 + n] - gridP[c + n]) * tx - pTop) * ty;
                        }
                    }
                    const light = could ? nightLight(step, land, e, gather * (1 + 2.5 * clamp01(1 - (e - exports.SEA) / 0.08)) * 0.12, which, look.clock, bayer) : 0;
                    if (light === 1) {
                        out = bayer < 0.25 ? cityWhite : city;
                        exports.groundLights.city += 1;
                    }
                    else if (light === 2) {
                        out = boatHead;
                        exports.groundLights.boat += 1;
                    }
                    else if (light === 3)
                        out = boatTrail;
                }
                if (fog > 0 && bayer < fog * 0.6 && out !== city && out !== cityWhite && out !== boatHead)
                    out = nightHaze;
            }
            else {
                if (!land)
                    out = e < exports.SEA - 0.06 ? deepSea : sea;
                else if (Math.abs(e - exports.SEA) < 0.012 && bayer < 0.6)
                    out = surf;
                else {
                    // Shade, plain, lit and the heights, dithered between by the slope (the grid square's own, across and down).
                    const slope = ((e10 - e00) * (1 - ty) + (e11 - e01) * ty) * shadeX + ((e01 - e00) * (1 - tx) + (e11 - e10) * tx) * shadeY;
                    const t = 0.5 + slope + (e - exports.LOWLAND) * 0.6 + (bayer - 0.5) * 0.35;
                    out = t < 0.25 ? shade : t < 0.55 ? plain : t < 0.95 ? lit : peak;
                }
                if (bayer < fog)
                    out = hazeCol;
            }
            pixels[i] = reach >= seam ? (0, engine_1.mix)(out, white, 0.35) : out;
        }
    }
}
/**
 * What light, if any, a night dot shows (0 none, 1 a city light, 2 a boat's light, 3 its wake): the dot's own place on the
 * ground in `dotPlace`, `step` how much ground one dot spans, `chance` a city light's here (its stretch and the coast's
 * nearness), `bayer` the dot's own dither. Every light is one dot: far off, where a
 * dot spans many sites, a city's lights are a spaced dither (never two dots touching) and a boat too small to show.
 */
function nightLight(step, land, e, chance, which, clock, bayer) {
    const [jx, jy, jz] = [dotPlace[0], dotPlace[1], dotPlace[2]];
    if (land) {
        // Cities gather along low coasts (the chance): none on the heights, thinner inland, in stretches of the coast.
        if (e > 0.62 || chance <= 0)
            return 0;
        const fx = jx * CITY_SITES;
        const fy = jy * CITY_SITES;
        const fz = jz * CITY_SITES;
        const [ix, iy, iz] = [Math.floor(fx), Math.floor(fy), Math.floor(fz)];
        const foot = step * CITY_SITES;
        if (foot >= 0.8) {
            // Far off one dot spans several sites: the stretch lit as single dots on the 4 x 4 dither's lowest quarter (dots two
            // apart, never touching), each kept by its site's hash with a chance by how many sites it holds, at most four in ten, so
            // a dense city scatters instead of showing the dither's grid (seven in ten still read as patches of a grid at 1366).
            return bayer < 0.25 && cellHash(ix, iy, iz, which) < Math.min(0.4, chance * foot * foot * 2) ? 1 : 0;
        }
        if (cellHash(ix, iy, iz, which) >= chance)
            return 0;
        // Near, a site is one dot: lit only where the ground passes its middle (measured along the ground, the up taken out), within
        // a dot of it, so a light stays one dot however near.
        const jLen = Math.hypot(jx, jy, jz) || 1;
        const [ux, uy, uz] = [jx / jLen, jy / jLen, jz / jLen];
        let [vx, vy, vz] = [fx - ix - 0.5, fy - iy - 0.5, fz - iz - 0.5];
        const up = vx * ux + vy * uy + vz * uz;
        [vx, vy, vz] = [vx - up * ux, vy - up * uy, vz - up * uz];
        return Math.abs(up) < 0.5 && Math.hypot(vx, vy, vz) < foot * 0.6 ? 1 : 0;
    }
    // Boats: on the sea near a coast, a few places each with one boat sailing across it.
    if (e < exports.SEA - 0.05)
        return 0;
    // Far off, where one dot spans a place or more, a boat is too small to show.
    if (step * BOAT_PLACES >= 0.8)
        return 0;
    const fx = jx * BOAT_PLACES;
    const fy = jy * BOAT_PLACES;
    const fz = jz * BOAT_PLACES;
    const [ix, iy, iz] = [Math.floor(fx), Math.floor(fy), Math.floor(fz)];
    if (cellHash(ix, iy, iz, which + 101) >= 0.3)
        return 0;
    // Its heading along the ground (across the place's up), and where along its way it is now.
    const [cxp, cyp, czp] = [ix + 0.5, iy + 0.5, iz + 0.5];
    const cLen = Math.hypot(cxp, cyp, czp) || 1;
    const [nx, ny, nz] = [cxp / cLen, cyp / cLen, czp / cLen];
    let [hx, hy, hz] = [cellHash(ix, iy, iz, which + 202) - 0.5, cellHash(ix, iy, iz, which + 303) - 0.5, cellHash(ix, iy, iz, which + 404) - 0.5];
    const along = hx * nx + hy * ny + hz * nz;
    [hx, hy, hz] = [hx - along * nx, hy - along * ny, hz - along * nz];
    const hLen = Math.hypot(hx, hy, hz) || 1;
    [hx, hy, hz] = [hx / hLen, hy / hLen, hz / hLen];
    const t = (clock * BOAT_SPEED + cellHash(ix, iy, iz, which + 505)) % 1;
    const travel = (t - 0.5) * 0.8;
    // From the boat to the dot, flattened onto the ground there.
    let [vx, vy, vz] = [fx - (cxp + hx * travel), fy - (cyp + hy * travel), fz - (czp + hz * travel)];
    const up = vx * nx + vy * ny + vz * nz;
    [vx, vy, vz] = [vx - up * nx, vy - up * ny, vz - up * nz];
    const ahead = vx * hx + vy * hy + vz * hz;
    const side = Math.hypot(vx - ahead * hx, vy - ahead * hy, vz - ahead * hz);
    const foot = step * BOAT_PLACES;
    const head = foot * 0.6;
    // The boat's light is the one dot it sits in: from the boat to this dot, in dots across and down the screen (the ground's own
    // steps there undone), so where the ground is foreshortened it is still one dot, not a smear of several.
    const [ax, ay, az, dx, dy, dz] = [dotStep[0], dotStep[1], dotStep[2], dotStep[3], dotStep[4], dotStep[5]];
    const [aa, ad, dd] = [ax * ax + ay * ay + az * az, ax * dx + ay * dy + az * dz, dx * dx + dy * dy + dz * dz];
    const det = aa * dd - ad * ad;
    if (det > 1e-30) {
        const [gx, gy, gz] = [vx / BOAT_PLACES, vy / BOAT_PLACES, vz / BOAT_PLACES];
        const [ga, gd] = [gx * ax + gy * ay + gz * az, gx * dx + gy * dy + gz * dz];
        const [ox, oy] = [(ga * dd - gd * ad) / det, (gd * aa - ga * ad) / det];
        if (ox >= -0.5 && ox < 0.5 && oy >= -0.5 && oy < 0.5)
            return 2;
    }
    else if (Math.abs(ahead) < head && side < head)
        return 2;
    // The wake: behind it, a dotted line that fades.
    if (ahead < 0 && ahead > -0.16 && side < head * 0.8) {
        const dot = Math.floor(-ahead / (head * 2.2));
        if (dot % 2 === 1 && cellHash(ix, iy, dot, which + 606) < 1 + ahead / 0.16)
            return 3;
    }
    return 0;
}
