"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.budget = exports.isIced = exports.GROWN = void 0;
exports.snowAt = snowAt;
exports.lobeAt = lobeAt;
exports.worldIce = worldIce;
exports.curved = curved;
exports.iceOn = iceOn;
exports.iceKind = iceKind;
exports.tongueUnder = tongueUnder;
exports.lakeFrozen = lakeFrozen;
/**
 * ICE (Luke, 2026-12-23, of the ten lands: "i like all"): where it lies on a world, and what it left. ONE BOOK FOR ALL ICE. Snow stays where it is cold and wet; the sun takes what is over
 * no degrees, the dry wind takes from the driest ground. What is over runs down the rivers' own ways and is used up lower down: there the tongue ends. Today's climate gives the ice that LIES,
 * one nine degrees colder the ice that CARVED. How thick it lies: ice bends under its own weight, so its thickness times the steepness of its surface is one number everywhere (Nye, 1951).
 *
 * It is a last step on each piece, after its rain. Rain and rivers never read the iced land: a piece's `h` stays the ground BEFORE ice, for its children and its neighbours; what is seen is its
 * `top`. GREAT ICE BELONGS TO THE COARSER PIECE: a trough with a floor wider than `GREAT` is carved in REGION, whose margin is wide enough for it, and COUNTRY takes over how far it went down,
 * how thick ice lies and how high a lake stands, and adds the small ones. No lake is put anywhere: it is a hollow of the new ground.
 */
const biome_1 = require("../biome");
const noise_1 = require("../noise");
const tiles_1 = require("../tiles");
const ball_1 = require("./ball");
const flow_1 = require("./flow");
const grid_1 = require("./grid");
const pieces_1 = require("./pieces");
const way_1 = require("./way");
// (Its one switch, `GROWN.ice`, is in `frost.ts`, with the colour of an ice world's rock: the page needs those two before any land is grown.)
var frost_1 = require("./frost");
Object.defineProperty(exports, "GROWN", { enumerable: true, get: function () { return frost_1.GROWN; } });
Object.defineProperty(exports, "isIced", { enumerable: true, get: function () { return frost_1.isIced; } });
/* ------------------------------------------------------------------ the book */
/** How much colder the time was that carved (degrees). */
const COLDER = 9;
/** Rain is all snow in the colder, none in the warmer (degrees, a year's mean). */
const SNOWS = [2, -6];
/** What the sun takes for each degree, from which degree; what the dry wind takes where it is driest. */
const MELTS = 0.13;
const MELTS_FROM = -1;
const SWEPT = 0.16;
const MILDER = 0.03;
/** What ice a place wins in a year, or loses (under 0): rain as snow by the cold, less what melts, less what the wind takes. `sky`: the world's own (`skyOf`): how much its snow counts, how dry is dry, and on a frozen world, where no sun
 * melts anything, how much more the wind takes for each degree over its mean, and that mean. */
const budget = (heat, wet, sky) => sky[0] * wet * (0, grid_1.smooth)(SNOWS[0], SNOWS[1], heat) - MELTS * Math.max(0, heat - MELTS_FROM) - SWEPT * (0, grid_1.clamp)(1 + sky[2] * (heat - sky[3]), 0.4, 2) * (0, grid_1.smooth)(sky[1] * 1.6, sky[1] * 0.45, wet);
exports.budget = budget;
/** A frozen world has little snow but keeps it for ages: there it is counted by the world's own mean, brought to `MEAN`, and the driest `DRIEST` of its land is swept bare. Elsewhere rain is what it is, and so dry the wind takes it. */
const MEAN = 0.42;
const DRIEST = 0.5;
const DRY = 0.27;
function skyOf(h, wet, heat) {
    const wets = [];
    let warm = 0;
    let high = 0;
    let sum = 0;
    for (let c = 0; c < h.length; c += 7) {
        if (h[c] <= 0)
            continue;
        wets.push(wet[c]);
        sum += wet[c];
        warm += heat[c];
        high += heat[c] - biome_1.LAPSE * h[c];
    }
    const n = Math.max(1, wets.length);
    wets.sort((a, b) => a - b);
    const icy = (0, grid_1.smooth)(-2, -12, warm / n);
    return Float32Array.of(1 + icy * (MEAN / Math.max(0.02, sum / n) - 1), DRY * (1 - icy) + icy * (wets[Math.floor(wets.length * DRIEST)] ?? DRY), icy * MILDER, high / n);
}
/** The world's rain is asked for on a coarse net, whose lines would be edges of snow dead straight for a way: so for snow it is asked a little aside, by a noise fixed to the place (so far, radians; its wave). */
const ASIDE = [0.05, 0.018];
const WAVE = [0.16, 0.05];
function snowAt(w, x, y, z) {
    let [a, b, c] = [x, y, z];
    for (let k = 0; k < 2; k += 1) {
        const v = 1 / WAVE[k];
        a += ASIDE[k] * (0, noise_1.snoise)(w.warpNoise, x * v + 7.7, y * v, z * v);
        b += ASIDE[k] * (0, noise_1.snoise)(w.warpNoise, x * v, y * v - 13.1, z * v);
        c += ASIDE[k] * (0, noise_1.snoise)(w.warpNoise, x * v, y * v, z * v + 19.3);
    }
    const m = Math.sqrt(a * a + b * b + c * c);
    (0, biome_1.climateAt)(w, a / m, b / m, c / m, 0);
    return Math.floor(biome_1.CLIMATE[1] * 1048576 + 0.5) / 1048576;
}
/** Ice that runs is counted in radians squared of snow. So much is one great valley's; its floor is half so wide (radians), and lies so far under the river's old bed (heights). */
const UNIT = 2.2e-4;
const WIDE = 0.0098;
const WIDEST = 0.0165;
const DEEP = 0.18;
const DEEPEST = 0.3;
const wideOf = (q) => {
    const r = Math.sqrt(Math.sqrt(q / UNIT));
    const e = Math.sqrt(r);
    return Math.min(WIDEST, WIDE * r * e * Math.sqrt(e));
};
const deepOf = (q) => {
    const r = Math.sqrt(Math.sqrt(q / UNIT));
    return Math.min(DEEPEST, DEEP * r * Math.sqrt(r));
};
/** What is left of the ice that runs into a place `s` across that wins or loses `by` on so much ground: where it loses on a frozen world, the whole width of its tongue does, not one place of it.
 * (Only the wind takes it there, and little: a tongue on a plain would run on for ever. What the sun takes on a green world, `MELTS`, was found with one place.) */
const leftOf = (q, by, cell, s, sky) => Math.max(0, q + by * cell * (by < 0 && sky[2] > 0 ? Math.max(1, ((2 * wideOf(q)) / s) * (sky[2] / MILDER)) : 1));
/** Thickness times steepness (heights squared a radian). */
const STIFF = 0.6;
/** A trough with a floor wider than this is the coarser piece's. */
const GREAT = 0.0052;
/** A floor narrower than so many samples can't be shown: neither its trough nor its tongue. */
const SHOWN = [0, 0.7, 2];
/** How far a trough reaches, in widths of its floor; how high its floor stands at its edge; how steep its sides begin (heights a radian) and how much they steepen. */
const REACH = 2.4;
const FLOOR = 0.02;
const SIDE = 20;
const STEEPENS = 3400;
/** A bed is the mean of so many samples down its way. */
const EASED = 10;
const PLANED = 0.05;
/** Where a tongue has shrunk to so much of the most it ever was, it ended: a wall of what it pushed, so high at the most (heights), so many of its widths about; and the river's gap in it. */
const ENDED = 0.1;
const WALL = 0.07;
const WALL_WIDE = 1.5;
const GAP = 0.35;
/** Water less deep than this is no lake but a meadow, and so is a hollow that reaches more than so many samples (`LAKE_PAST`) into the ground of a piece that its way out is not in: no piece can see the whole of it. A meadow's floor is filled up level. */
const LAKE = 0.012;
const LAKE_LEAST = [0, 6, 16];
const LAKE_PAST = 8;
/** Three cells of the picture where COUNTRY begins to be read (radians): what is broader than that isn't new there. */
const LAKE_NEW = 0.0108;
/** How deep a lake is, or how high its shore stands over it (heights), is handed down up to so much. */
const POOL = 0.05;
/** The least water a hollow has to be one; how far over the water its rim stands at the least. */
const HOLLOW = 0.0015;
const LIP = 0.0015;
/** Snow lies in no patch smaller than so many samples, nor has a hole so small. */
const PATCH = 24;
/** So much of a place's height is that of the land about it, for its snow. */
const AT_LARGE = 0.75;
/** Ice less thick than this is not seen as a body. */
const THIN = 0.004;
/** The surface of great ice is so often eased. */
const BENDS = 5;
/** It comes to nothing over so many samples at its edge. */
const EDGES = 2.6;
/** Ice so thick hides the shape of the ground under it. */
const HIDES = 0.045;
/** Snow that stays evens out so much of what is under it, where the land is no steeper than this (heights a radian). */
const DRIFTS = 0.8;
const DRIFTS_ON = 4;
/* A FROZEN WORLD'S ICE lies in sheets, with a dome where they are broad, and runs out of them in tongues (`flow.ts`) where there are valleys. */
/** Where a sheet ends it ends in lobes, round toward the bare ground and with clefts between: how much its book is moved by them, and their waves (radians). */
const LOBES = [0.085, 0.045];
const AT_LARGE_OVER = 5;
const LOBE_WAVE = [0.13, 0.052];
const CLEFT = 0.32;
function lobeAt(w, x, y, z) {
    let sum = 0;
    for (let k = 0; k < 2; k += 1) {
        const v = 1 / LOBE_WAVE[k];
        const n = (0, noise_1.snoise)(k === 0 ? w.contNoise : w.warpNoise, x * v + 4.4, y * v - 2.9, z * v + 11.7);
        sum += LOBES[k] * ((n < 0 ? -n : n) - CLEFT);
    }
    return sum;
}
/** A sheet's height goes by how far it is to its own edge: thickness times steepness is one number (heights squared a radian). It hides so much of what lies under it as it is thick. */
const DOME = 0.62;
const DROWNS = 0.07;
const domeOf = (far) => Math.sqrt(2 * DOME * Math.max(0, far));
/** Near its edge a piece measures for itself how far that is: all of it to so many samples, none from so many on. */
const OWN_FAR = [7, 13];
/** A tongue is so thick in its middle, of what ice that bends under its own weight would be. */
const TONGUE_THICK = 1.05;
/** Its trough: so much of `deepOf`; the wall of rubble along each edge, how high (heights) and how wide (halves of its width). */
const TROUGH = 0.95;
/** ...and on a green world, where a colder time has cut the valley it lies in. */
const OWN_TROUGH = 0.2;
/** Its trough's sides are gentler than a river valley's that ice has cut: so wide that our samples show one of them lit and the other in shade, and no row of dots. */
const WALL_SIDE = 9;
const WALL_STEEPENS = 700;
const RIDGE = 0.016;
const RIDGE_WIDE = 0.55;
/** The whole world's ice, on its own rivers: `order` its cells lowest first; `next` and `far` each cell's eight neighbours and how far they are (steps). */
function* worldIce(w, world, order, count, size, next, far) {
    const { h, heat, at, rec } = world;
    const wet = new Float32Array(h.length);
    for (let c = 0; c < h.length; c += 1) {
        if ((c & 2047) === 2047)
            yield;
        if (h[c] > 0)
            wet[c] = snowAt(w, at[c * 3], at[c * 3 + 1], at[c * 3 + 2]);
    }
    const cells = h.length;
    const s = ball_1.SIZE[0];
    const sky = skyOf(h, wet, heat);
    const bal = new Float32Array(cells).fill(-1);
    const iceQ = new Float32Array(cells);
    const iceWas = new Float32Array(cells);
    const ice = new Float32Array(cells);
    const frozen = w.kind === 'ice';
    // (A frozen world's ice goes by the land at large: a sheet runs over hill and hollow alike, and has no holes for them.)
    const large = new Float32Array(frozen ? cells : 0);
    if (frozen) {
        for (let c = 0; c < cells; c += 1) {
            if ((c & 2047) === 2047)
                yield;
            const t = heat[c] - biome_1.LAPSE * Math.max(0, h[c]);
            large[c] = (0, exports.budget)(t, h[c] > 0 ? wet[c] : snowAt(w, at[c * 3], at[c * 3 + 1], at[c * 3 + 2]), sky);
        }
        yield;
        calmer(large, next, AT_LARGE_OVER);
        yield;
    }
    for (let k = count - 1; k >= 0; k -= 1) {
        const c = order[k];
        if (h[c] <= 0)
            continue;
        const t = heat[c] - biome_1.LAPSE * h[c];
        bal[c] = frozen ? large[c] + lobeAt(w, at[c * 3], at[c * 3 + 1], at[c * 3 + 2]) : (0, exports.budget)(t, wet[c], sky);
        iceQ[c] = leftOf(iceQ[c], bal[c], size[c] * s * s, s, sky);
        iceWas[c] = leftOf(iceWas[c], frozen ? bal[c] + Math.max(0, (0, exports.budget)(t - COLDER, wet[c], sky) - (0, exports.budget)(t, wet[c], sky)) : (0, exports.budget)(t - COLDER, wet[c], sky), size[c] * s * s, s, sky);
        if (rec[c] < 0)
            continue;
        iceQ[rec[c]] += iceQ[c];
        iceWas[rec[c]] += iceWas[c];
    }
    if (frozen) {
        const flow = yield* (0, flow_1.tonguesOf)(w, h, at, rec, bal, iceQ);
        yield;
        const { deep, base } = sheetOf(h, bal, next, far);
        yield;
        for (let c = 0; c < cells; c += 1) {
            if (h[c] <= 0)
                continue;
            const t = domeOf(deep[c]);
            ice[c] = bal[c] > 0 ? Math.max(0, h[c] + (base[c] - h[c]) * (t / (t + DROWNS)) + t - h[c]) : 0;
        }
        Object.assign(world, { sky, bal, iceQ, iceWas, ice, flow, deep, base, large });
        return;
    }
    // (LANDS TOGETHER 2: a green world's tongues are lines too, the same law's: cell by cell they were straight strips with corners. What runs where no line lies is no tongue.)
    const flow = yield* (0, flow_1.tonguesOf)(w, h, at, rec, bal, iceQ);
    for (let k = 0; k < count; k += 1) {
        const c = order[k];
        if (h[c] <= 0 || rec[c] < 0 || bal[c] <= 0)
            continue;
        const j = rec[c];
        ice[c] = thickOver(h[c], Math.max(0, h[j]) + ice[j], s);
    }
    Object.assign(world, { sky, bal, iceQ, iceWas, ice, flow });
}
/** Each cell of the net toward the mean of the eight about it, so often. */
function calmer(g, next, times) {
    const cells = g.length;
    const old = new Float32Array(cells);
    for (let r = 0; r < times; r += 1) {
        old.set(g);
        for (let c = 0; c < cells; c += 1) {
            let sum = 0;
            for (let d = 0; d < 8; d += 1)
                sum += old[next[c * 8 + d] < 0 ? c : next[c * 8 + d]];
            g[c] = old[c] * 0.3 + (sum / 8) * 0.7;
        }
    }
}
/** How far each cell in a sheet is from that sheet's edge or the sea (radians), and the land at large under it. */
function sheetOf(h, bal, next, far) {
    const cells = h.length;
    const s = ball_1.SIZE[0];
    const deep = new Float32Array(cells);
    for (let c = 0; c < cells; c += 1)
        deep[c] = h[c] > 0 && bal[c] > 0 ? 99 : 0;
    for (let round = 0, moved = true; moved && round < 200; round += 1) {
        moved = false;
        for (let n = 0; n < cells; n += 1) {
            const c = round % 2 === 0 ? n : cells - 1 - n;
            if (deep[c] === 0)
                continue;
            let least = deep[c];
            for (let d = 0; d < 8; d += 1) {
                const k = next[c * 8 + d];
                if (k >= 0 && deep[k] + far[c * 8 + d] * s < least)
                    least = deep[k] + far[c * 8 + d] * s;
            }
            if (least >= deep[c] - 1e-7)
                continue;
            deep[c] = least;
            moved = true;
        }
    }
    // (The edge runs between two cells, not on one.)
    for (let c = 0; c < cells; c += 1)
        if (deep[c] > 0)
            deep[c] = Math.min(deep[c], 2) - s / 2;
    calmer(deep, next, 2);
    const base = Float32Array.from(h, (v) => Math.max(0, v));
    calmer(base, next, 4);
    return { deep, base };
}
/** How thick ice lies on ground at `g`, `step` up its way from where its surface stands at `low`. */
const thickOver = (g, low, step) => {
    const m = (low + g) / 2;
    const a = (low - g) / 2;
    return Math.max(0, m + Math.sqrt(a * a + STIFF * step) - g);
};
const rooms = [];
const makeRoom = () => {
    const f = () => new Float32Array(ball_1.GROWS * ball_1.GROWS);
    const d = () => new Float64Array(ball_1.GROWS * ball_1.GROWS);
    return { q: d(), was: d(), most: d(), bal: f(), b: f(), bed: f(), eased: f(), top: f(), ice: f(), by: f(), far: f(), level: f(), out: new Uint8Array(ball_1.GROWS * ball_1.GROWS), none: d(), dry: f(), seen: new Uint8Array(ball_1.GROWS * ball_1.GROWS), way: (0, way_1.makeWay)(ball_1.GROWS) };
};
const P = new Float64Array(3);
const half = ball_1.GROWS / 2 + 1;
const wetNone = new Float32Array(0);
/** A square of samples read by a smooth curve (the quadratic spline of `ground.ts`): what a coarser piece hands down shows no facets. */
function curved(g, n, u, v) {
    const most = n - 2;
    let i = Math.floor(u + 0.5);
    let j = Math.floor(v + 0.5);
    i = i < 1 ? 1 : i > most ? most : i;
    j = j < 1 ? 1 : j > most ? most : j;
    const s = (0, grid_1.clamp)(u - i, -0.5, 0.5);
    const t = (0, grid_1.clamp)(v - j, -0.5, 0.5);
    const [a0, a1, a2] = [0.5 * (0.5 - s) * (0.5 - s), 0.75 - s * s, 0.5 * (0.5 + s) * (0.5 + s)];
    const k = j * n + i;
    return (g[k - n - 1] * a0 + g[k - n] * a1 + g[k - n + 1] * a2) * 0.5 * (0.5 - t) * (0.5 - t) + (g[k - 1] * a0 + g[k] * a1 + g[k + 1] * a2) * (0.75 - t * t) + (g[k + n - 1] * a0 + g[k + n] * a1 + g[k + n + 1] * a2) * 0.5 * (0.5 + t) * (0.5 + t);
}
/** The ice that comes in with a river over the rim: as much of the river's as the coarser land has there. */
function comesIn(p, world, kept, i, water, to) {
    (0, tiles_1.facePoint)(p.f, p.a0 + (((i % ball_1.GROWS) - ball_1.PAD) / ball_1.CORE) * p.side, p.b0 + ((Math.floor(i / ball_1.GROWS) - ball_1.PAD) / ball_1.CORE) * p.side, P);
    to[0] = to[1] = 0;
    let top = 0;
    if (p.l === 1) {
        const c = (0, ball_1.cellAt)(P[0], P[1], P[2]);
        for (const k of [c, world.rec[c]]) {
            if (k < 0 || world.area[k] <= top)
                continue;
            top = world.area[k];
            to[0] = world.iceQ[k];
            to[1] = world.iceWas[k];
        }
    }
    else {
        (0, ball_1.whoAt)(1, P[0], P[1], P[2]);
        const o = kept.get(ball_1.WHO.name[0]);
        if (o?.iceQ === undefined || o.iceWas === undefined)
            return;
        const x = Math.floor(ball_1.WHO.x[0] + 0.5);
        const y = Math.floor(ball_1.WHO.y[0] + 0.5);
        for (let v = Math.max(0, y - 2); v <= Math.min(ball_1.KEEPS - 1, y + 2); v += 1) {
            for (let u = Math.max(0, x - 2); u <= Math.min(ball_1.KEEPS - 1, x + 2); u += 1) {
                const k = v * ball_1.KEEPS + u;
                if (o.area[k] <= top || o.area[k] > water * 1.6)
                    continue;
                top = o.area[k];
                to[0] = o.iceQ[k];
                to[1] = o.iceWas[k];
            }
        }
    }
    const share = top > 0 ? Math.min(1.2, water / top) : 0;
    to[0] *= share;
    to[1] *= share;
}
/** Whatever lies within `r` samples of the middle of sample `i`: called with each and how far it is (squared). */
function about(i, r, call) {
    const x = i % ball_1.GROWS;
    const y = (i - x) / ball_1.GROWS;
    const k = Math.floor(r);
    for (let b = Math.max(0, y - k); b <= Math.min(ball_1.GROWS - 1, y + k); b += 1) {
        for (let a = Math.max(0, x - k); a <= Math.min(ball_1.GROWS - 1, x + k); a += 1) {
            const d2 = (a - x) * (a - x) + (b - y) * (b - y);
            if (d2 <= r * r)
                call(b * ball_1.GROWS + a, d2);
        }
    }
}
/** Each sample half its own and half its neighbours' mean, where `on` says. */
function ease(g, old, times, on) {
    for (let r = 0; r < times; r += 1) {
        old.set(g);
        for (let y = 1; y < ball_1.GROWS - 1; y += 1) {
            for (let i = y * ball_1.GROWS + 1; i < y * ball_1.GROWS + ball_1.GROWS - 1; i += 1) {
                if (!on(i))
                    continue;
                g[i] = old[i] * 0.25 + (old[i - 1] + old[i + 1] + old[i - ball_1.GROWS] + old[i + ball_1.GROWS]) * 0.125 + (old[i - ball_1.GROWS - 1] + old[i - ball_1.GROWS + 1] + old[i + ball_1.GROWS - 1] + old[i + ball_1.GROWS + 1]) * 0.0625;
            }
        }
    }
}
/**
 * Ice on a piece that is grown: `h` its ground, `way` its water, `inflow` what came in over its rim (samples of rain), `heat` its warmth at the sea's height (`every` samples a step, `wide` a side). What it
 * leaves is put on `p`; nothing where no ice lies nor ever lay. `h` and `way` are read and never changed.
 */
function* iceOn(w, p, here, world, kept, h, way, inflow, heat, wide, every) {
    const { l, f, a0, b0, side } = here;
    const { rec, order, count } = way;
    // (No ice where the coarser land has none, nor ever had: a patch that only this piece knew of would come from nowhere.)
    if (l === 2 && world.deep === undefined && !(0, pieces_1.parentsOf)(p.name).some((n) => kept.get(n)?.top !== undefined))
        return;
    const s = ball_1.SIZE[l];
    const cells = ball_1.GROWS * ball_1.GROWS;
    const room = rooms.pop() ?? makeRoom();
    const { q, was, most, bal, b, bed, eased, top, ice, by, far, level, out, none, dry, seen } = room;
    const sky = world.sky;
    /* 1. what the coarser land hands down: how far it went down, what it was before, how thick its ice lies on it */
    let handed = false;
    let lakes = false;
    const [down, bare, thick] = [new Float32Array(half * half), new Float32Array(half * half), new Float32Array(half * half)];
    if (l === 2) {
        for (let v = 0; v < half; v += 1) {
            for (let u = 0; u < half; u += 1) {
                (0, tiles_1.facePoint)(f, a0 + ((u * 2 - ball_1.PAD) / ball_1.CORE) * side, b0 + ((v * 2 - ball_1.PAD) / ball_1.CORE) * side, P);
                const n = (0, ball_1.whoAt)(1, P[0], P[1], P[2]);
                const o = v * half + u;
                for (let k = 0; k < n; k += 1) {
                    const r = kept.get(ball_1.WHO.name[k]);
                    if (r === undefined)
                        continue;
                    bare[o] += ball_1.WHO.k[k] * curved(r.h, ball_1.KEEPS, ball_1.WHO.x[k], ball_1.WHO.y[k]);
                    if (r.level !== undefined)
                        lakes = true;
                    if (r.drop === undefined || r.ice === undefined)
                        continue;
                    down[o] += ball_1.WHO.k[k] * curved(r.drop, ball_1.KEEPS, ball_1.WHO.x[k], ball_1.WHO.y[k]);
                    thick[o] += ball_1.WHO.k[k] * curved(r.ice, ball_1.KEEPS, ball_1.WHO.x[k], ball_1.WHO.y[k]);
                    handed = true;
                }
            }
        }
        yield;
    }
    /* 2. the book: what each place wins or loses, and what runs down */
    const two = new Float64Array(2);
    let any = false;
    // (The lobes of a frozen world's sheets are smaller than the net its rain is asked on.)
    const frozen = world.deep !== undefined;
    const lobes = frozen ? new Float32Array(half * half) : wetNone;
    if (frozen) {
        for (let v = 0; v < half; v += 1) {
            for (let u = 0; u < half; u += 1) {
                (0, tiles_1.facePoint)(f, a0 + ((u * 2 - ball_1.PAD) / ball_1.CORE) * side, b0 + ((v * 2 - ball_1.PAD) / ball_1.CORE) * side, P);
                (0, ball_1.netAt)(P[0], P[1], P[2]);
                lobes[v * half + u] = (0, ball_1.onNet)(world.large);
            }
        }
        // (Read straight between the net's cells it has their corners.)
        for (let n = 0; n < (l === 1 ? 2 : 3); n += 1)
            (0, grid_1.calm)(lobes, lobes, new Float32Array(half * half), half);
        for (let v = 0; v < half; v += 1) {
            for (let u = 0; u < half; u += 1) {
                (0, tiles_1.facePoint)(f, a0 + ((u * 2 - ball_1.PAD) / ball_1.CORE) * side, b0 + ((v * 2 - ball_1.PAD) / ball_1.CORE) * side, P);
                lobes[v * half + u] += lobeAt(w, P[0], P[1], P[2]);
            }
        }
        yield;
    }
    const wet = new Float32Array(wide * wide);
    for (let y = 0; y < wide && !frozen; y += 1) {
        for (let x = 0; x < wide; x += 1) {
            (0, tiles_1.facePoint)(f, a0 + ((x * every - ball_1.PAD) / ball_1.CORE) * side, b0 + ((y * every - ball_1.PAD) / ball_1.CORE) * side, P);
            wet[y * wide + x] = snowAt(w, P[0], P[1], P[2]);
        }
    }
    q.fill(0);
    was.fill(0);
    // (Snow lies by the lie of the land at large: by every knoll's own height the finer land would have a patch on each that the coarser has not.)
    for (let k = count - 1; k >= 0; k -= 1) {
        const i = order[k];
        bal[i] = -1;
        if (h[i] <= 0)
            continue;
        const x = i % ball_1.GROWS;
        const y = (i - x) / ball_1.GROWS;
        if (frozen) {
            bal[i] = (0, grid_1.read)(lobes, half, x / 2, y / 2);
            if (bal[i] > 0)
                any = true;
            continue;
        }
        const a = a0 + ((x - ball_1.PAD) / ball_1.CORE) * side;
        const c = b0 + ((y - ball_1.PAD) / ball_1.CORE) * side;
        const m = 1 + a * a + c * c;
        const cell = (s * s) / (m * Math.sqrt(m));
        const t = (0, grid_1.read)(heat, wide, x / every, y / every) - biome_1.LAPSE * (l === 1 ? h[i] : h[i] + ((0, grid_1.read)(bare, half, x / 2, y / 2) - h[i]) * AT_LARGE);
        const snow = (0, grid_1.read)(wet, wide, x / every, y / every);
        if (inflow[i] > 0) {
            comesIn(here, world, kept, i, inflow[i] * s * s, two);
            q[i] += two[0];
            was[i] += two[1];
        }
        bal[i] = (0, exports.budget)(t, snow, sky);
        q[i] = leftOf(q[i], bal[i], cell, s, sky);
        was[i] = leftOf(was[i], (0, exports.budget)(t - COLDER, snow, sky), cell, s, sky);
        if (was[i] > 0)
            any = true;
        if (rec[i] < 0)
            continue;
        q[rec[i]] += q[i];
        was[rec[i]] += was[i];
    }
    yield;
    /* 3. the coarser land's troughs and ice laid on this one */
    b.set(h);
    ice.fill(0);
    level.fill(0);
    if (l === 2) {
        if (handed) {
            for (let y = 0; y < ball_1.GROWS; y += 1) {
                for (let x = 0; x < ball_1.GROWS; x += 1) {
                    const i = y * ball_1.GROWS + x;
                    if (h[i] <= 0 && !(frozen && (0, grid_1.read)(thick, half, x / 2, y / 2) > ICE_FROM * 2))
                        continue;
                    const d = (0, grid_1.read)(down, half, x / 2, y / 2);
                    const e = (0, grid_1.read)(bare, half, x / 2, y / 2);
                    // (In a trough the ground is as the ice left it: the hills that the finer rain has made on its floor go.)
                    if (d > 0.0005 || d < -0.0005)
                        b[i] = Math.max(0.002, h[i] - d - Math.max(0, h[i] - e) * (0, grid_1.smooth)(0, 0.05, d));
                    const t = (0, grid_1.read)(thick, half, x / 2, y / 2);
                    if (t <= 0.001)
                        continue;
                    // (Thick ice evens out what lies under it, and so does snow that stays, where it isn't steep: it fills the hollows, and has planed the hills. Else ice lies on what is there.)
                    const m = (y >> 1) * half + (x >> 1);
                    const [ex, ey] = [bare[m + 1] - bare[m], bare[m + half] - bare[m]];
                    const lies = Math.max((0, grid_1.smooth)(0, HIDES, t), DRIFTS * (0, grid_1.smooth)(0, 0.12, bal[i]) * (1 - (0, grid_1.smooth)(DRIFTS_ON, DRIFTS_ON * 2, Math.sqrt(ex * ex + ey * ey) / (2 * s))));
                    const to = Math.max(0.003, b[i] + t + (e - d - b[i]) * lies);
                    if (to < b[i])
                        b[i] = to;
                    ice[i] = to - b[i];
                }
            }
        }
        if (lakes)
            handed = true;
        yield;
    }
    if (!any && !handed && !frozen) {
        rooms.push(room);
        return;
    }
    if (frozen) {
        if (l === 1)
            yield* frozenOn(room, here, world, h);
        else {
            // (What the coarser land has laid is all of it: a tongue comes from the world's own lines.)
            for (let i = 0; i < cells; i += 1)
                top[i] = b[i] + ice[i];
            ease(top, by, 1, (i) => ice[i] > 0);
            for (let i = 0; i < cells; i += 1)
                if (ice[i] > 0)
                    ice[i] = Math.max(0, top[i] - b[i]);
            q.fill(0);
        }
        yield;
        tidySnow(room, h, l);
        yield;
        keep(p, room, h, l);
        rooms.push(room);
        return;
    }
    /* 4. CARVED: the river's bed let down by the ice that ran, eased along its way; round it a floor nearly level, and sides that steepen */
    // (Between the two finenesses a trough goes over evenly: near `GREAT` both carve it, and the deeper has it. Else one that is a hair too narrow in one piece and a hair wide enough in its neighbour would end at their joint.)
    const least = SHOWN[l] * s;
    const part = (r) => (r < least ? 0 : l === 1 ? (0, grid_1.smooth)(GREAT * 0.7, GREAT, r) : 1 - (0, grid_1.smooth)(GREAT, GREAT * 1.3, r));
    const mine = (v) => part(wideOf(v)) > 0;
    let carved = 0;
    for (let k = 0; k < count; k += 1) {
        const i = order[k];
        const own = h[i] > 0 ? part(wideOf(was[i])) : 0;
        bed[i] = own > 0 ? Math.max(0.004, h[i] - deepOf(was[i]) * own) : 9;
        if (bed[i] === 9)
            continue;
        carved += 1;
        let sum = 0;
        let n = 0;
        for (let j = i; n < EASED && j >= 0 && bed[j] < 9; j = rec[j]) {
            sum += bed[j];
            n += 1;
        }
        // (On a steep side a mean down its way lies far under it: a peak would be planed off.)
        eased[i] = Math.max(sum / n, bed[i] - PLANED);
    }
    if (carved > 0) {
        for (let k = 0; k < count; k += 1) {
            const i = order[k];
            if (bed[i] === 9)
                continue;
            const r = wideOf(was[i]) / s;
            // (Every second sample along a wide one is enough.)
            if (r > 2.5 && ((i % ball_1.GROWS) + Math.floor(i / ball_1.GROWS)) % 2 === 1)
                continue;
            const floor = eased[i];
            const reach = r * REACH;
            about(i, reach, (j, d2) => {
                if (h[j] <= 0)
                    return;
                const past = d2 <= r * r ? 0 : (Math.sqrt(d2) - r) * s;
                const at = floor + (past === 0 ? FLOOR * (d2 / (r * r)) : FLOOR + past * SIDE + past * past * STEEPENS);
                if (at < b[j])
                    b[j] = at;
            });
        }
        yield;
        // Where a tongue ended: a wall of what it pushed, and the river's gap in it.
        most.fill(0);
        const ends = [];
        for (let k = count - 1; k >= 0; k -= 1) {
            const i = order[k];
            if (was[i] > most[i])
                most[i] = was[i];
            const j = rec[i];
            if (j < 0)
                continue;
            if (h[j] > 0 && mine(most[i]) && was[i] >= most[i] * ENDED && was[j] < Math.max(most[i], most[j]) * ENDED)
                ends.push(i);
            if (most[i] > most[j])
                most[j] = most[i];
        }
        for (const i of ends) {
            const r = (wideOf(most[i]) * WALL_WIDE) / s;
            const foot = bed[i] < 9 ? eased[i] : b[i];
            const tall = WALL * Math.min(1, wideOf(most[i]) / WIDE + 0.25);
            about(i, r, (j, d2) => {
                if (h[j] <= 0)
                    return;
                const u = 1 - d2 / (r * r);
                const at = foot + tall * u;
                if (at > b[j])
                    b[j] = at;
            });
            // (Down the river's way through it.)
            let j = i;
            for (let n = 0; n < r + 2 && j >= 0; n += 1, j = rec[j])
                about(j, 1.5, (m) => (b[m] = h[m] <= 0 ? b[m] : Math.min(b[m], foot + tall * GAP)));
        }
        ease(b, by, 1, (i) => h[i] > 0 && h[i - 1] > 0 && h[i + 1] > 0 && h[i - ball_1.GROWS] > 0 && h[i + ball_1.GROWS] > 0);
        yield;
    }
    // (The coarser land's lakes, now that every trough is cut: their shores have the last word.)
    if (lakes)
        layLakes(here, kept, b, level);
    /* 5. LIES: from each tongue's end upward, as steep as its thickness asks; aside as far as the ground is lower; and to nothing at its edge */
    let lies = 0;
    if (l === 1) {
        top.fill(-9);
        for (let k = 0; k < count; k += 1) {
            const i = order[k];
            if (h[i] <= 0 || bal[i] <= 0)
                continue;
            const j = rec[i];
            if (j < 0) {
                (0, tiles_1.facePoint)(f, a0 + (((i % ball_1.GROWS) - ball_1.PAD) / ball_1.CORE) * side, b0 + ((Math.floor(i / ball_1.GROWS) - ball_1.PAD) / ball_1.CORE) * side, P);
                (0, ball_1.netAt)(P[0], P[1], P[2]);
                top[i] = b[i] + (0, ball_1.onNet)(world.ice);
            }
            else {
                const step = (((j - i) % ball_1.GROWS === 0 || j - i === 1 || j - i === -1 ? 1 : Math.SQRT2) * s);
                top[i] = b[i] + thickOver(b[i], top[j] > -9 ? top[j] : Math.max(0, b[j]), step);
            }
            ice[i] = top[i] - b[i];
            lies += 1;
        }
    }
    else {
        // (What the coarser land has laid is all of it: a tongue comes from the world's own lines.)
        q.fill(0);
    }
    if (lies > 0) {
        // (How far each place is from where the ice ends: two passes.)
        for (let i = 0; i < cells; i += 1) {
            const x = i % ball_1.GROWS;
            far[i] = ice[i] <= THIN ? 0 : x === 0 || i < ball_1.GROWS ? 99 : Math.min(far[i - 1] + 1, far[i - ball_1.GROWS] + 1, far[i - ball_1.GROWS - 1] + Math.SQRT2, x === ball_1.GROWS - 1 ? 99 : far[i - ball_1.GROWS + 1] + Math.SQRT2);
        }
        for (let i = cells - 1; i >= 0; i -= 1) {
            const x = i % ball_1.GROWS;
            if (x === ball_1.GROWS - 1 || i >= cells - ball_1.GROWS || far[i] === 0)
                continue;
            far[i] = Math.min(far[i], far[i + 1] + 1, far[i + ball_1.GROWS] + 1, far[i + ball_1.GROWS + 1] + Math.SQRT2, x === 0 ? 99 : far[i + ball_1.GROWS - 1] + Math.SQRT2);
        }
        for (let i = 0; i < cells; i += 1) {
            if (ice[i] <= 0)
                continue;
            const cap = Math.sqrt(2 * STIFF * s * far[i]);
            if (ice[i] > cap)
                ice[i] = cap;
        }
        // (Ice bends: no crease of the ways it came by is left in its surface. The mean of the ice about, and of nothing else.)
        if (l === 1) {
            const part = room.bed;
            for (let i = 0; i < cells; i += 1) {
                part[i] = ice[i] > 0 ? 1 : 0;
                top[i] = (b[i] + ice[i]) * part[i];
            }
            for (let n = 0; n < BENDS; n += 1) {
                (0, grid_1.calm)(top, top, by, ball_1.GROWS);
                (0, grid_1.calm)(part, part, by, ball_1.GROWS);
            }
            for (let i = 0; i < cells; i += 1) {
                if (ice[i] <= 0)
                    continue;
                const t = top[i] / part[i] - b[i];
                ice[i] = t <= 0 ? 0 : t * (0, grid_1.smooth)(0, EDGES, far[i]);
            }
            // (And where ice runs its surface falls all the way to its end.)
            for (let k = 0; k < count; k += 1) {
                const i = order[k];
                const j = rec[i];
                if (j < 0 || ice[i] <= 0 || ice[j] <= 0 || wideOf(q[i]) < least)
                    continue;
                const t = b[j] + ice[j] - b[i];
                if (t > ice[i])
                    ice[i] = t;
            }
        }
        yield;
    }
    if (l === 1 && world.flow.length > 0) {
        // (What ran in the colder time is asked for by the finer pieces: kept through this.)
        const old = was.slice();
        yield* tonguesOn(room, here, world, h, b.slice(), OWN_TROUGH);
        was.set(old);
    }
    if (l === 2) {
        for (let i = 0; i < cells; i += 1)
            top[i] = b[i] + ice[i];
        ease(top, by, 2, (i) => ice[i] > 0);
        for (let i = 0; i < cells; i += 1)
            if (ice[i] > 0)
                ice[i] = Math.max(0, top[i] - b[i]);
        yield;
    }
    tidySnow(room, h, l);
    yield;
    /* 6. LAKES: what stands in the hollows that ice has left, level, each with its one way out */
    if (carved > 0) {
        for (let y = 0; y < ball_1.GROWS; y += 1)
            for (let x = 0; x < ball_1.GROWS; x += 1)
                out[y * ball_1.GROWS + x] = b[y * ball_1.GROWS + x] <= 0 || level[y * ball_1.GROWS + x] !== 0 || x === 0 || y === 0 || x === ball_1.GROWS - 1 || y === ball_1.GROWS - 1 ? 1 : 0;
        room.way.id.set(way.id);
        (0, way_1.wayOver)(room.way, b, out, dry, none);
        yield;
        lakesOf(room, h, l);
        yield;
    }
    keep(p, room, h, l);
    rooms.push(room);
}
/* 7. kept */
function keep(p, room, h, l) {
    const { q, was, bal, b, top, ice, by, far, level } = room;
    const cells = ball_1.GROWS * ball_1.GROWS;
    // (A coarse lake's shore has the corners of its samples: they are rounded off.)
    if (l === 1) {
        for (let i = 0; i < cells; i += 1)
            top[i] = level[i] > 0 && far[i] < 2.5 ? (0, grid_1.clamp)(level[i] - b[i], -POOL, far[i] === 0 ? POOL : -LIP) : -POOL;
        ease(top, by, 2, () => true);
    }
    const K2 = ball_1.KEEPS * ball_1.KEEPS;
    const cut = ball_1.PAD - ball_1.EDGE;
    const made = { top: new Float32Array(K2), ice: new Float32Array(K2), bal: new Float32Array(K2) };
    const waters = new Float32Array(K2);
    const more = l === 1 ? { drop: new Float32Array(K2), pool: new Float32Array(K2), iceQ: new Float32Array(K2), iceWas: new Float32Array(K2) } : null;
    let wets = false;
    for (let y = 0; y < ball_1.KEEPS; y += 1) {
        for (let x = 0; x < ball_1.KEEPS; x += 1) {
            const i = (y + cut) * ball_1.GROWS + x + cut;
            const k = y * ball_1.KEEPS + x;
            made.top[k] = b[i] + ice[i];
            made.ice[k] = ice[i];
            made.bal[k] = bal[i];
            if (level[i] > 0) {
                waters[k] = level[i];
                wets = true;
            }
            if (more === null)
                continue;
            more.pool[k] = top[i];
            more.drop[k] = h[i] > 0 ? h[i] - b[i] : 0;
            more.iceQ[k] = q[i];
            more.iceWas[k] = was[i];
        }
    }
    Object.assign(p, made, more ?? {});
    if (wets)
        p.level = waters;
}
/** A frozen world's REGION piece: its sheets, and the tongues that lie in it, each in its trough. */
function* frozenOn(room, here, world, h) {
    const { bal, ice, far, bed, level } = room;
    const { f, a0, b0, side } = here;
    const s = ball_1.SIZE[1];
    const cells = ball_1.GROWS * ball_1.GROWS;
    /* the sheets: how thick by how far from their edge, and hills showing less the thicker they are */
    // (Asked for at every second sample: read straight between the net's cells they have its corners, so they are eased.)
    const [deep2, base2, by2] = [new Float32Array(half * half), new Float32Array(half * half), new Float32Array(half * half)];
    for (let v = 0; v < half; v += 1) {
        for (let u = 0; u < half; u += 1) {
            (0, tiles_1.facePoint)(f, a0 + ((u * 2 - ball_1.PAD) / ball_1.CORE) * side, b0 + ((v * 2 - ball_1.PAD) / ball_1.CORE) * side, P);
            (0, ball_1.netAt)(P[0], P[1], P[2]);
            deep2[v * half + u] = (0, ball_1.onNet)(world.deep);
            base2[v * half + u] = (0, ball_1.onNet)(world.base);
        }
    }
    for (let n = 0; n < 2; n += 1) {
        (0, grid_1.calm)(deep2, deep2, by2, half);
        (0, grid_1.calm)(base2, base2, by2, half);
    }
    const [deep, base] = [level, bed];
    for (let y = 0; y < ball_1.GROWS; y += 1) {
        for (let x = 0; x < ball_1.GROWS; x += 1) {
            const i = y * ball_1.GROWS + x;
            far[i] = h[i] > 0 && bal[i] > 0 ? 99 : 0;
            if (far[i] === 0)
                continue;
            deep[i] = (0, grid_1.read)(deep2, half, x / 2, y / 2);
            base[i] = (0, grid_1.read)(base2, half, x / 2, y / 2);
        }
    }
    yield;
    farIn(far);
    for (let i = 0; i < cells; i += 1) {
        ice[i] = 0;
        if (far[i] === 0)
            continue;
        const own = far[i] * s;
        const t = domeOf(own + (Math.max(deep[i], OWN_FAR[0] * s) - own) * (0, grid_1.smooth)(OWN_FAR[0], OWN_FAR[1], far[i])) * (0, grid_1.smooth)(0, 3, far[i]);
        // (A hill that stands through it has its snow still.)
        ice[i] = Math.max(THIN * (0, grid_1.smooth)(0, 3, far[i]), (base[i] - h[i]) * (t / (t + DROWNS)) + t);
    }
    yield;
    yield* tonguesOn(room, here, world, h, h, TROUGH);
    level.fill(0);
    bed.fill(9);
}
/**
 * The world's tongues that lie in a REGION piece, each in its trough: `h` the land before ice, `ground` the one they lie on (with the great troughs of a colder time cut into it), `trough` how deep each has cut its own. Lent for the
 * work, and nothing after it: `q` (what each carries, kept), `was`, `top`, `by`, `far`, `bed`, `eased`.
 */
function* tonguesOn(room, here, world, h, ground, trough) {
    const { q, was, bal, b, top, ice, by, far, bed, eased } = room;
    const { f, a0, b0, side } = here;
    const s = ball_1.SIZE[1];
    const cells = ball_1.GROWS * ball_1.GROWS;
    const lines = world.flow;
    const base = bed;
    /* the tongues: each point of a line in our samples, how high its bed lies there */
    const n = lines.length / flow_1.POINT;
    const list = [];
    let run = -1;
    let low = 9;
    const beds = [];
    const flush = () => {
        // (A bed is eased along its way, and falls all the way down it.)
        const m = beds.length / 4;
        for (let r = 0; r < 12; r += 1)
            for (let k = 1; k < m - 1; k += 1)
                beds[k * 4 + 3] = beds[k * 4 + 3] * 0.5 + (beds[k * 4 - 1] + beds[k * 4 + 7]) * 0.25;
        // (So does its surface: where it widens it lies no higher than it did before.)
        let over = 9;
        for (let k = 0; k < m; k += 1) {
            const o = beds[k * 4] * flow_1.POINT;
            const wide0 = lines[o + 3];
            const cut = deepOf(lines[o + 4]) * trough * (0, grid_1.smooth)(0, flow_1.GORGE, lines[o + 8]) * (0, grid_1.smooth)(0, 4, lines[o + 7] / wide0);
            low = Math.min(low, Math.max(0.004, beds[k * 4 + 3]) - cut);
            over = Math.min(over, low + TONGUE_THICK * Math.sqrt(2 * STIFF * wide0) * Math.sqrt((0, grid_1.clamp)((Math.min(9, lines[o + 6]) + wide0) / (wide0 * 3), 0, 1)));
            list.push(beds[k * 4], beds[k * 4 + 1], beds[k * 4 + 2], low, over - low);
        }
        beds.length = 0;
        low = 9;
    };
    const mid = [0, 0, 0];
    (0, tiles_1.facePoint)(f, a0 + side / 2, b0 + side / 2, P);
    for (let v = 0; v < 3; v += 1)
        mid[v] = P[v];
    const reach = side * 1.2;
    for (let k = 0; k < n; k += 1) {
        const o = k * flow_1.POINT;
        const [ex, ey, ez] = [lines[o] - mid[0], lines[o + 1] - mid[1], lines[o + 2] - mid[2]];
        let [u, v] = [-1, -1];
        if (ex * ex + ey * ey + ez * ez < reach * reach) {
            (0, ball_1.onFace)(f, lines[o], lines[o + 1], lines[o + 2]);
            u = ((ball_1.ON[0] - a0) / side) * ball_1.CORE + ball_1.PAD;
            v = ((ball_1.ON[1] - b0) / side) * ball_1.CORE + ball_1.PAD;
        }
        const inside = u >= 0 && v >= 0 && u <= ball_1.GROWS - 1 && v <= ball_1.GROWS - 1;
        if (!inside || lines[o + 9] !== run)
            flush();
        run = lines[o + 9];
        if (inside)
            beds.push(k, u, v, Math.max(0, (0, grid_1.read)(ground, ball_1.GROWS, u, v)));
    }
    flush();
    yield;
    // (Each sample by the line it is nearest to, in halves of that one's width.)
    const near = by.fill(9);
    const at = eased;
    const wide = top;
    const thick = far;
    thick.fill(0);
    q.fill(0);
    was.fill(0);
    // (Three steps of a line at once, but for its last: its points lie closer together than our samples.)
    for (let k = 0, to = 0; k + 10 <= list.length; k = to) {
        to = k + 5;
        if (list[to] !== list[k] + 1)
            continue;
        while (to < k + 15 && to + 5 < list.length && list[to + 5] === list[to] + 1 && lines[list[to + 5] * flow_1.POINT + 9] === lines[list[k] * flow_1.POINT + 9])
            to += 5;
        const [o, x0, y0, low0, thick0] = [list[k], list[k + 1], list[k + 2], list[k + 3], list[k + 4]];
        const [x1, y1, low1, thick1] = [list[to + 1], list[to + 2], list[to + 3], list[to + 4]];
        const [a, c] = [o * flow_1.POINT, list[to] * flow_1.POINT];
        const [w0, w1] = [lines[a + 3] / s, lines[c + 3] / s];
        const r = Math.max(w0, w1) * 1.7 + 6;
        // (A sample is less than `s` toward a face's corner: ours are counted at the face's middle.)
        const [ua, ub] = [a0 + ((x0 - ball_1.PAD) / ball_1.CORE) * side, b0 + ((y0 - ball_1.PAD) / ball_1.CORE) * side];
        const m = 1 + ua * ua + ub * ub;
        const grow = Math.sqrt(m);
        const ways = Math.ceil(r * m);
        const [lx, ly] = [x1 - x0, y1 - y0];
        const ll = lx * lx + ly * ly || 1e-9;
        for (let y = Math.max(0, Math.floor(y0) - ways); y <= Math.min(ball_1.GROWS - 1, Math.floor(y0) + ways + 1); y += 1) {
            for (let x = Math.max(0, Math.floor(x0) - ways); x <= Math.min(ball_1.GROWS - 1, Math.floor(x0) + ways + 1); x += 1) {
                const i = y * ball_1.GROWS + x;
                const t = (0, grid_1.clamp)(((x - x0) * lx + (y - y0) * ly) / ll, 0, 1);
                const [dx, dy] = [x - x0 - lx * t, y - y0 - ly * t];
                const half0 = w0 + (w1 - w0) * t;
                const d = Math.sqrt(dx * dx + dy * dy) / grow;
                if (d > r)
                    continue;
                // (A pond in its way is under it, not beside it.)
                if (d / half0 >= near[i] || (h[i] <= 0 && d >= half0))
                    continue;
                near[i] = d / half0;
                wide[i] = half0;
                q[i] = lines[a + 4] + (lines[c + 4] - lines[a + 4]) * t;
                at[i] = low0 + (low1 - low0) * t;
                thick[i] = thick0 + (thick1 - thick0) * t;
            }
        }
    }
    for (let i = 0; i < cells; i += 1) {
        const a = near[i];
        if (a >= 9) {
            q[i] = 0;
            continue;
        }
        const half0 = wide[i];
        const floor = Math.max(0.003, at[i]);
        const past = Math.max(0, a - 1.1) * half0 * s;
        // (The snow and ice that lay there before it.)
        const lay = b[i] + ice[i];
        const side0 = floor + FLOOR * Math.min(1, a) + past * WALL_SIDE + past * past * WALL_STEEPENS;
        if (h[i] <= 0)
            b[i] = floor;
        else if (bal[i] <= 0 || a < 1.1)
            b[i] = Math.min(b[i], side0);
        // (A wall of rubble along each edge.)
        const u = (a - 1.12) / RIDGE_WIDE;
        if (bal[i] <= 0 && u > -1 && u < 1)
            b[i] += RIDGE * (1 - u * u) * (1 - u * u);
        if (ice[i] > 0)
            ice[i] = Math.max(0, lay - b[i]);
        if (a < 1) {
            // (As steep to its sides as all ice is: no wall at its edge.)
            const to = Math.max(floor + FLOOR * a, floor + thick[i] * Math.sqrt(1 - a));
            const lie = to - b[i];
            if (lie > ice[i])
                ice[i] = lie;
        }
        else
            q[i] = 0;
        was[i] = q[i];
    }
    yield;
    // (A trough's wall is as steep as our samples can show, or it would be a row of dots.)
    for (let i = 0; i < cells; i += 1) {
        top[i] = b[i] + ice[i];
        far[i] = near[i] < 9 ? 1 : 0;
        base[i] = 0;
    }
    ease(b, base, 2, (i) => far[i] === 1 && h[i] > 0 && h[i - 1] > 0 && h[i + 1] > 0 && h[i - ball_1.GROWS] > 0 && h[i + ball_1.GROWS] > 0);
    ease(top, base, 2, (i) => h[i] > 0 && (ice[i] > 0 || far[i] === 1) && h[i - 1] > 0 && h[i + 1] > 0 && h[i - ball_1.GROWS] > 0 && h[i + ball_1.GROWS] > 0);
    for (let i = 0; i < cells; i += 1)
        if (ice[i] > 0)
            ice[i] = Math.max(0.0005, top[i] - b[i]);
}
/** How far each sample with something in it (99) is from one with none (0): two passes (samples). */
function farIn(far) {
    const cells = ball_1.GROWS * ball_1.GROWS;
    for (let i = ball_1.GROWS; i < cells; i += 1) {
        const x = i % ball_1.GROWS;
        if (far[i] === 0 || x === 0)
            continue;
        far[i] = Math.min(far[i], far[i - 1] + 1, far[i - ball_1.GROWS] + 1, far[i - ball_1.GROWS - 1] + Math.SQRT2, x === ball_1.GROWS - 1 ? 99 : far[i - ball_1.GROWS + 1] + Math.SQRT2);
    }
    for (let i = cells - ball_1.GROWS - 1; i >= 0; i -= 1) {
        const x = i % ball_1.GROWS;
        if (far[i] === 0 || x === ball_1.GROWS - 1)
            continue;
        far[i] = Math.min(far[i], far[i + 1] + 1, far[i + ball_1.GROWS] + 1, far[i + ball_1.GROWS + 1] + Math.SQRT2, x === 0 ? 99 : far[i + ball_1.GROWS - 1] + Math.SQRT2);
    }
}
/** No crumbs: a patch of snow too small to be one goes, and a hole too small in it is filled. One that reaches the rim is left: a neighbour may see the rest of it. */
function tidySnow(room, h, l) {
    const { bal, ice, seen } = room;
    seen.fill(0);
    const least = l === 1 ? PATCH / 4 : PATCH;
    const white = (i) => bal[i] > 0 || ice[i] > ICE_FROM;
    const at = [];
    for (let s0 = 0; s0 < ball_1.GROWS * ball_1.GROWS; s0 += 1) {
        if (seen[s0] === 1 || h[s0] <= 0)
            continue;
        const own = white(s0);
        at.length = 0;
        at.push(s0);
        seen[s0] = 1;
        let rim = false;
        for (let n = 0; n < at.length; n += 1) {
            const i = at[n];
            const x = i % ball_1.GROWS;
            if (x === 0 || x === ball_1.GROWS - 1 || i < ball_1.GROWS || i >= ball_1.GROWS * (ball_1.GROWS - 1)) {
                rim = true;
                continue;
            }
            for (let d = 0; d < 8; d += 2) {
                const j = i + grid_1.DX[d] + grid_1.DY[d] * ball_1.GROWS;
                if (h[j] <= 0)
                    rim = true;
                if (h[j] <= 0 || seen[j] === 1 || white(j) !== own)
                    continue;
                seen[j] = 1;
                at.push(j);
            }
        }
        if (at.length >= least || (rim && !own))
            continue;
        if (rim && at.some((i) => i % ball_1.GROWS < 2 || i % ball_1.GROWS > ball_1.GROWS - 3 || i < 2 * ball_1.GROWS || i >= ball_1.GROWS * (ball_1.GROWS - 2)))
            continue;
        for (const i of at) {
            if (own) {
                bal[i] = Math.min(bal[i], -0.03);
                ice[i] = 0;
            }
            else
                bal[i] = Math.max(bal[i], 0.03);
        }
    }
}
/** After `wayOver` on the new ground: each hollow a lake (`level`: its water's height, on it and on a rim of two samples about it), or a meadow filled up level. */
function lakesOf(room, h, l) {
    const { b, ice, level, far, seen, way } = room;
    // (`far`, done with by now: how far from its lake a place on its rim is, squared.)
    far.fill(99);
    const { filled, rec } = way;
    seen.fill(0);
    const low = ball_1.PAD;
    const high = ball_1.GROWS - ball_1.PAD;
    const found = [];
    for (let s0 = 0; s0 < ball_1.GROWS * ball_1.GROWS; s0 += 1) {
        if (seen[s0] === 1 || !(filled[s0] - b[s0] > HOLLOW) || b[s0] <= 0)
            continue;
        const at = [s0];
        seen[s0] = 1;
        for (let n = 0; n < at.length; n += 1) {
            const i = at[n];
            if (i % ball_1.GROWS === 0 || i % ball_1.GROWS === ball_1.GROWS - 1 || i < ball_1.GROWS || i >= ball_1.GROWS * (ball_1.GROWS - 1))
                continue;
            for (let d = 0; d < 8; d += 1) {
                const j = i + grid_1.DX[d] + grid_1.DY[d] * ball_1.GROWS;
                if (seen[j] === 1 || !(filled[j] - b[j] > HOLLOW) || b[j] <= 0)
                    continue;
                seen[j] = 1;
                at.push(j);
            }
        }
        found.push(at);
    }
    // (The greatest first: two lakes hard by each other would be one with a step in it, so the lesser is a meadow.)
    found.sort((u, v) => v.length - u.length || u[0] - v[0]);
    for (const at of found) {
        let deep = 0;
        let tall = 0;
        let iced = 0;
        let [x0, x1, y0, y1] = [ball_1.GROWS, 0, ball_1.GROWS, 0];
        for (let n = 0; n < at.length; n += 1) {
            const i = at[n];
            const x = i % ball_1.GROWS;
            const y = (i - x) / ball_1.GROWS;
            x0 = Math.min(x0, x);
            x1 = Math.max(x1, x);
            y0 = Math.min(y0, y);
            y1 = Math.max(y1, y);
            deep = Math.max(deep, filled[i] - b[i]);
            tall = Math.max(tall, filled[i]);
            if (ice[i] > THIN)
                iced += 1;
        }
        if (iced * 2 > at.length)
            continue;
        // (Its way out: the place outside it that its water goes to. The piece that has it on its own ground has the lake.)
        let door = -1;
        for (const i of at)
            if (rec[i] >= 0 && !(filled[rec[i]] - b[rec[i]] > HOLLOW) && (door < 0 || filled[rec[i]] > filled[door]))
                door = rec[i];
        const past = Math.max(low - x0, low - y0, x1 - high + 1, y1 - high + 1);
        const mine = door >= 0 && door % ball_1.GROWS >= low && door % ball_1.GROWS < high && door >= low * ball_1.GROWS && door < high * ball_1.GROWS;
        const here = mine ? past <= LAKE_PAST : false;
        // (Seen from the piece beside: it is the other's, unless it comes too far in for that.)
        const into = Math.min(x1 - low + 1, high - x0, y1 - low + 1, high - y0);
        if (!mine && past > 0 && into <= LAKE_PAST)
            continue;
        let alone = true;
        if (here)
            for (const i of at)
                about(i, 3.2, (j) => (level[j] !== 0 ? (alone = false) : 0));
        // (One that REGION, seen from high, would have shown and hasn't is none either: it would come from nowhere on the way down.)
        const broad = Math.min(x1 - x0, y1 - y0) * ball_1.SIZE[l] > LAKE_NEW;
        if (here && alone && deep >= LAKE && at.length >= LAKE_LEAST[l] && !(l === 2 && broad)) {
            for (const i of at) {
                if (ice[i] > THIN)
                    continue;
                level[i] = tall;
                far[i] = 0;
            }
            // (Past its way out the land is lower: there its shore is a low lip, a little wider than its height is told.)
            for (const i of at)
                about(i, 3.3, (j, d2) => {
                    if (h[j] <= 0 || (level[j] !== 0 && level[j] !== tall))
                        return;
                    if (d2 < far[j])
                        far[j] = d2;
                    if (far[j] > 0 && b[j] < tall + 2 * LIP)
                        b[j] = tall + 2 * LIP;
                    if (d2 < (l === 1 ? 6 : 2.5))
                        level[j] = tall;
                });
        }
        else
            for (const i of at)
                if (ice[i] <= THIN)
                    b[i] = filled[i];
    }
}
/** The coarser land's lakes laid on a COUNTRY piece: the water's height, and their shores where the coarser land has them. */
function layLakes(here, kept, b, level) {
    for (let y = 0; y < ball_1.GROWS; y += 1) {
        for (let x = 0; x < ball_1.GROWS; x += 1) {
            const i = y * ball_1.GROWS + x;
            if (b[i] <= 0)
                continue;
            (0, tiles_1.facePoint)(here.f, here.a0 + ((x - ball_1.PAD) / ball_1.CORE) * here.side, here.b0 + ((y - ball_1.PAD) / ball_1.CORE) * here.side, P);
            const n = (0, ball_1.whoAt)(1, P[0], P[1], P[2]);
            let deep = -POOL;
            let at = 0;
            for (let k = 0; k < n; k += 1) {
                const r = kept.get(ball_1.WHO.name[k]);
                if (r?.level === undefined || r.pool === undefined)
                    continue;
                const v = r.level[Math.floor(ball_1.WHO.y[k] + 0.5) * ball_1.KEEPS + Math.floor(ball_1.WHO.x[k] + 0.5)];
                if (v <= 0)
                    continue;
                const d = curved(r.pool, ball_1.KEEPS, ball_1.WHO.x[k], ball_1.WHO.y[k]);
                if (at > 0 && d <= deep)
                    continue;
                deep = d;
                at = v;
            }
            if (at === 0)
                continue;
            // (Its shore stands a hair over it all round and a little farther than its height is told: past its way out the land is lower, and water would hang over it.)
            if (deep > -POOL / 2)
                level[i] = at;
            if (deep > 0)
                b[i] = Math.max(0.001, Math.min(b[i], at - deep * 0.5));
            else if (deep > -POOL * 0.96)
                b[i] = Math.max(b[i], at + 2 * LIP);
        }
    }
}
/* ------------------------------------------------------------------ what lies there */
/** An edge of snow is ragged by a noise fixed to the place: its longest wave (radians), and how much it moves the book. */
const RAGS = [
    [0.022, 0.05],
    [0.0085, 0.03],
    [0.0033, 0.016],
];
const RAG_MOST = 0.1;
/** How steep (`biomeAt`'s measure) bare rock comes through thin snow; and how thick ice hides any rock. */
const STEEP = 0.55;
const BURIED = 0.05;
const ICE_FROM = 0.012;
const ICE_COUNTS = 9;
/** Colder than this (degrees) water is ice. */
const FREEZES = -2;
/** By a snout, so near in the book, there is moss, no wood. */
const BY_SNOUT = 0.07;
/** What lies at a place of an iced world, `UNDER` read just before, whose table says `biome`: `slope` as `biomeAt` has it, `fp` the sample. A river that is frozen is taken out of `UNDER`. */
function iceKind(w, x, y, z, h, slope, fp, biome) {
    if (tiles_1.UNDER[10] === 0 || ((0, biome_1.isSea)(biome) && !(tiles_1.UNDER[10] === 2 && tiles_1.UNDER[11] < 0.95 && h > 0)))
        return biome;
    if (tiles_1.UNDER[10] === 2)
        return frozenKind(w, x, y, z, slope, fp);
    const thick = tiles_1.UNDER[7];
    const bal = tiles_1.UNDER[8];
    let e = Math.max(bal, (thick - ICE_FROM) * ICE_COUNTS);
    let rag = 0;
    if (e > -RAG_MOST - BY_SNOUT && e < RAG_MOST) {
        for (const [wave, much] of RAGS) {
            if (wave < 4 * fp)
                break;
            const v = 1 / wave;
            rag += much * Math.min(1, wave / (4 * fp) - 1) * (0, noise_1.snoise)(w.hillNoise, x * v + 3.1, y * v - 8.7, z * v + 5.9);
        }
        e += rag;
    }
    // (On a tongue, and in no snow of its own: what lies on a tongue anywhere.)
    if (bal + rag <= 0 && tiles_1.UNDER[11] < 1.3) {
        const on = tongueKind(w, x, y, z, fp);
        if (on !== null)
            return on;
        // (Past its rubble nothing of it lies on: a hair of ice there was a crumb in the meadow.)
        if (thick < ICE_FROM * 2 && e > 0)
            e = -1e-6;
    }
    if (e > 0) {
        if (slope > STEEP && thick < BURIED)
            return biome_1.BIOME.ROCK;
        return bal + rag > 0 ? biome_1.BIOME.SNOW : biome_1.BIOME.ICE;
    }
    (0, biome_1.climateAt)(w, x, y, z, h);
    const [heat, wet] = biome_1.CLIMATE;
    if (heat < FREEZES)
        tiles_1.UNDER[5] = 0;
    if (biome !== biome_1.BIOME.ICE && biome !== biome_1.BIOME.SNOW)
        return e > -BY_SNOUT && heat < 6 && biome !== biome_1.BIOME.ROCK && biome !== biome_1.BIOME.SAND ? biome_1.BIOME.TUNDRA : biome;
    if (slope > STEEP)
        return biome_1.BIOME.ROCK;
    return wet + rag * 0.5 < 0.12 || (w.kind === 'ice' && e < -BY_SNOUT) ? biome_1.BIOME.COLD_DESERT : biome_1.BIOME.TUNDRA;
}
/** On a tongue: rubble lies along its edges from so far out (halves of its width), and along a seam so wide to either side; it grows in from where a sample is so much of half its width, and is whole where one is so much. */
const RUBBLE = 0.86;
const SEAM = 0.085;
const RUBBLE_SEEN = 0.095;
const RUBBLE_WHOLE = 0.055;
/** The bands across a tongue: one about every so far (radians); how far they are bent down its middle (halves of its width); they grow in from samples so wide, and are whole at such (radians). */
const BAND_EVERY = 0.0125;
const BENT = 1.5;
const BANDS_SEEN = 0.0042;
const BANDS_WHOLE = 0.0009;
/** The edge of a tongue is a little uneven: a wave (radians) and how much (halves of its width). */
const UNEVEN = 0.0042;
const BY = 0.07;
/** What lies on a tongue of ice at the place `UNDER` was last told of: rubble along its edges and its seam, blue ice, bands of old snow. Null: it is past the edge. */
function tongueKind(w, x, y, z, fp) {
    let a = tiles_1.UNDER[11];
    if (UNEVEN > 4 * fp)
        a += BY * (0, noise_1.snoise)(w.hillNoise, x / UNEVEN, y / UNEVEN + 7.7, z / UNEVEN);
    if (a >= 1)
        return null;
    const half0 = tiles_1.UNDER[13];
    const rubble = (0, grid_1.smooth)(half0 * RUBBLE_SEEN, half0 * RUBBLE_WHOLE, fp);
    // (From where its line is a sample and a half broad: a thinner one is a row of dots.)
    if (rubble > 0.5) {
        // (No line of rubble is ruled: it wanders, thins and thickens, and a seam runs out before the snout.)
        const v = 1 / (half0 * 0.9);
        const odd = (0, noise_1.snoise)(w.ridgeNoise, x * v, y * v + 5.3, z * v);
        if (a > 1 - (1 - RUBBLE - 0.07 * odd) * rubble)
            return biome_1.BIOME.ROCK;
        const wide = rubble * SEAM * (1 + 0.9 * (0, noise_1.snoise)(w.hillNoise, x * v * 1.7, y * v * 1.7, z * v * 1.7 + 3.1)) * (0, grid_1.smooth)(half0 * 0.6, half0 * 2.5, tiles_1.UNDER[14]);
        const off = tiles_1.UNDER[12] + 0.11 * odd;
        if ((off < 0 ? -off : off) < wide)
            return biome_1.BIOME.ROCK;
    }
    // (Bands across it, bent down the middle where it runs fastest, a year's snow on each: they tell which way it flows. No two are alike: each has its own width, some years left none, along each it is thin here and
    // gone there; and toward the sheet it comes from they fade, for up there snow lies on everything.)
    const bands = (0, grid_1.smooth)(BANDS_SEEN, BANDS_WHOLE, fp) * (0, grid_1.smooth)(half0 * 0.8, half0 * 7, tiles_1.UNDER[15]);
    if (bands > 0) {
        const u = 1 / (half0 * 2.2);
        const along = (tiles_1.UNDER[15] - BENT * half0 * (1 - a * a)) / BAND_EVERY + 0.35 * (0, noise_1.snoise)(w.warpNoise, x * u * 0.6 + 3.3, y * u * 0.6, z * u * 0.6);
        const year = Math.floor(along);
        const own = (0, noise_1.hash32)(w.seed | 0, year, 0xba2d) / 4294967296;
        const wide = own < 0.22 ? 0 : 0.12 + 0.5 * (own - 0.22);
        if (wide > 0 && along - year < (wide + 0.2 * (0, noise_1.snoise)(w.ridgeNoise, x * u * 1.9, y * u * 1.9, z * u * 1.9 + 9.1)) * bands)
            return biome_1.BIOME.SNOW;
    }
    return biome_1.BIOME.ICE;
}
/** What lies on a frozen world: snow on its sheets, blue ice in a tongue between two lines of rubble, bare rock; and its cold ground, where nothing grows. */
function frozenKind(w, x, y, z, slope, fp) {
    const thick = tiles_1.UNDER[7];
    let e = tiles_1.UNDER[8];
    if (e > -RAG_MOST && e < RAG_MOST) {
        for (const [wave, much] of RAGS) {
            if (wave < 4 * fp)
                break;
            const v = 1 / wave;
            e += much * 0.7 * Math.min(1, wave / (4 * fp) - 1) * (0, noise_1.snoise)(w.hillNoise, x * v + 3.1, y * v - 8.7, z * v + 5.9);
        }
    }
    if (e > 0)
        return slope > STEEP && thick < BURIED ? biome_1.BIOME.ROCK : biome_1.BIOME.SNOW;
    if (tiles_1.UNDER[11] < 1.3) {
        const on = tongueKind(w, x, y, z, fp);
        if (on !== null)
            return on;
    }
    return slope > STEEP ? biome_1.BIOME.ROCK : biome_1.BIOME.COLD_DESERT;
}
/** The tongue at a place, into `UNDER` (`ground.ts` asks it): how far out from its middle (9: none), how far from its seam (halves of its width), how wide half of it is. */
function tongueUnder(world, x, y, z, wide) {
    tiles_1.UNDER[11] = 9;
    if (world.flow === undefined)
        return;
    tiles_1.UNDER[10] = world.deep === undefined ? 1 : 2;
    (0, flow_1.tongueAt)(world.flow, x, y, z, wide);
    tiles_1.UNDER[11] = flow_1.TONGUE.a;
    tiles_1.UNDER[12] = flow_1.TONGUE.seam > 1 ? 9 : flow_1.TONGUE.across - flow_1.TONGUE.seam;
    tiles_1.UNDER[13] = flow_1.TONGUE.half;
    tiles_1.UNDER[14] = flow_1.TONGUE.left;
    tiles_1.UNDER[15] = flow_1.TONGUE.head;
}
/** Whether a lake at a place is frozen over. */
function lakeFrozen(w, x, y, z, h) {
    (0, biome_1.climateAt)(w, x, y, z, h);
    return biome_1.CLIMATE[0] < FREEZES;
}
