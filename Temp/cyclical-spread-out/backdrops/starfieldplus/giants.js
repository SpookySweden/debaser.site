"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ringNearLights = exports.PATTERN_NAMES = exports.cloudLights = exports.deckEase = exports.GAS_DECK = exports.NO_DECK = void 0;
exports.deckOf = deckOf;
exports.ringside = ringside;
exports.deckRays = deckRays;
exports.cloudTops = cloudTops;
exports.anomalyGround = anomalyGround;
exports.ringNear = ringNear;
/**
 * THE GAS GIANTS FROM LOW DOWN (STARFIELD DESCENT push 7b, R1204-02, SPEC-starfield-descent.md section 7; Luke, 2026-12-04:
 * "All three their own way (Recommended)"). Built on 2026-12-06 and brought onto TURNS and OMEGA on 2026-12-19. At the bottom of
 * the descent onto a world TERRAIN has no ground for (CYCLICAL OMEGA's galaxies only; STARFIELDPLUS is frozen):
 * - CLOUD TOPS: a gas giant's own bands broken into finer belts that close up toward the horizon, their eddies carried by jets
 *   that run each belt the other way from its neighbours, and dark oval storms with a pale rim drifting among them.
 * - THE ODD WORLD: the one anomaly of a galaxy has its own pattern laid across it, one of eight dither families in two or three
 *   tones of its own colour. A pattern, never a picture.
 * - THE RING: a ringed giant's ring as a band of particles across the sky, its ringlets and its gap, going round.
 * The clouds and the pattern lie on the world itself (its true axis and turning, `turns.ts`), so a drag slides over them.
 * Everything comes from the world's own number and the sky's steady clock: the same moment, the same picture.
 */
const engine_1 = require("../engine");
const closeup_1 = require("./closeup");
const ground_1 = require("./ground");
const layers_1 = require("./layers");
/** What the bottom of the descent shows: not one of these worlds, a gas giant's cloud tops, or an odd world's pattern (0 to 7). */
exports.NO_DECK = -2;
exports.GAS_DECK = -1;
/** Which of them system k's planet p is. A world whose kind was changed on the EDIT card is what it was made into. */
function deckOf(systems, k, p) {
    const body = k < 0 ? undefined : (0, layers_1.bodiesOf)(systems)[k]?.bodies.find((one) => one.planet === p && one.moon === -1);
    if (body === undefined)
        return exports.NO_DECK;
    return body.kind === 'anomaly' ? Math.max(0, body.pattern) : body.kind === 'gas' ? exports.GAS_DECK : exports.NO_DECK;
}
/**
 * Time slows over a giant as it does over a world with ground: a giant turns in half a minute, and from 1.03 radii its clouds
 * would cross the whole view in a second. 1 at SKYLINE (1.1 radii) and farther, DECK_SLOW at the bottom, an equal share a roll.
 */
const DECK_SLOW = 0.01;
const deckEase = (away) => (away === undefined ? 1 : DECK_SLOW ** Math.min(1, Math.max(0, (1.1 - away) / 0.07)) * (away < 1.03 ? Math.max(0.1, (away - 1) / 0.03) : 1)); // (Under 1.03, INTO A GAS WORLD's alone, slower still: `gas/way.ts`.)
exports.deckEase = deckEase;
/** The ring from low down, in the giant's radii: where it starts and ends, and the gap in it. */
const RING_INNER = 1.45;
const RING_OUTER = 2.3;
const RING_GAP = [1.86, 1.93];
/** Nearer than this (in its radii) the orbit of a ringed giant goes round to where its ring stands open ahead. */
const RINGSIDE_FROM = 2.4;
/** The sight lines asked about: this far over the horizon and this far aside (shares of the focal length), from 1.03 radii. */
const SIGHT_UP = [0.07, 0.15, 0.23, 0.31];
const SIGHT_ASIDE = [-0.75, -0.4, 0, 0.4, 0.75];
const LOW_AWAY = 1.03;
/**
 * A ringed giant, rolled down to with nobody's hand on the view: where the orbit should go so its ring stands across the sky
 * ahead once down, by day: how far round from the sun's line (`aside`) and how high (`pitch`), the place most of whose sight
 * lines meet the ring in the light. Null for any other world, farther out, or where none does. `line` is the heading the sun
 * shines along, `shine` the way it shines, `ring` the ring's plane; `last` what it said before, kept to unless another place
 * is clearly better.
 */
function ringside(systems, k, p, away, line, shine, ring, last) {
    if (away === undefined || away > RINGSIDE_FROM || ring === undefined || systems[k]?.planets[p]?.ring !== true || deckOf(systems, k, p) !== exports.GAS_DECK)
        return null;
    const [ax, ay, az] = [ring.py * ring.qz - ring.pz * ring.qy, ring.pz * ring.qx - ring.px * ring.qz, ring.px * ring.qy - ring.py * ring.qx];
    const sl = Math.hypot(shine.x, shine.y, shine.z) || 1;
    const [lx, ly, lz] = [shine.x / sl, shine.y / sl, shine.z / sl];
    const sin = 1 / LOW_AWAY;
    const cos = Math.sqrt(1 - sin * sin);
    let best = null;
    let least = Infinity;
    for (let a = -6; a <= 6; a += 1) {
        const aside = a * 0.2;
        const [s, c] = [Math.sin(line + aside), Math.cos(line + aside)];
        for (let b = 0; b <= 10; b += 1) {
            const pitch = b * -0.12;
            const [sp, cp] = [Math.sin(pitch), Math.cos(pitch)];
            // The way to the giant's middle (the camera is LOW_AWAY back along it), and the view's own up.
            const [fx, fy, fz] = [s * cp, sp, c * cp];
            const [ux, uy, uz] = [-s * sp, cp, -c * sp];
            const day = fx * lx + fy * ly + fz * lz;
            const over = -LOW_AWAY * (fx * ax + fy * ay + fz * az);
            let open = 0;
            for (const up of SIGHT_UP) {
                // Along the horizon ahead, then up from it.
                const [m, n] = [cos - up * sin, sin + up * cos];
                for (const side of SIGHT_ASIDE) {
                    const [dx, dy, dz] = [fx * m + ux * n + c * side, fy * m + uy * n, fz * m + uz * n - s * side];
                    const t = -over / (dx * ax + dy * ay + dz * az);
                    if (!(t > 0))
                        continue;
                    const [x, y, z] = [dx * t - fx * LOW_AWAY, dy * t - fy * LOW_AWAY, dz * t - fz * LOW_AWAY];
                    const reach = x * x + y * y + z * z;
                    if (reach < RING_INNER * RING_INNER || reach > RING_OUTER * RING_OUTER)
                        continue;
                    const behind = x * lx + y * ly + z * lz;
                    if (behind < 0 || reach - behind * behind > 1)
                        open += 1;
                }
            }
            if (open < 3)
                continue;
            const moved = last === null ? 0 : Math.hypot(aside - last.aside, pitch - last.pitch);
            const cost = Math.max(0, 0.55 - open / 20) + 3 * Math.max(0, 0.45 - day) + 0.08 * Math.min(1, moved) + 0.02 * Math.abs(aside);
            if (cost < least)
                [least, best] = [cost, { aside, pitch }];
        }
    }
    return least > 0.6 ? null : best;
}
/** How much of its day tone the night side keeps (as the ground's, `ground.ts` NIGHT_KEEP). */
const NIGHT_KEEP = 0.16;
/** How many cells apart the clouds are read (the cells between are read off the corners). */
const GRID = 4;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((n) => (n + 0.5) / 16);
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
/** A fixed draw from 0 to 1 for three whole numbers. */
function draw(a, b, c) {
    let x = (Math.imul(a + 1013, 374761393) + Math.imul(b + 77, 668265263) + Math.imul(c + 5, 1440662683)) | 0;
    x = Math.imul(x ^ (x >>> 13), 1274126177);
    return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
}
/**
 * The view from low down, in the world's own frame: where the camera is, and the way each cell looks (`at` + x across + y
 * down). It is looked at from over the drawn horizon, so the clouds meet the disc's edge just where the sky's air starts.
 */
const eye = new Float64Array(3);
const at = new Float64Array(3);
const across = new Float64Array(3);
const down = new Float64Array(3);
const sun = new Float64Array(3);
const sun2 = new Float64Array(3);
function seat(w, h, cx, cy, r, look) {
    const { frame: m, focal } = look;
    const away = Math.max(1.0001, look.away);
    // From the disc's middle toward the middle of the screen: the top of the horizon.
    let [ex, ey] = [w / 2 - cx, h / 2 - cy];
    const el = Math.hypot(ex, ey);
    [ex, ey] = el < 1 ? [0, -1] : [ex / el, ey / el];
    const [topX, topY] = [cx + ex * r, cy + ey * r];
    const sin = 1 / away;
    const cos = Math.sqrt(1 - sin * sin);
    for (let n = 0; n < 3; n += 1) {
        const [x, y, z] = [m[n * 3], m[n * 3 + 1], m[n * 3 + 2]];
        const ahead = (x * ex + y * ey) * sin + z * cos;
        const up = (x * ex + y * ey) * cos - z * sin;
        const right = y * ex - x * ey;
        eye[n] = -z * away;
        across[n] = (up * ex - right * ey) / focal;
        down[n] = (up * ey + right * ex) / focal;
        at[n] = ahead - across[n] * topX - down[n] * topY;
        sun[n] = x * look.lx + y * look.ly + z * look.lz;
        if (look.two !== undefined)
            sun2[n] = x * look.two.x + y * look.two.y + z * look.two.z;
    }
}
/** INSIDE A STORM (`inside.ts`): the same view, for whatever else is looked at from here: read it before the next world is drawn. */
function deckRays(w, h, cx, cy, r, look) {
    seat(w, h, cx, cy, r, look);
    return { eye, at, across, down };
}
/** Where cell (x, y) meets the world (a point of its unit ball, at its edge for a cell that just misses it); says how far off. */
const spot = new Float64Array(3);
let slant = 1;
function meet(x, y) {
    const dx = at[0] + across[0] * x + down[0] * y;
    const dy = at[1] + across[1] * x + down[1] * y;
    const dz = at[2] + across[2] * x + down[2] * y;
    const a = dx * dx + dy * dy + dz * dz;
    const b = eye[0] * dx + eye[1] * dy + eye[2] * dz;
    const c = eye[0] * eye[0] + eye[1] * eye[1] + eye[2] * eye[2] - 1;
    const under = b * b - a * c;
    const t = under > 0 ? (-b - Math.sqrt(under)) / a : -b / a;
    const [px, py, pz] = [eye[0] + dx * t, eye[1] + dy * t, eye[2] + dz * t];
    const l = Math.hypot(px, py, pz) || 1;
    [spot[0], spot[1], spot[2]] = [px / l, py / l, pz / l];
    const far = t * Math.sqrt(a);
    slant = Math.max(0.02, under > 0 ? Math.sqrt(under) / Math.sqrt(a) : 0);
    return far;
}
/** The reused grids (grown as needed): nothing made anew while drawing. */
let gridA = new Float32Array(0);
let gridB = new Float32Array(0);
let gridL = new Float32Array(0);
/** TWO SUNS: how the other sun lights each corner, as gridL is the first's. */
let gridO = new Float32Array(0);
/** How the first sun lights the place `spot`, the other sun's light put down at `g`. */
function litAt(look, g) {
    const one = spot[0] * sun[0] + spot[1] * sun[1] + spot[2] * sun[2];
    if (look.two !== undefined)
        gridO[g] = spot[0] * sun2[0] + spot[1] * sun2[1] + spot[2] * sun2[2];
    return one;
}
function partOf(w, h, cx, cy, r, part) {
    const x0 = Math.max(0, Math.floor(cx - r));
    const x1 = Math.min(w - 1, Math.ceil(cx + r));
    const y0 = Math.max(0, Math.floor(cy - r));
    const y1 = Math.min(h - 1, Math.ceil(cy + r));
    if (part <= 0 || r < 8 || x0 > x1 || y0 > y1)
        return null;
    const far = Math.hypot(Math.max(cx - x0, x1 + 1 - cx), Math.max(cy - y0, y1 + 1 - cy));
    const nearest = Math.hypot(Math.max(x0 - cx, 0, cx - x1 - 1), Math.max(y0 - cy, 0, cy - y1 - 1));
    const ring = part >= 1 ? Infinity : nearest + part * (far - nearest);
    const cols = Math.floor((x1 - x0) / GRID) + 2;
    const rows = Math.floor((y1 - y0) / GRID) + 2;
    if (gridA.length < cols * rows) {
        gridA = new Float32Array(cols * rows);
        gridB = new Float32Array(cols * rows);
        gridL = new Float32Array(cols * rows);
        gridO = new Float32Array(cols * rows);
    }
    return { x0, x1, y0, y1, cols, rows, ring, seam: ring - Math.max(1, (far - nearest) / 80) };
}
/** The finer belts, from pole to pole, and the storms' rows; how big the eddies are (waves a radius, along a belt). */
const BELTS = 92;
const WARP_WAVES = 13;
const EDDY_WAVES = 62;
const CURL_WAVES = 210;
/** How fast the jets carry the eddies along the belts, and the storms all together (radians a second). */
const JET_SPEED = 0.0022;
const STORM_SPEED = 0.0007;
const STORM_ROW = 0.06;
const STORM_WIDE = 0.15;
const STORM_CHANCE = 0.6;
const beltTone = new Float32Array(BELTS + 8);
const beltCos = new Float32Array(BELTS + 8);
const beltSin = new Float32Array(BELTS + 8);
/** The bands' own lights as the disc draws them from orbit (bandedDisc's four tones, darkest to palest). */
const BAND_LIGHT = [0.15, -0.5, 0.5, -0.15];
/** How much storm the last cloud tops held, in corners of the grid (the check reads it). */
exports.cloudLights = { storm: 0 };
/**
 * CLOUD TOPS: over the disc of the gas giant followed (middle cx, cy and radius r in cells, as bandedDisc drew it), out to
 * `part` of the way from its middle (the rung's ripple; 1 is all of it). Night keeps it dim; the haze takes the horizon.
 */
function cloudTops(pixels, w, h, cx, cy, r, part, look) {
    exports.cloudLights.storm = 0;
    const area = partOf(w, h, cx, cy, r, part);
    if (area === null)
        return;
    const { colour, night, white, which, clock } = look;
    seat(w, h, cx, cy, r, look);
    const black = (0, engine_1.pixel)(0, 0, 0);
    const tones = [(0, engine_1.mix)(black, colour, 0.4), (0, engine_1.mix)(black, colour, 0.55), (0, engine_1.mix)(black, colour, 0.74), colour, (0, engine_1.mix)(colour, white, 0.2), (0, engine_1.mix)(colour, white, 0.42)];
    const seed = (which % 97) * 3.7;
    for (let b = 0; b < beltTone.length; b += 1) {
        const turn = (b & 1 ? 1 : -1) * (0.5 + draw(b, which, 1)) * JET_SPEED * clock;
        beltTone[b] = draw(b, which, 2) * 2 - 1 + (b & 1 ? 0.35 : -0.35);
        beltCos[b] = Math.cos(turn);
        beltSin[b] = Math.sin(turn);
    }
    const { x0, y0, cols, rows } = area;
    const spread = GRID / look.focal;
    for (let j = 0; j < rows; j += 1) {
        for (let k = 0; k < cols; k += 1) {
            const far = meet(x0 + k * GRID + 0.5, y0 + j * GRID + 0.5);
            const g = j * cols + k;
            const [x, north, z] = [spot[0], spot[1], spot[2]];
            // How much of the world one square of the grid spans there: what is finer than that fades out toward the horizon.
            const foot = (far * spread) / slant;
            const warp = (0, ground_1.noise3)(x * WARP_WAVES + seed, north * WARP_WAVES * 2, z * WARP_WAVES) - 0.5;
            const row = (north + 1) * 0.5 * BELTS + warp * 2.2;
            const belt = Math.min(BELTS + 5, Math.max(0, Math.floor(row)));
            const f = row - belt;
            const [c, s] = [beltCos[belt], beltSin[belt]];
            const [ax, az] = [x * c - z * s, x * s + z * c];
            const eddy = (0, ground_1.noise3)(ax * EDDY_WAVES + seed, north * EDDY_WAVES * 4, az * EDDY_WAVES) - 0.5;
            const curl = (0, ground_1.noise3)(ax * CURL_WAVES + eddy * 4, north * CURL_WAVES * 2.2 + eddy * 3, az * CURL_WAVES + seed) - 0.5;
            const edge = clamp01((f + eddy * 0.5 - 0.68) / 0.32);
            const tone = beltTone[belt] + (beltTone[belt + 1] - beltTone[belt]) * edge;
            const band = BAND_LIGHT[((Math.floor((1 - north) * 0.5 * look.bands + warp * 0.7) % 4) + 4) % 4];
            const whole = clamp01(1.6 - foot * BELTS * 0.8);
            const fine = clamp01(1.6 - foot * EDDY_WAVES);
            let light = 0.52 + band * 0.16 + tone * 0.31 * whole + eddy * 0.3 * fine + curl * 0.2 * clamp01(1.6 - foot * CURL_WAVES * 0.7);
            // Storms: at most one oval to a box of latitude and longitude, all drifting together.
            const boxRow = Math.floor(north / STORM_ROW);
            const middle = (boxRow + 0.5) * STORM_ROW;
            const girth = Math.sqrt(Math.max(0.02, 1 - middle * middle));
            const round = Math.max(3, Math.floor((Math.PI * 2 * girth) / STORM_WIDE));
            const lon = ((Math.atan2(x, z) + STORM_SPEED * clock) / (Math.PI * 2)) * round;
            const boxAt = Math.floor(lon);
            const box = ((boxAt % round) + round) % round;
            if (draw(box, boxRow, which) < STORM_CHANCE) {
                const big = 0.55 + 0.45 * draw(box, boxRow, which + 1);
                const [long, tall] = [STORM_WIDE * 0.34 * big, STORM_ROW * 0.42 * big];
                const dLong = ((lon - boxAt - 0.5 - (draw(box, boxRow, which + 2) - 0.5) * 0.28) / round) * Math.PI * 2 * girth;
                const dTall = north - middle - (draw(box, boxRow, which + 3) - 0.5) * 0.1 * STORM_ROW;
                const out = Math.hypot(dLong / long, dTall / tall);
                if (out < 1.25) {
                    // A dark eye, arms winding into it, and a pale rim that melts into the belts.
                    const arms = Math.sin(Math.atan2(dTall / tall, dLong / long) * 2 + out * 9 + clock * 0.12);
                    const rim = clamp01((out - 0.68) / 0.26);
                    const inside = (0.1 + 0.16 * out + 0.15 * arms * out + curl * 0.2) * (1 - rim) + (0.92 + curl * 0.3) * rim;
                    const melt = clamp01((1.25 - out) / 0.3);
                    light += (inside - light) * melt;
                    if (out < 0.82)
                        exports.cloudLights.storm += 1;
                }
            }
            const lit = litAt(look, g);
            // Lower sun, longer shadows: the clouds dim toward the night side.
            gridA[g] = light * (0.6 + 0.4 * clamp01(((look.two === undefined ? lit : Math.max(lit, gridO[g])) + 0.1) / 0.45)) * (tones.length - 1);
            gridL[g] = lit;
        }
    }
    paint(pixels, w, h, cx, cy, r, area, look, tones, null);
}
/** The anomaly's pattern families (`bodies.ts` `pattern`): what is seen at the bottom of its descent. */
exports.PATTERN_NAMES = ['stripes', 'checks', 'rings', 'terraces', 'dots', 'diagonals', 'waves', 'bricks'];
/** The pattern's cells round the world (a whole number of every family's repeat, so it meets itself) and from pole to pole. */
const CELLS_ROUND = 780;
const CELLS_TALL = CELLS_ROUND / (Math.PI * 2);
/** How fast the pattern slides, in its own cells a second. */
const PATTERN_DRIFT = 0.12;
/** The tone (0 dark, 1 its own colour, 2 pale) of one of the families at a place on the pattern. */
function patternTone(pattern, a, d) {
    const [ca, cd] = [Math.floor(a), Math.floor(d)];
    if (pattern === 0)
        return cd & 1 ? 0 : 1;
    if (pattern === 1)
        return (ca + cd) & 1 ? 0 : 1;
    if (pattern === 2)
        return Math.floor(Math.hypot(a - 12 * Math.floor(a / 12) - 6, d - 12 * Math.floor(d / 12) - 6)) & 1 ? 0 : 1;
    if (pattern === 3)
        return (((cd + Math.floor(ca / 4)) % 3) + 3) % 3;
    if (pattern === 4)
        return Math.hypot(a - ca - 0.5, d - cd - 0.5) < 0.32 ? 2 : 0;
    if (pattern === 5)
        return Math.floor((a + d) / 1.5) & 1 ? 0 : 1;
    if (pattern === 6)
        return Math.floor(d + 0.6 * Math.sin((a * Math.PI) / 3)) & 1 ? 0 : 1;
    const brick = a + (cd & 1) * 0.5;
    return d - cd < 0.14 || brick - Math.floor(brick) < 0.07 ? 2 : 1;
}
/** THE ODD WORLD: its pattern over its whole face, laid on the world by latitude and longitude, sliding slowly (as `cloudTops`). */
function anomalyGround(pixels, w, h, cx, cy, r, part, look) {
    const area = look.pattern < 0 ? null : partOf(w, h, cx, cy, r, part);
    if (area === null)
        return;
    seat(w, h, cx, cy, r, look);
    const pattern = look.pattern % exports.PATTERN_NAMES.length;
    const tones = [(0, engine_1.mix)((0, engine_1.pixel)(0, 0, 0), look.colour, 0.42), look.colour, (0, engine_1.mix)(look.colour, look.white, 0.45)];
    const { x0, y0, cols, rows } = area;
    // Longitudes are counted from the one ahead, so the pattern never breaks in view (all its repeats fit round the world).
    meet(w / 2, h * 0.8);
    const ahead = Math.round((Math.atan2(spot[0], spot[2]) / (Math.PI * 2)) * CELLS_ROUND);
    const drift = look.clock * PATTERN_DRIFT;
    for (let j = 0; j < rows; j += 1) {
        for (let k = 0; k < cols; k += 1) {
            meet(x0 + k * GRID + 0.5, y0 + j * GRID + 0.5);
            const g = j * cols + k;
            const round = (Math.atan2(spot[0], spot[2]) / (Math.PI * 2)) * CELLS_ROUND - ahead;
            gridA[g] = round - Math.round(round / CELLS_ROUND) * CELLS_ROUND + ahead;
            gridB[g] = Math.asin(Math.max(-1, Math.min(1, spot[1]))) * CELLS_TALL + drift;
            gridL[g] = litAt(look, g);
        }
    }
    paint(pixels, w, h, cx, cy, r, area, look, tones, pattern);
}
/**
 * The cells of the disc, read off the grid: the clouds' light dithered between its tones (`pattern` null), or the tone of the odd
 * world's `pattern` there. By night its tones are dim; the haze of its air takes the horizon; the ripple's seam is a paler line.
 */
function paint(pixels, w, h, cx, cy, r, area, look, tones, pattern) {
    const { x0, x1, y0, y1, cols, ring, seam } = area;
    const { colour, night, white } = look;
    const black = (0, engine_1.pixel)(0, 0, 0);
    const dim = tones.map((tone) => (0, engine_1.mix)(night, tone, NIGHT_KEEP));
    const two = look.two;
    const ours = two === undefined || two.lit1 >= 1 ? tones : tones.map((tone) => (0, engine_1.mix)(night, tone, two.lit1));
    const theirs = two === undefined ? tones : tones.map((tone) => (0, engine_1.mix)(night, (0, engine_1.mix)(tone, two.ink, closeup_1.TWO_TINT), two.lit2));
    const thick = clamp01(look.air / 0.017);
    const haze = (0, engine_1.mix)(black, (0, engine_1.mix)(colour, white, 0.5), 0.3 + 0.7 * look.day);
    const nightHaze = (0, engine_1.mix)(night, haze, 0.25);
    const fogReach = h * 0.12;
    const most = tones.length - 1;
    const r2 = r * r;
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
            const k = ((x - x0) / GRID) | 0;
            const tx = (x - x0 - k * GRID) / GRID;
            const g = j * cols + k;
            const d = tx * ty;
            const [a, b, c] = [1 - tx - ty + d, tx - d, ty - d];
            const bayer = BAYER[(x & 3) + ((y & 3) << 2)];
            const lit = gridL[g] * a + gridL[g + 1] * b + gridL[g + cols] * c + gridL[g + cols + 1] * d;
            const night1 = lit < -0.12 || (lit < 0.12 && bayer > (lit + 0.12) / 0.24);
            const far = two === undefined ? -1 : gridO[g] * a + gridO[g + 1] * b + gridO[g + cols] * c + gridO[g + cols + 1] * d;
            // Whose side it is: the brighter one's of those that light it.
            const other = two !== undefined && !(far < -0.12 || (far < 0.12 && bayer > (far + 0.12) / 0.24)) && (night1 || two.lit2 > two.lit1);
            const dark = night1 && !other;
            const fog = thick > 0 ? clamp01(1 - (r - reach) / fogReach) * (0.35 + 0.65 * thick) : 0;
            let out;
            if (bayer < fog * (dark ? 0.6 : 1))
                out = dark ? nightHaze : haze;
            else {
                const value = gridA[g] * a + gridA[g + 1] * b + gridA[g + cols] * c + gridA[g + cols + 1] * d;
                const tone = pattern === null ? Math.floor(value + bayer) : patternTone(pattern, value, gridB[g] * a + gridB[g + 1] * b + gridB[g + cols] * c + gridB[g + cols + 1] * d);
                out = (dark ? dim : other ? theirs : ours)[tone < 0 ? 0 : tone > most ? most : tone];
            }
            pixels[y * w + x] = reach >= seam ? (0, engine_1.mix)(out, white, 0.35) : out;
        }
    }
}
/** How finely the ring's ringlets lie, and in how many clumps each goes round. */
const RINGLETS = 340;
const RING_CLUMPS = 900;
/** How fast its inner edge goes round, in radians a second (farther out slower, as orbits go). */
const RING_ORBIT = 0.012;
const ringlet = new Float32Array(RINGLETS);
let ringletsOf = -1;
/** How many cells the last ring drew (the check reads it). */
exports.ringNearLights = { dots: 0 };
/**
 * THE RING FROM LOW DOWN: every cell of the sky that looks through the ring's plane between its edges may hold a particle: by
 * how thick the ringlet there is, in clumps that go round, and none where the giant's own shadow falls. Dots only. `part` (the
 * descent's ripple) is the share of them shown. Drawn after the sky's air, so it shows by day. (The rest of the ring, seen from
 * farther out, is sim.ts's drawRing.)
 */
function ringNear(pixels, w, h, cx, cy, r, part, look) {
    exports.ringNearLights.dots = 0;
    if (part <= 0)
        return;
    seat(w, h, cx, cy, r, look);
    if (ringletsOf !== look.which) {
        ringletsOf = look.which;
        for (let n = 0; n < RINGLETS; n += 1) {
            const u = n / RINGLETS;
            const broad = (0, ground_1.noise3)(u * 9 + look.which * 1.7, 3.1, 0.5);
            const fine = (0, ground_1.noise3)(u * 60, look.which * 0.9, 7.7);
            ringlet[n] = clamp01((0.2 + broad * 0.75 + (fine - 0.5) * 0.7) * Math.min(1, u * 14, (1 - u) * 9));
        }
    }
    // By day the sky is already its own pale colour, so the ring is paler still; by night it is the giant's colour, lit.
    const tones = [0.45, 0.7, 0.95].map((light) => (0, engine_1.mix)((0, engine_1.mix)((0, engine_1.pixel)(0, 0, 0), look.colour, 0.35 + 0.6 * light), look.white, light * (0.35 + 0.6 * look.day)));
    // SECOND SUNS: where the first sun's shadow falls the second one lights the ring, in its own colour, thinner by how much dimmer it is; dark only where neither reaches.
    const two = look.two;
    const theirs = two === undefined ? tones : tones.map((tone) => (0, engine_1.mix)(tone, two.ink, closeup_1.TWO_TINT));
    const r2 = r * r;
    for (let y = 0; y < h; y += 1) {
        const dy = y + 0.5 - cy;
        for (let x = 0; x < w; x += 1) {
            const dx = x + 0.5 - cx;
            if (dx * dx + dy * dy <= r2)
                continue;
            const wy = at[1] + across[1] * x + down[1] * y;
            // Through the ring's plane (the world's equator), ahead of the camera.
            const t = -eye[1] / wy;
            if (!(t > 0))
                continue;
            const px = eye[0] + (at[0] + across[0] * x + down[0] * y) * t;
            const pz = eye[2] + (at[2] + across[2] * x + down[2] * y) * t;
            const reach = Math.sqrt(px * px + pz * pz);
            if (reach <= RING_INNER || reach >= RING_OUTER || (reach > RING_GAP[0] && reach < RING_GAP[1]))
                continue;
            // In the giant's shadow: behind it as its sun sees it, and no farther off that line than its edge.
            const toward = px * sun[0] + pz * sun[2];
            let lit = 1;
            let inks = tones;
            if (toward < 0 && reach * reach - toward * toward < 1) {
                if (two === undefined)
                    continue;
                const other = px * sun2[0] + pz * sun2[2];
                if (other < 0 && reach * reach - other * other < 1)
                    continue;
                lit = two.lit2;
                inks = theirs;
            }
            const n = (((reach - RING_INNER) / (RING_OUTER - RING_INNER)) * RINGLETS) | 0;
            const turn = Math.atan2(px, pz) + (RING_ORBIT * look.clock) / (reach * Math.sqrt(reach));
            const clump = draw(Math.floor((turn / (Math.PI * 2)) * RING_CLUMPS), n, 9);
            const bayer = BAYER[(x & 3) + ((y & 3) << 2)];
            if (bayer >= ringlet[n] * (0.55 + 0.9 * clump) * lit || draw(x, y, 3) >= part)
                continue;
            pixels[y * w + x] = inks[clump > 0.8 ? 2 : clump > 0.35 ? 1 : 0];
            exports.ringNearLights.dots += 1;
        }
    }
}
