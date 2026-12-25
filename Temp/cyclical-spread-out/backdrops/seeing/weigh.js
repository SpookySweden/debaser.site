"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.practiseWeight = practiseWeight;
exports.weighGalaxy = weighGalaxy;
const engine_1 = require("../engine");
const draw_added_1 = require("../starfieldplus/draw-added");
const draw_lists_1 = require("../starfieldplus/draw-lists");
const lensing_1 = require("../starfieldplus/lensing");
const faraway_1 = require("../starfieldplus/faraway");
const layers_1 = require("./layers");
/**
 * FOUR WAYS OF SEEING, WEIGHT, a galaxy and a sun: where the mass is, as a chart (flat steps of tone, a dotted line at each step's edge), so
 * nobody takes it for something that glows. How it is really found: a galaxy's by how fast its stars go round, a sun's and its worlds' by the
 * pull each feels from the others. The dark halo is round, and many times wider and heavier than all that shines; a great cloud hardly swells a line.
 *
 * No light is worked out for it. The halo along a line of sight is an exact sum; what shines lies in a thin disc, whose thickness by place is
 * read off the galaxy's own field once and kept.
 */
/** Steps of the scale, from the least weight drawn to the most; a sample of a galaxy's weight every so many cells. */
const STEPS = 20;
const COARSE = 6;
/** The halo's soft middle and what shines beside it (shares of the galaxy's radius, and against the halo's own middle). */
const HALO = { core: 0.16, weight: 0.5, disc: 0.9, thick: 0.05, reach: 6 };
const DISCS = new WeakMap();
/** How much shines at each place of a galaxy's plane (stars and gas), read off its field once. */
function discOf(portrait) {
    const { field } = portrait;
    if (field === undefined)
        return null;
    let disc = DISCS.get(portrait);
    if (disc === undefined) {
        const size = 72;
        const reach = portrait.radius * 1.5;
        const of = new Float32Array(size * size);
        const here = { stars: 0, gas: 0, dust: 0, young: 0, arm: 0 };
        for (let j = 0; j < size; j += 1)
            for (let i = 0; i < size; i += 1) {
                field.at(((i + 0.5) / size - 0.5) * 2 * reach, 0, ((j + 0.5) / size - 0.5) * 2 * reach, here);
                of[j * size + i] = here.stars + 0.7 * here.gas;
            }
        DISCS.set(portrait, (disc = { size, reach, of }));
    }
    return disc;
}
function discAt(disc, x, z) {
    const { size, reach, of } = disc;
    const u = (x / reach / 2 + 0.5) * size - 0.5;
    const v = (z / reach / 2 + 0.5) * size - 0.5;
    if (!(u >= 0 && v >= 0 && u < size - 1 && v < size - 1))
        return 0;
    const [i, j] = [u | 0, v | 0];
    const [a, b] = [u - i, v - j];
    const n = j * size + i;
    return (of[n] * (1 - a) + of[n + 1] * a) * (1 - b) + (of[n + size] * (1 - a) + of[n + size + 1] * a) * b;
}
let rough = new Float32Array(0);
let was = new Float32Array(0);
let steps = new Uint8Array(0);
/** Which cells the ground of the world you are down at is in. */
let ground = new Uint8Array(0);
const lines = { palette: null, ground: -1, fill: new Uint32Array(STEPS + 1), line: new Uint32Array(STEPS + 1) };
/** Each step's tone and its line's, over this ground. */
function tonesOf(palette, ground) {
    if (lines.palette === palette && lines.ground === ground)
        return;
    const { scale } = (0, layers_1.eyeOf)('weight', palette);
    const [gr, gg, gb] = [ground & 255, (ground >>> 8) & 255, (ground >>> 16) & 255];
    for (let k = 0; k <= STEPS; k += 1) {
        const t = k / STEPS;
        const [r, g, b] = (0, layers_1.along)(scale, t);
        const of = (much) => (0, engine_1.pixel)(Math.round(gr + (r * 255 - gr) * much), Math.round(gg + (g * 255 - gg) * much), Math.round(gb + (b * 255 - gb) * much));
        lines.fill[k] = k === 0 ? 0 : of(0.07 + 0.55 * t ** 2.2);
        lines.line[k] = of(Math.min(1, 0.3 + 0.7 * t));
    }
    Object.assign(lines, { palette, ground });
}
/** And where the galaxy's own pull is, close to a star: even, a step or two up from nothing. */
const EVEN = 0.07;
/** Where on the scale the pull at a world's own ground is (a sun's face: 1). */
const WORLD = 0.5;
/** A body's pull is worth a dent of its own out to where it is this share of its sun's. */
const DENT = 0.04;
/** Which step each cell is on, from the rough grid. (These two go over every cell. They are handed numbers and rows of numbers alone, so that once practised they are quick whatever calls them: `practiseWeight`.) */
function stepsOf(rough, steps, w, h, gw, exact, close, sunX, sunY, perSun) {
    for (let q = 0; q < h; q += 1) {
        const gy = q / COARSE;
        const j = gy | 0;
        const b = gy - j;
        const row = j * gw;
        const dy2 = (q + 0.5 - sunY) ** 2;
        for (let p = 0; p < w; p += 1) {
            const gx = p / COARSE;
            const i = gx | 0;
            const a = gx - i;
            const n = row + i;
            let v = (rough[n] * (1 - a) + rough[n + 1] * a) * (1 - b) + (rough[n + gw] * (1 - a) + rough[n + gw + 1] * a) * b;
            if (exact > 0 && dy2 < exact * exact) {
                const d2 = (p + 0.5 - sunX) ** 2 + dy2;
                if (d2 < exact * exact) {
                    const own = Math.max(0, 1 - Math.log2(Math.max(1, d2 * perSun)) / 9);
                    const edge = Math.min(1, (exact - Math.sqrt(d2)) / COARSE);
                    v += (v * (1 - close) + own * close - v) * edge * close;
                }
            }
            steps[q * w + p] = v <= 0 ? 0 : v >= 1 ? STEPS : 1 + ((v * STEPS) | 0);
        }
    }
}
/** Each step's tone, and a dotted line where the next one up begins. */
function chartOf(pixels, steps, fill, line, w, h) {
    for (let q = 0, i = 0; q < h; q += 1) {
        for (let p = 0; p < w; p += 1, i += 1) {
            const k = steps[i];
            if (((p + q) & 1) === 0) {
                let up = k;
                if (p + 1 < w && steps[i + 1] > up)
                    up = steps[i + 1];
                if (p > 0 && steps[i - 1] > up)
                    up = steps[i - 1];
                if (q + 1 < h && steps[i + w] > up)
                    up = steps[i + w];
                if (q > 0 && steps[i - w] > up)
                    up = steps[i - w];
                if (up > k) {
                    pixels[i] = line[up];
                    continue;
                }
            }
            pixels[i] = fill[k];
        }
    }
}
/** WEIGHT gone through on a small sheet nobody sees, a galaxy from outside with nothing standing on it (`../starfieldplus/ways-ahead.ts` says why). What was drawn last, which a click asks for, is left as it was. */
function* practiseWeight(portrait, sheet, w, h) {
    discOf(portrait);
    yield;
    const far = 2 * portrait.radius;
    const [down, level] = [Math.sin(0.35), Math.cos(0.35)];
    const gcam = { x: 0, y: far * down, z: -far * level, yaw: 0, pitch: -0.35, focal: w * 0.7, fx: 0, fy: -down, fz: level, rx: 1, ry: 0, rz: 0, ux: 0, uy: level, uz: down };
    const nothing = { state: { dots: null }, pixels: sheet, w, h, gcam, palette: {}, farGround: 0, portrait, drawn: 0, visiting: -1, followedPlanet: -1, terrainNow: null, focal: gcam.focal, systemsInView: 0, bodiesInView: 0, holesShown: 0, rf: null, gearG: 1 };
    for (let k = 0; k < 4; k += 1) {
        const [by, many] = [draw_lists_1.drawnBy.is, draw_lists_1.drawnLast.is];
        weighGalaxy(nothing);
        [draw_lists_1.drawnBy.is, draw_lists_1.drawnLast.is] = [by, many];
        yield;
    }
}
/** What stands on the picture weighed, in place of its light: the places are the ones just listed (`draw-added.ts`). */
function weighGalaxy(f) {
    const { state, pixels, w, h, gcam, palette, farGround, portrait, drawn, visiting, followedPlanet, terrainNow, focal: lens, systemsInView, bodiesInView } = f;
    // (The hover, the clicks and the meters read what was listed, whatever it is seen through.)
    draw_lists_1.drawnBy.is = state;
    draw_lists_1.drawnLast.is = drawn;
    state.systemsInView = systemsInView;
    state.bodiesInView = bodiesInView;
    tonesOf(palette, farGround);
    const gw = Math.ceil(w / COARSE) + 2;
    const gh = Math.ceil(h / COARSE) + 2;
    if (rough.length !== gw * gh)
        [rough, was] = [new Float32Array(gw * gh), new Float32Array(gw * gh)];
    if (steps.length !== w * h)
        steps = new Uint8Array(w * h);
    const s = draw_lists_1.scratch;
    // (A hole near by is no bigger than the picture has it, `draw-bodies.ts`: what is behind it, and what a click reaches, go by this too.)
    if (f.holesShown > 0)
        for (let n = 0; n < drawn; n += 1)
            if (s.kind[n] === 3 && (s.which[n] <= 0 || s.rad[n] <= draw_lists_1.LOOSE_FROM))
                s.rad[n] = Math.min(s.rad[n], lensing_1.BIGGEST_DISC);
    // The sun you are at, and its worlds and moons.
    let sun = -1;
    for (let n = 0; n < drawn; n += 1)
        if (s.kind[n] === 0 && s.which[n] === visiting)
            sun = n;
    const sunR = sun < 0 ? 0 : s.rad[sun];
    const close = Math.min(1, Math.max(0, (sunR - 0.8) / 3));
    const radius = portrait?.radius ?? 400;
    const disc = portrait === null ? null : discOf(portrait);
    const { x, y, z, fx, fy, fz, rx, ry, rz, ux, uy, uz, focal } = gcam;
    const [px, py, pz] = [x / radius, y / radius, z / radius];
    const core2 = HALO.core * HALO.core;
    const local = 0.92 * faraway_1.farNow.along;
    const over = Math.exp(-Math.abs(py) / HALO.thick);
    const sunX = sun < 0 ? 0 : s.sx[sun];
    const sunY = sun < 0 ? 0 : s.sy[sun];
    const perSun = sunR > 0 ? 1 / (sunR * sunR) : 0;
    for (let j = 0; j < gh; j += 1) {
        const b = (h / 2 - j * COARSE) / focal;
        for (let i = 0; i < gw; i += 1) {
            let v = 0;
            if (close < 1) {
                const a = (i * COARSE - w / 2) / focal;
                const one = 1 / Math.sqrt(1 + a * a + b * b);
                const [dx, dy, dz] = [(fx + a * rx + b * ux) * one, (fy + a * ry + b * uy) * one, (fz + a * rz + b * uz) * one];
                // The halo: one over (its soft middle squared and the distance squared), summed from here on out along the line, exactly.
                const mid = -(px * dx + py * dy + pz * dz);
                const q = Math.sqrt(Math.max(0, px * px + py * py + pz * pz - mid * mid) + core2);
                const far = Math.max(0, mid + HALO.reach);
                let sum = far <= 0 ? 0 : (HALO.weight * (Math.atan((far - mid) / q) + Math.atan(mid / q))) / q;
                // What shines: a thin disc, met where the line crosses its plane (or beside you, along it).
                if (disc !== null) {
                    const slant = Math.max(0.06, Math.abs(dy));
                    const t = Math.abs(dy) < 1e-6 ? 0 : -py / dy;
                    const thick = HALO.thick / slant;
                    sum += HALO.disc * (t > 0 ? discAt(disc, (px + dx * t) * radius, (pz + dz * t) * radius) * thick * (2 - over) : discAt(disc, (px + dx * thick) * radius, (pz + dz * thick) * radius) * thick * over) * 6;
                }
                v = (Math.log2(Math.max(1e-6, sum)) + 2.4) / 9;
                // (Close to a star the galaxy pulls alike all round: its slope goes, and what is near has the map.)
                v += (EVEN - v) * local;
            }
            if (close > 0) {
                const d2 = (i * COARSE - sunX) ** 2 + (j * COARSE - sunY) ** 2;
                v = v * (1 - close) + Math.max(0, 1 - Math.log2(Math.max(1, d2 * perSun)) / 9) * close;
            }
            rough[j * gw + i] = v;
        }
    }
    // A great cloud weighs next to nothing beside the halo it lies in: the faintest swelling of a line.
    if (close < 1)
        for (const cloud of portrait?.clouds ?? []) {
            const [cx, cy, cz] = [cloud.x - x, cloud.y - y, cloud.z - z];
            const ahead = cx * fx + cy * fy + cz * fz;
            if (ahead < cloud.r * 0.3)
                continue;
            const [sx, sy] = [(w / 2 + ((cx * rx + cy * ry + cz * rz) / ahead) * focal) / COARSE, (h / 2 - ((cx * ux + cy * uy + cz * uz) / ahead) * focal) / COARSE];
            const r = (cloud.r * 0.6 * focal) / ahead / COARSE;
            const [i0, i1, j0, j1] = [Math.max(0, Math.floor(sx - r * 2)), Math.min(gw - 1, Math.ceil(sx + r * 2)), Math.max(0, Math.floor(sy - r * 2)), Math.min(gh - 1, Math.ceil(sy + r * 2))];
            for (let j = j0; j <= j1; j += 1)
                for (let i = i0; i <= i1; i += 1) {
                    const d2 = ((i - sx) ** 2 + (j - sy) ** 2) / (4 * r * r);
                    if (d2 < 1)
                        rough[j * gw + i] += 0.018 * (1 - close) * (1 - d2) * (1 - d2);
                }
        }
    // (Smoothed once, so no line has the coarse grid's corners.)
    was.set(rough);
    for (let j = 1; j < gh - 1; j += 1)
        for (let i = 1; i < gw - 1; i += 1) {
            const n = j * gw + i;
            rough[n] = (was[n] * 4 + (was[n - 1] + was[n + 1] + was[n - gw] + was[n + gw]) * 2 + was[n - gw - 1] + was[n - gw + 1] + was[n + gw - 1] + was[n + gw + 1]) / 16;
        }
    // Which step each cell is on. Beside a sun, exactly: there the steps are close.
    const exact = close > 0 ? Math.min(sunR * 5 + COARSE * 3, 90) : 0;
    stepsOf(rough, steps, w, h, gw, exact, close, sunX, sunY, perSun);
    // Down at a world its own camera draws it (`starfieldplus/terrain/camera.ts`: a horizon, not a ball straight ahead), so its ground is found through that
    // one and stays where every other layer has it. Each line of sight is on the ground, or goes by at its nearest: the rings are by that.
    const down = terrainNow === null ? null : terrainNow.basis;
    const under = (n) => down !== null && s.kind[n] === 1 && s.system[n] === visiting && (s.which[n] - 1) % 16 === followedPlanet;
    if (down !== null) {
        if (ground.length !== w * h)
            ground = new Uint8Array(w * h);
        const off2 = down.px * down.px + down.py * down.py + down.pz * down.pz;
        for (let q = 0, i = 0; q < h; q += 1) {
            const b = (q + 0.5 - h / 2) / lens;
            for (let p = 0; p < w; p += 1, i += 1) {
                const a = (p + 0.5 - w / 2) / lens;
                const dx = down.fx + a * down.rx + b * down.dx;
                const dy = down.fy + a * down.ry + b * down.dy;
                const dz = down.fz + a * down.rz + b * down.dz;
                const ahead = down.px * dx + down.py * dy + down.pz * dz;
                const past = ahead >= 0 ? off2 : off2 - (ahead * ahead) / (dx * dx + dy * dy + dz * dz);
                ground[i] = ahead < 0 && past < 1 ? 1 : 0;
                if (ground[i] === 1 || past > 49)
                    continue;
                const k = 1 + ((Math.max(0, WORLD - Math.log2(Math.max(1, past)) / 9) * STEPS) | 0);
                if (k > steps[i])
                    steps[i] = k;
            }
        }
    }
    // The world you are at has rings of its own, out to where its pull is lost in what is about it. (At its ground it pulls about a thirtieth as hard as
    // a sun does at its face, as the Earth does: so its scale begins lower.)
    for (let n = 0; n < drawn; n += 1) {
        const r = s.rad[n];
        if (s.kind[n] !== 1 || s.system[n] !== visiting || r < 4 || r > h || under(n))
            continue;
        const reach = r * 7;
        const [ya, yb, xa, xb] = [Math.max(0, Math.floor(s.sy[n] - reach)), Math.min(h - 1, Math.ceil(s.sy[n] + reach)), Math.max(0, Math.floor(s.sx[n] - reach)), Math.min(w - 1, Math.ceil(s.sx[n] + reach))];
        const per = 1 / (r * r);
        for (let q = ya; q <= yb; q += 1)
            for (let p = xa; p <= xb; p += 1) {
                const d2 = ((p + 0.5 - s.sx[n]) ** 2 + (q + 0.5 - s.sy[n]) ** 2) * per;
                if (d2 < 1 || d2 > 49)
                    continue;
                const k = 1 + ((Math.max(0, WORLD - Math.log2(d2) / 9) * STEPS) | 0);
                if (k > steps[q * w + p])
                    steps[q * w + p] = k;
            }
    }
    // Its worlds' own dents, each only where it is felt.
    if (close > 0.5)
        for (let n = 0; n < drawn; n += 1) {
            if (!(s.kind[n] === 1 || s.kind[n] === 2) || s.system[n] !== visiting || s.rad[n] > h / 3 || under(n))
                continue;
            const heavy = Math.min(0.2, 0.6 * (s.rad[n] / sunR) ** 3);
            const away2 = (s.sx[n] - sunX) ** 2 + (s.sy[n] - sunY) ** 2;
            const felt = Math.min(60, Math.sqrt((heavy / DENT) * away2));
            if (felt < s.rad[n] + 1)
                continue;
            const least = Math.max(0.5, s.rad[n]) ** 2;
            for (let q = Math.max(0, Math.floor(s.sy[n] - felt)); q <= Math.min(h - 1, s.sy[n] + felt); q += 1)
                for (let p = Math.max(0, Math.floor(s.sx[n] - felt)); p <= Math.min(w - 1, s.sx[n] + felt); p += 1) {
                    const d2 = (p + 0.5 - s.sx[n]) ** 2 + (q + 0.5 - s.sy[n]) ** 2;
                    if (d2 > felt * felt)
                        continue;
                    const pull = 1 / Math.max(sunR * sunR, (p + 0.5 - sunX) ** 2 + (q + 0.5 - sunY) ** 2) + heavy / Math.max(least, d2);
                    const v = 1 + Math.log2(pull * sunR * sunR) / 9;
                    const k = v <= 0 ? 0 : v >= 1 ? STEPS : 1 + ((v * STEPS) | 0);
                    if (k > steps[q * w + p])
                        steps[q * w + p] = k;
                }
        }
    // The chart: each step's tone, and a dotted line where the next one up begins.
    const { fill, line } = lines;
    chartOf(pixels, steps, fill, line, w, h);
    // The bodies themselves, the farthest first: suns and holes the top of the scale, worlds lower. One that fills the view is a plain dim field
    // with its edge: on the ground everything weighs alike, and there is nothing to map.
    const { scale } = (0, layers_1.eyeOf)('weight', palette);
    const inkOf = (t, much) => {
        const [r, g, b] = (0, layers_1.along)(scale, t);
        return (0, engine_1.pixel)(Math.round(r * 255 * much), Math.round(g * 255 * much), Math.round(b * 255 * much));
    };
    // The far suns, each a weight too small for a ring, and the small things that go about: a dot, where each is drawn.
    const put = (x, y, ink) => { if (x >= 0 && x < w && y >= 0 && y < h)
        pixels[(y | 0) * w + (x | 0)] = ink; };
    const farSun = inkOf(0.75, 0.6);
    for (let n = 0; n < draw_lists_1.farPick.n; n += 1)
        put(draw_lists_1.farPick.sx[n], draw_lists_1.farPick.sy[n], farSun);
    if (state.dots) {
        const small = inkOf(0.4, 0.6);
        for (let n = (0, draw_added_1.listDots)(state, state.dots, w, h, () => small, small, f.rf, f.gearG) - 1; n >= 0; n -= 1)
            pixels[draw_lists_1.dotAt[n]] = small;
    }
    const order = s.order;
    order.length = drawn;
    for (let n = 0; n < drawn; n += 1)
        order[n] = n;
    order.sort((a, b) => s.depth[b] - s.depth[a]);
    for (const n of order) {
        if (under(n)) {
            const [land, edge] = [inkOf(0.66, 0.24), line[Math.round(STEPS * 0.6)]];
            for (let q = 0, i = 0; q < h; q += 1)
                for (let p = 0; p < w; p += 1, i += 1) {
                    if (ground[i] === 0)
                        continue;
                    const rim = ((p + q) & 1) === 0 && ((q > 0 && ground[i - w] === 0) || (p > 0 && ground[i - 1] === 0) || (p + 1 < w && ground[i + 1] === 0) || (q + 1 < h && ground[i + w] === 0));
                    pixels[i] = rim ? edge : land;
                }
            continue;
        }
        const r = Math.max(0.6, s.rad[n]);
        const heavy = s.kind[n] === 0 || s.kind[n] >= 3;
        const wide = Math.min(1, r / (h / 2));
        const ink = heavy ? inkOf(1, 1 - 0.45 * wide) : inkOf(s.system[n] === visiting ? 0.66 : 0.5, 0.9 - 0.66 * wide);
        const rim = heavy || wide < 0.2 ? ink : line[Math.round(STEPS * 0.6)];
        const [ya, yb, xa, xb] = [Math.max(0, Math.floor(s.sy[n] - r)), Math.min(h - 1, Math.ceil(s.sy[n] + r)), Math.max(0, Math.floor(s.sx[n] - r)), Math.min(w - 1, Math.ceil(s.sx[n] + r))];
        const inner = Math.max(0, r - 1.2) ** 2;
        for (let q = ya; q <= yb; q += 1)
            for (let p = xa; p <= xb; p += 1) {
                const d2 = (p + 0.5 - s.sx[n]) ** 2 + (q + 0.5 - s.sy[n]) ** 2;
                if (d2 <= r * r)
                    pixels[q * w + p] = d2 > inner && ((p + q) & 1) === 0 ? rim : ink;
            }
    }
}
