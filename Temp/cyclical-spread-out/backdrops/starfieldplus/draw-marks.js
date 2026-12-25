"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.glowOver = exports.shareOf = exports.NO_CLOUDS = exports.BAYER = exports.GLINT = exports.heatDyes = exports.STAR_HEAT_OF = exports.STAR_HEAT = exports.SETS = exports.PLANET_DYES = exports.SUN_HEAT = void 0;
exports.dot = dot;
exports.sunDisc = sunDisc;
exports.beaconed = beaconed;
exports.litDisc = litDisc;
exports.holeDisc = holeDisc;
exports.dottedRing = dottedRing;
/* OMEGA's picture, THE SMALL SHAPES: a dot, a far sun's disc, a lit disc, a dotted ring, a small black hole, and their dyes. (Cut from `sim.ts`, 2026-12-22; which file for what: docs/omega-files.md.) */
const engine_1 = require("../engine");
const closeup_1 = require("./closeup");
const beacons_1 = require("./beacons");
const two_suns_1 = require("../cyclical/two-suns");
const on_page_1 = require("./on-page");
/** Suns by heat, cool to hot; planets; and the other sets COLOURS offers. */
exports.SUN_HEAT = ['salmon', 'tangerine', 'daffodil', 'vellum', 'white', 'light-blue'];
exports.PLANET_DYES = ['mint', 'light-blue', 'salmon', 'tangerine', 'ash', 'orchid', 'daffodil', 'coral'];
exports.SETS = {
    white: ['white'],
    dyes: ['white', 'daffodil', 'light-blue', 'brilliant-pink', 'mint'],
    warm: ['vellum', 'daffodil', 'tangerine', 'salmon'],
};
/**
 * The far stars by heat once the galaxy is on (step 1 of STARFIELDPLUS-2): blue-white, white, pale, yellow, orange, red, in
 * about the shares a real sky has to the eye (`STAR_HEAT_OF` is 25 slots, each naming one), and the brightest few glint.
 */
exports.STAR_HEAT = ['light-blue', 'white', 'vellum', 'daffodil', 'tangerine', 'salmon'];
exports.STAR_HEAT_OF = [0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 3, 3, 3, 4, 4, 4, 5, 5];
exports.heatDyes = new Uint32Array(exports.STAR_HEAT.length);
exports.GLINT = 0.975;
/** A 4 x 4 ordered dither: which cells of a faint glow are lit. */
exports.BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((n) => (n + 0.5) / 16);
function dot(pixels, w, h, x, y, size, colour) {
    const x0 = Math.round(x);
    const y0 = Math.round(y);
    for (let dy = 0; dy < size; dy += 1) {
        for (let dx = 0; dx < size; dx += 1) {
            const px = x0 + dx;
            const py = y0 + dy;
            if (px >= 0 && px < w && py >= 0 && py < h)
                pixels[py * w + px] = colour;
        }
    }
}
/** LIVING SKY: a galaxy with no clouds; a share of its gas its knob values carry (`gasShare`, `youngShare`: CYCLICAL's), 1 with none. */
exports.NO_CLOUDS = [];
const shareOf = (values, key) => {
    const v = values[key];
    return typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 1;
};
exports.shareOf = shareOf;
/**
 * Whether a sun's glow falls on what is behind it too (OMEGA, where a galaxy has nebulae of its own: a sun in one lights the gas
 * round it, or in the thick of it no sun would have a glow).
 */
exports.glowOver = { is: false };
/** A sun: a solid disc, and round it a glow that thins out in an ordered dither. Glow only lands on empty cells (but for `glowOver`). */
function sunDisc(pixels, w, h, cx, cy, r, glow, colour, core) {
    const outer = Math.min(220, r * (1.6 + glow * 2.4) + glow * 3);
    const x0 = Math.max(0, Math.floor(cx - outer));
    const x1 = Math.min(w - 1, Math.ceil(cx + outer));
    const y0 = Math.max(0, Math.floor(cy - outer));
    const y1 = Math.min(h - 1, Math.ceil(cy + outer));
    const black = (0, engine_1.pixel)(0, 0, 0);
    const rr = r * r;
    const inner = (r * 0.55) ** 2;
    for (let y = y0; y <= y1; y += 1) {
        const ddy = y + 0.5 - cy;
        for (let x = x0; x <= x1; x += 1) {
            const ddx = x + 0.5 - cx;
            const d2 = ddx * ddx + ddy * ddy;
            const i = y * w + x;
            if (d2 <= rr) {
                pixels[i] = d2 <= inner ? core : colour;
                continue;
            }
            const under = pixels[i];
            // (Never on a hole's dark.)
            if (glow <= 0 || (under !== 0 && (!exports.glowOver.is || under === black)))
                continue;
            const d = Math.sqrt(d2);
            if (d >= outer)
                continue;
            const k = (1 - (d - r) / (outer - r)) ** 2;
            if (k > exports.BAYER[(x & 3) + ((y & 3) << 2)] * 1.15)
                pixels[i] = (0, on_page_1.overPage)(under === 0 ? black : under, colour, 0.18 + k * 0.5);
        }
    }
}
/**
 * SCALE STRETCH L1: a small world's night colour lifted toward its BEACON's (its own ink, `colour`, at `beaconLight`) by the
 * BEACON's weight at radius `rad` on the screen (`beacons.ts`), so its speck is never the dim night side.
 */
function beaconed(night, colour, rad, id) {
    const beacon = (0, beacons_1.worldTiers)(rad, id).beacon;
    return beacon <= 0 ? night : (0, engine_1.mix)(night, (0, engine_1.mix)((0, engine_1.pixel)(0, 0, 0), colour, (0, beacons_1.beaconLight)(rad)), beacon);
}
/**
 * A planet or moon: a disc lit on the side facing its sun (`lx, ly, lz`: toward the sun, in the camera's frame, screen-down
 * positive), the night side dim, the edge between dithered. Under two cells across it is one dot.
 */
function litDisc(pixels, w, h, cx, cy, r, lx, ly, lz, colour, night, two) {
    if (r < 1) {
        // A speck: lit if most of what faces the camera is lit (by either sun of a pair, the dimmer one only if not much dimmer).
        dot(pixels, w, h, cx - 0.5, cy - 0.5, 1, lz < 0.35 || (two !== undefined && two.z < 0.35 && two.cut2 < two_suns_1.DIM_COST / 2) ? colour : night);
        return;
    }
    const ours = two === undefined || two.lit1 >= 1 ? colour : (0, engine_1.mix)(night, colour, two.lit1);
    const theirs = two === undefined ? colour : (0, engine_1.mix)(night, (0, engine_1.mix)(colour, two.ink, closeup_1.TWO_TINT), two.lit2);
    const x0 = Math.max(0, Math.floor(cx - r));
    const x1 = Math.min(w - 1, Math.ceil(cx + r));
    const y0 = Math.max(0, Math.floor(cy - r));
    const y1 = Math.min(h - 1, Math.ceil(cy + r));
    for (let y = y0; y <= y1; y += 1) {
        const ny = (y + 0.5 - cy) / r;
        for (let x = x0; x <= x1; x += 1) {
            const nx = (x + 0.5 - cx) / r;
            const d2 = nx * nx + ny * ny;
            if (d2 > 1)
                continue;
            const one = nx * lx + ny * ly - Math.sqrt(1 - d2) * lz;
            const bayer = exports.BAYER[(x & 3) + ((y & 3) << 2)];
            // (TWO SUNS: as the close disc is lit, so nothing changes as the one hands over to the other.)
            const other = two !== undefined && (0, closeup_1.onDay)(nx * two.x + ny * two.y - Math.sqrt(1 - d2) * two.z, bayer) && (two.lit2 > two.lit1 || !(0, closeup_1.onDay)(one, bayer));
            pixels[y * w + x] = other ? theirs : (0, closeup_1.onDay)(one, bayer) ? ours : night;
        }
    }
}
/**
 * A black hole: a disc of true black with a thin bright edge, and round it a flat dotted ring of hot matter turning, brighter on
 * the side coming toward you; the far half of the ring behind the disc, the near half in front.
 */
function holeDisc(pixels, w, h, cx, cy, r, turn, colour) {
    const black = (0, engine_1.pixel)(0, 0, 0);
    if (r < 1.2) {
        dot(pixels, w, h, cx - 0.5, cy - 0.5, 1, colour);
        return;
    }
    const rx = r * 2.6;
    const ry = r * 0.7;
    const dots = Math.max(16, Math.min(220, Math.round(rx * 4)));
    const ringDots = (far) => {
        for (let d = 0; d < dots; d += 1) {
            const a = (d / dots) * Math.PI * 2 + turn;
            if (Math.sin(a) < 0 !== far)
                continue;
            const x = Math.floor(cx + Math.cos(a) * rx);
            const y = Math.floor(cy + Math.sin(a) * ry);
            if (x >= 0 && x < w && y >= 0 && y < h)
                pixels[y * w + x] = (0, on_page_1.overPage)(black, colour, 0.45 + 0.55 * (0.5 + 0.5 * Math.cos(a)));
        }
    };
    ringDots(true);
    const edge = (r + 1) * (r + 1);
    const x0 = Math.max(0, Math.floor(cx - r - 1));
    const x1 = Math.min(w - 1, Math.ceil(cx + r + 1));
    const y0 = Math.max(0, Math.floor(cy - r - 1));
    const y1 = Math.min(h - 1, Math.ceil(cy + r + 1));
    for (let y = y0; y <= y1; y += 1) {
        const dy = y + 0.5 - cy;
        for (let x = x0; x <= x1; x += 1) {
            const dx = x + 0.5 - cx;
            const d2 = dx * dx + dy * dy;
            if (d2 <= r * r)
                pixels[y * w + x] = black;
            else if (d2 <= edge)
                pixels[y * w + x] = colour;
        }
    }
    ringDots(false);
}
/** A dotted ring round a place on the screen. */
function dottedRing(pixels, w, h, cx, cy, r, colour) {
    const dots = Math.max(12, Math.min(400, Math.round(r * 3.1)));
    for (let d = 0; d < dots; d += 1) {
        const a = (d / dots) * Math.PI * 2;
        const x = Math.floor(cx + Math.cos(a) * r);
        const y = Math.floor(cy + Math.sin(a) * r);
        if (x >= 0 && x < w && y >= 0 && y < h)
            pixels[y * w + x] = (0, on_page_1.laidOn)(pixels[y * w + x], colour);
    }
}
